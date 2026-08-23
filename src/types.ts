export type TrapType = 'peg' | 'gravity_well' | 'spinner';

export type ArenaAestheticId = 'volcanic' | 'abyssal' | 'glitch' | 'supernova' | 'cybergrid' | 'synthwave' | 'frozen';

export interface ArenaAestheticConfig {
  id: ArenaAestheticId;
  name: string;
  subtitle: string;
  icon: string;
  badgeBg: string;
  badgeBorder: string;
  badgeTextColor: string;
  primaryColor: string;
  secondaryColor: string;
  ambientType: 'ember' | 'spore' | 'glitch' | 'stardust' | 'grid_dust' | 'synth_spark' | 'ice_crystal';
  bgBase: string;
  bgGlowInner: string;
  bgGlowMid: string;
  gridLineColor: string;
  outerRingColor: string;
  centerRingColor: string;
  physicsDescription?: string;
  frictionModifier?: number;
}

export const ARENA_AESTHETICS: Record<ArenaAestheticId, ArenaAestheticConfig> = {
  volcanic: {
    id: 'volcanic',
    name: 'Volcanic Crucible',
    subtitle: 'Fiery Magma & Thermal Ash',
    icon: 'Flame',
    badgeBg: 'bg-amber-950/40',
    badgeBorder: 'border-orange-500/60',
    badgeTextColor: 'text-orange-400',
    primaryColor: '#FF4500',
    secondaryColor: '#FFA500',
    ambientType: 'ember',
    bgBase: '#080302',
    bgGlowInner: 'rgba(255, 69, 0, 0.35)',
    bgGlowMid: 'rgba(180, 30, 0, 0.18)',
    gridLineColor: 'rgba(255, 69, 0, 0.08)',
    outerRingColor: 'rgba(255, 100, 0, 0.25)',
    centerRingColor: 'rgba(255, 140, 0, 0.15)',
    physicsDescription: 'Standard Kinetic Physics',
  },
  abyssal: {
    id: 'abyssal',
    name: 'Abyssal Trench',
    subtitle: 'Bioluminescent Oceanic Currents',
    icon: 'Waves',
    badgeBg: 'bg-cyan-950/40',
    badgeBorder: 'border-cyan-400/60',
    badgeTextColor: 'text-cyan-300',
    primaryColor: '#00D2FF',
    secondaryColor: '#00FFC2',
    ambientType: 'spore',
    bgBase: '#010610',
    bgGlowInner: 'rgba(0, 180, 255, 0.32)',
    bgGlowMid: 'rgba(0, 80, 160, 0.16)',
    gridLineColor: 'rgba(0, 210, 255, 0.07)',
    outerRingColor: 'rgba(0, 245, 255, 0.22)',
    centerRingColor: 'rgba(0, 255, 200, 0.15)',
    physicsDescription: 'Standard Kinetic Physics',
  },
  glitch: {
    id: 'glitch',
    name: 'Glitch Matrix',
    subtitle: 'Chromatic Digital Aberration & Static',
    icon: 'Terminal',
    badgeBg: 'bg-fuchsia-950/40',
    badgeBorder: 'border-fuchsia-500/60',
    badgeTextColor: 'text-fuchsia-300',
    primaryColor: '#FF00A0',
    secondaryColor: '#00FF66',
    ambientType: 'glitch',
    bgBase: '#040008',
    bgGlowInner: 'rgba(230, 0, 160, 0.3)',
    bgGlowMid: 'rgba(100, 0, 200, 0.18)',
    gridLineColor: 'rgba(255, 0, 180, 0.08)',
    outerRingColor: 'rgba(255, 0, 200, 0.24)',
    centerRingColor: 'rgba(0, 255, 120, 0.18)',
    physicsDescription: 'Standard Kinetic Physics',
  },
  supernova: {
    id: 'supernova',
    name: 'Supernova Nebula',
    subtitle: 'Stellar Stardust & Cosmic Corona',
    icon: 'Sparkles',
    badgeBg: 'bg-violet-950/40',
    badgeBorder: 'border-purple-400/60',
    badgeTextColor: 'text-purple-300',
    primaryColor: '#A855F7',
    secondaryColor: '#FFD700',
    ambientType: 'stardust',
    bgBase: '#070210',
    bgGlowInner: 'rgba(168, 85, 247, 0.35)',
    bgGlowMid: 'rgba(90, 20, 180, 0.18)',
    gridLineColor: 'rgba(168, 85, 247, 0.07)',
    outerRingColor: 'rgba(200, 120, 255, 0.22)',
    centerRingColor: 'rgba(255, 215, 0, 0.18)',
    physicsDescription: 'Periodic Supernova Shockwave Hazard',
  },
  cybergrid: {
    id: 'cybergrid',
    name: 'Cyber Void',
    subtitle: 'High-Velocity Vector Grid',
    icon: 'Cpu',
    badgeBg: 'bg-blue-950/40',
    badgeBorder: 'border-cyan-500/60',
    badgeTextColor: 'text-cyan-400',
    primaryColor: '#00F5FF',
    secondaryColor: '#FF007F',
    ambientType: 'grid_dust',
    bgBase: '#03050d',
    bgGlowInner: 'rgba(0, 245, 255, 0.25)',
    bgGlowMid: 'rgba(10, 25, 60, 0.2)',
    gridLineColor: 'rgba(0, 245, 255, 0.05)',
    outerRingColor: 'rgba(0, 245, 255, 0.18)',
    centerRingColor: 'rgba(255, 0, 127, 0.14)',
    physicsDescription: 'Standard Kinetic Physics',
  },
  synthwave: {
    id: 'synthwave',
    name: 'Neon Synthwave',
    subtitle: 'Retro Horizon Grid Floor & Sunset Glow',
    icon: 'Sun',
    badgeBg: 'bg-pink-950/40',
    badgeBorder: 'border-pink-500/60',
    badgeTextColor: 'text-pink-300',
    primaryColor: '#FF007F',
    secondaryColor: '#00F5FF',
    ambientType: 'synth_spark',
    bgBase: '#0d0118',
    bgGlowInner: 'rgba(255, 0, 127, 0.35)',
    bgGlowMid: 'rgba(90, 0, 150, 0.24)',
    gridLineColor: 'rgba(255, 0, 127, 0.18)',
    outerRingColor: 'rgba(255, 0, 127, 0.32)',
    centerRingColor: 'rgba(0, 245, 255, 0.22)',
    physicsDescription: 'Retro-Accelerated Momentum',
  },
  frozen: {
    id: 'frozen',
    name: 'Frozen Void',
    subtitle: 'Slow Icy Drift & Sub-Zero Low Friction',
    icon: 'Snowflake',
    badgeBg: 'bg-sky-950/45',
    badgeBorder: 'border-sky-400/60',
    badgeTextColor: 'text-sky-300',
    primaryColor: '#38BDF8',
    secondaryColor: '#E0F2FE',
    ambientType: 'ice_crystal',
    bgBase: '#020b17',
    bgGlowInner: 'rgba(56, 189, 248, 0.32)',
    bgGlowMid: 'rgba(14, 116, 144, 0.22)',
    gridLineColor: 'rgba(56, 189, 248, 0.08)',
    outerRingColor: 'rgba(56, 189, 248, 0.3)',
    centerRingColor: 'rgba(224, 242, 254, 0.2)',
    physicsDescription: 'Sub-Zero Friction: Slick Ball Gliding & Boosted Deflections',
    frictionModifier: 1.08,
  },
};

