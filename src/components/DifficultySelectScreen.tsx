import React, { useEffect } from 'react';
import { useGameStore, Difficulty, getMaxHealth, getObstacleCount, getPowerupCount, getScoreMultiplier, getBaseFinishDistance } from '../store';
import { soundFX } from '../utils/audio';
import { musicManager } from '../utils/musicManager';
import { ArrowLeft, Heart, Zap, Shield, Sparkles, AlertTriangle, Trophy, Volume2, VolumeX, Flame, Flag } from 'lucide-react';
import { AdsterraBanner468x60, AdsterraBanner160x300 } from './AdsterraAd';

interface DiffCardData {
  id: Difficulty;
  name: string;
  badge: string;
  desc: string;
  accent: string;
  borderHover: string;
  bgGlow: string;
  buttonClass: string;
  heartsCount: number;
  finishDist: number;
}

const DIFFICULTIES: DiffCardData[] = [
  {
    id: 'easy',
    name: 'EASY',
    badge: 'CYBER CRUISER',
    desc: 'Gentle cruise speed with 6 hearts. Complete the course and cross the finish line at 500 meters!',
    accent: 'emerald',
    borderHover: 'hover:border-emerald-400 hover:shadow-[0_0_30px_rgba(52,211,153,0.4)]',
    bgGlow: 'from-emerald-950/40 via-black/80 to-[#050510]',
    buttonClass: 'bg-emerald-500/20 border-emerald-400 text-emerald-300 hover:bg-emerald-400 hover:text-black shadow-[0_0_15px_rgba(52,211,153,0.4)]',
    heartsCount: 6,
    finishDist: 500,
  },
  {
    id: 'medium',
    name: 'MEDIUM',
    badge: 'NEON STRIKER',
    desc: 'Standard highway velocity with 5 hearts. Complete the course and cross the finish line at 900 meters!',
    accent: 'cyan',
    borderHover: 'hover:border-cyan-400 hover:shadow-[0_0_30px_rgba(0,240,255,0.4)]',
    bgGlow: 'from-cyan-950/40 via-black/80 to-[#050510]',
    buttonClass: 'bg-cyan-500/20 border-cyan-400 text-cyan-300 hover:bg-cyan-400 hover:text-black shadow-[0_0_15px_rgba(0,240,255,0.4)]',
    heartsCount: 5,
    finishDist: 900,
  },
  {
    id: 'hard',
    name: 'HARD',
    badge: 'PLASMA WARP',
    desc: 'High velocity orbital drift with 4 hearts. Complete the course and cross the finish line at 1,300 meters!',
    accent: 'amber',
    borderHover: 'hover:border-amber-400 hover:shadow-[0_0_30px_rgba(251,191,36,0.4)]',
    bgGlow: 'from-amber-950/40 via-black/80 to-[#050510]',
    buttonClass: 'bg-amber-500/20 border-amber-400 text-amber-300 hover:bg-amber-400 hover:text-black shadow-[0_0_15px_rgba(251,191,36,0.4)]',
    heartsCount: 4,
    finishDist: 1300,
  },
  {
    id: 'extreme',
    name: 'EXTREME',
    badge: 'QUANTUM OVERDRIVE',
    desc: 'Hyperspeed terminal velocity with 3 hearts and scarce gems. Cross the finish line at 1,800 meters!',
    accent: 'red',
    borderHover: 'hover:border-red-500 hover:shadow-[0_0_30px_rgba(239,68,68,0.5)]',
    bgGlow: 'from-red-950/40 via-black/80 to-[#050510]',
    buttonClass: 'bg-red-500/20 border-red-500 text-red-300 hover:bg-red-500 hover:text-black shadow-[0_0_15px_rgba(239,68,68,0.5)]',
    heartsCount: 3,
    finishDist: 1800,
  },
];

