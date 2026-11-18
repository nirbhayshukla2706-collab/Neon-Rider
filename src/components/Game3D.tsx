import React, { useRef, useMemo, useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { Volume2, VolumeX, Trophy, Disc, Zap, Heart, Sparkles, AlertTriangle, Flag, Settings, Play, Video, Shield } from 'lucide-react';
import { useGameStore, gameRefs, getObstacleCount, getPowerupCount, triggerHaptic, isMobileDevice, RenderResolution, PowerupType } from '../store';
import { soundFX } from '../utils/audio';
import { musicManager } from '../utils/musicManager';
import { portalAds } from '../utils/portalAds';
import * as THREE from 'three';
import StartScreen from './StartScreen';
import DifficultySelectScreen from './DifficultySelectScreen';
import LevelSelectScreen from './LevelSelectScreen';
import LevelCompleteModal from './LevelCompleteModal';
import SettingsModal from './SettingsModal';
import LeaderboardModal from './LeaderboardModal';
import { ADSTERRA_DIRECT_LINK, AdsterraNativeBanner } from './AdsterraAd';

function PowerupTimer({ type, endTime }: { type: string; endTime: number }) {
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    if (endTime <= Date.now()) {
      setTimeLeft(0);
      return;
    }
    const interval = setInterval(() => {
      const remaining = endTime - Date.now();
      if (remaining <= 0) {
        setTimeLeft(0);
        clearInterval(interval);
      } else {
        setTimeLeft(remaining);
      }
    }, 80);
    return () => clearInterval(interval);
  }, [endTime]);

  if (timeLeft <= 0) return null;

  const configs: Record<string, { label: string; textCol: string; barBg: string; maxTime: number }> = {
    shield: { label: 'SHIELD GEM', textCol: 'text-cyan-300', barBg: 'bg-cyan-400 shadow-[0_0_10px_#00f0ff]', maxTime: 7000 },
    boost: { label: 'NITRO BOOST GEM', textCol: 'text-amber-300', barBg: 'bg-amber-400 shadow-[0_0_10px_#ffaa00]', maxTime: 4500 },
    weapon: { label: 'BLASTER GEM', textCol: 'text-fuchsia-300', barBg: 'bg-fuchsia-400 shadow-[0_0_10px_#ff00ff]', maxTime: 6000 },
    magnet: { label: 'GRAVITON GEM', textCol: 'text-emerald-300', barBg: 'bg-emerald-400 shadow-[0_0_10px_#00ff88]', maxTime: 6000 },
  };

  const cfg = configs[type] || { label: `${type.toUpperCase()} GEM`, textCol: 'text-cyan-300', barBg: 'bg-cyan-400', maxTime: 5000 };
  const percentage = Math.max(0, Math.min(100, (timeLeft / cfg.maxTime) * 100));

  return (
    <div className="flex flex-col gap-1 w-36 sm:w-48 bg-black/75 backdrop-blur-md p-1.5 sm:p-2 rounded-xl border border-white/20 shadow-[0_0_15px_rgba(0,0,0,0.5)]">
      <div className="flex items-center justify-between">
        <span className={`text-[9px] sm:text-[10px] font-black tracking-wider ${cfg.textCol}`} style={{ fontFamily: 'var(--font-orbitron)' }}>
          💎 {cfg.label}
        </span>
        <span className="text-[9px] font-bold text-gray-300">
          {(timeLeft / 1000).toFixed(1)}s
        </span>
      </div>
      <div className="h-1.5 bg-gray-900 rounded-full overflow-hidden p-0.5 border border-white/10">
        <div
          className={`h-full rounded-full transition-all duration-75 ${cfg.barBg}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

// ============================================================================
// BRAND-NEW APEX PHANTOM INTERCEPTOR (Glitch-Free Aero-X Starfighter)
// Engineered with non-overlapping stealth monocoque fuselage, razor photon rails,
// canted aero-stabilizers, twin heavy ion turbines, and pivot-locked flame plumes
// ============================================================================
function Ship({ keysPressed }: { keysPressed: React.MutableRefObject<{ left: boolean; right: boolean }> }) {
  const ref = useRef<THREE.Group>(null);
  
  // Pivot-anchored engine flame groups (Base locked to nozzle rim; scales outward along Z!)
  const leftFlameRef = useRef<THREE.Group>(null);
  const rightFlameRef = useRef<THREE.Group>(null);
  const centerFlameRef = useRef<THREE.Group>(null);

  // Powerup visual mesh refs
  const shieldMeshRef = useRef<THREE.Mesh>(null);
  const innerShieldRef = useRef<THREE.Mesh>(null);
  const boostContrailLeftRef = useRef<THREE.Mesh>(null);
  const boostContrailRightRef = useRef<THREE.Mesh>(null);
  const weaponGroupRef = useRef<THREE.Group>(null);
  const magnetRingRef = useRef<THREE.Mesh>(null);

  const currentX = useRef(0);
  const currentRoll = useRef(0);
  const currentPitch = useRef(0);

  const { viewport } = useThree();
  const status = useGameStore((s) => s.status);
  const shipColor = useGameStore((s) => s.shipColor);

  useFrame((state, delta) => {
    if (status !== 'playing') return;

    const clampedDelta = Math.min(delta, 0.033);
    const now = Date.now();
    const gameState = useGameStore.getState();
    const isBoostActive = gameState.boostEndTime > now;
    const isShieldActive = gameState.shield || gameState.shieldEndTime > now;
    const isWeaponActive = gameState.weaponEndTime > now;
    const isMagnetActive = gameState.magnetEndTime > now;

    // Toggle powerup visuals imperatively without re-rendering React
    if (shieldMeshRef.current) shieldMeshRef.current.visible = isShieldActive;
    if (innerShieldRef.current) {
      innerShieldRef.current.visible = isShieldActive;
      if (isShieldActive) {
        innerShieldRef.current.rotation.y += clampedDelta * 1.5;
        innerShieldRef.current.rotation.x += clampedDelta * 0.8;
      }
    }
    if (boostContrailLeftRef.current) boostContrailLeftRef.current.visible = isBoostActive;
    if (boostContrailRightRef.current) boostContrailRightRef.current.visible = isBoostActive;
    if (weaponGroupRef.current) weaponGroupRef.current.visible = isWeaponActive;
    if (magnetRingRef.current) {
      magnetRingRef.current.visible = isMagnetActive;
      if (isMagnetActive) {
        magnetRingRef.current.rotation.z += clampedDelta * 3;
        const scale = 1 + Math.sin(state.clock.elapsedTime * 6) * 0.08;
        magnetRingRef.current.scale.set(scale, scale, 1);
      }
    }

    // Steering input calculation: Keyboard or Touch Buttons or Drag or Pointer
    let steerDir = 0;
    if (keysPressed.current.left) steerDir -= 1;
    if (keysPressed.current.right) steerDir += 1;

    let targetX = currentX.current;
    if (steerDir !== 0) {
      targetX += steerDir * clampedDelta * 16.5;
    } else if (gameRefs.touchActive) {
      targetX = gameRefs.touchX;
    } else {
      const pointerX = (state.pointer.x * viewport.width) / 2;
      targetX = pointerX;
    }

    targetX = Math.max(Math.min(targetX, 7.5), -7.5);
    currentX.current = targetX;

    if (ref.current) {
      // Smooth position interpolation
      ref.current.position.x = THREE.MathUtils.lerp(ref.current.position.x, targetX, 0.18);
      
      // Floating anti-gravity hover bobbing (fluid levitation feel)
      const hover = Math.sin(state.clock.elapsedTime * 3.6) * 0.035;
      ref.current.position.y = -1.3 + hover;

      // Dynamic banking tilt into turns
      const rollTarget = (ref.current.position.x - targetX) * -0.28;
      currentRoll.current = THREE.MathUtils.lerp(currentRoll.current, rollTarget, 0.18);
      ref.current.rotation.z = currentRoll.current;
      ref.current.rotation.y = currentRoll.current * 0.42;

      // Subtle aerodynamic pitch
      const targetPitch = isBoostActive ? -0.06 : 0.02;
      currentPitch.current = THREE.MathUtils.lerp(currentPitch.current, targetPitch, 0.1);
      ref.current.rotation.x = currentPitch.current;

      // Update global ref for collision detection
      gameRefs.shipX = ref.current.position.x;
    }

    // High-performance flame flicker & boost scaling
    const t = state.clock.elapsedTime * 40;
    const boostMult = isBoostActive ? 2.2 : 1.0;
    const pulse1 = (1 + Math.sin(t) * 0.18) * boostMult;
    const pulse2 = (1 + Math.sin(t + 1.4) * 0.18) * boostMult;

    // Base stays pinned at nozzle rim; scales backward along Z
    if (leftFlameRef.current) {
      leftFlameRef.current.scale.set(1, 1, pulse1);
    }
    if (rightFlameRef.current) {
      rightFlameRef.current.scale.set(1, 1, pulse2);
    }
    if (centerFlameRef.current) {
      centerFlameRef.current.scale.set(1, 1, isBoostActive ? (1 + Math.sin(t * 1.5) * 0.25) * 2.8 : 0.001);
    }
  });

  return (
    <group ref={ref} position={[0, -1.3, 0]}>
      {/* Dedicated Follow Lights: Keeps the white rocket hull brightly illuminated everywhere */}
      <pointLight position={[0, 2.2, 0.2]} color="#ffffff" intensity={2.8} distance={10} decay={1.2} />
      <pointLight position={[0, -0.4, 0.6]} color={shipColor} intensity={2.2} distance={8} decay={1.5} />

      {/* ==================================================================== */}
      {/* 1. CENTRAL FUSELAGE: Gleaming High-Visibility Pure White Hull        */}
      {/* ==================================================================== */}
      {/* Forward Tapered White Ceramic Chassis */}
      <mesh position={[0, 0, -0.9]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.38, 1.8, 6]} />
        <meshStandardMaterial
          color="#ffffff"
          roughness={0.18}
          metalness={0.15}
          emissive="#ffffff"
          emissiveIntensity={0.22}
        />
      </mesh>

      {/* Mid & Aft White Ceramic Fuselage Hull */}
      <mesh position={[0, 0, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.38, 0.44, 1.2, 6]} />
        <meshStandardMaterial
          color="#ffffff"
          roughness={0.18}
          metalness={0.15}
          emissive="#ffffff"
          emissiveIntensity={0.22}
        />
      </mesh>

      {/* Titanium Alloy Needle Probe at the tip */}
      <mesh position={[0, 0, -1.95]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.015, 0.06, 0.35, 8]} />
        <meshStandardMaterial color="#ffffff" metalness={0.95} roughness={0.1} />
      </mesh>

      {/* Needle Probe Plasma Emitter Glow Dot */}
      <mesh position={[0, 0, -2.12]}>
        <sphereGeometry args={[0.045, 8, 8]} />
        <meshBasicMaterial color={shipColor} />
      </mesh>

      {/* Central High-Contrast Carbon Racing Stripe running along dorsal spine */}
      <mesh position={[0, 0.19, -0.15]}>
        <boxGeometry args={[0.1, 0.04, 2.1]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.6} />
      </mesh>

      {/* Razor-Thin Dorsal Neon Spine Rail running on top of stripe */}
      <mesh position={[0, 0.21, -0.15]}>
        <boxGeometry args={[0.04, 0.04, 2.05]} />
        <meshStandardMaterial color={shipColor} emissive={shipColor} emissiveIntensity={3.5} />
      </mesh>

      {/* ==================================================================== */}
      {/* 2. COCKPIT VISOR: Aerodynamic crystalline canopy with HUD telemetry */}
      {/* ==================================================================== */}
      <mesh position={[0, 0.2, -0.45]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.1, 0.22, 0.8, 8]} />
        <meshStandardMaterial
          color={shipColor}
          emissive={shipColor}
          emissiveIntensity={2.5}
          roughness={0.1}
          metalness={0.8}
        />
      </mesh>

      {/* Inner Holographic HUD Core */}
      <mesh position={[0, 0.21, -0.4]}>
        <boxGeometry args={[0.08, 0.06, 0.4]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>

      {/* ==================================================================== */}
      {/* 3. SWEPT DELTA AERO-WINGS: Crisp Pure White with Glowing Photon Rails */}
      {/* ==================================================================== */}
      {/* Left Main Wing Plate (Pure White) */}
      <mesh position={[-1.0, -0.02, 0.2]} rotation={[0, 0.28, -0.04]}>
        <boxGeometry args={[1.45, 0.04, 1.15]} />
        <meshStandardMaterial
          color="#ffffff"
          roughness={0.2}
          metalness={0.15}
          emissive="#ffffff"
          emissiveIntensity={0.2}
        />
      </mesh>

      {/* Left Wing Upper Carbon Accent Inlay */}
      <mesh position={[-0.95, 0.005, 0.22]} rotation={[0, 0.28, -0.04]}>
        <boxGeometry args={[0.7, 0.02, 0.7]} />
        <meshStandardMaterial color="#1e293b" roughness={0.3} metalness={0.8} />
      </mesh>

      {/* Left Wing Leading-Edge Photon Rail */}
      <mesh position={[-1.0, 0.015, -0.34]} rotation={[0, 0.28, -0.04]}>
        <boxGeometry args={[1.5, 0.025, 0.035]} />
        <meshStandardMaterial color={shipColor} emissive={shipColor} emissiveIntensity={3.8} />
      </mesh>

      {/* Left Canted Vertical Winglet (Pure White Stabilizer) */}
      <group position={[-1.75, 0.18, 0.42]} rotation={[0, 0, -0.32]}>
        <mesh>
          <boxGeometry args={[0.04, 0.45, 0.65]} />
          <meshStandardMaterial
            color="#ffffff"
            roughness={0.2}
            metalness={0.15}
            emissive="#ffffff"
            emissiveIntensity={0.2}
          />
        </mesh>
        {/* Winglet Glowing Trailing Edge */}
        <mesh position={[0, 0, 0.33]}>
          <boxGeometry args={[0.05, 0.44, 0.04]} />
          <meshStandardMaterial color="#ff007f" emissive="#ff007f" emissiveIntensity={4} />
        </mesh>
      </group>

      {/* Right Main Wing Plate (Pure White) */}
      <mesh position={[1.0, -0.02, 0.2]} rotation={[0, -0.28, 0.04]}>
        <boxGeometry args={[1.45, 0.04, 1.15]} />
        <meshStandardMaterial
          color="#ffffff"
          roughness={0.2}
          metalness={0.15}
          emissive="#ffffff"
          emissiveIntensity={0.2}
        />
      </mesh>

      {/* Right Wing Upper Carbon Accent Inlay */}
      <mesh position={[0.95, 0.005, 0.22]} rotation={[0, -0.28, 0.04]}>
        <boxGeometry args={[0.7, 0.02, 0.7]} />
        <meshStandardMaterial color="#1e293b" roughness={0.3} metalness={0.8} />
      </mesh>

      {/* Right Wing Leading-Edge Photon Rail */}
      <mesh position={[1.0, 0.015, -0.34]} rotation={[0, -0.28, 0.04]}>
        <boxGeometry args={[1.5, 0.025, 0.035]} />
        <meshStandardMaterial color={shipColor} emissive={shipColor} emissiveIntensity={3.8} />
      </mesh>

      {/* Right Canted Vertical Winglet (Pure White Stabilizer) */}
      <group position={[1.75, 0.18, 0.42]} rotation={[0, 0, 0.32]}>
        <mesh>
          <boxGeometry args={[0.04, 0.45, 0.65]} />
          <meshStandardMaterial
            color="#ffffff"
            roughness={0.2}
            metalness={0.15}
            emissive="#ffffff"
            emissiveIntensity={0.2}
          />
        </mesh>
        {/* Winglet Glowing Trailing Edge */}
        <mesh position={[0, 0, 0.33]}>
          <boxGeometry args={[0.05, 0.44, 0.04]} />
          <meshStandardMaterial color="#ff007f" emissive="#ff007f" emissiveIntensity={4} />
        </mesh>
      </group>

      {/* ==================================================================== */}
      {/* 4. DUAL HEAVY ION ENGINES: White Nacelles with Polished Chrome Rings  */}
      {/* ==================================================================== */}
      {/* Left Engine Pod */}
      <group position={[-0.62, 0.03, 0.35]}>
        {/* Aerodynamic Forward Intake Cowl (Platinum Chrome) */}
        <mesh position={[0, 0, -0.5]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.16, 0.18, 0.25, 10]} />
          <meshStandardMaterial
            color="#e2e8f0"
            roughness={0.2}
            metalness={0.7}
            emissive="#cbd5e1"
            emissiveIntensity={0.15}
          />
        </mesh>
        {/* Main Turbine Barrel (Pure White Armor) */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.18, 0.2, 0.75, 10]} />
          <meshStandardMaterial
            color="#ffffff"
            roughness={0.2}
            metalness={0.15}
            emissive="#ffffff"
            emissiveIntensity={0.2}
          />
        </mesh>
        {/* Titanium Exhaust Nozzle (Polished Silver) */}
        <mesh position={[0, 0, 0.45]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.2, 0.16, 0.22, 10]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.15} metalness={0.92} />
        </mesh>
        {/* Internal Glowing Core Ring */}
        <mesh position={[0, 0, 0.54]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.06, 0.15, 12]} />
          <meshBasicMaterial color={shipColor} />
        </mesh>
      </group>

      {/* Right Engine Pod */}
      <group position={[0.62, 0.03, 0.35]}>
        {/* Aerodynamic Forward Intake Cowl (Platinum Chrome) */}
        <mesh position={[0, 0, -0.5]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.16, 0.18, 0.25, 10]} />
          <meshStandardMaterial
            color="#e2e8f0"
            roughness={0.2}
            metalness={0.7}
            emissive="#cbd5e1"
            emissiveIntensity={0.15}
          />
        </mesh>
        {/* Main Turbine Barrel (Pure White Armor) */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.18, 0.2, 0.75, 10]} />
          <meshStandardMaterial
            color="#ffffff"
            roughness={0.2}
            metalness={0.15}
            emissive="#ffffff"
            emissiveIntensity={0.2}
          />
        </mesh>
        {/* Titanium Exhaust Nozzle (Polished Silver) */}
        <mesh position={[0, 0, 0.45]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.2, 0.16, 0.22, 10]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.15} metalness={0.92} />
        </mesh>
        {/* Internal Glowing Core Ring */}
        <mesh position={[0, 0, 0.54]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.06, 0.15, 12]} />
          <meshBasicMaterial color={shipColor} />
        </mesh>
      </group>

      {/* Center Auxiliary Warp Afterburner Nozzle (Polished Silver) */}
      <mesh position={[0, 0.02, 0.98]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.14, 0.11, 0.18, 8]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* ==================================================================== */}
      {/* 5. PIVOT-ANCHORED GLITCH-FREE PLUMES: ZERO PENETRATION, ZERO GAPS   */}
      {/* ==================================================================== */}
      {/* Left Engine Plasma Plume (Base anchored at [0, 0, 0.95]) */}
      <group ref={leftFlameRef} position={[-0.62, 0.03, 0.95]}>
        <group position={[0, 0, 0.65]} rotation={[-Math.PI / 2, 0, 0]}>
          {/* Outer high-energy plasma envelope */}
          <mesh>
            <coneGeometry args={[0.15, 1.3, 10]} />
            <meshStandardMaterial
              color={shipColor}
              emissive={shipColor}
              emissiveIntensity={3.8}
              transparent
              opacity={0.82}
            />
          </mesh>
          {/* Inner white-hot needle core */}
          <mesh position={[0, -0.22, 0]}>
            <coneGeometry args={[0.06, 0.8, 8]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      </group>

      {/* Right Engine Plasma Plume (Base anchored at [0, 0, 0.95]) */}
      <group ref={rightFlameRef} position={[0.62, 0.03, 0.95]}>
        <group position={[0, 0, 0.65]} rotation={[-Math.PI / 2, 0, 0]}>
          {/* Outer high-energy plasma envelope */}
          <mesh>
            <coneGeometry args={[0.15, 1.3, 10]} />
            <meshStandardMaterial
              color={shipColor}
              emissive={shipColor}
              emissiveIntensity={3.8}
              transparent
              opacity={0.82}
            />
          </mesh>
          {/* Inner white-hot needle core */}
          <mesh position={[0, -0.22, 0]}>
            <coneGeometry args={[0.06, 0.8, 8]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      </group>

      {/* Center Hyperdrive Warp Flame (Fires up when Boost is active) */}
      <group ref={centerFlameRef} position={[0, 0.02, 1.05]}>
        <group position={[0, 0, 0.9]} rotation={[-Math.PI / 2, 0, 0]}>
          <mesh>
            <coneGeometry args={[0.22, 1.8, 10]} />
            <meshStandardMaterial
              color="#ffaa00"
              emissive="#ffaa00"
              emissiveIntensity={5}
              transparent
              opacity={0.9}
            />
          </mesh>
          <mesh position={[0, -0.3, 0]}>
            <coneGeometry args={[0.1, 1.1, 8]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      </group>

      {/* ==================================================================== */}
      {/* 6. ADVANCED POWERUP VISUALIZERS: Geodesic forcefield & supersonic contrails */}
      {/* ==================================================================== */}
      {/* Shield: Non-clipping geodesic forcefield sphere */}
      <mesh ref={shieldMeshRef} visible={false}>
        <icosahedronGeometry args={[2.1, 2]} />
        <meshStandardMaterial
          color="#00f0ff"
          emissive="#00f0ff"
          emissiveIntensity={2.5}
          transparent
          opacity={0.28}
          wireframe
        />
      </mesh>
      {/* Shield: Soft refractive inner energy bubble */}
      <mesh ref={innerShieldRef} visible={false}>
        <sphereGeometry args={[2.0, 16, 16]} />
        <meshStandardMaterial
          color="#0066ff"
          emissive="#0066ff"
          emissiveIntensity={1.2}
          transparent
          opacity={0.12}
        />
      </mesh>

      {/* Boost Supersonic Contrail Ribbons streaming from wingtips */}
      <mesh ref={boostContrailLeftRef} visible={false} position={[-1.75, 0.18, 1.2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.02, 0.08, 1.6, 6]} />
        <meshStandardMaterial color="#ffaa00" emissive="#ffaa00" emissiveIntensity={4} transparent opacity={0.65} />
      </mesh>
      <mesh ref={boostContrailRightRef} visible={false} position={[1.75, 0.18, 1.2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.02, 0.08, 1.6, 6]} />
        <meshStandardMaterial color="#ffaa00" emissive="#ffaa00" emissiveIntensity={4} transparent opacity={0.65} />
      </mesh>

      {/* Weapon Powerup: Dual Heavy Wing-Root Plasma Blasters */}
      <group ref={weaponGroupRef} visible={false}>
        <mesh position={[-0.85, -0.06, -0.6]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.07, 1.4, 8]} />
          <meshStandardMaterial color="#ff00ff" emissive="#ff00ff" emissiveIntensity={4} />
        </mesh>
        <mesh position={[0.85, -0.06, -0.6]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.07, 1.4, 8]} />
          <meshStandardMaterial color="#ff00ff" emissive="#ff00ff" emissiveIntensity={4} />
        </mesh>
      </group>

      {/* Magnet Gem Powerup: Graviton Attractor Field Ring */}
      <mesh ref={magnetRingRef} visible={false} position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.2, 0.035, 12, 32]} />
        <meshStandardMaterial color="#00ff88" emissive="#00ff88" emissiveIntensity={4} />
      </mesh>
    </group>
  );
}

// World component with Glowing Checkpoint Rings, Speed Boost Pads, Obstacles & Powerups
function World() {
  const status = useGameStore((s) => s.status);
  const difficulty = useGameStore((s) => s.difficulty);
  const currentLevel = useGameStore((s) => s.currentLevel);
  const incScore = useGameStore((s) => s.incScore);
  const collectRing = useGameStore((s) => s.collectRing);
  const takeDamage = useGameStore((s) => s.takeDamage);
  const increaseSpeed = useGameStore((s) => s.increaseSpeed);
  const updateDistance = useGameStore((s) => s.updateDistance);
  const activatePowerup = useGameStore((s) => s.activatePowerup);
  const isMuted = useGameStore((s) => s.isMuted);

  const obstacleCount = getObstacleCount(difficulty, currentLevel);
  const powerupCount = getPowerupCount(difficulty, currentLevel);

  // Shared geometries and materials to avoid duplicate GPU allocations
  const obstacleGeom = useMemo(() => new THREE.OctahedronGeometry(0.85), []);
  const obstacleMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#ff0055',
    emissive: '#ff0055',
    emissiveIntensity: 3.5,
    roughness: 0.1,
  }), []);

  const ringGeom = useMemo(() => new THREE.TorusGeometry(1.25, 0.12, 10, 24), []);
  const ringMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#00f0ff',
    emissive: '#00f0ff',
    emissiveIntensity: 3,
  }), []);

  const boostPadGeom = useMemo(() => new THREE.PlaneGeometry(2.2, 3.5), []);
  const boostPadMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#ffaa00',
    emissive: '#ffaa00',
    emissiveIntensity: 3,
  }), []);

  const laserGeom = useMemo(() => new THREE.CylinderGeometry(0.08, 0.08, 2.2, 6), []);
  const laserMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ff00ff' }), []);

  // Pre-generate obstacle hazards evenly spaced with dynamic lane distribution and dynamic level movement
  const obstacles = useMemo(() => Array.from({ length: obstacleCount }, (_, i) => {
    // In Level 1: 0 moving obstacles (pure static lane weaving for smooth learning)
    // In Level 2+: 30%+ of obstacles dynamically sway side-to-side across lanes, making higher levels noticeably more challenging!
    const movingChance = currentLevel === 1 ? 0 : Math.min(0.75, 0.15 + currentLevel * 0.12);
    const isMoving = Math.random() < movingChance;
    const baseLane = ((i % 5) - 2) * 2.8;
    const startX = baseLane + (Math.random() - 0.5) * 1.0;
    return {
      x: startX,
      baseX: baseLane,
      y: -0.9,
      z: -30 - i * (130 / obstacleCount) - Math.random() * 12,
      isMoving,
      swaySpeed: 1.2 + Math.random() * (0.8 + currentLevel * 0.15),
      swayAmp: 1.2 + Math.random() * 1.2,
      phase: Math.random() * Math.PI * 2,
    };
  }), [obstacleCount, currentLevel]);

  // Collectible Neon Speed Rings
  const rings = useMemo(() => Array.from({ length: 8 }, (_, i) => ({
    x: ((i % 4) - 1.5) * 3.2 + (Math.random() - 0.5) * 1.0,
    y: -0.6,
    z: -20 - i * 16 - Math.random() * 10,
  })), []);

  // Speed Boost Chevrons on track surface
  const boostPads = useMemo(() => Array.from({ length: 5 }, (_, i) => ({
    x: ((i % 3) - 1) * 4.2 + (Math.random() - 0.5) * 1.0,
    y: -1.88,
    z: -35 - i * 28 - Math.random() * 15,
  })), []);

  // Power gems dynamically scaled per difficulty (all 4 distinct power gem types)
  const powerupTypes: PowerupType[] = useMemo(() => ['shield', 'boost', 'weapon', 'magnet'], []);
  const powerups = useMemo(() => Array.from({ length: powerupCount }, (_, i) => ({
    x: ((i % 4) - 1.5) * 3.0,
    y: -0.9,
    z: -80 - i * 65 - Math.random() * 30,
    type: powerupTypes[i % powerupTypes.length],
  })), [powerupCount, powerupTypes]);

  const obstacleGroup = useRef<THREE.Group>(null);
  const ringGroup = useRef<THREE.Group>(null);
  const boostPadGroup = useRef<THREE.Group>(null);
  const powerupGroup = useRef<THREE.Group>(null);
  const lasersGroup = useRef<THREE.Group>(null);
  const lastShotTime = useRef(0);

  useFrame((state, delta) => {
    if (status !== 'playing') return;

    // Clamp delta to prevent collision tunneling or physics jumps on frame drop
    const clampedDelta = Math.min(delta, 0.033);
    const now = Date.now();
    const gameState = useGameStore.getState();
    const isWeaponActive = gameState.weaponEndTime > now;
    const isBoostActive = gameState.boostEndTime > now;
    const isMagnetActive = gameState.magnetEndTime > now;

    // Update flight distance & continuous score
    updateDistance(clampedDelta);

    // Increase speed gradually by 0.05 per second
    increaseSpeed(clampedDelta);

    // Current speed multiplier
    let currentSpeed = useGameStore.getState().speed;
    if (isBoostActive) currentSpeed *= 1.8;
    const moveZ = currentSpeed * clampedDelta * 60;

    // Obstacle movement & continuous swept collision detection
    if (obstacleGroup.current) {
      obstacleGroup.current.children.forEach((mesh) => {
        const prevZ = mesh.position.z;
        mesh.position.z += moveZ;
        mesh.rotation.x += clampedDelta * 1.8;
        mesh.rotation.y += clampedDelta * 2.2;

        // Dynamic horizontal oscillation for moving hazards in Level 2 and above
        if (mesh.userData.isMoving) {
          mesh.userData.swayTime = (mesh.userData.swayTime || 0) + clampedDelta * (mesh.userData.swaySpeed || 1.4);
          const swayOffset = Math.sin(mesh.userData.swayTime + (mesh.userData.phase || 0)) * (mesh.userData.swayAmp || 1.2);
          mesh.position.x = Math.max(-6.5, Math.min(6.5, (mesh.userData.baseX || 0) + swayOffset));
        }

        // Continuous swept collision check with ship
        // Ship spans -2.2 to +1.2 along Z; obstacle radius is 0.85 -> active collision zone is [-2.8, 1.8]
        const inZZone =
          (mesh.position.z >= -2.8 && mesh.position.z <= 1.8) ||
          (prevZ <= 1.2 && mesh.position.z >= -2.2);

        if (inZZone) {
          const distX = Math.abs(mesh.position.x - gameRefs.shipX);
          // Ship wings extend to +-1.75; obstacle radius is 0.85. Threshold 1.85 guarantees every physical touch registers!
          if (distX < 1.85) {
            const now = Date.now();
            if (now - gameRefs.lastDamageTime > 350) {
              gameRefs.lastDamageTime = now;
              gameRefs.damageFlash = now + 350;
              takeDamage();
              soundFX.playCrash(isMuted);
            }
            // Immediately recycle the collided obstacle far ahead
            mesh.position.z = -140 - Math.random() * 50;
            const newBaseX = ((Math.floor(Math.random() * 5) - 2) * 2.8);
            mesh.userData.baseX = newBaseX;
            mesh.position.x = newBaseX;
          }
        }

        // Recycle if missed past player
        if (mesh.position.z > 8) {
          mesh.position.z = -140 - Math.random() * 50;
          const newBaseX = ((Math.floor(Math.random() * 5) - 2) * 2.8);
          mesh.userData.baseX = newBaseX;
          mesh.position.x = newBaseX;
        }
      });
    }

    // Glowing Speed Rings movement & collection
    if (ringGroup.current) {
      ringGroup.current.children.forEach((mesh) => {
        const prevZ = mesh.position.z;
        mesh.position.z += moveZ;
        mesh.rotation.z += clampedDelta * 2.5;

        // Magnet Gem Graviton Field: Pull rings smoothly toward aircraft
        if (isMagnetActive && mesh.position.z > -45 && mesh.position.z < 6) {
          mesh.position.x = THREE.MathUtils.lerp(mesh.position.x, gameRefs.shipX, clampedDelta * 6.5);
        }

        // Continuous collision check
        if ((mesh.position.z >= -1.5 && mesh.position.z <= 1.5) || (prevZ < 0 && mesh.position.z >= 0)) {
          if (Math.abs(mesh.position.x - gameRefs.shipX) < 1.6) {
            collectRing();
            soundFX.playCollect(isMuted);
            // Recycle ring
            mesh.position.z = -130 - Math.random() * 50;
            mesh.position.x = (Math.random() - 0.5) * 14;
          }
        }

        if (mesh.position.z > 8) {
          mesh.position.z = -130 - Math.random() * 50;
          mesh.position.x = (Math.random() - 0.5) * 14;
        }
      });
    }

    // Speed Boost Chevrons
    if (boostPadGroup.current) {
      boostPadGroup.current.children.forEach((mesh) => {
        const prevZ = mesh.position.z;
        mesh.position.z += moveZ;

        if ((mesh.position.z >= -1.5 && mesh.position.z <= 1.5) || (prevZ < 0 && mesh.position.z >= 0)) {
          if (Math.abs(mesh.position.x - gameRefs.shipX) < 1.5) {
            activatePowerup('boost');
            incScore(50);
            soundFX.playBoost(isMuted);
            mesh.position.z = -150 - Math.random() * 60;
            mesh.position.x = (Math.random() - 0.5) * 12;
          }
        }

        if (mesh.position.z > 8) {
          mesh.position.z = -150 - Math.random() * 60;
          mesh.position.x = (Math.random() - 0.5) * 12;
        }
      });
    }

    // Power Gems movement & collection
    if (powerupGroup.current) {
      powerupGroup.current.children.forEach((mesh) => {
        const prevZ = mesh.position.z;
        mesh.position.z += moveZ;
        mesh.rotation.x += clampedDelta * 2.0;
        mesh.rotation.y += clampedDelta * 2.2;

        // Magnet Gem Graviton Field: Pull gems toward aircraft
        if (isMagnetActive && mesh.position.z > -45 && mesh.position.z < 6) {
          mesh.position.x = THREE.MathUtils.lerp(mesh.position.x, gameRefs.shipX, clampedDelta * 5.0);
        }

        if ((mesh.position.z >= -1.5 && mesh.position.z <= 1.5) || (prevZ < 0 && mesh.position.z >= 0)) {
          if (Math.abs(mesh.position.x - gameRefs.shipX) < 1.6) {
            const pType = (mesh.userData.type || 'shield') as PowerupType;
            activatePowerup(pType);
            if (pType === 'shield') soundFX.playShield(isMuted);
            else if (pType === 'boost') soundFX.playBoost(isMuted);
            else soundFX.playCollect(isMuted);

            mesh.position.z = -200 - Math.random() * 250;
            mesh.position.x = (Math.random() - 0.5) * 14;
            const nextType = powerupTypes[Math.floor(Math.random() * powerupTypes.length)];
            mesh.userData.type = nextType;
            const mat = (mesh as THREE.Mesh).material as THREE.MeshStandardMaterial;
            const colMap: Record<PowerupType, string> = {
              shield: '#00f0ff',
              boost: '#ffaa00',
              weapon: '#ff00ff',
              magnet: '#00ff88',
            };
            const col = colMap[nextType];
            mat.color.set(col);
            mat.emissive.set(col);
          }
        }
        if (mesh.position.z > 8) {
          mesh.position.z = -200 - Math.random() * 250;
          mesh.position.x = (Math.random() - 0.5) * 14;
        }
      });
    }

    // Dual Plasma Blaster shooting
    if (isWeaponActive && now - lastShotTime.current > 140) {
      lastShotTime.current = now;
      soundFX.playLaser(isMuted);
      if (lasersGroup.current) {
        const laser1 = lasersGroup.current.children.find((l) => !l.userData.active);
        if (laser1) {
          laser1.userData.active = true;
          laser1.position.set(gameRefs.shipX - 0.75, -1.0, -1);
          laser1.visible = true;
        }
        const laser2 = lasersGroup.current.children.find((l) => !l.userData.active && l !== laser1);
        if (laser2) {
          laser2.userData.active = true;
          laser2.position.set(gameRefs.shipX + 0.75, -1.0, -1);
          laser2.visible = true;
        }
      }
    }

    // Update laser beams with swept hit check
    if (lasersGroup.current) {
      lasersGroup.current.children.forEach((laser) => {
        if (laser.userData.active) {
          laser.position.z -= clampedDelta * 160;

          // Check hit against obstacles
          if (obstacleGroup.current) {
            obstacleGroup.current.children.forEach((obs) => {
              if (obs.position.z < 10 && Math.abs(obs.position.z - laser.position.z) < 4.0) {
                if (Math.abs(obs.position.x - laser.position.x) < 1.6) {
                  obs.position.z = -130 - Math.random() * 50;
                  const newBaseLane = ((Math.floor(Math.random() * 5) - 2) * 2.8);
                  obs.userData.baseX = newBaseLane;
                  obs.position.x = newBaseLane;
                  laser.userData.active = false;
                  laser.visible = false;
                  incScore(50);
                }
              }
            });
          }

          if (laser.position.z < -120) {
            laser.userData.active = false;
            laser.visible = false;
          }
        }
      });
    }
  });

  // Reset positions on restart
  useEffect(() => {
    if (status === 'playing') {
      if (obstacleGroup.current) {
        obstacleGroup.current.children.forEach((mesh, i) => {
          mesh.position.z = -30 - i * (130 / obstacleCount) - Math.random() * 12;
          const baseLane = ((i % 5) - 2) * 2.8;
          mesh.userData.baseX = baseLane;
          mesh.userData.swayTime = 0;
          mesh.position.x = baseLane + (Math.random() - 0.5) * 1.0;
        });
      }
      if (ringGroup.current) {
        ringGroup.current.children.forEach((mesh, i) => {
          mesh.position.z = -20 - i * 16 - Math.random() * 10;
          mesh.position.x = ((i % 4) - 1.5) * 3.2 + (Math.random() - 0.5) * 1.0;
        });
      }
      if (boostPadGroup.current) {
        boostPadGroup.current.children.forEach((mesh, i) => {
          mesh.position.z = -35 - i * 28 - Math.random() * 15;
          mesh.position.x = ((i % 3) - 1) * 4.2 + (Math.random() - 0.5) * 1.0;
        });
      }
    }
  }, [status, obstacleCount, currentLevel]);

  return (
    <>
      {/* Obstacles: Glowing Cyber Hazard Crystals with dynamic level movement */}
      <group ref={obstacleGroup}>
        {obstacles.map((pos, i) => (
          <mesh
            key={`obs-${i}`}
            geometry={obstacleGeom}
            material={obstacleMat}
            position={[pos.x, pos.y, pos.z]}
            userData={{
              isMoving: pos.isMoving,
              baseX: pos.baseX,
              swaySpeed: pos.swaySpeed,
              swayAmp: pos.swayAmp,
              phase: pos.phase,
              swayTime: 0,
            }}
          />
        ))}
      </group>

      {/* Glowing Checkpoint / Speed Rings with shared geometry & material */}
      <group ref={ringGroup}>
        {rings.map((pos, i) => (
          <mesh key={`ring-${i}`} geometry={ringGeom} material={ringMat} position={[pos.x, pos.y, pos.z]} />
        ))}
      </group>

      {/* Speed Boost Chevrons on track with shared geometry & material */}
      <group ref={boostPadGroup}>
        {boostPads.map((pos, i) => (
          <mesh key={`pad-${i}`} geometry={boostPadGeom} material={boostPadMat} position={[pos.x, pos.y, pos.z]} rotation={[-Math.PI / 2, 0, 0]} />
        ))}
      </group>

      {/* Glowing Power Gems (Faceted Octahedral Crystal Gemstones) */}
      <group ref={powerupGroup}>
        {powerups.map((p, i) => {
          const col =
            p.type === 'shield'
              ? '#00f0ff'
              : p.type === 'weapon'
              ? '#ff00ff'
              : p.type === 'magnet'
              ? '#00ff88'
              : '#ffaa00';
          return (
            <mesh key={`pow-${i}`} position={[p.x, p.y, p.z]} userData={{ type: p.type }}>
              <octahedronGeometry args={[0.72, 0]} />
              <meshStandardMaterial
                color={col}
                emissive={col}
                emissiveIntensity={3.6}
                roughness={0.15}
                metalness={0.25}
              />
            </mesh>
          );
        })}
      </group>

      {/* Laser projectiles with shared geometry & material */}
      <group ref={lasersGroup}>
        {Array.from({ length: 20 }).map((_, i) => (
          <mesh
            key={`las-${i}`}
            geometry={laserGeom}
            material={laserMat}
            visible={false}
            userData={{ active: false }}
            rotation={[Math.PI / 2, 0, 0]}
          />
        ))}
      </group>
    </>
  );
}

// Glowing Cosmic Neon Speedway Highway with side rails
function NeonTrack() {
  const status = useGameStore((s) => s.status);
  const stripesGroupRef = useRef<THREE.Group>(null);
  const beaconsGroupRef = useRef<THREE.Group>(null);

  // Pre-calculated stripe positions spaced every 7m
  const stripeZPositions = useMemo(() => {
    const arr: number[] = [];
    for (let z = 15; z > -180; z -= 7) {
      arr.push(z);
    }
    return arr;
  }, []);

  // Pre-calculated side light beacons spaced every 20m
  const beaconZPositions = useMemo(() => {
    const arr: number[] = [];
    for (let z = 15; z > -180; z -= 20) {
      arr.push(z);
    }
    return arr;
  }, []);

  useFrame((state, delta) => {
    if (status !== 'playing') return;
    const clampedDelta = Math.min(delta, 0.033);
    const currentSpeed = useGameStore.getState().speed;
    const moveZ = currentSpeed * clampedDelta * 60;

    // Smoothly scroll center lane stripes forward and wrap seamlessly
    if (stripesGroupRef.current) {
      stripesGroupRef.current.children.forEach((mesh) => {
        mesh.position.z += moveZ;
        if (mesh.position.z > 15) {
          mesh.position.z -= 195;
        }
      });
    }

    // Smoothly scroll side light beacons forward and wrap seamlessly
    if (beaconsGroupRef.current) {
      beaconsGroupRef.current.children.forEach((mesh) => {
        mesh.position.z += moveZ;
        if (mesh.position.z > 15) {
          mesh.position.z -= 195;
        }
      });
    }
  });

  return (
    <group>
      {/* STATIC HIGHWAY ROADWAY - Never jumps or pops! */}
      {/* Dark reflective speedway tarmac surface extending comfortably beyond horizon */}
      <mesh position={[0, -1.95, -75]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[17.2, 230]} />
        <meshStandardMaterial color="#050816" roughness={0.4} metalness={0.8} />
      </mesh>

      {/* Static Left Glowing Cyan Guardrail */}
      <mesh position={[-8.6, -1.8, -75]}>
        <boxGeometry args={[0.35, 0.35, 230]} />
        <meshStandardMaterial color="#00f0ff" emissive="#00f0ff" emissiveIntensity={3} />
      </mesh>

      {/* Static Right Glowing Cyan Guardrail */}
      <mesh position={[8.6, -1.8, -75]}>
        <boxGeometry args={[0.35, 0.35, 230]} />
        <meshStandardMaterial color="#00f0ff" emissive="#00f0ff" emissiveIntensity={3} />
      </mesh>

      {/* Inner Track Guideline Rails (Magenta) */}
      <mesh position={[-4.5, -1.9, -75]}>
        <boxGeometry args={[0.08, 0.04, 230]} />
        <meshStandardMaterial color="#ff00aa" emissive="#ff00aa" emissiveIntensity={1.5} />
      </mesh>
      <mesh position={[4.5, -1.9, -75]}>
        <boxGeometry args={[0.08, 0.04, 230]} />
        <meshStandardMaterial color="#ff00aa" emissive="#ff00aa" emissiveIntensity={1.5} />
      </mesh>

      {/* SCROLLING CENTER LANE DASHES - Smooth Hypersonic Motion */}
      <group ref={stripesGroupRef}>
        {stripeZPositions.map((z, idx) => (
          <group key={`stripe-${idx}`} position={[0, -1.89, z]}>
            {/* Center Dashed White/Cyan Line */}
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.3, 3.2]} />
              <meshStandardMaterial color="#ffffff" emissive="#00f0ff" emissiveIntensity={2.5} />
            </mesh>
            {/* Left Lane Accent Dot */}
            <mesh position={[-4.5, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.15, 1.2]} />
              <meshStandardMaterial color="#ff00aa" emissive="#ff00aa" emissiveIntensity={2} />
            </mesh>
            {/* Right Lane Accent Dot */}
            <mesh position={[4.5, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.15, 1.2]} />
              <meshStandardMaterial color="#ff00aa" emissive="#ff00aa" emissiveIntensity={2} />
            </mesh>
          </group>
        ))}
      </group>

      {/* SCROLLING NEON PYLON BEACONS ALONG SIDES */}
      <group ref={beaconsGroupRef}>
        {beaconZPositions.map((z, idx) => (
          <group key={`beacon-${idx}`}>
            {/* Left Pylon Marker */}
            <mesh position={[-8.8, -1.4, z]}>
              <boxGeometry args={[0.2, 0.7, 0.2]} />
              <meshStandardMaterial color="#ffaa00" emissive="#ffaa00" emissiveIntensity={3} />
            </mesh>
            {/* Right Pylon Marker */}
            <mesh position={[8.8, -1.4, z]}>
              <boxGeometry args={[0.2, 0.7, 0.2]} />
              <meshStandardMaterial color="#ffaa00" emissive="#ffaa00" emissiveIntensity={3} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

// Celestial Backdrop with Majestic Purple Planet & Distant Space Elements
function SpaceScenery() {
  return (
    <group>
      {/* Giant Ringed Purple Planet (from screenshot) on the right */}
      <group position={[35, 18, -110]}>
        <mesh>
          <sphereGeometry args={[16, 32, 32]} />
          <meshStandardMaterial color="#4a0e78" emissive="#2d0850" emissiveIntensity={0.8} roughness={0.5} />
        </mesh>
        {/* Planetary Rings */}
        <mesh rotation={[1.1, 0.4, 0]}>
          <ringGeometry args={[20, 29, 48]} />
          <meshStandardMaterial color="#9d4edd" emissive="#7b2cbf" emissiveIntensity={0.9} side={THREE.DoubleSide} transparent opacity={0.7} />
        </mesh>
      </group>

      {/* Distant Futuristic Spires on the left */}
      <group position={[-38, 12, -120]}>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[1.5, 4, 25, 8]} />
          <meshStandardMaterial color="#00f0ff" emissive="#00f0ff" emissiveIntensity={1.2} wireframe />
        </mesh>
        <mesh position={[8, -4, 5]}>
          <cylinderGeometry args={[1, 3, 18, 8]} />
          <meshStandardMaterial color="#ffaa00" emissive="#ffaa00" emissiveIntensity={1.2} wireframe />
        </mesh>
        <mesh position={[-6, -6, 8]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[8, 0.4, 8, 32]} />
          <meshStandardMaterial color="#ff00aa" emissive="#ff00aa" emissiveIntensity={1.5} />
        </mesh>
      </group>
    </group>
  );
}

// Glowing 3D Finish Line Arch and Checkered Laser Gate
function FinishLine3D() {
  const targetDistance = useGameStore((s) => s.targetDistance);
  const status = useGameStore((s) => s.status);
  const isCrossingFinish = useGameStore((s) => s.isCrossingFinish);
  const isMuted = useGameStore((s) => s.isMuted);

  const groupRef = useRef<THREE.Group>(null);
  const alertPlayedRef = useRef(false);
  const crossPlayedRef = useRef(false);

  // Reset alert sound triggers when starting a new level or restart
  useEffect(() => {
    alertPlayedRef.current = false;
    crossPlayedRef.current = false;
  }, [status]);

  useFrame(() => {
    if (status !== 'playing' || !groupRef.current) return;

    // Remaining distance to finish line in meters using zero-latency gameRefs
    const remaining = targetDistance - gameRefs.distance;

    // Trigger audio beep alert when finish line enters view
    if (remaining <= 75 && remaining > 0 && !alertPlayedRef.current) {
      alertPlayedRef.current = true;
      soundFX.playFinishAlert(isMuted);
    }

    // Trigger crossing fanfare when passing
    if ((remaining <= 0 || isCrossingFinish) && !crossPlayedRef.current) {
      crossPlayedRef.current = true;
      soundFX.playFinishCross(isMuted);
    }

    // Position the finish line arch along track
    // Ship is at z = 0. When remaining = 0, arch is at z = 0!
    // As remaining decreases, arch moves closer to the ship/camera
    const targetZ = -remaining * 1.5;
    groupRef.current.position.z = targetZ;

    // Visible when within 220m and before going too far past behind camera
    groupRef.current.visible = remaining <= 200 && targetZ < 40;
  });

  return (
    <group ref={groupRef} position={[0, 0, -500]} visible={false}>
      {/* Left Glowing Pylon */}
      <mesh position={[-9, 2.5, 0]}>
        <boxGeometry args={[1.2, 9, 1.2]} />
        <meshStandardMaterial color="#00f0ff" emissive="#00f0ff" emissiveIntensity={3.5} roughness={0.1} />
      </mesh>
      {/* Left Beacon Halo */}
      <mesh position={[-9, 6.8, 0]}>
        <torusGeometry args={[1.1, 0.15, 12, 24]} />
        <meshStandardMaterial color="#ff00aa" emissive="#ff00aa" emissiveIntensity={4} />
      </mesh>

      {/* Right Glowing Pylon */}
      <mesh position={[9, 2.5, 0]}>
        <boxGeometry args={[1.2, 9, 1.2]} />
        <meshStandardMaterial color="#00f0ff" emissive="#00f0ff" emissiveIntensity={3.5} roughness={0.1} />
      </mesh>
      {/* Right Beacon Halo */}
      <mesh position={[9, 6.8, 0]}>
        <torusGeometry args={[1.1, 0.15, 12, 24]} />
        <meshStandardMaterial color="#ff00aa" emissive="#ff00aa" emissiveIntensity={4} />
      </mesh>

      {/* Overhead Truss Arch Beam */}
      <mesh position={[0, 7, 0]}>
        <boxGeometry args={[19.2, 1.0, 1.2]} />
        <meshStandardMaterial color="#00f0ff" emissive="#00f0ff" emissiveIntensity={3.5} roughness={0.1} />
      </mesh>

      {/* FINISH Signboard Halo Bar */}
      <mesh position={[0, 7.8, 0]}>
        <boxGeometry args={[8.5, 0.8, 0.3]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={4} />
      </mesh>

      {/* Checkered Neon Ribbons */}
      <group position={[0, 7, 0.7]}>
        {[-7, -5, -3, -1, 1, 3, 5, 7].map((xPos, idx) => (
          <mesh key={`ribbon-${idx}`} position={[xPos, 0, 0]}>
            <boxGeometry args={[1.6, 0.65, 0.1]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? '#00f0ff' : '#fbbf24'}
              emissive={idx % 2 === 0 ? '#00f0ff' : '#fbbf24'}
              emissiveIntensity={4}
            />
          </mesh>
        ))}
      </group>

      {/* Radiant Laser Finish Line across the track ground */}
      <mesh position={[0, -1.82, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[17.5, 3]} />
        <meshStandardMaterial
          color="#34d399"
          emissive="#34d399"
          emissiveIntensity={4}
          roughness={0.1}
        />
      </mesh>

      {/* Checkered Finish Tarmac Pattern */}
      <group position={[0, -1.8, 0]}>
        {[-7, -5, -3, -1, 1, 3, 5, 7].map((xPos, idx) => (
          <mesh key={`ground-chk-${idx}`} position={[xPos, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.8, 1.4]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? '#ffffff' : '#050510'}
              emissive={idx % 2 === 0 ? '#ffffff' : '#000000'}
              emissiveIntensity={idx % 2 === 0 ? 3.5 : 0}
            />
          </mesh>
        ))}
      </group>

      {/* Translucent Energy Gateway Curtain */}
      <mesh position={[0, 2.6, 0]}>
        <planeGeometry args={[17, 8.5]} />
        <meshBasicMaterial
          color="#00f0ff"
          transparent
          opacity={0.28}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

// Extracted Game HUD component
function GameHUD({
  onOpenSettings,
  onTogglePause,
}: {
  onOpenSettings: () => void;
  onTogglePause: () => void;
}) {
  const score = useGameStore((s) => s.score);
  const highScore = useGameStore((s) => s.highScore);
  const ringsCollected = useGameStore((s) => s.ringsCollected);
  const speed = useGameStore((s) => s.speed);
  const health = useGameStore((s) => s.health);
  const maxHealth = useGameStore((s) => s.maxHealth);
  const currentLevel = useGameStore((s) => s.currentLevel);
  const distance = useGameStore((s) => s.distance);
  const targetDistance = useGameStore((s) => s.targetDistance);
  const isCrossingFinish = useGameStore((s) => s.isCrossingFinish);
  const isMuted = useGameStore((s) => s.isMuted);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const shield = useGameStore((s) => s.shield);
  const shieldEndTime = useGameStore((s) => s.shieldEndTime);
  const weaponEndTime = useGameStore((s) => s.weaponEndTime);
  const boostEndTime = useGameStore((s) => s.boostEndTime);
  const magnetEndTime = useGameStore((s) => s.magnetEndTime);

  return (
    <>
      {/* HUD during gameplay */}
      <div className="absolute top-2 sm:top-5 left-2 sm:left-6 right-2 sm:right-6 z-20 pointer-events-none flex flex-col gap-1.5 sm:gap-2">
        <div className="w-full flex justify-between items-start">
          {/* Left Stats: Score, High Score, Rings & Powerups */}
          <div className="flex flex-col gap-1 pointer-events-auto">
            <div
              className="text-xl sm:text-4xl font-black italic tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-sky-100 to-cyan-400 drop-shadow-[0_0_15px_rgba(0,240,255,0.9)]"
              style={{ fontFamily: 'var(--font-orbitron)' }}
            >
              SCORE: {score}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <div className="flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 bg-black/60 backdrop-blur-md rounded-lg border border-cyan-500/30 text-[10px] sm:text-xs font-bold text-gray-300">
                <Trophy size={12} className="text-amber-400" />
                <span className="hidden xs:inline">BEST:</span>
                <span className="text-amber-300 font-black">{highScore}</span>
              </div>

              <div className="flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 bg-black/60 backdrop-blur-md rounded-lg border border-fuchsia-500/30 text-[10px] sm:text-xs font-bold text-gray-300">
                <Disc size={12} className="text-fuchsia-400" />
                <span className="text-fuchsia-300 font-black">{ringsCollected}</span>
              </div>

              <div
                className="flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 bg-black/60 backdrop-blur-md rounded-lg border border-emerald-500/30 text-[10px] sm:text-xs font-bold text-gray-300"
                title="The faster you go, the faster you score!"
              >
                <Zap size={12} className={boostEndTime > Date.now() ? "text-amber-400 animate-bounce" : "text-emerald-400"} />
                <span className="text-emerald-300 font-black flex items-center gap-1">
                  {boostEndTime > Date.now() ? (
                    <>
                      <span className="text-amber-300 font-black animate-pulse">{(speed * 1.8).toFixed(1)}x</span>
                      <span className="text-[9px] text-amber-400 font-mono tracking-tight font-black uppercase">TURBO</span>
                    </>
                  ) : (
                    <>
                      <span>{speed.toFixed(1)}x</span>
                      <span className="hidden sm:inline text-[9px] text-emerald-400/80 font-mono font-normal">+{Math.round(speed * 75)} pts/s</span>
                    </>
                  )}
                </span>
              </div>
            </div>

            {/* Active Power Gem Timers */}
            <div className="flex flex-col items-start gap-1 mt-1 pointer-events-none">
              <PowerupTimer type="shield" endTime={shieldEndTime} />
              <PowerupTimer type="boost" endTime={boostEndTime} />
              <PowerupTimer type="weapon" endTime={weaponEndTime} />
              <PowerupTimer type="magnet" endTime={magnetEndTime} />
            </div>
          </div>

          {/* Right Stats: Hearts Rack, Settings, Sound & Pause [ || ] */}
          <div className="flex items-center gap-1.5 sm:gap-3 pointer-events-auto">
            {/* Glowing Hearts Rack for Lives */}
            <div className="flex items-center gap-1 sm:gap-2 bg-black/70 backdrop-blur-md px-2 sm:px-3.5 py-1 sm:py-2 rounded-xl sm:rounded-2xl border border-red-500/35 shadow-[0_0_15px_rgba(239,68,68,0.25)]">
              <span
                className="text-[10px] sm:text-[11px] font-black text-rose-400 tracking-wider mr-0.5 sm:mr-1"
                style={{ fontFamily: 'var(--font-orbitron)' }}
              >
                {health}/{maxHealth}
              </span>
              <div className="flex items-center gap-0.5 sm:gap-1.5">
                {Array.from({ length: maxHealth }).map((_, i) => {
                  const isAlive = i < health;
                  return (
                    <div key={i} className="relative transition-all duration-300">
                      <Heart
                        size={15}
                        className={`transition-all duration-300 ${
                          isAlive
                            ? 'text-rose-500 fill-rose-500 drop-shadow-[0_0_10px_#f43f5e] scale-100 animate-pulse'
                            : 'text-gray-700 fill-gray-900/60 opacity-30 scale-90'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Settings Icon */}
            <button
              id="hud-settings-btn"
              onClick={() => {
                soundFX.playClick(isMuted);
                onOpenSettings();
              }}
              className="p-1.5 sm:p-2.5 rounded-xl bg-black/60 backdrop-blur-md border border-cyan-500/40 text-cyan-400 hover:text-white transition-all shadow-[0_0_10px_rgba(0,255,255,0.2)] cursor-pointer"
              title="Graphics & Controls Settings"
            >
              <Settings size={16} />
            </button>

            {/* Sound Quick Toggle */}
            <button
              id="hud-sound-toggle"
              onClick={() => {
                soundFX.playClick(!isMuted);
                toggleMute();
              }}
              className="p-1.5 sm:p-2.5 rounded-xl bg-black/60 backdrop-blur-md border border-cyan-500/40 text-cyan-400 hover:text-white transition-all shadow-[0_0_10px_rgba(0,255,255,0.2)] cursor-pointer"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX size={16} className="text-red-400" /> : <Volume2 size={16} />}
            </button>

            {/* Top-Right Neon Pause Button [ || ] */}
            <button
              id="hud-pause-button"
              onClick={onTogglePause}
              className="group flex items-center justify-center w-8 h-8 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-cyan-950/40 backdrop-blur-md border-2 border-cyan-400 shadow-[0_0_15px_rgba(0,240,255,0.8),inset_0_0_8px_rgba(0,240,255,0.4)] hover:shadow-[0_0_25px_rgba(0,240,255,1)] hover:border-white transition-all duration-300 active:scale-95 cursor-pointer"
              title="Pause Game"
            >
              <div className="flex items-center gap-0.5 sm:gap-1">
                <span className="w-0.5 sm:w-1.5 h-3 sm:h-4 rounded-sm bg-cyan-300 shadow-[0_0_6px_#00f0ff] group-hover:bg-white" />
                <span className="w-0.5 sm:w-1.5 h-3 sm:h-4 rounded-sm bg-cyan-300 shadow-[0_0_6px_#00f0ff] group-hover:bg-white" />
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Approaching Finish Line Banner (Within 80m) */}
      {targetDistance - distance <= 80 && targetDistance - distance > 0 && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 pointer-events-none flex items-center gap-2 px-4 sm:px-6 py-2 rounded-full bg-black/80 backdrop-blur-md border-2 border-cyan-400 shadow-[0_0_30px_rgba(0,240,255,0.7)] animate-pulse">
          <Flag size={16} className="text-cyan-300 animate-bounce" />
          <span className="text-xs sm:text-sm font-black tracking-widest text-white uppercase whitespace-nowrap" style={{ fontFamily: 'var(--font-orbitron)' }}>
            FINISH LINE APPROACHING: <span className="text-cyan-300">{Math.max(0, Math.ceil(targetDistance - distance))}M</span>
          </span>
        </div>
      )}

      {/* Crossing Finish Line Banner */}
      {isCrossingFinish && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-30 pointer-events-none flex flex-col items-center gap-1 px-6 py-3 rounded-2xl bg-black/85 backdrop-blur-md border-2 border-emerald-400 shadow-[0_0_50px_rgba(52,211,153,0.9)] animate-in zoom-in duration-200">
          <div className="flex items-center gap-2 text-sm sm:text-base font-black tracking-widest text-emerald-300 uppercase whitespace-nowrap" style={{ fontFamily: 'var(--font-orbitron)' }}>
            <Sparkles size={18} className="text-amber-300 animate-spin" />
            FINISH LINE CROSSED!
            <Sparkles size={18} className="text-amber-300 animate-spin" />
          </div>
          <div className="text-[11px] text-white/90 font-sans tracking-wide">
            Level {currentLevel} complete • Calculating mission rewards...
          </div>
        </div>
      )}
    </>
  );
}