export type PowerUpType = 'double_paddle' | 'slow_motion' | 'shield_protection';

export interface PowerUpInfo {
  id: string;
  type: PowerUpType;
  x: number;
  y: number;
  radius: number;
  duration: number; // remaining despawn time
  maxDuration: number;
  color: string;
  glowColor: string;
  pulse: number;
  rotation: number;
}

export interface PowerUpConfig {
  type: PowerUpType;
  name: string;
  shortName: string;
  description: string;
  color: string;
  glowColor: string;
  duration: number; // effect duration in seconds
  icon: string;
}

export const POWERUP_CONFIGS: Record<PowerUpType, PowerUpConfig> = {
  double_paddle: {
    type: 'double_paddle',
    name: 'Double Paddle Size',
    shortName: '2X PADDLE',
    description: 'Expands your defensive paddle width by 2x!',
    color: '#39FF14',
    glowColor: 'rgba(57, 255, 20, 0.7)',
    duration: 9,
    icon: 'Maximize2',
  },
  slow_motion: {
    type: 'slow_motion',
    name: 'Ball Slowdown',
    shortName: 'CHRONO WARP',
    description: 'Decelerates the arena ball speed by 50%!',
    color: '#00F5FF',
    glowColor: 'rgba(0, 245, 255, 0.7)',
    duration: 7,
    icon: 'Clock',
  },
  shield_protection: {
    type: 'shield_protection',
    name: 'Aegis Shield',
    shortName: 'AEGIS SHIELD',
    description: 'Wall energy barrier that deflects 1 breach!',
    color: '#FFB800',
    glowColor: 'rgba(255, 184, 0, 0.7)',
    duration: 15,
    icon: 'Shield',
  },
};

export interface TrapInfo {
  id: string;
  type: TrapType;
  x: number;
  y: number;
  radius: number;
  angle: number; // for spinners
  angularSpeed: number;
  duration: number;
  maxDuration: number;
  placedBy: string; // player ID
  color: string;
  pulse: number;
}

export type SupernovaState = 'charging' | 'critical' | 'erupting' | 'cooldown';

export interface AestheticTransitionState {
  fromAesthetic: ArenaAestheticId;
  toAesthetic: ArenaAestheticId;
  startTime: number;
  duration: number; // in seconds
  elapsed: number;
  progress: number; // 0.0 to 1.0
  flashColor: string;
  flashIntensity: number;
  chromaticAberration: number;
  shockwaves: Array<{
    radius: number;
    maxRadius: number;
    speed: number;
    lineWidth: number;
    color: string;
    secondaryColor: string;
    delay: number;
  }>;
}

