
import React, { useRef, useEffect, useCallback } from 'react';
import { 
  CANVAS_WIDTH, 
  CANVAS_HEIGHT, 
  GROUND_Y, 
  PLAYER_WIDTH, 
  PLAYER_HEIGHT, 
  JUMP_FORCE, 
  GRAVITY, 
  INITIAL_SPEED, 
  SPEED_INCREMENT,
  SPAWN_RATE,
  POWERUP_DURATION,
  PHASE_GOALS
} from '../constants';
import { Obstacle, PowerUp, GameState, GamePhase, SkinStyle } from '../types';
import { audioService } from '../services/audioService';

interface GameCanvasProps {
  gameState: GameState;
  activePhase: GamePhase;
  selectedSkin: SkinStyle;
  onGameOver: (score: number) => void;
  onScoreUpdate: (score: number) => void;
  onStatusUpdate: (jumpCharges: number, hackProgress: number, isInvisible: boolean) => void;
  onPhaseComplete: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

const DASH_COOLDOWN = 600;

const GameCanvas: React.FC<GameCanvasProps> = ({ 
  gameState, 
  activePhase,
  selectedSkin,
  onGameOver, 
  onScoreUpdate, 
  onStatusUpdate,
  onPhaseComplete 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number | null>(null);
  
  const playerY = useRef(GROUND_Y - PLAYER_HEIGHT);
  const playerVy = useRef(0);
  const jumpCount = useRef(0);
  const gravityDir = useRef(1); // 1 for down, -1 for up
  const isInvisible = useRef(false);
  const invisibilityStart = useRef(0);
  const isDashing = useRef(false);
  const hackCharge = useRef(0);
  const hackVisualPulse = useRef(0); 
  const lastDashTime = useRef(0);
  const invisibilityTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const obstacles = useRef<Obstacle[]>([]);
  const powerUps = useRef<PowerUp[]>([]);
  const particles = useRef<Particle[]>([]);
  const screenShake = useRef(0);
  const currentSpeed = useRef(INITIAL_SPEED);
  const score = useRef(0);
  const frameCount = useRef(0);
  const lastSpawnTime = useRef(0);
  
  const finalSequenceTriggered = useRef(false);
  const finalCoreX = useRef(CANVAS_WIDTH + 200);
  const endingCinematicStep = useRef(0); // 0: gameplay, 1: colliding, 2: message

  const spawnParticles = (x: number, y: number, count: number, color: string, speed = 3) => {
    for (let i = 0; i < count; i++) {
      particles.current.push({
        x,
        y,
        vx: (Math.random() - 0.5) * speed,
        vy: (Math.random() - 0.5) * speed,
        life: 1,
        maxLife: 20 + Math.random() * 30,
        color,
        size: 2 + Math.random() * 4
      });
    }
  };

  const resetGame = useCallback(() => {
    playerY.current = GROUND_Y - PLAYER_HEIGHT;
    playerVy.current = 0;
    jumpCount.current = 0;
    gravityDir.current = 1;
    isInvisible.current = false;
    invisibilityStart.current = 0;
    isDashing.current = false;
    hackCharge.current = 0;
    hackVisualPulse.current = 0;
    screenShake.current = 0;
    particles.current = [];
    finalSequenceTriggered.current = false;
    finalCoreX.current = CANVAS_WIDTH + 200;
    endingCinematicStep.current = 0;
    if (invisibilityTimer.current) clearTimeout(invisibilityTimer.current);
    obstacles.current = [];
    powerUps.current = [];
    currentSpeed.current = INITIAL_SPEED;
    score.current = 0;
    frameCount.current = 0;
    lastSpawnTime.current = performance.now();
    audioService.startMusic();
  }, []);

  const jump = useCallback(() => {
    if (gameState !== GameState.PLAYING || endingCinematicStep.current > 0) return;
    
    const currentScoreMeters = Math.floor(score.current / 10);
    const isGravityMode = activePhase === 8 && currentScoreMeters >= 400;

    if (isGravityMode) {
      gravityDir.current *= -1;
      audioService.playJump();
      screenShake.current = 4;
      spawnParticles(30 + PLAYER_WIDTH/2, playerY.current + PLAYER_HEIGHT/2, 10, '#ff0055');
      return;
    }

    const maxJumps = activePhase >= GamePhase.PHASE_2 ? 2 : 1;
    if (jumpCount.current < maxJumps) {
      playerVy.current = JUMP_FORCE * 0.95 * gravityDir.current;
      jumpCount.current += 1;
      audioService.playJump();
      screenShake.current = 3;
      spawnParticles(30, playerY.current + PLAYER_HEIGHT, 8, '#00f3ff');
    }
  }, [gameState, activePhase]);

  const dash = useCallback(() => {
    if (gameState !== GameState.PLAYING || activePhase < GamePhase.PHASE_4 || endingCinematicStep.current > 0) return;
    
    const currentScoreMeters = Math.floor(score.current / 10);
    if (activePhase === 8 && currentScoreMeters >= 400) return;

    const now = performance.now();
    if (now - lastDashTime.current > DASH_COOLDOWN) {
      isDashing.current = true;
      lastDashTime.current = now;
      screenShake.current = 8;
      audioService.playDash();
      spawnParticles(30, playerY.current + PLAYER_HEIGHT/2, 20, '#ffffff', 8);
      setTimeout(() => { isDashing.current = false; }, 220);
    }
  }, [gameState, activePhase]);

  const executeHack = useCallback(() => {
    if (gameState !== GameState.PLAYING || activePhase < GamePhase.PHASE_3 || endingCinematicStep.current > 0) return;
    if (hackCharge.current >= 100) {
      audioService.playHack();
      screenShake.current = 15;
      spawnParticles(400, 200, 100, '#ff00ff', 12);
      obstacles.current = [];
      hackCharge.current = 0;
      hackVisualPulse.current = 1.0; 
    }
  }, [gameState, activePhase]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') { jump(); e.preventDefault(); }
      if (e.code === 'ShiftLeft' || e.code === 'KeyX') { dash(); e.preventDefault(); }
      if (e.code === 'KeyF' || e.code === 'KeyC') { executeHack(); e.preventDefault(); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [jump, dash, executeHack]);

  const update = (timestamp: number) => {
    if (gameState !== GameState.PLAYING) return;

    const currentScoreMeters = Math.floor(score.current / 10);
    const phaseGoal = (PHASE_GOALS as any)[activePhase];
    const isGravityMode = activePhase === 8 && currentScoreMeters >= 400;

    // Phase 10 Finale Trigger
    if (activePhase === 10 && currentScoreMeters >= phaseGoal - 10 && !finalSequenceTriggered.current) {
      finalSequenceTriggered.current = true;
    }

    if (currentScoreMeters >= phaseGoal && !finalSequenceTriggered.current) {
      onPhaseComplete();
      return;
    }

    if (activePhase >= GamePhase.PHASE_3 && endingCinematicStep.current === 0) {
      if (hackCharge.current < 100) hackCharge.current += 0.12;
    }

    if (hackVisualPulse.current > 0) {
      hackVisualPulse.current -= 0.04;
      if (hackVisualPulse.current < 0) hackVisualPulse.current = 0;
    }

    if (screenShake.current > 0) {
        screenShake.current *= 0.9;
        if (screenShake.current < 0.1) screenShake.current = 0;
    }

    particles.current = particles.current.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.life *= 0.95;
      return p.life > 0.1;
    });

    onStatusUpdate(
      activePhase >= GamePhase.PHASE_2 ? 2 - jumpCount.current : 1 - jumpCount.current, 
      hackCharge.current,
      isInvisible.current
    );

    if (endingCinematicStep.current === 0) {
      score.current += isDashing.current ? 5 : 1;
      onScoreUpdate(currentScoreMeters);
    }

    currentSpeed.current += SPEED_INCREMENT;
    const effectiveSpeed = currentSpeed.current * (isDashing.current ? 3.0 : 1);

    // Physics
    const ceilingY = 50;
    const floorY = GROUND_Y - PLAYER_HEIGHT;
    
    if (endingCinematicStep.current < 2) {
        playerVy.current += GRAVITY * gravityDir.current;
        playerY.current += playerVy.current;
        
        if (playerY.current > floorY) {
          playerY.current = floorY;
          playerVy.current = 0;
          if (gravityDir.current > 0) jumpCount.current = 0;
        }
        if (playerY.current < ceilingY) {
          playerY.current = ceilingY;
          playerVy.current = 0;
          if (gravityDir.current < 0) jumpCount.current = 0;
        }
    } else {
        // Ending move towards center of core
        playerY.current += (180 - playerY.current) * 0.05;
        playerVy.current = 0;
    }

    // Spawn Logic
    const spawnInterval = Math.max(700, SPAWN_RATE - (currentSpeed.current * 120));
    if (timestamp - lastSpawnTime.current > spawnInterval && !finalSequenceTriggered.current) {
      const typeRoll = Math.random();
      if (typeRoll > 0.92 && activePhase >= GamePhase.PHASE_3) {
        powerUps.current.push({
          id: Date.now(), x: CANVAS_WIDTH, y: GROUND_Y - 160, width: 32, height: 32, type: 'INVISIBILITY'
        });
      } else if (typeRoll < 0.90) {
        let template: any = { label: "BLOCKER", type: "GROUND" };
        if (isGravityMode) {
          template = Math.random() < 0.5 ? { label: "SPIKE_T", type: "AIR" } : { label: "SPIKE_B", type: "GROUND" };
        } else {
          if (activePhase === GamePhase.PHASE_1) { template = { label: "BLOCKER", type: "GROUND" }; }
          else if (activePhase === GamePhase.PHASE_2) { template = Math.random() > 0.5 ? { label: "CLOUD", type: "AIR" } : { label: "FENCE", type: "GROUND" }; }
          else if (activePhase === GamePhase.PHASE_3) { template = Math.random() > 0.6 ? { label: "WAVE", type: "DATA_WAVE" } : { label: "SPIRAL", type: "LEGACY_SOURCE" }; }
          else if (activePhase <= 5) {
            const sub = Math.random();
            if (sub < 0.25) template = { label: "WORM_VIRUS", type: "CORRUPTION_WORM" };
            else if (sub < 0.5) template = { label: "ROOTKIT", type: "ROOTKIT" };
            else template = { label: "GLITCH", type: "BUGGY_CODE" };
          } else {
            const sub = Math.random();
            if (sub < 0.3) template = { label: "X_GATE", type: "LOGIC_GATE" };
            else if (sub < 0.6) template = { label: "ZERO_DAY", type: "ZERO_DAY" };
            else template = { label: "SENTINEL", type: "AIR" };
          }
        }

        let yPos = GROUND_Y - 40; let width = 40; let height = 40; let baseY = GROUND_Y - 40;
        if (template.type === 'AIR') yPos = ceilingY;
        if (template.type === 'DATA_WAVE') { width = 100; height = 25; yPos = GROUND_Y - 25; }
        if (template.type === 'LOGIC_GATE') { width = 40; height = 120; yPos = GROUND_Y - 120; }
        if (template.type === 'CORRUPTION_WORM') { width = 30; height = 30; yPos = GROUND_Y - 180; baseY = GROUND_Y - 180; }

        obstacles.current.push({
          id: Date.now(), x: CANVAS_WIDTH, y: yPos, width, height, speed: currentSpeed.current,
          label: template.label, type: template.type as any, offsetY: Math.random() * 500,
          velocityX: 0, baseY: baseY
        });
      }
      lastSpawnTime.current = timestamp;
    }

    // Finale Core Logic
    if (finalSequenceTriggered.current) {
      finalCoreX.current -= currentSpeed.current;
      if (finalCoreX.current < 200) {
        finalCoreX.current = 200;
        if (endingCinematicStep.current === 0) {
          endingCinematicStep.current = 1;
          audioService.playCollect();
          screenShake.current = 20;
          spawnParticles(250, 180, 100, '#ffffff', 10);
          setTimeout(() => {
              endingCinematicStep.current = 2;
              audioService.playUnlock();
              setTimeout(() => { onPhaseComplete(); }, 5000);
          }, 1500);
        }
      }
    }

    obstacles.current.forEach((obs, idx) => {
      obs.x -= (effectiveSpeed + (obs.velocityX || 0));
      if (!isInvisible.current && !isDashing.current && endingCinematicStep.current === 0) {
        const jitterY = obs.type === 'LOGIC_GATE' ? (obs.offsetY || 0) : 0;
        if (30 + PLAYER_WIDTH > obs.x && 30 < obs.x + obs.width &&
            playerY.current + PLAYER_HEIGHT > obs.y + jitterY && playerY.current < obs.y + jitterY + obs.height) {
          audioService.playHit();
          screenShake.current = 10;
          spawnParticles(30 + PLAYER_WIDTH/2, playerY.current + PLAYER_HEIGHT/2, 30, '#ff0000', 10);
          onGameOver(currentScoreMeters);
        }
      }
      if (obs.x + obs.width < -150) obstacles.current.splice(idx, 1);
    });

    powerUps.current.forEach((pu, idx) => {
      pu.x -= effectiveSpeed;
      if (30 + PLAYER_WIDTH > pu.x && 30 < pu.x + pu.width &&
          playerY.current + PLAYER_HEIGHT > pu.y && playerY.current < pu.y + pu.height) {
        audioService.playCollect();
        spawnParticles(pu.x, pu.y, 20, '#00ffaa');
        isInvisible.current = true;
        invisibilityStart.current = performance.now();
        if (invisibilityTimer.current) clearTimeout(invisibilityTimer.current);
        invisibilityTimer.current = setTimeout(() => { isInvisible.current = false; invisibilityStart.current = 0; }, POWERUP_DURATION);
        powerUps.current.splice(idx, 1);
      }
      if (pu.x + pu.width < -50) powerUps.current.splice(idx, 1);
    });

    frameCount.current++;
  };

  const drawPlayer = (ctx: CanvasRenderingContext2D, x: number, y: number, color: string, alpha: number, scale = 1) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = color;
    ctx.shadowBlur = 15;

    const squash = 1 + Math.abs(playerVy.current) * 0.01;
    const stretch = 1 / squash;

    ctx.translate(x + PLAYER_WIDTH/2, y + PLAYER_HEIGHT/2);
    if (gravityDir.current === -1) ctx.scale(1, -1);
    ctx.scale(scale * stretch, scale * squash);
    ctx.translate(-(x + PLAYER_WIDTH/2), -(y + PLAYER_HEIGHT/2));

    const hover = Math.sin(frameCount.current * 0.12) * 3;
    const bodyY = y + 22 + hover;

    // Thruster & Flame Interaction
    const thrusterX = x - 5;
    const thrusterY = bodyY + 10;
    ctx.fillStyle = '#444';
    ctx.fillRect(thrusterX, thrusterY, 10, 8); // Metallic nozzle

    // Dynamic Flame
    const isAccelerating = Math.abs(playerVy.current) > 2 || isDashing.current;
    if (isAccelerating || frameCount.current % 3 !== 0) {
        const flameLength = isDashing.current ? 35 : (isAccelerating ? 25 : 12);
        const fGrad = ctx.createLinearGradient(thrusterX, thrusterY + 4, thrusterX - flameLength, thrusterY + 4);
        fGrad.addColorStop(0, '#ffff00');
        fGrad.addColorStop(0.5, '#ff5500');
        fGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.moveTo(thrusterX, thrusterY);
        ctx.lineTo(thrusterX - flameLength - Math.random() * 5, thrusterY + 4);
        ctx.lineTo(thrusterX, thrusterY + 8);
        ctx.fill();
        
        // Embers
        if (Math.random() > 0.5) {
            spawnParticles(thrusterX - 5, thrusterY + 4, 1, '#ffaa00', 2);
        }
    }

    if (selectedSkin === 'MAGMA') {
        ctx.fillStyle = color;
        ctx.fillRect(x + 2, y + 2, PLAYER_WIDTH - 4, 16);
        ctx.fillRect(x + 4, bodyY, PLAYER_WIDTH - 8, 22);
    } else if (selectedSkin === 'PHANTOM') {
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.moveTo(x + PLAYER_WIDTH/2, y); ctx.lineTo(x + PLAYER_WIDTH - 2, y + 18); ctx.lineTo(x + 2, y + 18); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x + 6, bodyY); ctx.lineTo(x + PLAYER_WIDTH - 6, bodyY); ctx.lineTo(x + PLAYER_WIDTH/2, bodyY + 24); ctx.closePath(); ctx.fill();
    } else {
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.roundRect(x + 2, y, PLAYER_WIDTH - 4, 18, 8); ctx.fill();
        ctx.beginPath(); ctx.roundRect(x + 4, bodyY, PLAYER_WIDTH - 8, 22, 12); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.fillRect(x + 8, y + 6, 4, 4); ctx.fillRect(x + PLAYER_WIDTH - 12, y + 6, 4, 4);
    }
    ctx.restore();
  };

  const drawFinalCore = (ctx: CanvasRenderingContext2D, x: number) => {
    ctx.save();
    ctx.translate(x, 0);
    const grad = ctx.createLinearGradient(0, 0, 150, 0);
    grad.addColorStop(0, 'rgba(0, 243, 255, 0.1)');
    grad.addColorStop(0.5, 'rgba(0, 243, 255, 0.4)');
    grad.addColorStop(1, 'rgba(0, 243, 255, 0.1)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 150, CANVAS_HEIGHT);
    const orbY = 180 + Math.sin(frameCount.current * 0.05) * 20;
    const glow = ctx.createRadialGradient(75, orbY, 0, 75, orbY, 80);
    glow.addColorStop(0, '#fff');
    glow.addColorStop(0.3, '#00f3ff');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(75, orbY, 80, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  const draw = (ctx: CanvasRenderingContext2D) => {
    ctx.save();
    if (screenShake.current > 0) {
        ctx.translate((Math.random() - 0.5) * screenShake.current, (Math.random() - 0.5) * screenShake.current);
    }

    const currentScoreMeters = Math.floor(score.current / 10);
    const isUpsideDown = activePhase === 7 && currentScoreMeters >= 200;
    const isGravityMode = activePhase === 8 && currentScoreMeters >= 400;

    if (isUpsideDown) { ctx.translate(0, CANVAS_HEIGHT); ctx.scale(1, -1); }

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    // Grid
    ctx.strokeStyle = isGravityMode ? '#301010' : '#101020';
    ctx.lineWidth = 1;
    const gridOffset = (frameCount.current * currentSpeed.current) % 100;
    for (let x = -gridOffset; x < CANVAS_WIDTH + 100; x += 100) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - 120, CANVAS_HEIGHT); ctx.stroke();
    }

    if (finalSequenceTriggered.current) drawFinalCore(ctx, finalCoreX.current);

    // Ground & Ceiling
    ctx.strokeStyle = isGravityMode ? '#ff0055' : (isInvisible.current ? '#fff' : '#00f3ff');
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, GROUND_Y); ctx.lineTo(CANVAS_WIDTH, GROUND_Y); ctx.stroke();
    if (activePhase >= 7) { ctx.beginPath(); ctx.moveTo(0, 50); ctx.lineTo(CANVAS_WIDTH, 50); ctx.stroke(); }

    particles.current.forEach(p => {
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
        ctx.restore();
    });

    powerUps.current.forEach(pu => {
      ctx.save();
      const p = Math.sin(frameCount.current * 0.15) * 4;
      ctx.fillStyle = '#00ffaa';
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#00ffaa';
      ctx.beginPath(); ctx.arc(pu.x + pu.width/2, pu.y + pu.height/2, (pu.width/2) + p, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    obstacles.current.forEach(obs => {
      ctx.save();
      let color = '#ff00ff';
      if (obs.type === 'BUGGY_CODE') color = '#ff5533';
      if (obs.type === 'DATA_WAVE') color = '#00ffaa';
      ctx.fillStyle = color;
      ctx.shadowBlur = 12;
      ctx.shadowColor = color;
      const jitterY = obs.type === 'LOGIC_GATE' ? (obs.offsetY || 0) : 0;
      ctx.beginPath(); ctx.roundRect(obs.x, obs.y + jitterY, obs.width, obs.height, 4); ctx.fill();
      ctx.restore();
    });

    // Invisibility Timer Bar (Re-implemented)
    if (isInvisible.current && invisibilityStart.current > 0) {
      const elapsed = performance.now() - invisibilityStart.current;
      const remaining = Math.max(0, POWERUP_DURATION - elapsed);
      const ratio = remaining / POWERUP_DURATION;
      
      ctx.save();
      const barX = 30;
      const barY = playerY.current - 15;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(barX, barY, PLAYER_WIDTH, 5);
      ctx.fillStyle = '#00ffaa';
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#00ffaa';
      ctx.fillRect(barX, barY, PLAYER_WIDTH * ratio, 5);
      
      ctx.fillStyle = 'white';
      ctx.font = 'bold 10px Orbitron';
      ctx.textAlign = 'center';
      ctx.fillText(`${(remaining/1000).toFixed(1)}s`, barX + PLAYER_WIDTH/2, barY - 5);
      ctx.restore();
    }

    const pAlpha = isInvisible.current ? (0.3 + Math.abs(Math.sin(frameCount.current * 0.2)) * 0.4) : 1;
    let pColor = activePhase >= GamePhase.PHASE_6 ? '#ff00ff' : '#00f3ff';
    if (selectedSkin === 'MAGMA') pColor = '#ff3c00';
    if (selectedSkin === 'PHANTOM') pColor = '#c800ff';
    
    // Player
    if (endingCinematicStep.current < 2) {
        if (isDashing.current) {
           for(let i = 0; i < 3; i++) drawPlayer(ctx, 30 - (i * 15), playerY.current, i === 0 ? '#ff0000' : i === 1 ? '#00ff00' : '#0000ff', 0.2, 1 + (i * 0.05));
           ctx.save();
           ctx.translate(30 + PLAYER_WIDTH/2, playerY.current + PLAYER_HEIGHT/2);
           ctx.scale(1.8, 0.6);
           ctx.translate(-(30 + PLAYER_WIDTH/2), -(playerY.current + PLAYER_HEIGHT/2));
           drawPlayer(ctx, 30, playerY.current, '#fff', 0.8, 1);
           ctx.restore();
        } else {
           drawPlayer(ctx, 30, playerY.current, pColor, pAlpha, 1);
        }
    }

    // Victory Message Overlay
    if (endingCinematicStep.current === 2) {
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        
        ctx.fillStyle = '#fff';
        ctx.font = '900 32px Orbitron';
        ctx.textAlign = 'center';
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#00f3ff';
        ctx.fillText("Astheryum espera por vocês", CANVAS_WIDTH/2, CANVAS_HEIGHT/2 - 20);
        ctx.fillText("do outro lado da galáxia", CANVAS_WIDTH/2, CANVAS_HEIGHT/2 + 20);
        
        ctx.font = 'bold 14px Orbitron';
        ctx.fillStyle = '#00f3ff';
        ctx.fillText("CYBER.BOT 2.0 EM BREVE", CANVAS_WIDTH/2, CANVAS_HEIGHT - 50);
        ctx.restore();
    }
    
    ctx.restore(); 
  };

  const loop = (timestamp: number) => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    update(timestamp);
    draw(ctx);
    requestRef.current = requestAnimationFrame(loop);
  };

  useEffect(() => {
    if (gameState === GameState.PLAYING) {
      resetGame();
      requestRef.current = requestAnimationFrame(loop);
    } else if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
    }
    return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, [gameState, resetGame]);

  return (
    <div className="relative w-full max-w-[800px] h-[400px] bg-[#0c0c1a] border-2 border-white/5 rounded-[40px] overflow-hidden cursor-none shadow-2xl" onClick={jump}>
      <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="block" />
    </div>
  );
};

export default GameCanvas;
