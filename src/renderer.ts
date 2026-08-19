import {
  Player,
  Ball,
  TrapInfo,
  ArenaVertex,
  Particle,
  Point2D,
  TRAP_CONFIGS,
  TrapType,
  PowerUpInfo,
  POWERUP_CONFIGS,
  ArenaAestheticId,
  ARENA_AESTHETICS,
  SupernovaHazard,
  AestheticTransitionState,
  SpectatorCameraState,
  ChaosObstacle,
  ChaosEventState,
  GhostPaddleIndicator,
} from './types';
import { getPaddleSegment } from './physics';
import { sound } from './audio';

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let c = hex.replace('#', '');
  if (c.length === 3) c = c.split('').map((x) => x + x).join('');
  const num = parseInt(c, 16) || 0;
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function parseRgba(colorStr: string): { r: number; g: number; b: number; a: number } {
  if (!colorStr) return { r: 0, g: 0, b: 0, a: 1 };
  if (colorStr.startsWith('#')) {
    const { r, g, b } = hexToRgb(colorStr);
    return { r, g, b, a: 1 };
  }
  const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (match) {
    return {
      r: parseInt(match[1], 10),
      g: parseInt(match[2], 10),
      b: parseInt(match[3], 10),
      a: match[4] !== undefined ? parseFloat(match[4]) : 1,
    };
  }
  return { r: 0, g: 0, b: 0, a: 1 };
}

function interpolateRgba(col1: string, col2: string, t: number): string {
  const c1 = parseRgba(col1);
  const c2 = parseRgba(col2);
  const r = Math.round(c1.r + (c2.r - c1.r) * t);
  const g = Math.round(c1.g + (c2.g - c1.g) * t);
  const b = Math.round(c1.b + (c2.b - c1.b) * t);
  const a = Math.max(0, Math.min(1, c1.a + (c2.a - c1.a) * t)).toFixed(3);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  maxAlpha: number;
  life: number;
  maxLife: number;
  seed: number;
}

export interface GridImpact {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  intensity: number;
  color: string;
  speed: number;
}

interface LavaBubble {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  targetRadius: number;
  wobblePhase: number;
  wobbleSpeed: number;
  life: number;
  maxLife: number;
  isPopping: boolean;
  popProgress: number;
  color: string;
  glowColor: string;
}

interface AbyssalBubble {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  wobblePhase: number;
  wobbleSpeed: number;
  alpha: number;
  depth: number;
}

interface ScrollingStar {
  x: number;
  y: number;
  size: number;
  alpha: number;
  twinkleSpeed: number;
  phase: number;
  speed: number;
  color: string;
  layer: number;
}

interface ShootingStreak {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  life: number;
  maxLife: number;
  color: string;
  width: number;
}

interface CircuitNode {
  x: number;
  y: number;
  neighbors: number[];
  pulseTimer: number;
  pulseActive: boolean;
  size: number;
}

interface CircuitPacket {
  fromIdx: number;
  toIdx: number;
  progress: number;
  speed: number;
  color: string;
  trail: { x: number; y: number }[];
}

interface GlitchRuneStream {
  x: number;
  y: number;
  speed: number;
  chars: string[];
  charY: number[];
  lastChange: number;
  color: string;
  alpha: number;
}

interface BioluminescentJellyfish {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  bellPhase: number;
  bellSpeed: number;
  tentacles: number;
  color: string;
  glow: string;
  alpha: number;
}