export interface SupernovaHazard {
  id: string;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  chargeTime: number;
  maxChargeTime: number;
  state: SupernovaState;
  pulseRadius: number;
  maxPulseRadius: number;
  pulseSpeed: number;
  pulseActive: boolean;
  pulseProgress: number; // 0.0 to 1.0
  coreColor: string;
  shockwaveColor: string;
  lastPulseTime: number;
}

export type SpectatorTrackingTarget = 'free' | 'ball' | string;

export interface SpectatorCameraState {
  enabled: boolean;
  x: number; // offset x from center
  y: number; // offset y from center
  zoom: number; // 0.6 to 2.5
  target: SpectatorTrackingTarget;
}

export type ChaosObstacleShape = 'prism_cube' | 'quantum_orb' | 'hazard_barycenter';

export interface ChaosObstacle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rotation: number;
  vRot: number;
  shape: ChaosObstacleShape;
  color: string;
  glowColor: string;
  pulsePhase: number;
  orbitAngle: number;
  orbitDistance: number;
  orbitSpeed: number;
  bounceCount: number;
}

export interface ChaosEventState {
  active: boolean;
  triggered: boolean;
  remainingTime: number; // countdown in seconds (e.g. 15s)
  duration: number;
  type?: 'quantum_shift';
  title?: string;
  description?: string;
  colorShiftProgress: number; // 0.0 to 1.0 cycle
  obstacles: ChaosObstacle[];
}

export interface GhostPaddleIndicator {
  id: string;
  playerId: string;
  playerName: string;
  playerColor: string;
  v0: Point2D;
  v1: Point2D;
  paddlePos: number;
  paddleWidth: number;
  wallIndex: number;
  timestamp: number;
  duration: number; // in seconds (e.g. 20s)
  lifeRemaining: number; // in seconds
  fadingProgress: number; // 0.0 to 1.0 (1.0 = completely faded away)
  isLocal: boolean;
  avatarId?: PilotAvatarId;
}

export interface Player {
  id: string;
  name: string;
  color: string;
  glowColor: string;
  avatarId?: PilotAvatarId;
  bannerId?: BannerGradientId;
  isHost: boolean;
  isBot: boolean;
  isEliminated: boolean;
  isMe: boolean;
  lives: number;
  maxLives: number;
  wallIndex: number; // current edge index in active polygon
  paddlePos: number; // normalized 0.0 to 1.0 along the edge
  paddleWidth: number; // fractional width along edge (e.g. 0.25)
  basePaddleWidth?: number;
  doublePaddleUntil?: number; // timestamp in ms
  hasShield?: boolean;
  score: number;
  trapsPlaced: number;
  trapsTriggered: number;
  bounces: number;
  timeSurvived: number; // in seconds
  eliminations: number;
  powerupsCollected: number;
  rank?: number;
  ready: boolean;
  botDifficulty?: 'easy' | 'medium' | 'hard';
  lastPaddlePos?: number;
  lastWallIndex?: number;
  eliminatedAt?: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface ArenaVertex {
  x: number;
  y: number;
  playerIndex: number;
  playerId: string;
}

export interface BallTrailPoint {
  x: number;
  y: number;
  alpha: number;
  color: string;
  radius: number;
}

export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  speed: number;
  lastHitPlayerId: string | null;
  lastHitColor: string;
  lastTrapHit?: {
    trapType: TrapType;
    placedBy: string;
    timestamp: number;
  } | null;
  trail: BallTrailPoint[];
  timestamp: number; // server/host authoritative timestamp in ms
}

export type KillFeedType = 'elimination' | 'life_loss' | 'trap_kill' | 'shield_deflect' | 'powerup' | 'chaos_event';

export interface KillFeedEvent {
  id: string;
  type: KillFeedType;
  victimId?: string;
  victimName?: string;
  victimColor?: string;
  killerId?: string;
  killerName?: string;
  killerColor?: string;
  trapType?: TrapType;
  powerupType?: PowerUpType;
  remainingLives?: number;
  isElimination: boolean;
  message: string;
  timestamp: number;
}

export type ParticleType = 'spark' | 'shatter' | 'smoke' | 'ring' | 'shockwave' | 'laser';

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  type: ParticleType;
  rotation?: number;
  vRot?: number;
  polygonPoints?: Point2D[];
}

export type GamePhase = 'lobby' | 'countdown' | 'playing' | 'game_over';

export interface TrapConfig {
  type: TrapType;
  name: string;
  nameKo: string;
  description: string;
  cooldown: number; // in seconds
  duration: number; // in seconds
  color: string;
  icon: string;
  key: string;
}

