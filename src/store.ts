import { create } from 'zustand';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'extreme';
export type GameStatus = 'intro' | 'menu' | 'difficulty' | 'playing' | 'gameover';
export type PowerUpType = 'shield' | 'boost' | 'weapon';

interface GameState {
  score: number;
  status: GameStatus;
  speed: number;
  difficulty: Difficulty;
  health: number;
  isMuted: boolean;
  shield: boolean;
  weaponEndTime: number;
  boostEndTime: number;
  incScore: () => void;
  takeDamage: () => void;
  increaseSpeed: (delta: number) => void;
  setStatus: (status: GameStatus) => void;
  startGame: (difficulty: Difficulty) => void;
  reset: () => void;
  toggleMute: () => void;
  activatePowerup: (type: 'shield' | 'weapon' | 'boost') => void;
}

const getInitialSpeed = (diff: Difficulty) => {
  switch (diff) {
    case 'easy': return 0.3;
    case 'medium': return 0.5;
    case 'hard': return 0.7;
    case 'extreme': return 1.0;
    default: return 0.4;
  }
};

const getSpeedMultiplier = (diff: Difficulty) => {
  switch (diff) {
    case 'easy': return 0.005;
    case 'medium': return 0.01;
    case 'hard': return 0.02;
    case 'extreme': return 0.04;
    default: return 0.01;
  }
};

export const useGameStore = create<GameState>((set, get) => ({
  score: 0,
  status: 'intro',
  speed: 0.4,
  difficulty: 'medium',
  health: 4,
  isMuted: false,
  shield: false,
  weaponEndTime: 0,
  boostEndTime: 0,
  toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
  incScore: () => set((state) => ({ score: state.score + 10 })),
  takeDamage: () => set((state) => {
    if (state.boostEndTime > Date.now()) return state; // Invincible during boost
    if (state.shield) return { shield: false };
    const newHealth = state.health - 1;
    if (newHealth <= 0) {
      return { health: 0, status: 'gameover' };
    }
    return { health: newHealth };
  }),
  increaseSpeed: (delta) => set((state) => ({ speed: state.speed + (getSpeedMultiplier(state.difficulty) * delta) })),
  setStatus: (status) => set({ status }),
  startGame: (difficulty) => set({ score: 0, health: 4, status: 'playing', difficulty, speed: getInitialSpeed(difficulty), shield: false, weaponEndTime: 0, boostEndTime: 0 }),
  reset: () => set((state) => ({ score: 0, health: 4, status: 'playing', speed: getInitialSpeed(state.difficulty), shield: false, weaponEndTime: 0, boostEndTime: 0 })),
  activatePowerup: (type) => set((state) => {
    const now = Date.now();
    if (type === 'shield') return { shield: true };
    if (type === 'weapon') return { weaponEndTime: Math.max(state.weaponEndTime, now) + 5000 };
    if (type === 'boost') return { boostEndTime: Math.max(state.boostEndTime, now) + 3000 };
    return state;
  }),
}));

// Mutable state for the game loop to avoid React re-renders
export const gameRefs = {
  shipX: 0
};
