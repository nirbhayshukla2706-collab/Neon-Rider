import React, { useState, useEffect } from 'react';
import { useGameStore } from '../store';
import { soundFX } from '../utils/audio';
import { musicManager } from '../utils/musicManager';
import SettingsModal from './SettingsModal';
import LeaderboardModal from './LeaderboardModal';
import AuthModal from './AuthModal';
import { onPilotAuthStateChanged, PilotUser } from '../lib/pilotAuthService';
import { Trophy, Volume2, VolumeX, User as UserIcon, LogIn, Sparkles, Zap } from 'lucide-react';
import { AdsterraBanner160x300 } from './AdsterraAd';

export default function StartScreen() {
  const setStatus = useGameStore((s) => s.setStatus);
  const isMuted = useGameStore((s) => s.isMuted);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const highScore = useGameStore((s) => s.highScore);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<PilotUser | null>(null);
  const [isHovered, setIsHovered] = useState(false);

  // Monitor auth status
  useEffect(() => {
    const unsub = onPilotAuthStateChanged((user) => {
      setCurrentUser(user);
    });
    return () => unsub();
  }, []);

  // Play start screen theme on mount
  useEffect(() => {
    if (!isMuted) {
      musicManager.playTheme('start');
    }
  }, [isMuted]);

  // Handle keyboard shortcut to start or pause
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      musicManager.unlock();
      if (isSettingsOpen || isLeaderboardOpen || isAuthOpen) {
        if (e.key === 'Escape') {
          setIsSettingsOpen(false);
          setIsLeaderboardOpen(false);
          setIsAuthOpen(false);
        }
        return;
      }
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleStart();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSettingsOpen, isLeaderboardOpen, isAuthOpen, isMuted]);

  const handleStart = () => {
    musicManager.unlock();
    soundFX.playStart(isMuted);
    setStatus('difficulty');
  };

  const openSettings = (e: React.MouseEvent) => {
    e.stopPropagation();
    musicManager.unlock();
    soundFX.playClick(isMuted);
    setIsSettingsOpen(true);
  };

  const openLeaderboard = (e: React.MouseEvent) => {
    e.stopPropagation();
    musicManager.unlock();
    soundFX.playClick(isMuted);
    setIsLeaderboardOpen(true);
  };

  const openAuth = (e: React.MouseEvent) => {
    e.stopPropagation();
    musicManager.unlock();
    soundFX.playClick(isMuted);
    setIsAuthOpen(true);
  };

  const toggleSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundFX.playClick(!isMuted);
    toggleMute();
  };

  return (
    <div
      id="neon-rider-start-screen"
      className="relative w-full h-full overflow-hidden select-none bg-[#050510]"
      style={{ fontFamily: 'var(--font-orbitron), sans-serif' }}
    >
      {/* Background Graphic matching Version 2 screenshot */}
      <div className="absolute inset-0 z-0">
        <img
          src="./assets/neon_rider_v2_bg.jpg"
          alt="Neon Rider 3D Universe"
          className="w-full h-full object-cover object-center pointer-events-none scale-[1.02] transform transition-transform duration-1000"
          referrerPolicy="no-referrer"
        />
        {/* Subtle Vignette & Neon Edge Bloom */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050510]/80 via-transparent to-[#050510]/40 pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(5,5,16,0.6)_100%)] pointer-events-none" />
      </div>

      {/* Floating Space Dust / Particle Atmosphere */}
      <div className="absolute inset-0 z-[1] pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-1/5 w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_#00f0ff] animate-pulse" />
        <div className="absolute top-1/3 right-1/4 w-2 h-2 rounded-full bg-fuchsia-400 shadow-[0_0_12px_#ff00ff] animate-pulse duration-1000" />
        <div className="absolute bottom-1/3 left-1/3 w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_8px_#0088ff] animate-pulse duration-700" />
        <div className="absolute top-1/2 right-1/6 w-1 h-1 rounded-full bg-yellow-300 shadow-[0_0_6px_#ffaa00] animate-pulse duration-500" />
      </div>

      {/* Top Bar Header Navigation */}
      <header className="absolute top-0 left-0 right-0 z-20 p-3 sm:p-5 md:p-6 flex items-center justify-between pointer-events-auto">
        {/* Top Left: Leaderboard CTA, High Score Pill & Sound Toggle */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Global Leaderboard Button */}
          <button
            id="start-leaderboard-btn"
            onClick={openLeaderboard}
            className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-amber-950/40 backdrop-blur-md border-2 border-amber-400/80 text-amber-300 hover:text-white hover:border-amber-300 hover:bg-amber-900/60 transition-all shadow-[0_0_18px_rgba(251,191,36,0.4)] text-xs sm:text-sm font-black cursor-pointer active:scale-95"
            title="View Global Leaderboard"
          >
            <Trophy size={16} className="text-amber-400 animate-bounce duration-1000" />
            <span className="hidden xs:inline tracking-wider">LEADERBOARD</span>
          </button>

          {/* User Sign In / Profile Pill */}
          <button
            id="start-auth-pill-btn"
            onClick={currentUser ? openLeaderboard : openAuth}
            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-xl backdrop-blur-md border transition-all text-xs font-bold cursor-pointer active:scale-95 ${
              currentUser
                ? 'bg-cyan-950/40 border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(0,240,255,0.3)]'
                : 'bg-black/60 border-cyan-500/40 text-gray-300 hover:text-white hover:border-cyan-300'
            }`}
            title={currentUser ? `Active Pilot: ${currentUser.displayName || 'Callsign Registered'}` : 'Log in with Username & Password to join Leaderboard'}
          >
            {currentUser ? (
              <>
                <div className="w-4 h-4 rounded-full bg-cyan-400 text-black text-[10px] font-black flex items-center justify-center">
                  {currentUser.displayName ? currentUser.displayName[0].toUpperCase() : 'P'}
                </div>
                <span className="max-w-[80px] sm:max-w-[120px] truncate font-sans text-[11px] sm:text-xs">
                  {currentUser.displayName || currentUser.username}
                </span>
              </>
            ) : (
              <>
                <LogIn size={15} className="text-cyan-400" />
                <span className="hidden sm:inline">PILOT LOGIN</span>
              </>
            )}
          </button>

          <button
            id="sound-toggle-btn"
            onClick={toggleSound}
            className="p-2 sm:p-2.5 rounded-xl bg-black/60 backdrop-blur-md border border-cyan-500/40 text-cyan-400 hover:text-white hover:border-cyan-300 transition-all shadow-[0_0_10px_rgba(0,255,255,0.2)] cursor-pointer"
            title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
            aria-label="Toggle Audio"
          >
            {isMuted ? <VolumeX size={18} className="text-red-400" /> : <Volume2 size={18} />}
          </button>
        </div>

        {/* Top Right: Glowing Neon Pause/Menu Button [ || ] */}
        <button
          id="start-menu-button"
          onClick={openSettings}
          className="group relative flex items-center justify-center w-11 h-11 sm:w-13 sm:h-13 rounded-xl sm:rounded-2xl bg-cyan-950/40 backdrop-blur-md border-2 border-cyan-400 shadow-[0_0_20px_rgba(0,240,255,0.8),inset_0_0_10px_rgba(0,240,255,0.4)] hover:shadow-[0_0_30px_rgba(0,240,255,1),inset_0_0_15px_rgba(0,240,255,0.6)] hover:border-white transition-all duration-300 active:scale-95 cursor-pointer"
          aria-label="Settings and Options"
          title="Game Menu"
        >
          {/* Glowing double pause bars || */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="w-1 sm:w-1.5 h-5 sm:h-6 rounded-sm bg-cyan-300 shadow-[0_0_8px_#00f0ff] group-hover:bg-white group-hover:shadow-[0_0_12px_#ffffff] transition-colors" />
            <span className="w-1 sm:w-1.5 h-5 sm:h-6 rounded-sm bg-cyan-300 shadow-[0_0_8px_#00f0ff] group-hover:bg-white group-hover:shadow-[0_0_12px_#ffffff] transition-colors" />
          </div>
        </button>
      </header>

      {/* Main Center Content: Futuristic Logo and Start CTA */}
      <main className="relative z-10 w-full h-full flex flex-col items-center justify-between pt-16 sm:pt-20 md:pt-24 pb-8 sm:pb-12 px-4 pointer-events-none">
        {/* LOGO CONTAINER */}
        <div className="relative flex flex-col items-center justify-center mt-4 sm:mt-8 md:mt-12">
          {/* Cosmic Glowing Neon Ring behind logo */}
          <div className="absolute -top-12 sm:-top-16 w-56 h-56 sm:w-72 sm:h-72 md:w-96 md:h-96 rounded-full border-4 border-fuchsia-500/40 shadow-[0_0_60px_rgba(255,0,255,0.5),inset_0_0_40px_rgba(0,255,255,0.3)] pointer-events-none opacity-80" />
          <div className="absolute -top-12 sm:-top-16 w-56 h-56 sm:w-72 sm:h-72 md:w-96 md:h-96 rounded-full border-t-4 border-r-4 border-cyan-400/80 pointer-events-none" />

          {/* Horizontal Laser Flare Streak */}
          <div className="absolute top-12 sm:top-16 md:top-20 w-80 sm:w-[480px] md:w-[680px] h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#00f0ff] pointer-events-none opacity-90" />

          {/* "Neon Rider" Angular Cyber Frame & Title */}
          <div className="relative px-6 sm:px-10 py-2 sm:py-3.5 my-1">
            {/* High-tech SVG polygon chamfered border */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none filter drop-shadow-[0_0_15px_rgba(0,240,255,0.9)]"
              viewBox="0 0 400 80"
              preserveAspectRatio="none"
            >
              <polygon
                points="25,4 375,4 395,40 375,76 25,76 5,40"
                fill="rgba(5, 10, 30, 0.35)"
                stroke="#00f0ff"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <polyline points="35,12 365,12" stroke="#ffffff" strokeWidth="1" opacity="0.6" />
              <circle cx="25" cy="4" r="2" fill="#00f0ff" />
              <circle cx="375" cy="4" r="2" fill="#00f0ff" />
              <circle cx="375" cy="76" r="2" fill="#00f0ff" />
              <circle cx="25" cy="76" r="2" fill="#00f0ff" />
            </svg>

            <h1
              id="neon-rider-logo-title"
              className="relative z-10 text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-black italic tracking-wider uppercase text-transparent bg-clip-text bg-gradient-to-b from-white via-cyan-200 to-cyan-400 drop-shadow-[0_0_25px_rgba(0,240,255,0.95)] px-4"
              style={{
                fontFamily: 'var(--font-orbitron), sans-serif',
                WebkitTextStroke: '1px rgba(0, 240, 255, 0.6)',
              }}
            >
              Neon Rider
            </h1>
          </div>

          {/* "3D" Fire Gradient & Cyber Accent Wings */}
          <div className="relative flex items-center justify-center gap-3 sm:gap-6 mt-0 sm:mt-1">
            <div className="flex items-center gap-1">
              <span className="w-8 sm:w-16 md:w-24 h-[3px] bg-gradient-to-r from-transparent to-fuchsia-500 shadow-[0_0_8px_#ff00ff]" />
              <span className="w-2.5 h-2.5 rotate-45 border-t-2 border-r-2 border-fuchsia-400" />
            </div>

            <span
              id="neon-rider-logo-3d"
              className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-black italic tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-fuchsia-500 via-pink-500 to-amber-400 drop-shadow-[0_0_25px_rgba(255,0,128,0.95)]"
              style={{
                fontFamily: 'var(--font-orbitron), sans-serif',
                WebkitTextStroke: '1px rgba(255, 120, 0, 0.5)',
              }}
            >
              3D
            </span>

            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rotate-45 border-b-2 border-l-2 border-amber-400" />
              <span className="w-8 sm:w-16 md:w-24 h-[3px] bg-gradient-to-l from-transparent to-amber-500 shadow-[0_0_8px_#ffaa00]" />
            </div>
          </div>
        </div>

        {/* BOTTOM SECTION: "PRESS TO START" BUTTON */}
        <div className="w-full flex flex-col items-center gap-4 sm:gap-6 pointer-events-auto mb-4">
          <button
            id="press-to-start-button"
            onClick={handleStart}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            className="group relative flex items-center justify-center gap-3 sm:gap-5 px-6 sm:px-10 py-3 sm:py-4 transition-all duration-300 transform hover:scale-105 active:scale-95 cursor-pointer focus:outline-none"
            aria-label="Press to Start Game"
          >
            {/* Left Bracket Graphic */}
            <div className="flex items-center">
              <span className="w-4 sm:w-8 h-[2.5px] bg-cyan-400 shadow-[0_0_10px_#00f0ff]" />
              <div className="w-3 sm:w-4 h-6 sm:h-8 border-t-2 border-l-2 border-b-2 border-cyan-400 shadow-[0_0_10px_#00f0ff]" />
            </div>

            {/* Glowing Text */}
            <span
              className="text-xl sm:text-2xl md:text-3xl font-black italic tracking-[0.25em] text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-cyan-300 drop-shadow-[0_0_15px_rgba(0,240,255,0.95)] animate-neon-pulse"
              style={{ fontFamily: 'var(--font-orbitron), sans-serif' }}
            >
              PRESS TO START
            </span>

            {/* Right Bracket Graphic */}
            <div className="flex items-center">
              <div className="w-3 sm:w-4 h-6 sm:h-8 border-t-2 border-r-2 border-b-2 border-cyan-400 shadow-[0_0_10px_#00f0ff]" />
              <span className="w-4 sm:w-8 h-[2.5px] bg-cyan-400 shadow-[0_0_10px_#00f0ff]" />
            </div>

            {/* Glowing ambient floor aura under button */}
            <div className="absolute -bottom-2 inset-x-8 h-4 bg-cyan-500/20 blur-md pointer-events-none rounded-full" />
          </button>

          {/* Quick Subtitle Hint & Core Flight Directives */}
          <div className="flex flex-col items-center gap-2 max-w-lg px-4 text-center">
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/40 text-[10px] sm:text-[11px] text-cyan-200 tracking-wider font-semibold shadow-[0_0_12px_rgba(0,240,255,0.2)]">
              <Zap size={13} className="text-amber-400 animate-pulse" />
              <span style={{ fontFamily: 'var(--font-orbitron)' }}>FASTER SPEED = FASTER SCORING</span>
            </div>
            <div className="text-[10px] sm:text-xs text-gray-400 font-sans tracking-wide">
              Avoid Obstacles (-1 Heart, -5 Pts, Speed Loss) • Collect Limited-Time Power Gems
            </div>
            <div className="text-[10px] sm:text-[11px] text-cyan-400/70 tracking-widest uppercase font-semibold font-sans">
              Press Space / Click Anywhere • Drag / Tilt to Steer
            </div>
          </div>
        </div>
      </main>

      {/* Desktop Right-Side 160x300 Adsterra Banner */}
      <div className="hidden lg:flex fixed right-4 top-1/2 -translate-y-1/2 z-20 pointer-events-auto">
        <AdsterraBanner160x300 />
      </div>

      {/* Global Leaderboard Modal */}
      <LeaderboardModal
        isOpen={isLeaderboardOpen}
        onClose={() => setIsLeaderboardOpen(false)}
      />

      {/* Auth Modal for Direct Sign In */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />

      {/* Settings / Options Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        isPausedMode={false}
      />
    </div>
  );
}

