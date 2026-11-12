import { create } from 'zustand';
import { musicManager } from './utils/musicManager';
import { submitScoreToLeaderboard } from './lib/leaderboardService';
import { portalAds } from './utils/portalAds';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'extreme';
export type GameStatus = 'start' | 'difficulty' | 'levels' | 'playing' | 'paused' | 'levelcomplete' | 'gameover';
export type PowerUpType = 'shield' | 'boost' | 'weapon';
export type RenderResolution = 'standard' | 'high' | 'native';

export interface LevelConfig {
  level: number;
  title: string;
  subtitle: string;
}

export const LEVEL_CONFIGS: LevelConfig[] = [
  { level: 1, title: 'NEON RUNWAY', subtitle: 'Initiation orbital vector' },
  { level: 2, title: 'CYBER MATRIX', subtitle: 'Digital data streaming grid' },
  { level: 3, title: 'PHOTON HIGHWAY', subtitle: 'Charged light conduit' },
  { level: 4, title: 'ASTEROID DRIFT', subtitle: 'Celestial hazard perimeter' },
  { level: 5, title: 'PLASMA CORRIDOR', subtitle: 'Overcharged reactor flux' },
  { level: 6, title: 'SOLAR WIND', subtitle: 'Stellar flare slipstream' },
  { level: 7, title: 'VORTEX RIFT', subtitle: 'Gravitational anomaly sector' },
  { level: 8, title: 'DARK NEBULA', subtitle: 'Cosmic shadow passage' },
  { level: 9, title: 'WARP CANYON', subtitle: 'Sub-light space compression' },
  { level: 10, title: 'HYPERDRIVE APEX', subtitle: 'Terminal velocity finale' },
];

export const getBaseFinishDistance = (diff: Difficulty): number => {
  // User requested: 500m in easy, 900m in medium, and so on
  switch (diff) {
    case 'easy': return 500;
    case 'medium': return 900;
    case 'hard': return 1300;
    case 'extreme': return 1800;
  }
};

export const getLevelTargetDistance = (diff: Difficulty, level: number): number => {
  const base = getBaseFinishDistance(diff);
  const step = diff === 'easy' ? 50 : diff === 'medium' ? 80 : diff === 'hard' ? 110 : 150;
  return base + (level - 1) * step;
};

export const getLevelTargetScore = (diff: Difficulty, level: number): number => {
  const dist = getLevelTargetDistance(diff, level);
  const mult = getScoreMultiplier(diff);
  return Math.round(dist * 1.5 * mult);
};

export const getMaxHealth = (diff: Difficulty): number => {
  switch (diff) {
    case 'easy': return 6;    // User requirement: 6 hearts
    case 'medium': return 5;  // Balanced 5 hearts
    case 'hard': return 4;    // User requirement: 4 hearts
    case 'extreme': return 3; // User requirement: 3 hearts
  }
};

export const getObstacleCount = (diff: Difficulty, level: number = 1): number => {
  const lvl = Math.max(1, Math.min(10, level));
  switch (diff) {
    case 'easy':
      // Level 1: 6 hazards, Level 2: 9 hazards, Level 3: 11 hazards, Level 4: 13 hazards...
      return 6 + Math.round((lvl - 1) * 2.2);
    case 'medium':
      // Level 1: 10 hazards, Level 2: 13 hazards, Level 3: 15 hazards...
      return 10 + Math.round((lvl - 1) * 2.4);
    case 'hard':
      // Level 1: 15 hazards, Level 2: 18 hazards, Level 3: 21 hazards...
      return 15 + Math.round((lvl - 1) * 2.5);
    case 'extreme':
      // Level 1: 20 hazards, Level 2: 24 hazards, Level 3: 28 hazards...
      return 20 + Math.round((lvl - 1) * 2.8);
  }
};

