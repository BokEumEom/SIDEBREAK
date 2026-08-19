import React, { useEffect, useRef, useState } from 'react';
import { Player, VictoryEmoteId, VICTORY_EMOTES } from '../types';
import { sound } from '../audio';
import confetti from 'canvas-confetti';
import {
  Radio,
  Zap,
  Sparkles,
  Crown,
  Terminal,
  Volume2,
  Flame,
  Award,
  Send,
  MessageSquare,
} from 'lucide-react';

interface VictoryEmotesProps {
  winner: Player | null;
  localPlayer: Player | null;
  className?: string;
  isCompact?: boolean;
}

interface FloatingTextPop {
  id: string;
  text: string;
  color: string;
  createdAt: number;
  xOffset: number;
  rotation: number;
}

const PRESET_TAUNTS = [
  'GG WP! 🏆',
  '👑 UNSTOPPABLE!',
  '⚡ TOO FAST FOR YOU!',
  '💥 BOOM! FLAWLESS!',
  '🛡️ 100% SKILL!',
  '🚀 OVERCLOCKED!',
];

export const VictoryEmotes: React.FC<VictoryEmotesProps> = ({
  winner,
  localPlayer,
  className = '',
}) => {
  const [activeEmote, setActiveEmote] = useState<VictoryEmoteId | null>(null);
  const [cooldowns, setCooldowns] = useState<Record<VictoryEmoteId, number>>({
    laser_fireworks: 0,
    crown_ascension: 0,
    hologram_dance: 0,
    supernova_burst: 0,
    confetti_storm: 0,
    logo_flash: 0,
    matrix_cascade: 0,
  });
  const [activeMessage, setActiveMessage] = useState<string | null>(null);
  const [customText, setCustomText] = useState('');
  const [textPops, setTextPops] = useState<FloatingTextPop[]>([]);

  const timerRef = useRef<number | null>(null);
  const animCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isLocalWinner = Boolean(winner && localPlayer && winner.id === localPlayer.id);
  const winnerColor = winner?.color || '#00F5FF';
  const winnerName = winner?.name || 'CHAMPION';

  // Cooldown countdown tick
  useEffect(() => {
    const interval = window.setInterval(() => {
      setCooldowns((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const key of Object.keys(next) as VictoryEmoteId[]) {
          if (next[key] > 0) {
            next[key] = Math.max(0, next[key] - 0.1);
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 100);
    return () => clearInterval(interval);
  }, []);

  // Text pops expiration cleanup
  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = Date.now();
      setTextPops((prev) => prev.filter((p) => now - p.createdAt < 3600));
    }, 400);
    return () => clearInterval(interval);
  }, []);

  // Trigger floating text pop above avatar
  const triggerTextPop = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    sound.playTextPop();

    const newPop: FloatingTextPop = {
      id: 'pop_' + Math.random().toString(36).substring(2, 8),
      text: trimmed,
      color: winnerColor,
      createdAt: Date.now(),
      xOffset: (Math.random() - 0.5) * 36,
      rotation: (Math.random() - 0.5) * 8,
    };

    setTextPops((prev) => [...prev.slice(-3), newPop]);

    // Burst sparkling mini-confetti around avatar
    confetti({
      particleCount: 18,
      spread: 45,
      startVelocity: 25,
      origin: { y: 0.55 },
      colors: [winnerColor, '#FFD700', '#FFFFFF', '#FF007F'],
    });
  };

  const handleCustomTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customText.trim()) return;
    triggerTextPop(customText);
    setCustomText('');
  };

  const triggerEmote = (emoteId: VictoryEmoteId) => {
    if (cooldowns[emoteId] > 0) return;

    setActiveEmote(emoteId);
    setCooldowns((prev) => ({ ...prev, [emoteId]: 3.5 })); // 3.5s cooldown
    sound.playVictoryEmote(emoteId);

    const emoteConfig = VICTORY_EMOTES[emoteId];
    setActiveMessage(`${winnerName}: ${emoteConfig.name.toUpperCase()}!`);

    // Dynamic celebratory confetti fireworks
    if (
      emoteId === 'laser_fireworks' ||
      emoteId === 'confetti_storm' ||
      emoteId === 'supernova_burst' ||
      emoteId === 'crown_ascension'
    ) {
      confetti({
        particleCount: emoteId === 'laser_fireworks' || emoteId === 'confetti_storm' ? 65 : 40,
        spread: 90,
        origin: { y: 0.55 },
        colors: [winnerColor, emoteConfig.color, '#FFD700', '#FFFFFF', '#FF007F', '#39FF14'],
      });
    }

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    // Emote duration: 4.5 seconds
    timerRef.current = window.setTimeout(() => {
      setActiveEmote(null);
      setActiveMessage(null);
    }, 4500);
  };

  const triggerInstantFireworks = () => {
    sound.playVictoryEmote('laser_fireworks');
    confetti({
      particleCount: 50,
      spread: 80,
      origin: { y: 0.5 },
      colors: [winnerColor, '#39FF14', '#FFD700', '#FF007F', '#00F5FF'],
    });
    triggerTextPop('🎆 FIREWORKS! 🎆');
  };

  // Keyboard shortcuts (Keys 1-7)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      switch (e.key) {
        case '1':
          triggerEmote('laser_fireworks');
          break;
        case '2':
          triggerEmote('crown_ascension');
          break;
        case '3':
          triggerEmote('hologram_dance');
          break;
        case '4':
          triggerEmote('supernova_burst');
          break;
        case '5':
          triggerEmote('confetti_storm');
          break;
        case '6':
          triggerEmote('logo_flash');
          break;
        case '7':
          triggerEmote('matrix_cascade');
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cooldowns, winner, localPlayer]);

  // Canvas visual effects loop
  useEffect(() => {
    if (!activeEmote) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    const canvas = animCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const startTime = Date.now();

    // Procedural firework rockets state for fireworks emote
    const fireworkRockets: Array<{
      x: number;
      y: number;
      targetY: number;
      vy: number;
      color: string;
      trail: Array<{ x: number; y: number; alpha: number }>;
      exploded: boolean;
      sparks: Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>;
    }> = [];

    const render = () => {
      const now = Date.now();
      const elapsed = (now - startTime) / 1000;
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;

      ctx.clearRect(0, 0, w, h);

      if (activeEmote === 'laser_fireworks') {
        // --- 1. LASER FIREWORKS & PYROTECHNICS FINALE ---
        // Spawn rockets periodically
        if (Math.random() < 0.12 && fireworkRockets.length < 5) {
          const rx = cx + (Math.random() - 0.5) * (w * 0.7);
          const fColors = ['#39FF14', '#00F5FF', '#FF007F', '#FFD700', '#FF5722'];
          fireworkRockets.push({
            x: rx,
            y: h + 10,
            targetY: 30 + Math.random() * (h * 0.45),
            vy: -(220 + Math.random() * 90),
            color: fColors[Math.floor(Math.random() * fColors.length)],
            trail: [],
            exploded: false,
            sparks: [],
          });
        }

        // Draw and update rockets
        for (let i = fireworkRockets.length - 1; i >= 0; i--) {
          const rk = fireworkRockets[i];
          if (!rk.exploded) {
            rk.y += rk.vy * 0.016;
            rk.trail.push({ x: rk.x, y: rk.y, alpha: 1.0 });

            // Draw rocket head & spark trail
            ctx.save();
            ctx.fillStyle = '#FFFFFF';
            ctx.shadowColor = rk.color;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(rk.x, rk.y, 2.5, 0, Math.PI * 2);
            ctx.fill();

            for (const pt of rk.trail) {
              pt.alpha -= 0.04;
              if (pt.alpha > 0) {
                ctx.fillStyle = rk.color;
                ctx.globalAlpha = pt.alpha * 0.7;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, 1.8 * pt.alpha, 0, Math.PI * 2);
                ctx.fill();
              }
            }
            ctx.restore();

            if (rk.y <= rk.targetY) {
              rk.exploded = true;
              const sparkCount = 28;
              for (let s = 0; s < sparkCount; s++) {
                const sAngle = (s / sparkCount) * Math.PI * 2 + Math.random() * 0.2;
                const sSpeed = 40 + Math.random() * 85;
                rk.sparks.push({
                  x: rk.x,
                  y: rk.y,
                  vx: Math.cos(sAngle) * sSpeed,
                  vy: Math.sin(sAngle) * sSpeed,
                  life: 1.0,
                  color: rk.color,
                });
              }
            }
          } else {
            // Draw explosion sparks
            let alive = false;
            for (const sp of rk.sparks) {
              sp.x += sp.vx * 0.016;
              sp.y += sp.vy * 0.016 + 25 * 0.016; // gravity
              sp.life -= 0.024;
              if (sp.life > 0) {
                alive = true;
                ctx.save();
                ctx.fillStyle = sp.color;
                ctx.globalAlpha = Math.max(0, sp.life);
                ctx.shadowColor = sp.color;
                ctx.shadowBlur = 6;
                ctx.beginPath();
                ctx.arc(sp.x, sp.y, Math.max(0.5, 2.2 * sp.life), 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              }
            }
            if (!alive) {
              fireworkRockets.splice(i, 1);
            }
          }
        }

        // Criss-crossing laser searchlights
        const corners = [
          { x: 0, y: 0 },
          { x: w, y: 0 },
          { x: 0, y: h },
          { x: w, y: h },
        ];
        corners.forEach((c, idx) => {
          const sweep = Math.sin(elapsed * 5 + idx * 1.5) * 110;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(c.x, c.y);
          ctx.lineTo(cx + sweep, cy - sweep * 0.4);
          ctx.strokeStyle = idx % 2 === 0 ? '#39FF14' : winnerColor;
          ctx.lineWidth = 3 + Math.sin(elapsed * 10 + idx) * 1.5;
          ctx.shadowColor = ctx.strokeStyle;
          ctx.shadowBlur = 12;
          ctx.stroke();
          ctx.restore();
        });

      } else if (activeEmote === 'crown_ascension') {
        // --- 2. CROWN ASCENSION ---
        // Heavenly Light Pillar
        const beamGrad = ctx.createLinearGradient(cx - 80, 0, cx + 80, 0);
        beamGrad.addColorStop(0, 'rgba(255, 184, 0, 0)');
        beamGrad.addColorStop(0.5, 'rgba(255, 234, 0, 0.35)');
        beamGrad.addColorStop(1, 'rgba(255, 184, 0, 0)');

        ctx.save();
        ctx.fillStyle = beamGrad;
        ctx.fillRect(cx - 90, 0, 180, h);
        ctx.restore();

        // Rising Golden Stardust
        for (let i = 0; i < 22; i++) {
          const px = cx - 75 + ((i * 37 + elapsed * 45) % 150);
          const py = ((h - (elapsed * 90 + i * 25)) % h + h) % h;
          const sparkSize = 2 + Math.sin(elapsed * 6 + i) * 1.5;
          ctx.save();
          ctx.beginPath();
          ctx.arc(px, py, Math.max(0.5, sparkSize), 0, Math.PI * 2);
          ctx.fillStyle = '#FFD700';
          ctx.shadowColor = '#FFF';
          ctx.shadowBlur = 8;
          ctx.globalAlpha = 0.8;
          ctx.fill();
          ctx.restore();
        }

        // Descending Giant Golden Crown
        const crownTargetY = cy - 25;
        const crownY = Math.min(crownTargetY, -40 + elapsed * 200) + Math.sin(elapsed * 4) * 5;
        const crownGlow = 0.85 + Math.sin(elapsed * 8) * 0.15;

        ctx.save();
        ctx.translate(cx, crownY);
        ctx.strokeStyle = '#FFB800';
        ctx.fillStyle = 'rgba(255, 215, 0, 0.25)';
        ctx.lineWidth = 3.5;
        ctx.shadowColor = '#FFD700';
        ctx.shadowBlur = 24 * crownGlow;

        ctx.beginPath();
        ctx.moveTo(-45, 22);
        ctx.lineTo(-45, -8);
        ctx.lineTo(-22, 5);
        ctx.lineTo(0, -26);
        ctx.lineTo(22, 5);
        ctx.lineTo(45, -8);
        ctx.lineTo(45, 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Jewels on Crown tips
        const tips = [
          { x: -45, y: -8 },
          { x: 0, y: -26 },
          { x: 45, y: -8 },
        ];
        tips.forEach((pt) => {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
          ctx.fillStyle = winnerColor;
          ctx.shadowColor = '#FFFFFF';
          ctx.shadowBlur = 10;
          ctx.fill();
        });

        // Halo Ring
        ctx.beginPath();
        ctx.ellipse(0, 28, 58, 14, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

      } else if (activeEmote === 'hologram_dance') {
        // --- 3. HOLOGRAM DANCE ---
        const bounce = Math.sin(elapsed * 12) * 10;
        const legSwing = Math.sin(elapsed * 12) * 16;
        const armWave = Math.cos(elapsed * 12) * 20;

        // Expanding disco rings
        for (let r = 0; r < 3; r++) {
          const ringRadius = ((elapsed * 100 + r * 50) % 160) + 15;
          const ringAlpha = Math.max(0, 1 - ringRadius / 160) * 0.45;
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(cx, cy + 75, ringRadius, ringRadius * 0.35, 0, 0, Math.PI * 2);
          ctx.strokeStyle = r % 2 === 0 ? winnerColor : '#FF007F';
          ctx.lineWidth = 2;
          ctx.globalAlpha = ringAlpha;
          ctx.shadowColor = winnerColor;
          ctx.shadowBlur = 10;
          ctx.stroke();
          ctx.restore();
        }

        // Chromatic aberration passes
        const passes = [
          { color: '#00F5FF', ox: -3, oy: 0, alpha: 0.6 },
          { color: '#FF007F', ox: 3, oy: 0, alpha: 0.6 },
          { color: '#FFFFFF', ox: 0, oy: 0, alpha: 0.95 },
        ];

        passes.forEach((p) => {
          ctx.save();
          ctx.translate(cx + p.ox, cy + p.oy + bounce);
          ctx.strokeStyle = p.color;
          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.alpha;
          ctx.lineWidth = 3.5;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.shadowColor = winnerColor;
          ctx.shadowBlur = 12;

          // Head & Visor
          ctx.beginPath();
          ctx.arc(0, -45, 12, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#050505';
          ctx.fillRect(-7, -48, 14, 4);

          // Torso
          ctx.beginPath();
          ctx.moveTo(0, -32);
          ctx.lineTo(0, 12);
          ctx.stroke();

          // Arms
          ctx.beginPath();
          ctx.moveTo(0, -22);
          ctx.lineTo(-22, -18 - armWave * 0.5);
          ctx.lineTo(-34, -40 + armWave);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(0, -22);
          ctx.lineTo(22, -18 + armWave * 0.5);
          ctx.lineTo(34, -40 - armWave);
          ctx.stroke();

          // Legs
          ctx.beginPath();
          ctx.moveTo(0, 12);
          ctx.lineTo(-16, 42 - legSwing * 0.5);
          ctx.lineTo(-22 + legSwing, 70);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(0, 12);
          ctx.lineTo(16, 42 + legSwing * 0.5);
          ctx.lineTo(22 - legSwing, 70);
          ctx.stroke();
          ctx.restore();
        });

      } else if (activeEmote === 'supernova_burst') {
        // --- 4. SUPERNOVA BURST ---
        const pulse = Math.sin(elapsed * 10) * 0.15 + 0.85;
        const blastRadius = Math.min(180, (elapsed * 140) % 220);
        const blastAlpha = Math.max(0, 1 - blastRadius / 220);

        // Core Solar Glow
        const sunGrad = ctx.createRadialGradient(cx, cy, 5, cx, cy, 70 * pulse);
        sunGrad.addColorStop(0, '#FFFFFF');
        sunGrad.addColorStop(0.2, '#FFE082');
        sunGrad.addColorStop(0.6, '#FF5722');
        sunGrad.addColorStop(1, 'rgba(255, 87, 34, 0)');

        ctx.save();
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, 70 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Expanding Plasma Shockwave
        ctx.strokeStyle = '#FF7043';
        ctx.lineWidth = 4;
        ctx.globalAlpha = blastAlpha * 0.9;
        ctx.shadowColor = '#FF5722';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(cx, cy, blastRadius, 0, Math.PI * 2);
        ctx.stroke();

        // High-speed Prominence Flares
        for (let f = 0; f < 10; f++) {
          const fAngle = (f * Math.PI * 2) / 10 + elapsed * 2.5;
          const flareLen = 45 + Math.sin(elapsed * 12 + f) * 35;
          const px = cx + Math.cos(fAngle) * flareLen;
          const py = cy + Math.sin(fAngle) * flareLen;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(px, py);
          ctx.strokeStyle = f % 2 === 0 ? '#FFE57F' : '#FF3D00';
          ctx.lineWidth = 2.5;
          ctx.globalAlpha = 0.75;
          ctx.stroke();
        }
        ctx.restore();

      } else if (activeEmote === 'confetti_storm') {
        // --- 5. CONFETTI STORM ---
        const numPieces = 45;
        const colors = ['#E040FB', '#00F5FF', '#FFEB3B', '#39FF14', '#FF4081', '#FFFFFF'];

        ctx.save();
        for (let c = 0; c < numPieces; c++) {
          const seed = c * 137.5;
          const px = (cx + Math.sin(seed + elapsed * 2) * 220 + w) % w;
          const py = (elapsed * (110 + (c % 5) * 30) + seed) % (h + 40) - 20;
          const rot = elapsed * 4 + seed;
          const size = 5 + (c % 4) * 2;
          const clr = colors[c % colors.length];

          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(rot);
          ctx.fillStyle = clr;
          ctx.shadowColor = clr;
          ctx.shadowBlur = 4;
          if (c % 3 === 0) {
            ctx.fillRect(-size / 2, -size / 4, size, size / 2);
          } else if (c % 3 === 1) {
            ctx.beginPath();
            ctx.arc(0, 0, size / 2.5, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Star
            ctx.beginPath();
            ctx.moveTo(0, -size / 2);
            ctx.lineTo(size / 3, 0);
            ctx.lineTo(0, size / 2);
            ctx.lineTo(-size / 3, 0);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
        ctx.restore();

      } else if (activeEmote === 'logo_flash') {
        // --- 6. LOGO / CREST FLASH ---
        const scale = Math.min(1.0, elapsed * 3);
        const pulse = 1.0 + Math.sin(elapsed * 10) * 0.06;
        const rot = elapsed * 0.8;

        // Rotating Cyber Crest Star Geometry
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale * pulse, scale * pulse);
        ctx.rotate(rot);

        const points = 8;
        ctx.beginPath();
        for (let p = 0; p < points * 2; p++) {
          const a = (p * Math.PI) / points;
          const rad = p % 2 === 0 ? 80 : 42;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (p === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = '#FF007F';
        ctx.lineWidth = 3;
        ctx.fillStyle = 'rgba(255, 0, 127, 0.15)';
        ctx.shadowColor = '#FF007F';
        ctx.shadowBlur = 20;
        ctx.fill();
        ctx.stroke();

        // Inner reverse-spinning octagon
        ctx.rotate(-rot * 2);
        ctx.beginPath();
        for (let p = 0; p < 8; p++) {
          const a = (p * Math.PI) / 4;
          const px = Math.cos(a) * 32;
          const py = Math.sin(a) * 32;
          if (p === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = winnerColor;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = winnerColor;
        ctx.shadowBlur = 12;
        ctx.stroke();
        ctx.restore();

      } else if (activeEmote === 'matrix_cascade') {
        // --- 7. MATRIX RAIN ---
        const glyphs = '01アイウエオカキクケコサシスセソタチツテト101010XY#@$%=+';
        const cols = 22;
        const colWidth = w / cols;

        ctx.save();
        ctx.font = '11px monospace';
        ctx.textAlign = 'center';

        for (let c = 0; c < cols; c++) {
          const colX = c * colWidth + colWidth / 2;
          const speed = 120 + ((c * 17) % 60);
          const dropY = (elapsed * speed + c * 40) % (h + 80) - 40;

          for (let row = 0; row < 10; row++) {
            const gy = dropY - row * 14;
            if (gy < 0 || gy > h) continue;
            const charIdx = (c * 7 + row * 3 + Math.floor(elapsed * 10)) % glyphs.length;
            const char = glyphs[charIdx];
            const alpha = Math.max(0, 1 - row / 10);

            ctx.fillStyle = row === 0 ? '#FFFFFF' : '#00FFA3';
            ctx.globalAlpha = alpha * 0.85;
            ctx.shadowColor = '#00FFA3';
            ctx.shadowBlur = row === 0 ? 8 : 2;
            ctx.fillText(char, colX, gy);
          }
        }
        ctx.restore();

        // 3D Revolving Globe
        const radius = 50;
        const rotY = elapsed * 2;
        const rotX = elapsed * 1.2;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = '#00FFA3';
        ctx.lineWidth = 1.5;
        ctx.shadowColor = '#00FFA3';
        ctx.shadowBlur = 12;

        for (let a = 0; a < Math.PI; a += Math.PI / 4) {
          ctx.beginPath();
          ctx.ellipse(0, 0, Math.abs(Math.cos(rotY + a)) * radius, radius, rotX, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [activeEmote, winnerColor]);

  const emoteList = Object.values(VICTORY_EMOTES);

  const getEmoteIcon = (iconName: string) => {
    switch (iconName) {
      case 'Sparkles':
        return <Sparkles className="w-4 h-4" />;
      case 'Crown':
        return <Crown className="w-4 h-4" />;
      case 'Radio':
        return <Radio className="w-4 h-4" />;
      case 'Flame':
        return <Flame className="w-4 h-4" />;
      case 'Award':
        return <Award className="w-4 h-4" />;
      case 'Zap':
        return <Zap className="w-4 h-4" />;
      case 'Terminal':
        return <Terminal className="w-4 h-4" />;
      default:
        return <Sparkles className="w-4 h-4" />;
    }
  };

  return (
    <div className={`w-full flex flex-col items-center select-none ${className}`}>
      {/* 1. Winner Avatar Card with Live Floating Text Pops & Crown Podium */}
      <div className="relative w-full bg-gradient-to-b from-white/[0.07] to-white/[0.02] border border-white/15 rounded-3xl p-3 sm:p-4 mb-3 flex flex-col items-center overflow-hidden shadow-inner">
        {/* Floating Text Pops Overlay */}
        <div className="absolute inset-x-0 top-0 h-28 pointer-events-none z-30 flex flex-col items-center justify-end pb-2">
          {textPops.map((pop) => {
            const age = (Date.now() - pop.createdAt) / 1000;
            const progress = Math.min(1.0, age / 3.2);
            const translateY = -progress * 65;
            const opacity = progress > 0.7 ? Math.max(0, (1 - progress) / 0.3) : 1;
            const scale = progress < 0.2 ? 0.6 + (progress / 0.2) * 0.45 : 1.05 - progress * 0.05;

            return (
              <div
                key={pop.id}
                className="absolute transition-transform will-change-transform"
                style={{
                  transform: `translate(${pop.xOffset}px, ${translateY}px) scale(${scale}) rotate(${pop.rotation}deg)`,
                  opacity: opacity,
                }}
              >
                <div
                  className="px-3.5 py-1.5 rounded-2xl bg-black/90 backdrop-blur-md border-2 font-mono font-black text-xs sm:text-sm text-white shadow-[0_0_20px_rgba(0,0,0,0.8)] flex items-center gap-1.5"
                  style={{
                    borderColor: pop.color,
                    boxShadow: `0 0 15px ${pop.color}66, 0 4px 12px rgba(0,0,0,0.7)`,
                  }}
                >
                  <Sparkles className="w-3.5 h-3.5 text-yellow-300 animate-pulse" />
                  <span className="tracking-wide">{pop.text}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Winner Avatar Representation */}
        <div className="relative mt-5 mb-2 flex flex-col items-center">
          {/* Pulsing Aura Halo */}
          <div
            className="absolute -inset-4 rounded-full blur-xl opacity-40 animate-pulse pointer-events-none"
            style={{ backgroundColor: winnerColor }}
          />

          {/* Crown on top of avatar */}
          <div className="relative -mb-3 z-20 animate-bounce">
            <Crown className="w-7 h-7 text-yellow-400 drop-shadow-[0_0_10px_rgba(255,215,0,0.8)]" />
          </div>

          {/* Player Paddle / Avatar Disc */}
          <div
            className="relative z-10 w-16 h-16 sm:w-18 sm:h-18 rounded-2xl bg-black border-2 flex items-center justify-center shadow-2xl transition-transform hover:scale-105"
            style={{
              borderColor: winnerColor,
              boxShadow: `0 0 25px ${winnerColor}55`,
            }}
          >
            {/* Paddle bar graphic */}
            <div
              className="w-10 h-3 rounded-full shadow-[0_0_10px_currentColor]"
              style={{ backgroundColor: winnerColor, color: winnerColor }}
            />
          </div>

          {/* Winner Name & Title Badge */}
          <div className="mt-2.5 flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-md">
            <span
              className="w-2.5 h-2.5 rounded-full shadow-[0_0_8px_currentColor]"
              style={{ backgroundColor: winnerColor, color: winnerColor }}
            />
            <span className="text-xs font-mono font-black text-white uppercase tracking-wider">
              {winnerName}
            </span>
            <span className="text-[10px] font-mono text-yellow-400 font-bold tracking-widest">
              ★ CHAMPION
            </span>
          </div>
        </div>

        {/* Quick Instant Fireworks Launcher Button */}
        <button
          id="victory-instant-fireworks-btn"
          type="button"
          onClick={triggerInstantFireworks}
          className="mt-1 px-4 py-1.5 rounded-xl bg-gradient-to-r from-yellow-400/20 via-pink-500/20 to-cyan-400/20 hover:from-yellow-400/30 hover:via-pink-500/30 hover:to-cyan-400/30 border border-white/20 hover:border-yellow-400/50 text-white font-mono text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-sm hover:scale-[1.02] active:scale-95"
        >
          <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
          <span>🎆 Launch Celebratory Fireworks</span>
        </button>
      </div>

      {/* 2. Active Victory Emote Visual Stage Canvas */}
      {activeEmote && (
        <div className="relative w-full h-44 sm:h-52 mb-3 rounded-2xl overflow-hidden bg-black/75 border border-white/20 shadow-[0_0_30px_rgba(0,0,0,0.8)] flex items-center justify-center animate-fade-in">
          {/* Background Ambient Glow */}
          <div
            className="absolute inset-0 opacity-25 filter blur-2xl pointer-events-none transition-all duration-500"
            style={{ backgroundColor: VICTORY_EMOTES[activeEmote].color }}
          />

          <canvas
            ref={animCanvasRef}
            width={520}
            height={208}
            className="relative z-10 w-full h-full object-contain pointer-events-none"
          />

          {/* Emote Floating Ribbon Banner */}
          <div className="absolute top-2.5 inset-x-3 z-20 flex items-center justify-between pointer-events-none">
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-black/85 backdrop-blur-md border border-white/20 shadow-lg font-mono text-[11px] font-bold text-white">
              <span
                className="w-2 h-2 rounded-full animate-ping"
                style={{ backgroundColor: VICTORY_EMOTES[activeEmote].color }}
              />
              <span style={{ color: VICTORY_EMOTES[activeEmote].color }}>
                {VICTORY_EMOTES[activeEmote].name.toUpperCase()}
              </span>
              <span className="text-white/40">•</span>
              <span className="text-white/80">{VICTORY_EMOTES[activeEmote].subtitle}</span>
            </div>

            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/10 font-mono text-[10px] text-white/70">
              <Volume2 className="w-3 h-3 text-cyan-400 animate-pulse" />
              <span>SFX ACTIVE</span>
            </div>
          </div>

          {/* Emote Active Subtitle Footer */}
          {activeMessage && (
            <div className="absolute bottom-2.5 inset-x-3 z-20 text-center pointer-events-none">
              <span className="px-3.5 py-1 rounded-full bg-black/90 backdrop-blur-md border border-cyan-500/40 text-[11px] font-mono font-black text-cyan-300 tracking-wide shadow-md">
                {activeMessage}
              </span>
            </div>
          )}
        </div>
      )}

      {/* 3. Victory Emotes Selection Grid (Keys 1-7) */}
      <div className="w-full bg-white/[0.03] border border-white/10 rounded-2xl p-2.5 sm:p-3.5 flex flex-col gap-2.5 font-mono mb-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-yellow-400 animate-spin-slow" />
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-white/80">
              VICTORY EMOTES (HOTKEYS 1-7)
            </span>
          </div>
          <div className="text-[9px] text-white/50">
            <span>Click or Press 1-7</span>
          </div>
        </div>

        {/* 7 Emote Buttons Grid */}
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 sm:gap-2">
          {emoteList.map((emote) => {
            const isOnCooldown = cooldowns[emote.id] > 0;
            const isActive = activeEmote === emote.id;
            const cooldownSecs = Math.ceil(cooldowns[emote.id]);

            return (
              <button
                key={emote.id}
                id={`victory-emote-${emote.id}`}
                type="button"
                onClick={() => triggerEmote(emote.id)}
                disabled={isOnCooldown}
                title={`${emote.name}: ${emote.description}`}
                className={`relative group flex flex-col items-center justify-center p-2 rounded-xl border transition-all cursor-pointer select-none overflow-hidden ${
                  isActive
                    ? 'bg-white/20 border-white shadow-[0_0_20px_rgba(255,255,255,0.4)] scale-105'
                    : isOnCooldown
                    ? 'bg-white/5 border-white/5 opacity-50 cursor-not-allowed'
                    : 'bg-black/40 hover:bg-white/10 border-white/10 hover:border-white/30 hover:scale-[1.03] active:scale-95'
                }`}
                style={{
                  borderColor: isActive ? emote.color : undefined,
                  boxShadow: isActive ? `0 0 15px ${emote.glow}` : undefined,
                }}
              >
                {/* Hotkey Badge */}
                {emote.keyShortcut && (
                  <span className="absolute top-1 right-1 text-[8px] w-3 h-3 rounded bg-black/70 border border-white/20 flex items-center justify-center text-white/70 font-bold">
                    {emote.keyShortcut}
                  </span>
                )}

                {/* Emote Icon */}
                <div
                  className={`w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center mb-1 transition-transform group-hover:scale-110 ${
                    isActive ? 'animate-bounce' : ''
                  }`}
                  style={{
                    backgroundColor: `${emote.color}22`,
                    color: emote.color,
                    border: `1px solid ${emote.color}44`,
                  }}
                >
                  {getEmoteIcon(emote.icon)}
                </div>

                {/* Emote Name */}
                <span className="text-[8px] sm:text-[9px] font-bold text-white tracking-tight truncate w-full text-center">
                  {emote.name}
                </span>

                {/* Cooldown Overlay */}
                {isOnCooldown && (
                  <div className="absolute inset-0 bg-black/80 backdrop-blur-[1px] flex items-center justify-center rounded-xl">
                    <span className="text-xs font-black text-white/90">{cooldownSecs}s</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Text Pops & Custom Victory Taunts Panel */}
      <div className="w-full bg-white/[0.03] border border-white/10 rounded-2xl p-2.5 sm:p-3 flex flex-col gap-2 font-mono">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-white/80">
              AVATAR TEXT POPS & TAUNTS
            </span>
          </div>
          <span className="text-[9px] text-white/40">Float Above Avatar</span>
        </div>

        {/* Quick Taunt Chips */}
        <div className="flex flex-wrap gap-1.5">
          {PRESET_TAUNTS.map((taunt) => (
            <button
              key={taunt}
              type="button"
              onClick={() => triggerTextPop(taunt)}
              className="px-2.5 py-1 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 hover:border-cyan-400/40 text-[10px] text-white/90 font-bold transition-all hover:scale-105 active:scale-95 cursor-pointer"
            >
              {taunt}
            </button>
          ))}
        </div>

        {/* Custom Text Pop Form */}
        <form onSubmit={handleCustomTextSubmit} className="flex items-center gap-2 mt-1">
          <input
            ref={inputRef}
            id="custom-victory-text-input"
            type="text"
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder="Type custom victory shout (e.g. CAN'T TOUCH THIS!)..."
            maxLength={32}
            className="flex-1 bg-black/60 border border-white/15 focus:border-cyan-400 rounded-xl px-3 py-1.5 text-xs text-white placeholder-white/40 outline-none transition-colors"
          />
          <button
            id="send-custom-text-pop-btn"
            type="submit"
            disabled={!customText.trim()}
            className="px-3.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed text-black font-black text-xs uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer shadow-[0_0_12px_rgba(0,245,255,0.4)]"
          >
            <Send className="w-3 h-3" />
            <span>Pop!</span>
          </button>
        </form>

        {/* Hint footer */}
        <div className="flex items-center justify-between text-[9px] text-white/40 px-1 pt-0.5">
          <span>
            {isLocalWinner
              ? '👑 You are the Champion! Celebrate with emotes & text pops!'
              : `Cheer on ${winnerName} with victory emotes & fireworks!`}
          </span>
          <span className="text-cyan-400/70">Interactive Post-Match Juice</span>
        </div>
      </div>
    </div>
  );
};
