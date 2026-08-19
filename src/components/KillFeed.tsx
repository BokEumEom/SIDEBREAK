import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { KillFeedEvent, TRAP_CONFIGS, POWERUP_CONFIGS } from '../types';
import { Skull, Shield, Zap, Radio, Disc, RotateCw, Clock, Flame } from 'lucide-react';

interface KillFeedProps {
  events: KillFeedEvent[];
}

export const KillFeed: React.FC<KillFeedProps> = ({ events }) => {
  const getTrapIcon = (trapType?: string) => {
    switch (trapType) {
      case 'gravity_well':
        return <Radio className="w-3 h-3 text-purple-400 shrink-0" />;
      case 'spinner':
        return <RotateCw className="w-3 h-3 text-pink-400 shrink-0" />;
      case 'peg':
      default:
        return <Disc className="w-3 h-3 text-cyan-400 shrink-0" />;
    }
  };

  const getPowerUpIcon = (pupType?: string) => {
    switch (pupType) {
      case 'double_paddle':
        return <Zap className="w-3 h-3 text-lime-400 shrink-0" />;
      case 'slow_motion':
        return <Clock className="w-3 h-3 text-cyan-400 shrink-0" />;
      case 'shield_protection':
        return <Shield className="w-3 h-3 text-amber-400 shrink-0" />;
      default:
        return <Zap className="w-3 h-3 text-cyan-400 shrink-0" />;
    }
  };

  // Limit to at most 3 compact events simultaneously to prevent screen clutter
  const visibleEvents = events.slice(0, 3);

  return (
    <aside
      id="kill-feed-container"
      aria-label="Combat Kill Feed"
      className="pointer-events-none fixed top-12 sm:top-14 right-2 sm:right-4 z-20 flex flex-col items-end gap-1.5 max-w-[230px] sm:max-w-[280px] w-full select-none"
    >
      <AnimatePresence mode="popLayout">
        {visibleEvents.map((evt) => {
          const isElim = evt.isElimination || evt.type === 'elimination' || evt.type === 'trap_kill';
          const isTrap = evt.trapType !== undefined || evt.type === 'trap_kill';
          const isShield = evt.type === 'shield_deflect';
          const isPowerup = evt.type === 'powerup';

          let borderAccent = 'border-white/10 bg-black/60 shadow-md';
          if (isElim) {
            borderAccent = 'border-rose-500/60 bg-black/75 shadow-[0_0_10px_rgba(255,0,85,0.25)]';
          } else if (isShield) {
            borderAccent = 'border-amber-400/60 bg-black/70 shadow-[0_0_8px_rgba(255,184,0,0.2)]';
          } else if (isPowerup) {
            borderAccent = 'border-cyan-400/50 bg-black/70 shadow-[0_0_8px_rgba(0,245,255,0.18)]';
          } else if (isTrap) {
            borderAccent = 'border-purple-500/50 bg-black/70 shadow-[0_0_8px_rgba(189,0,255,0.2)]';
          }

          return (
            <motion.div
              key={evt.id}
              layout
              initial={{ opacity: 0, x: 24, scale: 0.95 }}
              animate={{ opacity: 0.9, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 20, scale: 0.9, transition: { duration: 0.2 } }}
              transition={{ type: 'spring', stiffness: 500, damping: 35 }}
              className={`w-auto max-w-full backdrop-blur-md border rounded-full px-2.5 py-1 flex items-center gap-1.5 font-mono text-[10px] sm:text-[11px] leading-none ${borderAccent} transition-opacity`}
            >
              {/* Event specific mini icon */}
              {isElim ? (
                <Skull className="w-3 h-3 text-rose-400 shrink-0 animate-pulse" />
              ) : isShield ? (
                <Shield className="w-3 h-3 text-amber-400 shrink-0" />
              ) : isPowerup ? (
                getPowerUpIcon(evt.powerupType)
              ) : isTrap ? (
                getTrapIcon(evt.trapType)
              ) : (
                <Flame className="w-3 h-3 text-orange-400 shrink-0" />
              )}

              {/* Compact Inline Content */}
              {isElim ? (
                <div className="flex items-center gap-1 truncate">
                  <span
                    className="font-bold truncate max-w-[68px] sm:max-w-[80px]"
                    style={{ color: evt.victimColor || '#FF0055' }}
                  >
                    {evt.victimName}
                  </span>
                  <span className="text-white/40 text-[9px]">✕</span>
                  {evt.killerName ? (
                    <span
                      className="font-bold truncate max-w-[68px] sm:max-w-[80px]"
                      style={{ color: evt.killerColor || '#00F5FF' }}
                    >
                      {evt.killerName}
                    </span>
                  ) : (
                    <span className="text-white/40 italic text-[9px]">Breach</span>
                  )}
                  {evt.trapType && (
                    <span className="text-[9px] text-purple-300">
                      ({TRAP_CONFIGS[evt.trapType]?.name.toLowerCase().split(' ')[0]})
                    </span>
                  )}
                  <span className="px-1 py-0.2 rounded bg-rose-500/30 text-rose-300 font-bold text-[8px] tracking-wider ml-0.5">
                    KO
                  </span>
                </div>
              ) : isShield ? (
                <div className="flex items-center gap-1 truncate">
                  <span
                    className="font-bold truncate max-w-[80px] sm:max-w-[100px]"
                    style={{ color: evt.victimColor || '#FFB800' }}
                  >
                    {evt.victimName}
                  </span>
                  <span className="text-amber-300/90 text-[9px] sm:text-[10px]">Shield Block</span>
                </div>
              ) : isPowerup ? (
                <div className="flex items-center gap-1 truncate">
                  <span
                    className="font-bold truncate max-w-[80px] sm:max-w-[100px]"
                    style={{ color: evt.killerColor || '#00F5FF' }}
                  >
                    {evt.killerName}
                  </span>
                  <span className="text-cyan-300 text-[9px] sm:text-[10px]">
                    +{evt.powerupType ? POWERUP_CONFIGS[evt.powerupType]?.shortName : 'BUFF'}
                  </span>
                </div>
              ) : (
                /* Standard Life Loss */
                <div className="flex items-center gap-1 truncate">
                  <span
                    className="font-bold truncate max-w-[68px] sm:max-w-[80px]"
                    style={{ color: evt.victimColor || '#FF5500' }}
                  >
                    {evt.victimName}
                  </span>
                  <span className="text-white/40 text-[9px]">←</span>
                  {evt.killerName ? (
                    <span
                      className="font-bold truncate max-w-[68px] sm:max-w-[80px]"
                      style={{ color: evt.killerColor || '#00F5FF' }}
                    >
                      {evt.killerName}
                    </span>
                  ) : (
                    <span className="text-white/40 italic text-[9px]">Breach</span>
                  )}
                  {evt.remainingLives !== undefined && (
                    <span className="text-white/40 text-[9px]">
                      [{evt.remainingLives}♥]
                    </span>
                  )}
                </div>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </aside>
  );
};

