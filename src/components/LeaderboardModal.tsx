import React, { useState, useEffect } from 'react';
import { useGameStore, Difficulty } from '../store';
import { soundFX } from '../utils/audio';
import { onPilotAuthStateChanged, signOutPilot, PilotUser } from '../lib/pilotAuthService';
import { fetchTopLeaderboard, LeaderboardEntry } from '../lib/leaderboardService';
import AuthModal from './AuthModal';
import {
  Trophy,
  X,
  Medal,
  Sparkles,
  Flame,
  User as UserIcon,
  LogOut,
  LogIn,
  Disc,
  Filter,
  RefreshCw,
} from 'lucide-react';

interface LeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function LeaderboardModal({ isOpen, onClose }: LeaderboardModalProps) {
  const isMuted = useGameStore((s) => s.isMuted);
  const userHighScore = useGameStore((s) => s.highScore);
  const currentDiff = useGameStore((s) => s.difficulty);

  const [filterDifficulty, setFilterDifficulty] = useState<Difficulty | 'all'>('all');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [currentUser, setCurrentUser] = useState<PilotUser | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Track pilot auth state
  useEffect(() => {
    const unsub = onPilotAuthStateChanged((user) => {
      setCurrentUser(user);
    });
    return () => unsub();
  }, []);

  // Fetch rankings
  const loadLeaderboard = async () => {
    setIsLoading(true);
    try {
      const data = await fetchTopLeaderboard(filterDifficulty);
      setEntries(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadLeaderboard();
    }
  }, [isOpen, filterDifficulty]);

  if (!isOpen) return null;

  const handleSignOut = () => {
    soundFX.playClick(isMuted);
    signOutPilot();
  };

  return (
    <div
      id="leaderboard-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200 select-none"
      style={{ fontFamily: 'var(--font-orbitron), sans-serif' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          soundFX.playClick(isMuted);
          onClose();
        }
      }}
    >
      <div
        id="leaderboard-modal-dialog"
        className="relative w-full max-w-2xl max-h-[90vh] flex flex-col bg-[#070919]/95 border-2 border-cyan-400/80 rounded-3xl shadow-[0_0_60px_rgba(0,240,255,0.4)] text-white overflow-hidden"
      >
        {/* Ambient background glow */}
        <div className="absolute top-0 right-1/4 w-80 h-32 bg-cyan-500/15 blur-3xl pointer-events-none" />
        <div className="absolute top-0 left-1/4 w-80 h-32 bg-fuchsia-500/15 blur-3xl pointer-events-none" />

