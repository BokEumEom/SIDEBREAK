import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Player,
  Ball,
  TrapInfo,
  TrapType,
  ArenaVertex,
  Particle,
  GamePhase,
  NEON_COLORS,
  TRAP_CONFIGS,
  PowerUpInfo,
  PowerUpType,
  POWERUP_CONFIGS,
  KillFeedEvent,
  ArenaAestheticId,
  ARENA_AESTHETICS,
  SupernovaHazard,
  SpectatorCameraState,
  SpectatorTrackingTarget,
  ChaosEventState,
  ChaosObstacle,
  ChaosObstacleShape,
  NetworkStats,
  PerformanceStats,
  PilotAvatarId,
  BannerGradientId,
  GhostPaddleIndicator,
  ChatMessage,
} from './types';
import { sound } from './audio';
import {
  calculateArenaPolygon,
  updateBallPhysics,
  predictBallPosition,
  getPaddleSegment,
  pointSegmentDistance,
  isPointInsidePolygon,
  updateSupernovaHazard,
  applySupernovaForces,
  updateChaosObstacles,
} from './physics';
import { BotManager } from './bots';
import { NetworkRoom } from './multiplayer/room';
import { GameRenderer } from './renderer';
import { Lobby } from './components/Lobby';
import { GameHUD } from './components/GameHUD';
import { KillFeed } from './components/KillFeed';
import { GameOverModal } from './components/GameOverModal';
import { MatchSummaryModal } from './components/MatchSummaryModal';
import {
  recordMatchResult,
  getPilotProfile,
  savePilotProfile,
  markActiveMatchStarted,
  markActiveMatchEnded,
  checkAndHandleAbandonedMatch,
  applyRageQuitPenalty,
} from './services/storage';