export default function DifficultySelectScreen() {
  const setDifficulty = useGameStore((s) => s.setDifficulty);
  const setStatus = useGameStore((s) => s.setStatus);
  const currentDiff = useGameStore((s) => s.difficulty);
  const isMuted = useGameStore((s) => s.isMuted);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const highScore = useGameStore((s) => s.highScore);

  useEffect(() => {
    if (!isMuted) {
      musicManager.playTheme('difficulty');
    }
  }, [isMuted]);

  const handleSelect = (diff: Difficulty) => {
    musicManager.unlock();
    soundFX.playStart(isMuted);
    setDifficulty(diff);
    setStatus('levels');
  };

  const handleBack = () => {
    musicManager.unlock();
    soundFX.playClick(isMuted);
    setStatus('start');
  };

  return (
    <div
      id="difficulty-select-screen"
      className="relative w-full h-full overflow-y-auto overflow-x-hidden bg-[#050510] text-white select-none py-6 px-4 sm:px-8 flex flex-col justify-between"
      style={{ fontFamily: 'var(--font-orbitron), sans-serif' }}
    >
      {/* Background Graphic & Atmosphere */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <img
          src="./assets/neon_rider_v2_bg.jpg"
          alt="Universe"
          className="w-full h-full object-cover opacity-35 scale-105"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#050510]/95 via-[#050510]/85 to-[#050510]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(5,5,16,0.85)_100%)]" />
      </div>

      {/* Top Bar Navigation */}
      <header className="relative z-10 w-full flex items-center justify-between gap-4 max-w-7xl mx-auto pb-4">
        <button
          id="diff-back-button"
          onClick={handleBack}
          className="group flex items-center gap-2 px-4 py-2 rounded-xl bg-black/60 backdrop-blur-md border border-cyan-500/40 text-cyan-300 hover:text-white hover:border-cyan-300 transition-all duration-200 shadow-[0_0_15px_rgba(0,240,255,0.2)] active:scale-95"
        >
          <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
          <span className="text-xs sm:text-sm font-bold tracking-wider uppercase">BACK TO TITLE</span>
        </button>

        <div className="flex items-center gap-3">
          {highScore > 0 && (
            <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-black/60 backdrop-blur-md border border-cyan-500/40 text-cyan-300 text-xs font-bold shadow-[0_0_10px_rgba(0,240,255,0.2)]">
              <Trophy size={14} className="text-amber-400" />
              <span className="text-gray-400">BEST:</span>
              <span className="text-amber-300 font-black">{highScore}</span>
            </div>
          )}

          <button
            id="diff-sound-toggle"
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

      {/* Main Title Section */}
      <main className="relative z-10 w-full max-w-7xl mx-auto flex-1 flex flex-col items-center justify-center my-2">
        <div className="text-center mb-6 sm:mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 text-[10px] sm:text-xs font-bold tracking-widest uppercase mb-2">
            <Sparkles size={13} className="text-cyan-300 animate-pulse" />
            FLIGHT PROTOCOL SELECTION
          </div>
          <h1
            id="diff-screen-heading"
            className="text-3xl sm:text-5xl md:text-6xl font-black italic tracking-wider uppercase text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 via-white to-cyan-400 drop-shadow-[0_0_20px_rgba(0,240,255,0.8)]"
          >
            SELECT DIFFICULTY
          </h1>
          <p className="text-xs sm:text-sm text-cyan-300/70 font-sans tracking-wide mt-1.5 max-w-md mx-auto">
            Choose your challenge tier. Each difficulty features 10 progression missions.
          </p>
        </div>

        {/* 4 Difficulty Cards Grid */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {DIFFICULTIES.map((item) => {
            const isSelected = currentDiff === item.id;
            const hearts = item.heartsCount;
            const obstacles = getObstacleCount(item.id);
            const gems = getPowerupCount(item.id);
            const mult = getScoreMultiplier(item.id);

            return (
              <div
                key={item.id}
                id={`diff-card-${item.id}`}
                onClick={() => handleSelect(item.id)}
                className={`group relative flex flex-col justify-between p-5 sm:p-6 rounded-2xl bg-gradient-to-b ${item.bgGlow} border-2 transition-all duration-300 cursor-pointer ${
                  isSelected
                    ? 'border-cyan-400 shadow-[0_0_30px_rgba(0,240,255,0.4)] scale-[1.02]'
                    : `border-gray-800/80 ${item.borderHover} hover:scale-[1.02]`
                }`}
              >
                {/* Top Badge & Name */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-black/60 border border-gray-700 text-gray-300">
                      {item.badge}
                    </span>
                    <span className="text-[10px] font-black text-amber-300 tracking-wider">
                      {mult}x PTS
                    </span>
                  </div>

                  <h3
                    className={`text-2xl sm:text-3xl font-black italic tracking-wider uppercase mb-2 ${
                      item.id === 'easy'
                        ? 'text-emerald-400 drop-shadow-[0_0_12px_rgba(52,211,153,0.8)]'
                        : item.id === 'medium'
                        ? 'text-cyan-400 drop-shadow-[0_0_12px_rgba(0,240,255,0.8)]'
                        : item.id === 'hard'
                        ? 'text-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.8)]'
                        : 'text-red-500 drop-shadow-[0_0_12px_rgba(239,68,68,0.9)]'
                    }`}
                  >
                    {item.name}
                  </h3>

                  <p className="text-xs text-gray-400 font-sans leading-relaxed mb-4 min-h-[38px]">
                    {item.desc}
                  </p>

                  {/* Highlight: Hearts / Lives indicator requested by user */}
                  <div className="p-3 rounded-xl bg-black/50 border border-white/10 mb-4">
                    <div className="flex items-center justify-between text-[11px] font-bold text-gray-300 mb-2">
                      <span className="uppercase tracking-wider">STARTING LIVES:</span>
                      <span
                        className={`font-black ${
                          item.id === 'easy'
                            ? 'text-emerald-400'
                            : item.id === 'medium'
                            ? 'text-cyan-400'
                            : item.id === 'hard'
                            ? 'text-amber-400'
                            : 'text-red-400'
                        }`}
                      >
                        {hearts} {hearts === 1 ? 'HEART' : 'HEARTS'}
                      </span>
                    </div>

                    {/* Glowing Heart Icons */}
                    <div className="flex items-center gap-1.5">
                      {Array.from({ length: hearts }).map((_, hIndex) => (
                        <Heart
                          key={hIndex}
                          size={18}
                          className={`fill-current ${
                            item.id === 'easy'
                              ? 'text-emerald-400 drop-shadow-[0_0_6px_#34d399]'
                              : item.id === 'medium'
                              ? 'text-cyan-400 drop-shadow-[0_0_6px_#00f0ff]'
                              : item.id === 'hard'
                              ? 'text-amber-400 drop-shadow-[0_0_6px_#fbbf24]'
                              : 'text-red-500 drop-shadow-[0_0_6px_#ef4444]'
                          } animate-pulse`}
                          style={{ animationDelay: `${hIndex * 150}ms` }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Level & Hazard Specs */}
                  <div className="flex flex-col gap-2 mb-4 text-[11px] text-gray-300">
                    <div className="flex items-center justify-between p-1.5 rounded bg-black/30">
                      <span className="text-gray-400 flex items-center gap-1.5">
                        <Flag size={13} className="text-cyan-400" /> Finish Line:
                      </span>
                      <span className="font-bold text-cyan-300">{item.finishDist}m (Scales up)</span>
                    </div>

                    <div className="flex items-center justify-between p-1.5 rounded bg-black/30">
                      <span className="text-gray-400 flex items-center gap-1.5">
                        <AlertTriangle size={13} className="text-red-400" /> Red Crystals:
                      </span>
                      <span className="font-bold text-white">{obstacles} hazards</span>
                    </div>

                    <div className="flex items-center justify-between p-1.5 rounded bg-black/30">
                      <span className="text-gray-400 flex items-center gap-1.5">
                        <Shield size={13} className="text-blue-400" /> Power Gems:
                      </span>
                      <span className={`font-bold ${item.id === 'extreme' ? 'text-amber-400' : 'text-white'}`}>
                        {gems === 1 ? '1 Orb (Scarce)' : `${gems} Orbs`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-1.5 rounded bg-black/30">
                      <span className="text-gray-400 flex items-center gap-1.5">
                        <Zap size={13} className="text-amber-400" /> Campaign:
                      </span>
                      <span className="font-bold text-cyan-300">10 Finite Levels</span>
                    </div>
                  </div>
                </div>

                {/* Select Button CTA */}
                <button
                  id={`select-btn-${item.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelect(item.id);
                  }}
                  className={`w-full py-2.5 px-4 rounded-xl border font-black text-xs sm:text-sm tracking-wider uppercase transition-all duration-200 active:scale-95 ${item.buttonClass}`}
                >
                  SELECT {item.name} &rarr;
                </button>
              </div>
            );
          })}
        </div>

        {/* Bottom 468x60 Adsterra Banner */}
        <AdsterraBanner468x60 className="mt-6" />
      </main>

      {/* Desktop Side 160x300 Adsterra Banner */}
      <div className="hidden xl:flex fixed right-4 top-1/2 -translate-y-1/2 z-20 pointer-events-auto">
        <AdsterraBanner160x300 />
      </div>

      {/* Footer Navigation Tip */}
      <footer className="relative z-10 w-full text-center text-xs text-cyan-300/60 font-sans tracking-widest uppercase pt-4">
        Select a flight mode to view all 10 missions
      </footer>
    </div>
  );
}
