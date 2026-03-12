import React, { useRef, useMemo, useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { App } from '@capacitor/app';
import { Stars, Grid, Trail } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { Volume2, VolumeX } from 'lucide-react';
import { useGameStore, gameRefs } from '../store';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'motion/react';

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
    }, 50);
    return () => clearInterval(interval);
  }, [endTime]);

  if (timeLeft <= 0) return null;

  const maxTime = type === 'weapon' ? 5000 : 3000;
  const percentage = (timeLeft / maxTime) * 100;

  return (
    <div className="flex flex-col gap-1 w-48">
      <div className={`text-xs font-bold ${type === 'weapon' ? 'text-fuchsia-400' : 'text-yellow-400'}`}>
        {type.toUpperCase()} ACTIVE
      </div>
      <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
        <div 
          className={`h-full ${type === 'weapon' ? 'bg-fuchsia-500' : 'bg-yellow-500'}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

function Ship() {
  const ref = useRef<THREE.Group>(null);
  const { viewport } = useThree();
  const status = useGameStore(s => s.status);
  const shield = useGameStore(s => s.shield);
  const weaponEndTime = useGameStore(s => s.weaponEndTime);
  const boostEndTime = useGameStore(s => s.boostEndTime);

  const [now, setNow] = useState(Date.now());

  useFrame((state) => {
    if (status !== 'playing') return;
    
    setNow(Date.now());

    // Pointer x goes from -1 to 1. Map it to world coordinates.
    const targetX = (state.pointer.x * viewport.width) / 2;
    const clampedX = Math.max(Math.min(targetX, 8), -8);

    if (ref.current) {
      // Smooth movement
      ref.current.position.x = THREE.MathUtils.lerp(ref.current.position.x, clampedX, 0.1);
      // Tilt based on movement
      ref.current.rotation.z = (ref.current.position.x - clampedX) * -0.15;
      
      // Update global ref for collision detection
      gameRefs.shipX = ref.current.position.x;
    }
  });

  const isWeaponActive = weaponEndTime > now;
  const isBoostActive = boostEndTime > now;

  return (
    <group ref={ref} position={[0, -1.5, 0]}>
      <Trail width={1.5} length={6} color={new THREE.Color('#00ffff')} attenuation={(t) => t * t}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.6, 1.8, 3]} />
          <meshStandardMaterial color="#00ffff" emissive="#00ffff" emissiveIntensity={2} wireframe />
        </mesh>
      </Trail>
      {/* Core glow */}
      <mesh position={[0, 0, 0.5]}>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>

      {/* Shield Aura */}
      {shield && (
        <mesh>
          <sphereGeometry args={[1.2, 16, 16]} />
          <meshStandardMaterial color="#0088ff" emissive="#0088ff" emissiveIntensity={1} transparent opacity={0.3} wireframe />
        </mesh>
      )}

      {/* Boost Aura */}
      {isBoostActive && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[1.5, 4, 8]} />
          <meshStandardMaterial color="#ffff00" emissive="#ffff00" emissiveIntensity={2} transparent opacity={0.2} wireframe />
        </mesh>
      )}

      {/* Weapon visual (laser cannon) */}
      {isWeaponActive && (
        <mesh position={[0, 0, -1]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 2, 8]} />
          <meshStandardMaterial color="#ff00ff" emissive="#ff00ff" emissiveIntensity={4} />
        </mesh>
      )}
    </group>
  );
}

function World() {
  const status = useGameStore(s => s.status);
  const speed = useGameStore(s => s.speed);
  const setStatus = useGameStore(s => s.setStatus);
  const incScore = useGameStore(s => s.incScore);
  const takeDamage = useGameStore(s => s.takeDamage);
  const increaseSpeed = useGameStore(s => s.increaseSpeed);
  const activatePowerup = useGameStore(s => s.activatePowerup);
  const shield = useGameStore(s => s.shield);

  // Pre-generate items
  const obstacles = useMemo(() => Array.from({ length: 25 }, () => ({
    x: (Math.random() - 0.5) * 16,
    y: -1.0,
    z: -Math.random() * 120 - 20,
  })), []);

  const collectibles = useMemo(() => Array.from({ length: 15 }, () => ({
    x: (Math.random() - 0.5) * 16,
    y: -1.0,
    z: -Math.random() * 120 - 10,
  })), []);

  const powerups = useMemo(() => Array.from({ length: 3 }, () => ({
    x: (Math.random() - 0.5) * 16,
    y: -1.0,
    z: -100 - Math.random() * 300,
    type: ['shield', 'weapon', 'boost'][Math.floor(Math.random() * 3)] as 'shield' | 'weapon' | 'boost'
  })), []);

  const obstacleGroup = useRef<THREE.Group>(null);
  const collectibleGroup = useRef<THREE.Group>(null);
  const powerupGroup = useRef<THREE.Group>(null);
  const lasersGroup = useRef<THREE.Group>(null);
  const lastShotTime = useRef(0);

  useFrame((state, delta) => {
    if (status !== 'playing') return;
    
    const now = Date.now();
    const isWeaponActive = useGameStore.getState().weaponEndTime > now;
    const isBoostActive = useGameStore.getState().boostEndTime > now;

    // Increase speed over time based on difficulty
    increaseSpeed(delta);
    
    // Base speed + dynamic speed increase
    let currentSpeed = speed;
    if (isBoostActive) currentSpeed *= 2;
    const moveZ = currentSpeed * delta * 60;

    if (obstacleGroup.current) {
      obstacleGroup.current.children.forEach((mesh) => {
        mesh.position.z += moveZ;
        mesh.rotation.x += delta * 2;
        mesh.rotation.y += delta * 2;

        // Collision check (Z range where ship is)
        if (mesh.position.z > -1 && mesh.position.z < 1) {
          if (Math.abs(mesh.position.x - gameRefs.shipX) < 1.2) {
            takeDamage();
            // Instantly recycle to prevent multiple hits from the same obstacle
            mesh.position.z = -100 - Math.random() * 50;
            mesh.position.x = (Math.random() - 0.5) * 16;
          }
        }
        
        // Recycle
        if (mesh.position.z > 5) {
          mesh.position.z = -100 - Math.random() * 50;
          mesh.position.x = (Math.random() - 0.5) * 16;
        }
      });
    }

    if (collectibleGroup.current) {
      collectibleGroup.current.children.forEach((mesh) => {
        mesh.position.z += moveZ;
        mesh.rotation.z += delta * 3;

        // Collision check
        if (mesh.position.z > -1 && mesh.position.z < 1) {
          if (Math.abs(mesh.position.x - gameRefs.shipX) < 1.5) {
            incScore();
            // Instantly recycle upon collection
            mesh.position.z = -100 - Math.random() * 50;
            mesh.position.x = (Math.random() - 0.5) * 16;
          }
        }
        
        // Recycle if missed
        if (mesh.position.z > 5) {
          mesh.position.z = -100 - Math.random() * 50;
          mesh.position.x = (Math.random() - 0.5) * 16;
        }
      });
    }

    // Powerups movement
    if (powerupGroup.current) {
      powerupGroup.current.children.forEach((mesh) => {
        mesh.position.z += moveZ;
        mesh.rotation.x += delta;
        mesh.rotation.y += delta;

        if (mesh.position.z > -1 && mesh.position.z < 1) {
          if (Math.abs(mesh.position.x - gameRefs.shipX) < 1.5) {
            activatePowerup(mesh.userData.type);
            mesh.position.z = -200 - Math.random() * 300;
            mesh.position.x = (Math.random() - 0.5) * 16;
            mesh.userData.type = ['shield', 'weapon', 'boost'][Math.floor(Math.random() * 3)];
            const mat = (mesh as THREE.Mesh).material as THREE.MeshStandardMaterial;
            mat.color.set(mesh.userData.type === 'shield' ? '#0088ff' : mesh.userData.type === 'weapon' ? '#ff00ff' : '#ffff00');
            mat.emissive.set(mesh.userData.type === 'shield' ? '#0088ff' : mesh.userData.type === 'weapon' ? '#ff00ff' : '#ffff00');
          }
        }
        if (mesh.position.z > 5) {
          mesh.position.z = -200 - Math.random() * 300;
          mesh.position.x = (Math.random() - 0.5) * 16;
        }
      });
    }

    // Weapon shooting
    if (isWeaponActive && now - lastShotTime.current > 150) {
      lastShotTime.current = now;
      if (lasersGroup.current) {
        const laser = lasersGroup.current.children.find(l => !l.userData.active);
        if (laser) {
          laser.userData.active = true;
          laser.position.set(gameRefs.shipX, -1.0, -1);
          laser.visible = true;
        }
      }
    }

    // Update lasers
    if (lasersGroup.current) {
      lasersGroup.current.children.forEach(laser => {
        if (laser.userData.active) {
          laser.position.z -= delta * 150; // fast forward
          
          // Check collision with obstacles
          if (obstacleGroup.current) {
            obstacleGroup.current.children.forEach(obs => {
              if (obs.position.z < 10 && obs.position.z > laser.position.z - 3 && obs.position.z < laser.position.z + 3) {
                if (Math.abs(obs.position.x - laser.position.x) < 1.5) {
                  // Destroy obstacle
                  obs.position.z = -100 - Math.random() * 50;
                  obs.position.x = (Math.random() - 0.5) * 16;
                  // Deactivate laser
                  laser.userData.active = false;
                  laser.visible = false;
                  useGameStore.getState().incScore();
                }
              }
            });
          }

          if (laser.position.z < -100) {
            laser.userData.active = false;
            laser.visible = false;
          }
        }
      });
    }
  });

  // Reset positions when game restarts
  useEffect(() => {
    if (status === 'playing') {
      if (obstacleGroup.current) {
        obstacleGroup.current.children.forEach((mesh) => {
          mesh.position.z = -Math.random() * 120 - 20;
          mesh.position.x = (Math.random() - 0.5) * 16;
        });
      }
      if (collectibleGroup.current) {
        collectibleGroup.current.children.forEach((mesh) => {
          mesh.position.z = -Math.random() * 120 - 10;
          mesh.position.x = (Math.random() - 0.5) * 16;
        });
      }
      if (powerupGroup.current) {
        powerupGroup.current.children.forEach((mesh) => {
          mesh.position.z = -100 - Math.random() * 300;
          mesh.position.x = (Math.random() - 0.5) * 16;
        });
      }
      if (lasersGroup.current) {
        lasersGroup.current.children.forEach(laser => {
          laser.userData.active = false;
          laser.visible = false;
        });
      }
    }
  }, [status]);

  return (
    <>
      <group ref={obstacleGroup}>
        {obstacles.map((pos, i) => (
          <mesh key={`obs-${i}`} position={[pos.x, pos.y, pos.z]}>
            <boxGeometry args={[1.2, 1.2, 1.2]} />
            <meshStandardMaterial color="#ff0055" emissive="#ff0055" emissiveIntensity={3} />
          </mesh>
        ))}
      </group>
      <group ref={collectibleGroup}>
        {collectibles.map((pos, i) => (
          <mesh key={`col-${i}`} position={[pos.x, pos.y, pos.z]}>
            <torusGeometry args={[0.5, 0.15, 8, 16]} />
            <meshStandardMaterial color="#00ffcc" emissive="#00ffcc" emissiveIntensity={2} />
          </mesh>
        ))}
      </group>
      <group ref={powerupGroup}>
        {powerups.map((p, i) => (
          <mesh key={`pow-${i}`} position={[p.x, p.y, p.z]} userData={{ type: p.type }}>
            <octahedronGeometry args={[0.6]} />
            <meshStandardMaterial 
              color={p.type === 'shield' ? '#0088ff' : p.type === 'weapon' ? '#ff00ff' : '#ffff00'} 
              emissive={p.type === 'shield' ? '#0088ff' : p.type === 'weapon' ? '#ff00ff' : '#ffff00'} 
              emissiveIntensity={2} 
              wireframe 
            />
          </mesh>
        ))}
      </group>
      <group ref={lasersGroup}>
        {Array.from({ length: 20 }).map((_, i) => (
          <mesh key={`las-${i}`} visible={false} userData={{ active: false }} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 2]} />
            <meshBasicMaterial color="#ff00ff" />
          </mesh>
        ))}
      </group>
    </>
  );
}

function MovingGrid() {
  const gridRef = useRef<THREE.Group>(null);
  const speed = useGameStore(s => s.speed);
  const status = useGameStore(s => s.status);

  useFrame((state, delta) => {
    if (status !== 'playing' || !gridRef.current) return;
    // Move grid towards camera to simulate speed, wrap around at 2
    gridRef.current.position.z = (gridRef.current.position.z + speed * delta * 60) % 2;
  });

  return (
    <group ref={gridRef}>
      <Grid
        position={[0, -2, 0]}
        args={[80, 120]}
        cellSize={1}
        cellThickness={1}
        cellColor="#ff00ff"
        sectionSize={5}
        sectionThickness={1.5}
        sectionColor="#aa00ff"
        fadeDistance={80}
        fadeStrength={1}
      />
    </group>
  );
}

export default function Game3D() {
  const status = useGameStore(s => s.status);
  const score = useGameStore(s => s.score);
  const reset = useGameStore(s => s.reset);
  const setStatus = useGameStore(s => s.setStatus);
  const startGame = useGameStore(s => s.startGame);
  const health = useGameStore(s => s.health);
  const isMuted = useGameStore(s => s.isMuted);
  const toggleMute = useGameStore(s => s.toggleMute);
  const shield = useGameStore(s => s.shield);
  const weaponEndTime = useGameStore(s => s.weaponEndTime);
  const boostEndTime = useGameStore(s => s.boostEndTime);

  const [introStep, setIntroStep] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = 0.4;
      if (status === 'playing' && !isMuted) {
        audioRef.current.play().catch(e => console.log("Audio play failed:", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [status, isMuted]);

  useEffect(() => {
    if (status === 'intro') {
      const t1 = setTimeout(() => setIntroStep(1), 2000);
      const t2 = setTimeout(() => setStatus('menu'), 4000);
      return () => { clearTimeout(t1); clearTimeout(t2); };
    }
  }, [status, setStatus]);

  const handleExit = async () => {
    try {
      await App.exitApp();
    } catch (e) {
      window.close();
    }
  };

  return (
    <div className="relative w-full h-screen bg-[#050510] overflow-hidden font-sans">
      {/* HUD */}
      {status === 'playing' && (
        <div className="absolute top-6 left-6 right-6 z-10 pointer-events-none flex justify-between items-start">
          <div className="flex flex-col gap-2">
            <div className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 drop-shadow-[0_0_10px_rgba(0,255,255,0.8)]">
              SCORE: {score}
            </div>
            <div className="flex flex-col items-start gap-2 mt-2 pointer-events-none">
              {shield && (
                <div className="px-4 py-1 bg-blue-500/20 border border-blue-400 text-blue-400 rounded-full font-bold text-sm shadow-[0_0_10px_rgba(0,136,255,0.5)]">
                  SHIELD ACTIVE
                </div>
              )}
              <PowerupTimer type="weapon" endTime={weaponEndTime} />
              <PowerupTimer type="boost" endTime={boostEndTime} />
            </div>
          </div>
          <div className="flex flex-col items-end gap-4 pointer-events-auto">
            <div className="flex gap-2">
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className={`w-10 h-4 rounded-sm border-2 transition-all duration-300 ${
                    i < health
                      ? 'bg-green-500 border-green-300 shadow-[0_0_15px_rgba(0,255,0,0.8)]'
                      : 'bg-transparent border-green-900/50'
                  }`}
                />
              ))}
            </div>
            <button
              onClick={toggleMute}
              className="p-2 bg-black/50 border border-cyan-500/50 rounded-full text-cyan-400 hover:bg-cyan-500/20 hover:text-white transition-all duration-300 shadow-[0_0_10px_rgba(0,255,255,0.3)]"
            >
              {isMuted ? <VolumeX size={24} /> : <Volume2 size={24} />}
            </button>
          </div>
        </div>
      )}

      <audio ref={audioRef} src="https://cdn.pixabay.com/audio/2022/01/18/audio_d0a13f69d2.mp3" loop />

      {/* Intro Sequence */}
      <AnimatePresence>
        {status === 'intro' && (
          <motion.div 
            className="absolute inset-0 z-50 flex items-center justify-center bg-[#050510]"
            exit={{ opacity: 0 }}
            transition={{ duration: 1 }}
          >
            <AnimatePresence mode="wait">
              {introStep === 0 && (
                <motion.h1
                  key="step1"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.1 }}
                  transition={{ duration: 0.5 }}
                  className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 drop-shadow-[0_0_20px_rgba(0,255,255,0.8)] tracking-widest uppercase text-center"
                >
                  Dare to race
                </motion.h1>
              )}
              {introStep === 1 && (
                <motion.h1
                  key="step2"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.1 }}
                  transition={{ duration: 0.5 }}
                  className="text-4xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-purple-500 drop-shadow-[0_0_20px_rgba(255,0,255,0.8)] tracking-widest text-center"
                >
                  By Nirbhay
                </motion.h1>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Menu Screen */}
      <AnimatePresence>
        {status === 'menu' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          >
            <div className="text-center p-8 rounded-3xl border border-cyan-500/30 bg-black/40 shadow-[0_0_50px_rgba(0,255,255,0.2)]">
              <h1 className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-purple-500 drop-shadow-[0_0_20px_rgba(255,0,255,0.8)] mb-12 tracking-tighter">
                NEON RIDER
              </h1>
              <div className="flex flex-col items-center gap-6">
                <button
                  onClick={() => setStatus('difficulty')}
                  className="w-64 px-8 py-4 bg-cyan-500/20 border-2 border-cyan-400 text-cyan-400 font-bold text-2xl rounded-xl hover:bg-cyan-400 hover:text-black transition-all duration-300 shadow-[0_0_20px_rgba(0,255,255,0.5)] hover:shadow-[0_0_40px_rgba(0,255,255,0.8)] hover:scale-105 active:scale-95"
                >
                  PLAY
                </button>
                <button
                  onClick={handleExit}
                  className="w-64 px-8 py-4 bg-red-500/20 border-2 border-red-400 text-red-400 font-bold text-2xl rounded-xl hover:bg-red-400 hover:text-black transition-all duration-300 shadow-[0_0_20px_rgba(255,0,0,0.5)] hover:shadow-[0_0_40px_rgba(255,0,0,0.8)] hover:scale-105 active:scale-95"
                >
                  EXIT
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Difficulty Selection Screen */}
      <AnimatePresence>
        {status === 'difficulty' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          >
            <div className="text-center p-8 rounded-3xl border border-cyan-500/30 bg-black/40 shadow-[0_0_50px_rgba(0,255,255,0.2)]">
              <h2 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 drop-shadow-[0_0_15px_rgba(0,255,255,0.8)] mb-6 tracking-tighter">
                SELECT DIFFICULTY
              </h2>
              <p className="text-cyan-300 text-xl mb-4 font-medium">
                Drag or move mouse to steer.<br/>
                Collect <span className="text-cyan-400 font-bold">Rings</span>, avoid <span className="text-pink-500 font-bold">Red Cubes</span>!
              </p>
              <div className="flex flex-wrap justify-center gap-4 mt-8">
                <button
                  onClick={() => startGame('easy')}
                  className="px-6 py-3 bg-green-500/20 border-2 border-green-400 text-green-400 font-bold text-xl rounded-xl hover:bg-green-400 hover:text-black transition-all duration-300 shadow-[0_0_15px_rgba(0,255,0,0.5)] hover:shadow-[0_0_30px_rgba(0,255,0,0.8)] hover:scale-105 active:scale-95"
                >
                  EASY
                </button>
                <button
                  onClick={() => startGame('medium')}
                  className="px-6 py-3 bg-yellow-500/20 border-2 border-yellow-400 text-yellow-400 font-bold text-xl rounded-xl hover:bg-yellow-400 hover:text-black transition-all duration-300 shadow-[0_0_15px_rgba(255,255,0,0.5)] hover:shadow-[0_0_30px_rgba(255,255,0,0.8)] hover:scale-105 active:scale-95"
                >
                  MEDIUM
                </button>
                <button
                  onClick={() => startGame('hard')}
                  className="px-6 py-3 bg-orange-500/20 border-2 border-orange-400 text-orange-400 font-bold text-xl rounded-xl hover:bg-orange-400 hover:text-black transition-all duration-300 shadow-[0_0_15px_rgba(255,165,0,0.5)] hover:shadow-[0_0_30px_rgba(255,165,0,0.8)] hover:scale-105 active:scale-95"
                >
                  HARD
                </button>
                <button
                  onClick={() => startGame('extreme')}
                  className="px-6 py-3 bg-red-500/20 border-2 border-red-400 text-red-400 font-bold text-xl rounded-xl hover:bg-red-400 hover:text-black transition-all duration-300 shadow-[0_0_15px_rgba(255,0,0,0.5)] hover:shadow-[0_0_30px_rgba(255,0,0,0.8)] hover:scale-105 active:scale-95"
                >
                  EXTREME
                </button>
              </div>
              <button
                onClick={() => setStatus('menu')}
                className="mt-8 px-6 py-2 bg-gray-500/20 border-2 border-gray-400 text-gray-400 font-bold text-lg rounded-xl hover:bg-gray-400 hover:text-black transition-all duration-300"
              >
                BACK
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Game Over Screen */}
      {status === 'gameover' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-red-900/40 backdrop-blur-md">
          <div className="text-center p-8 rounded-3xl border border-red-500/30 bg-black/60 shadow-[0_0_50px_rgba(255,0,0,0.3)] animate-in zoom-in duration-300">
            <h1 className="text-7xl font-black text-red-500 drop-shadow-[0_0_20px_rgba(255,0,0,0.8)] mb-2 tracking-tighter">
              CRASHED!
            </h1>
            <p className="text-white text-3xl mb-4 font-bold">Final Score: <span className="text-cyan-400">{score}</span></p>
            <div className="flex flex-wrap justify-center gap-4 mt-8">
              <button
                onClick={reset}
                className="px-8 py-4 bg-red-500/20 border-2 border-red-400 text-red-400 font-bold text-xl rounded-xl hover:bg-red-400 hover:text-black transition-all duration-300 shadow-[0_0_20px_rgba(255,0,0,0.5)] hover:shadow-[0_0_40px_rgba(255,0,0,0.8)] hover:scale-105 active:scale-95"
              >
                TRY AGAIN
              </button>
              <button
                onClick={() => setStatus('menu')}
                className="px-8 py-4 bg-cyan-500/20 border-2 border-cyan-400 text-cyan-400 font-bold text-xl rounded-xl hover:bg-cyan-400 hover:text-black transition-all duration-300 shadow-[0_0_20px_rgba(0,255,255,0.5)] hover:shadow-[0_0_40px_rgba(0,255,255,0.8)] hover:scale-105 active:scale-95"
              >
                MENU
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3D Canvas */}
      <Canvas camera={{ position: [0, 2, 8], fov: 60 }}>
        <color attach="background" args={['#050510']} />
        <fog attach="fog" args={['#050510', 10, 60]} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 20, 10]} intensity={1} />

        <Ship />
        <World />
        <MovingGrid />
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />

        <EffectComposer>
          <Bloom luminanceThreshold={0.2} luminanceSmoothing={0.9} height={300} intensity={1.5} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
