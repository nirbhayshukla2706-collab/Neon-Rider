/**
 * Game Portal Ad & Lifecycle SDK Adapter for Neon Rider 3D
 * Primary Support:
 * - Playhop.com / Yandex Games SDK (/sdk.js -> YaGames.init())
 *   - LoadingAPI.ready()
 *   - GameplayAPI.start() / stop()
 *   - adv.showFullscreenAdv() (Midgame / Interstitial)
 *   - adv.showRewardedVideo() (Watch Ad to Revive)
 *   - game_api_pause / game_api_resume & tab visibility audio mute
 *
 * Also compatible with:
 * - CrazyGames SDK v3 (if running on CrazyGames)
 * - Poki SDK v2 (if running on Poki)
 * - Standalone / Local Preview mode
 */

import { musicManager } from './musicManager';
import { soundFX } from './audio';

interface CrazyGamesSettings {
  muteAudio?: boolean;
}

interface YSDKInstance {
  adv?: {
    showFullscreenAdv?: (options?: {
      callbacks?: {
        onOpen?: () => void;
        onClose?: (wasShown?: boolean) => void;
        onError?: (error?: unknown) => void;
      };
    }) => void;
    showRewardedVideo?: (options?: {
      callbacks?: {
        onOpen?: () => void;
        onRewarded?: () => void;
        onClose?: () => void;
        onError?: (error?: unknown) => void;
      };
    }) => void;
  };
  features?: {
    LoadingAPI?: {
      ready?: () => void;
    };
    GameplayAPI?: {
      start?: () => void;
      stop?: () => void;
    };
  };
  on?: (event: string, callback: () => void) => void;
  EVENTS?: {
    GAME_API_PAUSE?: string;
    GAME_API_RESUME?: string;
  };
}

declare global {
  interface Window {
    YaGames?: {
      init: () => Promise<YSDKInstance>;
    };
    ysdk?: YSDKInstance;
    CrazyGames?: {
      SDK?: {
        init?: () => Promise<void>;
        ad?: {
          requestAd: (
            type: 'midgame' | 'rewarded',
            callbacks?: {
              adStarted?: () => void;
              adFinished?: () => void;
              adError?: (error: unknown, errorData?: unknown) => void;
            }
          ) => void;
        };
        game?: {
          gameplayStart?: () => void;
          gameplayStop?: () => void;
          loadingStart?: () => void;
          loadingStop?: () => void;
          happytime?: () => void;
          settings?: CrazyGamesSettings;
          addSettingsChangeListener?: (listener: (settings: CrazyGamesSettings) => void) => void;
        };
      };
    };
    PokiSDK?: {
      init?: () => Promise<void>;
      commercialBreak?: () => Promise<void>;
      rewardedBreak?: () => Promise<boolean>;
      gameplayStart?: () => void;
      gameplayStop?: () => void;
      happyTime?: (magnitude: number) => void;
    };
  }
}

class PortalAdsManager {
  private lastInterstitialTime: number = 0;
  private readonly INTERSTITIAL_COOLDOWN_MS = 60000;
  private isAdPlaying: boolean = false;
  private platformMuted: boolean = false;
  private isTabHidden: boolean = false;

  // Playhop / YaGames state
  private ysdk: YSDKInstance | null = null;
  private ysdkInitPromise: Promise<YSDKInstance | null> | null = null;
  private isGameReadySent: boolean = false;

  // CrazyGames state
  private cgInitialized: boolean = false;
  private cgInitPromise: Promise<void> | null = null;

  constructor() {
    this.initSDKs();
  }

  private syncAudioMute() {
    const shouldForceMute = this.isAdPlaying || this.platformMuted || this.isTabHidden;
    musicManager.setForceMuted(shouldForceMute);
    soundFX.setForceMuted(shouldForceMute);
  }

  private applyCrazyGamesSettings(settings?: CrazyGamesSettings) {
    if (!settings) return;
    if (typeof settings.muteAudio === 'boolean') {
      this.platformMuted = settings.muteAudio;
      this.syncAudioMute();
    }
  }

  private async ensurePlayhopInit(): Promise<YSDKInstance | null> {
    if (typeof window === 'undefined' || !window.YaGames?.init) return null;
    if (this.ysdk) return this.ysdk;

    if (!this.ysdkInitPromise) {
      this.ysdkInitPromise = (async () => {
        try {
          const sdk = await window.YaGames!.init();
          this.ysdk = sdk;
          window.ysdk = sdk;

          // Listen for Playhop/Yandex platform pause & resume events
          try {
            sdk.on?.('game_api_pause', () => {
              this.platformMuted = true;
              this.syncAudioMute();
            });
            sdk.on?.('game_api_resume', () => {
              this.platformMuted = false;
              this.syncAudioMute();
            });
          } catch {}

          // If gameReady() was already requested before SDK finished init, send it now
          if (this.isGameReadySent) {
            sdk.features?.LoadingAPI?.ready?.();
          }

          return sdk;
        } catch (err) {
          console.warn('[PortalAds] Playhop / YaGames init skipped (outside portal):', err);
          return null;
        }
      })();
    }

    return await this.ysdkInitPromise;
  }