export const getPowerupCount = (diff: Difficulty, level: number = 1): number => {
  const lvl = Math.max(1, Math.min(10, level));
  switch (diff) {
    case 'easy':
      // Level 1 has 5 powerups; as levels progress, powerups become slightly scarcer
      return Math.max(2, 5 - Math.floor((lvl - 1) / 3));
    case 'medium':
      return Math.max(2, 4 - Math.floor((lvl - 1) / 4));
    case 'hard':
      return Math.max(1, 3 - Math.floor((lvl - 1) / 5));
    case 'extreme':
      return 1;
  }
};

export const getInitialSpeed = (diff: Difficulty, level: number = 1): number => {
  const lvl = Math.max(1, Math.min(10, level));
  // Noticeable speed step per level: Level 2 is distinctly faster and more challenging than Level 1
  const step = diff === 'easy' ? 0.05 : diff === 'medium' ? 0.055 : diff === 'hard' ? 0.06 : 0.065;
  const levelBonus = (lvl - 1) * step;
  switch (diff) {
    case 'easy': return 0.30 + levelBonus;    // L1: 0.30, L2: 0.35, L3: 0.40...
    case 'medium': return 0.42 + levelBonus;  // L1: 0.42, L2: 0.475, L3: 0.53...
    case 'hard': return 0.56 + levelBonus;    // L1: 0.56, L2: 0.62, L3: 0.68...
    case 'extreme': return 0.74 + levelBonus; // L1: 0.74, L2: 0.805, L3: 0.87...
  }
};

export const getScoreMultiplier = (diff: Difficulty): number => {
  switch (diff) {
    case 'easy': return 1.0;
    case 'medium': return 1.5;
    case 'hard': return 2.0;
    case 'extreme': return 3.0;
  }
};

export type PowerupType = 'shield' | 'weapon' | 'boost' | 'magnet';

interface GameState {
  score: number;
  highScore: number;
  ringsCollected: number;
  status: GameStatus;
  speed: number;
  difficulty: Difficulty;
  currentLevel: number;
  health: number;
  maxHealth: number;
  distance: number;
  targetDistance: number;
  isCrossingFinish: boolean;
  isMuted: boolean;
  musicVolume: number;
  graphicsQuality: 'optimized' | 'ultra';
  renderResolution: RenderResolution;
  hapticsEnabled: boolean;
  shield: boolean;
  shieldEndTime: number;
  weaponEndTime: number;
  boostEndTime: number;
  magnetEndTime: number;
  shipColor: string;
  hasRevivedThisRun: boolean;
  unlockedLevels: Record<Difficulty, number>;
  levelHighScores: Record<string, number>;

  // Actions
  setShipColor: (color: string) => void;
  setGraphicsQuality: (quality: 'optimized' | 'ultra') => void;
  setRenderResolution: (resolution: RenderResolution) => void;
  toggleHaptics: () => void;
  setMusicVolume: (volume: number) => void;
  incScore: (amount?: number) => void;
  collectRing: () => void;
  takeDamage: () => void;
  increaseSpeed: (delta: number) => void;
  updateDistance: (delta: number) => void;
  crossFinishLine: () => void;
  setStatus: (status: GameStatus) => void;
  setDifficulty: (diff: Difficulty) => void;
  setCurrentLevel: (level: number) => void;
  startLevel: (diff: Difficulty, level: number) => void;
  startGame: (difficulty?: Difficulty, level?: number) => void;
  completeLevel: () => void;
  nextLevel: () => void;
  togglePause: () => void;
  reset: () => void;
  revivePlayer: () => void;
  toggleMute: () => void;
  activatePowerup: (type: PowerupType) => void;
  unlockAll: () => void;
}

const getSavedHighScore = (): number => {
  try {
    const saved = localStorage.getItem('neon_rider_high_score');
    return saved ? parseInt(saved, 10) || 0 : 0;
  } catch {
    return 0;
  }
};

const getSavedUnlockedLevels = (): Record<Difficulty, number> => {
  try {
    const saved = localStorage.getItem('neon_rider_unlocked_levels');
    if (saved) return JSON.parse(saved);
  } catch {}
  return {
    easy: 1,
    medium: 1,
    hard: 1,
    extreme: 1,
  };
};

