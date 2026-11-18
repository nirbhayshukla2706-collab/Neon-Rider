import React, { useEffect } from 'react';
import {
  useGameStore,
  LEVEL_CONFIGS,
  Difficulty,
  getMaxHealth,
  getScoreMultiplier,
  getLevelTargetDistance,
  getLevelTargetScore,
  getObstacleCount,
  getInitialSpeed,
} from '../store';
import { soundFX } from '../utils/audio';
import { musicManager } from '../utils/musicManager';
import { ArrowLeft, Lock, Play, Star, Trophy, Volume2, VolumeX, Heart, Shield, Unlock, CheckCircle, Flag, Zap, AlertTriangle } from 'lucide-react';
import { AdsterraNativeBanner } from './AdsterraAd';

export default function LevelSelectScreen() {
  const difficulty = useGameStore((s) => s.difficulty);
  const setStatus = useGameStore((s) => s.setStatus);
  const startLevel = useGameStore((s) => s.startLevel);
  const isMuted = useGameStore((s) => s.isMuted);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const highScore = useGameStore((s) => s.highScore);
  const unlockedLevels = useGameStore((s) => s.unlockedLevels);
  const levelHighScores = useGameStore((s) => s.levelHighScores);
  const unlockAll = useGameStore((s) => s.unlockAll);

  const highestUnlocked = unlockedLevels[difficulty] || 1;
  const maxHearts = getMaxHealth(difficulty);
  const mult = getScoreMultiplier(difficulty);

  useEffect(() => {
    if (!isMuted) {
      musicManager.playTheme('difficulty');
    }
  }, [isMuted]);

  const handleLaunch = (levelNum: number) => {
    musicManager.unlock();
    soundFX.playStart(isMuted);
    startLevel(difficulty, levelNum);
  };

  const handleBack = () => {
    musicManager.unlock();
    soundFX.playClick(isMuted);
    setStatus('difficulty');
  };

  const handleUnlockAll = () => {
    musicManager.unlock();
    soundFX.playCollect(isMuted);
    unlockAll();
  };

  // Color theme based on difficulty
  const getThemeColor = (diff: Difficulty) => {
    switch (diff) {
      case 'easy': return { text: 'text-emerald-400', border: 'border-emerald-400', bg: 'bg-emerald-500/20' };
      case 'medium': return { text: 'text-cyan-400', border: 'border-cyan-400', bg: 'bg-cyan-500/20' };
      case 'hard': return { text: 'text-amber-400', border: 'border-amber-400', bg: 'bg-amber-500/20' };
      case 'extreme': return { text: 'text-red-400', border: 'border-red-500', bg: 'bg-red-500/20' };
    }
  };

  const theme = getThemeColor(difficulty);

  return (
    <div
      id="level-select-screen"
      className="relative w-full h-full overflow-y-auto overflow-x-hidden bg-[#050510] text-white select-none py-6 px-4 sm:px-8 flex flex-col justify-between"
      style={{ fontFamily: 'var(--font-orbitron), sans-serif' }}
    >
      {/* Background Graphic */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <img
          src="./assets/neon_rider_v2_bg.jpg"
          alt="Universe"
          className="w-full h-full object-cover opacity-30 scale-105"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#050510]/95 via-[#050510]/85 to-[#050510]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(5,5,16,0.85)_100%)]" />
      </div>

      {/* Top Bar */}
      <header className="relative z-10 w-full flex items-center justify-between gap-4 max-w-7xl mx-auto pb-4">
        <button
          id="level-back-button"
          onClick={handleBack}
          className="group flex items-center gap-2 px-4 py-2 rounded-xl bg-black/60 backdrop-blur-md border border-cyan-500/40 text-cyan-300 hover:text-white hover:border-cyan-300 transition-all duration-200 shadow-[0_0_15px_rgba(0,240,255,0.2)] active:scale-95"
        >
          <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
          <span className="text-xs sm:text-sm font-bold tracking-wider uppercase">CHANGE DIFFICULTY</span>
        </button>

        {/* Center Current Mode Badge */}
        <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/15">
          <span className={`text-xs font-black uppercase tracking-widest ${theme.text}`}>
            {difficulty.toUpperCase()} MODE
          </span>
          <span className="text-gray-500">•</span>
          <div className="flex items-center gap-1 text-xs font-bold text-gray-300">
            <Heart size={14} className={`fill-current ${theme.text}`} />
            <span>{maxHearts} HEARTS</span>
          </div>
          <span className="text-gray-500 hidden sm:inline">•</span>
          <span className="text-xs font-bold text-amber-300 hidden sm:inline">{mult}x PTS</span>
        </div>

        {/* Audio & Unlock All */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            id="unlock-all-levels-btn"
            onClick={handleUnlockAll}
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-950/50 border border-purple-500/40 text-purple-300 hover:bg-purple-900/60 transition-all text-xs font-bold shadow-[0_0_10px_rgba(168,85,247,0.3)]"
            title="Unlock all 10 levels for instant testing"
          >
            <Unlock size={14} />
            <span>UNLOCK ALL</span>
          </button>

          <button
            id="level-sound-toggle"
            onClick={() => {
              soundFX.playClick(!isMuted);
              toggleMute();
            }}
            className="p-2.5 rounded-xl bg-black/60 backdrop-blur-md border border-cyan-500/40 text-cyan-400 hover:text-white transition-all shadow-[0_0_10px_rgba(0,255,255,0.2)]"
            title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {isMuted ? <VolumeX size={18} className="text-red-400" /> : <Volume2 size={18} />}
          </button>
        </div>
      </header>

      {/* Main Missions Grid */}
      <main className="relative z-10 w-full max-w-7xl mx-auto flex-1 flex flex-col items-center justify-center my-2">
        <div className="text-center mb-6">
          <h1
            id="level-screen-heading"
            className="text-2xl sm:text-4xl md:text-5xl font-black italic tracking-wider uppercase text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 via-white to-cyan-400 drop-shadow-[0_0_20px_rgba(0,240,255,0.8)]"
          >
            SELECT MISSION
          </h1>
          <p className="text-xs sm:text-sm text-cyan-300/70 font-sans tracking-wide mt-1">
            Complete each target distance to unlock higher orbital vectors.
          </p>
        </div>

        {/* 10 Level Cards Grid (2 rows of 5 on desktop, 2 cols on mobile) */}
        <div className="w-full grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4">
          {LEVEL_CONFIGS.map((cfg) => {
            const isUnlocked = cfg.level <= highestUnlocked;
            const targetDistance = getLevelTargetDistance(difficulty, cfg.level);
            const targetScore = getLevelTargetScore(difficulty, cfg.level);
            const scoreKey = `${difficulty}_level_${cfg.level}`;
            const levelScore = levelHighScores[scoreKey] || 0;
            const isCleared = levelScore >= targetScore || cfg.level < highestUnlocked;

            // Star rating calculation
            const stars = levelScore >= targetScore * 1.5 ? 3 : levelScore >= targetScore ? 2 : levelScore > 0 ? 1 : 0;

            return (
              <div
                key={cfg.level}
                id={`level-card-${cfg.level}`}
                onClick={() => {
                  if (isUnlocked) handleLaunch(cfg.level);
                }}
                className={`relative flex flex-col justify-between p-4 rounded-xl border transition-all duration-200 ${
                  isUnlocked
                    ? `bg-black/60 backdrop-blur-md border-cyan-500/40 hover:border-cyan-300 hover:shadow-[0_0_20px_rgba(0,240,255,0.35)] hover:scale-105 cursor-pointer`
                    : 'bg-black/40 border-gray-800/80 opacity-60 cursor-not-allowed'
                }`}
              >
                {/* Level Header: Number & Status */}
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`text-lg sm:text-xl font-black italic tracking-wider ${
                      isUnlocked ? theme.text : 'text-gray-600'
                    }`}
                  >
                    LVL {cfg.level.toString().padStart(2, '0')}
                  </span>

                  {isUnlocked ? (
                    isCleared ? (
                      <CheckCircle size={16} className="text-emerald-400 shadow-[0_0_8px_#34d399]" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                    )
                  ) : (
                    <Lock size={15} className="text-gray-600" />
                  )}
                </div>

                {/* Title & Subtitle */}
                <div className="mb-3">
                  <h4 className="text-xs sm:text-sm font-black tracking-wide text-white truncate">
                    {cfg.title}
                  </h4>
                  <p className="text-[10px] text-gray-400 font-sans truncate mt-0.5">
                    {cfg.subtitle}
                  </p>
                </div>

                {/* Target Metric */}
                <div className="p-2 rounded-lg bg-black/40 border border-white/5 mb-3 text-[11px] space-y-1">
                  <div className="flex justify-between items-center text-gray-400">
                    <span className="flex items-center gap-1">
                      <Flag size={11} className="text-cyan-400" /> Finish:
                    </span>
                    <span className="font-bold text-cyan-300">{targetDistance}m</span>
                  </div>
                  <div className="flex justify-between items-center text-gray-400">
                    <span className="flex items-center gap-1">
                      <Zap size={11} className="text-amber-400" /> Velocity:
                    </span>
                    <span className="font-bold text-amber-300">
                      {Math.round(getInitialSpeed(difficulty, cfg.level) * 100)}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-gray-400">
                    <span className="flex items-center gap-1">
                      <AlertTriangle size={11} className="text-rose-400" /> Hazards:
                    </span>
                    <span className="font-bold text-rose-300">
                      {getObstacleCount(difficulty, cfg.level)}
                    </span>
                  </div>
                  {levelScore > 0 ? (
                    <div className="flex justify-between text-gray-400 pt-0.5 border-t border-white/5">
                      <span>Best:</span>
                      <span className="font-bold text-amber-300">{levelScore}</span>
                    </div>
                  ) : (
                    <div className="flex justify-between text-gray-400 pt-0.5 border-t border-white/5">
                      <span>Target:</span>
                      <span className="font-bold text-gray-300">{targetScore} pts</span>
                    </div>
                  )}
                </div>

                {/* Stars Rating or Status CTA */}
                <div>
                  <div className="flex items-center justify-center gap-1 mb-2">
                    {[1, 2, 3].map((starIdx) => (
                      <Star
                        key={starIdx}
                        size={13}
                        className={`${
                          starIdx <= stars
                            ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_4px_#fbbf24]'
                            : 'text-gray-700'
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    id={`launch-level-btn-${cfg.level}`}
                    disabled={!isUnlocked}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isUnlocked) handleLaunch(cfg.level);
                    }}
                    className={`w-full py-1.5 px-2 rounded-lg text-xs font-black tracking-wider uppercase transition-all duration-150 flex items-center justify-center gap-1 ${
                      isUnlocked
                        ? 'bg-cyan-500/20 border border-cyan-400 text-cyan-300 hover:bg-cyan-400 hover:text-black shadow-[0_0_10px_rgba(0,240,255,0.3)] active:scale-95'
                        : 'bg-gray-900 border border-gray-800 text-gray-600'
                    }`}
                  >
                    {isUnlocked ? (
                      <>
                        <Play size={12} className="fill-current" />
                        <span>LAUNCH</span>
                      </>
                    ) : (
                      <>
                        <Lock size={12} />
                        <span>LOCKED</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Adsterra Native Banner */}
        <AdsterraNativeBanner className="mt-6" />
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full flex items-center justify-between text-xs text-cyan-300/60 font-sans tracking-widest uppercase pt-3 max-w-7xl mx-auto">
        <span>Campaign Progress: {Math.min(highestUnlocked, 10)} / 10 Cleared</span>
        <button
          onClick={handleUnlockAll}
          className="md:hidden text-purple-400 hover:text-purple-300 font-bold"
        >
          Unlock All 10
        </button>
      </footer>
    </div>
  );
}