export const TRAP_CONFIGS: Record<TrapType, TrapConfig> = {
  peg: {
    type: 'peg',
    name: 'Peg Bumper',
    nameKo: '고정 범퍼 (Peg)',
    description: 'High-repulsion neon pin that deflects the ball sharply.',
    cooldown: 4,
    duration: 14,
    color: '#00F5FF',
    icon: 'Disc',
    key: '1'
  },
  gravity_well: {
    type: 'gravity_well',
    name: 'Gravity Well',
    nameKo: '중력장 (Gravity)',
    description: 'Vortex singularity that pulls and bends ball trajectories.',
    cooldown: 8,
    duration: 8,
    color: '#BD00FF',
    icon: 'Radio',
    key: '2'
  },
  spinner: {
    type: 'spinner',
    name: 'Blade Spinner',
    nameKo: '회전 막대 (Spinner)',
    description: 'Rotating dual kinetic bar that bats the ball with angular momentum.',
    cooldown: 6,
    duration: 11,
    color: '#FF007F',
    icon: 'RotateCw',
    key: '3'
  }
};

export const NEON_COLORS = [
  { name: 'Cyber Cyan', hex: '#00F5FF', glow: 'rgba(0, 245, 255, 0.6)' },
  { name: 'Neon Magenta', hex: '#FF007F', glow: 'rgba(255, 0, 127, 0.6)' },
  { name: 'Acid Lime', hex: '#39FF14', glow: 'rgba(57, 255, 20, 0.6)' },
  { name: 'Solar Amber', hex: '#FFB800', glow: 'rgba(255, 184, 0, 0.6)' },
  { name: 'Hyper Purple', hex: '#9D00FF', glow: 'rgba(157, 0, 255, 0.6)' },
  { name: 'Blaze Orange', hex: '#FF5500', glow: 'rgba(255, 85, 0, 0.6)' },
  { name: 'Aqua Turquoise', hex: '#00FFA3', glow: 'rgba(0, 255, 163, 0.6)' },
  { name: 'Electric Pink', hex: '#FF1493', glow: 'rgba(255, 20, 147, 0.6)' },
];

export interface SoundSettings {
  sfxMuted: boolean;
  musicMuted: boolean;
  volume: number;
}

export type VictoryEmoteId =
  | 'hologram_dance'
  | 'logo_flash'
  | 'laser_fireworks'
  | 'crown_ascension'
  | 'matrix_cascade'
  | 'supernova_burst'
  | 'confetti_storm';

export interface VictoryEmoteConfig {
  id: VictoryEmoteId;
  name: string;
  subtitle: string;
  icon: string;
  color: string;
  glow: string;
  description: string;
  keyShortcut?: string;
}

export const VICTORY_EMOTES: Record<VictoryEmoteId, VictoryEmoteConfig> = {
  laser_fireworks: {
    id: 'laser_fireworks',
    name: 'Laser Fireworks',
    subtitle: 'Pyrotechnic Finale',
    icon: 'Sparkles',
    color: '#39FF14',
    glow: 'rgba(57, 255, 20, 0.7)',
    description: 'Multi-cannon criss-crossing neon laser beams and sparkling firework bursts above the avatar.',
    keyShortcut: '1',
  },
  crown_ascension: {
    id: 'crown_ascension',
    name: 'Crown Ascension',
    subtitle: 'Divine Monarch Glow',
    icon: 'Crown',
    color: '#FFB800',
    glow: 'rgba(255, 184, 0, 0.7)',
    description: 'Descending radiant golden crown with shimmering light pillars and divine arpeggios.',
    keyShortcut: '2',
  },
  hologram_dance: {
    id: 'hologram_dance',
    name: 'Holo Dance',
    subtitle: 'RGB Holographic Rave',
    icon: 'Radio',
    color: '#00F5FF',
    glow: 'rgba(0, 245, 255, 0.7)',
    description: 'Dynamic dancing neon holographic clone with laser strobes and rhythmic shockwaves.',
    keyShortcut: '3',
  },
  supernova_burst: {
    id: 'supernova_burst',
    name: 'Supernova Burst',
    subtitle: 'Cosmic Solar Eruption',
    icon: 'Flame',
    color: '#FF5722',
    glow: 'rgba(255, 87, 34, 0.8)',
    description: 'Blinding cosmic solar flare explosion with kinetic plasma rings and trailing embers.',
    keyShortcut: '4',
  },
  confetti_storm: {
    id: 'confetti_storm',
    name: 'Confetti Storm',
    subtitle: 'Celebratory Party Blast',
    icon: 'Award',
    color: '#E040FB',
    glow: 'rgba(224, 64, 251, 0.8)',
    description: 'Torrential neon party streamers, spinning confetti stars, and colorful celebration ribbons.',
    keyShortcut: '5',
  },
  logo_flash: {
    id: 'logo_flash',
    name: 'Crest Flash',
    subtitle: 'Champion Emblem Flare',
    icon: 'Zap',
    color: '#FF007F',
    glow: 'rgba(255, 0, 127, 0.7)',
    description: 'Supersonic victory emblem burst with shockwave coronas and golden laurels.',
    keyShortcut: '6',
  },
  matrix_cascade: {
    id: 'matrix_cascade',
    name: 'Matrix Rain',
    subtitle: 'Digital Overlord Glyph',
    icon: 'Terminal',
    color: '#00FFA3',
    glow: 'rgba(0, 255, 163, 0.7)',
    description: 'Streaming cyber-matrix rain of runes with rotating wireframe sphere.',
    keyShortcut: '7',
  },
};