export class GameRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private gridOffset: number = 0;
  private pulsePhase: number = 0;
  private cameraShake: { x: number; y: number; trauma: number } = { x: 0, y: 0, trauma: 0 };
  private ambientParticles: AmbientParticle[] = [];
  private gridImpacts: GridImpact[] = [];
  private currentAesthetic: ArenaAestheticId = 'cybergrid';
  private glitchTime: number = 0;
  private transitionState: AestheticTransitionState | null = null;
  private transitionWarpParticles: Particle[] = [];
  private floorPatternCanvases: Map<ArenaAestheticId, HTMLCanvasElement> = new Map();
  private floorPatterns: Map<ArenaAestheticId, CanvasPattern> = new Map();

  // Dynamic Theme-Specific Background Animation Systems
  private lavaBubbles: LavaBubble[] = [];
  private abyssalBubbles: AbyssalBubble[] = [];
  private abyssalJellies: BioluminescentJellyfish[] = [];
  private scrollingStars: ScrollingStar[] = [];
  private shootingStreaks: ShootingStreak[] = [];
  private circuitNodes: CircuitNode[] = [];
  private circuitPackets: CircuitPacket[] = [];
  private glitchRuneStreams: GlitchRuneStream[] = [];
  private radarScanAngle: number = 0;
  private matrixScanY: number = 0;
  private matrixScanDir: number = 1;
  private nextStreakTimer: number = 2.0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
  }

  public addTrauma(amount: number, impactX?: number, impactY?: number, color?: string) {
    this.cameraShake.trauma = Math.min(1.0, this.cameraShake.trauma + amount);
    if (impactX !== undefined && impactY !== undefined) {
      this.addGridImpact(impactX, impactY, amount, color);
    }
  }

  public addGridImpact(x: number, y: number, intensity: number = 0.5, color: string = '#FF007F') {
    if (this.gridImpacts.length > 10) {
      this.gridImpacts.shift();
    }
    this.gridImpacts.push({
      x,
      y,
      radius: 5,
      maxRadius: 420,
      intensity: Math.min(1.4, Math.max(0.3, intensity * 2.0)),
      color: color || '#FF007F',
      speed: 420,
    });
  }

  public triggerAestheticTransition(
    fromId: ArenaAestheticId,
    toId: ArenaAestheticId,
    width?: number,
    height?: number,
    arenaCenter?: Point2D
  ) {
    const w = width || this.canvas.width;
    const h = height || this.canvas.height;
    const center = arenaCenter || { x: w / 2, y: h / 2 };
    const fromTheme = ARENA_AESTHETICS[fromId] || ARENA_AESTHETICS.cybergrid;
    const toTheme = ARENA_AESTHETICS[toId] || ARENA_AESTHETICS.cybergrid;
    const maxDim = Math.hypot(w, h);

    sound.playAestheticTransition();

    this.transitionState = {
      fromAesthetic: fromId,
      toAesthetic: toId,
      startTime: Date.now(),
      duration: 1.35,
      elapsed: 0,
      progress: 0,
      flashColor: toTheme.primaryColor,
      flashIntensity: 1.0,
      chromaticAberration: 1.0,
      shockwaves: [
        {
          radius: 0,
          maxRadius: maxDim * 1.3,
          speed: 1250,
          lineWidth: 8,
          color: '#FFFFFF',
          secondaryColor: toTheme.primaryColor,
          delay: 0,
        },
        {
          radius: 0,
          maxRadius: maxDim * 1.3,
          speed: 960,
          lineWidth: 16,
          color: toTheme.primaryColor,
          secondaryColor: toTheme.secondaryColor,
          delay: 0.08,
        },
        {
          radius: 0,
          maxRadius: maxDim * 1.3,
          speed: 780,
          lineWidth: 22,
          color: toTheme.secondaryColor,
          secondaryColor: fromTheme.primaryColor,
          delay: 0.18,
        },
        {
          radius: 0,
          maxRadius: maxDim * 1.3,
          speed: 580,
          lineWidth: 10,
          color: '#00F5FF',
          secondaryColor: '#FFFFFF',
          delay: 0.3,
        },
      ],
    };

    // Camera trauma pulse
    this.addTrauma(0.55, center.x, center.y, toTheme.primaryColor);

    // Spawn radial warp particle bursts radiating outwards from center
    this.transitionWarpParticles = [];
    const particleCount = 64;
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.15;
      const speed = 280 + Math.random() * 520;
      const pColor = i % 3 === 0 ? '#FFFFFF' : i % 3 === 1 ? toTheme.primaryColor : toTheme.secondaryColor;
      this.transitionWarpParticles.push({
        id: 'warp_' + Math.random().toString(36).substring(2, 9),
        x: center.x,
        y: center.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2.5 + Math.random() * 5.5,
        color: pColor,
        alpha: 1.0,
        life: 0,
        maxLife: 0.85 + Math.random() * 0.45,
        type: 'shockwave',
      });
    }
  }

  private createLavaBubble(width: number, height: number, randomizeY: boolean = false): LavaBubble {
    const radius = 9 + Math.random() * 22;
    const colors = [
      { color: '#FF4500', glow: '#FF1100' },
      { color: '#FF7700', glow: '#FF3300' },
      { color: '#FFB700', glow: '#FF6600' },
      { color: '#FF0055', glow: '#D00036' },
    ];
    const c = colors[Math.floor(Math.random() * colors.length)];
    return {
      id: 'lava_' + Math.random().toString(36).substring(2, 8),
      x: Math.random() * width,
      y: randomizeY ? Math.random() * height : height + radius + 15,
      vx: (Math.random() - 0.5) * 14,
      vy: -18 - Math.random() * 28,
      radius: 4,
      targetRadius: radius,
      wobblePhase: Math.random() * Math.PI * 2,
      wobbleSpeed: 2.2 + Math.random() * 2.8,
      life: 0,
      maxLife: 4 + Math.random() * 4.5,
      isPopping: false,
      popProgress: 0,
      color: c.color,
      glowColor: c.glow,
    };
  }

  private initThemeElements(aestheticId: ArenaAestheticId, width: number, height: number) {
    this.initAmbientParticles(aestheticId, width, height);

    // 1. Initialize Scrolling Stars (for abyssal, supernova, synthwave)
    this.scrollingStars = [];
    const starCount = aestheticId === 'abyssal' ? 70 : aestheticId === 'supernova' ? 85 : 45;
    for (let i = 0; i < starCount; i++) {
      const layer = (i % 3) + 1; // 1 = deep distant, 2 = mid, 3 = close
      let color = '#FFFFFF';
      if (aestheticId === 'abyssal') {
        color = i % 4 === 0 ? '#00F5FF' : i % 4 === 1 ? '#38BDF8' : i % 4 === 2 ? '#818CF8' : '#E0F2FE';
      } else if (aestheticId === 'supernova') {
        color = i % 4 === 0 ? '#FFD700' : i % 4 === 1 ? '#A855F7' : i % 4 === 2 ? '#EC4899' : '#FFFFFF';
      } else if (aestheticId === 'synthwave') {
        color = i % 3 === 0 ? '#FF007F' : i % 3 === 1 ? '#00F5FF' : '#FFE600';
      }
      this.scrollingStars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: (0.75 + Math.random() * 2.2) * (layer * 0.4 + 0.6),
        alpha: 0.2 + Math.random() * 0.7,
        twinkleSpeed: 1.5 + Math.random() * 3.5,
        phase: Math.random() * Math.PI * 2,
        speed: (10 + layer * 14 + Math.random() * 12) * (aestheticId === 'abyssal' ? 1.3 : 0.8),
        color,
        layer,
      });
    }

    // 2. Initialize Volcanic Lava Bubbles
    this.lavaBubbles = [];
    if (aestheticId === 'volcanic') {
      const bubbleCount = 16;
      for (let i = 0; i < bubbleCount; i++) {
        this.lavaBubbles.push(this.createLavaBubble(width, height, true));
      }
    }

    // 3. Initialize Abyssal Bubbles & Bioluminescent Jellyfish
    this.abyssalBubbles = [];
    this.abyssalJellies = [];
    if (aestheticId === 'abyssal') {
      for (let i = 0; i < 26; i++) {
        this.abyssalBubbles.push({
          id: 'abyssal_b_' + i,
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 8,
          vy: -20 - Math.random() * 30,
          radius: 3 + Math.random() * 8,
          wobblePhase: Math.random() * Math.PI * 2,
          wobbleSpeed: 1.8 + Math.random() * 2.5,
          alpha: 0.25 + Math.random() * 0.5,
          depth: 0.4 + Math.random() * 0.6,
        });
      }
      for (let i = 0; i < 4; i++) {
        this.abyssalJellies.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 10,
          vy: -8 - Math.random() * 12,
          radius: 12 + Math.random() * 15,
          bellPhase: Math.random() * Math.PI * 2,
          bellSpeed: 1.2 + Math.random() * 0.8,
          tentacles: 4 + (i % 3),
          color: i % 2 === 0 ? '#00F5FF' : '#A855F7',
          glow: i % 2 === 0 ? 'rgba(0, 245, 255, 0.35)' : 'rgba(168, 85, 247, 0.35)',
          alpha: 0.3 + Math.random() * 0.3,
        });
      }
    }

    // 4. Initialize Cybergrid PCB Circuit Nodes and Packets
    this.circuitNodes = [];
    this.circuitPackets = [];
    if (aestheticId === 'cybergrid') {
      const cols = 6;
      const rows = 5;
      const spacingX = width / cols;
      const spacingY = height / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const jitterX = (Math.random() - 0.5) * spacingX * 0.35;
          const jitterY = (Math.random() - 0.5) * spacingY * 0.35;
          this.circuitNodes.push({
            x: (c + 0.5) * spacingX + jitterX,
            y: (r + 0.5) * spacingY + jitterY,
            neighbors: [],
            pulseTimer: Math.random() * 3,
            pulseActive: false,
            size: 3 + Math.random() * 2.5,
          });
        }
      }
      // Connect neighbors orthogonally
      for (let i = 0; i < this.circuitNodes.length; i++) {
        for (let j = i + 1; j < this.circuitNodes.length; j++) {
          const dx = Math.abs(this.circuitNodes[i].x - this.circuitNodes[j].x);
          const dy = Math.abs(this.circuitNodes[i].y - this.circuitNodes[j].y);
          if ((dx < spacingX * 1.3 && dy < spacingY * 0.45) || (dy < spacingY * 1.3 && dx < spacingX * 0.45)) {
            this.circuitNodes[i].neighbors.push(j);
            this.circuitNodes[j].neighbors.push(i);
          }
        }
      }
      // Seed initial data packets
      for (let i = 0; i < 6; i++) {
        const fromIdx = Math.floor(Math.random() * this.circuitNodes.length);
        const node = this.circuitNodes[fromIdx];
        if (node && node.neighbors.length > 0) {
          const toIdx = node.neighbors[Math.floor(Math.random() * node.neighbors.length)];
          this.circuitPackets.push({
            fromIdx,
            toIdx,
            progress: Math.random(),
            speed: 0.6 + Math.random() * 0.8,
            color: i % 2 === 0 ? '#00F5FF' : '#00FF66',
            trail: [],
          });
        }
      }
    }

    // 5. Initialize Glitch Rune Streams
    this.glitchRuneStreams = [];
    if (aestheticId === 'glitch') {
      const count = 14;
      const hexChars = ['0', '1', 'F', 'A', '7', 'C', 'X', '9', '#', '!', '?', 'Ø', 'Ξ', 'Ψ', 'Δ'];
      for (let i = 0; i < count; i++) {
        const charCount = 8 + Math.floor(Math.random() * 8);
        const chars = Array.from({ length: charCount }, () => hexChars[Math.floor(Math.random() * hexChars.length)]);
        const charY = Array.from({ length: charCount }, (_, idx) => idx * 16);
        this.glitchRuneStreams.push({
          x: (i + 0.5) * (width / count) + (Math.random() - 0.5) * 20,
          y: Math.random() * height,
          speed: 40 + Math.random() * 70,
          chars,
          charY,
          lastChange: 0,
          color: i % 3 === 0 ? '#00FF66' : i % 3 === 1 ? '#FF007F' : '#00F5FF',
          alpha: 0.35 + Math.random() * 0.35,
        });
      }
    }
  }

  private initAmbientParticles(aestheticId: ArenaAestheticId, width: number, height: number) {
    this.ambientParticles = [];
    const cfg = ARENA_AESTHETICS[aestheticId] || ARENA_AESTHETICS.cybergrid;
    const count = cfg.ambientType === 'ice_crystal' ? 50 : 40;

    for (let i = 0; i < count; i++) {
      const isIce = cfg.ambientType === 'ice_crystal';
      const isSynth = cfg.ambientType === 'synth_spark';
      const maxLife = isIce ? 6 + Math.random() * 8 : (3 + Math.random() * 5);
      
      let size = 1.5 + Math.random() * 3.5;
      if (cfg.ambientType === 'glitch') size = 2 + Math.random() * 6;
      else if (isIce) size = 2.0 + Math.random() * 4.0;
      else if (isSynth) size = 2.0 + Math.random() * 4.5;

      const pColor = Math.random() > 0.4 ? cfg.primaryColor : cfg.secondaryColor;

      let vx = (Math.random() - 0.5) * 20;
      let vy = (Math.random() - 0.5) * 18;

      if (cfg.ambientType === 'ember') {
        vx = (Math.random() - 0.5) * 12;
        vy = -25 - Math.random() * 35;
      } else if (isIce) {
        // Slow-moving gentle icy particle drift
        vx = (Math.random() - 0.5) * 7;
        vy = 3 + Math.random() * 9;
      } else if (isSynth) {
        vx = (Math.random() - 0.5) * 16;
        vy = -12 - Math.random() * 20;
      }

      this.ambientParticles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx,
        vy,
        size,
        color: pColor,
        alpha: 0,
        maxAlpha: isIce ? 0.45 + Math.random() * 0.4 : (0.35 + Math.random() * 0.45),
        life: Math.random() * maxLife,
        maxLife,
        seed: Math.random() * 100,
      });
    }
  }

  public render(
    dt: number,
    players: Player[],
    ball: Ball,
    vertices: ArenaVertex[],
    traps: TrapInfo[],
    particles: Particle[],
    arenaRadius: number,
    arenaCenter: Point2D,
    localPlayer: Player | null,
    saboteurCursor: { x: number; y: number; activeTrap: TrapType; canPlace: boolean } | null,
    phase: string,
    countdown: number,
    powerups: PowerUpInfo[] = [],
    slowMotionActive: boolean = false,
    aestheticId: ArenaAestheticId = 'cybergrid',
    supernova?: SupernovaHazard | null,
    spectatorCamera?: SpectatorCameraState | null,
    chaosEventState?: ChaosEventState | null,
    ghostPaddles: GhostPaddleIndicator[] = []
  ) {
    const ctx = this.ctx;
    const width = this.canvas.width;
    const height = this.canvas.height;

    // Check if aesthetic changed and trigger transition
    if (this.currentAesthetic !== aestheticId) {
      const fromAesthetic = this.currentAesthetic;
      this.currentAesthetic = aestheticId;
      this.initThemeElements(aestheticId, width, height);
      this.triggerAestheticTransition(fromAesthetic, aestheticId, width, height, arenaCenter);
    } else if (this.ambientParticles.length === 0) {
      this.initThemeElements(aestheticId, width, height);
    }

    const theme = ARENA_AESTHETICS[aestheticId] || ARENA_AESTHETICS.cybergrid;
    const fromTheme = this.transitionState
      ? ARENA_AESTHETICS[this.transitionState.fromAesthetic] || theme
      : theme;
    const transProgress = this.transitionState ? this.transitionState.progress : 1;

    // Update screen shake
    if (this.cameraShake.trauma > 0) {
      const shakeMag = Math.pow(this.cameraShake.trauma, 2) * 14;
      this.cameraShake.x = (Math.random() * 2 - 1) * shakeMag;
      this.cameraShake.y = (Math.random() * 2 - 1) * shakeMag;
      this.cameraShake.trauma = Math.max(0, this.cameraShake.trauma - dt * 1.8);
    } else {
      this.cameraShake.x = 0;
      this.cameraShake.y = 0;
    }

    this.gridOffset = (this.gridOffset + dt * 15) % 40;
    this.pulsePhase += dt * 3;
    this.glitchTime += dt;

    ctx.save();
    if (spectatorCamera?.enabled) {
      // Spectator camera transform around viewport center
      const zoom = Math.max(0.5, Math.min(2.5, spectatorCamera.zoom || 1.0));
      ctx.translate(width / 2, height / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(
        -width / 2 + (spectatorCamera.x || 0) + this.cameraShake.x,
        -height / 2 + (spectatorCamera.y || 0) + this.cameraShake.y
      );
    } else {
      ctx.translate(this.cameraShake.x, this.cameraShake.y);
    }

    // 1. Background Base Color (with smooth cross-fade during transition)
    const currentBgBase = this.transitionState
      ? interpolateRgba(fromTheme.bgBase, theme.bgBase, transProgress)
      : theme.bgBase;
    ctx.fillStyle = currentBgBase;
    ctx.fillRect(0, 0, width, height);

    // Dynamic Radial Theme Glow (with smooth cross-fade during transition)
    const currentGlowInner = this.transitionState
      ? interpolateRgba(fromTheme.bgGlowInner, theme.bgGlowInner, transProgress)
      : theme.bgGlowInner;
    const currentGlowMid = this.transitionState
      ? interpolateRgba(fromTheme.bgGlowMid, theme.bgGlowMid, transProgress)
      : theme.bgGlowMid;

    const bgGlow = ctx.createRadialGradient(
      arenaCenter.x,
      arenaCenter.y,
      Math.max(1, Math.min(10, arenaRadius * 0.1)),
      arenaCenter.x,
      arenaCenter.y,
      Math.max(10, arenaRadius * 1.45)
    );
    if (slowMotionActive) {
      bgGlow.addColorStop(0, 'rgba(0, 180, 255, 0.35)');
      bgGlow.addColorStop(0.6, 'rgba(0, 60, 120, 0.18)');
      bgGlow.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
    } else {
      bgGlow.addColorStop(0, currentGlowInner);
      bgGlow.addColorStop(0.6, currentGlowMid);
      bgGlow.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
    }
    ctx.fillStyle = bgGlow;
    ctx.fillRect(0, 0, width, height);

    // 2. Render Subtle Floor Surface Texture & Noise Overlay (Cracks, Frost, PCB, Caustics, etc.)
    this.renderFloorSurfaceOverlay(ctx, width, height, arenaCenter, arenaRadius, theme, fromTheme, transProgress, dt, slowMotionActive);

    // 3. Render Theme Ambient FX / Grids
    this.renderThemeAtmosphere(ctx, width, height, arenaCenter, arenaRadius, theme, dt, slowMotionActive, ball);

    // 4. Render Floating Ambient Particles (Embers / Spores / Glitch pixels / Stardust)
    this.renderAmbientParticles(ctx, width, height, theme, dt);

    // 5. Arena Outer Safety Orbit Rings
    ctx.beginPath();
    ctx.arc(arenaCenter.x, arenaCenter.y, Math.max(1, arenaRadius + 20), 0, Math.PI * 2);
    ctx.strokeStyle = theme.outerRingColor;
    ctx.setLineDash([6, 12]);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);

    // Secondary subtle concentric pulse ring
    ctx.beginPath();
    ctx.arc(arenaCenter.x, arenaCenter.y, Math.max(1, arenaRadius * 0.45 + Math.sin(this.pulsePhase * 0.8) * 6), 0, Math.PI * 2);
    ctx.strokeStyle = theme.centerRingColor;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 16]);
    ctx.stroke();
    ctx.setLineDash([]);

    // 4.5. Render Supernova Hazard (Core, Accretion Disks, Warning Arcs & Shockwaves)
    if (supernova) {
      this.renderSupernovaHazard(ctx, supernova, dt, arenaRadius, theme);
    }

    // 4.8. Render Chaos Event Floating Obstacles & Energy Web
    if (chaosEventState && chaosEventState.obstacles && chaosEventState.obstacles.length > 0) {
      this.renderChaosObstacles(ctx, chaosEventState, arenaCenter, arenaRadius, dt);
    }

    // 5. Render Arena Polygon, Player Walls, Shields & Paddles (With Chaos Color Shift)
    this.renderArenaPolygon(ctx, vertices, players, dt, chaosEventState);

    // 5.5. Render Ghost Visual Indicators for Eliminated Players' Last Known Paddle Positions
    this.renderGhostPaddles(ctx, ghostPaddles, dt);

    // 6. Render Power-Up Collectibles in the Arena
    this.renderPowerUps(ctx, powerups, dt);

    // 7. Render Saboteur Traps
    this.renderTraps(ctx, traps, dt);

    // 8. Render Ball & Trails
    this.renderBall(ctx, ball, slowMotionActive, chaosEventState);

    // 9. Render Particles & Shatters
    this.renderParticles(ctx, particles);

    // 9.5. Render Active Chaos Event Perimeter & In-Arena HUD Broadcast
    if (chaosEventState?.active) {
      this.renderChaosEventPerimeterAndAlert(ctx, chaosEventState, arenaCenter, arenaRadius, width, height, dt);
    }

    // 10. Saboteur Cursor Hologram (when local player is eliminated and NOT in spectator free-cam)
    if (localPlayer?.isEliminated && saboteurCursor && !spectatorCamera?.enabled) {
      this.renderSaboteurCursor(ctx, saboteurCursor, arenaCenter, arenaRadius);
    }

    // 11. Countdown Overlay in-arena
    if (phase === 'countdown') {
      ctx.save();
      ctx.font = 'bold 72px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = theme.primaryColor;
      ctx.shadowColor = theme.primaryColor;
      ctx.shadowBlur = 30;
      const countText = countdown > 0 ? String(countdown) : 'SURVIVE!';
      ctx.fillText(countText, arenaCenter.x, arenaCenter.y);
      ctx.restore();
    }

    // 12. Render Seamless Arena Aesthetic Transition (Color Flash, Ripple Distortion, Shockwaves, HUD Hologram)
    if (this.transitionState) {
      this.renderAestheticTransition(ctx, width, height, arenaCenter, dt);
    }

    ctx.restore();

    // 13. Screen-Space Spectator HUD Framing & Viewfinder (renders in fixed screen space)
    if (spectatorCamera?.enabled) {
      this.renderSpectatorScreenHUD(ctx, width, height, spectatorCamera, players, theme);
    }
  }

  private renderThemeAtmosphere(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    center: Point2D,
    radius: number,
    theme: typeof ARENA_AESTHETICS[ArenaAestheticId],
    dt: number,
    slowMotionActive: boolean,
    ball?: Ball
  ) {
    const gridSize = 40;

    // Update active grid impacts
    for (let i = this.gridImpacts.length - 1; i >= 0; i--) {
      const imp = this.gridImpacts[i];
      imp.radius += imp.speed * dt;
      imp.intensity -= dt * 1.35;
      if (imp.intensity <= 0 || imp.radius >= imp.maxRadius) {
        this.gridImpacts.splice(i, 1);
      }
    }

    // Helper to calculate fluid lens ripple distortion from active aesthetic shockwaves
    const applyRippleDistortion = (px: number, py: number): { x: number; y: number } => {
      if (!this.transitionState) return { x: px, y: py };
      let outX = px;
      let outY = py;

      const dx = px - center.x;
      const dy = py - center.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 1) return { x: px, y: py };

      const nx = dx / dist;
      const ny = dy / dist;

      for (const wave of this.transitionState.shockwaves) {
        if (wave.radius > 0) {
          const waveDist = dist - wave.radius;
          const waveWidth = 85;
          if (Math.abs(waveDist) < waveWidth) {
            const wavePhase = (waveDist / waveWidth) * Math.PI;
            const waveDecay = Math.max(0, 1 - wave.radius / wave.maxRadius);
            const disp = Math.sin(wavePhase) * waveDecay * 28 * (1 - this.transitionState.progress * 0.4);
            outX += nx * disp;
            outY += ny * disp;
          }
        }
      }
      return { x: outX, y: outY };
    };

    // Route to theme-specific animated background systems
    if (theme.id === 'volcanic') {
      this.renderVolcanicAtmosphere(ctx, width, height, center, radius, theme, dt, slowMotionActive, applyRippleDistortion);
    } else if (theme.id === 'abyssal') {
      this.renderAbyssalAtmosphere(ctx, width, height, center, radius, theme, dt, slowMotionActive, applyRippleDistortion);
    } else if (theme.id === 'supernova') {
      this.renderSupernovaAtmosphere(ctx, width, height, center, radius, theme, dt, slowMotionActive, applyRippleDistortion);
    } else if (theme.id === 'synthwave') {
      this.renderSynthwaveAtmosphere(ctx, width, height, center, radius, theme, dt, slowMotionActive, ball, applyRippleDistortion);
    } else if (theme.id === 'frozen') {
      this.renderFrozenAtmosphere(ctx, width, height, center, radius, theme, dt, slowMotionActive, applyRippleDistortion);
    } else if (theme.id === 'glitch') {
      this.renderGlitchAtmosphere(ctx, width, height, center, radius, theme, dt, slowMotionActive, applyRippleDistortion);
    } else {
      this.renderCybergridAtmosphere(ctx, width, height, center, radius, theme, dt, slowMotionActive, applyRippleDistortion);
    }
  }

  /**
   * Volcanic: Bubbling dynamic lava spheres, thermal convection pool, molten floor fissures & rising heat shimmer
   */
  private renderVolcanicAtmosphere(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    center: Point2D,
    radius: number,
    theme: typeof ARENA_AESTHETICS[ArenaAestheticId],
    dt: number,
    slowMotionActive: boolean,
    applyRippleDistortion: (x: number, y: number) => { x: number; y: number }
  ) {
    const gridSize = 40;

    // 1. Grid with Fluid Lens Refraction
    ctx.strokeStyle = slowMotionActive ? 'rgba(255, 140, 0, 0.15)' : theme.gridLineColor;
    ctx.lineWidth = 1;
    for (let x = this.gridOffset; x < width; x += gridSize) {
      ctx.beginPath();
      const step = 35;
      for (let y = 0; y <= height; y += step) {
        const pt = applyRippleDistortion(x, y);
        if (y === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }
    for (let y = this.gridOffset; y < height; y += gridSize) {
      ctx.beginPath();
      const step = 35;
      for (let x = 0; x <= width; x += step) {
        const pt = applyRippleDistortion(x, y);
        if (x === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }

    // 2. Central Molten Thermal Convection Pools
    ctx.save();
    const thermalPulse = Math.sin(this.pulsePhase * 1.6) * 0.08 + 0.16;
    const heatGrad = ctx.createRadialGradient(center.x, center.y, 0, center.x, center.y, radius * 0.95);
    heatGrad.addColorStop(0, `rgba(255, 69, 0, ${thermalPulse})`);
    heatGrad.addColorStop(0.4, `rgba(255, 140, 0, ${thermalPulse * 0.5})`);
    heatGrad.addColorStop(1, 'rgba(255, 69, 0, 0)');
    ctx.fillStyle = heatGrad;
    ctx.beginPath();
    ctx.arc(center.x, center.y, radius * 0.95, 0, Math.PI * 2);
    ctx.fill();

    // 3. Glowing Magma Floor Fissures / Veins
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2 + 0.3;
      const fDist = radius * 0.65;
      const fx1 = center.x + Math.cos(angle) * (radius * 0.15);
      const fy1 = center.y + Math.sin(angle) * (radius * 0.15);
      const fx2 = center.x + Math.cos(angle + 0.25) * fDist;
      const fy2 = center.y + Math.sin(angle + 0.25) * fDist;
      const midX = (fx1 + fx2) / 2 + Math.sin(this.pulsePhase + i) * 14;
      const midY = (fy1 + fy2) / 2 + Math.cos(this.pulsePhase + i) * 14;

      const fissureAlpha = 0.12 + Math.sin(this.pulsePhase * 2 + i * 1.5) * 0.08;
      ctx.strokeStyle = `rgba(255, 180, 0, ${fissureAlpha})`;
      ctx.beginPath();
      ctx.moveTo(fx1, fy1);
      ctx.quadraticCurveTo(midX, midY, fx2, fy2);
      ctx.stroke();
    }

    // 4. Procedural Bubbling Lava Spheres (Rising, Swelling, Wobbling & Popping into Sparks)
    if (this.lavaBubbles.length < 18) {
      this.lavaBubbles.push(this.createLavaBubble(width, height, false));
    }

    for (let i = this.lavaBubbles.length - 1; i >= 0; i--) {
      const b = this.lavaBubbles[i];
      if (!b.isPopping) {
        b.life += dt;
        b.y += b.vy * dt;
        b.wobblePhase += b.wobbleSpeed * dt;
        b.x += Math.sin(b.wobblePhase) * 12 * dt;
        b.radius = Math.min(b.targetRadius, b.radius + dt * 6);

        if (b.life >= b.maxLife || b.y < -b.targetRadius) {
          b.isPopping = true;
          b.popProgress = 0;
        }

        // Draw Swelling Lava Bubble with Surface Tension Wobble & Gloss Specular
        const wobbleX = 1 + Math.sin(b.wobblePhase) * 0.18;
        const wobbleY = 1 + Math.cos(b.wobblePhase * 1.3) * 0.18;
        const bubbleAlpha = Math.max(0, Math.min(1.0, b.life * 1.5));
        const safeRadius = Math.max(0.5, b.radius);

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.scale(wobbleX, wobbleY);
        ctx.globalAlpha = bubbleAlpha * 0.75;

        const bGrad = ctx.createRadialGradient(-safeRadius * 0.25, -safeRadius * 0.25, 0, 0, 0, safeRadius);
        bGrad.addColorStop(0, '#FFF59D');
        bGrad.addColorStop(0.35, b.color);
        bGrad.addColorStop(0.9, b.glowColor);
        bGrad.addColorStop(1, 'rgba(180, 0, 0, 0.4)');

        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.arc(0, 0, safeRadius, 0, Math.PI * 2);
        ctx.fill();

        // Molten Gloss Highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.beginPath();
        ctx.ellipse(-safeRadius * 0.35, -safeRadius * 0.35, Math.max(0.1, safeRadius * 0.28), Math.max(0.1, safeRadius * 0.14), -Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

      } else {
        // Popping Dissipation Rings and Flying Sparks
        b.popProgress += dt * 3.8;
        if (b.popProgress >= 1.0) {
          this.lavaBubbles.splice(i, 1);
          this.lavaBubbles.push(this.createLavaBubble(width, height, false));
          continue;
        }

        const clampedProgress = Math.max(0, Math.min(0.999, b.popProgress));
        const popAlpha = Math.max(0, (1 - clampedProgress) * 0.8);
        const ringRad = Math.max(0.5, b.radius * (1 + clampedProgress * 1.8));
        ctx.save();
        ctx.strokeStyle = b.color;
        ctx.globalAlpha = popAlpha;
        ctx.lineWidth = Math.max(0.2, 2 * (1 - clampedProgress));
        ctx.beginPath();
        ctx.arc(b.x, b.y, ringRad, 0, Math.PI * 2);
        ctx.stroke();

        // Flying Micro-Ember Sparks from burst
        for (let s = 0; s < 5; s++) {
          const sAngle = (s / 5) * Math.PI * 2 + b.wobblePhase;
          const sDist = b.radius * (1 + clampedProgress * 2.5);
          const sx = b.x + Math.cos(sAngle) * sDist;
          const sy = b.y + Math.sin(sAngle) * sDist - clampedProgress * 12;
          const sparkRad = Math.max(0.1, 1.8 * (1 - clampedProgress));
          ctx.fillStyle = '#FFE57F';
          ctx.beginPath();
          ctx.arc(sx, sy, sparkRad, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 5. Thermal Shimmer Waves
    ctx.strokeStyle = 'rgba(255, 140, 0, 0.06)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const shimX = (width / 6) * (i + 1) + Math.sin(this.pulsePhase + i) * 20;
      ctx.beginPath();
      ctx.moveTo(shimX, height);
      for (let y = height; y >= 0; y -= 40) {
        const ox = Math.sin((y / 60) + this.pulsePhase * 2 + i) * 12;
        ctx.lineTo(shimX + ox, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Abyssal: Multi-layer scrolling celestial starfield & marine snow, rising glossy bubbles & ethereal bioluminescent jellyfish
   */
  private renderAbyssalAtmosphere(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    center: Point2D,
    radius: number,
    theme: typeof ARENA_AESTHETICS[ArenaAestheticId],
    dt: number,
    slowMotionActive: boolean,
    applyRippleDistortion: (x: number, y: number) => { x: number; y: number }
  ) {
    const gridSize = 40;

    // 1. Grid with Fluid Undulation
    ctx.strokeStyle = slowMotionActive ? 'rgba(0, 245, 255, 0.15)' : theme.gridLineColor;
    ctx.lineWidth = 1;
    for (let x = this.gridOffset; x < width; x += gridSize) {
      ctx.beginPath();
      const step = 35;
      for (let y = 0; y <= height; y += step) {
        const pt = applyRippleDistortion(x, y);
        if (y === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }
    for (let y = this.gridOffset; y < height; y += gridSize) {
      ctx.beginPath();
      const step = 35;
      for (let x = 0; x <= width; x += step) {
        const pt = applyRippleDistortion(x, y);
        if (x === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }

    // 2. Multi-Layer Scrolling Celestial Stars & Marine Snow Motes
    ctx.save();
    for (const s of this.scrollingStars) {
      s.y = (s.y + s.speed * dt) % height;
      s.x = (s.x + Math.sin(s.phase + this.pulsePhase * 0.4) * 6 * dt + width) % width;
      const twinkle = Math.sin(s.phase + this.pulsePhase * s.twinkleSpeed) * 0.35 + 0.65;
      const starAlpha = s.alpha * twinkle;

      ctx.fillStyle = s.color;
      ctx.globalAlpha = starAlpha;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();

      // Soft glow halo on closest layer
      if (s.layer === 3) {
        ctx.fillStyle = 'rgba(0, 245, 255, 0.2)';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 3. Deep Concentric Sonar Pulses
    ctx.save();
    const safeRadius = Math.max(10, radius * 1.6);
    const sonarR1 = Math.max(0.5, (this.pulsePhase * 32) % safeRadius);
    const sonarR2 = Math.max(0.5, ((this.pulsePhase * 32) + radius * 0.8) % safeRadius);
    const alpha1 = Math.max(0, 1 - sonarR1 / safeRadius) * 0.14;
    const alpha2 = Math.max(0, 1 - sonarR2 / safeRadius) * 0.14;

    ctx.strokeStyle = `rgba(0, 245, 255, ${alpha1})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(center.x, center.y, sonarR1, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(0, 245, 255, ${alpha2})`;
    ctx.beginPath();
    ctx.arc(center.x, center.y, sonarR2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 4. Rising Glossy Oxygen & Methane Bubbles with Specular Glints
    ctx.save();
    for (const b of this.abyssalBubbles) {
      b.y += b.vy * dt;
      b.wobblePhase += b.wobbleSpeed * dt;
      b.x += Math.sin(b.wobblePhase) * 10 * dt;

      if (b.y < -b.radius * 2) {
        b.y = height + b.radius * 2;
        b.x = Math.random() * width;
      }

      const safeRad = Math.max(0.5, b.radius);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.globalAlpha = Math.max(0, Math.min(1, b.alpha * 0.7));

      // Outer Sphere Glass Rim
      ctx.strokeStyle = 'rgba(0, 245, 255, 0.6)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, safeRad, 0, Math.PI * 2);
      ctx.stroke();

      // Translucent Aqua Fill
      const bGrad = ctx.createRadialGradient(-safeRad * 0.3, -safeRad * 0.3, 0, 0, 0, safeRad);
      bGrad.addColorStop(0, 'rgba(224, 242, 254, 0.45)');
      bGrad.addColorStop(0.6, 'rgba(56, 189, 248, 0.15)');
      bGrad.addColorStop(1, 'rgba(0, 245, 255, 0.05)');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(0, 0, safeRad, 0, Math.PI * 2);
      ctx.fill();

      // Crescent Specular Highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.beginPath();
      ctx.arc(-safeRad * 0.35, -safeRad * 0.35, Math.max(0.1, safeRad * 0.28), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // 5. Bioluminescent Floating Ethereal Jellyfish
    ctx.save();
    for (const j of this.abyssalJellies) {
      j.y += j.vy * dt;
      j.x += j.vx * dt;
      j.bellPhase += j.bellSpeed * dt;

      if (j.y < -j.radius * 3) {
        j.y = height + j.radius * 2;
        j.x = Math.random() * width;
      }
      if (j.x < -j.radius * 2) j.x = width + j.radius;
      if (j.x > width + j.radius * 2) j.x = -j.radius;

      const bellPuff = Math.sin(j.bellPhase) * 0.22 + 1;
      const bellWidth = j.radius * bellPuff;
      const bellHeight = j.radius * 0.75 * (2 - bellPuff * 0.75);

      ctx.save();
      ctx.translate(j.x, j.y);
      ctx.globalAlpha = j.alpha;

      // Glow Aura
      ctx.fillStyle = j.glow;
      ctx.beginPath();
      ctx.arc(0, 0, j.radius * 1.6, 0, Math.PI * 2);
      ctx.fill();

      // Translucent Bell Dome
      const domeGrad = ctx.createRadialGradient(0, -bellHeight * 0.3, 0, 0, 0, bellWidth);
      domeGrad.addColorStop(0, '#FFFFFF');
      domeGrad.addColorStop(0.4, j.color);
      domeGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = domeGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, bellWidth, bellHeight, 0, Math.PI, 0, false);
      ctx.fill();

      ctx.strokeStyle = j.color;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, bellWidth, bellHeight, 0, Math.PI, 0, false);
      ctx.stroke();

      // Trailing Sinuous Wave Tentacles
      ctx.lineWidth = 1;
      for (let t = 0; t < j.tentacles; t++) {
        const tx = ((t - (j.tentacles - 1) / 2) / j.tentacles) * (bellWidth * 1.3);
        ctx.beginPath();
        ctx.moveTo(tx, 0);
        const tentLen = j.radius * 2.2;
        const cp1x = tx + Math.sin(j.bellPhase + t) * 8;
        const cp1y = tentLen * 0.4;
        const cp2x = tx + Math.cos(j.bellPhase * 1.2 + t) * 10;
        const cp2y = tentLen * 0.75;
        const ex = tx + Math.sin(j.bellPhase + t * 0.5) * 6;
        const ey = tentLen;
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, ex, ey);
        ctx.strokeStyle = j.color;
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  /**
   * Supernova: Swirling gravitational cosmic stardust vortex, shooting stars & solar coronal flares
   */
  private renderSupernovaAtmosphere(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    center: Point2D,
    radius: number,
    theme: typeof ARENA_AESTHETICS[ArenaAestheticId],
    dt: number,
    slowMotionActive: boolean,
    applyRippleDistortion: (x: number, y: number) => { x: number; y: number }
  ) {
    const gridSize = 40;

    // 1. Grid
    ctx.strokeStyle = slowMotionActive ? 'rgba(255, 215, 0, 0.15)' : theme.gridLineColor;
    ctx.lineWidth = 1;
    for (let x = this.gridOffset; x < width; x += gridSize) {
      ctx.beginPath();
      const step = 35;
      for (let y = 0; y <= height; y += step) {
        const pt = applyRippleDistortion(x, y);
        if (y === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }
    for (let y = this.gridOffset; y < height; y += gridSize) {
      ctx.beginPath();
      const step = 35;
      for (let x = 0; x <= width; x += step) {
        const pt = applyRippleDistortion(x, y);
        if (x === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }

    // 2. Cosmic Stardust Background
    ctx.save();
    for (const s of this.scrollingStars) {
      s.phase += dt * 1.5;
      const twinkle = Math.sin(s.phase + this.pulsePhase * s.twinkleSpeed) * 0.4 + 0.6;
      ctx.fillStyle = s.color;
      ctx.globalAlpha = s.alpha * twinkle;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Gravitational Logarithmic Stardust Vortex Spiral Arms
    ctx.save();
    ctx.translate(center.x, center.y);
    const spiralArms = 3;
    const maxVortexRad = radius * 1.4;
    const vortexRot = this.pulsePhase * 0.25;

    for (let a = 0; a < spiralArms; a++) {
      const armOffset = (a * Math.PI * 2) / spiralArms + vortexRot;
      ctx.beginPath();
      const points = 35;
      for (let p = 0; p <= points; p++) {
        const t = p / points;
        const r = t * maxVortexRad;
        const theta = armOffset + t * 4.5;
        const px = Math.cos(theta) * r;
        const py = Math.sin(theta) * r;
        if (p === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = a % 2 === 0 ? 'rgba(255, 215, 0, 0.08)' : 'rgba(168, 85, 247, 0.08)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Glowing micro-stars along the spiral arm
      for (let p = 5; p <= points; p += 6) {
        const t = p / points;
        const r = t * maxVortexRad;
        const theta = armOffset + t * 4.5;
        const px = Math.cos(theta) * r;
        const py = Math.sin(theta) * r;
        ctx.fillStyle = a % 2 === 0 ? '#FFE082' : '#E879F9';
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.arc(px, py, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 4. Periodic Shooting Meteor Streaks
    this.nextStreakTimer -= dt;
    if (this.nextStreakTimer <= 0 && this.shootingStreaks.length < 3) {
      this.nextStreakTimer = 1.8 + Math.random() * 2.5;
      const angle = (Math.random() * 0.5 + 0.25) * Math.PI;
      const speed = 480 + Math.random() * 450;
      this.shootingStreaks.push({
        id: 'streak_' + Math.random().toString(36).substring(2, 7),
        x: Math.random() * width * 0.8,
        y: -20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 70 + Math.random() * 90,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.5,
        color: Math.random() > 0.4 ? '#FFD700' : '#A855F7',
        width: 2 + Math.random() * 1.5,
      });
    }

    ctx.save();
    for (let i = this.shootingStreaks.length - 1; i >= 0; i--) {
      const st = this.shootingStreaks[i];
      st.life += dt;
      st.x += st.vx * dt;
      st.y += st.vy * dt;
      if (st.life >= st.maxLife || st.y > height + 100 || st.x > width + 100) {
        this.shootingStreaks.splice(i, 1);
        continue;
      }

      const stAlpha = (1 - st.life / st.maxLife) * 0.85;
      const normV = Math.hypot(st.vx, st.vy) || 1;
      const tailX = st.x - (st.vx / normV) * st.length;
      const tailY = st.y - (st.vy / normV) * st.length;

      const streakGrad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
      streakGrad.addColorStop(0, '#FFFFFF');
      streakGrad.addColorStop(0.3, st.color);
      streakGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.strokeStyle = streakGrad;
      ctx.lineWidth = st.width;
      ctx.globalAlpha = stAlpha;
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      // Bright Head Glow
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.width * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 5. Coronal Magnetic Plasma Prominence Flares
    ctx.save();
    ctx.translate(center.x, center.y);
    for (let f = 0; f < 3; f++) {
      const fAngle = (f * Math.PI * 2) / 3 + this.pulsePhase * 0.15;
      const pLen = radius * (0.65 + Math.sin(this.pulsePhase * 2 + f) * 0.15);
      const arcWidth = 0.45;

      ctx.strokeStyle = 'rgba(255, 215, 0, 0.12)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const p1x = Math.cos(fAngle - arcWidth) * (radius * 0.4);
      const p1y = Math.sin(fAngle - arcWidth) * (radius * 0.4);
      const cpx = Math.cos(fAngle) * pLen;
      const cpy = Math.sin(fAngle) * pLen;
      const p2x = Math.cos(fAngle + arcWidth) * (radius * 0.4);
      const p2y = Math.sin(fAngle + arcWidth) * (radius * 0.4);
      ctx.moveTo(p1x, p1y);
      ctx.quadraticCurveTo(cpx, cpy, p2x, p2y);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Synthwave: Retro Wireframe Sunset, Forward-Scrolling Perspective Cyber Highway & Neon Shooting Stars
   */
  private renderSynthwaveAtmosphere(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    center: Point2D,
    radius: number,
    theme: typeof ARENA_AESTHETICS[ArenaAestheticId],
    dt: number,
    slowMotionActive: boolean,
    ball?: Ball,
    applyRippleDistortion?: (x: number, y: number) => { x: number; y: number }
  ) {
    const ballNormX = ball ? (ball.x - center.x) / (radius || 1) : 0;
    const ballNormY = ball ? (ball.y - center.y) / (radius || 1) : 0;
    const ballSpeed = ball ? Math.hypot(ball.vx, ball.vy) : 0;

    // Vanishing Horizon tracking ball dynamics
    const horizonY = center.y - radius * 0.42 + ballNormY * 10;
    const vanishX = center.x + ballNormX * 28 + (ball ? (ball.vx / 900) * 16 : 0);

    // 1. Neon Synthwave Sunset / Horizon Glow with reactive pulse
    ctx.save();
    const sunsetPulse = 0.28 + Math.sin(this.pulsePhase * 2) * 0.05 + (ball ? (ballSpeed / 1200) * 0.1 : 0);
    const safeSunRadius = Math.max(10, radius * 0.9);
    const sunsetGrad = ctx.createRadialGradient(vanishX, horizonY, 5, vanishX, horizonY, safeSunRadius);
    sunsetGrad.addColorStop(0, `rgba(255, 234, 0, ${sunsetPulse})`);
    sunsetGrad.addColorStop(0.35, 'rgba(255, 0, 127, 0.22)');
    sunsetGrad.addColorStop(0.7, 'rgba(120, 0, 180, 0.12)');
    sunsetGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sunsetGrad;
    ctx.beginPath();
    ctx.arc(vanishX, horizonY, safeSunRadius, 0, Math.PI * 2);
    ctx.fill();

    // Retro wireframe sun disc on horizon
    const sunRadius = Math.max(5, radius * 0.38);
    ctx.beginPath();
    ctx.arc(vanishX, horizonY, sunRadius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 0, 127, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Sun horizontal segmented scan bands
    for (let sy = horizonY - sunRadius * 0.7; sy < horizonY + sunRadius * 0.9; sy += 9) {
      const dx = Math.sqrt(Math.max(0, sunRadius * sunRadius - (sy - horizonY) * (sy - horizonY)));
      ctx.beginPath();
      ctx.moveTo(vanishX - dx, sy);
      ctx.lineTo(vanishX + dx, sy);
      ctx.strokeStyle = 'rgba(255, 234, 0, 0.38)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // 2. Horizon Laser Divider Beam
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(width, horizonY);
    ctx.strokeStyle = 'rgba(255, 0, 127, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // 3. Impact Shockwave Ripple Waves on the Grid Floor
    for (const imp of this.gridImpacts) {
      ctx.save();
      const alpha = Math.max(0, imp.intensity * 0.5);
      ctx.beginPath();
      ctx.ellipse(imp.x, imp.y, imp.radius, imp.radius * 0.55, 0, 0, Math.PI * 2);
      ctx.strokeStyle = imp.color || '#FF007F';
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2;
      ctx.shadowColor = imp.color || '#FF007F';
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.restore();
    }

    // 4. Perspective Ground Grid Floor (with Ball & Impact Warping)
    ctx.save();
    const numLines = 22;
    const numVSteps = 10;
    for (let i = -numLines / 2; i <= numLines / 2; i++) {
      const spreadBottom = center.x + i * 74 + ballNormX * 18;
      ctx.beginPath();
      for (let s = 0; s <= numVSteps; s++) {
        const t = s / numVSteps;
        const basePy = horizonY + Math.pow(t, 1.4) * (height - horizonY);
        let basePx = vanishX + t * (spreadBottom - vanishX);

        // Ball kinetic gravity well
        if (ball) {
          const dX = basePx - ball.x;
          const dY = basePy - ball.y;
          const distBall = Math.hypot(dX, dY);
          if (distBall < 170) {
            const bendFactor = Math.exp(-distBall / 85) * 16 * (1 + ballSpeed / 600);
            basePx += (dX / (distBall || 1)) * bendFactor;
          }
        }

        // Active Impact shockwave wave ripple displacement
        for (const imp of this.gridImpacts) {
          const dX = basePx - imp.x;
          const dY = basePy - imp.y;
          const distImp = Math.hypot(dX, dY);
          const diff = distImp - imp.radius;
          if (Math.abs(diff) < 70) {
            const wave = Math.sin(diff * 0.08) * Math.exp(-Math.pow(diff / 36, 2)) * imp.intensity * 22;
            basePx += (dX / (distImp || 1)) * wave;
          }
        }

        if (s === 0) ctx.moveTo(basePx, basePy);
        else ctx.lineTo(basePx, basePy);
      }

      const edgeFactor = Math.abs(i) / (numLines / 2);
      const lineAlpha = 0.16 + (1 - edgeFactor) * 0.08;
      ctx.strokeStyle = `rgba(255, 0, 127, ${lineAlpha})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Horizontal Perspective Grid Lines (Scrolling towards camera + Wave Warping)
    const scroll = (this.pulsePhase * 36) % 28;
    const numHSteps = 24;
    for (let d = scroll; d < height - horizonY; d += 22) {
      const factor = Math.pow(d / (height - horizonY), 1.6);
      const baseY = horizonY + factor * (height - horizonY);
      ctx.beginPath();
      let totalWarp = 0;

      for (let s = 0; s <= numHSteps; s++) {
        const basePx = (s / numHSteps) * width;
        let py = baseY;

        if (ball) {
          const distToBall = Math.hypot(basePx - ball.x, py - ball.y);
          if (distToBall < 160) {
            const ballWarp = Math.exp(-distToBall / 75) * 14 * Math.sin(this.pulsePhase * 4 + distToBall * 0.06);
            py += ballWarp;
            totalWarp += Math.abs(ballWarp);
          }
        }

        for (const imp of this.gridImpacts) {
          const distImp = Math.hypot(basePx - imp.x, py - imp.y);
          const diff = distImp - imp.radius;
          if (Math.abs(diff) < 70) {
            const wave = Math.sin(diff * 0.09) * Math.exp(-Math.pow(diff / 35, 2)) * imp.intensity * 20;
            py += wave;
            totalWarp += Math.abs(wave);
          }
        }

        if (s === 0) ctx.moveTo(basePx, py);
        else ctx.lineTo(basePx, py);
      }

      const normWarp = Math.min(1.0, totalWarp / 25);
      const baseAlpha = 0.09 + factor * 0.2;
      const finalAlpha = Math.min(0.7, baseAlpha + normWarp * 0.35);

      ctx.strokeStyle = `rgba(0, 245, 255, ${finalAlpha})`;
      ctx.lineWidth = normWarp > 0.15 ? 1.6 : 1.1;
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Frozen: Multi-layer Aurora Borealis waving light curtains, 6-fold crystalline snowflakes & sub-zero cryo matrix
   */
  private renderFrozenAtmosphere(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    center: Point2D,
    radius: number,
    theme: typeof ARENA_AESTHETICS[ArenaAestheticId],
    dt: number,
    slowMotionActive: boolean,
    applyRippleDistortion: (x: number, y: number) => { x: number; y: number }
  ) {
    // 1. Hexagonal Ice Crystalline Grid Lattice
    ctx.save();
    ctx.strokeStyle = slowMotionActive ? 'rgba(56, 189, 248, 0.16)' : 'rgba(56, 189, 248, 0.09)';
    ctx.lineWidth = 1;
    const hexSpacing = 48;
    for (let x = -width; x < width * 2; x += hexSpacing) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + height * 0.577, height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x - height * 0.577, height);
      ctx.stroke();
    }
    for (let y = this.gridOffset * 0.4; y < height; y += hexSpacing * 0.866) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Harmonic Aurora Borealis Light Curtains
    ctx.save();
    const auroraBands = [
      { color: 'rgba(0, 245, 255, 0.12)', baseH: height * 0.28, speed: 1.2, amp: 45, freq: 0.005 },
      { color: 'rgba(45, 212, 191, 0.10)', baseH: height * 0.38, speed: 0.9, amp: 55, freq: 0.004 },
      { color: 'rgba(139, 92, 246, 0.08)', baseH: height * 0.48, speed: 0.7, amp: 65, freq: 0.003 },
    ];

    for (const b of auroraBands) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, b.baseH);
      for (let x = 0; x <= width; x += 25) {
        const wave = Math.sin(x * b.freq + this.pulsePhase * b.speed) * b.amp +
                     Math.cos(x * b.freq * 2.2 - this.pulsePhase * b.speed * 0.7) * (b.amp * 0.4);
        ctx.lineTo(x, b.baseH + wave);
      }
      ctx.lineTo(width, 0);
      ctx.closePath();

      const aGrad = ctx.createLinearGradient(0, 0, 0, b.baseH + b.amp);
      aGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      aGrad.addColorStop(0.5, b.color);
      aGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aGrad;
      ctx.fill();
    }
    ctx.restore();

    // 3. Concentric Expanding Sub-Zero Cryo Rings & Glacial Center Crystal
    ctx.save();
    const safeRadius = Math.max(10, radius * 1.3);
    const cryoR1 = Math.max(1, (this.pulsePhase * 16) % safeRadius);
    const cryoR2 = Math.max(1, ((this.pulsePhase * 16) + radius * 0.65) % safeRadius);

    ctx.strokeStyle = 'rgba(224, 242, 254, 0.1)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(center.x, center.y, cryoR1, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.beginPath();
    ctx.arc(center.x, center.y, cryoR2, 0, Math.PI * 2);
    ctx.stroke();

    const frostArms = 6;
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.08)';
    ctx.lineWidth = 1.5;
    for (let a = 0; a < frostArms; a++) {
      const ang = (a * Math.PI * 2) / frostArms + this.pulsePhase * 0.05;
      const armLen = radius * 0.6;
      ctx.beginPath();
      ctx.moveTo(center.x, center.y);
      ctx.lineTo(center.x + Math.cos(ang) * armLen, center.y + Math.sin(ang) * armLen);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Cybergrid: 360° rotating radar beam, matrix laser scanner, connected PCB circuit traces & kinetic data packets
   */
  private renderCybergridAtmosphere(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    center: Point2D,
    radius: number,
    theme: typeof ARENA_AESTHETICS[ArenaAestheticId],
    dt: number,
    slowMotionActive: boolean,
    applyRippleDistortion: (x: number, y: number) => { x: number; y: number }
  ) {
    const gridSize = 40;

    // 1. Classic Cybergrid with Fluid Lens Refraction
    ctx.strokeStyle = slowMotionActive ? 'rgba(0, 245, 255, 0.15)' : theme.gridLineColor;
    ctx.lineWidth = 1;
    for (let x = this.gridOffset; x < width; x += gridSize) {
      ctx.beginPath();
      const step = 35;
      for (let y = 0; y <= height; y += step) {
        const pt = applyRippleDistortion(x, y);
        if (y === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }
    for (let y = this.gridOffset; y < height; y += gridSize) {
      ctx.beginPath();
      const step = 35;
      for (let x = 0; x <= width; x += step) {
        const pt = applyRippleDistortion(x, y);
        if (x === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }

    // 2. Connected PCB Circuit Traces & Nodes
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.08)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < this.circuitNodes.length; i++) {
      const node = this.circuitNodes[i];
      for (const nIdx of node.neighbors) {
        if (nIdx > i) {
          const target = this.circuitNodes[nIdx];
          ctx.beginPath();
          ctx.moveTo(node.x, node.y);
          // 90-degree orthogonal circuit trace routing
          const midX = (node.x + target.x) / 2;
          ctx.lineTo(midX, node.y);
          ctx.lineTo(midX, target.y);
          ctx.lineTo(target.x, target.y);
          ctx.stroke();
        }
      }
    }

    // Circuit Junction Nodes
    for (const node of this.circuitNodes) {
      ctx.fillStyle = 'rgba(0, 245, 255, 0.15)';
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Kinetic Data Packets Moving Across Circuit Traces
    for (let i = 0; i < this.circuitPackets.length; i++) {
      const p = this.circuitPackets[i];
      p.progress += p.speed * dt;
      if (p.progress >= 1.0) {
        p.progress = 0;
        p.fromIdx = p.toIdx;
        const fromNode = this.circuitNodes[p.fromIdx];
        if (fromNode && fromNode.neighbors.length > 0) {
          p.toIdx = fromNode.neighbors[Math.floor(Math.random() * fromNode.neighbors.length)];
        }
      }

      const from = this.circuitNodes[p.fromIdx];
      const to = this.circuitNodes[p.toIdx];
      if (from && to) {
        const midX = (from.x + to.x) / 2;
        let px = from.x;
        let py = from.y;
        if (p.progress < 0.33) {
          const segT = p.progress / 0.33;
          px = from.x + (midX - from.x) * segT;
          py = from.y;
        } else if (p.progress < 0.66) {
          const segT = (p.progress - 0.33) / 0.33;
          px = midX;
          py = from.y + (to.y - from.y) * segT;
        } else {
          const segT = (p.progress - 0.66) / 0.34;
          px = midX + (to.x - midX) * segT;
          py = to.y;
        }

        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 3. 360° Rotating Holographic Radar Beam
    this.radarScanAngle = (this.radarScanAngle + dt * 1.4) % (Math.PI * 2);
    ctx.save();
    ctx.translate(center.x, center.y);
    const radarRad = radius * 1.15;

    // Phosphor Trail Gradient
    const radarArc = 0.55;
    const radarGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, radarRad);
    radarGrad.addColorStop(0, 'rgba(0, 245, 255, 0.12)');
    radarGrad.addColorStop(1, 'rgba(0, 245, 255, 0)');

    ctx.fillStyle = radarGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radarRad, this.radarScanAngle - radarArc, this.radarScanAngle);
    ctx.closePath();
    ctx.fill();

    // Leading Scan Line
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(this.radarScanAngle) * radarRad, Math.sin(this.radarScanAngle) * radarRad);
    ctx.stroke();
    ctx.restore();

    // 4. Horizontal Matrix Laser Scanner
    this.matrixScanY += this.matrixScanDir * dt * 75;
    if (this.matrixScanY > height) {
      this.matrixScanY = height;
      this.matrixScanDir = -1;
    } else if (this.matrixScanY < 0) {
      this.matrixScanY = 0;
      this.matrixScanDir = 1;
    }

    ctx.save();
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, this.matrixScanY);
    ctx.lineTo(width, this.matrixScanY);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Glitch: Chromatic aberration tear slices, cascading matrix hex/binary code rain & CRT static interference
   */
  private renderGlitchAtmosphere(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    center: Point2D,
    radius: number,
    theme: typeof ARENA_AESTHETICS[ArenaAestheticId],
    dt: number,
    slowMotionActive: boolean,
    applyRippleDistortion: (x: number, y: number) => { x: number; y: number }
  ) {
    const gridSize = 40;

    // 1. Glitch Distorted Jitter Grid
    const jitterX = Math.sin(this.glitchTime * 8) > 0.85 ? (Math.random() - 0.5) * 8 : 0;
    ctx.strokeStyle = slowMotionActive ? 'rgba(0, 255, 102, 0.15)' : theme.gridLineColor;
    ctx.lineWidth = 1;

    for (let x = this.gridOffset + jitterX; x < width; x += gridSize) {
      ctx.beginPath();
      const step = 35;
      for (let y = 0; y <= height; y += step) {
        const pt = applyRippleDistortion(x, y);
        if (y === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }
    for (let y = this.gridOffset; y < height; y += gridSize) {
      ctx.beginPath();
      const step = 35;
      for (let x = 0; x <= width; x += step) {
        const pt = applyRippleDistortion(x, y);
        if (x === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }

    // 2. Cascading Matrix Hexadecimal & Binary Code Rain
    ctx.save();
    ctx.font = 'bold 12px monospace';
    for (const stream of this.glitchRuneStreams) {
      stream.y = (stream.y + stream.speed * dt) % (height + 200);
      stream.lastChange += dt;
      if (stream.lastChange > 0.12) {
        stream.lastChange = 0;
        const hexChars = ['0', '1', 'F', 'A', '7', 'C', 'X', '9', '#', '!', '?', 'Ø', 'Ξ', 'Ψ', 'Δ'];
        const rIdx = Math.floor(Math.random() * stream.chars.length);
        stream.chars[rIdx] = hexChars[Math.floor(Math.random() * hexChars.length)];
      }

      for (let c = 0; c < stream.chars.length; c++) {
        const cy = stream.y - stream.charY[c];
        if (cy < -20 || cy > height + 20) continue;
        const charAlpha = (1 - c / stream.chars.length) * stream.alpha;
        ctx.fillStyle = c === 0 ? '#FFFFFF' : stream.color;
        ctx.globalAlpha = charAlpha;
        ctx.fillText(stream.chars[c], stream.x, cy);
      }
    }
    ctx.restore();

    // 3. Chromatic Aberration Glitch Tears
    if (Math.random() < 0.15) {
      const sliceY = Math.random() * height;
      const sliceH = 6 + Math.random() * 24;
      const sliceOffset = (Math.random() - 0.5) * 22;

      ctx.save();
      // Red shift
      ctx.fillStyle = 'rgba(255, 0, 100, 0.08)';
      ctx.fillRect(sliceOffset, sliceY, width, sliceH);
      // Cyan shift
      ctx.fillStyle = 'rgba(0, 245, 255, 0.08)';
      ctx.fillRect(-sliceOffset, sliceY, width, sliceH);
      ctx.restore();
    }

    // 4. CRT Scanline Interference
    if (Math.sin(this.glitchTime * 5) > 0.7) {
      const bandY = (Math.sin(this.glitchTime * 3) * 0.5 + 0.5) * height;
      ctx.fillStyle = 'rgba(255, 0, 160, 0.05)';
      ctx.fillRect(0, bandY, width, 14);
    }
  }

  private renderAmbientParticles(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    theme: typeof ARENA_AESTHETICS[ArenaAestheticId],
    dt: number
  ) {
    for (const p of this.ambientParticles) {
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.life = 0;
        p.x = Math.random() * width;
        p.y = theme.ambientType === 'ember' ? height + 10 : (theme.ambientType === 'ice_crystal' ? -10 : Math.random() * height);
      }

      // Movement dynamics based on ambient type
      if (theme.ambientType === 'ember') {
        p.x += Math.sin(p.seed + p.life * 2) * 0.8 + p.vx * dt;
        p.y += p.vy * dt;
      } else if (theme.ambientType === 'spore') {
        p.x += Math.cos(p.seed + p.life * 1.2) * 1.1 + p.vx * dt;
        p.y += Math.sin(p.seed + p.life * 1.5) * 1.1 + p.vy * dt;
      } else if (theme.ambientType === 'glitch') {
        if (Math.sin(p.seed + p.life * 6) > 0.8) {
          p.x += (Math.random() - 0.5) * 14;
        }
      } else if (theme.ambientType === 'ice_crystal') {
        // Slow gentle icy drift with subtle horizontal snowflake wobble
        p.x += Math.sin(p.seed + p.life * 1.1) * 0.45 + p.vx * dt;
        p.y += p.vy * dt;
      } else if (theme.ambientType === 'synth_spark') {
        // Neon prism rising sparkle
        p.x += Math.sin(p.seed + p.life * 2.5) * 0.6 + p.vx * dt;
        p.y += p.vy * dt;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      // Wrap around
      if (p.x < 0) p.x = width;
      if (p.x > width) p.x = 0;
      if (p.y < 0) p.y = height;
      if (p.y > height) p.y = 0;

      // Alpha fade curve
      const progress = p.life / p.maxLife;
      const alpha = Math.sin(progress * Math.PI) * p.maxAlpha;

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);

      if (theme.ambientType === 'glitch') {
        // Render digital square glitch pixel
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size * 0.8);
      } else if (theme.ambientType === 'ice_crystal') {
        // Render slow-moving sub-zero ice snowflake/diamond crystal
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.seed + p.life * 0.4);
        ctx.strokeStyle = p.color;
        ctx.fillStyle = 'rgba(224, 242, 254, 0.4)';
        ctx.lineWidth = 1;
        ctx.shadowColor = '#38BDF8';
        ctx.shadowBlur = 8;

        // 6-pointed mini snowflake or crystal cross
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.6, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.6, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, -s * 1.3);
        ctx.lineTo(0, s * 1.3);
        ctx.moveTo(-s * 1.3, 0);
        ctx.lineTo(s * 1.3, 0);
        ctx.stroke();
        ctx.restore();
      } else if (theme.ambientType === 'synth_spark') {
        // Render retro 4-pointed neon diamond sparkle
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.seed + p.life * 0.8);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.3, -s * 0.3);
        ctx.lineTo(s, 0);
        ctx.lineTo(s * 0.3, s * 0.3);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.3, s * 0.3);
        ctx.lineTo(-s, 0);
        ctx.lineTo(-s * 0.3, -s * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = theme.ambientType === 'ember' ? 8 : 4;
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderArenaPolygon(
    ctx: CanvasRenderingContext2D,
    vertices: ArenaVertex[],
    players: Player[],
    dt: number,
    chaosEventState?: ChaosEventState | null
  ) {
    const count = vertices.length;
    if (count < 2) return;

    const playersMap = new Map(players.map((p) => [p.id, p]));
    const now = Date.now();
    const isChaosActive = Boolean(chaosEventState?.active);

    // Draw inner polygon subtle fill
    ctx.beginPath();
    ctx.moveTo(vertices[0].x, vertices[0].y);
    for (let i = 1; i < count; i++) {
      ctx.lineTo(vertices[i].x, vertices[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = isChaosActive ? 'rgba(255, 0, 127, 0.04)' : 'rgba(0, 245, 255, 0.02)';
    ctx.fill();

    // Draw individual player walls, shields, and paddles
    for (let i = 0; i < count; i++) {
      const v0 = vertices[i];
      const v1 = vertices[(i + 1) % count];
      const player = playersMap.get(v0.playerId);
      
      // Dynamic Chaos Color Shifting for players
      let playerColor = player?.color || '#00F5FF';
      if (isChaosActive && chaosEventState) {
        const shiftHue = (chaosEventState.colorShiftProgress * 360 + i * (360 / Math.max(1, count))) % 360;
        playerColor = `hsl(${shiftHue}, 100%, 60%)`;
      }
      const isLocal = player?.isMe;

      // Base Wall Line (dim)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(v0.x, v0.y);
      ctx.lineTo(v1.x, v1.y);
      ctx.strokeStyle = playerColor;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();

      // AEGIS SHIELD BARRIER (if active on this player's wall)
      if (player && player.hasShield && !player.isEliminated) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(v0.x, v0.y);
        ctx.lineTo(v1.x, v1.y);
        ctx.strokeStyle = '#FFB800';
        ctx.lineWidth = 6;
        ctx.shadowColor = '#FFB800';
        ctx.shadowBlur = 18;
        ctx.globalAlpha = 0.85 + Math.sin(this.pulsePhase * 2) * 0.15;
        ctx.stroke();

        // Shimmering Hex forcefield layer
        ctx.beginPath();
        ctx.moveTo(v0.x, v0.y);
        ctx.lineTo(v1.x, v1.y);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Shield Status Icon/Badge in center of wall
        const midWallX = (v0.x + v1.x) / 2;
        const midWallY = (v0.y + v1.y) / 2;
        ctx.beginPath();
        ctx.arc(midWallX, midWallY, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#FFB800';
        ctx.shadowColor = '#FFB800';
        ctx.shadowBlur = 12;
        ctx.fill();

        ctx.restore();
      }

      // Vertex Corner Node
      ctx.save();
      ctx.beginPath();
      ctx.arc(v0.x, v0.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = playerColor;
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.restore();

      if (player && !player.isEliminated) {
        const hasDoublePaddle = Boolean(player.doublePaddleUntil && player.doublePaddleUntil > now);

        // Active Paddle
        const { p1, p2 } = getPaddleSegment(
          v0,
          v1,
          player.paddlePos,
          player.paddleWidth || 0.25
        );

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = hasDoublePaddle ? '#39FF14' : playerColor;
        ctx.lineWidth = isLocal ? 10 : 8;
        ctx.lineCap = 'round';
        ctx.shadowColor = hasDoublePaddle ? '#39FF14' : playerColor;
        ctx.shadowBlur = hasDoublePaddle ? 26 : isLocal ? 20 : 12;
        ctx.stroke();

        // Inner white highlight for local paddle / double paddle
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = isLocal ? 4 : 2.5;
        ctx.lineCap = 'round';
        ctx.stroke();

        // 2X Paddle electric spark overlay
        if (hasDoublePaddle) {
          ctx.beginPath();
          ctx.arc((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, 8, 0, Math.PI * 2);
          ctx.fillStyle = '#39FF14';
          ctx.shadowBlur = 16;
          ctx.fill();
        }

        ctx.restore();

        // Wall Info: Player Name, Buffs & Life Pips
        const midX = (v0.x + v1.x) / 2;
        const midY = (v0.y + v1.y) / 2;
        const edx = v1.x - v0.x;
        const edy = v1.y - v0.y;
        const edgeLen = Math.hypot(edx, edy) || 1;
        const outNx = edy / edgeLen;
        const outNy = -edx / edgeLen;

        const labelX = midX + outNx * 24;
        const labelY = midY + outNy * 24;

        ctx.save();
        ctx.font = isLocal ? 'bold 13px sans-serif' : '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isLocal ? '#FFFFFF' : playerColor;
        ctx.shadowColor = playerColor;
        ctx.shadowBlur = isLocal ? 10 : 4;
        let displayName = (isLocal ? '★ ' : '') + player.name;
        if (player.hasShield) displayName += ' 🛡️';
        if (hasDoublePaddle) displayName += ' ⚡2X';
        ctx.fillText(displayName, labelX, labelY);

        // Render Lives Pips
        const pipRadius = 4;
        const pipSpacing = 12;
        const totalPipsW = (player.maxLives - 1) * pipSpacing;
        const startPipX = labelX - totalPipsW / 2;
        const pipY = labelY + (outNy > 0 ? 14 : -14);

        for (let l = 0; l < player.maxLives; l++) {
          const px = startPipX + l * pipSpacing;
          const hasLife = l < player.lives;
          ctx.beginPath();
          ctx.arc(px, pipY, pipRadius, 0, Math.PI * 2);
          if (hasLife) {
            ctx.fillStyle = playerColor;
            ctx.shadowColor = playerColor;
            ctx.shadowBlur = 8;
            ctx.fill();
          } else {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }

        // Render Ping directly underneath the Life Pips on the 8-gon perimeter
        const peerPing = player.isMe ? 18 : player.isBot ? 1 : Math.max(12, Math.round(18 + (Math.abs(player.name.charCodeAt(0) % 15) - 7)));
        const pingY = pipY + (outNy > 0 ? 11 : -11);
        ctx.font = 'bold 8.5px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const pingColor = peerPing < 45 ? '#34D399' : peerPing < 90 ? '#00F5FF' : '#FBBF24';
        ctx.fillStyle = pingColor;
        ctx.shadowColor = pingColor;
        ctx.shadowBlur = 4;
        ctx.fillText(`${peerPing}ms`, labelX, pingY);
        ctx.restore();
      }
    }
  }

  private renderGhostPaddles(
    ctx: CanvasRenderingContext2D,
    ghostPaddles: GhostPaddleIndicator[],
    dt: number
  ) {
    if (!ghostPaddles || ghostPaddles.length === 0) return;

    for (const ghost of ghostPaddles) {
      if (ghost.fadingProgress >= 1) continue;

      const remainingRatio = Math.max(0, 1 - ghost.fadingProgress);
      // Spectral shimmer alpha
      const flicker = Math.sin(this.pulsePhase * 6 + ghost.wallIndex * 2) * 0.15 + 0.85;
      const baseAlpha = remainingRatio * flicker;

      // 1. Ghost Wall Boundary Line (Ethereal Phantom Segment)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ghost.v0.x, ghost.v0.y);
      ctx.lineTo(ghost.v1.x, ghost.v1.y);
      ctx.strokeStyle = ghost.playerColor;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 8]);
      ctx.globalAlpha = baseAlpha * 0.45;
      ctx.shadowColor = ghost.playerColor;
      ctx.shadowBlur = 14;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 2. Ghost Paddle Segment
      const { p1, p2 } = getPaddleSegment(
        ghost.v0,
        ghost.v1,
        ghost.paddlePos,
        ghost.paddleWidth || 0.25
      );

      ctx.save();
      // Outer Spectral Hologram Glow
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = ghost.playerColor;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.globalAlpha = baseAlpha * 0.7;
      ctx.shadowColor = ghost.playerColor;
      ctx.shadowBlur = 24;
      ctx.stroke();

      // Inner Glitch Core (Pulsing dashed cyan / phantom white)
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.setLineDash([4, 4]);
      ctx.globalAlpha = baseAlpha * 0.9;
      ctx.stroke();
      ctx.setLineDash([]);

      // Paddle Ends Target Markers (Subtle ethereal dots)
      ctx.beginPath();
      ctx.arc(p1.x, p1.y, 3, 0, Math.PI * 2);
      ctx.arc(p2.x, p2.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = baseAlpha * 0.8;
      ctx.shadowColor = ghost.playerColor;
      ctx.shadowBlur = 8;
      ctx.fill();

      ctx.restore();
    }
  }

  private renderPowerUps(ctx: CanvasRenderingContext2D, powerups: PowerUpInfo[], dt: number) {
    for (const pup of powerups) {
      pup.rotation += dt * 2.5;
      pup.pulse = (pup.pulse + dt * 4) % (Math.PI * 2);
      const lifeRatio = Math.max(0, pup.duration / pup.maxDuration);

      ctx.save();
      ctx.translate(pup.x, pup.y);

      // Pulsing outer halo ring
      const pulseRadius = pup.radius + 8 + Math.sin(pup.pulse) * 3;
      ctx.beginPath();
      ctx.arc(0, 0, pulseRadius, 0, Math.PI * 2);
      ctx.strokeStyle = pup.color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.5 * lifeRatio;
      ctx.shadowColor = pup.color;
      ctx.shadowBlur = 20;
      ctx.stroke();

      // Rotating dashed energy ring
      ctx.save();
      ctx.rotate(pup.rotation);
      ctx.beginPath();
      ctx.arc(0, 0, pup.radius + 3, 0, Math.PI * 2);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.globalAlpha = 0.7;
      ctx.stroke();
      ctx.restore();

      // Solid Core Orb
      ctx.beginPath();
      ctx.arc(0, 0, pup.radius, 0, Math.PI * 2);
      ctx.fillStyle = pup.color;
      ctx.globalAlpha = 0.85;
      ctx.shadowColor = pup.color;
      ctx.shadowBlur = 18;
      ctx.fill();

      // Inner white core
      ctx.beginPath();
      ctx.arc(0, 0, pup.radius * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = 0.95;
      ctx.fill();

      // Icon Text/Glyph
      ctx.save();
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#000000';
      ctx.globalAlpha = 1.0;
      const glyph = pup.type === 'double_paddle' ? '2X' : pup.type === 'slow_motion' ? '⏱' : '🛡';
      ctx.fillText(glyph, 0, 0);
      ctx.restore();

      // Floating Short Name tag above power-up
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = pup.color;
      ctx.globalAlpha = 0.9 * lifeRatio;
      ctx.shadowColor = pup.color;
      ctx.shadowBlur = 10;
      const cfg = POWERUP_CONFIGS[pup.type];
      ctx.fillText(cfg.shortName, 0, -pup.radius - 10);

      // Remaining lifespan arc below
      ctx.beginPath();
      ctx.arc(0, 0, pup.radius + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * lifeRatio);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.8;
      ctx.stroke();

      ctx.restore();
    }
  }

  private renderTraps(ctx: CanvasRenderingContext2D, traps: TrapInfo[], dt: number) {
    for (const trap of traps) {
      trap.angle += trap.angularSpeed * dt;
      trap.pulse = (trap.pulse + dt * 4) % (Math.PI * 2);

      const lifeRatio = Math.max(0, trap.duration / trap.maxDuration);

      if (trap.type === 'peg') {
        // PEG BUMPER
        ctx.save();
        ctx.translate(trap.x, trap.y);

        // Outer glow halo
        ctx.beginPath();
        ctx.arc(0, 0, trap.radius + 6 + Math.sin(trap.pulse) * 3, 0, Math.PI * 2);
        ctx.strokeStyle = trap.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.6 * lifeRatio;
        ctx.shadowColor = trap.color;
        ctx.shadowBlur = 15;
        ctx.stroke();

        // Solid neon core
        ctx.beginPath();
        ctx.arc(0, 0, trap.radius, 0, Math.PI * 2);
        ctx.fillStyle = trap.color;
        ctx.globalAlpha = 0.9;
        ctx.fill();

        // Inner white center pin
        ctx.beginPath();
        ctx.arc(0, 0, trap.radius * 0.4, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        // Remaining life arc
        ctx.beginPath();
        ctx.arc(0, 0, trap.radius + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * lifeRatio);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.8;
        ctx.stroke();

        ctx.restore();
      } else if (trap.type === 'gravity_well') {
        // GRAVITY WELL VORTEX
        ctx.save();
        ctx.translate(trap.x, trap.y);

        // Pulsating gravity field rings
        for (let r = 1; r <= 3; r++) {
          const ringRad = 20 + r * 28 + (trap.pulse * 8) % 28;
          ctx.beginPath();
          ctx.arc(0, 0, ringRad, 0, Math.PI * 2);
          ctx.strokeStyle = trap.color;
          ctx.globalAlpha = (1 - (ringRad - 20) / 90) * 0.4 * lifeRatio;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 8]);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        // Swirling Singularity Core
        ctx.rotate(trap.angle);
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fillStyle = '#0F051D';
        ctx.fill();
        ctx.strokeStyle = trap.color;
        ctx.lineWidth = 4;
        ctx.shadowColor = trap.color;
        ctx.shadowBlur = 20;
        ctx.stroke();

        // Vortex spiral arms
        for (let a = 0; a < 3; a++) {
          ctx.rotate((Math.PI * 2) / 3);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(15, 10, 24, 0);
          ctx.strokeStyle = '#FF00FF';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }

        ctx.restore();
      } else if (trap.type === 'spinner') {
        // BLADE SPINNER
        ctx.save();
        ctx.translate(trap.x, trap.y);
        ctx.rotate(trap.angle);

        const halfLen = trap.radius;

        // Glowing dual kinetic bar
        ctx.beginPath();
        ctx.moveTo(-halfLen, 0);
        ctx.lineTo(halfLen, 0);
        ctx.strokeStyle = trap.color;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.shadowColor = trap.color;
        ctx.shadowBlur = 18;
        ctx.stroke();

        // White core laser
        ctx.beginPath();
        ctx.moveTo(-halfLen + 4, 0);
        ctx.lineTo(halfLen - 4, 0);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Blade tip orbs
        ctx.beginPath();
        ctx.arc(-halfLen, 0, 7, 0, Math.PI * 2);
        ctx.arc(halfLen, 0, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        // Center pivot
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#1A1A2E';
        ctx.fill();
        ctx.strokeStyle = trap.color;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.restore();
      }
    }
  }

  private renderBall(
    ctx: CanvasRenderingContext2D,
    ball: Ball,
    slowMotionActive: boolean = false,
    chaosEventState?: ChaosEventState | null
  ) {
    const isChaos = Boolean(chaosEventState?.active);
    const chaosChroma = isChaos
      ? `hsl(${((chaosEventState?.colorShiftProgress || 0) * 360 * 2) % 360}, 100%, 65%)`
      : null;

    // 1. Ball Trail
    if (ball.trail && ball.trail.length > 0) {
      for (let i = 0; i < ball.trail.length; i++) {
        const tr = ball.trail[i];
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, tr.radius, 0, Math.PI * 2);
        ctx.fillStyle = slowMotionActive ? '#00F5FF' : chaosChroma || tr.color || '#00F5FF';
        ctx.globalAlpha = tr.alpha * 0.6;
        ctx.fill();
      }
      ctx.globalAlpha = 1.0;
    }

    // 2. Chrono Warp Slowdown Distortion Field (if active)
    if (slowMotionActive) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.radius * 3.2, 0, Math.PI * 2);
      ctx.strokeStyle = '#00F5FF';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 3. Ball Outer Aura
    ctx.save();
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius * 2.2, 0, Math.PI * 2);
    const ballGlow = ctx.createRadialGradient(
      ball.x,
      ball.y,
      ball.radius * 0.5,
      ball.x,
      ball.y,
      ball.radius * 2.2
    );
    const primaryGlow = slowMotionActive ? '#00F5FF' : chaosChroma || ball.lastHitColor || '#00F5FF';
    ballGlow.addColorStop(0, primaryGlow);
    ballGlow.addColorStop(1, 'rgba(0, 245, 255, 0)');
    ctx.fillStyle = ballGlow;
    ctx.fill();

    // 4. Ball Core
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = primaryGlow;
    ctx.shadowBlur = isChaos ? 32 : 24;
    ctx.fill();

    // 5. Shimmering quantum crosshair orbit during chaos event
    if (isChaos) {
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.radius * 1.65, 0, Math.PI * 2);
      ctx.strokeStyle = chaosChroma || '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  private renderParticles(ctx: CanvasRenderingContext2D, particles: Particle[]) {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);

      if (p.type === 'ring' || p.type === 'shockwave') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.stroke();
      } else if (p.type === 'shatter' && p.polygonPoints) {
        ctx.translate(p.x, p.y);
        if (p.rotation !== undefined) ctx.rotate(p.rotation);
        ctx.beginPath();
        ctx.moveTo(p.polygonPoints[0].x, p.polygonPoints[0].y);
        for (let k = 1; k < p.polygonPoints.length; k++) {
          ctx.lineTo(p.polygonPoints[k].x, p.polygonPoints[k].y);
        }
        ctx.closePath();
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.fill();
      } else {
        // Spark
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderSaboteurCursor(
    ctx: CanvasRenderingContext2D,
    cursor: { x: number; y: number; activeTrap: TrapType; canPlace: boolean },
    center: Point2D,
    radius: number
  ) {
    const cfg = TRAP_CONFIGS[cursor.activeTrap];
    const previewColor = cursor.canPlace ? cfg.color : '#FF0055';

    ctx.save();
    ctx.translate(cursor.x, cursor.y);

    // Crosshair target
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.strokeStyle = previewColor;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Cross ticks
    ctx.beginPath();
    ctx.moveTo(-32, 0); ctx.lineTo(-24, 0);
    ctx.moveTo(24, 0); ctx.lineTo(32, 0);
    ctx.moveTo(0, -32); ctx.lineTo(0, -24);
    ctx.moveTo(0, 24); ctx.lineTo(0, 32);
    ctx.strokeStyle = previewColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Trap hologram preview
    ctx.globalAlpha = 0.5;
    if (cursor.activeTrap === 'peg') {
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fillStyle = previewColor;
      ctx.fill();
    } else if (cursor.activeTrap === 'gravity_well') {
      ctx.beginPath();
      ctx.arc(0, 0, 40, 0, Math.PI * 2);
      ctx.strokeStyle = previewColor;
      ctx.stroke();
    } else if (cursor.activeTrap === 'spinner') {
      ctx.beginPath();
      ctx.moveTo(-38, 0);
      ctx.lineTo(38, 0);
      ctx.strokeStyle = previewColor;
      ctx.lineWidth = 8;
      ctx.stroke();
    }

    // Status label
    ctx.globalAlpha = 1.0;
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = previewColor;
    ctx.fillText(
      cursor.canPlace ? `[CLICK] PLACE ${cfg.name.toUpperCase()}` : '[TOO CLOSE / OUT OF BOUNDS]',
      0,
      44
    );

    ctx.restore();
  }

  private renderSupernovaHazard(
    ctx: CanvasRenderingContext2D,
    supernova: SupernovaHazard,
    dt: number,
    arenaRadius: number,
    theme: typeof ARENA_AESTHETICS[ArenaAestheticId]
  ) {
    const { x, y, radius, state, pulseRadius, pulseActive, pulseProgress } = supernova;
    const isCritical = state === 'critical';
    const isErupting = state === 'erupting';
    const isCooldown = state === 'cooldown';

    ctx.save();

    // 1. Accretion Disk & Solar Plasma Filaments (Rotating Corona)
    const numCoronaArms = 8;
    const coronaRot = this.pulsePhase * (isCritical ? 3.5 : isErupting ? 6.0 : 1.2);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(coronaRot);

    for (let i = 0; i < numCoronaArms; i++) {
      const angle = (i * Math.PI * 2) / numCoronaArms;
      const armLength = radius * (1.8 + Math.sin(this.pulsePhase * 4 + i) * 0.4);
      const armWidth = 3 + Math.sin(this.pulsePhase * 3 + i) * 1.5;

      const flareGrad = ctx.createLinearGradient(0, 0, Math.cos(angle) * armLength, Math.sin(angle) * armLength);
      flareGrad.addColorStop(0, isCritical ? '#FFD700' : isErupting ? '#FFFFFF' : '#A855F7');
      flareGrad.addColorStop(0.6, isCritical ? '#FF007F' : '#9333EA');
      flareGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle) * armLength, Math.sin(angle) * armLength);
      ctx.strokeStyle = flareGrad;
      ctx.lineWidth = armWidth;
      ctx.stroke();
    }
    ctx.restore();

    // 2. Cosmic Core Glow & Energy Pulsing Star
    const corePulse = Math.sin(this.pulsePhase * (isCritical ? 12 : 3)) * (isCritical ? 6 : 3);
    const curCoreR = Math.max(14, radius + corePulse);

    const starGlow = ctx.createRadialGradient(x, y, 2, x, y, curCoreR * 2.6);
    if (isCritical) {
      starGlow.addColorStop(0, '#FFFFFF');
      starGlow.addColorStop(0.3, '#FFD700');
      starGlow.addColorStop(0.7, '#FF007F');
      starGlow.addColorStop(1, 'rgba(255, 0, 127, 0)');
    } else if (isErupting) {
      starGlow.addColorStop(0, '#FFFFFF');
      starGlow.addColorStop(0.4, '#00F5FF');
      starGlow.addColorStop(0.8, '#A855F7');
      starGlow.addColorStop(1, 'rgba(168, 85, 247, 0)');
    } else {
      starGlow.addColorStop(0, '#FFFFFF');
      starGlow.addColorStop(0.35, '#C084FC');
      starGlow.addColorStop(0.75, '#7E22CE');
      starGlow.addColorStop(1, 'rgba(126, 34, 206, 0)');
    }

    ctx.beginPath();
    ctx.arc(x, y, curCoreR * 2.6, 0, Math.PI * 2);
    ctx.fillStyle = starGlow;
    ctx.fill();

    // White-Hot Star Center
    ctx.beginPath();
    ctx.arc(x, y, curCoreR * 0.8, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = isCritical ? '#FFD700' : isErupting ? '#00F5FF' : '#A855F7';
    ctx.shadowBlur = isCritical ? 32 : 20;
    ctx.fill();

    // 3. Segmented Charge Meter / Instability Arc around core
    const gaugeRadius = radius * 2.2;
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (Math.PI * 2) * (supernova.state === 'charging' || isCritical ? pulseProgress : 1.0);

    ctx.beginPath();
    ctx.arc(x, y, gaugeRadius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 3;
    ctx.stroke();

    if (supernova.state === 'charging' || isCritical) {
      ctx.beginPath();
      ctx.arc(x, y, gaugeRadius, startAngle, endAngle);
      ctx.strokeStyle = isCritical ? '#FFD700' : '#A855F7';
      ctx.lineWidth = isCritical ? 4.5 : 3.5;
      ctx.shadowColor = isCritical ? '#FFD700' : '#A855F7';
      ctx.shadowBlur = isCritical ? 18 : 8;
      ctx.stroke();
    }

    // 4. Tactical Status / Warning Readout HUD
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    let statusText = 'SUPERNOVA';
    let statusColor = '#C084FC';

    if (isCritical) {
      statusText = 'CRITICAL MASS!';
      statusColor = '#FFD700';
    } else if (isErupting) {
      statusText = 'BLAST WAVE';
      statusColor = '#00F5FF';
    } else if (isCooldown) {
      statusText = 'COOLING';
      statusColor = '#94A3B8';
    } else {
      statusText = `SUPERNOVA ${Math.floor(pulseProgress * 100)}%`;
    }

    ctx.fillStyle = statusColor;
    ctx.shadowColor = statusColor;
    ctx.shadowBlur = isCritical ? 10 : 4;
    ctx.fillText(statusText, x, y + gaugeRadius + 14);

    // 5. Expanding Thermonuclear Shockwave Pulse
    if (pulseActive && pulseRadius > 0) {
      const waveAlpha = Math.max(0, 1 - (pulseProgress || 0) * 0.95);

      // A. Outer Intense Shockwave Edge Ring
      ctx.beginPath();
      ctx.arc(x, y, pulseRadius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 255, 255, ${waveAlpha})`;
      ctx.lineWidth = 4.5 * waveAlpha;
      ctx.shadowColor = '#FFD700';
      ctx.shadowBlur = 24;
      ctx.stroke();

      // B. Secondary Colored Plasma Ring
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0, pulseRadius - 8), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(168, 85, 247, ${waveAlpha * 0.85})`;
      ctx.lineWidth = 8 * waveAlpha;
      ctx.shadowColor = '#A855F7';
      ctx.shadowBlur = 16;
      ctx.stroke();

      // C. Shimmering Concentric Shockwave Ripple
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0, pulseRadius - 20), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0, 245, 255, ${waveAlpha * 0.5})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.stroke();
      ctx.setLineDash([]);

      // D. Radial Blast Rays
      const numRays = 16;
      for (let r = 0; r < numRays; r++) {
        const rayAngle = (r * Math.PI * 2) / numRays + this.pulsePhase * 0.2;
        const rInner = Math.max(radius * 2, pulseRadius - 40);
        const rOuter = pulseRadius;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(rayAngle) * rInner, y + Math.sin(rayAngle) * rInner);
        ctx.lineTo(x + Math.cos(rayAngle) * rOuter, y + Math.sin(rayAngle) * rOuter);
        ctx.strokeStyle = `rgba(255, 215, 0, ${waveAlpha * 0.6})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private renderAestheticTransition(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    center: Point2D,
    dt: number
  ) {
    if (!this.transitionState) return;

    const trans = this.transitionState;
    trans.elapsed += dt;
    trans.progress = Math.min(1.0, trans.elapsed / trans.duration);

    const toTheme = ARENA_AESTHETICS[trans.toAesthetic] || ARENA_AESTHETICS.cybergrid;

    // 1. Step Shockwave Ripples
    for (const wave of trans.shockwaves) {
      if (trans.elapsed >= wave.delay) {
        wave.radius += wave.speed * dt;
      }
    }

    ctx.save();

    // 2. Fullscreen Radial Flare / Screen-Wide Color Flash
    const flashCurve = Math.max(0, Math.pow(1 - trans.progress, 2.8));
    if (flashCurve > 0.005) {
      // A. Radial Core Flare
      const maxRadius = Math.max(20, Math.max(width, height) * 1.15);
      const radialFlare = ctx.createRadialGradient(
        center.x,
        center.y,
        0,
        center.x,
        center.y,
        maxRadius
      );
      radialFlare.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, flashCurve * 1.1)})`);
      radialFlare.addColorStop(0.2, interpolateRgba(toTheme.primaryColor, '#FFFFFF', 0.6).replace(/[\d.]+\)$/, `${(flashCurve * 0.9).toFixed(3)})`));
      radialFlare.addColorStop(0.55, toTheme.primaryColor.startsWith('#')
        ? interpolateRgba(toTheme.primaryColor, toTheme.secondaryColor, 0.4).replace(/[\d.]+\)$/, `${(flashCurve * 0.6).toFixed(3)})`)
        : `rgba(255, 0, 127, ${(flashCurve * 0.5).toFixed(3)})`);
      radialFlare.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = radialFlare;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      // B. Screen-wide Color Tint Wash
      ctx.save();
      ctx.fillStyle = interpolateRgba(toTheme.primaryColor, '#FFFFFF', 0.3).replace(/[\d.]+\)$/, `${(flashCurve * 0.32).toFixed(3)})`);
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      // C. Chromatic Aberration Scanline Streaks
      const numStreaks = 8;
      for (let s = 0; s < numStreaks; s++) {
        const streakY = ((s * 137.5 + trans.elapsed * 500) % height);
        const streakH = 2 + (s % 3) * 2;
        const streakAlpha = flashCurve * (0.15 + (s % 2) * 0.15);
        ctx.fillStyle = s % 2 === 0 ? `rgba(0, 245, 255, ${streakAlpha})` : `rgba(255, 0, 127, ${streakAlpha})`;
        ctx.fillRect(0, streakY, width, streakH);
      }
    }

    // 3. Screen-Wide Expanding Shockwave Rings & Outer Photon Flares
    for (const wave of trans.shockwaves) {
      if (wave.radius > 0 && wave.radius < wave.maxRadius) {
        const waveAlpha = Math.max(0, 1 - wave.radius / wave.maxRadius);
        const currentLineWidth = Math.max(2, wave.lineWidth * waveAlpha);

        // A. Primary High-Energy Shockwave Arc
        ctx.beginPath();
        ctx.arc(center.x, center.y, Math.max(0.1, wave.radius), 0, Math.PI * 2);
        ctx.strokeStyle = interpolateRgba(wave.color, '#FFFFFF', 0.4).replace(/[\d.]+\)$/, `${(waveAlpha * 0.95).toFixed(3)})`);
        ctx.lineWidth = currentLineWidth;
        ctx.shadowColor = wave.color;
        ctx.shadowBlur = 24 * waveAlpha;
        ctx.stroke();

        // B. Secondary Colored Plasma Ring
        if (wave.radius > 16) {
          ctx.beginPath();
          ctx.arc(center.x, center.y, Math.max(0.1, wave.radius - 12), 0, Math.PI * 2);
          ctx.strokeStyle = interpolateRgba(wave.secondaryColor, wave.color, 0.5).replace(/[\d.]+\)$/, `${(waveAlpha * 0.65).toFixed(3)})`);
          ctx.lineWidth = currentLineWidth * 1.5;
          ctx.shadowColor = wave.secondaryColor;
          ctx.shadowBlur = 16 * waveAlpha;
          ctx.stroke();
        }

        // C. Segmented Photon Trail Ring
        if (wave.radius > 32) {
          ctx.beginPath();
          ctx.arc(center.x, center.y, Math.max(0.1, wave.radius - 26), 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 255, 255, ${(waveAlpha * 0.45).toFixed(3)})`;
          ctx.lineWidth = 2.5;
          ctx.setLineDash([12, 16]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }

    // 4. Starburst Hyperdrive Laser Rays
    if (trans.progress < 0.75) {
      const rayFade = Math.max(0, 1 - trans.progress / 0.75);
      const numRays = 28;
      for (let r = 0; r < numRays; r++) {
        const rayAngle = (r * Math.PI * 2) / numRays + trans.elapsed * 0.8;
        const innerR = 30 + trans.elapsed * 120;
        const outerR = Math.min(Math.max(width, height), innerR + 180 + Math.sin(r * 3 + trans.elapsed * 6) * 60);

        ctx.beginPath();
        ctx.moveTo(center.x + Math.cos(rayAngle) * innerR, center.y + Math.sin(rayAngle) * innerR);
        ctx.lineTo(center.x + Math.cos(rayAngle) * outerR, center.y + Math.sin(rayAngle) * outerR);
        ctx.strokeStyle = r % 2 === 0
          ? interpolateRgba(toTheme.primaryColor, '#FFFFFF', 0.5).replace(/[\d.]+\)$/, `${(rayFade * 0.6).toFixed(3)})`)
          : interpolateRgba(toTheme.secondaryColor, '#FFFFFF', 0.3).replace(/[\d.]+\)$/, `${(rayFade * 0.4).toFixed(3)})`);
        ctx.lineWidth = (r % 3 === 0 ? 3 : 1.5) * rayFade;
        ctx.stroke();
      }
    }

    // 5. Update & Render Transition Warp Particles
    for (let i = this.transitionWarpParticles.length - 1; i >= 0; i--) {
      const p = this.transitionWarpParticles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.97;
      p.vy *= 0.97;
      const pAlpha = Math.max(0, 1 - p.life / p.maxLife);

      if (pAlpha <= 0 || p.life >= p.maxLife) {
        this.transitionWarpParticles.splice(i, 1);
        continue;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.5, p.size * (0.5 + pAlpha * 0.5)), 0, Math.PI * 2);
      ctx.fillStyle = interpolateRgba(p.color, '#FFFFFF', 0.3).replace(/[\d.]+\)$/, `${pAlpha.toFixed(3)})`);
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10 * pAlpha;
      ctx.fill();
    }

    // 6. Tactical Holographic "ARENA SHIFT PROTOCOL" HUD Announcement
    if (trans.progress < 0.95) {
      const enter = Math.min(1, trans.elapsed / 0.22);
      const exit = Math.max(0, (0.95 - trans.progress) / 0.25);
      const bannerAlpha = Math.min(enter, exit);

      if (bannerAlpha > 0.01) {
        const boxW = Math.min(width * 0.85, 380);
        const boxH = 68;
        const boxX = center.x - boxW / 2;
        const boxY = center.y - 125;

        ctx.save();
        ctx.globalAlpha = bannerAlpha;

        // Background card
        ctx.fillStyle = 'rgba(5, 5, 12, 0.82)';
        ctx.strokeStyle = toTheme.primaryColor;
        ctx.lineWidth = 1.5;
        ctx.shadowColor = toTheme.primaryColor;
        ctx.shadowBlur = 16 * bannerAlpha;

        // Rounded box with safe fallback
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(boxX, boxY, boxW, boxH, Math.min(12, boxH / 2));
        } else {
          ctx.rect(boxX, boxY, boxW, boxH);
        }
        ctx.fill();
        ctx.stroke();

        // Corner Tech Accents
        const cLen = 10;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;

        // Top-left
        ctx.beginPath();
        ctx.moveTo(boxX, boxY + cLen);
        ctx.lineTo(boxX, boxY);
        ctx.lineTo(boxX + cLen, boxY);
        ctx.stroke();

        // Top-right
        ctx.beginPath();
        ctx.moveTo(boxX + boxW - cLen, boxY);
        ctx.lineTo(boxX + boxW, boxY);
        ctx.lineTo(boxX + boxW, boxY + cLen);
        ctx.stroke();

        // Bottom-left
        ctx.beginPath();
        ctx.moveTo(boxX, boxY + boxH - cLen);
        ctx.lineTo(boxX, boxY + boxH);
        ctx.lineTo(boxX + cLen, boxY + boxH);
        ctx.stroke();

        // Bottom-right
        ctx.beginPath();
        ctx.moveTo(boxX + boxW - cLen, boxY + boxH);
        ctx.lineTo(boxX + boxW, boxY + boxH);
        ctx.lineTo(boxX + boxW, boxY + boxH - cLen);
        ctx.stroke();

        // Top Tag
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = toTheme.secondaryColor;
        ctx.shadowColor = toTheme.secondaryColor;
        ctx.shadowBlur = 8;
        ctx.fillText('» ARENA SHIFT PROTOCOL «', center.x, boxY + 16);

        // Main Aesthetic Title
        ctx.font = '900 17px sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = toTheme.primaryColor;
        ctx.shadowBlur = 18;
        ctx.fillText(`✦ ${toTheme.name.toUpperCase()} ✦`, center.x, boxY + 36);

        // Subtitle / Physics Modifier
        ctx.font = '500 10px monospace';
        ctx.fillStyle = toTheme.primaryColor;
        ctx.shadowColor = toTheme.primaryColor;
        ctx.shadowBlur = 6;
        const subTxt = toTheme.physicsDescription || toTheme.subtitle;
        ctx.fillText(subTxt.length > 44 ? subTxt.slice(0, 42) + '...' : subTxt, center.x, boxY + 53);

        // Animated Sync Meter below box
        const meterW = boxW * 0.75;
        const meterH = 3;
        const meterX = center.x - meterW / 2;
        const meterY = boxY + boxH + 6;

        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.fillRect(meterX, meterY, meterW, meterH);

        ctx.fillStyle = toTheme.primaryColor;
        ctx.shadowColor = toTheme.primaryColor;
        ctx.shadowBlur = 8;
        ctx.fillRect(meterX, meterY, meterW * trans.progress, meterH);

        ctx.restore();
      }
    }

    ctx.restore();

    if (trans.progress >= 1.0) {
      this.transitionState = null;
      this.transitionWarpParticles = [];
    }
  }

  private getOrCreateFloorPattern(aestheticId: ArenaAestheticId): CanvasPattern | null {
    const cached = this.floorPatterns.get(aestheticId);
    if (cached) return cached;

    const patternCanvas = this.generateFloorTextureCanvas(aestheticId);
    this.floorPatternCanvases.set(aestheticId, patternCanvas);

    try {
      const pattern = this.ctx.createPattern(patternCanvas, 'repeat');
      if (pattern) {
        this.floorPatterns.set(aestheticId, pattern);
        return pattern;
      }
    } catch {
      // Fallback in case of context issues
    }
    return null;
  }

  private generateFloorTextureCanvas(aestheticId: ArenaAestheticId): HTMLCanvasElement {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const pCtx = canvas.getContext('2d');
    if (!pCtx) return canvas;

    pCtx.clearRect(0, 0, size, size);

    // Seedable deterministic pseudo-random helper for consistent, tileable texture aesthetics
    let seed = aestheticId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 101);
    const rand = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };

    switch (aestheticId) {
      case 'volcanic': {
        // --- VOLCANIC CRUCIBLE: Magma Fissures, Basalt Stone Grain & Molten Veins ---
        // 1. Basalt Pumice Stone Noise
        for (let i = 0; i < 400; i++) {
          const x = rand() * size;
          const y = rand() * size;
          const r = 0.5 + rand() * 1.5;
          const alpha = 0.08 + rand() * 0.22;
          pCtx.fillStyle = rand() > 0.4 ? `rgba(255, 69, 0, ${alpha})` : `rgba(255, 165, 0, ${alpha * 0.8})`;
          pCtx.beginPath();
          pCtx.arc(x, y, r, 0, Math.PI * 2);
          pCtx.fill();
        }

        // 2. Primary Magma Fracture Crack Networks
        const crackNodes = [
          { x: 0, y: 70 },
          { x: 50, y: 85 },
          { x: 110, y: 60 },
          { x: 170, y: 115 },
          { x: 210, y: 95 },
          { x: 256, y: 130 },
          // Secondary branch
          { x: 110, y: 60 },
          { x: 140, y: 180 },
          { x: 190, y: 220 },
          { x: 256, y: 240 },
          // Bottom branch
          { x: 0, y: 210 },
          { x: 60, y: 190 },
          { x: 140, y: 180 },
          // Top branch
          { x: 50, y: 85 },
          { x: 80, y: 0 },
        ];

        // Draw Molten Outer Heat Glow
        pCtx.strokeStyle = 'rgba(255, 69, 0, 0.45)';
        pCtx.lineWidth = 4;
        pCtx.lineCap = 'round';
        pCtx.lineJoin = 'round';
        pCtx.beginPath();
        for (let i = 0; i < crackNodes.length; i += 2) {
          if (crackNodes[i + 1]) {
            pCtx.moveTo(crackNodes[i].x, crackNodes[i].y);
            // Add slight jagged midpoints
            const midX = (crackNodes[i].x + crackNodes[i + 1].x) / 2 + (rand() - 0.5) * 12;
            const midY = (crackNodes[i].y + crackNodes[i + 1].y) / 2 + (rand() - 0.5) * 12;
            pCtx.quadraticCurveTo(midX, midY, crackNodes[i + 1].x, crackNodes[i + 1].y);
          }
        }
        pCtx.stroke();

        // Draw Core Magma Yellow/Orange Veins
        pCtx.strokeStyle = 'rgba(255, 215, 0, 0.85)';
        pCtx.lineWidth = 1.5;
        pCtx.beginPath();
        for (let i = 0; i < crackNodes.length; i += 2) {
          if (crackNodes[i + 1]) {
            pCtx.moveTo(crackNodes[i].x, crackNodes[i].y);
            const midX = (crackNodes[i].x + crackNodes[i + 1].x) / 2 + (rand() - 0.5) * 8;
            const midY = (crackNodes[i].y + crackNodes[i + 1].y) / 2 + (rand() - 0.5) * 8;
            pCtx.quadraticCurveTo(midX, midY, crackNodes[i + 1].x, crackNodes[i + 1].y);
          }
        }
        pCtx.stroke();

        // 3. Hairline Micro-Cracks
        pCtx.strokeStyle = 'rgba(255, 100, 0, 0.35)';
        pCtx.lineWidth = 0.8;
        for (let i = 0; i < 18; i++) {
          const sx = rand() * size;
          const sy = rand() * size;
          const len = 15 + rand() * 35;
          const ang = rand() * Math.PI * 2;
          pCtx.beginPath();
          pCtx.moveTo(sx, sy);
          pCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
          pCtx.stroke();
        }

        // 4. Molten Hotspot Ember Nodes
        const hotSpots = [
          { x: 110, y: 60, r: 6 },
          { x: 140, y: 180, r: 8 },
          { x: 170, y: 115, r: 5 },
          { x: 50, y: 85, r: 5 },
        ];
        hotSpots.forEach((spot) => {
          const grad = pCtx.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, spot.r * 2);
          grad.addColorStop(0, 'rgba(255, 230, 100, 0.9)');
          grad.addColorStop(0.4, 'rgba(255, 69, 0, 0.6)');
          grad.addColorStop(1, 'rgba(255, 69, 0, 0)');
          pCtx.fillStyle = grad;
          pCtx.beginPath();
          pCtx.arc(spot.x, spot.y, spot.r * 2, 0, Math.PI * 2);
          pCtx.fill();
        });
        break;
      }

      case 'frozen': {
        // --- FROZEN VOID: Sub-Zero Ice Crystals, Frost Maps & Hexagonal Dendrites ---
        // 1. Crystalline Ice Dust Stippling
        for (let i = 0; i < 450; i++) {
          const x = rand() * size;
          const y = rand() * size;
          const alpha = 0.1 + rand() * 0.35;
          pCtx.fillStyle = rand() > 0.5 ? `rgba(224, 242, 254, ${alpha})` : `rgba(56, 189, 248, ${alpha})`;
          pCtx.fillRect(x, y, 1.2, 1.2);
        }

        // 2. Ice Crystal Fracture Veins (Sharp 60°/120° geometric frost angles)
        pCtx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
        pCtx.lineWidth = 1.2;
        pCtx.lineCap = 'round';

        const drawFrostBranch = (x: number, y: number, length: number, angle: number, depth: number) => {
          if (depth <= 0 || length < 4) return;
          const endX = x + Math.cos(angle) * length;
          const endY = y + Math.sin(angle) * length;
          pCtx.beginPath();
          pCtx.moveTo(x, y);
          pCtx.lineTo(endX, endY);
          pCtx.stroke();

          // Sub-branches at 60 degree crystal symmetry
          drawFrostBranch(endX, endY, length * 0.62, angle + Math.PI / 3, depth - 1);
          drawFrostBranch(endX, endY, length * 0.62, angle - Math.PI / 3, depth - 1);
        };

        drawFrostBranch(45, 45, 38, Math.PI / 4, 3);
        drawFrostBranch(190, 80, 42, Math.PI * 0.8, 3);
        drawFrostBranch(128, 190, 45, -Math.PI / 3, 3);
        drawFrostBranch(220, 220, 32, -Math.PI * 0.75, 3);

        // 3. Hexagonal Snowflake Micro-Lattice Etchings
        const hexCenters = [
          { x: 128, y: 70, r: 16 },
          { x: 70, y: 160, r: 14 },
          { x: 200, y: 160, r: 15 },
        ];
        pCtx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        pCtx.lineWidth = 0.9;
        hexCenters.forEach((hex) => {
          pCtx.beginPath();
          for (let a = 0; a < 6; a++) {
            const angle = (a * Math.PI) / 3;
            const hx = hex.x + Math.cos(angle) * hex.r;
            const hy = hex.y + Math.sin(angle) * hex.r;
            if (a === 0) pCtx.moveTo(hx, hy);
            else pCtx.lineTo(hx, hy);
          }
          pCtx.closePath();
          pCtx.stroke();

          // Spoke lines
          for (let a = 0; a < 6; a++) {
            const angle = (a * Math.PI) / 3;
            pCtx.beginPath();
            pCtx.moveTo(hex.x, hex.y);
            pCtx.lineTo(hex.x + Math.cos(angle) * hex.r, hex.y + Math.sin(angle) * hex.r);
            pCtx.stroke();
          }
        });
        break;
      }

      case 'cybergrid': {
        // --- CYBER VOID: PCB Micro-Traces, Microchips, Solder Vias & Coordinate Matrix ---
        // 1. Digital Holographic Micro Dot-Matrix (16px spacing)
        pCtx.fillStyle = 'rgba(0, 245, 255, 0.18)';
        for (let x = 8; x < size; x += 16) {
          for (let y = 8; y < size; y += 16) {
            pCtx.fillRect(x - 0.5, y - 0.5, 1.2, 1.2);
          }
        }

        // Coordinate crosshairs (+) at 64px intervals
        pCtx.strokeStyle = 'rgba(0, 245, 255, 0.35)';
        pCtx.lineWidth = 1;
        for (let x = 32; x < size; x += 64) {
          for (let y = 32; y < size; y += 64) {
            pCtx.beginPath();
            pCtx.moveTo(x - 4, y);
            pCtx.lineTo(x + 4, y);
            pCtx.moveTo(x, y - 4);
            pCtx.lineTo(x, y + 4);
            pCtx.stroke();
          }
        }

        // 2. Printed Circuit Board (PCB) Traces with 45° Chamfer Bends
        pCtx.strokeStyle = 'rgba(0, 245, 255, 0.28)';
        pCtx.lineWidth = 1.4;
        pCtx.lineCap = 'square';

        const traces = [
          [
            { x: 0, y: 48 },
            { x: 60, y: 48 },
            { x: 84, y: 72 },
            { x: 160, y: 72 },
            { x: 180, y: 92 },
            { x: 256, y: 92 },
          ],
          [
            { x: 48, y: 256 },
            { x: 48, y: 190 },
            { x: 72, y: 166 },
            { x: 72, y: 120 },
          ],
          [
            { x: 160, y: 0 },
            { x: 160, y: 40 },
            { x: 184, y: 64 },
            { x: 220, y: 64 },
            { x: 256, y: 28 },
          ],
          [
            { x: 120, y: 256 },
            { x: 120, y: 210 },
            { x: 144, y: 186 },
            { x: 210, y: 186 },
            { x: 234, y: 210 },
            { x: 256, y: 210 },
          ],
        ];

        traces.forEach((pts) => {
          pCtx.beginPath();
          pts.forEach((pt, idx) => {
            if (idx === 0) pCtx.moveTo(pt.x, pt.y);
            else pCtx.lineTo(pt.x, pt.y);
          });
          pCtx.stroke();
        });

        // 3. Solder Via Pads (Circles with central drill hole)
        const vias = [
          { x: 60, y: 48 },
          { x: 160, y: 72 },
          { x: 72, y: 120 },
          { x: 160, y: 40 },
          { x: 210, y: 186 },
          { x: 144, y: 186 },
        ];
        vias.forEach((via) => {
          pCtx.fillStyle = 'rgba(0, 245, 255, 0.45)';
          pCtx.beginPath();
          pCtx.arc(via.x, via.y, 3, 0, Math.PI * 2);
          pCtx.fill();

          pCtx.fillStyle = '#03050d';
          pCtx.beginPath();
          pCtx.arc(via.x, via.y, 1.2, 0, Math.PI * 2);
          pCtx.fill();
        });

        // 4. Microchip SMD Footprint Package
        pCtx.strokeStyle = 'rgba(255, 0, 127, 0.35)';
        pCtx.strokeRect(100, 110, 36, 28);
        pCtx.fillStyle = 'rgba(255, 0, 127, 0.08)';
        pCtx.fillRect(100, 110, 36, 28);
        // Chip pin indicators
        for (let p = 104; p <= 132; p += 7) {
          pCtx.fillStyle = 'rgba(0, 245, 255, 0.4)';
          pCtx.fillRect(p, 106, 3, 4);
          pCtx.fillRect(p, 138, 3, 4);
        }
        break;
      }

      case 'synthwave': {
        // --- NEON SYNTHWAVE: CRT Phosphor Scanlines, Halftone Dither & Vector Diamonds ---
        // 1. CRT Horizontal Phosphor Raster Striae
        for (let y = 0; y < size; y += 4) {
          pCtx.fillStyle = y % 8 === 0 ? 'rgba(255, 0, 127, 0.12)' : 'rgba(0, 245, 255, 0.08)';
          pCtx.fillRect(0, y, size, 1);
        }

        // 2. 80s Arcade Dither / Halftone Dot Matrix
        pCtx.fillStyle = 'rgba(255, 0, 127, 0.2)';
        for (let x = 0; x < size; x += 12) {
          for (let y = 0; y < size; y += 12) {
            const shift = (y % 24 === 0) ? 6 : 0;
            pCtx.beginPath();
            pCtx.arc(x + shift, y, 1.2, 0, Math.PI * 2);
            pCtx.fill();
          }
        }

        // 3. Retro Vector Diamond Wireframe Embellishments
        const diamonds = [
          { x: 64, y: 64, r: 18 },
          { x: 192, y: 192, r: 18 },
          { x: 128, y: 128, r: 12 },
        ];
        pCtx.strokeStyle = 'rgba(255, 234, 0, 0.28)';
        pCtx.lineWidth = 1.2;
        diamonds.forEach((d) => {
          pCtx.beginPath();
          pCtx.moveTo(d.x, d.y - d.r);
          pCtx.lineTo(d.x + d.r, d.y);
          pCtx.lineTo(d.x, d.y + d.r);
          pCtx.lineTo(d.x - d.r, d.y);
          pCtx.closePath();
          pCtx.stroke();
        });

        // 4. Diagonal Laser Matrix Intersections
        pCtx.strokeStyle = 'rgba(0, 245, 255, 0.15)';
        pCtx.lineWidth = 0.8;
        for (let i = -size; i < size * 2; i += 48) {
          pCtx.beginPath();
          pCtx.moveTo(i, 0);
          pCtx.lineTo(i + size, size);
          pCtx.stroke();
        }
        break;
      }

      case 'supernova': {
        // --- SUPERNOVA NEBULA: Cosmic Stardust Grain, Constellation Webs & Solar Coronas ---
        // 1. Dense Celestial Stardust Particulate Noise
        for (let i = 0; i < 480; i++) {
          const x = rand() * size;
          const y = rand() * size;
          const r = 0.5 + rand() * 1.6;
          const pick = rand();
          const col = pick > 0.65 ? 'rgba(255, 215, 0,' : pick > 0.3 ? 'rgba(168, 85, 247,' : 'rgba(255, 255, 255,';
          const alpha = 0.12 + rand() * 0.45;
          pCtx.fillStyle = `${col} ${alpha})`;
          pCtx.beginPath();
          pCtx.arc(x, y, r, 0, Math.PI * 2);
          pCtx.fill();
        }

        // 2. Stellar Constellation Triangulation Web
        const stars = [
          { x: 40, y: 50 },
          { x: 95, y: 35 },
          { x: 140, y: 85 },
          { x: 80, y: 130 },
          { x: 190, y: 70 },
          { x: 230, y: 120 },
          { x: 180, y: 175 },
          { x: 120, y: 210 },
          { x: 50, y: 220 },
          { x: 215, y: 225 },
        ];

        pCtx.strokeStyle = 'rgba(168, 85, 247, 0.22)';
        pCtx.lineWidth = 0.9;
        pCtx.beginPath();
        for (let i = 0; i < stars.length - 1; i++) {
          pCtx.moveTo(stars[i].x, stars[i].y);
          pCtx.lineTo(stars[i + 1].x, stars[i + 1].y);
        }
        // Cross connections
        pCtx.moveTo(stars[1].x, stars[1].y);
        pCtx.lineTo(stars[3].x, stars[3].y);
        pCtx.moveTo(stars[4].x, stars[4].y);
        pCtx.lineTo(stars[6].x, stars[6].y);
        pCtx.moveTo(stars[6].x, stars[6].y);
        pCtx.lineTo(stars[7].x, stars[7].y);
        pCtx.stroke();

        // 3. Glowing Star Flare Nodes
        stars.forEach((s) => {
          pCtx.fillStyle = 'rgba(255, 215, 0, 0.8)';
          pCtx.beginPath();
          pCtx.arc(s.x, s.y, 2.2, 0, Math.PI * 2);
          pCtx.fill();

          pCtx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
          pCtx.beginPath();
          pCtx.moveTo(s.x - 5, s.y);
          pCtx.lineTo(s.x + 5, s.y);
          pCtx.moveTo(s.x, s.y - 5);
          pCtx.lineTo(s.x, s.y + 5);
          pCtx.stroke();
        });
        break;
      }

      case 'abyssal': {
        // --- ABYSSAL TRENCH: Bioluminescent Water Caustic Refraction Web & Marine Grain ---
        // 1. Marine Sediment Fine Grain
        for (let i = 0; i < 350; i++) {
          const x = rand() * size;
          const y = rand() * size;
          const alpha = 0.08 + rand() * 0.25;
          pCtx.fillStyle = rand() > 0.5 ? `rgba(0, 210, 255, ${alpha})` : `rgba(0, 255, 194, ${alpha})`;
          pCtx.fillRect(x, y, 1.2, 1.2);
        }

        // 2. Intersecting Sinusoidal Caustic Light Refraction Waves
        pCtx.strokeStyle = 'rgba(0, 210, 255, 0.22)';
        pCtx.lineWidth = 1.8;
        pCtx.lineCap = 'round';

        for (let cy = 20; cy < size; cy += 36) {
          pCtx.beginPath();
          for (let cx = 0; cx <= size; cx += 8) {
            const waveY = cy + Math.sin((cx / 28) + (cy / 16)) * 12 + Math.cos(cx / 18) * 6;
            if (cx === 0) pCtx.moveTo(cx, waveY);
            else pCtx.lineTo(cx, waveY);
          }
          pCtx.stroke();
        }

        // Secondary cross caustics in aquamarine
        pCtx.strokeStyle = 'rgba(0, 255, 194, 0.16)';
        pCtx.lineWidth = 1.4;
        for (let cx = 20; cx < size; cx += 42) {
          pCtx.beginPath();
          for (let cy = 0; cy <= size; cy += 8) {
            const waveX = cx + Math.cos((cy / 26) + (cx / 20)) * 10;
            if (cy === 0) pCtx.moveTo(waveX, cy);
            else pCtx.lineTo(waveX, cy);
          }
          pCtx.stroke();
        }

        // 3. Bioluminescent Plankton Clusters
        for (let c = 0; c < 8; c++) {
          const cx = rand() * size;
          const cy = rand() * size;
          const grad = pCtx.createRadialGradient(cx, cy, 0, cx, cy, 14);
          grad.addColorStop(0, 'rgba(0, 255, 200, 0.45)');
          grad.addColorStop(0.5, 'rgba(0, 210, 255, 0.15)');
          grad.addColorStop(1, 'rgba(0, 210, 255, 0)');
          pCtx.fillStyle = grad;
          pCtx.beginPath();
          pCtx.arc(cx, cy, 14, 0, Math.PI * 2);
          pCtx.fill();
        }
        break;
      }

      case 'glitch':
      default: {
        // --- GLITCH MATRIX: Digital Binary Static, Corrupted Byte Blocks & VHS Noise ---
        // 1. Digital Binary Static Noise & Byte Blocks
        for (let i = 0; i < 90; i++) {
          const x = rand() * (size - 24);
          const y = rand() * (size - 8);
          const bw = 4 + rand() * 20;
          const bh = 2 + rand() * 4;
          const isFuchsia = rand() > 0.5;
          const alpha = 0.15 + rand() * 0.35;
          pCtx.fillStyle = isFuchsia ? `rgba(255, 0, 160, ${alpha})` : `rgba(0, 255, 102, ${alpha})`;
          pCtx.fillRect(x, y, bw, bh);
        }

        // 2. VHS Broken Scanline Striae
        for (let y = 0; y < size; y += 6) {
          if (rand() > 0.55) {
            const lineAlpha = 0.08 + rand() * 0.18;
            pCtx.fillStyle = `rgba(255, 0, 160, ${lineAlpha})`;
            const len = 30 + rand() * (size - 30);
            const startX = rand() * (size - len);
            pCtx.fillRect(startX, y, len, 1);
          }
        }

        // 3. Corrupted Barcode / Digital Telemetry Blocks
        const codeBlocks = [
          { x: 30, y: 40, w: 45, h: 14 },
          { x: 160, y: 130, w: 60, h: 18 },
          { x: 80, y: 200, w: 50, h: 12 },
        ];
        codeBlocks.forEach((b) => {
          for (let bx = b.x; bx < b.x + b.w; bx += 3) {
            if (rand() > 0.4) {
              pCtx.fillStyle = 'rgba(0, 255, 102, 0.35)';
              pCtx.fillRect(bx, b.y, 1.8, b.h);
            }
          }
        });
        break;
      }
    }

    return canvas;
  }

  private renderFloorSurfaceOverlay(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    center: Point2D,
    radius: number,
    theme: typeof ARENA_AESTHETICS[ArenaAestheticId],
    fromTheme: typeof ARENA_AESTHETICS[ArenaAestheticId],
    transProgress: number,
    dt: number,
    slowMotionActive: boolean
  ) {
    const toPattern = this.getOrCreateFloorPattern(theme.id);
    const fromPattern = this.transitionState ? this.getOrCreateFloorPattern(fromTheme.id) : null;
    if (!toPattern && !fromPattern) return;

    const floorRadius = Math.max(20, radius * 1.35);

    ctx.save();

    // Subtle drift and pulsing for alive organic floor dynamics
    const driftX = Math.sin(this.pulsePhase * 0.4) * 3;
    const driftY = Math.cos(this.pulsePhase * 0.35) * 3;

    // 1. If transitioning, cross-fade the outgoing aesthetic floor texture
    if (fromPattern && transProgress < 1.0) {
      const fromAlpha = (1 - transProgress) * 0.32;
      if (fromAlpha > 0.005) {
        ctx.save();
        ctx.globalAlpha = fromAlpha;
        ctx.translate(center.x + driftX, center.y + driftY);
        ctx.fillStyle = fromPattern;
        ctx.beginPath();
        ctx.arc(0, 0, floorRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 2. Render the primary target aesthetic floor texture
    if (toPattern) {
      const toAlpha = (this.transitionState ? transProgress : 1.0) * 0.34;
      if (toAlpha > 0.005) {
        ctx.save();
        ctx.globalAlpha = toAlpha;
        ctx.translate(center.x + driftX, center.y + driftY);
        ctx.fillStyle = toPattern;
        ctx.beginPath();
        ctx.arc(0, 0, floorRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 3. Subtle Vignette Shadow at arena perimeter to seamlessly blend floor surface into deep void
    const vignetteGrad = ctx.createRadialGradient(
      center.x,
      center.y,
      radius * 0.75,
      center.x,
      center.y,
      floorRadius
    );
    vignetteGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignetteGrad.addColorStop(0.75, 'rgba(0, 0, 0, 0.35)');
    vignetteGrad.addColorStop(1, 'rgba(0, 0, 0, 0.85)');
    ctx.fillStyle = vignetteGrad;
    ctx.beginPath();
    ctx.arc(center.x, center.y, floorRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private renderSpectatorScreenHUD(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cam: SpectatorCameraState,
    players: Player[],
    theme: typeof ARENA_AESTHETICS[ArenaAestheticId]
  ) {
    ctx.save();
    const margin = 28;
    const bracketLen = 32;
    const color = theme.primaryColor || '#00F5FF';

    // 1. Viewfinder Corner Brackets
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.55;

    // Top-Left
    ctx.beginPath();
    ctx.moveTo(margin, margin + bracketLen);
    ctx.lineTo(margin, margin);
    ctx.lineTo(margin + bracketLen, margin);
    ctx.stroke();

    // Top-Right
    ctx.beginPath();
    ctx.moveTo(width - margin - bracketLen, margin);
    ctx.lineTo(width - margin, margin);
    ctx.lineTo(width - margin, margin + bracketLen);
    ctx.stroke();

    // Bottom-Left
    ctx.beginPath();
    ctx.moveTo(margin, height - margin - bracketLen);
    ctx.lineTo(margin, height - margin);
    ctx.lineTo(margin + bracketLen, height - margin);
    ctx.stroke();

    // Bottom-Right
    ctx.beginPath();
    ctx.moveTo(width - margin - bracketLen, height - margin);
    ctx.lineTo(width - margin, height - margin);
    ctx.lineTo(width - margin, height - margin - bracketLen);
    ctx.stroke();

    // 2. Center Crosshair Reticle (subtle)
    const cx = width / 2;
    const cy = height / 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    // Horizontal ticks
    ctx.moveTo(cx - 16, cy);
    ctx.lineTo(cx - 5, cy);
    ctx.moveTo(cx + 5, cy);
    ctx.lineTo(cx + 16, cy);
    // Vertical ticks
    ctx.moveTo(cx, cy - 16);
    ctx.lineTo(cx, cy - 5);
    ctx.moveTo(cx, cy + 5);
    ctx.lineTo(cx, cy + 16);
    ctx.stroke();

    // 3. Top Broadcast Telemetry
    ctx.font = 'bold 11px monospace';
    ctx.textBaseline = 'top';

    // Left: [● REC] SPECTATOR CAM
    const isBlinkOn = Math.floor(Date.now() / 600) % 2 === 0;
    ctx.fillStyle = isBlinkOn ? '#FF0055' : '#880022';
    ctx.beginPath();
    ctx.arc(margin + 12, margin + 12, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = 0.85;
    ctx.fillText('LIVE SPECTATOR CAM', margin + 24, margin + 6);

    let targetLabel = 'FREE ROAM';
    if (cam.target === 'ball') {
      targetLabel = 'AUTO-TRACK // BALL';
    } else if (cam.target !== 'free') {
      const p = players.find((pl) => pl.id === cam.target);
      targetLabel = `TRACK // ${p ? p.name.toUpperCase() : 'TARGET'}`;
    }

    ctx.fillStyle = color;
    ctx.font = '10px monospace';
    ctx.fillText(`TARGET: ${targetLabel}`, margin + 24, margin + 20);

    // Right: Camera Stats
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '11px monospace';
    const zoomPct = Math.round((cam.zoom || 1.0) * 100);
    ctx.fillText(`ZOOM: ${zoomPct}%`, width - margin - 12, margin + 6);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '10px monospace';
    const posX = (cam.x > 0 ? '+' : '') + Math.round(cam.x || 0);
    const posY = (cam.y > 0 ? '+' : '') + Math.round(cam.y || 0);
    ctx.fillText(`POS: [${posX}, ${posY}]`, width - margin - 12, margin + 20);

    ctx.restore();
  }

  private renderChaosObstacles(
    ctx: CanvasRenderingContext2D,
    chaosState: ChaosEventState,
    center: Point2D,
    arenaRadius: number,
    dt: number
  ) {
    const obstacles = chaosState.obstacles;
    if (!obstacles || obstacles.length === 0) return;

    // 1. Render Kinetic Energy Arcs connecting adjacent obstacles
    if (obstacles.length >= 2) {
      ctx.save();
      for (let i = 0; i < obstacles.length; i++) {
        const o1 = obstacles[i];
        const o2 = obstacles[(i + 1) % obstacles.length];

        ctx.beginPath();
        ctx.moveTo(o1.x, o1.y);
        const midX = (o1.x + o2.x) / 2 + Math.sin(o1.pulsePhase * 3 + i) * 8;
        const midY = (o1.y + o2.y) / 2 + Math.cos(o1.pulsePhase * 3 + i) * 8;
        ctx.lineTo(midX, midY);
        ctx.lineTo(o2.x, o2.y);
        ctx.strokeStyle = o1.color;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.35 + Math.sin(o1.pulsePhase * 2) * 0.15;
        ctx.setLineDash([4, 6]);
        ctx.shadowColor = o1.glowColor;
        ctx.shadowBlur = 8;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Render each Floating Obstacle
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      const pulse = Math.sin(obs.pulsePhase) * 0.2 + 0.8;

      ctx.save();
      ctx.translate(obs.x, obs.y);

      // A. Floor Orbital Projection Shadow
      ctx.beginPath();
      ctx.ellipse(0, obs.radius * 0.9, obs.radius * 1.1, obs.radius * 0.45, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fill();

      // B. Outer Hazard Glow Halo
      const haloGrad = ctx.createRadialGradient(0, 0, obs.radius * 0.4, 0, 0, obs.radius * 2.2);
      haloGrad.addColorStop(0, obs.color);
      haloGrad.addColorStop(0.5, obs.glowColor);
      haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = haloGrad;
      ctx.globalAlpha = 0.28 * pulse;
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius * 2.2, 0, Math.PI * 2);
      ctx.fill();

      // C. Rotating Hazard Segmented Ring
      ctx.save();
      ctx.rotate(obs.rotation * 0.5);
      ctx.strokeStyle = obs.color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.75 * pulse;
      ctx.shadowColor = obs.glowColor;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius + 6, 0, Math.PI * 2);
      ctx.setLineDash([6, 8]);
      ctx.stroke();
      ctx.restore();

      // D. Geometric Body based on Shape
      ctx.save();
      ctx.rotate(obs.rotation);

      if (obs.shape === 'prism_cube') {
        // --- 3D PRISM DIAMOND ---
        const r = obs.radius;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r, 0);
        ctx.closePath();

        const prismGrad = ctx.createLinearGradient(-r, -r, r, r);
        prismGrad.addColorStop(0, '#FFFFFF');
        prismGrad.addColorStop(0.35, obs.color);
        prismGrad.addColorStop(0.7, obs.glowColor);
        prismGrad.addColorStop(1, '#0F051D');
        ctx.fillStyle = prismGrad;
        ctx.globalAlpha = 0.9;
        ctx.fill();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.shadowColor = obs.glowColor;
        ctx.shadowBlur = 16;
        ctx.stroke();

        // Inner wireframe facet lines
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(0, r);
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Pulsing vertex crystal stars
        const starNodes = [
          { x: 0, y: -r },
          { x: r, y: 0 },
          { x: 0, y: r },
          { x: -r, y: 0 },
        ];
        starNodes.forEach((node) => {
          ctx.beginPath();
          ctx.arc(node.x, node.y, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
        });
      } else if (obs.shape === 'quantum_orb') {
        // --- QUANTUM ORB ---
        const r = obs.radius;

        ctx.strokeStyle = obs.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.05, r * 0.45, obs.rotation * 0.8, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.05, r * 0.45, -obs.rotation * 0.8 + Math.PI / 2, 0, Math.PI * 2);
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();

        // Singularity core
        const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.7);
        coreGrad.addColorStop(0, '#FFFFFF');
        coreGrad.addColorStop(0.5, obs.color);
        coreGrad.addColorStop(1, '#05020A');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = obs.glowColor;
        ctx.lineWidth = 2;
        ctx.shadowColor = obs.glowColor;
        ctx.shadowBlur = 18;
        ctx.stroke();
      } else {
        // --- HAZARD BARYCENTER TRIANGLE ---
        const r = obs.radius * 1.1;
        ctx.beginPath();
        for (let a = 0; a < 3; a++) {
          const ang = (a * Math.PI * 2) / 3 - Math.PI / 2;
          const px = Math.cos(ang) * r;
          const py = Math.sin(ang) * r;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();

        ctx.fillStyle = '#0D0814';
        ctx.fill();
        ctx.strokeStyle = obs.color;
        ctx.lineWidth = 3;
        ctx.shadowColor = obs.glowColor;
        ctx.shadowBlur = 18;
        ctx.stroke();

        // Inner glowing danger inverted triangle
        ctx.beginPath();
        for (let a = 0; a < 3; a++) {
          const ang = (a * Math.PI * 2) / 3 + Math.PI / 2;
          const px = Math.cos(ang) * (r * 0.5);
          const py = Math.sin(ang) * (r * 0.5);
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = obs.color;
        ctx.fill();
      }
      ctx.restore();

      // E. Dynamic Impact Flash Rings (when ball bounced)
      if (obs.bounceCount > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, obs.radius + 14 + (obs.pulsePhase % 1) * 12, 0, Math.PI * 2);
        ctx.strokeStyle = obs.color;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = Math.max(0, 0.7 - (obs.pulsePhase % 1) * 0.7);
        ctx.stroke();
        ctx.restore();
      }

      // F. Monospace Telemetry Identifier Tag
      ctx.save();
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = obs.color;
      ctx.globalAlpha = 0.85;
      ctx.shadowColor = obs.glowColor;
      ctx.shadowBlur = 6;
      const tagText =
        obs.shape === 'prism_cube'
          ? `◆ PRISM-0${i + 1}`
          : obs.shape === 'quantum_orb'
          ? `◉ QUANTUM-0${i + 1}`
          : `▲ HAZARD-0${i + 1}`;
      ctx.fillText(tagText, 0, obs.radius + 10);
      ctx.restore();

      ctx.restore();
    }
  }

  private renderChaosEventPerimeterAndAlert(
    ctx: CanvasRenderingContext2D,
    chaosState: ChaosEventState,
    center: Point2D,
    arenaRadius: number,
    width: number,
    height: number,
    dt: number
  ) {
    if (!chaosState.active) return;

    ctx.save();

    // 1. Arena Perimeter Chromatic Warning Ring
    const pulse = Math.sin(this.pulsePhase * 2.5) * 0.2 + 0.8;
    const ringRadius = arenaRadius + 10;
    const shiftColor = `hsl(${(chaosState.colorShiftProgress * 360) % 360}, 100%, 60%)`;

    ctx.beginPath();
    ctx.arc(center.x, center.y, ringRadius, 0, Math.PI * 2);
    ctx.strokeStyle = shiftColor;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.65 * pulse;
    ctx.shadowColor = shiftColor;
    ctx.shadowBlur = 18;
    ctx.setLineDash([12, 8]);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. In-Arena Holographic "CHAOS EVENT ACTIVE" HUD Alert Header
    const bannerW = Math.min(width * 0.88, 360);
    const bannerH = 58;
    const bannerX = center.x - bannerW / 2;
    const bannerY = center.y - arenaRadius * 0.78;

    // Card background
    ctx.fillStyle = 'rgba(8, 4, 18, 0.88)';
    ctx.strokeStyle = shiftColor;
    ctx.lineWidth = 2;
    ctx.shadowColor = shiftColor;
    ctx.shadowBlur = 18 * pulse;

    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(bannerX, bannerY, bannerW, bannerH, 10);
    } else {
      ctx.rect(bannerX, bannerY, bannerW, bannerH);
    }
    ctx.fill();
    ctx.stroke();

    // Top Siren Line
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FF0055';
    ctx.fillText('⚠ ANOMALY DETECTED // 60s MILESTONE ⚠', center.x, bannerY + 14);

    // Title
    ctx.font = '900 15px sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = shiftColor;
    ctx.shadowBlur = 14;
    ctx.fillText('⚡ CHAOS PROTOCOL: COLOR SHIFT & PRISMS ⚡', center.x, bannerY + 31);

    // Countdown Time Bar
    const progress = Math.max(0, Math.min(1, chaosState.remainingTime / chaosState.duration));
    const meterW = bannerW * 0.78;
    const meterH = 4;
    const meterX = center.x - meterW / 2;
    const meterY = bannerY + 46;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.fillRect(meterX, meterY, meterW, meterH);

    ctx.fillStyle = shiftColor;
    ctx.shadowColor = shiftColor;
    ctx.shadowBlur = 8;
    ctx.fillRect(meterX, meterY, meterW * progress, meterH);

    ctx.restore();
  }
}