const getSavedLevelHighScores = (): Record<string, number> => {
  try {
    const saved = localStorage.getItem('neon_rider_level_scores');
    if (saved) return JSON.parse(saved);
  } catch {}
  return {};
};

export const isMobileDevice = (): boolean => {
  if (typeof window === 'undefined') return false;
  return (
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0
  );
};

export const triggerHaptic = (pattern: number | number[] = 20) => {
  try {
    const enabled = useGameStore.getState().hapticsEnabled;
    if (enabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  } catch {}
};

const getSavedGraphicsQuality = (): 'optimized' | 'ultra' => {
  try {
    const saved = localStorage.getItem('neon_rider_graphics_quality');
    if (saved === 'optimized' || saved === 'ultra') return saved;
  } catch {}
  // Default to optimized on mobile/Android for buttery smooth 60fps
  return isMobileDevice() ? 'optimized' : 'ultra';
};

const getSavedRenderResolution = (): RenderResolution => {
  try {
    const saved = localStorage.getItem('neon_rider_render_resolution');
    if (saved === 'standard' || saved === 'high' || saved === 'native') return saved;
  } catch {}
  return isMobileDevice() ? 'standard' : 'high';
};

const getSavedHaptics = (): boolean => {
  try {
    const saved = localStorage.getItem('neon_rider_haptics');
    if (saved !== null) return saved === 'true';
  } catch {}
  return true;
};

const getSavedMusicVolume = (): number => {
  try {
    const saved = localStorage.getItem('neon_rider_music_vol');
    if (saved !== null) return parseFloat(saved) || 0.45;
  } catch {}
  return 0.45;
};

export const useGameStore = create<GameState>((set, get) => ({
  score: 0,
  highScore: getSavedHighScore(),
  ringsCollected: 0,
  status: 'start',
  speed: 0.32,
  difficulty: 'easy',
  currentLevel: 1,
  health: 6,
  maxHealth: 6,
  distance: 0,
  targetDistance: getLevelTargetDistance('easy', 1),
  isCrossingFinish: false,
  isMuted: false,
  musicVolume: getSavedMusicVolume(),
  graphicsQuality: getSavedGraphicsQuality(),
  renderResolution: getSavedRenderResolution(),
  hapticsEnabled: getSavedHaptics(),
  shield: false,
  shieldEndTime: 0,
  weaponEndTime: 0,
  boostEndTime: 0,
  magnetEndTime: 0,
  shipColor: '#00f0ff',
  hasRevivedThisRun: false,
  unlockedLevels: getSavedUnlockedLevels(),
  levelHighScores: getSavedLevelHighScores(),

  setShipColor: (shipColor) => set({ shipColor }),
  setGraphicsQuality: (graphicsQuality) => {
    try {
      localStorage.setItem('neon_rider_graphics_quality', graphicsQuality);
    } catch {}
    set({ graphicsQuality });
  },
  setRenderResolution: (renderResolution) => {
    try {
      localStorage.setItem('neon_rider_render_resolution', renderResolution);
    } catch {}
    set({ renderResolution });
  },
  toggleHaptics: () => {
    const newVal = !get().hapticsEnabled;
    try {
      localStorage.setItem('neon_rider_haptics', newVal.toString());
    } catch {}
    set({ hapticsEnabled: newVal });
  },
  setMusicVolume: (volume: number) => {
    try {
      localStorage.setItem('neon_rider_music_vol', volume.toString());
    } catch {}
    musicManager.setVolume(volume);
    set({ musicVolume: volume });
  },
  setDifficulty: (difficulty) => {
    musicManager.setDifficulty(difficulty);
    const maxHealth = getMaxHealth(difficulty);
    const targetDistance = getLevelTargetDistance(difficulty, get().currentLevel);
    set({ difficulty, maxHealth, health: maxHealth, targetDistance });
  },
  setCurrentLevel: (currentLevel) => {
    const targetDistance = getLevelTargetDistance(get().difficulty, currentLevel);
    set({ currentLevel, targetDistance });
  },
  toggleMute: () => {
    const newMuted = !get().isMuted;
    musicManager.setMuted(newMuted);
    set({ isMuted: newMuted });
  },

  incScore: (baseAmount = 10) => set((state) => {
    const mult = getScoreMultiplier(state.difficulty);
    const amount = Math.round(baseAmount * mult);
    const newScore = state.score + amount;
    gameRefs.score = newScore;
    gameRefs.scoreAccumulator = newScore;
    const newHigh = Math.max(newScore, state.highScore);
    if (newHigh > state.highScore) {
      try {
        localStorage.setItem('neon_rider_high_score', newHigh.toString());
      } catch {}
    }
    return { score: newScore, highScore: newHigh };
  }),

  collectRing: () => set((state) => {
    triggerHaptic(20);
    // Ring score points
    const mult = getScoreMultiplier(state.difficulty);
    const ringPoints = Math.round(60 * mult); // 60 for easy, 90 for medium, 120 for hard, 180 for extreme
    const newScore = state.score + ringPoints;
    gameRefs.score = newScore;
    gameRefs.scoreAccumulator = newScore;
    const newHigh = Math.max(newScore, state.highScore);
    if (newHigh > state.highScore) {
      try {
        localStorage.setItem('neon_rider_high_score', newHigh.toString());
      } catch {}
    }
    return {
      score: newScore,
      highScore: newHigh,
      ringsCollected: state.ringsCollected + 1,
    };
  }),

  takeDamage: () => set((state) => {
    if (state.status !== 'playing' || state.isCrossingFinish) return state;

    // Check if Shield Gem power is active (protects aircraft from impact)
    const isShieldActive = state.shield || state.shieldEndTime > Date.now();
    if (isShieldActive) {
      triggerHaptic(25);
      gameRefs.damageToast = 'SHIELD DEFLECTED IMPACT!';
      gameRefs.damageToastTime = Date.now() + 1000;
      return { shield: false, shieldEndTime: 0 };
    }

    triggerHaptic([70, 50, 80]);

    // Requirement: If you touch an obstacle, you lose some speed, 1 heart and 5 score points.
    // 1. Lose 1 heart
    const newHealth = Math.max(0, state.health - 1);

    // 2. Lose 5 score points (score cannot drop below 0)
    const newScore = Math.max(0, state.score - 5);
    gameRefs.score = newScore;
    gameRefs.scoreAccumulator = newScore;

    // 3. Lose some speed (impact deceleration penalty)
    const minCruiseSpeed = getInitialSpeed(state.difficulty, state.currentLevel) * 0.7;
    const speedLoss = 0.12;
    const newSpeed = Math.max(minCruiseSpeed, state.speed - speedLoss);

    // Flash and notification toast for player awareness
    gameRefs.damageFlash = Date.now() + 350;
    gameRefs.damageToast = '-5 PTS • SPEED REDUCED • -1 HEART';
    gameRefs.damageToastTime = Date.now() + 1400;

    if (newHealth <= 0) {
      // Auto-submit high score to leaderboard on crash
      submitScoreToLeaderboard({
        score: Math.max(newScore, state.highScore),
        level: state.currentLevel,
        difficulty: state.difficulty,
        rings: state.ringsCollected,
      }).catch(console.error);

      return { health: 0, speed: newSpeed, score: newScore, status: 'gameover', shield: false, shieldEndTime: 0 };
    }
    return { health: newHealth, speed: newSpeed, score: newScore, shield: false, shieldEndTime: 0 };
  }),

  increaseSpeed: (delta) => set((state) => {
    // Dynamic progressive acceleration during flight scaled with level
    const accelRate = 0.02 + (state.currentLevel - 1) * 0.004;
    return { speed: state.speed + accelRate * delta };
  }),

  crossFinishLine: () => {
    const state = get();
    if (state.isCrossingFinish || state.status !== 'playing') return;
    triggerHaptic([40, 60, 40, 80, 100]);
    set({ isCrossingFinish: true, distance: state.targetDistance });
    // After brief celebration, complete level
    setTimeout(() => {
      get().completeLevel();
    }, 750);
  },

  updateDistance: (delta) => {
    const state = get();
    if (state.status !== 'playing') return;

    const isBoost = state.boostEndTime > Date.now();
    const effectiveSpeed = isBoost ? state.speed * 1.8 : state.speed;
    // Distance meters in game units
    const distanceGain = effectiveSpeed * delta * 50;
    gameRefs.distance += distanceGain;
    const currentDist = gameRefs.distance;

    // THE FASTER YOU GO, THE FASTER YOU SCORE!
    // Passive score accumulation is directly proportional to flight velocity (effectiveSpeed).
    // Flying faster or triggering Boost Gem significantly increases score points gained per second!
    const speedScoreRate = effectiveSpeed * 75 * getScoreMultiplier(state.difficulty);
    gameRefs.scoreAccumulator = (gameRefs.scoreAccumulator ?? gameRefs.score) + delta * speedScoreRate;
    gameRefs.score = Math.floor(gameRefs.scoreAccumulator);

    // Check if target level distance reached
    if (currentDist >= state.targetDistance) {
      if (!state.isCrossingFinish) {
        get().crossFinishLine();
      }
      return;
    }

    // Throttle React state store updates to 10Hz (every 100ms) to eliminate React re-render lag!
    const now = Date.now();
    if (now - gameRefs.lastStoreSync > 100) {
      gameRefs.lastStoreSync = now;
      const newScore = gameRefs.score;
      const newHigh = Math.max(newScore, state.highScore);
      if (newHigh > state.highScore) {
        try {
          localStorage.setItem('neon_rider_high_score', newHigh.toString());
        } catch {}
      }
      set({ distance: currentDist, score: newScore, highScore: newHigh });
    }
  },

  setStatus: (status) => {
    if (status === 'start') {
      portalAds.gameplayStop();
      musicManager.playTheme('start');
    } else if (status === 'difficulty' || status === 'levels') {
      portalAds.gameplayStop();
      musicManager.playTheme('difficulty');
    } else if (status === 'playing') {
      portalAds.gameplayStart();
      musicManager.playTheme('game');
    } else if (status === 'gameover' || status === 'paused' || status === 'levelcomplete') {
      portalAds.gameplayStop();
    }
    set({ status });
  },

  togglePause: () => set((state) => {
    if (state.status === 'playing') {
      portalAds.gameplayStop();
      return { status: 'paused' };
    }
    if (state.status === 'paused') {
      portalAds.gameplayStart();
      return { status: 'playing' };
    }
    return state;
  }),

  startLevel: (diff, level) => {
    portalAds.gameplayStart();
    musicManager.setDifficulty(diff);
    musicManager.playTheme('game');
    const maxHealth = getMaxHealth(diff);
    const targetDistance = getLevelTargetDistance(diff, level);
    gameRefs.distance = 0;
    gameRefs.score = 0;
    gameRefs.scoreAccumulator = 0;
    gameRefs.damageToast = '';
    gameRefs.damageToastTime = 0;
    gameRefs.lastStoreSync = Date.now();
    set({
      difficulty: diff,
      currentLevel: level,
      targetDistance,
      distance: 0,
      score: 0,
      ringsCollected: 0,
      health: maxHealth,
      maxHealth: maxHealth,
      status: 'playing',
      speed: getInitialSpeed(diff, level),
      shield: false,
      shieldEndTime: 0,
      weaponEndTime: 0,
      boostEndTime: 0,
      magnetEndTime: 0,
      isCrossingFinish: false,
      hasRevivedThisRun: false,
    });
  },

  startGame: (difficulty, level = 1) => {
    const diff = difficulty || get().difficulty;
    get().startLevel(diff, level);
  },

  completeLevel: () => {
    portalAds.happytime();
    const state = get();
    const diff = state.difficulty;
    const currentLvl = state.currentLevel;

    // Bonus points on completing level!
    const levelBonus = 1000 * currentLvl * getScoreMultiplier(diff);
    const finalScore = state.score + levelBonus;
    const newHigh = Math.max(finalScore, state.highScore);

    // Save level score
    const key = `${diff}_level_${currentLvl}`;
    const levelScores = { ...state.levelHighScores, [key]: Math.max(finalScore, state.levelHighScores[key] || 0) };
    try {
      localStorage.setItem('neon_rider_level_scores', JSON.stringify(levelScores));
      localStorage.setItem('neon_rider_high_score', newHigh.toString());
    } catch {}

    // Unlock next level if available
    const nextLvl = Math.min(currentLvl + 1, 10);
    const unlocked = { ...state.unlockedLevels };
    if (nextLvl > (unlocked[diff] || 1)) {
      unlocked[diff] = nextLvl;
      try {
        localStorage.setItem('neon_rider_unlocked_levels', JSON.stringify(unlocked));
      } catch {}
    }

    // Auto-submit high score to leaderboard on completing level
    submitScoreToLeaderboard({
      score: newHigh,
      level: currentLvl,
      difficulty: diff,
      rings: state.ringsCollected,
    }).catch(console.error);

    set({
      score: finalScore,
      highScore: newHigh,
      status: 'levelcomplete',
      unlockedLevels: unlocked,
      levelHighScores: levelScores,
      isCrossingFinish: false,
    });
  },

  nextLevel: () => {
    const state = get();
    const nextLvl = Math.min(state.currentLevel + 1, 10);
    get().startLevel(state.difficulty, nextLvl);
  },

  reset: () => {
    const state = get();
    get().startLevel(state.difficulty, state.currentLevel);
  },

  revivePlayer: () => {
    const state = get();
    if (state.status !== 'playing' && state.status !== 'gameover') return;
    portalAds.gameplayStart();
    const now = Date.now();
    const restoredHealth = Math.min(state.maxHealth, Math.max(2, Math.floor(state.maxHealth / 2)));
    gameRefs.damageFlash = 0;
    gameRefs.damageToast = 'SYSTEM REVIVED! SHIELD ACTIVE';
    gameRefs.damageToastTime = now + 3000;
    musicManager.playTheme('game');
    triggerHaptic([40, 80, 120]);
    set({
      status: 'playing',
      health: restoredHealth,
      shield: true,
      shieldEndTime: now + 4000,
      hasRevivedThisRun: true,
    });
  },

  activatePowerup: (type) => {
    triggerHaptic(30);
    const now = Date.now();
    const bonus = Math.round(50 * getScoreMultiplier(get().difficulty));
    const newScore = get().score + bonus;
    gameRefs.score = newScore;
    gameRefs.scoreAccumulator = newScore;

    if (type === 'boost') {
      musicManager.setBoostActive(true);
      setTimeout(() => {
        if (Date.now() >= get().boostEndTime) {
          musicManager.setBoostActive(false);
        }
      }, 4600);
    }

    set((state) => {
      if (type === 'shield') return { shield: true, shieldEndTime: Math.max(state.shieldEndTime, now) + 7000, score: newScore };
      if (type === 'weapon') return { weaponEndTime: Math.max(state.weaponEndTime, now) + 6000, score: newScore };
      if (type === 'boost') return { boostEndTime: Math.max(state.boostEndTime, now) + 4500, score: newScore };
      if (type === 'magnet') return { magnetEndTime: Math.max(state.magnetEndTime, now) + 6000, score: newScore };
      return { score: newScore };
    });
  },

  unlockAll: () => {
    const unlocked: Record<Difficulty, number> = {
      easy: 10,
      medium: 10,
      hard: 10,
      extreme: 10,
    };
    try {
      localStorage.setItem('neon_rider_unlocked_levels', JSON.stringify(unlocked));
    } catch {}
    set({ unlockedLevels: unlocked });
  },
}));

// Mutable state for the game loop to avoid React re-renders
export const gameRefs = {
  shipX: 0,
  touchX: 0,
  touchActive: false,
  lastDamageTime: 0,
  damageFlash: 0,
  damageToast: '',
  damageToastTime: 0,
  distance: 0,
  score: 0,
  scoreAccumulator: 0,
  lastStoreSync: 0,
};
