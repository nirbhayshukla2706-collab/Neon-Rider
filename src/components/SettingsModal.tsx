import React from 'react';
import { Volume2, VolumeX, X, Trophy, Disc, Zap, Play, RotateCcw, Gauge, Smartphone, Sparkles, Music } from 'lucide-react';
import { useGameStore, Difficulty, triggerHaptic } from '../store';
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
    soundFX.playClick(!isMuted); // play before state flips if unmuting
    toggleMute();
  };

  const handleGraphicsChange = (quality: 'optimized' | 'ultra') => {
    soundFX.playClick(isMuted);
    setGraphicsQuality(quality);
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200"
    >
      <div
        id="settings-modal-card"
        className="relative w-full max-w-lg bg-[#070718]/95 border-2 border-cyan-500/50 rounded-2xl p-6 sm:p-8 shadow-[0_0_40px_rgba(0,240,255,0.25)] text-white"
        style={{ fontFamily: 'var(--font-orbitron), sans-serif' }}
      >
        {/* Close Button */}
        <button
          id="settings-close-btn"
          onClick={() => {
            soundFX.playClick(isMuted);
            onClose();
          }}
          className="absolute top-4 right-4 p-2 text-cyan-400 hover:text-white rounded-lg border border-cyan-500/40 hover:border-cyan-400 transition-colors"
          aria-label="Close"
        >
          <X size={20} />
        </button>

        {/* Modal Title */}
        <div className="text-center mb-6">
          <h2 className="text-2xl sm:text-3xl font-black italic tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-200 to-fuchsia-400 drop-shadow-[0_0_15px_rgba(0,255,255,0.7)]">
            {isPausedMode ? 'SYSTEM PAUSED' : 'GAME SETTINGS'}
          </h2>
          <div className="w-24 h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent mx-auto mt-2" />
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/30">
            <Trophy className="text-amber-400 shrink-0" size={24} />
            <div>
              <div className="text-[10px] text-cyan-300 font-bold uppercase tracking-wider">High Score</div>
              <div className="text-xl font-black text-amber-300 drop-shadow-[0_0_8px_rgba(255,170,0,0.8)]">
                {highScore}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl bg-purple-950/40 border border-purple-500/30">
            <Disc className="text-fuchsia-400 shrink-0" size={24} />
            <div>
              <div className="text-[10px] text-fuchsia-300 font-bold uppercase tracking-wider">Rings Total</div>
              <div className="text-xl font-black text-fuchsia-300 drop-shadow-[0_0_8px_rgba(255,0,255,0.8)]">
                {ringsCollected}
              </div>
            </div>
          </div>
        </div>

        {/* Graphics & Performance Mode */}
        <div className="mb-5">
          <div className="text-xs text-cyan-300 font-bold tracking-wider uppercase mb-2 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Gauge size={14} className="text-cyan-400" />
              Graphics & Performance
            </span>
            <span className="text-[10px] text-gray-400 font-sans">Android / Mobile Optimized</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              id="quality-optimized-btn"
              onClick={() => handleGraphicsChange('optimized')}
              className={`p-2.5 rounded-xl border text-left transition-all ${
                graphicsQuality === 'optimized'
                  ? 'bg-emerald-950/60 border-emerald-400 text-emerald-300 shadow-[0_0_15px_rgba(52,211,153,0.3)] scale-[1.02]'
                  : 'bg-black/30 border-gray-700/60 text-gray-400 hover:border-gray-500'
              }`}
            >
              <div className="text-xs font-black tracking-wider flex items-center justify-between">
                <span>OPTIMIZED</span>
                {graphicsQuality === 'optimized' && <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />}
              </div>
              <div className="text-[10px] text-gray-400 font-sans mt-0.5">Smooth 60 FPS (Android / Mobile)</div>
            </button>

            <button
              id="quality-ultra-btn"
              onClick={() => handleGraphicsChange('ultra')}
              className={`p-2.5 rounded-xl border text-left transition-all ${
                graphicsQuality === 'ultra'
                  ? 'bg-cyan-950/60 border-cyan-400 text-cyan-300 shadow-[0_0_15px_rgba(0,255,255,0.4)] scale-[1.02]'
                  : 'bg-black/30 border-gray-700/60 text-gray-400 hover:border-gray-500'
              }`}
            >
              <div className="text-xs font-black tracking-wider flex items-center justify-between">
                <span>ULTRA NEON</span>
                {graphicsQuality === 'ultra' && <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_6px_#00f0ff]" />}
              </div>
              <div className="text-[10px] text-gray-400 font-sans mt-0.5">High Bloom & Post-FX</div>
            </button>
          </div>
        </div>

        {/* Audio & Haptic Row */}
        <div className="grid grid-cols-2 gap-2 mb-5">
          {/* Audio Toggle */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-cyan-500/30">
            <div className="flex items-center gap-2">
              {isMuted ? <VolumeX className="text-red-400" size={18} /> : <Volume2 className="text-cyan-400" size={18} />}
              <div>
                <div className="text-xs font-bold text-cyan-200">Audio</div>
                <div className="text-[10px] text-gray-400 font-sans">{isMuted ? 'Muted' : 'Sound On'}</div>
              </div>
            </div>
            <button
              id="audio-toggle-btn"
              onClick={handleMuteToggle}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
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
            <div className="flex items-center gap-2">
              <Smartphone className={hapticsEnabled ? 'text-cyan-400' : 'text-gray-500'} size={18} />
              <div>
                <div className="text-xs font-bold text-cyan-200">Vibration</div>
                <div className="text-[10px] text-gray-400 font-sans">{hapticsEnabled ? 'Haptics On' : 'Haptics Off'}</div>
              </div>
            </div>
            <button
              id="haptics-toggle-btn"
              onClick={handleHapticsToggle}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                hapticsEnabled
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                  : 'bg-gray-800 border-gray-600 text-gray-400'
              }`}
            >
              {hapticsEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Background Music Volume & Current Track */}
        <div className="p-3 rounded-xl bg-black/40 border border-cyan-500/30 mb-5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Music className="text-cyan-400" size={18} />
              <div>
                <div className="text-xs font-bold text-cyan-200">Background Music</div>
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
            className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
        </div>

        {/* Difficulty Select */}
        <div className="mb-5">
          <div className="text-xs text-cyan-300 font-bold tracking-wider uppercase mb-2 flex items-center gap-2">
            <Zap size={14} className="text-cyan-400" />
            Speed & Difficulty
          </div>
          <div className="grid grid-cols-2 gap-2">
            {difficulties.map((d) => {
              const isSelected = difficulty === d.id;
              return (
                <button
                  key={d.id}
                  id={`diff-btn-${d.id}`}
                  onClick={() => handleDifficultyChange(d.id)}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    isSelected
                      ? `bg-cyan-950/70 border-cyan-400 text-cyan-300 shadow-[0_0_15px_rgba(0,255,255,0.4)] scale-[1.02]`
                      : 'bg-black/30 border-gray-700/60 text-gray-400 hover:border-gray-500'
                  }`}
                >
                  <div className="text-xs font-black tracking-wider flex items-center justify-between">
                    <span>{d.label}</span>
                    {isSelected && <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_6px_#00f0ff]" />}
                  </div>
                  <div className="text-[10px] text-gray-400 font-sans mt-0.5">{d.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Ship Color Customization */}
        <div className="mb-6">
          <div className="text-xs text-cyan-300 font-bold tracking-wider uppercase mb-2">
            Ship Neon Accent
          </div>
          <div className="flex items-center gap-3">
            {shipColors.map((sc) => (
              <button
                key={sc.value}
                id={`ship-color-${sc.name.toLowerCase().replace(' ', '-')}`}
                onClick={() => handleShipColor(sc.value)}
                className={`flex-1 flex flex-col items-center gap-1.5 p-2 rounded-lg border transition-all ${
                  shipColor === sc.value
                    ? 'border-cyan-400 bg-cyan-950/40 shadow-[0_0_10px_rgba(0,255,255,0.4)]'
                    : 'border-gray-800 bg-black/40 hover:border-gray-600'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full ${sc.bg} shadow-[0_0_8px_currentColor]`}
                  style={{ color: sc.value }}
                />
                <span className="text-[10px] text-gray-300 font-sans font-semibold">{sc.name.split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Controls Quick Guide */}
        <div className="p-3 rounded-xl bg-black/40 border border-cyan-500/20 text-xs text-gray-300 mb-6 font-sans">
          <div className="font-bold text-cyan-300 uppercase tracking-wider mb-1" style={{ fontFamily: 'var(--font-orbitron)' }}>
            CONTROLS
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div>• <span className="text-white font-semibold">Mouse / Touch:</span> Steer ship left & right</div>
            <div>• <span className="text-white font-semibold">A / D or ← / →:</span> Keyboard steering</div>
            <div>• <span className="text-cyan-400 font-semibold">Collect Rings:</span> +25 Pts & Bonus Speed</div>
            <div>• <span className="text-fuchsia-400 font-semibold">Plasma Blaster:</span> Auto-fires at red cubes</div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          {isPausedMode ? (
            <>
              <button
                id="modal-resume-btn"
                onClick={handleResume}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-cyan-500/20 border-2 border-cyan-400 text-cyan-300 font-black tracking-wider hover:bg-cyan-400 hover:text-black transition-all shadow-[0_0_15px_rgba(0,255,255,0.4)]"
              >
                <Play size={18} />
                RESUME
              </button>
              <button
                id="modal-restart-btn"
                onClick={handleRestart}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-500/20 border-2 border-amber-400 text-amber-300 font-black tracking-wider hover:bg-amber-400 hover:text-black transition-all"
              >
                <RotateCcw size={18} />
                RESTART
              </button>
              <button
                id="modal-exit-btn"
                onClick={handleExitToStart}
                className="py-3 px-4 rounded-xl bg-red-500/20 border border-red-500/50 text-red-300 font-bold hover:bg-red-500/30 transition-all text-xs"
              >
                MENU
              </button>
            </>
          ) : (
            <button
              id="modal-done-btn"
              onClick={() => {
                soundFX.playClick(isMuted);
                onClose();
              }}
              className="w-full py-3 rounded-xl bg-cyan-500/20 border-2 border-cyan-400 text-cyan-300 font-black tracking-wider hover:bg-cyan-400 hover:text-black transition-all shadow-[0_0_15px_rgba(0,255,255,0.4)]"
            >
              SAVE & RETURN
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