// Extracted Game Over Modal
function GameOverOverlay() {
  const status = useGameStore((s) => s.status);
  const score = useGameStore((s) => s.score);
  const highScore = useGameStore((s) => s.highScore);
  const ringsCollected = useGameStore((s) => s.ringsCollected);
  const reset = useGameStore((s) => s.reset);
  const setStatus = useGameStore((s) => s.setStatus);
  const difficulty = useGameStore((s) => s.difficulty);
  const currentLevel = useGameStore((s) => s.currentLevel);
  const isMuted = useGameStore((s) => s.isMuted);
  const hasRevivedThisRun = useGameStore((s) => s.hasRevivedThisRun);
  const revivePlayer = useGameStore((s) => s.revivePlayer);

  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [isAdLoading, setIsAdLoading] = useState(false);

  if (status !== 'gameover') return null;

  const handleRevive = async () => {
    if (isAdLoading) return;
    setIsAdLoading(true);
    try {
      const success = await portalAds.showRewardedAd();
      if (success) {
        soundFX.playStart(isMuted);
        revivePlayer();
      }
    } finally {
      setIsAdLoading(false);
    }
  };

  const handleRetry = () => {
    soundFX.playStart(isMuted);
    portalAds.showInterstitialAd().catch(() => {});
    reset();
  };

  return (
    <>
      <div
        id="gameover-overlay"
        className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-4 animate-in zoom-in-95 duration-200"
        style={{ fontFamily: 'var(--font-orbitron)' }}
      >
        <div className="text-center p-5 sm:p-8 rounded-3xl border-2 border-red-500/60 bg-[#0c0514]/90 shadow-[0_0_60px_rgba(255,0,80,0.4)] max-w-md w-full max-h-[92dvh] overflow-y-auto">
          <h2 className="text-3xl sm:text-5xl font-black italic tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-pink-500 to-amber-400 drop-shadow-[0_0_25px_rgba(255,0,80,0.9)] mb-1">
            CRASHED!
          </h2>
          <div className="text-xs text-red-300/80 font-sans tracking-wide uppercase mb-2">
            Level {currentLevel} • {difficulty.toUpperCase()} MODE
          </div>
          <div className="w-24 h-0.5 bg-gradient-to-r from-transparent via-red-400 to-transparent mx-auto mb-3 sm:mb-5" />

          <div className="bg-black/50 p-3 sm:p-4 rounded-xl border border-red-500/30 mb-3 sm:mb-5 flex flex-col gap-1.5 sm:gap-2">
            <div className="text-xs text-gray-400 uppercase tracking-widest font-sans">Flight Result</div>
            <div className="text-2xl sm:text-3xl font-black text-white">
              Score: <span className="text-cyan-400">{score}</span>
            </div>
            <div className="text-xs font-bold text-amber-300 flex items-center justify-center gap-2">
              <Trophy size={14} /> Best Record: {highScore}
            </div>
            <div className="text-xs text-fuchsia-300 flex items-center justify-center gap-2">
              <Disc size={14} /> Rings Grabbed: {ringsCollected}
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {!hasRevivedThisRun && (
              portalAds.hasActivePortalSDK() ? (
                <button
                  id="gameover-revive-btn"
                  onClick={handleRevive}
                  disabled={isAdLoading}
                  className="w-full py-3.5 px-6 bg-gradient-to-r from-emerald-500 via-cyan-500 to-teal-400 border-2 border-emerald-300 text-black font-black tracking-wider text-sm sm:text-base rounded-xl hover:brightness-110 transition-all shadow-[0_0_30px_rgba(52,211,153,0.7)] active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Video size={18} className="animate-pulse" />
                  <span>{isAdLoading ? 'LOADING AD...' : 'WATCH AD TO REVIVE (+SHIELD)'}</span>
                </button>
              ) : (
                <a
                  id="gameover-revive-btn"
                  href={ADSTERRA_DIRECT_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    if (isAdLoading) return;
                    setIsAdLoading(true);
                    setTimeout(() => {
                      soundFX.playStart(isMuted);
                      revivePlayer();
                      setIsAdLoading(false);
                    }, 1200);
                  }}
                  className="w-full py-3.5 px-6 bg-gradient-to-r from-emerald-500 via-cyan-500 to-teal-400 border-2 border-emerald-300 text-black font-black tracking-wider text-sm sm:text-base rounded-xl hover:brightness-110 transition-all shadow-[0_0_30px_rgba(52,211,153,0.7)] active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Video size={18} className="animate-pulse" />
                  <span>{isAdLoading ? 'REVIVING SHIP...' : 'WATCH AD TO REVIVE (+SHIELD)'}</span>
                </a>
              )
            )}

            <button
              id="gameover-retry-btn"
              onClick={handleRetry}
              className="w-full py-3 px-6 bg-red-500/20 border-2 border-red-400 text-red-300 font-black tracking-wider text-base rounded-xl hover:bg-red-500 hover:text-black transition-all shadow-[0_0_20px_rgba(255,0,0,0.5)] active:scale-95 cursor-pointer"
            >
              RETRY LEVEL {currentLevel}
            </button>

            <button
              id="gameover-leaderboard-btn"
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
                id="gameover-levels-btn"
                onClick={() => {
                  soundFX.playClick(isMuted);
                  setStatus('levels');
                }}
                className="py-2.5 px-3 bg-cyan-500/20 border border-cyan-400 text-cyan-300 font-bold tracking-wider text-xs rounded-xl hover:bg-cyan-400 hover:text-black transition-all shadow-[0_0_12px_rgba(0,240,255,0.3)] active:scale-95 cursor-pointer"
              >
                SELECT MISSION
              </button>

              <button
                id="gameover-diff-btn"
                onClick={() => {
                  soundFX.playClick(isMuted);
                  setStatus('difficulty');
                }}
                className="py-2.5 px-3 bg-cyan-950/40 border border-white/20 text-gray-300 font-bold tracking-wider text-xs rounded-xl hover:border-white/50 hover:text-white transition-all active:scale-95 cursor-pointer"
              >
                DIFFICULTY
              </button>
            </div>

            <button
              id="gameover-menu-btn"
              onClick={() => {
                soundFX.playClick(isMuted);
                setStatus('start');
              }}
              className="w-full py-2 px-4 bg-transparent border border-white/20 text-gray-400 font-bold tracking-wider text-xs rounded-xl hover:border-white/50 hover:text-white transition-all active:scale-95 cursor-pointer"
            >
              TITLE SCREEN
            </button>
          </div>

          {/* Adsterra Native Banner */}
          <AdsterraNativeBanner className="mt-4" />
        </div>
      </div>

      <LeaderboardModal
        isOpen={isLeaderboardOpen}
        onClose={() => setIsLeaderboardOpen(false)}
      />
    </>
  );
}

