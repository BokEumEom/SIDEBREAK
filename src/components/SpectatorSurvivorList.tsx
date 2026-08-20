import React from 'react';
import { motion } from 'motion/react';
import { Player, SpectatorTrackingTarget } from '../types';
import { PilotAvatarIcon } from './PilotAvatarIcon';
import {
  Eye,
  Crosshair,
  Move,
  Heart,
  Shield,
  Zap,
  Radio,
  User,
  Bot,
  Target,
  Sparkles,
} from 'lucide-react';

interface SpectatorSurvivorListProps {
  alivePlayers: Player[];
  spectatorTarget: SpectatorTrackingTarget;
  onSelectSpectatorTarget: (target: SpectatorTrackingTarget) => void;
  className?: string;
  variant?: 'top-banner' | 'dock-panel';
}

export const SpectatorSurvivorList: React.FC<SpectatorSurvivorListProps> = ({
  alivePlayers,
  spectatorTarget,
  onSelectSpectatorTarget,
  className = '',
  variant = 'dock-panel',
}) => {
  if (alivePlayers.length === 0) return null;

  if (variant === 'top-banner') {
    return (
      <div
        id="spectator-top-survivor-banner"
        className={`pointer-events-auto flex flex-col items-center gap-1.5 bg-black/85 backdrop-blur-xl border border-cyan-500/40 rounded-2xl px-3 py-2 shadow-[0_0_25px_rgba(0,245,255,0.18)] max-w-full ${className}`}
      >
        {/* Banner Title & Tracking Info */}
        <div className="flex items-center justify-between w-full px-1 text-[10px] font-mono font-bold">
          <div className="flex items-center gap-1.5 text-cyan-300">
            <Radio className="w-3 h-3 text-cyan-400 animate-pulse" />
            <span className="uppercase tracking-wider">
              SURVIVORS ONLINE ({alivePlayers.length})
            </span>
          </div>
          <span className="text-white/50 text-[9px]">
            Click pilot to snap camera [Key: 3-8 / Tab]
          </span>
        </div>

        {/* Horizontal Survivor Pill Strip */}
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto max-w-full scrollbar-none py-0.5 px-0.5">
          {alivePlayers.map((player, idx) => {
            const isTarget = spectatorTarget === player.id;
            const hotkeyIndex = idx + 3;

            return (
              <motion.button
                key={player.id}
                id={`spectator-snap-btn-top-${player.id}`}
                type="button"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => onSelectSpectatorTarget(player.id)}
                className={`relative flex items-center gap-2 px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer shrink-0 ${
                  isTarget
                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200 shadow-[0_0_14px_rgba(0,245,255,0.4)] ring-1 ring-cyan-400'
                    : 'bg-black/60 border-white/10 hover:border-white/30 text-white/80 hover:text-white'
                }`}
                style={{
                  borderLeftColor: player.color,
                  borderLeftWidth: '3px',
                }}
                title={`Snap Camera to ${player.name}'s Wall (Wall #${player.wallIndex + 1}) [Key: ${hotkeyIndex <= 9 ? hotkeyIndex : ''}]`}
              >
                {/* Pilot Avatar */}
                <div className="relative shrink-0">
                  <PilotAvatarIcon
                    avatarId={player.avatarId}
                    isBot={player.isBot}
                    color={player.color}
                    size="xs"
                    showGlow={isTarget}
                  />
                  {isTarget && (
                    <span className="absolute -top-1 -right-1 flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400" />
                    </span>
                  )}
                </div>

                {/* Pilot Info */}
                <div className="flex flex-col text-left">
                  <div className="flex items-center gap-1">
                    <span
                      className="font-mono font-bold text-xs max-w-[90px] truncate"
                      style={{ color: player.color }}
                    >
                      {player.name}
                    </span>
                    {player.isBot ? (
                      <span className="text-[8px] bg-white/10 text-white/60 px-1 rounded font-mono">
                        AI
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-1.5 text-[9px] text-white/60 font-mono">
                    <span className="font-semibold text-white/40">W#{player.wallIndex + 1}</span>
                    {/* Lives Pips */}
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: player.maxLives || 3 }).map((_, lIdx) => (
                        <span
                          key={lIdx}
                          className={`w-1.5 h-1.5 rounded-full ${
                            lIdx < player.lives ? 'bg-rose-500 shadow-[0_0_4px_#f43f5e]' : 'bg-white/15'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Tracking Badge */}
                {isTarget ? (
                  <div className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-cyan-400/20 text-cyan-300 text-[8px] font-mono font-bold tracking-wider uppercase ml-1">
                    <Eye className="w-2.5 h-2.5 animate-pulse text-cyan-400" />
                    <span>VIEWING</span>
                  </div>
                ) : (
                  <div className="hidden sm:flex items-center text-[9px] font-mono text-white/40 group-hover:text-cyan-300">
                    <Target className="w-3 h-3 opacity-60" />
                  </div>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    );
  }

  // Default 'dock-panel' variant integrated into bottom controls
  return (
    <div
      id="spectator-survivor-list-dock"
      className={`flex flex-col gap-1.5 w-full ${className}`}
    >
      {/* Header with Title and Fast Switch */}
      <div className="flex items-center justify-between text-[10px] font-mono text-white/50 px-1">
        <div className="flex items-center gap-1.5 text-cyan-300 font-bold uppercase tracking-wider">
          <Eye className="w-3.5 h-3.5 text-cyan-400" />
          <span>SNAP CAMERA TO SURVIVOR ({alivePlayers.length})</span>
        </div>
        <span className="text-[9px] text-white/40 hidden sm:inline">
          Click any pilot to focus wall
        </span>
      </div>

      {/* Grid / Horizontal List of Survivors */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 max-w-full justify-center">
        {alivePlayers.map((player, idx) => {
          const isTarget = spectatorTarget === player.id;
          const hotkeyIndex = idx + 3;

          return (
            <motion.button
              key={player.id}
              id={`spectator-player-card-${player.id}`}
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelectSpectatorTarget(player.id)}
              className={`relative flex items-center gap-2 px-2.5 py-1.5 rounded-2xl border transition-all cursor-pointer ${
                isTarget
                  ? 'bg-cyan-500/30 border-cyan-400 text-cyan-100 shadow-[0_0_18px_rgba(0,245,255,0.45)] ring-1 ring-cyan-400'
                  : 'bg-black/60 hover:bg-white/10 border-white/15 hover:border-cyan-500/50 text-white/80 hover:text-white'
              }`}
              style={{
                borderLeftColor: player.color,
                borderLeftWidth: '3.5px',
              }}
              title={`Snap Camera to ${player.name}'s Wall #${player.wallIndex + 1} (${player.lives} Lives)`}
            >
              {/* Pilot Avatar Icon */}
              <div className="relative shrink-0">
                <PilotAvatarIcon
                  avatarId={player.avatarId}
                  isBot={player.isBot}
                  color={player.color}
                  size="xs"
                  showGlow={isTarget}
                />
              </div>

              {/* Pilot Info Column */}
              <div className="flex flex-col text-left">
                <div className="flex items-center gap-1">
                  <span
                    className="font-mono font-bold text-xs max-w-[85px] sm:max-w-[105px] truncate"
                    style={{ color: player.color }}
                  >
                    {player.name}
                  </span>
                  {player.isBot ? (
                    <span className="text-[8px] bg-white/10 text-white/50 px-1 rounded font-mono">
                      BOT
                    </span>
                  ) : null}
                  {player.hasShield && (
                    <Shield className="w-2.5 h-2.5 text-cyan-400 animate-pulse" title="Shield Active" />
                  )}
                  {player.doublePaddleUntil && player.doublePaddleUntil > Date.now() ? (
                    <Zap className="w-2.5 h-2.5 text-yellow-400 animate-bounce" title="Double Paddle Active" />
                  ) : null}
                </div>

                <div className="flex items-center gap-2 text-[9px] text-white/50 font-mono">
                  <span>WALL #{player.wallIndex + 1}</span>
                  {/* Lives Indicator */}
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: player.maxLives || 3 }).map((_, lIdx) => (
                      <span
                        key={lIdx}
                        className={`w-1.5 h-1.5 rounded-full ${
                          lIdx < player.lives
                            ? 'bg-rose-500 shadow-[0_0_3px_#f43f5e]'
                            : 'bg-white/10'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Status Action / Focus Indicator */}
              {isTarget ? (
                <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-cyan-400/20 text-cyan-300 text-[9px] font-mono font-black tracking-wider uppercase ml-0.5 shadow-sm">
                  <Eye className="w-3 h-3 text-cyan-400 animate-pulse" />
                  <span>LOCKED</span>
                </div>
              ) : (
                <div className="flex items-center gap-0.5 text-[9px] font-mono text-white/40 group-hover:text-cyan-300 px-1">
                  <Crosshair className="w-3 h-3 text-white/30 hover:text-cyan-400" />
                </div>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