        {/* Modal Top Header */}
        <header className="p-4 sm:p-6 border-b border-cyan-500/30 flex items-center justify-between shrink-0 bg-black/40">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 border border-amber-400 text-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.6)]">
              <Trophy size={24} className="animate-bounce duration-1000" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black italic tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-white to-cyan-400">
                GLOBAL LEADERBOARD
              </h2>
              <div className="text-[11px] font-sans text-cyan-300/80 flex items-center gap-2">
                <span>Top Neon Pilots Worldwide</span>
                <span className="w-1 h-1 rounded-full bg-cyan-400" />
                <span className="text-amber-400 font-bold">Live Rankings</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="refresh-leaderboard-btn"
              onClick={() => {
                soundFX.playClick(isMuted);
                loadLeaderboard();
              }}
              className="p-2 rounded-xl bg-black/60 border border-cyan-500/40 text-cyan-400 hover:text-white hover:border-cyan-300 transition-all cursor-pointer"
              title="Refresh Leaderboard"
            >
              <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
            </button>
            <button
              id="close-leaderboard-modal-btn"
              onClick={() => {
                soundFX.playClick(isMuted);
                onClose();
              }}
              className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </header>

        {/* User Account / Sign In Status Banner */}
        <div className="p-3 sm:px-6 bg-cyan-950/40 border-b border-cyan-500/20 flex flex-wrap items-center justify-between gap-2 shrink-0">
          {currentUser ? (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-cyan-500/30 border border-cyan-400 flex items-center justify-center text-cyan-300 text-xs font-black shadow-[0_0_10px_#00f0ff]">
                {currentUser.displayName ? currentUser.displayName[0].toUpperCase() : 'P'}
              </div>
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>{currentUser.displayName || currentUser.username || 'Registered Pilot'}</span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                    PILOT ACTIVE
                  </span>
                </div>
                <div className="text-[10px] text-cyan-300/70 font-sans">
                  Callsign: {currentUser.displayName || currentUser.username}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs font-sans text-cyan-200">
              <UserIcon size={16} className="text-cyan-400 shrink-0" />
              <span>Log in with your username & password to claim your spot on the global leaderboard!</span>
            </div>
          )}

          <div>
            {currentUser ? (
              <button
                id="signout-btn"
                onClick={handleSignOut}
                className="px-3 py-1.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 hover:bg-red-500 hover:text-white transition-all text-xs font-sans font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut size={13} />
                Sign Out
              </button>
            ) : (
              <button
                id="open-auth-btn"
                onClick={() => {
                  soundFX.playClick(isMuted);
                  setIsAuthModalOpen(true);
                }}
                className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-black text-xs tracking-wider shadow-[0_0_15px_rgba(0,240,255,0.6)] active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <LogIn size={14} />
                PILOT LOGIN / REGISTER
              </button>
            )}
          </div>
        </div>

        {/* Difficulty Filter Tabs */}
        <div className="px-4 sm:px-6 pt-3 pb-2 flex items-center gap-2 overflow-x-auto shrink-0 scrollbar-none border-b border-white/5">
          <span className="text-[11px] font-sans font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1 mr-1">
            <Filter size={13} /> FILTER:
          </span>
          {(['all', 'easy', 'medium', 'hard', 'extreme'] as const).map((diff) => (
            <button
              key={diff}
              onClick={() => {
                soundFX.playClick(isMuted);
                setFilterDifficulty(diff);
              }}
              className={`px-3 py-1 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                filterDifficulty === diff
                  ? 'bg-cyan-500 text-black shadow-[0_0_12px_#00f0ff]'
                  : 'bg-black/40 text-gray-400 hover:text-white border border-white/10'
              }`}
            >
              {diff}
            </button>
          ))}
        </div>

        {/* Leaderboard Table List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-2.5">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center text-cyan-400 gap-3">
              <RefreshCw size={28} className="animate-spin text-cyan-400" />
              <span className="text-xs tracking-widest uppercase font-bold">
                Fetching Rankings From Orbit...
              </span>
            </div>
          ) : entries.length === 0 ? (
            <div className="py-12 text-center text-gray-400 font-sans">
              <Trophy size={40} className="mx-auto text-gray-600 mb-3" />
              <p className="text-sm font-bold text-gray-300">No records found yet for this category!</p>
              <p className="text-xs mt-1 text-cyan-400">
                Be the first pilot to complete a flight and claim #1 rank!
              </p>
            </div>
          ) : (
            entries.map((entry, index) => {
              const isTop1 = index === 0;
              const isTop2 = index === 1;
              const isTop3 = index === 2;
              const isMe = currentUser && currentUser.uid === entry.userId;

              return (
                <div
                  key={entry.userId || index}
                  className={`relative flex items-center justify-between p-3 sm:p-4 rounded-2xl border transition-all ${
                    isMe
                      ? 'bg-cyan-950/60 border-cyan-400 shadow-[0_0_20px_rgba(0,240,255,0.4)]'
                      : isTop1
                      ? 'bg-amber-950/40 border-amber-400/80 shadow-[0_0_25px_rgba(251,191,36,0.3)]'
                      : isTop2
                      ? 'bg-slate-900/60 border-slate-300/60 shadow-[0_0_15px_rgba(203,213,225,0.2)]'
                      : isTop3
                      ? 'bg-amber-950/30 border-amber-600/50'
                      : 'bg-black/50 border-white/10 hover:border-white/20'
                  }`}
                >
                  {/* Left: Rank & Pilot Info */}
                  <div className="flex items-center gap-3 sm:gap-4">
                    {/* Rank Badge */}
                    <div
                      className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-sm font-black italic shrink-0 ${
                        isTop1
                          ? 'bg-amber-400 text-black shadow-[0_0_15px_#fbbf24]'
                          : isTop2
                          ? 'bg-slate-300 text-black shadow-[0_0_12px_#cbd5e1]'
                          : isTop3
                          ? 'bg-amber-700 text-white'
                          : 'bg-black/80 text-cyan-400 border border-cyan-500/30'
                      }`}
                    >
                      {isTop1 ? <Medal size={18} /> : `#${index + 1}`}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm sm:text-base font-black tracking-wide text-white">
                          {entry.displayName || 'Pilot'}
                        </span>
                        {isMe && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] bg-cyan-500 text-black font-black uppercase tracking-wider">
                            YOU
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] font-sans text-gray-400">
                        <span className="uppercase text-cyan-300 font-semibold">
                          {entry.difficulty || 'Easy'}
                        </span>
                        <span>•</span>
                        <span>Level {entry.maxLevel || 1}</span>
                        {entry.totalRings > 0 && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-0.5 text-fuchsia-300">
                              <Disc size={11} /> {entry.totalRings}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Score */}
                  <div className="text-right">
                    <div className="text-base sm:text-xl font-black text-cyan-300 tracking-wider">
                      {entry.highScore.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-gray-400 font-sans uppercase tracking-widest">
                      Points
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <footer className="p-3 sm:p-4 bg-black/70 border-t border-cyan-500/20 text-center font-sans text-xs text-gray-400 shrink-0">
          Scores are saved continuously to the cloud whenever you complete a mission or crash.
        </footer>
      </div>

      {/* Auth Modal Triggered from Leaderboard */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={() => {
          loadLeaderboard();
        }}
      />
    </div>
  );
}