const BOT_NAMES = [
  'VORTEX', 'CIPHER', 'NEXUS', 'ECHO', 'PULSE', 'VALKYRIE', 'SPECTRE', 'BLAZE'
];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<GameRenderer | null>(null);

  // Network & Game Systems
  const roomRef = useRef<NetworkRoom>(new NetworkRoom());
  const botManagerRef = useRef<BotManager>(new BotManager());
  const matchSavedRef = useRef<boolean>(false);

  // Game State
  const [phase, setPhase] = useState<GamePhase>('lobby');
  const [countdown, setCountdown] = useState<number>(3);
  const [soundMuted, setSoundMuted] = useState<boolean>(false);
  const [botDifficulty, setBotDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [matchTime, setMatchTime] = useState<number>(0);
  const [winner, setWinner] = useState<Player | null>(null);
  const [killFeedEvents, setKillFeedEvents] = useState<KillFeedEvent[]>([]);
  const [arenaAesthetic, setArenaAesthetic] = useState<ArenaAestheticId>('volcanic');
  const [showMatchSummary, setShowMatchSummary] = useState<boolean>(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  // Stats
  const totalBouncesRef = useRef<number>(0);
  const totalTrapsPlacedRef = useRef<number>(0);
  const matchTimeRef = useRef<number>(0);

  // Saboteur UI State
  const [selectedTrap, setSelectedTrap] = useState<TrapType>('peg');
  const [trapCooldowns, setTrapCooldowns] = useState<Record<TrapType, number>>({
    peg: 0,
    gravity_well: 0,
    spinner: 0,
  });

  // Spectator Free-Roaming Camera State
  const [isSpectatorMode, setIsSpectatorMode] = useState<boolean>(false);
  const [spectatorTarget, setSpectatorTarget] = useState<SpectatorTrackingTarget>('free');
  const [spectatorZoom, setSpectatorZoom] = useState<number>(1.0);
  const spectatorOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isPanningRef = useRef<boolean>(false);
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const panOffsetStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const spectatorTargetRef = useRef<SpectatorTrackingTarget>('free');
  spectatorTargetRef.current = spectatorTarget;
  const spectatorZoomRef = useRef<number>(1.0);
  spectatorZoomRef.current = spectatorZoom;
  const isSpectatorModeRef = useRef<boolean>(false);
  isSpectatorModeRef.current = isSpectatorMode;

  const handleToggleSpectatorMode = useCallback(() => {
    setIsSpectatorMode((prev) => {
      const nextVal = !prev;
      sound.playSpectatorToggle(nextVal);
      return nextVal;
    });
  }, []);

  const handleResetCamera = useCallback(() => {
    spectatorOffsetRef.current = { x: 0, y: 0 };
    setSpectatorZoom(1.0);
    setSpectatorTarget('free');
  }, []);

  const handleAdjustZoom = useCallback((delta: number) => {
    setSpectatorZoom((prev) => Math.max(0.5, Math.min(2.5, +(prev + delta).toFixed(2))));
  }, []);

  // Local Player Profile
  const [initialProfile] = useState(() => getPilotProfile());
  const [localPlayerId] = useState<string>(() => 'player_' + Math.random().toString(36).substring(2, 9));
  const [localName, setLocalName] = useState<string>(() => initialProfile.pilotName || 'CyberPilot');
  const [localColor, setLocalColor] = useState<string>(() => initialProfile.neonColor || NEON_COLORS[0].hex);

  // Players Array
  const [players, setPlayers] = useState<Player[]>(() => [
    {
      id: localPlayerId,
      name: initialProfile.pilotName || 'CyberPilot',
      color: initialProfile.neonColor || NEON_COLORS[0].hex,
      glowColor: (NEON_COLORS.find(c => c.hex === initialProfile.neonColor) || NEON_COLORS[0]).glow,
      avatarId: initialProfile.avatarId || 'quantum_atom',
      bannerId: initialProfile.bannerId || 'cyber_neon',
      isHost: true,
      isBot: false,
      isEliminated: false,
      isMe: true,
      lives: 3,
      maxLives: 3,
      wallIndex: 0,
      paddlePos: 0.5,
      paddleWidth: 0.26,
      score: 0,
      trapsPlaced: 0,
      trapsTriggered: 0,
      bounces: 0,
      timeSurvived: 0,
      eliminations: 0,
      powerupsCollected: 0,
      ready: true,
    },
  ]);

  // High-frequency mutable refs for 60fps game loop
  const playersRef = useRef<Player[]>([]);
  playersRef.current = players;
  const lastPhysicsSyncRef = useRef<number>(0);

  const ballRef = useRef<Ball>({
    x: 0,
    y: 0,
    vx: 240,
    vy: 180,
    radius: 7,
    speed: 300,
    lastHitPlayerId: null,
    lastHitColor: NEON_COLORS[0].hex,
    trail: [],
    timestamp: Date.now(),
  });

  const trapsRef = useRef<TrapInfo[]>([]);
  const powerupsRef = useRef<PowerUpInfo[]>([]);
  const lastPowerUpSpawnRef = useRef<number>(Date.now() + 3000);
  const slowMotionUntilRef = useRef<number>(0);
  const supernovaRef = useRef<SupernovaHazard | null>(null);

  const particlesRef = useRef<Particle[]>([]);
  const ghostPaddlesRef = useRef<GhostPaddleIndicator[]>([]);
  const [ghostIndicators, setGhostIndicators] = useState<GhostPaddleIndicator[]>([]);
  const arenaRadiusRef = useRef<number>(240);
  const arenaCenterRef = useRef<{ x: number; y: number }>({ x: 400, y: 350 });
  const activeVerticesRef = useRef<ArenaVertex[]>([]);

  // Instant Spectator Camera Snap & Tracking Handler
  const handleSelectSpectatorTarget = useCallback((target: SpectatorTrackingTarget) => {
    setSpectatorTarget(target);
    spectatorTargetRef.current = target;

    if (target === 'free') {
      return;
    }

    if (target === 'ball') {
      if (ballRef.current) {
        const center = arenaCenterRef.current;
        spectatorOffsetRef.current = {
          x: center.x - ballRef.current.x,
          y: center.y - ballRef.current.y,
        };
        sound.playClick();
      }
      return;
    }

    // Instantly snap the camera to the selected player's current wall midpoint position
    const targetPlayer = playersRef.current.find((p) => p.id === target && !p.isEliminated);
    if (targetPlayer) {
      const vertices = activeVerticesRef.current;
      const vertIdx = vertices.findIndex((v) => v.playerId === targetPlayer.id);
      if (vertIdx !== -1) {
        const count = vertices.length;
        const v0 = vertices[vertIdx];
        const v1 = vertices[(vertIdx + 1) % count];
        const seg = getPaddleSegment(v0, v1, targetPlayer.paddlePos, targetPlayer.paddleWidth);
        const center = arenaCenterRef.current;
        // Instant snap
        spectatorOffsetRef.current = {
          x: center.x - seg.center.x,
          y: center.y - seg.center.y,
        };
        sound.playClick();
      }
    }
  }, []);

  // Chaos Event State (60s mark rare event)
  const chaosEventRef = useRef<ChaosEventState>({
    active: false,
    triggered: false,
    duration: 15,
    remainingTime: 15,
    colorShiftProgress: 0,
    obstacles: [],
  });
  const [chaosEventActive, setChaosEventActive] = useState<boolean>(false);
  const [chaosRemainingTime, setChaosRemainingTime] = useState<number>(0);

  // Input states
  const keysPressedRef = useRef<Record<string, boolean>>({});
  const mousePosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isPointerDownRef = useRef<boolean>(false);

  // Room ID from URL or default
  const [roomId] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('room') || 'side-out-' + Math.floor(1000 + Math.random() * 9000);
  });
  const [networkStats, setNetworkStats] = useState<NetworkStats | null>(null);
  const [performanceStats, setPerformanceStats] = useState<PerformanceStats>({
    fps: 60,
    frameTime: 16.6,
    minFrameTime: 16.6,
    maxFrameTime: 16.6,
    avgFrameTime: 16.6,
    frameHistory: Array(30).fill(16.6),
    droppedFrames: 0,
    low1PercentFps: 60,
  });
  const perfHistoryRef = useRef<number[]>([]);
  const lastPerfUpdateRef = useRef<number>(0);
  const frameTimesAccumRef = useRef<{ times: number[]; dropped: number }>({ times: [], dropped: 0 });

  // Spawn Particle Helper
  const spawnParticles = useCallback((
    x: number,
    y: number,
    color: string,
    count: number = 12,
    type: Particle['type'] = 'spark'
  ) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * 180;
      particlesRef.current.push({
        id: Math.random().toString(),
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: type === 'shockwave' ? 8 : 2 + Math.random() * 3.5,
        color,
        alpha: 1.0,
        life: 0,
        maxLife: type === 'shockwave' ? 0.4 : 0.5 + Math.random() * 0.4,
        type,
      });
    }
  }, []);

  // Wall Shatter Debris Explosion
  const spawnWallShatter = useCallback((v0: { x: number; y: number }, v1: { x: number; y: number }, color: string) => {
    sound.playWallShatter();
    if (rendererRef.current) rendererRef.current.addTrauma(0.6);

    const midX = (v0.x + v1.x) / 2;
    const midY = (v0.y + v1.y) / 2;
    const numShards = 14;

    for (let i = 0; i < numShards; i++) {
      const t = i / numShards;
      const px = v0.x + (v1.x - v0.x) * t;
      const py = v0.y + (v1.y - v0.y) * t;
      const angle = Math.atan2(py - arenaCenterRef.current.y, px - arenaCenterRef.current.x) + (Math.random() - 0.5) * 0.8;
      const speed = 120 + Math.random() * 220;

      // Create random triangular polygon shard
      const shardSize = 6 + Math.random() * 8;
      const polygonPoints = [
        { x: -shardSize, y: -shardSize / 2 },
        { x: shardSize, y: -shardSize / 2 },
        { x: (Math.random() - 0.5) * shardSize, y: shardSize },
      ];

      particlesRef.current.push({
        id: Math.random().toString(),
        x: px,
        y: py,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: shardSize,
        color,
        alpha: 1.0,
        life: 0,
        maxLife: 1.2 + Math.random() * 0.6,
        type: 'shatter',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 10,
        polygonPoints,
      });
    }
  }, []);

  // Add Dynamic Kill Feed Event Helper
  const addKillFeedEvent = useCallback((eventData: Omit<KillFeedEvent, 'id' | 'timestamp'> | KillFeedEvent) => {
    const newEvent: KillFeedEvent = {
      ...eventData,
      id: 'id' in eventData && eventData.id ? eventData.id : 'kf_' + Math.random().toString(36).substring(2, 9),
      timestamp: 'timestamp' in eventData && eventData.timestamp ? eventData.timestamp : Date.now(),
    };

    setKillFeedEvents((prev) => [newEvent, ...prev.filter((e) => e.id !== newEvent.id).slice(0, 3)]);

    setTimeout(() => {
      setKillFeedEvents((prev) => prev.filter((e) => e.id !== newEvent.id));
    }, 3800);

    // Broadcast over network if active
    if (roomRef.current) {
      roomRef.current.broadcast({
        type: 'kill_feed_event',
        event: newEvent,
      });
    }
  }, []);

  // Check for abandoned match penalty on initial startup
  useEffect(() => {
    const penalty = checkAndHandleAbandonedMatch();
    if (penalty) {
      sound.playPenaltySound();
    }
  }, []);

  // BeforeUnload deterrent check
  useEffect(() => {
    const handleBeforeUnload = () => {
      if ((phase === 'playing' || phase === 'countdown') && !matchSavedRef.current) {
        applyRageQuitPenalty('Match Abandoned: Session terminated prematurely during active battle.');
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [phase]);

  // Initialize Network and Room
  useEffect(() => {
    const room = roomRef.current;
    room.init(roomId, localName, {
      onConnect: ({ peerId }) => {
        // Connected
        setNetworkStats(room.getNetworkStats(playersRef.current));
      },
      onReconnecting: (attempt, maxAttempts) => {
        setNetworkStats(room.getNetworkStats(playersRef.current));
      },
      onReconnected: ({ peerId }) => {
        setNetworkStats(room.getNetworkStats(playersRef.current));
        // Re-sync current player paddle position and lives state
        const me = playersRef.current.find((p) => p.isMe);
        if (me) {
          room.setMyState({
            paddlePos: me.paddlePos,
            lives: me.lives,
            isEliminated: me.isEliminated,
            score: me.score,
          });
        }
      },
      onNetworkStats: (stats) => {
        setNetworkStats(stats);
      },
      onPeerJoin: (peerId, data) => {
        // Broadcast my full profile to ensure the new peer gets the accurate details
        const me = playersRef.current.find((p) => p.isMe);
        if (me && roomRef.current) {
          roomRef.current.broadcast({
            type: 'profile_update',
            profile: {
              name: me.name,
              color: me.color,
              glowColor: me.glowColor,
              avatarId: me.avatarId,
              bannerId: me.bannerId,
            },
          });
        }

        setPlayers((prev) => {
          if (prev.some((p) => p.id === peerId)) return prev;
          if (prev.length >= 8) return prev;
          const nextColor = NEON_COLORS[prev.length % NEON_COLORS.length];
          return [
            ...prev,
            {
              id: peerId,
              name: data?.name || `Pilot ${prev.length + 1}`,
              color: nextColor.hex,
              glowColor: nextColor.glow,
              isHost: false,
              isBot: false,
              isEliminated: false,
              isMe: false,
              lives: 3,
              maxLives: 3,
              wallIndex: prev.length,
              paddlePos: 0.5,
              paddleWidth: 0.26,
              score: 0,
              trapsPlaced: 0,
              bounces: 0,
              ready: true,
            },
          ];
        });
      },
      onPeerLeave: (peerId) => {
        setPlayers((prev) => prev.filter((p) => p.id !== peerId));
      },
      onPeerState: (peerId, state) => {
        if (state.paddlePos !== undefined) {
          const target = playersRef.current.find((p) => p.id === peerId);
          if (target) {
            target.paddlePos = state.paddlePos;
          }
        }
      },
      onMessage: (from, msg) => {
        if (msg.type === 'profile_update') {
          setPlayers((prev) =>
            prev.map((p) =>
              p.id === from
                ? {
                    ...p,
                    name: msg.profile.name ?? p.name,
                    color: msg.profile.color ?? p.color,
                    glowColor: msg.profile.glowColor ?? p.glowColor,
                    avatarId: msg.profile.avatarId ?? p.avatarId,
                    bannerId: msg.profile.bannerId ?? p.bannerId,
                  }
                : p
            )
          );
        } else if (msg.type === 'deploy_trap') {
          trapsRef.current.push(msg.trap);
          sound.playTrapDeploy();
          spawnParticles(msg.trap.x, msg.trap.y, msg.trap.color, 16, 'shockwave');
        } else if (msg.type === 'spawn_powerup') {
          powerupsRef.current.push(msg.powerup);
          spawnParticles(msg.powerup.x, msg.powerup.y, msg.powerup.color, 14, 'shockwave');
        } else if (msg.type === 'collect_powerup') {
          powerupsRef.current = powerupsRef.current.filter((p) => p.id !== msg.powerupId);
          const target = playersRef.current.find((p) => p.id === msg.recipientId);
          if (target) {
            if (msg.powerupType === 'double_paddle') {
              target.doublePaddleUntil = Date.now() + 9000;
              target.paddleWidth = 0.52;
            } else if (msg.powerupType === 'shield_protection') {
              target.hasShield = true;
            } else if (msg.powerupType === 'slow_motion') {
              slowMotionUntilRef.current = Date.now() + 7000;
            }
          }
          sound.playPowerUpCollect(msg.powerupType);
          const b = ballRef.current;
          if (msg.powerupType && POWERUP_CONFIGS[msg.powerupType]) {
            if (rendererRef.current) rendererRef.current.addTrauma(0.22, b.x, b.y, POWERUP_CONFIGS[msg.powerupType].color);
            spawnParticles(b.x, b.y, POWERUP_CONFIGS[msg.powerupType].color, 24, 'shockwave');
          }
        } else if (msg.type === 'kill_feed_event' && msg.event) {
          const incomingEvt: KillFeedEvent = msg.event;
          setKillFeedEvents((prev) => [incomingEvt, ...prev.filter((e) => e.id !== incomingEvt.id).slice(0, 3)]);
          setTimeout(() => {
            setKillFeedEvents((prev) => prev.filter((e) => e.id !== incomingEvt.id));
          }, 3800);
        } else if (msg.type === 'chat_message' && msg.message) {
          setChatMessages((prev) => [...prev.slice(-49), msg.message]);
          if (msg.message.isGhost) {
            sound.playGhostChatSound();
          } else {
            sound.playChatSound();
          }
        } else if (msg.type === 'sync_physics') {
          const amIHost = playersRef.current.find((p) => p.isMe)?.isHost ?? false;
          if (!amIHost) {
            if (msg.ball) {
              const b = ballRef.current;
              b.x = msg.ball.x;
              b.y = msg.ball.y;
              b.vx = msg.ball.vx;
              b.vy = msg.ball.vy;
              b.speed = msg.ball.speed;
              if (msg.ball.lastHitPlayerId !== undefined) b.lastHitPlayerId = msg.ball.lastHitPlayerId;
              if (msg.ball.lastHitColor) b.lastHitColor = msg.ball.lastHitColor;
            }
            if (msg.players) {
              setPlayers((prev) => {
                let changed = false;
                const next = [...prev];
                for (let i = 0; i < next.length; i++) {
                  const p = { ...next[i] };
                  const s = msg.players.find((sp: any) => sp.id === p.id);
                  if (s) {
                    if (p.isEliminated === false && s.isEliminated === true) {
                      p.isEliminated = true;
                      const vertIdx = activeVerticesRef.current.findIndex((v) => v.playerId === p.id);
                      if (vertIdx !== -1) {
                        const v0 = activeVerticesRef.current[vertIdx];
                        const v1 = activeVerticesRef.current[(vertIdx + 1) % activeVerticesRef.current.length];
                        
                        sound.playWallShatter();
                        if (rendererRef.current) rendererRef.current.addTrauma(0.6);
                        
                        const ghostIndicator: GhostPaddleIndicator = {
                          id: `ghost-${p.id}-${Date.now()}`,
                          playerId: p.id,
                          playerName: p.name,
                          playerColor: p.color,
                          v0: { x: v0.x, y: v0.y },
                          v1: { x: v1.x, y: v1.y },
                          paddlePos: p.paddlePos,
                          paddleWidth: p.paddleWidth || 0.25,
                          wallIndex: vertIdx,
                          timestamp: Date.now(),
                          duration: 18,
                          lifeRemaining: 18,
                          fadingProgress: 0,
                          isLocal: p.isMe,
                          avatarId: p.avatarId,
                        };
                        ghostPaddlesRef.current.push(ghostIndicator);
                        setGhostIndicators([...ghostPaddlesRef.current]);
                        p.lastPaddlePos = p.paddlePos;
                        p.lastWallIndex = vertIdx;
                        p.eliminatedAt = Date.now();
                      }
                    } else if (p.lives > s.lives) {
                      sound.playLifeLost();
                      if (rendererRef.current) rendererRef.current.addTrauma(0.4, ballRef.current.x, ballRef.current.y, '#FF0055');
                      spawnParticles(ballRef.current.x, ballRef.current.y, '#FF0055', 20, 'laser');
                    }

                    if (
                      p.lives !== s.lives ||
                      p.isEliminated !== s.isEliminated ||
                      p.score !== s.score ||
                      p.timeSurvived !== s.timeSurvived ||
                      p.rank !== s.rank ||
                      p.eliminations !== s.eliminations
                    ) {
                      changed = true;
                      p.lives = s.lives;
                      p.isEliminated = s.isEliminated;
                      p.score = s.score;
                      p.timeSurvived = s.timeSurvived;
                      p.rank = s.rank;
                      p.eliminations = s.eliminations;
                    }
                  }
                  next[i] = p;
                }
                return changed ? next : prev;
              });
            }
          }
        } else if (msg.type === 'game_event') {
          const amIHost = playersRef.current.find((p) => p.isMe)?.isHost ?? false;
          if (!amIHost) {
            const col = msg.col;
            const ballColor = msg.ballColor || '#00F5FF';
            const b = ballRef.current;
            if (col.type === 'paddle') {
              sound.playPaddleHit(col.speedRatio || 1.0);
              if (rendererRef.current) rendererRef.current.addTrauma(0.18, col.impactX || b.x, col.impactY || b.y, ballColor);
              spawnParticles(col.impactX || b.x, col.impactY || b.y, ballColor, 12, 'spark');
            } else if (col.type === 'shield_deflect') {
              sound.playShieldDeflect();
              if (rendererRef.current) rendererRef.current.addTrauma(0.35, col.impactX || b.x, col.impactY || b.y, '#FFB800');
              spawnParticles(col.impactX || b.x, col.impactY || b.y, '#FFB800', 20, 'shockwave');
            } else if (col.type === 'chaos_obstacle') {
              sound.playChaosObstacleBounce();
              const obsColor = col.obstacleColor || '#FF007F';
              if (rendererRef.current) rendererRef.current.addTrauma(0.24, col.impactX || b.x, col.impactY || b.y, obsColor);
              spawnParticles(col.impactX || b.x, col.impactY || b.y, obsColor, 16, 'spark');
            } else if (col.type === 'peg' || col.type === 'gravity_well' || col.type === 'spinner') {
              sound.playTrapHit(col.type);
              if (rendererRef.current) rendererRef.current.addTrauma(0.25, col.impactX || b.x, col.impactY || b.y, '#FF007F');
              spawnParticles(col.impactX || b.x, col.impactY || b.y, '#FF007F', 14, 'spark');
            }
          }
        } else if (msg.type === 'game_over') {
          const champ = playersRef.current.find((p) => p.id === msg.champId) || null;
          if (msg.players) {
            setPlayers(msg.players);
            playersRef.current = msg.players;
          }
          setWinner(champ);
          setPhase('game_over');
          sound.stopMusic();
          sound.playVictory();
          markActiveMatchEnded();
        } else if (msg.type === 'shift_aesthetic' && msg.aesthetic) {
          setArenaAesthetic(msg.aesthetic);
        } else if (msg.type === 'start_game') {
          if (Array.isArray(msg.players) && msg.players.length > 0) {
            setPlayers(msg.players);
            playersRef.current = msg.players;
          }
          if (msg.aesthetic) {
            setArenaAesthetic(msg.aesthetic);
            launchGameCountdown(msg.aesthetic);
          } else {
            launchGameCountdown();
          }
        }
      },
    });

    return () => {
      room.disconnect();
    };
  }, [roomId, spawnParticles]);

  // Lobby actions
  const broadcastMyProfile = (updates: Partial<Player>) => {
    if (!roomRef.current) return;
    const me = playersRef.current.find((p) => p.isMe);
    if (!me) return;
    
    roomRef.current.broadcast({
      type: 'profile_update',
      profile: {
        name: updates.name !== undefined ? updates.name : me.name,
        color: updates.color !== undefined ? updates.color : me.color,
        glowColor: updates.glowColor !== undefined ? updates.glowColor : me.glowColor,
        avatarId: updates.avatarId !== undefined ? updates.avatarId : me.avatarId,
        bannerId: updates.bannerId !== undefined ? updates.bannerId : me.bannerId,
      }
    });
  };

  const handleUpdateName = (name: string) => {
    setLocalName(name);
    const updatedName = name || 'CyberPilot';
    setPlayers((prev) =>
      prev.map((p) => (p.isMe ? { ...p, name: updatedName } : p))
    );
    broadcastMyProfile({ name: updatedName });
  };

  const handleUpdateColor = (colorHex: string) => {
    setLocalColor(colorHex);
    const colorObj = NEON_COLORS.find((c) => c.hex === colorHex) || NEON_COLORS[0];
    setPlayers((prev) =>
      prev.map((p) => (p.isMe ? { ...p, color: colorHex, glowColor: colorObj.glow } : p))
    );
    broadcastMyProfile({ color: colorHex, glowColor: colorObj.glow });
  };

  const handleUpdateAvatar = (avatarId: PilotAvatarId) => {
    setPlayers((prev) =>
      prev.map((p) => (p.isMe ? { ...p, avatarId } : p))
    );
    broadcastMyProfile({ avatarId });
  };

  const handleUpdateBanner = (bannerId: BannerGradientId) => {
    setPlayers((prev) =>
      prev.map((p) => (p.isMe ? { ...p, bannerId } : p))
    );
    broadcastMyProfile({ bannerId });
  };

  const handleAddBot = () => {
    setPlayers((prev) => {
      if (prev.length >= 8) return prev;
      const botIdx = prev.length;
      const botColor = NEON_COLORS[botIdx % NEON_COLORS.length];
      const botName = BOT_NAMES[botIdx % BOT_NAMES.length] || `BOT_${botIdx + 1}`;
      return [
        ...prev,
        {
          id: `bot_${Math.random().toString(36).substring(2, 9)}`,
          name: botName,
          color: botColor.hex,
          glowColor: botColor.glow,
          isHost: false,
          isBot: true,
          isEliminated: false,
          isMe: false,
          lives: 3,
          maxLives: 3,
          wallIndex: botIdx,
          paddlePos: 0.5,
          paddleWidth: 0.26,
          score: 0,
          trapsPlaced: 0,
          trapsTriggered: 0,
          bounces: 0,
          timeSurvived: 0,
          eliminations: 0,
          powerupsCollected: 0,
          ready: true,
          botDifficulty,
        },
      ];
    });
  };

  const handleRemoveBot = (id: string) => {
    setPlayers((prev) => prev.filter((p) => p.id !== id));
  };

  const handleFillBots = () => {
    setPlayers((prev) => {
      const updated = [...prev];
      while (updated.length < 8) {
        const botIdx = updated.length;
        const botColor = NEON_COLORS[botIdx % NEON_COLORS.length];
        const botName = BOT_NAMES[botIdx % BOT_NAMES.length] || `BOT_${botIdx + 1}`;
        updated.push({
          id: `bot_${Math.random().toString(36).substring(2, 9)}`,
          name: botName,
          color: botColor.hex,
          glowColor: botColor.glow,
          isHost: false,
          isBot: true,
          isEliminated: false,
          isMe: false,
          lives: 3,
          maxLives: 3,
          wallIndex: botIdx,
          paddlePos: 0.5,
          paddleWidth: 0.26,
          score: 0,
          trapsPlaced: 0,
          trapsTriggered: 0,
          bounces: 0,
          timeSurvived: 0,
          eliminations: 0,
          powerupsCollected: 0,
          ready: true,
          botDifficulty,
        });
      }
      return updated;
    });
  };

  const toggleSound = () => {
    const next = !soundMuted;
    setSoundMuted(next);
    sound.setMuted(next, next);
  };

  const ALL_AESTHETICS: ArenaAestheticId[] = ['volcanic', 'abyssal', 'glitch', 'supernova', 'cybergrid', 'synthwave', 'frozen'];

  const handleCycleAesthetic = useCallback(() => {
    const currentIndex = ALL_AESTHETICS.indexOf(arenaAesthetic);
    const nextIndex = (currentIndex + 1) % ALL_AESTHETICS.length;
    const nextAesthetic = ALL_AESTHETICS[nextIndex];
    setArenaAesthetic(nextAesthetic);
    if (roomRef.current) {
      roomRef.current.broadcast({
        type: 'shift_aesthetic',
        aesthetic: nextAesthetic,
      });
    }
  }, [arenaAesthetic]);

  // Send in-game text message via network broadcast
  const handleSendChatMessage = useCallback((text: string, isGhostExplicit?: boolean) => {
    if (!text.trim()) return;
    const myPlayer = playersRef.current.find((p) => p.isMe) || playersRef.current[0];
    const isGhost = isGhostExplicit !== undefined ? isGhostExplicit : (myPlayer?.isEliminated ?? false);
    const newMsg: ChatMessage = {
      id: 'msg_' + Math.random().toString(36).substring(2, 9),
      senderId: myPlayer?.id || roomRef.current?.peerId || 'local_me',
      senderName: myPlayer?.name || localName || 'Pilot',
      senderColor: isGhost ? '#C084FC' : (myPlayer?.color || localColor || '#00F5FF'),
      text: text.trim(),
      timestamp: Date.now(),
      isGhost,
    };

    setChatMessages((prev) => [...prev.slice(-49), newMsg]);
    if (isGhost) {
      sound.playGhostChatSound();
    } else {
      sound.playChatSound();
    }

    if (roomRef.current) {
      roomRef.current.broadcast({
        type: 'chat_message',
        message: newMsg,
      });
    }
  }, [localName, localColor]);

  // Exit match to lobby with rage quit deterrent check
  const handleExitToLobby = useCallback(() => {
    if ((phase === 'playing' || phase === 'countdown') && !matchSavedRef.current) {
      applyRageQuitPenalty();
      sound.playPenaltySound();
    }
    markActiveMatchEnded();
    sound.stopMusic();
    setPhase('lobby');
    setShowMatchSummary(false);
  }, [phase]);

  // Launch Game
  const launchGameCountdown = (overrideAesthetic?: ArenaAestheticId) => {
    markActiveMatchStarted();
    setPhase('countdown');
    setWinner(null);
    setShowMatchSummary(false);
    setKillFeedEvents([]);
    totalBouncesRef.current = 0;
    totalTrapsPlacedRef.current = 0;
    setMatchTime(0);
    matchTimeRef.current = 0;

    // Reset Spectator Camera State
    setIsSpectatorMode(false);
    setSpectatorTarget('free');
    setSpectatorZoom(1.0);
    spectatorOffsetRef.current = { x: 0, y: 0 };
    isPanningRef.current = false;

    const otherAesthetics = ALL_AESTHETICS.filter((a) => a !== arenaAesthetic);
    const chosenAesthetic = overrideAesthetic || (otherAesthetics.length > 0
      ? otherAesthetics[Math.floor(Math.random() * otherAesthetics.length)]
      : ALL_AESTHETICS[Math.floor(Math.random() * ALL_AESTHETICS.length)]);
    setArenaAesthetic(chosenAesthetic);

    // Reset all players
    setPlayers((prev) =>
      prev.map((p) => ({
        ...p,
        lives: 3,
        isEliminated: false,
        paddlePos: 0.5,
        paddleWidth: 0.26,
        doublePaddleUntil: 0,
        hasShield: false,
        bounces: 0,
        trapsPlaced: 0,
        trapsTriggered: 0,
        timeSurvived: 0,
        eliminations: 0,
        powerupsCollected: 0,
        rank: undefined,
      }))
    );

    trapsRef.current = [];
    powerupsRef.current = [];
    particlesRef.current = [];
    ghostPaddlesRef.current = [];
    setGhostIndicators([]);
    slowMotionUntilRef.current = 0;
    lastPowerUpSpawnRef.current = Date.now() + 3000;
    matchSavedRef.current = false;

    // Reset Chaos Event State
    chaosEventRef.current = {
      active: false,
      triggered: false,
      duration: 15,
      remainingTime: 15,
      colorShiftProgress: 0,
      obstacles: [],
    };
    setChaosEventActive(false);
    setChaosRemainingTime(0);

    // Initialize Supernova Arena Hazard
    supernovaRef.current = {
      id: 'supernova_core',
      x: arenaCenterRef.current.x,
      y: arenaCenterRef.current.y,
      radius: 22,
      maxRadius: 36,
      chargeTime: 0,
      maxChargeTime: 6.8,
      state: 'charging',
      pulseRadius: 0,
      maxPulseRadius: arenaRadiusRef.current * 1.35,
      pulseSpeed: 520,
      pulseActive: false,
      pulseProgress: 0,
      coreColor: '#A855F7',
      shockwaveColor: '#FFD700',
      lastPulseTime: 0,
    };

    // Reset ball in center
    const serveAngle = Math.random() * Math.PI * 2;
    const initialSpeed = 280;
    ballRef.current = {
      x: arenaCenterRef.current.x,
      y: arenaCenterRef.current.y,
      vx: Math.cos(serveAngle) * initialSpeed,
      vy: Math.sin(serveAngle) * initialSpeed,
      radius: 7,
      speed: initialSpeed,
      lastHitPlayerId: null,
      lastHitColor: NEON_COLORS[0].hex,
      trail: [],
      timestamp: Date.now(),
    };

    let count = 3;
    setCountdown(count);
    sound.playCountdown(false);

    const timer = setInterval(() => {
      count--;
      if (count > 0) {
        setCountdown(count);
        sound.playCountdown(false);
      } else if (count === 0) {
        setCountdown(0);
        sound.playCountdown(true);
      } else {
        clearInterval(timer);
        setPhase('playing');
        sound.startMusic();
      }
    }, 1000);
  };

  const handleStartGame = () => {
    // If fewer than 8 players, automatically fill with AI bots to create a full 8-player octagon arena
    let filledPlayers = [...playersRef.current];
    if (filledPlayers.length < 8) {
      while (filledPlayers.length < 8) {
        const botIdx = filledPlayers.length;
        const botColor = NEON_COLORS[botIdx % NEON_COLORS.length];
        const botName = BOT_NAMES[botIdx % BOT_NAMES.length] || `BOT_${botIdx + 1}`;
        filledPlayers.push({
          id: `bot_${Math.random().toString(36).substring(2, 9)}`,
          name: botName,
          color: botColor.hex,
          glowColor: botColor.glow,
          isHost: false,
          isBot: true,
          isEliminated: false,
          isMe: false,
          lives: 3,
          maxLives: 3,
          wallIndex: botIdx,
          paddlePos: 0.5,
          paddleWidth: 0.26,
          score: 0,
          trapsPlaced: 0,
          trapsTriggered: 0,
          bounces: 0,
          timeSurvived: 0,
          eliminations: 0,
          powerupsCollected: 0,
          ready: true,
          botDifficulty,
        });
      }
      setPlayers(filledPlayers);
      playersRef.current = filledPlayers;
    }

    const chosenAesthetic = ALL_AESTHETICS[Math.floor(Math.random() * ALL_AESTHETICS.length)];
    setArenaAesthetic(chosenAesthetic);

    roomRef.current.broadcast({ type: 'start_game', players: filledPlayers, aesthetic: chosenAesthetic });
    launchGameCountdown(chosenAesthetic);
  };

  const handleQuickMatch = () => {
    // Retain only human pilots (or local player) and dynamically generate 7 fresh AI bots for an instant 8-player octagon battle
    const humanPlayers = playersRef.current.filter((p) => !p.isBot);
    const basePlayer = humanPlayers.length > 0 ? humanPlayers[0] : localPlayer;

    const quickPlayers: Player[] = [
      {
        ...basePlayer,
        wallIndex: 0,
        lives: 3,
        maxLives: 3,
        isEliminated: false,
        paddlePos: 0.5,
        paddleWidth: 0.26,
      },
    ];

    for (let i = 1; i <= 7; i++) {
      const botColor = NEON_COLORS[i % NEON_COLORS.length];
      const botName = BOT_NAMES[(i - 1) % BOT_NAMES.length] || `BOT_${i}`;
      quickPlayers.push({
        id: `bot_${Math.random().toString(36).substring(2, 9)}`,
        name: botName,
        color: botColor.hex,
        glowColor: botColor.glow,
        isHost: false,
        isBot: true,
        isEliminated: false,
        isMe: false,
        lives: 3,
        maxLives: 3,
        wallIndex: i,
        paddlePos: 0.5,
        paddleWidth: 0.26,
        score: 0,
        trapsPlaced: 0,
        trapsTriggered: 0,
        bounces: 0,
        timeSurvived: 0,
        eliminations: 0,
        powerupsCollected: 0,
        ready: true,
        botDifficulty,
      });
    }

    // Pick a random arena aesthetic to explore all 7 reactive realms
    const randomAesthetic = ALL_AESTHETICS[Math.floor(Math.random() * ALL_AESTHETICS.length)];
    setArenaAesthetic(randomAesthetic);
    setPlayers(quickPlayers);
    playersRef.current = quickPlayers;

    if (roomRef.current) {
      roomRef.current.broadcast({
        type: 'start_game',
        players: quickPlayers,
        aesthetic: randomAesthetic,
      });
    }

    launchGameCountdown(randomAesthetic);
  };

  // Saboteur Trap Spawning
  const deployTrap = (x: number, y: number, type: TrapType) => {
    const cd = trapCooldowns[type];
    if (cd > 0) return;

    const cfg = TRAP_CONFIGS[type];
    const newTrap: TrapInfo = {
      id: 'trap_' + Math.random().toString(36).substring(2, 9),
      type,
      x,
      y,
      radius: type === 'peg' ? 18 : type === 'gravity_well' ? 40 : 38,
      angle: Math.random() * Math.PI * 2,
      angularSpeed: (Math.random() > 0.5 ? 1 : -1) * (2.8 + Math.random() * 2),
      duration: cfg.duration,
      maxDuration: cfg.duration,
      placedBy: localPlayerId,
      color: cfg.color,
      pulse: 0,
    };

    trapsRef.current.push(newTrap);
    totalTrapsPlacedRef.current++;
    const localP = playersRef.current.find((p) => p.id === localPlayerId);
    if (localP) {
      localP.trapsPlaced = (localP.trapsPlaced || 0) + 1;
    }
    sound.playTrapDeploy();
    spawnParticles(x, y, cfg.color, 20, 'shockwave');

    // Trigger cooldown
    setTrapCooldowns((prev) => ({ ...prev, [type]: cfg.cooldown }));

    // Broadcast trap to peers
    roomRef.current.broadcast({
      type: 'deploy_trap',
      trap: newTrap,
    });
  };

  // Input Handlers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysPressedRef.current[key] = true;

      const localP = playersRef.current.find((p) => p.isMe);
      const isElim = localP?.isEliminated ?? false;

      // Global Spectator Mode Toggle for Eliminated Players
      if (isElim && (key === 'v' || key === 'c')) {
        handleToggleSpectatorMode();
        return;
      }

      // Spectator-specific Hotkeys
      if (isElim && isSpectatorModeRef.current) {
        if (key === 'r' || e.code === 'Space') {
          handleResetCamera();
          return;
        }
        if (key === '+' || key === '=') {
          handleAdjustZoom(0.2);
          return;
        }
        if (key === '-' || key === '_') {
          handleAdjustZoom(-0.2);
          return;
        }
        if (key === '1') {
          handleSelectSpectatorTarget('free');
          return;
        }
        if (key === '2') {
          handleSelectSpectatorTarget('ball');
          return;
        }
        if (key === 'tab') {
          e.preventDefault();
          const alive = playersRef.current.filter((p) => !p.isEliminated);
          if (alive.length > 0) {
            const currentIdx = alive.findIndex((p) => p.id === spectatorTargetRef.current);
            const nextIdx = (currentIdx + 1) % alive.length;
            handleSelectSpectatorTarget(alive[nextIdx].id);
          }
          return;
        }
        // Numeric hotkeys 3-9 for jumping straight to surviving pilots
        const num = parseInt(key, 10);
        if (!isNaN(num) && num >= 3 && num <= 9) {
          const alive = playersRef.current.filter((p) => !p.isEliminated);
          const targetIdx = num - 3;
          if (alive[targetIdx]) {
            handleSelectSpectatorTarget(alive[targetIdx].id);
            return;
          }
        }
      }

      // Saboteur Trap Selection Hotkeys
      if (e.key === '1') setSelectedTrap('peg');
      if (e.key === '2') setSelectedTrap('gravity_well');
      if (e.key === '3') setSelectedTrap('spinner');
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleToggleSpectatorMode, handleResetCamera, handleAdjustZoom, handleSelectSpectatorTarget]);

  // Mouse & Touch Pointer Handling (Supports Paddle Control, Trap Placement, & Spectator Free-Roam Pan)
  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    mousePosRef.current = { x, y };

    const localP = playersRef.current.find((p) => p.isMe);
    if (!localP || phase !== 'playing') return;

    // Spectator Free-Roam Drag Panning
    if (localP.isEliminated && isSpectatorModeRef.current) {
      if (isPanningRef.current) {
        const zoom = spectatorZoomRef.current;
        const dx = (e.clientX - panStartRef.current.x) / zoom;
        const dy = (e.clientY - panStartRef.current.y) / zoom;
        spectatorOffsetRef.current = {
          x: panOffsetStartRef.current.x + dx,
          y: panOffsetStartRef.current.y + dy,
        };
      }
      return;
    }

    if (localP.isEliminated) return;

    // Project cursor onto local player's active wall edge
    const vertices = activeVerticesRef.current;
    const count = vertices.length;
    const myVertIdx = vertices.findIndex((v) => v.playerId === localPlayerId);
    if (myVertIdx !== -1) {
      const v0 = vertices[myVertIdx];
      const v1 = vertices[(myVertIdx + 1) % count];
      const { t } = pointSegmentDistance(x, y, v0.x, v0.y, v1.x, v1.y);
      localP.paddlePos = Math.max(0.15, Math.min(0.85, t));
      roomRef.current.setMyState({ paddlePos: localP.paddlePos });
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isPointerDownRef.current = true;
    handlePointerMove(e);

    const localP = playersRef.current.find((p) => p.isMe);
    if (localP?.isEliminated && phase === 'playing') {
      // If Spectator Free-Cam is active, initiate drag-to-pan
      if (isSpectatorModeRef.current) {
        isPanningRef.current = true;
        panStartRef.current = { x: e.clientX, y: e.clientY };
        panOffsetStartRef.current = { ...spectatorOffsetRef.current };
        setSpectatorTarget('free');
        return;
      }

      // Otherwise, Saboteur Trap Placement
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Validate trap placement: inside arena polygon & not overlapping
      const vertices = activeVerticesRef.current;
      const isInside = isPointInsidePolygon({ x, y }, vertices);
      const isDistValid = !trapsRef.current.some((t) => Math.hypot(t.x - x, t.y - y) < 45);

      if (isInside && isDistValid) {
        deployTrap(x, y, selectedTrap);
      }
    }
  };

  const handlePointerUp = () => {
    isPointerDownRef.current = false;
    isPanningRef.current = false;
  };

  // Zoom with Mouse Wheel in Spectator Free-Cam
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const localP = playersRef.current.find((p) => p.isMe);
    if (localP?.isEliminated && isSpectatorModeRef.current) {
      e.preventDefault();
      const delta = -e.deltaY * 0.0015;
      setSpectatorZoom((prev) => Math.max(0.5, Math.min(2.5, +(prev + delta).toFixed(2))));
    }
  };

  // Game Loop (60 FPS)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new GameRenderer(canvas);
    rendererRef.current = renderer;

    let animId: number;
    let lastTime = performance.now();

    const gameLoop = (time: number) => {
      const frameDuration = Math.max(0.1, time - lastTime);
      const dt = Math.min(0.05, frameDuration / 1000);
      lastTime = time;

      // Collect performance telemetry
      frameTimesAccumRef.current.times.push(frameDuration);
      if (frameDuration > 22) {
        frameTimesAccumRef.current.dropped++;
      }

      // Throttle React state updates to every 250ms for low overhead
      if (time - lastPerfUpdateRef.current >= 250) {
        lastPerfUpdateRef.current = time;
        const recentTimes = frameTimesAccumRef.current.times;
        if (recentTimes.length > 0) {
          const sum = recentTimes.reduce((a, b) => a + b, 0);
          const avg = sum / recentTimes.length;
          const currentFps = Math.min(144, Math.max(1, 1000 / avg));
          const minFt = Math.min(...recentTimes);
          const maxFt = Math.max(...recentTimes);

          // 1% low framerate calculation
          const sorted = [...recentTimes].sort((a, b) => b - a);
          const lowIdx = Math.max(0, Math.floor(sorted.length * 0.05));
          const lowFt = sorted[lowIdx] || avg;
          const low1Fps = Math.min(144, Math.max(1, 1000 / lowFt));

          perfHistoryRef.current = [...perfHistoryRef.current, avg].slice(-30);

          setPerformanceStats({
            fps: currentFps,
            frameTime: avg,
            minFrameTime: minFt,
            maxFrameTime: maxFt,
            avgFrameTime: avg,
            frameHistory: [...perfHistoryRef.current],
            droppedFrames: frameTimesAccumRef.current.dropped,
            low1PercentFps: Math.round(low1Fps),
          });

          frameTimesAccumRef.current.times = [];
        }
      }

      const currentPlayers = playersRef.current;
      const alivePlayers = currentPlayers.filter((p) => !p.isEliminated);
      const localP = currentPlayers.find((p) => p.isMe) || null;

      // Dynamic Arena Radius based on survivor count (shrinks smoothly as walls break)
      const baseRadius = Math.min(canvas.width, canvas.height) * 0.38;
      const targetRadius = baseRadius * (0.65 + (alivePlayers.length / 8) * 0.35);
      arenaRadiusRef.current += (targetRadius - arenaRadiusRef.current) * dt * 2.5;

      const center = { x: canvas.width / 2, y: canvas.height / 2 };
      arenaCenterRef.current = center;

      // Compute active polygon vertices
      const vertices = calculateArenaPolygon(alivePlayers, arenaRadiusRef.current, center);
      activeVerticesRef.current = vertices;

      const now = Date.now();

      if (phase === 'playing') {
        matchTimeRef.current += dt;
        setMatchTime((t) => t + dt);

        // Keep living players' time survived updated in real-time
        for (const p of alivePlayers) {
          p.timeSurvived = Math.floor(matchTimeRef.current);
        }

        // --- Rare Chaos Event (Triggers at 60s Mark) ---
        if (matchTimeRef.current >= 60 && !chaosEventRef.current.triggered) {
          chaosEventRef.current.triggered = true;
          chaosEventRef.current.active = true;
          chaosEventRef.current.duration = 15;
          chaosEventRef.current.remainingTime = 15;
          chaosEventRef.current.colorShiftProgress = 0;

          const shapes: ChaosObstacleShape[] = ['prism_cube', 'quantum_orb', 'hazard_barycenter'];
          const obsColors = [
            { color: '#FF007F', glow: '#FF0055' },
            { color: '#00F5FF', glow: '#00D0FF' },
            { color: '#FFE600', glow: '#FFB800' },
          ];
          const newObstacles: ChaosObstacle[] = [0, 1, 2].map((i) => {
            const angle = (i * Math.PI * 2) / 3;
            const dist = arenaRadiusRef.current * 0.42;
            const orbitSpd = (i % 2 === 0 ? 1 : -1) * (0.8 + i * 0.15);
            return {
              id: `chaos_obs_${i}_${Date.now()}`,
              x: center.x + Math.cos(angle) * dist,
              y: center.y + Math.sin(angle) * dist,
              vx: -Math.sin(angle) * dist * orbitSpd,
              vy: Math.cos(angle) * dist * orbitSpd,
              radius: 18,
              rotation: 0,
              vRot: i % 2 === 0 ? 1.8 : -1.8,
              shape: shapes[i % shapes.length],
              color: obsColors[i % obsColors.length].color,
              glowColor: obsColors[i % obsColors.length].glow,
              pulsePhase: i * 1.5,
              orbitAngle: angle,
              orbitDistance: dist,
              orbitSpeed: orbitSpd,
              bounceCount: 0,
            };
          });

          chaosEventRef.current.obstacles = newObstacles;
          sound.playChaosEventStart();
          if (rendererRef.current) rendererRef.current.addTrauma(0.7);
          for (const obs of newObstacles) {
            spawnParticles(obs.x, obs.y, obs.color, 24, 'shockwave');
          }

          addKillFeedEvent({
            type: 'chaos_event',
            isElimination: false,
            message: '⚡ 60s ANOMALY: CHAOS PROTOCOL INITIATED (COLOR SHIFT & FLOATING PRISMS)',
          });

          setChaosEventActive(true);
          setChaosRemainingTime(15);
        }

        // Active Chaos Event Updates
        if (chaosEventRef.current.active) {
          chaosEventRef.current.remainingTime -= dt;
          chaosEventRef.current.colorShiftProgress = (chaosEventRef.current.colorShiftProgress + dt * 0.35) % 1;
          setChaosRemainingTime(Math.max(0, chaosEventRef.current.remainingTime));

          updateChaosObstacles(chaosEventRef.current.obstacles, dt, center, arenaRadiusRef.current);

          if (chaosEventRef.current.remainingTime <= 0) {
            chaosEventRef.current.active = false;
            for (const obs of chaosEventRef.current.obstacles) {
              spawnParticles(obs.x, obs.y, obs.color, 16, 'spark');
            }
            chaosEventRef.current.obstacles = [];
            sound.playChaosEventEnd();
            if (rendererRef.current) rendererRef.current.addTrauma(0.3);
            setChaosEventActive(false);
            setChaosRemainingTime(0);

            addKillFeedEvent({
              type: 'system',
              isElimination: false,
              message: '✓ CHAOS PROTOCOL SUBSIDED // TIMELINE RESTORED',
            });
          }
        }

        // 1. Keyboard Controls for Local Player / Spectator Free Roam
        if (localP && !localP.isEliminated) {
          const keys = keysPressedRef.current;
          let moveDir = 0;
          if (keys['a'] || keys['arrowleft']) moveDir -= 1;
          if (keys['d'] || keys['arrowright']) moveDir += 1;

          if (moveDir !== 0) {
            localP.paddlePos = Math.max(
              0.15,
              Math.min(0.85, localP.paddlePos + moveDir * 2.8 * dt)
            );
            roomRef.current.setMyState({ paddlePos: localP.paddlePos });
          }
        } else if (localP?.isEliminated && isSpectatorModeRef.current) {
          // Spectator Camera Motion & Tracking
          const currentTarget = spectatorTargetRef.current;
          const zoom = spectatorZoomRef.current;

          if (currentTarget === 'ball' && ballRef.current) {
            const b = ballRef.current;
            const targetX = center.x - b.x;
            const targetY = center.y - b.y;
            spectatorOffsetRef.current.x += (targetX - spectatorOffsetRef.current.x) * Math.min(1, dt * 7.0);
            spectatorOffsetRef.current.y += (targetY - spectatorOffsetRef.current.y) * Math.min(1, dt * 7.0);
          } else if (currentTarget !== 'free') {
            // Track specific player
            const trackedPlayer = currentPlayers.find((p) => p.id === currentTarget && !p.isEliminated);
            if (trackedPlayer) {
              const vertIdx = vertices.findIndex((v) => v.playerId === trackedPlayer.id);
              if (vertIdx !== -1) {
                const v0 = vertices[vertIdx];
                const v1 = vertices[(vertIdx + 1) % vertices.length];
                const seg = getPaddleSegment(v0, v1, trackedPlayer.paddlePos, trackedPlayer.paddleWidth);
                const midX = seg.center.x;
                const midY = seg.center.y;
                const targetX = center.x - midX;
                const targetY = center.y - midY;
                spectatorOffsetRef.current.x += (targetX - spectatorOffsetRef.current.x) * Math.min(1, dt * 5.0);
                spectatorOffsetRef.current.y += (targetY - spectatorOffsetRef.current.y) * Math.min(1, dt * 5.0);
              }
            } else {
              // Fallback to next survivor or ball if tracked player was eliminated
              const nextAlive = currentPlayers.find((p) => !p.isEliminated);
              if (nextAlive) {
                setSpectatorTarget(nextAlive.id);
                spectatorTargetRef.current = nextAlive.id;
              } else {
                setSpectatorTarget('free');
                spectatorTargetRef.current = 'free';
              }
            }
          } else if (!isPanningRef.current) {
            // Free-Roam Keyboard Panning
            const keys = keysPressedRef.current;
            const panSpeed = (480 / zoom) * dt;
            if (keys['w'] || keys['arrowup']) spectatorOffsetRef.current.y += panSpeed;
            if (keys['s'] || keys['arrowdown']) spectatorOffsetRef.current.y -= panSpeed;
            if (keys['a'] || keys['arrowleft']) spectatorOffsetRef.current.x += panSpeed;
            if (keys['d'] || keys['arrowright']) spectatorOffsetRef.current.x -= panSpeed;
          }
        }

        // 2. Check and Expire Active Player Buffs (Double Paddle)
        for (const p of currentPlayers) {
          if (p.doublePaddleUntil && p.doublePaddleUntil <= now) {
            p.doublePaddleUntil = 0;
            p.paddleWidth = 0.26; // reset to standard
          }
        }

        // 3. Periodic Power-Up Collectibles Spawning in Arena Center
        if (
          now - lastPowerUpSpawnRef.current > 10000 &&
          powerupsRef.current.length < 2 &&
          alivePlayers.length >= 2
        ) {
          lastPowerUpSpawnRef.current = now;
          const powerUpTypes: PowerUpType[] = ['double_paddle', 'slow_motion', 'shield_protection'];
          const chosenType = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];
          const cfg = POWERUP_CONFIGS[chosenType];

          // Spawn within inner 40% of arena radius
          const spawnAngle = Math.random() * Math.PI * 2;
          const spawnDist = (0.15 + Math.random() * 0.35) * arenaRadiusRef.current;
          const spawnX = center.x + Math.cos(spawnAngle) * spawnDist;
          const spawnY = center.y + Math.sin(spawnAngle) * spawnDist;

          const newPowerUp: PowerUpInfo = {
            id: 'pup_' + Math.random().toString(36).substring(2, 9),
            type: chosenType,
            x: spawnX,
            y: spawnY,
            radius: 14,
            duration: 12,
            maxDuration: 12,
            color: cfg.color,
            glowColor: cfg.glowColor,
            pulse: 0,
            rotation: 0,
          };

          powerupsRef.current.push(newPowerUp);
          spawnParticles(spawnX, spawnY, cfg.color, 16, 'shockwave');

          // Broadcast to peers if host
          roomRef.current.broadcast({
            type: 'spawn_powerup',
            powerup: newPowerUp,
          });
        }

        // 4. Update Power-Up Collectibles Duration
        for (let i = powerupsRef.current.length - 1; i >= 0; i--) {
          const pup = powerupsRef.current[i];
          pup.duration -= dt;
          if (pup.duration <= 0) {
            spawnParticles(pup.x, pup.y, pup.color, 8, 'spark');
            powerupsRef.current.splice(i, 1);
          }
        }

        // 5. Update Bots (Paddle AI & Saboteur AI)
        botManagerRef.current.updateBots(
          dt,
          currentPlayers,
          ballRef.current,
          vertices,
          trapsRef.current,
          arenaRadiusRef.current,
          center,
          (trapData) => {
            const botTrap: TrapInfo = {
              ...trapData,
              id: 'bot_trap_' + Math.random().toString(36).substring(2, 9),
            };
            trapsRef.current.push(botTrap);
            totalTrapsPlacedRef.current++;
            const botP = currentPlayers.find((p) => p.id === trapData.placedBy);
            if (botP) {
              botP.trapsPlaced = (botP.trapsPlaced || 0) + 1;
            }
            sound.playTrapDeploy();
            spawnParticles(botTrap.x, botTrap.y, botTrap.color, 14, 'shockwave');
          }
        );

        // 6. Update Traps Duration
        for (let i = trapsRef.current.length - 1; i >= 0; i--) {
          const tr = trapsRef.current[i];
          tr.duration -= dt;
          if (tr.duration <= 0) {
            spawnParticles(tr.x, tr.y, tr.color, 10, 'spark');
            trapsRef.current.splice(i, 1);
          }
        }

        // 7. Update Cooldown Timers
        setTrapCooldowns((prev) => {
          let changed = false;
          const next = { ...prev };
          (Object.keys(next) as TrapType[]).forEach((k) => {
            if (next[k] > 0) {
              next[k] = Math.max(0, next[k] - dt);
              changed = true;
            }
          });
          return changed ? next : prev;
        });

        // 8. Update Supernova Hazard & Kinetic Pulse Forces
        if (supernovaRef.current) {
          const sn = supernovaRef.current;
          sn.x = center.x;
          sn.y = center.y;

          const { erupted, preWarning } = updateSupernovaHazard(sn, dt, arenaRadiusRef.current);

          if (preWarning) {
            sound.playSupernovaCharge();
            spawnParticles(sn.x, sn.y, '#FFD700', 8, 'spark');
          }

          if (erupted) {
            sound.playSupernovaErupt();
            rendererRef.current?.addTrauma(0.55, sn.x, sn.y, '#FFD700');
            spawnParticles(sn.x, sn.y, '#FFD700', 32, 'shockwave');
            spawnParticles(sn.x, sn.y, '#A855F7', 24, 'spark');

            addKillFeedEvent({
              type: 'powerup',
              isElimination: false,
              message: '⚠ SUPERNOVA PULSE ERUPTION! ⚠',
            });
          }

          // Apply kinetic repulsive blast forces to Ball and Player Paddles
          const snForces = applySupernovaForces(sn, ballRef.current, currentPlayers, vertices, dt);
          if (snForces.ballPushed) {
            sound.playSupernovaPush();
            spawnParticles(ballRef.current.x, ballRef.current.y, '#FFD700', 8, 'spark');
            rendererRef.current?.addTrauma(0.16, ballRef.current.x, ballRef.current.y, '#FFD700');
          }
          if (snForces.pushedPlayers.length > 0) {
            for (const pid of snForces.pushedPlayers) {
              const p = currentPlayers.find((cp) => cp.id === pid);
              if (p) {
                spawnParticles(sn.x + (p.paddlePos - 0.5) * 120, sn.y, p.color, 4, 'spark');
              }
            }
          }
        }

        // 9. Update Ball Physics (with Slow-Motion factor if active)
        const isSlowMotion = slowMotionUntilRef.current > now;
        const slowMotionFactor = isSlowMotion ? 0.5 : 1.0;

        const ball = ballRef.current;
        const playersMap = new Map<string, Player>(currentPlayers.map((p) => [p.id, p]));
        const amIHost = currentPlayers.find((p) => p.isMe)?.isHost ?? false;

        let colResults: any[] = [];
        
        if (amIHost) {
          colResults = updateBallPhysics(
            ball,
            dt,
            vertices,
            playersMap,
            trapsRef.current,
            center,
            arenaRadiusRef.current,
            powerupsRef.current,
            slowMotionFactor,
            arenaAesthetic,
            chaosEventRef.current.active ? chaosEventRef.current.obstacles : []
          );
          
          if (now - lastPhysicsSyncRef.current > 45) {
            lastPhysicsSyncRef.current = now;
            if (roomRef.current) {
              roomRef.current.broadcast({
                type: 'sync_physics',
                ball: {
                  x: ball.x,
                  y: ball.y,
                  vx: ball.vx,
                  vy: ball.vy,
                  speed: ball.speed,
                  lastHitPlayerId: ball.lastHitPlayerId,
                  lastHitColor: ball.lastHitColor,
                },
                players: currentPlayers.map((p) => ({
                  id: p.id,
                  lives: p.lives,
                  isEliminated: p.isEliminated,
                  score: p.score,
                  timeSurvived: p.timeSurvived,
                  rank: p.rank,
                  eliminations: p.eliminations,
                })),
              });
            }
          }
        } else {
          // Client Prediction
          ball.x += ball.vx * dt * slowMotionFactor;
          ball.y += ball.vy * dt * slowMotionFactor;
        }

        // Record ball trail
        if (!ball.trail) ball.trail = [];
        ball.trail.unshift({
          x: ball.x,
          y: ball.y,
          alpha: 0.8,
          color: isSlowMotion ? '#00F5FF' : ball.lastHitColor,
          radius: ball.radius * 0.9,
        });
        if (ball.trail.length > 8) ball.trail.pop();
        for (const tr of ball.trail) tr.alpha *= 0.88;

        // Process Collision Events
        for (const col of colResults) {
          if (amIHost && roomRef.current) {
            if (col.type === 'paddle' || col.type === 'shield_deflect' || col.type === 'chaos_obstacle' || col.type === 'peg' || col.type === 'gravity_well' || col.type === 'spinner') {
              roomRef.current.broadcast({ type: 'game_event', col, ballColor: ball.lastHitColor });
            }
          }

          if (col.type === 'paddle') {
            totalBouncesRef.current++;
            if (col.playerId) {
              const padP = currentPlayers.find((p) => p.id === col.playerId);
              if (padP) {
                padP.bounces = (padP.bounces || 0) + 1;
              }
            }
            sound.playPaddleHit(col.speedRatio || 1.0);
            if (rendererRef.current) rendererRef.current.addTrauma(0.18, col.impactX || ball.x, col.impactY || ball.y, ball.lastHitColor || '#00F5FF');
            spawnParticles(col.impactX || ball.x, col.impactY || ball.y, ball.lastHitColor, 12, 'spark');
          } else if (col.type === 'powerup' && col.powerupType && col.powerupId) {
            // POWER-UP COLLECTED!
            const hitPupType = col.powerupType;
            powerupsRef.current = powerupsRef.current.filter((p) => p.id !== col.powerupId);

            // Determine recipient: last player who hit the ball, or fallback to closest living player
            let recipient = currentPlayers.find((p) => p.id === ball.lastHitPlayerId && !p.isEliminated);
            if (!recipient && alivePlayers.length > 0) {
              recipient = alivePlayers[0];
            }

            if (recipient) {
              recipient.powerupsCollected = (recipient.powerupsCollected || 0) + 1;
              if (hitPupType === 'double_paddle') {
                recipient.doublePaddleUntil = now + 9000;
                recipient.paddleWidth = 0.52; // 2X paddle size
              } else if (hitPupType === 'shield_protection') {
                recipient.hasShield = true;
              } else if (hitPupType === 'slow_motion') {
                slowMotionUntilRef.current = now + 7000;
              }

              sound.playPowerUpCollect(hitPupType);
              if (rendererRef.current) rendererRef.current.addTrauma(0.22, col.impactX || ball.x, col.impactY || ball.y, POWERUP_CONFIGS[hitPupType].color);
              spawnParticles(col.impactX || ball.x, col.impactY || ball.y, POWERUP_CONFIGS[hitPupType].color, 24, 'shockwave');

              // Add Power-Up to Kill Feed
              addKillFeedEvent({
                type: 'powerup',
                isElimination: false,
                killerId: recipient.id,
                killerName: recipient.name,
                killerColor: recipient.color,
                powerupType: hitPupType,
                message: `${recipient.name} activated ${POWERUP_CONFIGS[hitPupType].shortName}!`,
              });

              // Broadcast powerup collection
              roomRef.current.broadcast({
                type: 'collect_powerup',
                powerupId: col.powerupId,
                recipientId: recipient.id,
                powerupType: hitPupType,
              });
            }
          } else if (col.type === 'shield_deflect') {
            // AEGIS SHIELD DEFLECTION!
            const shieldedPlayer = currentPlayers.find((p) => p.id === col.playerId);
            if (shieldedPlayer) {
              shieldedPlayer.hasShield = false; // consume shield
              addKillFeedEvent({
                type: 'shield_deflect',
                isElimination: false,
                victimId: shieldedPlayer.id,
                victimName: shieldedPlayer.name,
                victimColor: '#FFB800',
                message: `${shieldedPlayer.name}'s Aegis Shield deflected a breach!`,
              });
            }
            sound.playShieldDeflect();
            if (rendererRef.current) rendererRef.current.addTrauma(0.35, col.impactX || ball.x, col.impactY || ball.y, '#FFB800');
            spawnParticles(col.impactX || ball.x, col.impactY || ball.y, '#FFB800', 20, 'shockwave');
          } else if (col.type === 'chaos_obstacle') {
            sound.playChaosObstacleBounce();
            const obsColor = col.obstacleColor || '#FF007F';
            if (rendererRef.current) rendererRef.current.addTrauma(0.24, col.impactX || ball.x, col.impactY || ball.y, obsColor);
            spawnParticles(col.impactX || ball.x, col.impactY || ball.y, obsColor, 16, 'spark');
          } else if (col.type === 'peg' || col.type === 'gravity_well' || col.type === 'spinner') {
            if (col.trapId) {
              const hitTrap = trapsRef.current.find((t) => t.id === col.trapId);
              if (hitTrap) {
                const trapOwner = currentPlayers.find((p) => p.id === hitTrap.placedBy);
                if (trapOwner) {
                  trapOwner.trapsTriggered = (trapOwner.trapsTriggered || 0) + 1;
                }
              }
            }
            sound.playTrapHit(col.type);
            if (rendererRef.current) rendererRef.current.addTrauma(0.25, col.impactX || ball.x, col.impactY || ball.y, '#FF007F');
            spawnParticles(col.impactX || ball.x, col.impactY || ball.y, '#FF007F', 14, 'spark');
          } else if (col.type === 'wall_goal') {
            // Player lost a life!
            const hitPlayer = currentPlayers.find((p) => p.id === col.playerId);
            if (hitPlayer && !hitPlayer.isEliminated) {
              hitPlayer.lives--;
              sound.playLifeLost();
              if (rendererRef.current) rendererRef.current.addTrauma(0.4, col.impactX || ball.x, col.impactY || ball.y, '#FF0055');
              spawnParticles(col.impactX || ball.x, col.impactY || ball.y, '#FF0055', 20, 'laser');

              // Determine cause: Saboteur trap vs Striker player vs Neutral breach
              const lastTrap = ball.lastTrapHit;
              const isRecentTrap = !!(lastTrap && (now - lastTrap.timestamp < 4800) && lastTrap.placedBy !== hitPlayer.id);
              const saboteur = isRecentTrap ? currentPlayers.find((p) => p.id === lastTrap.placedBy) : null;
              const striker = !saboteur && ball.lastHitPlayerId && ball.lastHitPlayerId !== hitPlayer.id
                ? currentPlayers.find((p) => p.id === ball.lastHitPlayerId)
                : null;

              const killer = saboteur || striker;
              const trapType = saboteur ? lastTrap.trapType : undefined;

              if (killer) {
                killer.eliminations = (killer.eliminations || 0) + 1;
              }

              if (hitPlayer.lives <= 0) {
                // ELIMINATED!
                hitPlayer.isEliminated = true;
                hitPlayer.timeSurvived = Math.floor(matchTimeRef.current);
                const remainingCount = currentPlayers.filter((p) => !p.isEliminated).length;
                hitPlayer.rank = remainingCount + 1;

                const vertIdx = vertices.findIndex((v) => v.playerId === hitPlayer.id);
                if (vertIdx !== -1) {
                  const v0 = vertices[vertIdx];
                  const v1 = vertices[(vertIdx + 1) % vertices.length];
                  spawnWallShatter(v0, v1, hitPlayer.color);

                  // Create Ghost visual indicator on the arena wall for eliminated player
                  const ghostIndicator: GhostPaddleIndicator = {
                    id: `ghost-${hitPlayer.id}-${Date.now()}`,
                    playerId: hitPlayer.id,
                    playerName: hitPlayer.name,
                    playerColor: hitPlayer.color,
                    v0: { x: v0.x, y: v0.y },
                    v1: { x: v1.x, y: v1.y },
                    paddlePos: hitPlayer.paddlePos,
                    paddleWidth: hitPlayer.paddleWidth || 0.25,
                    wallIndex: vertIdx,
                    timestamp: Date.now(),
                    duration: 18,
                    lifeRemaining: 18,
                    fadingProgress: 0,
                    isLocal: hitPlayer.isMe,
                    avatarId: hitPlayer.avatarId,
                  };
                  ghostPaddlesRef.current.push(ghostIndicator);
                  setGhostIndicators([...ghostPaddlesRef.current]);
                  hitPlayer.lastPaddlePos = hitPlayer.paddlePos;
                  hitPlayer.lastWallIndex = vertIdx;
                  hitPlayer.eliminatedAt = Date.now();
                }

                // Add Elimination to Dynamic Kill Feed!
                const trapDesc = trapType ? `'s ${TRAP_CONFIGS[trapType].name.toLowerCase()}` : '';
                addKillFeedEvent({
                  type: trapType ? 'trap_kill' : 'elimination',
                  isElimination: true,
                  victimId: hitPlayer.id,
                  victimName: hitPlayer.name,
                  victimColor: hitPlayer.color,
                  killerId: killer?.id,
                  killerName: killer?.name,
                  killerColor: killer?.color,
                  trapType,
                  remainingLives: 0,
                  message: killer
                    ? `${hitPlayer.name} eliminated by ${killer.name}${trapDesc}`
                    : `${hitPlayer.name} eliminated!`,
                });

                // Check for WINNER!
                const remaining = currentPlayers.filter((p) => !p.isEliminated);
                if (remaining.length <= 1) {
                  const champ = remaining[0] || null;
                  if (champ) {
                    champ.rank = 1;
                    champ.timeSurvived = Math.floor(matchTimeRef.current);
                  }
                  currentPlayers.forEach((p) => {
                    if (!p.timeSurvived) p.timeSurvived = Math.floor(matchTimeRef.current);
                    if (!p.rank) p.rank = p.isEliminated ? 8 : 1;
                  });
                  setPlayers([...currentPlayers]);
                  setWinner(champ);
                  setPhase('game_over');
                  sound.stopMusic();
                  sound.playVictory();

                  // Persist lifetime match telemetry to Local Storage
                  markActiveMatchEnded();
                  
                  if (amIHost && roomRef.current) {
                    roomRef.current.broadcast({
                      type: 'game_over',
                      champId: champ?.id,
                      players: currentPlayers
                    });
                  }

                  if (!matchSavedRef.current) {
                    matchSavedRef.current = true;
                    const myPlayer = currentPlayers.find((p) => p.isMe);
                    const isMyWin = !!(champ && myPlayer && champ.id === myPlayer.id);
                    recordMatchResult({
                      isWin: isMyWin,
                      eliminations: myPlayer?.eliminations || 0,
                      bounces: myPlayer?.bounces || 0,
                      trapsPlaced: totalTrapsPlacedRef.current || 0,
                      powerupsCollected: myPlayer?.powerupsCollected || 0,
                      durationSeconds: matchTimeRef.current,
                      remainingLives: myPlayer?.lives || 0,
                      arenaAesthetic: arenaAesthetic,
                    });
                  }

                  break;
                }
              } else {
                // LIFE LOSS / WALL BREACH
                const trapDesc = trapType ? `'s ${TRAP_CONFIGS[trapType].name.toLowerCase()}` : '';
                addKillFeedEvent({
                  type: trapType ? 'trap_kill' : 'life_loss',
                  isElimination: false,
                  victimId: hitPlayer.id,
                  victimName: hitPlayer.name,
                  victimColor: hitPlayer.color,
                  killerId: killer?.id,
                  killerName: killer?.name,
                  killerColor: killer?.color,
                  trapType,
                  remainingLives: hitPlayer.lives,
                  message: killer
                    ? `${hitPlayer.name} breached by ${killer.name}${trapDesc}`
                    : `${hitPlayer.name} wall breached!`,
                });
              }

              // Reset ball served back into arena
              const angleToCenter = Math.atan2(center.y - ball.y, center.x - ball.x) + (Math.random() - 0.5) * 0.4;
              const resetSpeed = 290 + (8 - alivePlayers.length) * 20; // Ramps up as walls decrease
              ball.x = center.x;
              ball.y = center.y;
              ball.vx = Math.cos(angleToCenter) * resetSpeed;
              ball.vy = Math.sin(angleToCenter) * resetSpeed;
              ball.speed = resetSpeed;
              ball.lastTrapHit = null;
              ball.trail = [];
            }
          }
        }
      }

      // 9. Update Particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.rotation !== undefined && p.vRot !== undefined) {
          p.rotation += p.vRot * dt;
        }
        if (p.type === 'shockwave') {
          p.size += dt * 90;
        }
        p.alpha = 1 - p.life / p.maxLife;

        if (p.life >= p.maxLife) {
          particlesRef.current.splice(i, 1);
        }
      }

      // 9.5. Update Ghost Paddle Indicators
      let ghostChanged = false;
      for (let i = ghostPaddlesRef.current.length - 1; i >= 0; i--) {
        const g = ghostPaddlesRef.current[i];
        g.lifeRemaining -= dt;
        g.fadingProgress = Math.min(1, Math.max(0, 1 - g.lifeRemaining / g.duration));
        if (g.lifeRemaining <= 0) {
          ghostPaddlesRef.current.splice(i, 1);
          ghostChanged = true;
        }
      }
      if (ghostChanged || (ghostPaddlesRef.current.length > 0 && Math.random() < 0.08)) {
        setGhostIndicators([...ghostPaddlesRef.current]);
      }

      // 10. Saboteur Cursor Hologram State
      let saboteurCursor = null;
      if (localP?.isEliminated && phase === 'playing' && !isSpectatorModeRef.current) {
        const mx = mousePosRef.current.x;
        const my = mousePosRef.current.y;
        const isInside = isPointInsidePolygon({ x: mx, y: my }, vertices);
        const isDistValid = !trapsRef.current.some((t) => Math.hypot(t.x - mx, t.y - my) < 45);
        const isCdReady = trapCooldowns[selectedTrap] <= 0;

        saboteurCursor = {
          x: mx,
          y: my,
          activeTrap: selectedTrap,
          canPlace: isInside && isDistValid && isCdReady,
        };
      }

      // 11. Spectator Camera State
      const spectatorCamState: SpectatorCameraState | null =
        localP?.isEliminated && isSpectatorModeRef.current
          ? {
              enabled: true,
              x: spectatorOffsetRef.current.x,
              y: spectatorOffsetRef.current.y,
              zoom: spectatorZoomRef.current,
              target: spectatorTargetRef.current,
            }
          : null;

      // 12. Render Frame
      const slowMotionActive = slowMotionUntilRef.current > now;
      renderer.render(
        dt,
        currentPlayers,
        ballRef.current,
        vertices,
        trapsRef.current,
        particlesRef.current,
        arenaRadiusRef.current,
        center,
        localP,
        saboteurCursor,
        phase,
        countdown,
        powerupsRef.current,
        slowMotionActive,
        arenaAesthetic,
        supernovaRef.current,
        spectatorCamState,
        chaosEventRef.current,
        ghostPaddlesRef.current
      );

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animId);
  }, [
    phase,
    countdown,
    selectedTrap,
    trapCooldowns,
    spawnParticles,
    spawnWallShatter,
    addKillFeedEvent,
    arenaAesthetic,
    isSpectatorMode,
    spectatorTarget,
    spectatorZoom,
  ]);

  // Canvas Resize Observer
  useEffect(() => {
    const handleResize = () => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;

      const rect = container.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const localPlayer = players.find((p) => p.isMe) || players[0];
  const isHost = localPlayer?.isHost ?? true;

  return (
    <div
      ref={containerRef}
      id="side-out-app"
      className="relative w-screen h-screen overflow-hidden bg-[#050505] select-none font-sans"
    >
      {/* 60fps Neon Canvas */}
      <canvas
        ref={canvasRef}
        id="game-canvas"
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        className={`absolute inset-0 w-full h-full touch-none ${
          isSpectatorMode && localPlayer?.isEliminated ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
        }`}
      />

      {/* Atmospheric Media Vignette Overlay */}
      <div className="absolute inset-0 atmosphere-vignette pointer-events-none" />

      {/* Saboteur State Atmospheric Vignette (Active when eliminated during play & not in spectator mode) */}
      {localPlayer?.isEliminated && phase === 'playing' && !isSpectatorMode && (
        <div className="absolute inset-0 saboteur-overlay pointer-events-none transition-opacity duration-700 animate-pulse-slow" />
      )}

      {/* Lobby Overlay with Mobile Scroll Support */}
      <AnimatePresence>
        {phase === 'lobby' && (
          <motion.div
            key="lobby-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 z-20 overflow-y-auto overflow-x-hidden overscroll-contain bg-[#050505]/60 backdrop-blur-sm"
          >
            <Lobby
              players={players}
              localPlayer={localPlayer}
              onUpdateName={handleUpdateName}
              onUpdateColor={handleUpdateColor}
              onUpdateAvatar={handleUpdateAvatar}
              onUpdateBanner={handleUpdateBanner}
              onAddBot={handleAddBot}
              onRemoveBot={handleRemoveBot}
              onFillBots={handleFillBots}
              onStartGame={handleStartGame}
              onQuickMatch={handleQuickMatch}
              isHost={isHost}
              roomId={roomId}
              botDifficulty={botDifficulty}
              onSetBotDifficulty={setBotDifficulty}
              soundMuted={soundMuted}
              onToggleSound={toggleSound}
              arenaAesthetic={arenaAesthetic}
              onSelectAesthetic={(aes) => setArenaAesthetic(aes)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* In-Game HUD & Kill Feed */}
      <AnimatePresence>
        {(phase === 'playing' || phase === 'countdown') && (
          <motion.div
            key="game-hud-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0 pointer-events-none"
          >
            <GameHUD
              players={players}
              localPlayer={localPlayer}
              selectedTrap={selectedTrap}
              onSelectTrap={setSelectedTrap}
              trapCooldowns={trapCooldowns}
              soundMuted={soundMuted}
              onToggleSound={toggleSound}
              onExitToLobby={handleExitToLobby}
              matchTime={matchTime}
              arenaAesthetic={arenaAesthetic}
              onCycleAesthetic={handleCycleAesthetic}
              isSpectatorMode={isSpectatorMode}
              onToggleSpectatorMode={handleToggleSpectatorMode}
              spectatorTarget={spectatorTarget}
              onSelectSpectatorTarget={handleSelectSpectatorTarget}
              spectatorZoom={spectatorZoom}
              onAdjustZoom={handleAdjustZoom}
              onResetCamera={handleResetCamera}
              chaosEventActive={chaosEventActive}
              chaosRemainingTime={chaosRemainingTime}
              networkStats={networkStats}
              performanceStats={performanceStats}
              roomId={roomId}
              ghostIndicators={ghostIndicators}
              chatMessages={chatMessages}
              onSendChatMessage={handleSendChatMessage}
            />
            <KillFeed events={killFeedEvents} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Game Over Ceremony & Match Summary Modals */}
      <AnimatePresence mode="wait">
        {phase === 'game_over' && !showMatchSummary && (
          <GameOverModal
            key="game-over-modal-view"
            winner={winner}
            localPlayer={localPlayer}
            totalBounces={totalBouncesRef.current}
            totalTrapsPlaced={totalTrapsPlacedRef.current}
            matchDuration={matchTime}
            onRematch={handleStartGame}
            onExitToLobby={handleExitToLobby}
            onViewSummary={() => setShowMatchSummary(true)}
            isHost={isHost}
          />
        )}

        {phase === 'game_over' && showMatchSummary && (
          <MatchSummaryModal
            key="match-summary-modal-view"
            players={players}
            localPlayer={localPlayer}
            winner={winner}
            totalBounces={totalBouncesRef.current}
            totalTrapsPlaced={totalTrapsPlacedRef.current}
            matchDuration={matchTime}
            arenaAesthetic={arenaAesthetic}
            onRematch={handleStartGame}
            onExitToLobby={handleExitToLobby}
            onBackToCeremony={() => setShowMatchSummary(false)}
            isHost={isHost}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
