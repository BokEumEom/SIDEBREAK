import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Player,
  TrapType,
  TRAP_CONFIGS,
  ArenaAestheticId,
  ARENA_AESTHETICS,
  SpectatorTrackingTarget,
  NetworkStats,
  GhostPaddleIndicator,
  ChatMessage,
} from '../types';
import { NetworkLatencyWidget } from './NetworkLatencyWidget';
import { AudioVisualizer } from './AudioVisualizer';
import { GameChat } from './GameChat';
import {
  Volume2,
  VolumeX,
  Shield,
  Skull,
  Zap,
  LogOut,
  Flame,
  Waves,
  Terminal,
  Sparkles,
  Cpu,
  Sun,
  Snowflake,
  Camera,
  Eye,
  Move,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Crosshair,
  Radio,
  Ghost,
  AlertTriangle,
  ShieldAlert,
  X,
} from 'lucide-react';
import { getLifetimeStats } from '../services/storage';

interface GameHUDProps {
  players: Player[];
  localPlayer: Player | null;
  selectedTrap: TrapType;
  onSelectTrap: (type: TrapType) => void;
  trapCooldowns: Record<TrapType, number>;
  soundMuted?: boolean;
  onToggleSound?: () => void;
  onExitToLobby?: () => void;
  matchTime: number;
  arenaAesthetic?: ArenaAestheticId;
  onCycleAesthetic?: () => void;
  isSpectatorMode?: boolean;
  onToggleSpectatorMode?: () => void;
  spectatorTarget?: SpectatorTrackingTarget;
  onSelectSpectatorTarget?: (target: SpectatorTrackingTarget) => void;
  spectatorZoom?: number;
  onAdjustZoom?: (delta: number) => void;
  onResetCamera?: () => void;
  chaosEventActive?: boolean;
  chaosRemainingTime?: number;
  networkStats?: NetworkStats | null;
  roomId?: string;
  ghostIndicators?: GhostPaddleIndicator[];
  chatMessages?: ChatMessage[];
  onSendChatMessage?: (text: string) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  players,
  localPlayer,
  selectedTrap,
  onSelectTrap,
  trapCooldowns,
  soundMuted = false,
  onToggleSound,
  onExitToLobby,
  matchTime,
  arenaAesthetic = 'cybergrid',
  onCycleAesthetic,
  isSpectatorMode = false,
  onToggleSpectatorMode,
  spectatorTarget = 'free',
  onSelectSpectatorTarget,
  spectatorZoom = 1.0,
  onAdjustZoom,
  onResetCamera,
  chaosEventActive = false,
  chaosRemainingTime = 0,
  networkStats = null,
  roomId = 'side-out-arena',
  ghostIndicators = [],
  chatMessages = [],
  onSendChatMessage,
}) => {
  const [showAbandonConfirmModal, setShowAbandonConfirmModal] = React.useState(false);
  const [currentStreak, setCurrentStreak] = React.useState<number>(() => getLifetimeStats().winStreak || 0);

  const alivePlayers = players.filter((p) => !p.isEliminated);
  const isSaboteur = localPlayer?.isEliminated ?? false;
  const isShrinking = alivePlayers.length < players.length;
  const aesthetic = ARENA_AESTHETICS[arenaAesthetic] || ARENA_AESTHETICS.cybergrid;

  const now = Date.now();
  const doublePaddleActive = (localPlayer?.doublePaddleUntil || 0) > now;
  const doublePaddleRemaining = Math.max(0, Math.ceil(((localPlayer?.doublePaddleUntil || 0) - now) / 1000));
  const shieldActive = !!localPlayer?.hasShield;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const getAestheticIcon = (id: ArenaAestheticId) => {
    switch (id) {
      case 'volcanic':
        return <Flame className="w-3 h-3 text-orange-400 shrink-0" />;
      case 'abyssal':
        return <Waves className="w-3 h-3 text-cyan-300 shrink-0" />;
      case 'glitch':
        return <Terminal className="w-3 h-3 text-fuchsia-400 shrink-0" />;
      case 'supernova':
        return <Sparkles className="w-3 h-3 text-purple-300 shrink-0" />;
      case 'synthwave':
        return <Sun className="w-3 h-3 text-pink-400 shrink-0" />;
      case 'frozen':
        return <Snowflake className="w-3 h-3 text-sky-300 shrink-0" />;
      case 'cybergrid':
      default:
        return <Cpu className="w-3 h-3 text-cyan-400 shrink-0" />;
    }
  };

  const getTrapGraphic = (type: TrapType, isSelected: boolean) => {
    switch (type) {
      case 'peg':
        return (
          <div
            className={`w-5 h-5 border-2 rotate-45 transition-colors ${
              isSelected ? 'border-cyan-400 shadow-[0_0_8px_#00f3ff]' : 'border-white/40 group-hover:border-cyan-400'
            }`}
          />
        );
      case 'gravity_well':
        return (
          <div
            className={`w-5 h-5 rounded-full border-2 border-dashed animate-spin transition-colors ${
              isSelected ? 'border-purple-400 shadow-[0_0_8px_#c084fc]' : 'border-white/40 group-hover:border-purple-400'
            }`}
            style={{ animationDuration: '4s' }}
          />
        );
      case 'spinner':
        return (
          <div
            className={`w-6 h-1.5 rounded-full transition-colors ${
              isSelected ? 'bg-pink-500 shadow-[0_0_8px_#ec4899]' : 'bg-white/40 group-hover:bg-pink-400'
            }`}
          />
        );
    }
  };

  return (
    <div id="game-hud" className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-2 sm:p-6 select-none font-sans">
      {/* Top Atmospheric Header Bar */}
      <motion.header
        initial={{ y: -45, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -45, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 350, damping: 28 }}
        className="relative z-10 flex flex-wrap items-center justify-between gap-2 sm:gap-4 w-full"
      >
        {/* Left: Branding & Arena Atmosphere Badge */}
        <div className="flex flex-col pointer-events-auto">
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-3xl font-black italic tracking-tighter text-white uppercase leading-none">
              SIDE <span className="text-cyan-400">OUT</span>
            </h1>
            {/* Arena Aesthetic Pill Badge / Switcher */}
            <button
              id="arena-theme-badge"
              type="button"
              onClick={onCycleAesthetic}
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border backdrop-blur-md font-mono text-[10px] font-bold uppercase tracking-wider ${aesthetic.badgeBg} ${aesthetic.badgeBorder} ${aesthetic.badgeTextColor} shadow-sm hover:brightness-125 transition-all cursor-pointer`}
              title={`${aesthetic.subtitle} (Click to switch arena)`}
            >
              {getAestheticIcon(aesthetic.id)}
              <span>{aesthetic.name}</span>
              <span className="text-[8px] opacity-60">⇄</span>
            </button>
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-[9px] sm:text-[10px] uppercase tracking-[0.3em] text-white/50 font-bold font-mono">
              MATCH TIME: {formatTime(matchTime)}
            </span>
            <button
              type="button"
              onClick={onCycleAesthetic}
              className="sm:hidden text-[9px] font-mono font-semibold hover:underline cursor-pointer"
              style={{ color: aesthetic.primaryColor }}
            >
              • {aesthetic.name} ⇄
            </button>
          </div>
        </div>

        {/* Center: Active Walls Counter & Survivors Roster */}
        <div className="flex flex-col items-center gap-1 mx-auto pointer-events-auto order-last sm:order-none w-full sm:w-auto mt-1 sm:mt-0">
          <div className="flex items-center gap-2">
            <div className="px-3 sm:px-4 py-0.5 bg-cyan-500/20 border border-cyan-500/60 rounded-full text-[10px] sm:text-xs text-cyan-400 font-bold tracking-wider font-mono shadow-[0_0_12px_rgba(0,243,255,0.2)]">
              ACTIVE WALLS: {alivePlayers.length}
            </div>

            {chaosEventActive && (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                className="flex items-center gap-1.5 px-3 py-0.5 bg-fuchsia-950/80 border border-fuchsia-400 rounded-full text-[10px] text-fuchsia-300 font-bold tracking-wider font-mono shadow-[0_0_15px_rgba(217,70,239,0.5)] animate-pulse"
              >
                <Zap className="w-3 h-3 text-yellow-300" />
                <span>CHAOS ACTIVE ({Math.ceil(chaosRemainingTime)}s)</span>
              </motion.div>
            )}

            {/* Eliminated Player Mode Quick Switcher in Top Bar */}
            {isSaboteur && onToggleSpectatorMode && (
              <button
                id="toggle-spectator-top-btn"
                type="button"
                onClick={onToggleSpectatorMode}
                className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase tracking-wider border backdrop-blur-md transition-all cursor-pointer shadow-lg ${
                  isSpectatorMode
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(0,245,255,0.3)] animate-pulse'
                    : 'bg-rose-950/40 border-rose-500/60 text-rose-300 hover:bg-rose-900/60'
                }`}
                title="Toggle Spectator Free-Cam / Saboteur Arsenal (Key: V)"
              >
                {isSpectatorMode ? (
                  <>
                    <Camera className="w-3 h-3 text-cyan-400" />
                    <span>SPECTATOR CAM</span>
                    <span className="text-[8px] bg-cyan-950 px-1 py-0.2 rounded text-cyan-300 border border-cyan-400/40">[V]</span>
                  </>
                ) : (
                  <>
                    <Skull className="w-3 h-3 text-rose-400" />
                    <span>SABOTEUR ARSENAL</span>
                    <span className="text-[8px] bg-rose-950 px-1 py-0.2 rounded text-rose-300 border border-rose-400/40">[V]</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-xl">
            {players.map((p) => {
              const isSelectedTarget = isSpectatorMode && spectatorTarget === p.id;
              const peerLatency = networkStats?.peerLatencies?.find((pl) => pl.peerId === p.id);
              const playerPing = peerLatency?.ping ?? (p.isMe ? (networkStats?.ping ?? 18) : p.isBot ? 1 : Math.max(12, Math.round((networkStats?.ping ?? 18) + (Math.abs(p.name.charCodeAt(0) % 15) - 7))));

              return (
                <div
                  key={p.id}
                  onClick={() => {
                    if (isSpectatorMode && !p.isEliminated && onSelectSpectatorTarget) {
                      onSelectSpectatorTarget(p.id);
                    }
                  }}
                  className={`flex flex-col items-center justify-center px-2 py-1 rounded-lg backdrop-blur-md transition-all ${
                    p.isEliminated
                      ? 'bg-black/50 border border-rose-950/60 opacity-40'
                      : isSelectedTarget
                      ? 'bg-cyan-950/80 border-2 border-cyan-400 shadow-[0_0_10px_#00f3ff] scale-105 cursor-pointer'
                      : isSpectatorMode
                      ? 'bg-black/75 border border-white/15 hover:border-cyan-400/60 cursor-pointer shadow-sm'
                      : 'bg-black/75 border border-white/15 shadow-sm'
                  }`}
                  title={
                    p.isEliminated
                      ? `${p.name} (Eliminated) • Latency: ${playerPing}ms`
                      : isSpectatorMode
                      ? `Click to track ${p.name} • Latency: ${playerPing}ms`
                      : `${p.name} • Latency: ${playerPing}ms`
                  }
                >
                  {/* Top: Player Avatar Dot + Name */}
                  <div className="flex items-center gap-1 max-w-[68px] sm:max-w-[76px]">
                    <div
                      className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full shrink-0"
                      style={{ backgroundColor: p.color, boxShadow: p.isEliminated ? 'none' : `0 0 6px ${p.color}` }}
                    />
                    <span className="text-[10px] sm:text-[11px] font-mono font-bold text-white/90 truncate">
                      {p.name}
                    </span>
                    {p.isMe && (
                      <span className="text-[7.5px] px-1 py-0.2 rounded bg-cyan-400 text-black font-black leading-none shrink-0">
                        ME
                      </span>
                    )}
                  </div>

                  {/* Middle: Player Lives (수명) */}
                  <div className="flex items-center justify-center mt-0.5">
                    {!p.isEliminated ? (
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: p.maxLives }).map((_, li) => (
                          <div
                            key={li}
                            className={`w-1.5 h-1.5 rounded-full transition-all ${
                              li < p.lives ? 'bg-cyan-400 shadow-[0_0_4px_#00f3ff]' : 'bg-white/15'
                            }`}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center gap-0.5 text-rose-400/80">
                        <Skull className="w-2.5 h-2.5" />
                        <span className="text-[7.5px] font-mono font-bold leading-none">OUT</span>
                      </div>
                    )}
                  </div>

                  {/* Bottom: Ping Display (수명 밑으로 배치) */}
                  <div className="flex items-center justify-center gap-0.5 mt-0.5">
                    <span
                      className={`text-[8px] font-mono font-bold leading-none ${
                        p.isEliminated
                          ? 'text-white/30'
                          : playerPing < 45
                          ? 'text-emerald-400'
                          : playerPing < 90
                          ? 'text-cyan-300'
                          : playerPing < 150
                          ? 'text-amber-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {playerPing}ms
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Immersive Stat Pods, Network Latency, & Utilities */}
        <div className="flex items-center gap-2 sm:gap-4 pointer-events-auto">
          <div className="text-right sm:text-center">
            <div className="text-[9px] sm:text-[10px] text-white/40 uppercase tracking-widest font-mono">Survivors</div>
            <div className="text-base sm:text-2xl font-mono font-bold text-white leading-tight">
              0{alivePlayers.length} / 0{players.length}
            </div>
          </div>

          <div className="text-right sm:text-center hidden xs:block">
            <div className="text-[9px] sm:text-[10px] text-white/40 uppercase tracking-widest font-mono">State</div>
            <div
              className={`text-base sm:text-2xl font-mono font-bold tracking-wider leading-tight ${
                isShrinking ? 'text-orange-500 animate-pulse' : 'text-cyan-400'
              }`}
            >
              {isShrinking ? 'SHRINK' : 'STABLE'}
            </div>
          </div>

          {/* Real-time Network Latency & Peer Status Corner Display */}
          <NetworkLatencyWidget
            stats={networkStats}
            players={players}
            roomId={roomId}
          />

          {/* Real-time BGM Audio Frequency Spectrum Visualizer */}
          <AudioVisualizer
            arenaAesthetic={arenaAesthetic}
            soundMuted={soundMuted}
            onToggleSound={onToggleSound}
            barCount={10}
            showDetails={true}
          />

          {/* Quick Actions */}
          <div className="flex items-center gap-1 sm:gap-1.5 ml-0.5">
            <button
              id="toggle-sound-hud-btn"
              type="button"
              onClick={onToggleSound}
              className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-black/80 backdrop-blur-md border border-white/10 hover:border-cyan-400 text-white/70 hover:text-white transition-colors cursor-pointer"
              title={soundMuted ? 'Unmute Audio' : 'Mute Audio'}
            >
              {soundMuted ? <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400" />}
            </button>
            <button
              id="exit-lobby-hud-btn"
              type="button"
              onClick={() => {
                setCurrentStreak(getLifetimeStats().winStreak || 0);
                setShowAbandonConfirmModal(true);
              }}
              className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-black/80 backdrop-blur-md border border-white/10 hover:border-rose-500 text-white/60 hover:text-rose-400 transition-colors cursor-pointer"
              title="Return to Lobby"
            >
              <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>
      </motion.header>

      {/* Floating Ghost Indicators HUD Overlay */}
      <AnimatePresence>
        {ghostIndicators && ghostIndicators.filter((g) => g.fadingProgress < 1).length > 0 && (
          <motion.div
            initial={{ opacity: 0, x: -30, y: 0 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ type: 'spring', stiffness: 350, damping: 26 }}
            className="pointer-events-auto absolute top-16 sm:top-20 left-2 sm:left-6 z-20 flex flex-col gap-1 max-w-[240px] sm:max-w-xs"
          >
            <div className="flex items-center justify-between px-2.5 py-1 rounded-t-xl bg-black/85 backdrop-blur-md border-t border-x border-fuchsia-500/50 text-[9px] font-mono font-bold uppercase tracking-widest text-fuchsia-300 shadow-[0_0_12px_rgba(217,70,239,0.2)]">
              <div className="flex items-center gap-1.5">
                <Ghost className="w-3.5 h-3.5 text-fuchsia-400 animate-pulse" />
                <span>GHOST SIGNALS</span>
              </div>
              <span className="text-[8px] bg-fuchsia-950 px-1.5 py-0.5 rounded border border-fuchsia-400/50 text-fuchsia-300">
                {ghostIndicators.filter((g) => g.fadingProgress < 1).length} ACTIVE
              </span>
            </div>
            <div className="flex flex-col gap-1.5 p-2 rounded-b-xl rounded-tr-xl bg-black/80 backdrop-blur-md border border-fuchsia-500/30 shadow-2xl">
              {ghostIndicators
                .filter((g) => g.fadingProgress < 1)
                .map((ghost) => {
                  const remainingPct = Math.round((1 - ghost.fadingProgress) * 100);
                  return (
                    <div
                      key={ghost.id}
                      className="flex flex-col gap-1 p-2 rounded-lg bg-fuchsia-950/30 border border-fuchsia-500/25 hover:border-fuchsia-400/60 transition-all group"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <div className="flex items-center gap-1.5 truncate">
                          <div
                            className="w-2 h-2 rounded-full animate-ping shrink-0"
                            style={{ backgroundColor: ghost.playerColor }}
                          />
                          <span className="font-bold text-white truncate max-w-[90px] sm:max-w-[120px]">
                            {ghost.playerName}
                          </span>
                          {ghost.isLocal && (
                            <span className="text-[7px] px-1 py-0.2 bg-cyan-900/80 border border-cyan-400 text-cyan-300 rounded font-bold">
                              YOU
                            </span>
                          )}
                        </div>
                        <span className="text-fuchsia-300 font-bold text-[10px] shrink-0 font-mono">
                          {remainingPct}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[8px] text-white/60 font-mono">
                        <span>WALL #{ghost.wallIndex + 1}</span>
                        <span>POS {(ghost.paddlePos * 100).toFixed(0)}%</span>
                        <span className="text-fuchsia-400 animate-pulse">FADING</span>
                      </div>
                      {/* Spectral Signal Progress Bar */}
                      <div className="w-full h-1 bg-black/70 rounded-full overflow-hidden border border-white/10 mt-0.5">
                        <div
                          className="h-full bg-gradient-to-r from-fuchsia-500 via-pink-400 to-cyan-400 transition-all duration-300 shadow-[0_0_6px_#d946ef]"
                          style={{ width: `${remainingPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center Alert Banner (when eliminated) */}
      <AnimatePresence mode="wait">
        {isSaboteur && (
          <motion.div
            key={isSpectatorMode ? 'spectator-alert' : 'saboteur-alert'}
            initial={{ scale: 0.82, opacity: 0, y: -10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.82, opacity: 0, y: 10 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className="pointer-events-none flex flex-col items-center justify-center my-auto"
          >
            {isSpectatorMode ? (
              <div className="flex flex-col items-center gap-1 bg-black/70 backdrop-blur-md px-5 py-2.5 rounded-2xl border border-cyan-500/40 shadow-[0_0_20px_rgba(0,245,255,0.15)]">
                <div className="flex items-center gap-2">
                  <Radio className="w-4 h-4 text-cyan-400 animate-pulse" />
                  <span className="text-sm sm:text-base font-mono font-bold text-cyan-300 uppercase tracking-widest">
                    SPECTATOR CAM ACTIVE
                  </span>
                </div>
                <span className="text-[10px] sm:text-xs text-white/60 font-mono text-center">
                  Drag to Pan • Wheel to Zoom • [WASD / Arrows] Roam • Press [V] for Saboteur Arsenal
                </span>
              </div>
            ) : (
              <div className="text-center animate-pulse">
                <h2 className="text-2xl sm:text-4xl font-black text-rose-500 tracking-[0.2em] uppercase drop-shadow-[0_0_20px_rgba(244,63,94,0.6)]">
                  YOU ARE A SABOTEUR
                </h2>
                <p className="text-white/60 text-xs sm:text-sm tracking-widest font-mono mt-1">
                  DECODE. DEPLOY. DESTROY. • Press [V] for Spectator Free-Cam
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Footer Area */}
      <motion.footer
        initial={{ y: 55, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 55, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 350, damping: 28 }}
        className="relative z-10 flex justify-center w-full pb-2 sm:pb-4"
      >
        <AnimatePresence mode="wait">
          {isSaboteur ? (
            isSpectatorMode ? (
              /* =========================================================================
                 SPECTATOR CAMERA DECK (Disables trap UI & provides free-roaming controls)
                 ========================================================================= */
              <motion.div
                key="spectator-camera-deck"
                initial={{ opacity: 0, scale: 0.94, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 15 }}
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                id="spectator-camera-deck"
                className="pointer-events-auto bg-black/85 backdrop-blur-xl border border-cyan-500/40 rounded-3xl p-3 sm:p-4 flex flex-wrap items-center justify-center gap-3 sm:gap-5 shadow-[0_0_30px_rgba(0,245,255,0.15)]"
              >
                {/* Camera Mode Indicator & Arm Arsenal Switch */}
                <div className="flex items-center gap-2">
                  <button
                    id="switch-to-saboteur-btn"
                    type="button"
                    onClick={onToggleSpectatorMode}
                    className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-rose-950/60 border border-rose-500/80 hover:bg-rose-900/80 text-rose-200 text-xs font-mono font-bold transition-all shadow-md cursor-pointer hover:scale-105"
                    title="Switch back to Saboteur Trap Arsenal (Key: V)"
                  >
                    <Skull className="w-4 h-4 text-rose-400" />
                    <span>ARM TRAPS [V]</span>
                  </button>
                </div>

                <div className="hidden sm:block h-10 w-[1px] bg-white/10" />

                {/* Camera Tracking Modes */}
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    id="spectator-target-free"
                    type="button"
                    onClick={() => onSelectSpectatorTarget && onSelectSpectatorTarget('free')}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-mono font-bold border transition-all cursor-pointer ${
                      spectatorTarget === 'free'
                        ? 'bg-cyan-500/25 border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(0,245,255,0.3)]'
                        : 'bg-white/5 border-white/10 text-white/70 hover:border-cyan-400/60 hover:text-white'
                    }`}
                    title="Free-Roaming Camera (Drag / WASD / Arrow keys to move)"
                  >
                    <Move className="w-3.5 h-3.5" />
                    <span>FREE ROAM</span>
                  </button>

                  <button
                    id="spectator-target-ball"
                    type="button"
                    onClick={() => onSelectSpectatorTarget && onSelectSpectatorTarget('ball')}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-mono font-bold border transition-all cursor-pointer ${
                      spectatorTarget === 'ball'
                        ? 'bg-cyan-500/25 border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(0,245,255,0.3)]'
                        : 'bg-white/5 border-white/10 text-white/70 hover:border-cyan-400/60 hover:text-white'
                    }`}
                    title="Auto-Track Kinetic Ball"
                  >
                    <Crosshair className="w-3.5 h-3.5 text-pink-400" />
                    <span>TRACK BALL</span>
                  </button>
                </div>

                <div className="hidden sm:block h-10 w-[1px] bg-white/10" />

                {/* Zoom & Viewport Reset Controls */}
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    id="spectator-zoom-out-btn"
                    type="button"
                    onClick={() => onAdjustZoom && onAdjustZoom(-0.2)}
                    className="p-2 rounded-xl bg-white/5 border border-white/10 hover:border-cyan-400 text-white/80 hover:text-white transition-all cursor-pointer"
                    title="Zoom Out (Wheel Down / Minus Key)"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>

                  <div className="px-2.5 py-1 rounded-lg bg-black/60 border border-white/10 font-mono text-xs font-bold text-cyan-400 min-w-[54px] text-center">
                    {Math.round(spectatorZoom * 100)}%
                  </div>

                  <button
                    id="spectator-zoom-in-btn"
                    type="button"
                    onClick={() => onAdjustZoom && onAdjustZoom(0.2)}
                    className="p-2 rounded-xl bg-white/5 border border-white/10 hover:border-cyan-400 text-white/80 hover:text-white transition-all cursor-pointer"
                    title="Zoom In (Wheel Up / Plus Key)"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>

                  <button
                    id="spectator-reset-cam-btn"
                    type="button"
                    onClick={onResetCamera}
                    className="flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/5 border border-white/10 hover:border-cyan-400 text-white/80 hover:text-white text-xs font-mono transition-all cursor-pointer"
                    title="Reset Camera to Center (Key: R or Space)"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">RESET</span>
                  </button>
                </div>
              </motion.div>
            ) : (
              /* =========================================================================
                 SABOTEUR ARSENAL DOCK (Normal Trap placement UI)
                 ========================================================================= */
              <motion.div
                key="saboteur-arsenal-dock"
                initial={{ opacity: 0, scale: 0.94, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 15 }}
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                className="pointer-events-auto bg-black/80 backdrop-blur-xl border border-white/10 rounded-3xl p-3 sm:p-4 flex flex-wrap items-center justify-center gap-3 sm:gap-6 neon-border shadow-2xl"
              >
                {/* Left Arsenal Status */}
                <div className="flex flex-col px-2 sm:px-4">
                  <span className="text-[10px] text-white/40 uppercase font-bold tracking-widest font-mono">
                    Arsenal
                  </span>
                  <span className="text-xs text-white font-mono font-bold">
                    {trapCooldowns[selectedTrap] > 0 ? 'RECHARGING...' : 'READY_TO_DEPLOY'}
                  </span>
                </div>

                <div className="hidden sm:block h-12 w-[1px] bg-white/10" />

                {/* Trap Buttons */}
                <div className="flex items-center gap-2 sm:gap-3">
                  {(['peg', 'gravity_well', 'spinner'] as TrapType[]).map((type) => {
                    const cfg = TRAP_CONFIGS[type];
                    const cd = trapCooldowns[type] || 0;
                    const isReady = cd <= 0;
                    const isSelected = selectedTrap === type;

                    return (
                      <button
                        key={type}
                        id={`select-trap-${type}`}
                        type="button"
                        onClick={() => onSelectTrap(type)}
                        className={`trap-btn relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border flex flex-col items-center justify-center gap-1 sm:gap-2 transition-all group cursor-pointer ${
                          isSelected
                            ? 'border-cyan-400 bg-white/10 shadow-[0_0_16px_rgba(0,243,255,0.35)] scale-105'
                            : isReady
                            ? 'border-white/10 bg-white/5 hover:border-cyan-400 hover:bg-white/10'
                            : 'border-white/5 bg-white/5 opacity-50 cursor-not-allowed'
                        }`}
                      >
                        {/* Hotkey Tag */}
                        <span className="absolute top-1 right-1.5 text-[8px] font-mono text-white/30 uppercase">
                          [{cfg.key}]
                        </span>

                        {/* Visual Graphic */}
                        {getTrapGraphic(type, isSelected)}

                        {/* Label or Cooldown */}
                        {isReady ? (
                          <span className="text-[9px] sm:text-[10px] uppercase font-bold tracking-tighter text-white">
                            {cfg.name.split(' ')[0]}
                          </span>
                        ) : (
                          <span className="text-[10px] uppercase font-bold tracking-tighter text-pink-400 font-mono">
                            {cd.toFixed(1)}s
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="hidden sm:block h-12 w-[1px] bg-white/10" />

                {/* Right Spectator Cam Switch Button */}
                {onToggleSpectatorMode && (
                  <button
                    id="switch-to-spectator-deck-btn"
                    type="button"
                    onClick={onToggleSpectatorMode}
                    className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-cyan-500/15 border border-cyan-400/60 hover:bg-cyan-500/30 text-cyan-300 text-xs font-mono font-bold transition-all shadow-[0_0_12px_rgba(0,245,255,0.2)] cursor-pointer hover:scale-105"
                    title="Toggle Spectator Free-Cam View (Key: V)"
                  >
                    <Eye className="w-4 h-4 text-cyan-400" />
                    <span>SPECTATOR CAM [V]</span>
                  </button>
                )}
              </motion.div>
            )
          ) : (
            /* =========================================================================
               SURVIVOR IMMERSIVE CONTROLS DOCK
               ========================================================================= */
            <motion.div
              key="survivor-dock"
              initial={{ opacity: 0, scale: 0.94, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 15 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="flex flex-col items-center gap-2 pointer-events-auto"
            >
              {/* Active Buff Badges */}
              {(shieldActive || doublePaddleActive) && (
                <div className="flex items-center gap-2">
                  {shieldActive && (
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/80 text-amber-300 text-[11px] font-mono font-bold shadow-[0_0_12px_rgba(255,184,0,0.4)] animate-pulse">
                      <Shield className="w-3.5 h-3.5 text-amber-400" />
                      <span>AEGIS SHIELD ACTIVE</span>
                    </div>
                  )}
                  {doublePaddleActive && (
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/80 text-cyan-300 text-[11px] font-mono font-bold shadow-[0_0_12px_rgba(0,245,255,0.4)]">
                      <Zap className="w-3.5 h-3.5 text-cyan-400 animate-bounce" />
                      <span>2X PADDLE [{doublePaddleRemaining}s]</span>
                    </div>
                  )}
                </div>
              )}

              <div className="bg-black/80 backdrop-blur-xl border border-white/10 rounded-2xl px-5 py-2.5 flex items-center gap-4 text-white/70 text-xs font-mono neon-border shadow-xl">
                <span className="text-cyan-400 font-bold">🕹️ DEFENSE ACTIVE</span>
                <div className="h-4 w-[1px] bg-white/10" />
                <span>Slide Paddle: Mouse / Touch / [A / D] / [← / →]</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.footer>

      {/* In-Game Multiplayer Radio Chat Comms Component */}
      <div
        id="hud-in-game-chat-anchor"
        className="absolute bottom-4 left-4 sm:bottom-6 sm:left-6 z-30 pointer-events-auto"
      >
        <GameChat
          messages={chatMessages}
          onSendMessage={onSendChatMessage || (() => {})}
          localPlayer={localPlayer}
          soundMuted={soundMuted}
        />
      </div>

      {/* Rage Quit / Abandon Match Warning Modal */}
      <AnimatePresence>
        {showAbandonConfirmModal && (
          <motion.div
            id="abandon-match-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md pointer-events-auto"
          >
            <motion.div
              id="abandon-match-modal-content"
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              transition={{ type: 'spring', stiffness: 350, damping: 25 }}
              className="w-full max-w-md bg-neutral-950 border-2 border-rose-500/80 rounded-2xl p-5 sm:p-6 shadow-[0_0_50px_rgba(244,63,94,0.4)] text-center relative overflow-hidden"
            >
              {/* Animated top caution hazard line */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-rose-500 via-amber-400 to-rose-500 animate-pulse" />

              <div className="w-14 h-14 rounded-2xl bg-rose-500/20 border border-rose-500/50 flex items-center justify-center mx-auto mb-4 text-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.4)]">
                <ShieldAlert className="w-8 h-8 animate-bounce" />
              </div>

              <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-mono font-bold uppercase tracking-wider">
                WARNING • RAGE QUIT DETERRANT
              </span>

              <h2 className="text-xl sm:text-2xl font-black italic tracking-wide text-white uppercase font-mono mt-2 mb-2">
                Abandon Active Arena?
              </h2>

              <p className="text-white/75 text-xs sm:text-sm font-mono leading-relaxed mb-4">
                Leaving an ongoing match triggers the <span className="text-rose-400 font-bold">Rage Quit Penalty</span> protocol.
              </p>

              {/* Streak penalty loss badge */}
              <div className="p-3 rounded-xl bg-black/80 border border-rose-500/40 mb-5 text-left font-mono">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-white/60">Current Win Streak:</span>
                  <span className="font-bold text-amber-400 flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 fill-amber-400" />
                    {currentStreak} Wins
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs pt-1 border-t border-white/10">
                  <span className="text-rose-400 font-bold">Penalty Result:</span>
                  <span className="font-bold text-rose-400 line-through">
                    Reduced to 0🔥
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  id="cancel-abandon-btn"
                  type="button"
                  onClick={() => setShowAbandonConfirmModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 hover:border-cyan-400 text-white font-mono text-xs font-bold uppercase transition-all cursor-pointer shadow-md"
                >
                  Stay & Fight
                </button>
                <button
                  id="confirm-abandon-btn"
                  type="button"
                  onClick={() => {
                    setShowAbandonConfirmModal(false);
                    onExitToLobby();
                  }}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-mono text-xs font-black uppercase transition-all cursor-pointer shadow-[0_0_20px_rgba(244,63,94,0.5)]"
                >
                  Forfeit & Exit
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};


