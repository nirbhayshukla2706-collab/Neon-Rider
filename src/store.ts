import { create } from 'zustand';
import { musicManager } from './utils/musicManager';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'extreme';
export type GameStatus = 'start' | 'difficulty' | 'levels' | 'playing' | 'paused' | 'levelcomplete' | 'gameover';
export type PowerUpType = 'shield' | 'boost' | 'weapon';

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

export const getObstacleCount = (diff: Difficulty): number => {
  // Reduced obstacles as requested by user ("remove some red obstacles in each difficulty")
  switch (diff) {
    case 'easy': return 6;     // Very forgiving, gentle dodging
    case 'medium': return 9;    // Balanced
    case 'hard': return 13;    // Challenging
    case 'extreme': return 16; // Extreme reflex, but down from original 24
  }
};

export const getPowerupCount = (diff: Difficulty): number => {
  // User requirement: "in extreme difficulty... should have less gems which give you power"
  switch (diff) {
    case 'easy': return 5;
    case 'medium': return 3;
    case 'hard': return 2;
    case 'extreme': return 1; // Scarce power gems
  }
};

export const getInitialSpeed = (diff: Difficulty, level = 1): number => {
  const levelBonus = (level - 1) * 0.015;
  switch (diff) {
    case 'easy': return 0.32 + levelBonus;
    case 'medium': return 0.46 + levelBonus;
    case 'hard': return 0.62 + levelBonus;
    case 'extreme': return 0.82 + levelBonus;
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
  hapticsEnabled: boolean;
  shield: boolean;
  weaponEndTime: number;
  boostEndTime: number;
  shipColor: string;
  unlockedLevels: Record<Difficulty, number>;
  levelHighScores: Record<string, number>;

  // Actions
  setShipColor: (color: string) => void;
  setGraphicsQuality: (quality: 'optimized' | 'ultra') => void;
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
  toggleMute: () => void;
  activatePowerup: (type: 'shield' | 'weapon' | 'boost') => void;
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
  speed: 0.46,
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
  hapticsEnabled: getSavedHaptics(),
  shield: false,
  weaponEndTime: 0,
  boostEndTime: 0,
  shipColor: '#00f0ff',
  unlockedLevels: getSavedUnlockedLevels(),
  levelHighScores: getSavedLevelHighScores(),

  setShipColor: (shipColor) => set({ shipColor }),
  setGraphicsQuality: (graphicsQuality) => {
    try {
      localStorage.setItem('neon_rider_graphics_quality', graphicsQuality);
    } catch {}
    set({ graphicsQuality });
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
    // Increased ring score points as requested ("add some score points in each level")
    const mult = getScoreMultiplier(state.difficulty);
    const ringPoints = Math.round(60 * mult); // 60 for easy, 90 for medium, 120 for hard, 180 for extreme
    const newScore = state.score + ringPoints;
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
    if (state.boostEndTime > Date.now() || state.isCrossingFinish) return state; // Invincible during boost or finish
    if (state.shield) {
      triggerHaptic([30, 40, 30]);
      return { shield: false };
    }
    triggerHaptic([70, 50, 80]);
    const newHealth = state.health - 1;
    if (newHealth <= 0) {
      return { health: 0, status: 'gameover' };
    }
    return { health: newHealth };
  }),

  increaseSpeed: (delta) => set((state) => {
    // Gradual acceleration by exactly 0.05 per second
    return { speed: state.speed + 0.05 * delta };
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
    const distanceGain = effectiveSpeed * delta * 45;
    const newDist = state.distance + distanceGain;

    // Award passive flight points per second ("add some score points in each level")
    const scoreAdd = Math.round(delta * 20 * getScoreMultiplier(state.difficulty));
    const newScore = state.score + scoreAdd;
    const newHigh = Math.max(newScore, state.highScore);

    if (newHigh > state.highScore) {
      try {
        localStorage.setItem('neon_rider_high_score', newHigh.toString());
      } catch {}
    }

    // Check if target level distance reached
    if (newDist >= state.targetDistance) {
      if (!state.isCrossingFinish) {
        get().crossFinishLine();
      }
      return;
    }

    set({ distance: newDist, score: newScore, highScore: newHigh });
  },

  setStatus: (status) => {
    if (status === 'start') {
      musicManager.playTheme('start');
    } else if (status === 'difficulty' || status === 'levels') {
      musicManager.playTheme('difficulty');
    } else if (status === 'playing') {
      musicManager.playTheme('game');
    }
    set({ status });
  },

  togglePause: () => set((state) => {
    if (state.status === 'playing') return { status: 'paused' };
    if (state.status === 'paused') return { status: 'playing' };
    return state;
  }),

  startLevel: (diff, level) => {
    musicManager.setDifficulty(diff);
    musicManager.playTheme('game');
    const maxHealth = getMaxHealth(diff);
    const targetDistance = getLevelTargetDistance(diff, level);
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
      weaponEndTime: 0,
      boostEndTime: 0,
      isCrossingFinish: false,
    });
  },

  startGame: (difficulty, level = 1) => {
    const diff = difficulty || get().difficulty;
    get().startLevel(diff, level);
  },

  completeLevel: () => {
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

  activatePowerup: (type) => {
    triggerHaptic(30);
    const now = Date.now();
    const bonus = Math.round(50 * getScoreMultiplier(get().difficulty));
    const newScore = get().score + bonus;

    if (type === 'boost') {
      musicManager.setBoostActive(true);
      setTimeout(() => {
        if (Date.now() >= get().boostEndTime) {
          musicManager.setBoostActive(false);
        }
      }, 3600);
    }

    set((state) => {
      if (type === 'shield') return { shield: true, score: newScore };
      if (type === 'weapon') return { weaponEndTime: Math.max(state.weaponEndTime, now) + 5000, score: newScore };
      if (type === 'boost') return { boostEndTime: Math.max(state.boostEndTime, now) + 3500, score: newScore };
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
};
