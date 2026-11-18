import React, { useEffect, useState } from 'react';
import { useGameStore, LEVEL_CONFIGS, Difficulty, getLevelTargetDistance, getLevelTargetScore, getObstacleCount } from '../store';
import { soundFX } from '../utils/audio';
import { Trophy, Star, ArrowRight, RotateCcw, Menu, Sparkles, Disc, Heart, Flag, Gift } from 'lucide-react';
import LeaderboardModal from './LeaderboardModal';
import { portalAds } from '../utils/portalAds';
import { ADSTERRA_DIRECT_LINK, AdsterraBanner468x60 } from './AdsterraAd';

export default function LevelCompleteModal() {
  const status = useGameStore((s) => s.status);
  const currentLevel = useGameStore((s) => s.currentLevel);
  const score = useGameStore((s) => s.score);
  const highScore = useGameStore((s) => s.highScore);
  const ringsCollected = useGameStore((s) => s.ringsCollected);
  const difficulty = useGameStore((s) => s.difficulty);
  const nextLevel = useGameStore((s) => s.nextLevel);
  const reset = useGameStore((s) => s.reset);
  const setStatus = useGameStore((s) => s.setStatus);
  const incScore = useGameStore((s) => s.incScore);
  const isMuted = useGameStore((s) => s.isMuted);

  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [bonusClaimed, setBonusClaimed] = useState(false);

  const levelCfg = LEVEL_CONFIGS[currentLevel - 1] || LEVEL_CONFIGS[0];
  const targetDistance = getLevelTargetDistance(difficulty, currentLevel);
  const targetScore = getLevelTargetScore(difficulty, currentLevel);
  const isFinalLevel = currentLevel >= 10;

  useEffect(() => {
    if (status === 'levelcomplete') {
      soundFX.playLevelClear(isMuted);
      setBonusClaimed(false);
    }
  }, [status, isMuted]);

  if (status !== 'levelcomplete') return null;

  // Star calculation based on level target score
  const stars = score >= targetScore * 1.5 ? 3 : score >= targetScore ? 2 : 1;

  const handleNext = () => {
    soundFX.playStart(isMuted);
    portalAds.showInterstitialAd().catch(() => {});
    nextLevel();
  };

  const handleReplay = () => {
    soundFX.playStart(isMuted);
    portalAds.showInterstitialAd().catch(() => {});
    reset();
  };

  const handleSelectLevels = () => {
    soundFX.playClick(isMuted);
    setStatus('levels');
  };

  return (
    <div
      id="level-complete-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-4 animate-in fade-in zoom-in duration-300"
      style={{ fontFamily: 'var(--font-orbitron), sans-serif' }}
    >
      <div className="relative w-full max-w-md max-h-[92dvh] overflow-y-auto bg-[#070718]/95 border-2 border-emerald-400/80 rounded-2xl p-5 sm:p-8 shadow-[0_0_50px_rgba(52,211,153,0.4)] text-white text-center">
        {/* Glow ambient background element */}
        <div className="absolute -top-12 inset-x-0 mx-auto w-32 h-32 bg-emerald-500/20 blur-3xl pointer-events-none rounded-full" />

        {/* Celebration Header */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400 text-emerald-300 text-xs font-bold uppercase tracking-widest mb-3">
          <Sparkles size={14} className="text-emerald-300 animate-spin" />
          {isFinalLevel ? 'CAMPAIGN COMPLETE!' : 'MISSION COMPLETE!'}
        </div>

        <h2 className="text-2xl sm:text-4xl font-black italic tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-white to-cyan-300 drop-shadow-[0_0_15px_rgba(52,211,153,0.8)] uppercase">
          {isFinalLevel ? 'APEX CONQUERED' : `LEVEL ${currentLevel} CLEARED`}
        </h2>

        <div className="text-xs sm:text-sm text-gray-300 font-sans tracking-wide mt-1 mb-4">
          {levelCfg.title} • {difficulty.toUpperCase()} MODE
        </div>

        {/* Star Rating Banner */}
        <div className="flex items-center justify-center gap-3 my-4">
          {[1, 2, 3].map((sIndex) => (
            <div
              key={sIndex}
              className={`transition-all duration-500 transform ${
                sIndex <= stars
                  ? 'scale-110 text-amber-400 fill-amber-400 drop-shadow-[0_0_15px_#fbbf24]'
                  : 'scale-90 text-gray-700'
              }`}
            >
              <Star size={36} className={sIndex <= stars ? 'fill-current' : ''} />
            </div>
          ))}
        </div>

        {/* Score & Distance Breakdown Card */}
        <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-black/60 border border-white/10 mb-6 text-left">
          <div className="flex flex-col p-2 rounded-lg bg-cyan-950/30 border border-cyan-500/20">
            <div className="flex items-center gap-1 text-[10px] text-gray-400 font-bold uppercase">
              <Flag size={12} className="text-cyan-400" /> Distance
            </div>
            <div className="text-base sm:text-lg font-black text-cyan-300 mt-0.5">{targetDistance}m</div>
          </div>

          <div className="flex flex-col p-2 rounded-lg bg-emerald-950/30 border border-emerald-500/20">
            <div className="flex items-center gap-1 text-[10px] text-gray-400 font-bold uppercase">
              <Trophy size={12} className="text-amber-400" /> Score
            </div>
            <div className="text-base sm:text-lg font-black text-amber-300 mt-0.5">{score}</div>
          </div>

          <div className="flex flex-col p-2 rounded-lg bg-purple-950/30 border border-purple-500/20">
            <div className="flex items-center gap-1 text-[10px] text-gray-400 font-bold uppercase">
              <Disc size={12} className="text-fuchsia-400" /> Rings
            </div>
            <div className="text-base sm:text-lg font-black text-fuchsia-300 mt-0.5">{ringsCollected}</div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2.5">
          {!isFinalLevel ? (
            <>
              <button
                id="next-level-btn"
                onClick={handleNext}
                className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-black font-black text-sm sm:text-base tracking-widest uppercase transition-all duration-200 shadow-[0_0_25px_rgba(52,211,153,0.6)] flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
              >
                <span>NEXT MISSION (LVL {currentLevel + 1})</span>
                <ArrowRight size={18} />
              </button>
              <div className="text-[11px] text-cyan-300/80 font-sans tracking-wide">
                Warning: Level {currentLevel + 1} has increased velocity & {getObstacleCount(difficulty, currentLevel + 1)} hazards!
              </div>
            </>
          ) : (
            <button
              id="finish-campaign-btn"
              onClick={handleSelectLevels}
              className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-black font-black text-sm sm:text-base tracking-widest uppercase shadow-[0_0_25px_rgba(251,191,36,0.6)] flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
            >
              <span>CAMPAIGN VICTORY</span>
              <Trophy size={18} />
            </button>
          )}

          {!bonusClaimed && (
            <a
              id="levelcomplete-sponsor-bonus-btn"
              href={ADSTERRA_DIRECT_LINK}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                soundFX.playBonus(isMuted);
                incScore(250);
                setBonusClaimed(true);
              }}
              className="w-full py-2.5 px-4 bg-gradient-to-r from-fuchsia-600/30 to-cyan-500/30 border border-fuchsia-400 text-fuchsia-200 font-black tracking-wider text-xs rounded-xl hover:from-fuchsia-500 hover:to-cyan-400 hover:text-black transition-all shadow-[0_0_18px_rgba(217,70,239,0.35)] active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Gift size={15} />
              <span>CLAIM SPONSOR BONUS (+250 PTS)</span>
            </a>
          )}

          <button
            id="levelcomplete-leaderboard-btn"
            onClick={() => {
              soundFX.playClick(isMuted);
              setIsLeaderboardOpen(true);
            }}
            className="w-full py-2.5 px-4 bg-amber-500/20 border border-amber-400 text-amber-300 font-black tracking-wider text-xs rounded-xl hover:bg-amber-400 hover:text-black transition-all shadow-[0_0_15px_rgba(251,191,36,0.3)] active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Trophy size={15} />
            <span>GLOBAL LEADERBOARD</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              id="replay-level-btn"
              onClick={handleReplay}
              className="py-2.5 px-3 rounded-xl bg-black/60 border border-white/20 hover:border-white/50 text-gray-300 hover:text-white font-bold text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-1.5 active:scale-95"
            >
              <RotateCcw size={14} />
              <span>RETRY</span>
            </button>

            <button
              id="level-menu-btn"
              onClick={handleSelectLevels}
              className="py-2.5 px-3 rounded-xl bg-black/60 border border-cyan-500/30 hover:border-cyan-400 text-cyan-300 font-bold text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-1.5 active:scale-95"
            >
              <Menu size={14} />
              <span>MISSIONS</span>
            </button>
          </div>
        </div>

        {/* Bottom 468x60 Adsterra Banner */}
        <AdsterraBanner468x60 className="mt-4" />
      </div>

      <LeaderboardModal
        isOpen={isLeaderboardOpen}
        onClose={() => setIsLeaderboardOpen(false)}
      />
    </div>
  );
}