export interface NetworkSyncState {
  type: 'state_sync';
  timestamp: number;
  ball: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    speed: number;
    lastHitPlayerId: string | null;
    lastHitColor: string;
  };
  phase: GamePhase;
  countdown: number;
  arenaRadius: number;
  activePlayerIds: string[];
  players: Record<string, {
    paddlePos: number;
    lives: number;
    isEliminated: boolean;
    wallIndex: number;
    score: number;
  }>;
  traps: TrapInfo[];
}

export type NetworkConnectionQuality = 'excellent' | 'good' | 'fair' | 'poor' | 'local';

export interface PeerLatencyInfo {
  peerId: string;
  name: string;
  color: string;
  ping: number;
  isHost: boolean;
  isBot: boolean;
  status: 'connected' | 'reconnecting' | 'idle';
}

export interface NetworkStats {
  ping: number; // in milliseconds
  jitter: number; // in milliseconds
  status: 'connected' | 'connecting' | 'disconnected' | 'local';
  quality: NetworkConnectionQuality;
  connectedPeersCount: number;
  roomId: string;
  peerLatencies: PeerLatencyInfo[];
  tickRate: number; // e.g. 60
  packetLossPercent: number;
  nextReconnectAttemptAt?: number;
  reconnectAttempt?: number;
}

export interface PerformanceStats {
  fps: number;
  frameTime: number; // in ms
  minFrameTime: number;
  maxFrameTime: number;
  avgFrameTime: number;
  frameHistory: number[]; // rolling history of frame times (ms)
  droppedFrames: number;
  low1PercentFps: number;
}

export type PilotAvatarId =
  | 'quantum_atom'
  | 'plasma_bolt'
  | 'nexus_crown'
  | 'cyber_skull'
  | 'phoenix_flame'
  | 'matrix_terminal'
  | 'cyber_star'
  | 'neon_shield'
  | 'radar_target'
  | 'void_eye'
  | 'hazard_bio'
  | 'glitch_cpu';

export interface PilotAvatarConfig {
  id: PilotAvatarId;
  name: string;
  category: 'energy' | 'combat' | 'cyber' | 'apex';
  icon: string;
  tagline: string;
  accentColor: string;
}

export const PILOT_AVATARS: Record<PilotAvatarId, PilotAvatarConfig> = {
  quantum_atom: {
    id: 'quantum_atom',
    name: 'Quantum Core',
    category: 'energy',
    icon: 'Atom',
    tagline: 'Infinite sub-atomic kinetic precision',
    accentColor: '#00F5FF',
  },
  plasma_bolt: {
    id: 'plasma_bolt',
    name: 'Plasma Bolt',
    category: 'energy',
    icon: 'Zap',
    tagline: 'High-voltage lightning fast reflex',
    accentColor: '#39FF14',
  },
  nexus_crown: {
    id: 'nexus_crown',
    name: 'Apex Crown',
    category: 'apex',
    icon: 'Crown',
    tagline: 'Undisputed champion of the neon ring',
    accentColor: '#FFB800',
  },
  cyber_skull: {
    id: 'cyber_skull',
    name: 'Cyber Phantom',
    category: 'combat',
    icon: 'Skull',
    tagline: 'Ruthless saboteur from the dark web',
    accentColor: '#FF007F',
  },
  phoenix_flame: {
    id: 'phoenix_flame',
    name: 'Solar Phoenix',
    category: 'energy',
    icon: 'Flame',
    tagline: 'Rising from the volcanic crucible',
    accentColor: '#FF5500',
  },
  matrix_terminal: {
    id: 'matrix_terminal',
    name: 'Matrix Node',
    category: 'cyber',
    icon: 'Terminal',
    tagline: 'Root terminal system architect',
    accentColor: '#00FFA3',
  },
  cyber_star: {
    id: 'cyber_star',
    name: 'Stellar Nova',
    category: 'apex',
    icon: 'Sparkles',
    tagline: 'Cosmic celestial energy burst',
    accentColor: '#A855F7',
  },
  neon_shield: {
    id: 'neon_shield',
    name: 'Aegis Vanguard',
    category: 'combat',
    icon: 'Shield',
    tagline: 'Impenetrable defensive wall bastion',
    accentColor: '#00D2FF',
  },
  radar_target: {
    id: 'radar_target',
    name: 'Cyber Hunter',
    category: 'combat',
    icon: 'Crosshair',
    tagline: 'Lock-on trajectory calculation',
    accentColor: '#FF1493',
  },
  void_eye: {
    id: 'void_eye',
    name: 'Void Gaze',
    category: 'cyber',
    icon: 'Eye',
    tagline: 'All-seeing observer of the arena',
    accentColor: '#BD00FF',
  },
  hazard_bio: {
    id: 'hazard_bio',
    name: 'Bio Hazard',
    category: 'combat',
    icon: 'Radio',
    tagline: 'Radioactive toxic zone specialist',
    accentColor: '#EAB308',
  },
  glitch_cpu: {
    id: 'glitch_cpu',
    name: 'Neural Grid',
    category: 'cyber',
    icon: 'Cpu',
    tagline: 'Quantum cyber-synapse overdrive',
    accentColor: '#06B6D4',
  },
};

