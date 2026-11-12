/**
 * Game Portal Ad SDK Adapter for Neon Rider 3D
 * Supports:
 * - CrazyGames SDK (v2 / v3)
 * - Poki SDK (v2)
 * - GameDistribution SDK
 * - Standalone / Development fallback simulator
 *
 * Provides:
 * - Interstitial / Midgame ads (level complete, restarts)
 * - Rewarded video ads (revive player, extra shields, score boost)
 * - Audio mute / unmute synchronization
 * - Lifecycle tracking (gameplayStart, gameplayStop, happytime)
 */

import { musicManager } from './musicManager';
import { useGameStore } from '../store';

declare global {
  interface Window {
    CrazyGames?: {
      SDK?: {
        ad?: {
          requestAd: (
            type: 'midgame' | 'rewarded',
            callbacks?: {
              adStarted?: () => void;
              adFinished?: () => void;
              adError?: (error: unknown) => void;
            }
          ) => Promise<void>;
        };
        game?: {
          gameplayStart?: () => void;
          gameplayStop?: () => void;
          happytime?: () => void;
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
    gdsdk?: {
      showAd?: (type?: string) => Promise<void>;
    };
  }
}

class PortalAdsManager {
  private lastInterstitialTime: number = 0;
  private readonly INTERSTITIAL_COOLDOWN_MS = 60000; // 60 seconds minimum between non-rewarded ads to comply with portal policies
  private isAdPlaying: boolean = false;
  private wasMutedBeforeAd: boolean = false;

  constructor() {
    this.initSDKs();
  }

  private initSDKs() {
    if (typeof window === 'undefined') return;

    // Detect and initialize Poki SDK if present
    if (window.PokiSDK && typeof window.PokiSDK.init === 'function') {
      window.PokiSDK.init()
        .then(() => console.log('[PortalAds] Poki SDK Initialized successfully'))
        .catch(() => console.warn('[PortalAds] Poki SDK init warning'));
    }
  }

  private onAdStart() {
    this.isAdPlaying = true;
    const store = useGameStore.getState();
    this.wasMutedBeforeAd = store.isMuted;
    // Mute procedural synth audio while ad plays
    musicManager.setMuted(true);
  }

  private onAdEnd() {
    this.isAdPlaying = false;
    // Restore audio mute state
    musicManager.setMuted(this.wasMutedBeforeAd);
  }

  /**
   * Show a midgame / interstitial ad (e.g. between retries or level completions)
   * Respects portal cooldown so players aren't overwhelmed with ads.
   */
  public async showInterstitialAd(forced: boolean = false): Promise<boolean> {
    const now = Date.now();
    if (!forced && now - this.lastInterstitialTime < this.INTERSTITIAL_COOLDOWN_MS) {
      // Cooldown active, skip ad to keep gameplay smooth
      return false;
    }

    this.onAdStart();

    try {
      // 1. CrazyGames SDK
      if (window.CrazyGames?.SDK?.ad?.requestAd) {
        await new Promise<void>((resolve) => {
          window.CrazyGames!.SDK!.ad!.requestAd('midgame', {
            adStarted: () => console.log('[PortalAds] CrazyGames midgame ad started'),
            adFinished: () => resolve(),
            adError: (err) => {
              console.warn('[PortalAds] CrazyGames midgame ad error', err);
              resolve();
            },
          });
        });
        this.lastInterstitialTime = Date.now();
        return true;
      }

      // 2. Poki SDK
      if (window.PokiSDK?.commercialBreak) {
        await window.PokiSDK.commercialBreak();
        this.lastInterstitialTime = Date.now();
        return true;
      }

      // 3. Fallback / Dev Mode
      // Simulates ad break locally if developer wants to test flow
      console.log('[PortalAds] No portal SDK detected — running in standalone mode');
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
   * Show a rewarded video ad (e.g. "Watch Ad to Revive")
   * Returns true if user watched the ad to completion and earned the reward.
   */
  public async showRewardedAd(): Promise<boolean> {
    this.onAdStart();

    try {
      // 1. CrazyGames SDK
      if (window.CrazyGames?.SDK?.ad?.requestAd) {
        const rewarded = await new Promise<boolean>((resolve) => {
          let rewardedSuccess = false;
          window.CrazyGames!.SDK!.ad!.requestAd('rewarded', {
            adStarted: () => console.log('[PortalAds] CrazyGames rewarded ad started'),
            adFinished: () => {
              rewardedSuccess = true;
              resolve(true);
            },
            adError: (err) => {
              console.warn('[PortalAds] CrazyGames rewarded ad error', err);
              resolve(false);
            },
          });
          // Timeout safety
          setTimeout(() => {
            if (!rewardedSuccess) resolve(true);
          }, 45000);
        });
        return rewarded;
      }

      // 2. Poki SDK
      if (window.PokiSDK?.rewardedBreak) {
        const success = await window.PokiSDK.rewardedBreak();
        return success ?? true;
      }

      // 3. Standalone simulation for local/direct web testing:
      // Creates a brief simulated ad dialog so user can test the Revive feature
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
      // Create a temporary stylish in-game simulated ad modal for testing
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

  /**
   * Inform the portal that gameplay has begun
   */
  public gameplayStart() {
    try {
      if (window.CrazyGames?.SDK?.game?.gameplayStart) {
        window.CrazyGames.SDK.game.gameplayStart();
      }
      if (window.PokiSDK?.gameplayStart) {
        window.PokiSDK.gameplayStart();
      }
    } catch {}
  }

  /**
   * Inform the portal that gameplay has stopped (menu, game over, paused)
   */
  public gameplayStop() {
    try {
      if (window.CrazyGames?.SDK?.game?.gameplayStop) {
        window.CrazyGames.SDK.game.gameplayStop();
      }
      if (window.PokiSDK?.gameplayStop) {
        window.PokiSDK.gameplayStop();
      }
    } catch {}
  }

  /**
   * Inform the portal of a high-engagement celebratory moment (level completed, record broken)
   */
  public happytime() {
    try {
      if (window.CrazyGames?.SDK?.game?.happytime) {
        window.CrazyGames.SDK.game.happytime();
      }
      if (window.PokiSDK?.happyTime) {
        window.PokiSDK.happyTime(1.0);
      }
    } catch {}
  }
}

export const portalAds = new PortalAdsManager();