// Aspect-Ratio Responsive Camera for pristine Mobile Portrait, Landscape, and Desktop framing
function ResponsiveCamera() {
  const { camera, size } = useThree();

  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    if (camera instanceof THREE.PerspectiveCamera) {
      if (aspect < 1) {
        // Mobile portrait orientation: dynamic FOV scaling keeps entire neon track and player ship in view
        camera.fov = Math.min(84, 52 + (1 - aspect) * 34);
        camera.position.set(0, 2.4, 9.4);
      } else {
        // Landscape or desktop cinema orientation
        camera.fov = 60;
        camera.position.set(0, 2.0, 8.0);
      }
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }
  }, [camera, size.width, size.height]);

  return null;
}

// Memoized 3D Canvas
const GameCanvas = React.memo(function GameCanvas({
  keysPressed,
  graphicsQuality,
  renderResolution,
}: {
  keysPressed: React.MutableRefObject<{ left: boolean; right: boolean }>;
  graphicsQuality: 'optimized' | 'ultra';
  renderResolution: RenderResolution;
}) {
  const dpr = useMemo<number | [number, number]>(() => {
    const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    if (renderResolution === 'standard') return 1.0;
    if (renderResolution === 'high') return [1.0, Math.min(1.5, Math.max(1.0, rawDpr))];
    return [1.0, Math.min(rawDpr, 2.5)];
  }, [renderResolution]);

  return (
    <Canvas
      camera={{ position: [0, 2, 8], fov: 60 }}
      dpr={dpr}
      gl={{
        powerPreference: 'high-performance',
        antialias: true,
        stencil: false,
        depth: true,
      }}
    >
      <ResponsiveCamera />
      <color attach="background" args={['#050510']} />
      <fog attach="fog" args={['#050510', 15, 90]} />
      <ambientLight intensity={0.65} />
      <directionalLight position={[10, 25, 10]} intensity={1.4} />
      <pointLight position={[0, -1, 2]} color="#00f0ff" intensity={2} distance={10} />

      <Ship keysPressed={keysPressed} />
      <World />
      <NeonTrack />
      <FinishLine3D />
      <SpaceScenery />
      <Stars
        radius={120}
        depth={60}
        count={graphicsQuality === 'optimized' ? 1000 : 2200}
        factor={4}
        saturation={0}
        fade
        speed={1.2}
      />

      <EffectComposer multisampling={0}>
        <Bloom
          luminanceThreshold={0.25}
          luminanceSmoothing={0.7}
          intensity={graphicsQuality === 'optimized' ? 1.0 : 1.4}
        />
      </EffectComposer>
    </Canvas>
  );
});