export type BannerGradientId =
  | 'cyber_cyan'
  | 'magenta_drive'
  | 'toxic_matrix'
  | 'solar_flare'
  | 'cosmic_nebula'
  | 'volcanic_ash'
  | 'abyssal_deep'
  | 'frozen_aurora'
  | 'gold_apex'
  | 'dark_matter';

export interface BannerGradientConfig {
  id: BannerGradientId;
  name: string;
  gradientCss: string;
  accentHex: string;
  borderHex: string;
  glowColor: string;
}

export const BANNER_GRADIENTS: Record<BannerGradientId, BannerGradientConfig> = {
  cyber_cyan: {
    id: 'cyber_cyan',
    name: 'Cybernetic Cyan',
    gradientCss: 'linear-gradient(135deg, rgba(0, 245, 255, 0.35) 0%, rgba(5, 18, 35, 0.95) 100%)',
    accentHex: '#00F5FF',
    borderHex: 'rgba(0, 245, 255, 0.6)',
    glowColor: 'rgba(0, 245, 255, 0.4)',
  },
  magenta_drive: {
    id: 'magenta_drive',
    name: 'Neon Magenta',
    gradientCss: 'linear-gradient(135deg, rgba(255, 0, 127, 0.35) 0%, rgba(35, 2, 20, 0.95) 100%)',
    accentHex: '#FF007F',
    borderHex: 'rgba(255, 0, 127, 0.6)',
    glowColor: 'rgba(255, 0, 127, 0.4)',
  },
  toxic_matrix: {
    id: 'toxic_matrix',
    name: 'Acid Matrix',
    gradientCss: 'linear-gradient(135deg, rgba(57, 255, 20, 0.35) 0%, rgba(4, 28, 6, 0.95) 100%)',
    accentHex: '#39FF14',
    borderHex: 'rgba(57, 255, 20, 0.6)',
    glowColor: 'rgba(57, 255, 20, 0.4)',
  },
  solar_flare: {
    id: 'solar_flare',
    name: 'Solar Flare',
    gradientCss: 'linear-gradient(135deg, rgba(255, 184, 0, 0.35) 0%, rgba(40, 15, 0, 0.95) 100%)',
    accentHex: '#FFB800',
    borderHex: 'rgba(255, 184, 0, 0.6)',
    glowColor: 'rgba(255, 184, 0, 0.4)',
  },
  cosmic_nebula: {
    id: 'cosmic_nebula',
    name: 'Cosmic Nebula',
    gradientCss: 'linear-gradient(135deg, rgba(168, 85, 247, 0.35) 0%, rgba(20, 2, 45, 0.95) 100%)',
    accentHex: '#A855F7',
    borderHex: 'rgba(168, 85, 247, 0.6)',
    glowColor: 'rgba(168, 85, 247, 0.4)',
  },
  volcanic_ash: {
    id: 'volcanic_ash',
    name: 'Volcanic Magma',
    gradientCss: 'linear-gradient(135deg, rgba(255, 69, 0, 0.35) 0%, rgba(35, 5, 0, 0.95) 100%)',
    accentHex: '#FF4500',
    borderHex: 'rgba(255, 69, 0, 0.6)',
    glowColor: 'rgba(255, 69, 0, 0.4)',
  },
  abyssal_deep: {
    id: 'abyssal_deep',
    name: 'Abyssal Trench',
    gradientCss: 'linear-gradient(135deg, rgba(0, 210, 255, 0.35) 0%, rgba(0, 30, 60, 0.95) 100%)',
    accentHex: '#00D2FF',
    borderHex: 'rgba(0, 210, 255, 0.6)',
    glowColor: 'rgba(0, 210, 255, 0.4)',
  },
  frozen_aurora: {
    id: 'frozen_aurora',
    name: 'Frozen Aurora',
    gradientCss: 'linear-gradient(135deg, rgba(56, 189, 248, 0.35) 0%, rgba(2, 25, 45, 0.95) 100%)',
    accentHex: '#38BDF8',
    borderHex: 'rgba(56, 189, 248, 0.6)',
    glowColor: 'rgba(56, 189, 248, 0.4)',
  },
  gold_apex: {
    id: 'gold_apex',
    name: 'Apex Champion',
    gradientCss: 'linear-gradient(135deg, rgba(255, 215, 0, 0.4) 0%, rgba(45, 30, 0, 0.95) 100%)',
    accentHex: '#FFD700',
    borderHex: 'rgba(255, 215, 0, 0.7)',
    glowColor: 'rgba(255, 215, 0, 0.45)',
  },
  dark_matter: {
    id: 'dark_matter',
    name: 'Dark Matter Void',
    gradientCss: 'linear-gradient(135deg, rgba(255, 255, 255, 0.15) 0%, rgba(10, 10, 15, 0.98) 100%)',
    accentHex: '#E2E8F0',
    borderHex: 'rgba(255, 255, 255, 0.4)',
    glowColor: 'rgba(255, 255, 255, 0.2)',
  },
};

