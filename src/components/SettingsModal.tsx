import React from 'react';
import {
  Volume2,
  VolumeX,
  X,
  Trophy,
  Disc,
  Zap,
  Play,
  RotateCcw,
  Gauge,
  Smartphone,
  Music,
  Monitor,
  Sliders,
  Check,
} from 'lucide-react';
import { useGameStore, Difficulty, RenderResolution, triggerHaptic } from '../store';
import { soundFX } from '../utils/audio';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isPausedMode?: boolean;
}

export default function SettingsModal({ isOpen, onClose, isPausedMode = false }: SettingsModalProps) {
  const isMuted = useGameStore((s) => s.isMuted);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const musicVolume = useGameStore((s) => s.musicVolume);
  const setMusicVolume = useGameStore((s) => s.setMusicVolume);
  const status = useGameStore((s) => s.status);
  const difficulty = useGameStore((s) => s.difficulty);
  const setDifficulty = useGameStore((s) => s.setDifficulty);
  const highScore = useGameStore((s) => s.highScore);
  const ringsCollected = useGameStore((s) => s.ringsCollected);
  const setStatus = useGameStore((s) => s.setStatus);
  const reset = useGameStore((s) => s.reset);
  const shipColor = useGameStore((s) => s.shipColor);
  const setShipColor = useGameStore((s) => s.setShipColor);
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);
  const setGraphicsQuality = useGameStore((s) => s.setGraphicsQuality);
  const renderResolution = useGameStore((s) => s.renderResolution);
  const setRenderResolution = useGameStore((s) => s.setRenderResolution);
  const hapticsEnabled = useGameStore((s) => s.hapticsEnabled);
  const toggleHaptics = useGameStore((s) => s.toggleHaptics);

  if (!isOpen) return null;

  const handleDifficultyChange = (diff: Difficulty) => {
    soundFX.playClick(isMuted);
    setDifficulty(diff);
  };

  const handleShipColor = (color: string) => {
    soundFX.playClick(isMuted);
    setShipColor(color);
  };

  const handleMuteToggle = () => {
    soundFX.playClick(!isMuted);
    toggleMute();
  };

  const handleGraphicsChange = (quality: 'optimized' | 'ultra') => {
    soundFX.playClick(isMuted);
    setGraphicsQuality(quality);
  };

  const handleResolutionChange = (res: RenderResolution) => {
    soundFX.playClick(isMuted);
    setRenderResolution(res);
  };

  const handleHapticsToggle = () => {
    soundFX.playClick(isMuted);
    toggleHaptics();
    if (!hapticsEnabled) triggerHaptic([30, 40, 30]);
  };

  const handleResume = () => {
    soundFX.playStart(isMuted);
    onClose();
    if (isPausedMode) {
      setStatus('playing');
    }
  };

  const handleRestart = () => {
    soundFX.playStart(isMuted);
    reset();
    onClose();
  };

  const handleExitToStart = () => {
    soundFX.playClick(isMuted);
    setStatus('start');
    onClose();
  };

  const resolutions: { id: RenderResolution; label: string; desc: string; badge: string }[] = [
    { id: 'standard', label: 'STANDARD (1.0x)', desc: 'Smooth 60 FPS • Lower GPU load', badge: '720p/1080p' },
    { id: 'high', label: 'HIGH HD (1.5x)', desc: 'Sharp edges • Balanced graphics', badge: 'CRISP HD' },
    { id: 'native', label: 'ULTRA (2.0x+)', desc: 'Native Retina • Razor sharp neon', badge: 'RETINA' },
  ];

  const difficulties: { id: Difficulty; label: string; desc: string; color: string }[] = [
    { id: 'easy', label: 'EASY', desc: 'Relaxed cruise speed', color: 'border-emerald-400 text-emerald-400' },
    { id: 'medium', label: 'MEDIUM', desc: 'Standard hyper-highway', color: 'border-cyan-400 text-cyan-400' },
    { id: 'hard', label: 'HARD', desc: 'High-speed hazard zone', color: 'border-amber-400 text-amber-400' },
    { id: 'extreme', label: 'EXTREME', desc: 'Overdrive reflex test', color: 'border-red-500 text-red-400' },
  ];

  const shipColors = [
    { name: 'Cyan Blast', value: '#00f0ff', bg: 'bg-[#00f0ff]' },
    { name: 'Hot Magenta', value: '#ff007f', bg: 'bg-[#ff007f]' },
    { name: 'Neon Amber', value: '#ffaa00', bg: 'bg-[#ffaa00]' },
    { name: 'Cyber Lime', value: '#39ff14', bg: 'bg-[#39ff14]' },
  ];

  return (
    <div
      id="settings-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200 select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          soundFX.playClick(isMuted);
          onClose();
        }
      }}
    >
      <div
        id="settings-modal-card"
        className="relative w-full max-w-2xl max-h-[92dvh] sm:max-h-[88vh] flex flex-col bg-[#070919]/95 border-2 border-cyan-400/80 rounded-2xl sm:rounded-3xl shadow-[0_0_60px_rgba(0,240,255,0.4)] text-white overflow-hidden select-none"
        style={{ fontFamily: 'var(--font-orbitron), sans-serif' }}
      >
        {/* Ambient Top Glows */}
        <div className="absolute top-0 right-1/4 w-72 h-20 bg-cyan-500/15 blur-3xl pointer-events-none" />
        <div className="absolute top-0 left-1/4 w-72 h-20 bg-fuchsia-500/15 blur-3xl pointer-events-none" />

        {/* Modal Top Header (Sticky / Fixed) */}
        <header className="flex items-center justify-between p-3.5 sm:p-5 border-b border-cyan-500/30 bg-black/40 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="p-2 sm:p-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 shadow-[0_0_12px_rgba(0,240,255,0.4)]">
              <Sliders size={20} />
            </div>
            <div>
              <h2 className="text-lg sm:text-2xl font-black italic tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-200 to-fuchsia-400">
                {isPausedMode ? 'SYSTEM PAUSED' : 'GAME SETTINGS'}
              </h2>
              <div className="text-[10px] sm:text-[11px] text-cyan-300/70 font-sans flex items-center gap-1.5">
                <span>Display Resolution</span>
                <span className="w-1 h-1 rounded-full bg-cyan-400" />
                <span>Audio & Flight Controls</span>
              </div>
            </div>
          </div>

          <button
            id="settings-close-btn"
            onClick={() => {
              soundFX.playClick(isMuted);
              onClose();
            }}
            className="p-2 text-cyan-400 hover:text-white rounded-xl border border-cyan-500/40 hover:border-cyan-400 transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer active:scale-95"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </header>

        {/* Scrollable Settings Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 custom-scrollbar">
          {/* Quick Pilot Telemetry Row */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/30">
              <Trophy className="text-amber-400 shrink-0" size={22} />
              <div>
                <div className="text-[10px] text-cyan-300 font-bold uppercase tracking-wider">High Score</div>
                <div className="text-lg sm:text-xl font-black text-amber-300 drop-shadow-[0_0_8px_rgba(255,170,0,0.8)]">
                  {highScore}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3 p-3 rounded-xl bg-purple-950/40 border border-purple-500/30">
              <Disc className="text-fuchsia-400 shrink-0" size={22} />
              <div>
                <div className="text-[10px] text-fuchsia-300 font-bold uppercase tracking-wider">Rings Total</div>
                <div className="text-lg sm:text-xl font-black text-fuchsia-300 drop-shadow-[0_0_8px_rgba(255,0,255,0.8)]">
                  {ringsCollected}
                </div>
              </div>
            </div>
          </div>

          {/* 1. Display Resolution & Canvas Render Scale */}
          <div className="p-3.5 sm:p-4 rounded-xl bg-black/40 border border-cyan-500/30">
            <div className="text-xs text-cyan-300 font-bold tracking-wider uppercase mb-2.5 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Monitor size={15} className="text-cyan-400" />
                Display Resolution & Render Scale
              </span>
              <span className="text-[10px] text-gray-400 font-sans">Pixel Density (DPR)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {resolutions.map((res) => {
                const isSelected = renderResolution === res.id;
                return (
                  <button
                    key={res.id}
                    id={`res-btn-${res.id}`}
                    onClick={() => handleResolutionChange(res.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-950/70 border-cyan-400 text-cyan-200 shadow-[0_0_15px_rgba(0,255,255,0.35)] scale-[1.01]'
                        : 'bg-black/30 border-gray-700/60 text-gray-400 hover:border-gray-500 hover:text-gray-200'
                    }`}
                  >
                    <div className="text-xs font-black tracking-wider flex items-center justify-between">
                      <span>{res.label}</span>
                      {isSelected ? (
                        <Check size={14} className="text-cyan-400" />
                      ) : (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-400 border border-gray-700 font-sans">
                          {res.badge}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-gray-400 font-sans mt-1 leading-snug">{res.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Visual Quality & Performance Preset */}
          <div className="p-3.5 sm:p-4 rounded-xl bg-black/40 border border-cyan-500/30">
            <div className="text-xs text-cyan-300 font-bold tracking-wider uppercase mb-2.5 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Gauge size={15} className="text-cyan-400" />
                Graphics & Effects Preset
              </span>
              <span className="text-[10px] text-gray-400 font-sans">Bloom & Starfield</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                id="quality-optimized-btn"
                onClick={() => handleGraphicsChange('optimized')}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  graphicsQuality === 'optimized'
                    ? 'bg-emerald-950/60 border-emerald-400 text-emerald-300 shadow-[0_0_15px_rgba(52,211,153,0.3)] scale-[1.01]'
                    : 'bg-black/30 border-gray-700/60 text-gray-400 hover:border-gray-500'
                }`}
              >
                <div className="text-xs font-black tracking-wider flex items-center justify-between">
                  <span>OPTIMIZED (60 FPS)</span>
                  {graphicsQuality === 'optimized' && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
                  )}
                </div>
                <div className="text-[10px] text-gray-400 font-sans mt-0.5">Smooth performance for all devices</div>
              </button>

              <button
                id="quality-ultra-btn"
                onClick={() => handleGraphicsChange('ultra')}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  graphicsQuality === 'ultra'
                    ? 'bg-cyan-950/60 border-cyan-400 text-cyan-300 shadow-[0_0_15px_rgba(0,255,255,0.4)] scale-[1.01]'
                    : 'bg-black/30 border-gray-700/60 text-gray-400 hover:border-gray-500'
                }`}
              >
                <div className="text-xs font-black tracking-wider flex items-center justify-between">
                  <span>ULTRA NEON</span>
                  {graphicsQuality === 'ultra' && (
                    <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_6px_#00f0ff]" />
                  )}
                </div>
                <div className="text-[10px] text-gray-400 font-sans mt-0.5">Intense bloom & 2,200 deep space stars</div>
              </button>
            </div>
          </div>

          {/* 3. Audio & Haptic Feedback Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Audio Toggle */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-cyan-500/30">
              <div className="flex items-center gap-2.5">
                {isMuted ? <VolumeX className="text-red-400" size={18} /> : <Volume2 className="text-cyan-400" size={18} />}
                <div>
                  <div className="text-xs font-bold text-cyan-200">Audio Master</div>
                  <div className="text-[10px] text-gray-400 font-sans">{isMuted ? 'Muted' : 'Sound On'}</div>
                </div>
              </div>
              <button
                id="audio-toggle-btn"
                onClick={handleMuteToggle}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                  isMuted
                    ? 'bg-red-500/20 border-red-400 text-red-300'
                    : 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                }`}
              >
                {isMuted ? 'OFF' : 'ON'}
              </button>
            </div>

            {/* Haptic Vibration Toggle */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-cyan-500/30">
              <div className="flex items-center gap-2.5">
                <Smartphone className={hapticsEnabled ? 'text-cyan-400' : 'text-gray-500'} size={18} />
                <div>
                  <div className="text-xs font-bold text-cyan-200">Vibration</div>
                  <div className="text-[10px] text-gray-400 font-sans">{hapticsEnabled ? 'Haptics Enabled' : 'Haptics Disabled'}</div>
                </div>
              </div>
              <button
                id="haptics-toggle-btn"
                onClick={handleHapticsToggle}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                  hapticsEnabled
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                    : 'bg-gray-800 border-gray-600 text-gray-400'
                }`}
              >
                {hapticsEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {/* 4. Background Music Volume & Track Info */}
          <div className="p-3.5 sm:p-4 rounded-xl bg-black/40 border border-cyan-500/30">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Music className="text-cyan-400" size={17} />
                <div>
                  <div className="text-xs font-bold text-cyan-200">Music Volume</div>
                  <div className="text-[10px] text-cyan-400/80 font-mono">
                    {status === 'start'
                      ? '♫ Track: Neon Dreams (96 BPM)'
                      : status === 'difficulty' || status === 'levels'
                      ? '♫ Track: Cyber Grid (118 BPM)'
                      : `♫ Track: Hyperspace Overdrive (${difficulty.toUpperCase()})`}
                  </div>
                </div>
              </div>
              <span className="text-xs font-bold font-mono text-cyan-300">
                {isMuted ? '0%' : `${Math.round(musicVolume * 100)}%`}
              </span>
            </div>
            <input
              id="music-volume-slider"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : musicVolume}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setMusicVolume(val);
                if (isMuted && val > 0) toggleMute();
              }}
              className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          {/* 5. Speed & Flight Difficulty */}
          <div>
            <div className="text-xs text-cyan-300 font-bold tracking-wider uppercase mb-2 flex items-center gap-2">
              <Zap size={14} className="text-cyan-400" />
              Speed & Difficulty
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {difficulties.map((d) => {
                const isSelected = difficulty === d.id;
                return (
                  <button
                    key={d.id}
                    id={`diff-btn-${d.id}`}
                    onClick={() => handleDifficultyChange(d.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? `bg-cyan-950/70 border-cyan-400 text-cyan-300 shadow-[0_0_15px_rgba(0,255,255,0.4)] scale-[1.01]`
                        : 'bg-black/30 border-gray-700/60 text-gray-400 hover:border-gray-500'
                    }`}
                  >
                    <div className="text-xs font-black tracking-wider flex items-center justify-between">
                      <span>{d.label}</span>
                      {isSelected && <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_6px_#00f0ff]" />}
                    </div>
                    <div className="text-[10px] text-gray-400 font-sans mt-0.5 leading-snug">{d.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6. Ship Neon Accent Customization */}
          <div>
            <div className="text-xs text-cyan-300 font-bold tracking-wider uppercase mb-2">
              Ship Neon Accent
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {shipColors.map((sc) => (
                <button
                  key={sc.value}
                  id={`ship-color-${sc.name.toLowerCase().replace(' ', '-')}`}
                  onClick={() => handleShipColor(sc.value)}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border transition-all cursor-pointer ${
                    shipColor === sc.value
                      ? 'border-cyan-400 bg-cyan-950/40 shadow-[0_0_12px_rgba(0,255,255,0.4)]'
                      : 'border-gray-800 bg-black/40 hover:border-gray-600'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full shrink-0 ${sc.bg} shadow-[0_0_8px_currentColor]`}
                    style={{ color: sc.value }}
                  />
                  <span className="text-[11px] text-gray-300 font-sans font-semibold truncate">{sc.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 7. Controls Quick Guide */}
          <div className="p-3.5 rounded-xl bg-black/40 border border-cyan-500/20 text-xs text-gray-300 font-sans">
            <div className="font-bold text-cyan-300 uppercase tracking-wider mb-1.5" style={{ fontFamily: 'var(--font-orbitron)' }}>
              FLIGHT CONTROLS
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              <div>• <span className="text-white font-semibold">Mouse / Touch:</span> Drag or slide left & right</div>
              <div>• <span className="text-white font-semibold">A / D or ← / →:</span> Keyboard precision steering</div>
              <div>• <span className="text-cyan-400 font-semibold">Collect Rings:</span> +25 Pts & Hyperspeed bonus</div>
              <div>• <span className="text-fuchsia-400 font-semibold">Plasma Blaster:</span> Auto-target red cubes</div>
            </div>
          </div>
        </div>

        {/* Modal Bottom Action Buttons (Sticky / Fixed) */}
        <footer className="p-3.5 sm:p-4 border-t border-cyan-500/30 bg-black/60 backdrop-blur-sm shrink-0 flex gap-2.5 sm:gap-3">
          {isPausedMode ? (
            <>
              <button
                id="modal-resume-btn"
                onClick={handleResume}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-cyan-500/20 border-2 border-cyan-400 text-cyan-300 font-black tracking-wider hover:bg-cyan-400 hover:text-black transition-all shadow-[0_0_15px_rgba(0,255,255,0.4)] active:scale-95 cursor-pointer text-xs sm:text-sm"
              >
                <Play size={16} />
                RESUME
              </button>
              <button
                id="modal-restart-btn"
                onClick={handleRestart}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-500/20 border-2 border-amber-400 text-amber-300 font-black tracking-wider hover:bg-amber-400 hover:text-black transition-all active:scale-95 cursor-pointer text-xs sm:text-sm"
              >
                <RotateCcw size={16} />
                RESTART
              </button>
              <button
                id="modal-exit-btn"
                onClick={handleExitToStart}
                className="py-3 px-4 rounded-xl bg-red-500/20 border border-red-500/50 text-red-300 font-bold hover:bg-red-500/30 transition-all text-xs active:scale-95 cursor-pointer"
              >
                EXIT
              </button>
            </>
          ) : (
            <button
              id="modal-done-btn"
              onClick={() => {
                soundFX.playClick(isMuted);
                onClose();
              }}
              className="w-full py-3 rounded-xl bg-cyan-500/20 border-2 border-cyan-400 text-cyan-300 font-black tracking-wider hover:bg-cyan-400 hover:text-black transition-all shadow-[0_0_15px_rgba(0,255,255,0.4)] active:scale-95 cursor-pointer text-xs sm:text-sm flex items-center justify-center gap-2"
            >
              <Check size={16} />
              SAVE & RETURN
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