export default function Game3D() {
  const status = useGameStore((s) => s.status);
  const health = useGameStore((s) => s.health);
  const isMuted = useGameStore((s) => s.isMuted);
  const setStatus = useGameStore((s) => s.setStatus);
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);
  const renderResolution = useGameStore((s) => s.renderResolution);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [damageFlash, setDamageFlash] = useState(false);
  const [penaltyToast, setPenaltyToast] = useState<string | null>(null);
  const prevHealthRef = useRef(health);
  const containerRef = useRef<HTMLDivElement>(null);
  const keysPressed = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });

  // Visceral damage flash reaction & penalty banner when hearts decrease
  useEffect(() => {
    if (health < prevHealthRef.current && status === 'playing') {
      setDamageFlash(true);
      setPenaltyToast('-5 PTS • SPEED REDUCED • -1 HEART');
      const flashTimer = setTimeout(() => setDamageFlash(false), 350);
      const toastTimer = setTimeout(() => setPenaltyToast(null), 1600);
      return () => {
        clearTimeout(flashTimer);
        clearTimeout(toastTimer);
      };
    }
    prevHealthRef.current = health;
  }, [health, status]);

  // Touch drag steering for mobile phones and touchscreens
  const updateTouchPosition = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const normalizedX = ((clientX - rect.left) / rect.width) * 2 - 1;
    gameRefs.touchX = Math.max(-7.5, Math.min(7.5, normalizedX * 7.5));
    gameRefs.touchActive = true;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    musicManager.unlock();
    if (status !== 'playing') return;
    if (e.touches.length > 0) {
      updateTouchPosition(e.touches[0].clientX);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (status !== 'playing') return;
    if (e.touches.length > 0) {
      updateTouchPosition(e.touches[0].clientX);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (status !== 'playing') return;
    if (e.pointerType === 'mouse' && (e.buttons > 0 || gameRefs.touchActive)) {
      updateTouchPosition(e.clientX);
    }
  };

  const handleTouchEnd = () => {
    gameRefs.touchActive = false;
  };

  // Handle keyboard inputs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      musicManager.unlock();
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keysPressed.current.left = true;
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keysPressed.current.right = true;
      }
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (status === 'playing') {
          soundFX.playClick(isMuted);
          setStatus('paused');
          setIsSettingsOpen(true);
        } else if (status === 'paused') {
          soundFX.playClick(isMuted);
          setStatus('playing');
          setIsSettingsOpen(false);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keysPressed.current.left = false;
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keysPressed.current.right = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [status, isMuted, setStatus]);

  // Audio BGM loop handling using dedicated zero-latency procedural synth engine
  useEffect(() => {
    if (isMuted) {
      musicManager.stop();
      return;
    }

    if (status === 'playing') {
      musicManager.playTheme('game');
    } else if (status === 'start') {
      musicManager.playTheme('start');
    } else if (status === 'difficulty' || status === 'levels') {
      musicManager.playTheme('difficulty');
    } else if (status === 'paused') {
      musicManager.pause();
    }
  }, [status, isMuted]);

  // Open settings/pause from top-right button
  const handlePauseToggle = () => {
    soundFX.playClick(isMuted);
    if (status === 'playing') {
      setStatus('paused');
      setIsSettingsOpen(true);
    } else if (status === 'paused') {
      setStatus('playing');
      setIsSettingsOpen(false);
    }
  };

  // If status is 'start', render the Version 2 Start Screen directly!
  if (status === 'start') {
    return <StartScreen />;
  }

  // Difficulty selection screen
  if (status === 'difficulty') {
    return <DifficultySelectScreen />;
  }

  // Level selection screen
  if (status === 'levels') {
    return <LevelSelectScreen />;
  }

  return (
    <div
      ref={containerRef}
      id="game-container"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      onPointerMove={handlePointerMove}
      className="relative w-full h-full bg-[#050510] overflow-hidden select-none font-sans touch-none"
    >
      {/* Visceral Red Screen Impact Flash on Obstacle Collision */}
      {damageFlash && (
        <div className="absolute inset-0 z-50 pointer-events-none bg-red-600/35 border-8 border-red-500/70 shadow-[inset_0_0_90px_rgba(239,68,68,0.85)] animate-pulse" />
      )}

      {/* Obstacle Collision Penalty Toast Notification */}
      {penaltyToast && (
        <div className="absolute top-20 sm:top-24 left-1/2 -translate-x-1/2 z-40 pointer-events-none flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-red-950/95 backdrop-blur-md border border-red-500 shadow-[0_0_25px_rgba(239,68,68,0.7)] animate-bounce">
          <AlertTriangle size={16} className="text-red-400" />
          <span className="text-xs sm:text-sm font-black tracking-wider text-white" style={{ fontFamily: 'var(--font-orbitron)' }}>
            {penaltyToast}
          </span>
        </div>
      )}

      {/* Game HUD */}
      <GameHUD
        onOpenSettings={() => setIsSettingsOpen(true)}
        onTogglePause={handlePauseToggle}
      />

      {/* Level Complete Celebration Modal */}
      <LevelCompleteModal />

      {/* Game Over Screen */}
      <GameOverOverlay />

      {/* Settings / Pause Modal */}
      <SettingsModal
        isOpen={isSettingsOpen || status === 'paused'}
        onClose={() => {
          setIsSettingsOpen(false);
          if (status === 'paused') setStatus('playing');
        }}
        isPausedMode={true}
      />

      {/* 3D Canvas running the high-octane 3D space race with device optimization */}
      <GameCanvas
        keysPressed={keysPressed}
        graphicsQuality={graphicsQuality}
        renderResolution={renderResolution}
      />
    </div>
  );
}