export interface PilotProfile {
  pilotName: string;
  avatarId: PilotAvatarId;
  bannerId?: BannerGradientId;
  neonColor?: string;
  title?: string;
  updatedAt: number;
}

// ----------------------------------------------------
// ACHIEVEMENTS & BADGES MILESTONES SYSTEM
// ----------------------------------------------------

export type AchievementId =
  | 'bounces_100_match'
  | 'bounces_50_match'
  | 'win_streak_5'
  | 'win_streak_3'
  | 'first_blood'
  | 'elims_10'
  | 'elims_50'
  | 'elims_5_match'
  | 'flawless_victory'
  | 'trap_master_25'
  | 'powerup_hoarder_15'
  | 'match_victories_10'
  | 'speed_demon_survival'
  | 'all_realms_explorer';

export type AchievementCategory = 'precision' | 'combat' | 'survival' | 'tactics' | 'mastery';

export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'diamond' | 'apex';

export interface AchievementConfig {
  id: AchievementId;
  title: string;
  description: string;
  category: AchievementCategory;
  tier: AchievementTier;
  iconName: string;
  badgeColor: string;
  badgeBg: string;
  badgeBorder: string;
  badgeGlow: string;
  maxProgress: number;
  unit?: string;
  rewardTitle: string;
}

export interface AchievementProgress {
  id: AchievementId;
  unlocked: boolean;
  unlockedAt?: number;
  currentProgress: number;
  maxProgress: number;
}