  private async ensureCrazyGamesInit(): Promise<boolean> {
    if (typeof window === 'undefined' || !window.CrazyGames?.SDK) return false;
    if (this.cgInitialized) return true;

    if (!this.cgInitPromise) {
      this.cgInitPromise = (async () => {
        try {
          const sdk = window.CrazyGames?.SDK;
          if (!sdk) return;

          if (typeof sdk.init === 'function') {
            await sdk.init();
          }
          this.cgInitialized = true;
          sdk.game?.loadingStop?.();

          if (sdk.game?.settings) {
            this.applyCrazyGamesSettings(sdk.game.settings);
          }
          sdk.game?.addSettingsChangeListener?.((newSettings) => {
            this.applyCrazyGamesSettings(newSettings);
          });
        } catch (err) {
          console.warn('[PortalAds] CrazyGames SDK init skipped:', err);
        }
      })();
    }

    await this.cgInitPromise;
    return this.cgInitialized;
  }

  private initSDKs() {
    if (typeof window === 'undefined') return;

    // Mute audio automatically when browser tab / Playhop iframe loses visibility
    document.addEventListener('visibilitychange', () => {
      this.isTabHidden = document.hidden;
      this.syncAudioMute();
    });

    window.addEventListener('blur', () => {
      this.isTabHidden = true;
      this.syncAudioMute();
    });

    window.addEventListener('focus', () => {
      this.isTabHidden = false;
      this.syncAudioMute();
    });

    // Check URL param fallback for local testing (?muteAudio=true)
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('muteAudio') === 'true') {
        this.platformMuted = true;
        this.syncAudioMute();
      }
    } catch {}

    // 1. Playhop / YaGames SDK
    if (window.YaGames?.init) {
      this.ensurePlayhopInit();
    }

    // 2. CrazyGames SDK (if present on host)
    if (window.CrazyGames?.SDK) {
      this.ensureCrazyGamesInit();
    }

    // 3. Poki SDK (if present on host)
    if (window.PokiSDK && typeof window.PokiSDK.init === 'function') {
      window.PokiSDK.init().catch(() => {});
    }
  }

  /**
   * Notify Playhop (LoadingAPI.ready) that the game finished loading and is interactive
   */
  public hasActivePortalSDK(): boolean {
    if (typeof window === 'undefined') return false;
    return Boolean(
      this.ysdk?.adv?.showRewardedVideo ||
        (this.cgInitialized && window.CrazyGames?.SDK?.ad?.requestAd) ||
        window.PokiSDK?.rewardedBreak
    );
  }

  public async gameReady() {
    this.isGameReadySent = true;
    try {
      const sdk = await this.ensurePlayhopInit();
      sdk?.features?.LoadingAPI?.ready?.();
    } catch {}
  }

  private onAdStart() {
    this.isAdPlaying = true;
    this.syncAudioMute();
  }

  private onAdEnd() {
    this.isAdPlaying = false;
    this.syncAudioMute();
  }

  /**
   * Show a fullscreen / interstitial ad (Playhop: showFullscreenAdv)
   */
  public async showInterstitialAd(forced: boolean = false): Promise<boolean> {
    const now = Date.now();
    if (!forced && now - this.lastInterstitialTime < this.INTERSTITIAL_COOLDOWN_MS) {
      return false;
    }

    this.onAdStart();

    try {
      // 1. Playhop / YaGames SDK
      const ysdk = await this.ensurePlayhopInit();
      if (ysdk?.adv?.showFullscreenAdv) {
        await new Promise<void>((resolve) => {
          let done = false;
          const finish = () => {
            if (!done) {
              done = true;
              resolve();
            }
          };
          ysdk.adv!.showFullscreenAdv!({
            callbacks: {
              onOpen: () => this.onAdStart(),
              onClose: () => finish(),
              onError: () => finish(),
            },
          });
          setTimeout(finish, 45000);
        });
        this.lastInterstitialTime = Date.now();
        return true;
      }

      // 2. CrazyGames SDK v3
      if (window.CrazyGames?.SDK?.ad?.requestAd) {
        const ready = await this.ensureCrazyGamesInit();
        if (ready) {
          await new Promise<void>((resolve) => {
            let done = false;
            const finish = () => {
              if (!done) {
                done = true;
                resolve();
              }
            };
            window.CrazyGames!.SDK!.ad!.requestAd('midgame', {
              adStarted: () => this.onAdStart(),
              adFinished: () => finish(),
              adError: () => finish(),
            });
            setTimeout(finish, 45000);
          });
          this.lastInterstitialTime = Date.now();
          return true;
        }
      }

      // 3. Poki SDK
      if (window.PokiSDK?.commercialBreak) {
        await window.PokiSDK.commercialBreak();
        this.lastInterstitialTime = Date.now();
        return true;
      }

      // 4. Standalone / Outside Portal
      this.lastInterstitialTime = Date.now();
      return true;
    } catch (e) {
      console.warn('[PortalAds] Error showing interstitial ad:', e);
      return false;
    } finally {
      this.onAdEnd();
    }
  }

  /**
   * Show a rewarded video ad (Playhop: showRewardedVideo)
   */
  public async showRewardedAd(): Promise<boolean> {
    this.onAdStart();

    try {
      // 1. Playhop / YaGames SDK
      const ysdk = await this.ensurePlayhopInit();
      if (ysdk?.adv?.showRewardedVideo) {
        const rewarded = await new Promise<boolean>((resolve) => {
          let wasRewarded = false;
          let settled = false;
          const finish = (result: boolean) => {
            if (!settled) {
              settled = true;
              resolve(result);
            }
          };
          ysdk.adv!.showRewardedVideo!({
            callbacks: {
              onOpen: () => this.onAdStart(),
              onRewarded: () => {
                wasRewarded = true;
              },
              onClose: () => finish(wasRewarded),
              onError: () => finish(false),
            },
          });
          setTimeout(() => finish(wasRewarded), 60000);
        });
        return rewarded;
      }

      // 2. CrazyGames SDK v3
      if (window.CrazyGames?.SDK?.ad?.requestAd) {
        const ready = await this.ensureCrazyGamesInit();
        if (ready) {
          const rewarded = await new Promise<boolean>((resolve) => {
            let settled = false;
            const finish = (success: boolean) => {
              if (!settled) {
                settled = true;
                resolve(success);
              }
            };
            window.CrazyGames!.SDK!.ad!.requestAd('rewarded', {
              adStarted: () => this.onAdStart(),
              adFinished: () => finish(true),
              adError: () => finish(false),
            });
            setTimeout(() => finish(false), 60000);
          });
          return rewarded;
        }
      }

      // 3. Poki SDK
      if (window.PokiSDK?.rewardedBreak) {
        const success = await window.PokiSDK.rewardedBreak();
        return success ?? true;
      }

      // 4. Standalone simulation for local / direct preview testing
      return await this.simulateRewardedAd();
    } catch (e) {
      console.warn('[PortalAds] Error showing rewarded ad:', e);
      return false;
    } finally {
      this.onAdEnd();
    }
  }

  private simulateRewardedAd(): Promise<boolean> {
    return new Promise((resolve) => {
      const modal = document.createElement('div');
      modal.className = 'fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 font-sans text-white';
      modal.innerHTML = `
        <div class="bg-[#0f0728] border-2 border-cyan-400 p-6 rounded-2xl max-w-sm w-full text-center shadow-[0_0_40px_rgba(0,240,255,0.4)]">
          <div class="text-xs uppercase tracking-widest text-cyan-400 font-bold mb-2">Simulated Portal Ad</div>
          <h3 class="text-xl font-black mb-3">CYBER REWARDED STREAM</h3>
          <p class="text-sm text-gray-300 mb-5">Simulating portal video ad for local testing and developer preview...</p>
          <div class="w-full bg-black/60 rounded-full h-3 mb-4 overflow-hidden border border-cyan-500/30">
            <div id="sim-ad-progress" class="bg-cyan-400 h-full w-0 transition-all duration-300"></div>
          </div>
          <div id="sim-ad-timer" class="text-xs text-cyan-300 font-mono mb-4">Ad running: 3s</div>
          <button id="sim-ad-skip" class="text-xs text-gray-400 hover:text-white underline cursor-pointer">Skip Ad (Test)</button>
        </div>
      `;
      document.body.appendChild(modal);

      let timeLeft = 3;
      const progressBar = modal.querySelector('#sim-ad-progress') as HTMLElement;
      const timerText = modal.querySelector('#sim-ad-timer') as HTMLElement;
      const skipBtn = modal.querySelector('#sim-ad-skip') as HTMLElement;

      const interval = setInterval(() => {
        timeLeft -= 1;
        if (progressBar) progressBar.style.width = `${((3 - timeLeft) / 3) * 100}%`;
        if (timerText) timerText.innerText = timeLeft > 0 ? `Ad running: ${timeLeft}s` : 'Reward Unlocked!';
        if (timeLeft <= 0) {
          clearInterval(interval);
          cleanup(true);
        }
      }, 1000);

      skipBtn?.addEventListener('click', () => {
        clearInterval(interval);
        cleanup(true);
      });

      const cleanup = (success: boolean) => {
        if (modal.parentElement) modal.parentElement.removeChild(modal);
        resolve(success);
      };
    });
  }

  public gameplayStart() {
    try {
      this.ysdk?.features?.GameplayAPI?.start?.();
      if (this.cgInitialized) {
        window.CrazyGames?.SDK?.game?.gameplayStart?.();
      }
      window.PokiSDK?.gameplayStart?.();
    } catch {}
  }

  public gameplayStop() {
    try {
      this.ysdk?.features?.GameplayAPI?.stop?.();
      if (this.cgInitialized) {
        window.CrazyGames?.SDK?.game?.gameplayStop?.();
      }
      window.PokiSDK?.gameplayStop?.();
    } catch {}
  }

  public happytime() {
    try {
      if (this.cgInitialized) {
        window.CrazyGames?.SDK?.game?.happytime?.();
      }
      window.PokiSDK?.happyTime?.(1.0);
    } catch {}
  }
}

export const portalAds = new PortalAdsManager();
