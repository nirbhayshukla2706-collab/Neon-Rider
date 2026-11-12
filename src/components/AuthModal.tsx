import React, { useState } from 'react';
import { registerPilot, loginPilot } from '../lib/pilotAuthService';
import { soundFX } from '../utils/audio';
import { useGameStore } from '../store';
import {
  X,
  Lock,
  User,
  Sparkles,
  AlertCircle,
  LogIn,
  UserPlus,
  ShieldCheck,
  Eye,
  EyeOff,
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function AuthModal({ isOpen, onClose, onSuccess }: AuthModalProps) {
  const isMuted = useGameStore((s) => s.isMuted);
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedUsername = username.trim();
    if (!trimmedUsername) {
      setError('Please enter a pilot username.');
      return;
    }

    if (trimmedUsername.length < 3) {
      setError('Pilot username must be at least 3 characters.');
      return;
    }

    if (trimmedUsername.length > 20) {
      setError('Pilot username cannot exceed 20 characters.');
      return;
    }

    if (!/^[a-zA-Z0-9_.-]+$/.test(trimmedUsername)) {
      setError('Username can only contain letters, numbers, underscores, dashes, and dots.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (isSignUp && password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    setIsLoading(true);

    try {
      if (isSignUp) {
        await registerPilot(trimmedUsername, password);
      } else {
        await loginPilot(trimmedUsername, password);
      }

      soundFX.playBonus(isMuted);
      setIsLoading(false);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Pilot authentication error:', err);
      setError(err?.message || 'Authentication failed. Please check your credentials.');
      setIsLoading(false);
    }
  };

  return (
    <div
      id="auth-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200 select-none"
      style={{ fontFamily: 'var(--font-orbitron), sans-serif' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          soundFX.playClick(isMuted);
          onClose();
        }
      }}
    >
      <div
        id="auth-modal-dialog"
        className="relative w-full max-w-md max-h-[92dvh] overflow-y-auto p-5 sm:p-8 bg-[#090b1c]/95 border-2 border-cyan-400/80 rounded-3xl shadow-[0_0_50px_rgba(0,240,255,0.4)] text-white select-none"
      >
        {/* Ambient Top Glow */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-32 bg-cyan-500/20 blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 shadow-[0_0_12px_#00f0ff]">
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black italic tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-white to-cyan-400">
                {isSignUp ? 'PILOT REGISTRATION' : 'PILOT SIGN IN'}
              </h2>
              <p className="text-[11px] font-sans text-cyan-300/70 tracking-normal">
                {isSignUp
                  ? 'Create your callsign to compete on the Leaderboard'
                  : 'Log in with your username & password'}
              </p>
            </div>
          </div>

          <button
            id="close-auth-modal-btn"
            onClick={() => {
              soundFX.playClick(isMuted);
              onClose();
            }}
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Mode Selector Tabs */}
        <div className="grid grid-cols-2 gap-2 mb-5 p-1 bg-black/50 border border-cyan-500/30 rounded-2xl">
          <button
            type="button"
            onClick={() => {
              soundFX.playClick(isMuted);
              setIsSignUp(false);
              setError(null);
            }}
            className={`py-2 text-xs font-black tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              !isSignUp
                ? 'bg-cyan-500 text-black shadow-[0_0_15px_#00f0ff]'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <LogIn size={14} />
            LOG IN
          </button>
          <button
            type="button"
            onClick={() => {
              soundFX.playClick(isMuted);
              setIsSignUp(true);
              setError(null);
            }}
            className={`py-2 text-xs font-black tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              isSignUp
                ? 'bg-gradient-to-r from-fuchsia-500 to-cyan-400 text-black shadow-[0_0_15px_rgba(255,0,255,0.6)]'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <UserPlus size={14} />
            REGISTER
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-500/60 text-red-300 text-xs font-sans flex items-start gap-2">
            <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Username / Password Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-cyan-300/90 mb-1 font-bold">
              Pilot Callsign / Username
            </label>
            <div className="relative">
              <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyan-400/80" />
              <input
                id="auth-username-input"
                type="text"
                required
                autoComplete="username"
                maxLength={20}
                placeholder="e.g. NeonGhost99"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-black/60 border border-cyan-500/40 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-300 focus:ring-2 focus:ring-cyan-500/40 font-sans tracking-wide"
              />
            </div>
            {isSignUp && (
              <p className="text-[10px] font-sans text-gray-400 mt-1">
                3–20 characters, letters, numbers, underscores and dashes.
              </p>
            )}
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-cyan-300/90 mb-1 font-bold">
              Security Password
            </label>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyan-400/80" />
              <input
                id="auth-password-input"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 bg-black/60 border border-cyan-500/40 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-300 focus:ring-2 focus:ring-cyan-500/40 font-sans"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-cyan-300 p-1 cursor-pointer"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {isSignUp && (
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-cyan-300/90 mb-1 font-bold">
                Confirm Password
              </label>
              <div className="relative">
                <ShieldCheck size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyan-400/80" />
                <input
                  id="auth-confirm-password-input"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-black/60 border border-cyan-500/40 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-300 focus:ring-2 focus:ring-cyan-500/40 font-sans"
                />
              </div>
            </div>
          )}

          {/* Submit Button */}
          <button
            id="auth-submit-btn"
            type="submit"
            disabled={isLoading}
            className="w-full py-3 mt-3 bg-gradient-to-r from-cyan-400 via-sky-300 to-cyan-500 hover:from-cyan-300 hover:to-cyan-400 text-black font-black tracking-wider text-sm rounded-xl shadow-[0_0_25px_rgba(0,240,255,0.7)] transition-all active:scale-95 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
          >
            {isSignUp ? <UserPlus size={16} /> : <LogIn size={16} />}
            {isLoading
              ? 'AUTHENTICATING PILOT...'
              : isSignUp
              ? 'REGISTER PILOT CALLSIGN'
              : 'LOG IN TO LEADERBOARD'}
          </button>
        </form>

        {/* Quick Helper */}
        <div className="mt-5 p-3 rounded-2xl bg-black/40 border border-cyan-500/20 text-center font-sans text-xs text-gray-400">
          <div className="text-cyan-300 font-bold mb-0.5">🚀 Global Pilot Network</div>
          <div>Your scores will be automatically linked to your pilot username across all devices.</div>
        </div>
      </div>
    </div>
  );
}