export const ACHIEVEMENTS_CONFIG: Record<AchievementId, AchievementConfig> = {
  bounces_100_match: {
    id: 'bounces_100_match',
    title: 'Centurion Kineticist',
    description: 'Perform 100 paddle bounces in a single survival match.',
    category: 'precision',
    tier: 'apex',
    iconName: 'Activity',
    badgeColor: '#00F5FF',
    badgeBg: 'bg-cyan-950/60',
    badgeBorder: 'border-cyan-400',
    badgeGlow: 'rgba(0, 245, 255, 0.4)',
    maxProgress: 100,
    unit: 'bounces',
    rewardTitle: 'Kinetic Centurion',
  },
  bounces_50_match: {
    id: 'bounces_50_match',
    title: 'Rally Vanguard',
    description: 'Perform 50 paddle bounces in a single match.',
    category: 'precision',
    tier: 'gold',
    iconName: 'Shield',
    badgeColor: '#38BDF8',
    badgeBg: 'bg-sky-950/60',
    badgeBorder: 'border-sky-400',
    badgeGlow: 'rgba(56, 189, 248, 0.35)',
    maxProgress: 50,
    unit: 'bounces',
    rewardTitle: 'Rally Keeper',
  },
  win_streak_5: {
    id: 'win_streak_5',
    title: 'Undefeated Overlord',
    description: 'Achieve a winning streak of 5 consecutive victories.',
    category: 'mastery',
    tier: 'apex',
    iconName: 'Flame',
    badgeColor: '#FFB800',
    badgeBg: 'bg-amber-950/60',
    badgeBorder: 'border-amber-400',
    badgeGlow: 'rgba(255, 184, 0, 0.45)',
    maxProgress: 5,
    unit: 'streak',
    rewardTitle: 'Unbroken Apex',
  },
  win_streak_3: {
    id: 'win_streak_3',
    title: 'Hot Streak',
    description: 'Achieve 3 consecutive match victories.',
    category: 'mastery',
    tier: 'silver',
    iconName: 'Zap',
    badgeColor: '#FB923C',
    badgeBg: 'bg-orange-950/60',
    badgeBorder: 'border-orange-400',
    badgeGlow: 'rgba(251, 146, 60, 0.35)',
    maxProgress: 3,
    unit: 'streak',
    rewardTitle: 'Firestarter',
  },
  first_blood: {
    id: 'first_blood',
    title: 'First Blood',
    description: 'Breach an opposing pilot wall for an elimination.',
    category: 'combat',
    tier: 'bronze',
    iconName: 'Crosshair',
    badgeColor: '#F43F5E',
    badgeBg: 'bg-rose-950/60',
    badgeBorder: 'border-rose-400',
    badgeGlow: 'rgba(244, 63, 94, 0.35)',
    maxProgress: 1,
    unit: 'elim',
    rewardTitle: 'Striker',
  },
  elims_10: {
    id: 'elims_10',
    title: 'Combat Veteran',
    description: 'Score 10 lifetime eliminations across all matches.',
    category: 'combat',
    tier: 'silver',
    iconName: 'Swords',
    badgeColor: '#A855F7',
    badgeBg: 'bg-purple-950/60',
    badgeBorder: 'border-purple-400',
    badgeGlow: 'rgba(168, 85, 247, 0.35)',
    maxProgress: 10,
    unit: 'elims',
    rewardTitle: 'Gladiator',
  },
  elims_50: {
    id: 'elims_50',
    title: 'Apex Eliminator',
    description: 'Score 50 lifetime eliminations in the octagon arena.',
    category: 'combat',
    tier: 'diamond',
    iconName: 'Trophy',
    badgeColor: '#EC4899',
    badgeBg: 'bg-pink-950/60',
    badgeBorder: 'border-pink-400',
    badgeGlow: 'rgba(236, 72, 153, 0.45)',
    maxProgress: 50,
    unit: 'elims',
    rewardTitle: 'Arena Reaper',
  },
  elims_5_match: {
    id: 'elims_5_match',
    title: 'Arena Dominator',
    description: 'Score 5 eliminations in a single 8-player octagon match.',
    category: 'combat',
    tier: 'diamond',
    iconName: 'Skull',
    badgeColor: '#E11D48',
    badgeBg: 'bg-red-950/60',
    badgeBorder: 'border-red-400',
    badgeGlow: 'rgba(225, 29, 72, 0.45)',
    maxProgress: 5,
    unit: 'elims',
    rewardTitle: 'Octagon Kingpin',
  },
  flawless_victory: {
    id: 'flawless_victory',
    title: 'Flawless Shield',
    description: 'Win a match with all 3 shield lives intact.',
    category: 'survival',
    tier: 'diamond',
    iconName: 'Crown',
    badgeColor: '#FFD700',
    badgeBg: 'bg-yellow-950/60',
    badgeBorder: 'border-yellow-400',
    badgeGlow: 'rgba(255, 215, 0, 0.45)',
    maxProgress: 1,
    unit: 'win',
    rewardTitle: 'Untouchable',
  },
  trap_master_25: {
    id: 'trap_master_25',
    title: 'Tactical Saboteur',
    description: 'Deploy 25 tactical traps (Pegs, Gravity Wells, Spinners).',
    category: 'tactics',
    tier: 'silver',
    iconName: 'Sparkles',
    badgeColor: '#C084FC',
    badgeBg: 'bg-fuchsia-950/60',
    badgeBorder: 'border-fuchsia-400',
    badgeGlow: 'rgba(192, 132, 252, 0.35)',
    maxProgress: 25,
    unit: 'traps',
    rewardTitle: 'Hazard Architect',
  },
  powerup_hoarder_15: {
    id: 'powerup_hoarder_15',
    title: 'Energy Overcharge',
    description: 'Collect 15 power-up orbs in match arenas.',
    category: 'tactics',
    tier: 'bronze',
    iconName: 'Zap',
    badgeColor: '#34D399',
    badgeBg: 'bg-emerald-950/60',
    badgeBorder: 'border-emerald-400',
    badgeGlow: 'rgba(52, 211, 153, 0.35)',
    maxProgress: 15,
    unit: 'orbs',
    rewardTitle: 'Pulse Collector',
  },
  match_victories_10: {
    id: 'match_victories_10',
    title: 'Neon Champion',
    description: 'Win 10 total matches in Side Out.',
    category: 'mastery',
    tier: 'gold',
    iconName: 'Award',
    badgeColor: '#F59E0B',
    badgeBg: 'bg-amber-950/60',
    badgeBorder: 'border-amber-400',
    badgeGlow: 'rgba(245, 158, 11, 0.4)',
    maxProgress: 10,
    unit: 'wins',
    rewardTitle: 'Arena Master',
  },
  speed_demon_survival: {
    id: 'speed_demon_survival',
    title: 'Iron Wall',
    description: 'Survive for more than 120 seconds in a match.',
    category: 'survival',
    tier: 'silver',
    iconName: 'Clock',
    badgeColor: '#38BDF8',
    badgeBg: 'bg-sky-950/60',
    badgeBorder: 'border-sky-400',
    badgeGlow: 'rgba(56, 189, 248, 0.35)',
    maxProgress: 120,
    unit: 'seconds',
    rewardTitle: 'Endurance Pilot',
  },
  all_realms_explorer: {
    id: 'all_realms_explorer',
    title: 'Cosmic Voyager',
    description: 'Engage in battle across 5 different arena realm aesthetics.',
    category: 'mastery',
    tier: 'bronze',
    iconName: 'Globe',
    badgeColor: '#818CF8',
    badgeBg: 'bg-indigo-950/60',
    badgeBorder: 'border-indigo-400',
    badgeGlow: 'rgba(129, 140, 248, 0.35)',
    maxProgress: 5,
    unit: 'realms',
    rewardTitle: 'Realm Walker',
  },
};

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderColor: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
  isGhost?: boolean;
}





