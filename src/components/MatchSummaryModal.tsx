import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Player, ArenaAestheticId, ARENA_AESTHETICS } from '../types';
import { VictoryEmotes } from './VictoryEmotes';
import {
  Trophy,
  Medal,
  Award,
  Zap,
  Shield,
  Skull,
  Clock,
  RotateCcw,
  LogOut,
  Star,
  Crown,
  Sparkles,
  BarChart3,
  Flame,
  Waves,
  Terminal,
  Cpu,
  Eye,
  ShieldCheck,
  Sun,
  Snowflake,
  Crosshair,
} from 'lucide-react';

interface MatchSummaryModalProps {
  players: Player[];
  localPlayer: Player | null;
  winner: Player | null;
  totalBounces: number;
  totalTrapsPlaced: number;
  matchDuration: number;
  arenaAesthetic?: ArenaAestheticId;
  onRematch: () => void;
  onExitToLobby: () => void;
  onBackToCeremony?: () => void;
  isHost: boolean;
}

export const MatchSummaryModal: React.FC<MatchSummaryModalProps> = ({
  players,
  localPlayer,
  winner,
  totalBounces,
  totalTrapsPlaced,
  matchDuration,
  arenaAesthetic = 'cybergrid',
  onRematch,
  onExitToLobby,
  onBackToCeremony,
}) => {
  const [activeTab, setActiveTab] = useState<'leaderboard' | 'achievements' | 'emotes'>('leaderboard');
  const aesthetic = ARENA_AESTHETICS[arenaAesthetic] || ARENA_AESTHETICS.cybergrid;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Sort players by Rank (1st to 8th), then by time survived, then bounces
  const sortedPlayers = [...players].sort((a, b) => {
    const rankA = a.rank || (a.isEliminated ? 99 : 1);
    const rankB = b.rank || (b.isEliminated ? 99 : 1);
    if (rankA !== rankB) return rankA - rankB;
    if (b.timeSurvived !== a.timeSurvived) return (b.timeSurvived || 0) - (a.timeSurvived || 0);
    return (b.bounces || 0) - (a.bounces || 0);
  });

  // Calculate highest stats for highlight badges & MVP determination
  const maxBounces = Math.max(1, ...players.map((p) => p.bounces || 0));
  const maxTrapsTriggered = Math.max(0, ...players.map((p) => p.trapsTriggered || 0));
  const maxEliminations = Math.max(0, ...players.map((p) => p.eliminations || 0));

  // Determine MVP Player (Highest number of eliminations, with tiebreakers: winner/rank, then bounces)
  const isMvpEliminationBased = maxEliminations > 0;
  const mvpCandidates = isMvpEliminationBased
    ? players.filter((p) => (p.eliminations || 0) === maxEliminations)
    : players;

  const mvpPlayer: Player | null = isMvpEliminationBased
    ? [...mvpCandidates].sort((a, b) => {
        const rankA = a.rank || (a.isEliminated ? 99 : 1);
        const rankB = b.rank || (b.isEliminated ? 99 : 1);
        if (rankA !== rankB) return rankA - rankB;
        if ((b.bounces || 0) !== (a.bounces || 0)) return (b.bounces || 0) - (a.bounces || 0);
        return (b.timeSurvived || 0) - (a.timeSurvived || 0);
      })[0]
    : (winner || sortedPlayers[0] || null);

  const ironBastionPlayer = players.find((p) => (p.bounces || 0) === maxBounces && maxBounces > 0);
  const trapMasterPlayer = maxTrapsTriggered > 0
    ? players.find((p) => (p.trapsTriggered || 0) === maxTrapsTriggered)
    : null;
  const executionerPlayer = mvpPlayer;

  const localRank = localPlayer?.rank || (localPlayer?.isEliminated ? sortedPlayers.findIndex((p) => p.id === localPlayer.id) + 1 : 1);

  const getRankBadge = (rank: number, isMvp: boolean) => {
    if (isMvp && rank === 1) {
      return (
        <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-500 text-black font-black text-xs shadow-[0_0_15px_rgba(251,191,36,0.9)] border border-yellow-200">
          <Crown className="w-4 h-4 fill-black" />
        </div>
      );
    }
    if (isMvp) {
      return (
        <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-yellow-500 text-black font-black text-xs shadow-[0_0_12px_rgba(251,191,36,0.8)] border border-yellow-200">
          <Star className="w-4 h-4 fill-black" />
        </div>
      );
    }
    switch (rank) {
      case 1:
        return (
          <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-amber-300 to-yellow-500 text-black font-black text-xs shadow-[0_0_12px_rgba(251,191,36,0.6)]">
            <Crown className="w-4 h-4" />
          </div>
        );
      case 2:
        return (
          <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-slate-200 to-slate-400 text-black font-black text-xs shadow-sm">
            <Medal className="w-4 h-4" />
          </div>
        );
      case 3:
        return (
          <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-amber-600 to-amber-800 text-white font-black text-xs shadow-sm">
            <Medal className="w-4 h-4" />
          </div>
        );
      default:
        return (
          <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-white/10 text-white/70 font-mono font-bold text-xs border border-white/10">
            #{rank}
          </div>
        );
    }
  };

  const getAestheticIcon = (id: ArenaAestheticId) => {
    switch (id) {
      case 'volcanic':
        return <Flame className="w-3.5 h-3.5 text-orange-400" />;
      case 'abyssal':
        return <Waves className="w-3.5 h-3.5 text-cyan-300" />;
      case 'glitch':
        return <Terminal className="w-3.5 h-3.5 text-fuchsia-400" />;
      case 'supernova':
        return <Sparkles className="w-3.5 h-3.5 text-purple-300" />;
      case 'synthwave':
        return <Sun className="w-3.5 h-3.5 text-pink-400" />;
      case 'frozen':
        return <Snowflake className="w-3.5 h-3.5 text-sky-300" />;
      case 'cybergrid':
      default:
        return <Cpu className="w-3.5 h-3.5 text-cyan-400" />;
    }
  };

  return (
    <motion.div
      id="match-summary-modal"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/92 backdrop-blur-2xl font-sans overflow-y-auto"
    >
      <motion.div
        initial={{ scale: 0.88, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.88, opacity: 0, y: 20 }}
        transition={{ type: 'spring', stiffness: 350, damping: 26 }}
        className="w-full max-w-3xl max-h-[94dvh] overflow-y-auto bg-[#07090e] border border-white/15 rounded-3xl p-4 sm:p-7 shadow-[0_0_60px_rgba(0,0,0,0.9)] text-white flex flex-col"
      >
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-cyan-400 font-bold">
                POST-MATCH TELEMETRY & STATS
              </span>
              <div
                className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border backdrop-blur-md font-mono text-[10px] font-bold uppercase tracking-wider ${aesthetic.badgeBg} ${aesthetic.badgeBorder} ${aesthetic.badgeTextColor}`}
              >
                {getAestheticIcon(aesthetic.id)}
                <span>{aesthetic.name}</span>
              </div>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black italic tracking-tighter text-white uppercase mt-0.5">
              MATCH <span className="text-cyan-400">SUMMARY</span>
            </h2>
          </div>

          {/* Tab Switcher */}
          <div className="flex items-center bg-white/5 p-1 rounded-xl border border-white/10 font-mono text-xs self-start sm:self-auto">
            <button
              id="tab-leaderboard-btn"
              type="button"
              onClick={() => setActiveTab('leaderboard')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                activeTab === 'leaderboard'
                  ? 'bg-cyan-500 text-black shadow-[0_0_15px_rgba(0,245,255,0.4)]'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Leaderboard
            </button>
            <button
              id="tab-achievements-btn"
              type="button"
              onClick={() => setActiveTab('achievements')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                activeTab === 'achievements'
                  ? 'bg-cyan-500 text-black shadow-[0_0_15px_rgba(0,245,255,0.4)]'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              Achievements
            </button>
            <button
              id="tab-emotes-btn"
              type="button"
              onClick={() => setActiveTab('emotes')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                activeTab === 'emotes'
                  ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white shadow-[0_0_15px_rgba(255,0,127,0.4)]'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
              Victory Emotes
            </button>
          </div>
        </div>

        {/* Global Match Stats Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 my-4 font-mono">
          <div className="bg-white/[0.04] p-3 rounded-2xl border border-white/10 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <div className="text-lg font-black text-white">{totalBounces}</div>
              <div className="text-[9px] text-white/50 uppercase tracking-wider">Total Bounces</div>
            </div>
          </div>

          <div className="bg-white/[0.04] p-3 rounded-2xl border border-white/10 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center shrink-0">
              <Skull className="w-4 h-4 text-pink-400" />
            </div>
            <div>
              <div className="text-lg font-black text-white">{totalTrapsPlaced}</div>
              <div className="text-[9px] text-white/50 uppercase tracking-wider">Traps Deployed</div>
            </div>
          </div>

          <div className="bg-white/[0.04] p-3 rounded-2xl border border-white/10 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <div className="text-lg font-black text-white">{formatTime(matchDuration)}</div>
              <div className="text-[9px] text-white/50 uppercase tracking-wider">Match Length</div>
            </div>
          </div>

          <div className="bg-white/[0.04] p-3 rounded-2xl border border-white/10 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4 text-purple-400" />
            </div>
            <div className="truncate">
              <div className="text-sm font-black text-white truncate">{winner ? winner.name : 'Draw'}</div>
              <div className="text-[9px] text-white/50 uppercase tracking-wider">Champion</div>
            </div>
          </div>
        </div>

        {/* Featured MVP Player Highlight Card with Dynamic Gold Glow & Shimmering Sparkles */}
        {mvpPlayer && (
          <motion.div
            id="match-mvp-card"
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              boxShadow: [
                '0 0 25px rgba(251,191,36,0.35), inset 0 0 15px rgba(251,191,36,0.15)',
                '0 0 50px rgba(251,191,36,0.75), inset 0 0 28px rgba(251,191,36,0.35)',
                '0 0 25px rgba(251,191,36,0.35), inset 0 0 15px rgba(251,191,36,0.15)',
              ],
              borderColor: [
                'rgba(251, 191, 36, 0.7)',
                'rgba(254, 240, 138, 1)',
                'rgba(251, 191, 36, 0.7)',
              ],
            }}
            transition={{
              boxShadow: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' },
              borderColor: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' },
              opacity: { duration: 0.4 },
              y: { duration: 0.4 },
            }}
            className="mb-4 p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-amber-950/80 via-yellow-950/50 to-amber-950/80 border-2 font-mono flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative overflow-hidden"
          >
            {/* Shifting Golden Beams & Shimmer Keyframes */}
            <motion.div
              animate={{
                scale: [1, 1.35, 1],
                opacity: [0.35, 0.75, 0.35],
                x: [0, 14, 0],
                y: [0, -10, 0],
              }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -right-8 -bottom-8 w-44 h-44 rounded-full bg-amber-400/25 blur-3xl pointer-events-none"
            />
            <motion.div
              animate={{
                scale: [1, 1.25, 1],
                opacity: [0.25, 0.6, 0.25],
                x: [0, -10, 0],
                y: [0, 8, 0],
              }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
              className="absolute -left-8 -top-8 w-40 h-40 rounded-full bg-yellow-300/20 blur-3xl pointer-events-none"
            />

            {/* Continuous Premium Light Sweep Shimmer */}
            <motion.div
              animate={{
                x: ['-120%', '240%'],
              }}
              transition={{
                duration: 3.8,
                repeat: Infinity,
                ease: 'easeInOut',
                repeatDelay: 1.5,
              }}
              className="absolute inset-0 bg-gradient-to-r from-transparent via-yellow-200/15 to-transparent pointer-events-none -skew-x-12"
            />

            {/* Floating Shimmer Sparkles */}
            <motion.div
              animate={{
                opacity: [0.2, 1, 0.2],
                scale: [0.8, 1.2, 0.8],
                rotate: [0, 90, 180],
              }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute top-2 right-16 sm:right-28 text-yellow-300 pointer-events-none"
            >
              <Sparkles className="w-4 h-4 drop-shadow-[0_0_8px_rgba(254,240,138,0.9)]" />
            </motion.div>
            <motion.div
              animate={{
                opacity: [0.3, 0.9, 0.3],
                scale: [0.7, 1.15, 0.7],
              }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: 1.2 }}
              className="absolute bottom-2 left-1/3 text-amber-300 pointer-events-none hidden sm:block"
            >
              <Star className="w-3 h-3 fill-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.8)]" />
            </motion.div>

            <div className="flex items-center gap-3.5 relative z-10">
              {/* MVP Player Avatar with Pulsing Gold Halo and Crown */}
              <div className="relative">
                <motion.div
                  animate={{
                    boxShadow: [
                      '0 0 15px rgba(251,191,36,0.6)',
                      '0 0 28px rgba(254,240,138,0.95)',
                      '0 0 15px rgba(251,191,36,0.6)',
                    ],
                  }}
                  transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-12 h-12 rounded-2xl border-2 border-amber-300 flex items-center justify-center font-black text-sm text-black shrink-0"
                  style={{ backgroundColor: mvpPlayer.color }}
                >
                  {mvpPlayer.id === localPlayer?.id ? 'YOU' : '#' + (mvpPlayer.rank || 1)}
                </motion.div>
                <motion.div
                  animate={{
                    y: [0, -2.5, 0],
                    rotate: [-2, 2, -2],
                  }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute -top-2.5 -right-1.5 bg-gradient-to-r from-amber-400 to-yellow-300 rounded-full p-1 text-black shadow-[0_0_12px_rgba(251,191,36,0.9)] border border-yellow-100"
                >
                  <Crown className="w-3.5 h-3.5 fill-black" />
                </motion.div>
              </div>

              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-black text-white text-base tracking-tight drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]">
                    {mvpPlayer.name}
                  </span>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-black font-black flex items-center gap-1 shadow-[0_0_14px_rgba(251,191,36,0.9)] border border-yellow-200 uppercase tracking-wider">
                    <Trophy className="w-3 h-3 fill-black" />
                    MATCH MVP
                  </span>
                  {mvpPlayer.id === localPlayer?.id && (
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-cyan-400 text-black font-black">
                      YOU
                    </span>
                  )}
                  {mvpPlayer.isBot && (
                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-white/10 text-white/60 font-semibold">
                      BOT
                    </span>
                  )}
                </div>
                <div className="text-xs text-amber-200/95 font-bold mt-1 flex items-center gap-2 flex-wrap">
                  <span className="text-amber-300 flex items-center gap-1">
                    <Crosshair className="w-3 h-3 text-amber-400" />
                    {isMvpEliminationBased
                      ? `Highest Eliminations: ${mvpPlayer.eliminations || 0} Breaches Delivered`
                      : 'Highest Survivability & Match Victory'}
                  </span>
                  <span className="text-white/40">•</span>
                  <span className="text-white/70">{mvpPlayer.bounces || 0} Deflections</span>
                  <span className="text-white/40">•</span>
                  <span className="text-white/70">{formatTime(mvpPlayer.timeSurvived || matchDuration)} Survived</span>
                </div>
              </div>
            </div>

            {/* MVP Key Stat Pill Highlight */}
            <motion.div
              animate={{
                boxShadow: [
                  '0 0 15px rgba(251,191,36,0.25)',
                  '0 0 25px rgba(251,191,36,0.5)',
                  '0 0 15px rgba(251,191,36,0.25)',
                ],
              }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
              className="flex items-center gap-3 self-end sm:self-auto shrink-0 relative z-10 bg-black/70 border border-amber-400/60 px-4 py-2 rounded-xl"
            >
              <div className="text-center">
                <div className="text-lg font-black text-amber-300 flex items-center justify-center gap-1">
                  <Skull className="w-4 h-4 text-amber-400" />
                  {mvpPlayer.eliminations || 0}
                </div>
                <div className="text-[9px] text-amber-300/80 uppercase tracking-wider font-bold">MVP Kills</div>
              </div>
              <div className="h-7 w-px bg-amber-400/30" />
              <div className="text-center">
                <div className="text-lg font-black text-cyan-300">{mvpPlayer.bounces || 0}</div>
                <div className="text-[9px] text-white/50 uppercase tracking-wider font-bold">Bounces</div>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Local Player Personal Highlights Ribbon (if not already shown as top MVP) */}
        {localPlayer && localPlayer.id !== mvpPlayer?.id && (
          <div className="mb-4 p-3.5 rounded-2xl bg-gradient-to-r from-cyan-950/40 via-blue-950/20 to-purple-950/40 border border-cyan-500/30 font-mono flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm text-black shrink-0 shadow-md"
                style={{ backgroundColor: localPlayer.color }}
              >
                YOU
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-white text-sm">{localPlayer.name}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-400/20 border border-cyan-400/40 text-cyan-300 font-bold">
                    Rank #{localRank} {localRank === 1 ? '👑 CHAMPION' : localRank <= 3 ? '🥈 PODIUM' : ''}
                  </span>
                </div>
                <div className="text-[11px] text-white/60 mt-0.5">
                  Survived {formatTime(localPlayer.timeSurvived || (localPlayer.isEliminated ? 0 : matchDuration))} •{' '}
                  {localPlayer.bounces || 0} deflections • {localPlayer.trapsTriggered || 0} trap hits • {localPlayer.eliminations || 0} kills
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
              <div className="text-right">
                <div className="text-xs font-bold text-cyan-400">{localPlayer.bounces || 0}</div>
                <div className="text-[9px] text-white/40 uppercase">Bounces</div>
              </div>
              <div className="h-6 w-px bg-white/10" />
              <div className="text-right">
                <div className="text-xs font-bold text-pink-400">{localPlayer.trapsTriggered || 0}</div>
                <div className="text-[9px] text-white/40 uppercase">Traps Hit</div>
              </div>
              <div className="h-6 w-px bg-white/10" />
              <div className="text-right">
                <div className="text-xs font-bold text-amber-400">{localPlayer.eliminations || 0}</div>
                <div className="text-[9px] text-white/40 uppercase">Kills</div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 1: Full Standings Leaderboard */}
        {activeTab === 'leaderboard' && (
          <div className="flex-1 overflow-y-auto pr-1">
            <div className="space-y-2">
              {sortedPlayers.map((player, index) => {
                const rank = player.rank || index + 1;
                const isChampion = rank === 1;
                const isLocal = player.id === localPlayer?.id;
                const isMvp = player.id === mvpPlayer?.id;
                const bouncePercent = Math.min(100, Math.round(((player.bounces || 0) / maxBounces) * 100));

                return (
                  <div
                    key={player.id}
                    className={`relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl border transition-all font-mono ${
                      isMvp
                        ? 'bg-gradient-to-r from-amber-950/75 via-yellow-950/50 to-amber-950/75 border-2 border-amber-400 shadow-[0_0_28px_rgba(251,191,36,0.35),inset_0_0_12px_rgba(251,191,36,0.15)] ring-1 ring-amber-300/50'
                        : isLocal
                        ? 'bg-cyan-950/25 border-cyan-400/50 shadow-[0_0_15px_rgba(0,245,255,0.15)]'
                        : isChampion
                        ? 'bg-amber-950/20 border-amber-500/40 shadow-[0_0_15px_rgba(251,191,36,0.1)]'
                        : 'bg-white/[0.02] border-white/10 hover:bg-white/[0.04]'
                    }`}
                  >
                    {/* Top Right Match MVP Floating Badge for Leaderboard Card */}
                    {isMvp && (
                      <div className="absolute -top-2.5 right-4 sm:right-6 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-black font-black text-[9px] uppercase tracking-widest shadow-[0_0_12px_rgba(251,191,36,0.8)] flex items-center gap-1 z-10 border border-yellow-100">
                        <Trophy className="w-2.5 h-2.5 fill-black" />
                        <span>MATCH MVP</span>
                        {isMvpEliminationBased && (
                          <span className="bg-black/25 px-1 py-0.2 rounded text-[8px] font-mono text-black font-bold">
                            {player.eliminations} {player.eliminations === 1 ? 'KILL' : 'KILLS'}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Left: Rank & Player Identity */}
                    <div className="flex items-center gap-3 min-w-[190px]">
                      {getRankBadge(rank, isMvp)}
                      <div
                        className="w-3.5 h-3.5 rounded-full shrink-0 shadow-sm"
                        style={{
                          backgroundColor: player.color,
                          boxShadow: isMvp
                            ? `0 0 12px ${player.color}, 0 0 4px #FFD700`
                            : `0 0 8px ${player.glowColor || player.color}`,
                        }}
                      />
                      <div className="truncate">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-white text-sm truncate">{player.name}</span>
                          {isMvp && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-400 text-black font-black flex items-center gap-0.5 shadow-[0_0_8px_rgba(251,191,36,0.8)]">
                              <Star className="w-2.5 h-2.5 fill-black" /> MVP
                            </span>
                          )}
                          {isLocal && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-cyan-400 text-black font-black">
                              YOU
                            </span>
                          )}
                          {player.isBot && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-white/10 text-white/60 font-semibold">
                              BOT
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-white/50">
                          {isMvp ? (
                            <span className="text-amber-300 font-bold flex items-center gap-1">
                              <Sparkles className="w-2.5 h-2.5 text-yellow-300 animate-spin-slow" />
                              {isMvpEliminationBased
                                ? `MATCH MVP • ${player.eliminations || 0} KILLS`
                                : 'MATCH MVP • ARENA CHAMPION'}
                            </span>
                          ) : isChampion ? (
                            <span className="text-amber-400 font-bold flex items-center gap-1">
                              <Crown className="w-2.5 h-2.5" /> ARENA CHAMPION
                            </span>
                          ) : player.isEliminated ? (
                            <span>Eliminated ({formatTime(player.timeSurvived || 0)})</span>
                          ) : (
                            <span className="text-emerald-400">Survived</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Middle: Deflection Bar */}
                    <div className="flex-1 max-w-xs hidden md:flex flex-col justify-center">
                      <div className="flex justify-between text-[10px] text-white/60 mb-1">
                        <span>Deflections</span>
                        <span className={isMvp ? 'font-bold text-amber-300' : 'font-bold text-cyan-300'}>
                          {player.bounces || 0}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{
                            width: `${bouncePercent}%`,
                            backgroundColor: isMvp ? '#FFD700' : player.color,
                            boxShadow: isMvp ? '0 0 8px #FFD700' : `0 0 6px ${player.color}`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Right: Key Stats Columns */}
                    <div className="grid grid-cols-4 gap-2 text-center text-xs shrink-0 self-end sm:self-auto w-full sm:w-auto">
                      <div className="bg-white/5 sm:bg-transparent p-1.5 sm:p-0 rounded-lg">
                        <div className="text-white font-black">
                          {formatTime(player.timeSurvived || (player.isEliminated ? 0 : matchDuration))}
                        </div>
                        <div className="text-[9px] text-white/40 uppercase">Survived</div>
                      </div>
                      <div className="bg-white/5 sm:bg-transparent p-1.5 sm:p-0 rounded-lg">
                        <div className={isMvp ? 'text-amber-300 font-black' : 'text-cyan-400 font-black'}>
                          {player.bounces || 0}
                        </div>
                        <div className="text-[9px] text-white/40 uppercase">Bounces</div>
                      </div>
                      <div className="bg-white/5 sm:bg-transparent p-1.5 sm:p-0 rounded-lg">
                        <div className="text-pink-400 font-black">{player.trapsTriggered || 0}</div>
                        <div className="text-[9px] text-white/40 uppercase">Trap Hits</div>
                      </div>
                      <div
                        className={`p-1.5 sm:p-1 rounded-xl transition-all ${
                          isMvp
                            ? 'bg-amber-400/25 border border-amber-400/60 shadow-[0_0_12px_rgba(251,191,36,0.3)]'
                            : 'bg-white/5 sm:bg-transparent'
                        }`}
                      >
                        <div
                          className={`font-black ${
                            isMvp
                              ? 'text-amber-300 text-sm flex items-center justify-center gap-0.5'
                              : 'text-amber-400'
                          }`}
                        >
                          {isMvp && <Skull className="w-3.5 h-3.5 text-amber-300" />}
                          {player.eliminations || 0}
                        </div>
                        <div className={`text-[9px] uppercase font-bold ${isMvp ? 'text-amber-300' : 'text-white/40'}`}>
                          {isMvp ? 'MVP Kills' : 'Kills'}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 2: Match Highlights & MVP Badges */}
        {activeTab === 'achievements' && (
          <div className="flex-1 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              {/* Match MVP / Apex Executioner Badge */}
              <div className="p-4 rounded-2xl bg-gradient-to-b from-amber-950/50 via-yellow-950/30 to-black border-2 border-amber-400/80 flex flex-col items-center text-center font-mono shadow-[0_0_25px_rgba(251,191,36,0.25)] relative overflow-hidden">
                <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-amber-400 text-black font-black text-[8px] uppercase tracking-wider shadow-sm">
                  ★ MVP
                </div>
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-500 border border-yellow-200 flex items-center justify-center text-black mb-3 shadow-[0_0_20px_rgba(251,191,36,0.7)]">
                  <Trophy className="w-6 h-6 fill-black" />
                </div>
                <span className="text-[10px] text-amber-300 uppercase tracking-widest font-black">MATCH MVP AWARD</span>
                <h4 className="text-base font-black text-white uppercase mt-0.5">Apex Executioner</h4>
                <div className="mt-2 text-xs font-bold text-amber-200 flex items-center gap-1.5">
                  {executionerPlayer ? executionerPlayer.name : 'None'}
                  {executionerPlayer?.id === localPlayer?.id && (
                    <span className="text-[8px] px-1.5 py-0.2 rounded bg-cyan-400 text-black font-black">
                      YOU
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-amber-300 font-bold mt-0.5 flex items-center gap-1">
                  <Skull className="w-3.5 h-3.5 text-amber-400" />
                  {executionerPlayer?.eliminations || 0} Lethal Breaches Delivered
                </div>
                <p className="text-[10px] text-white/60 mt-2">
                  Awarded to the match MVP for delivering the most fatal wall-crushing deflection strikes.
                </p>
              </div>

              {/* Iron Bastion Badge */}
              <div className="p-4 rounded-2xl bg-gradient-to-b from-cyan-950/30 to-black border border-cyan-500/30 flex flex-col items-center text-center font-mono">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-300 mb-3 shadow-[0_0_15px_rgba(0,245,255,0.3)]">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <span className="text-[10px] text-cyan-400 uppercase tracking-widest font-bold">DEFENSIVE SHIELD</span>
                <h4 className="text-base font-black text-white uppercase mt-0.5">Iron Bastion</h4>
                <div className="mt-2 text-xs font-bold text-white/90">
                  {ironBastionPlayer ? ironBastionPlayer.name : 'None'}
                </div>
                <div className="text-[11px] text-cyan-400/90 font-semibold mt-0.5">
                  {ironBastionPlayer?.bounces || 0} Total Deflections
                </div>
                <p className="text-[10px] text-white/50 mt-2">
                  Highest paddle deflection count throughout the entire survival match.
                </p>
              </div>

              {/* Trap Tactician Badge */}
              <div className="p-4 rounded-2xl bg-gradient-to-b from-pink-950/30 to-black border border-pink-500/30 flex flex-col items-center text-center font-mono">
                <div className="w-12 h-12 rounded-2xl bg-pink-500/20 border border-pink-500/40 flex items-center justify-center text-pink-300 mb-3 shadow-[0_0_15px_rgba(255,0,127,0.3)]">
                  <Flame className="w-6 h-6" />
                </div>
                <span className="text-[10px] text-pink-400 uppercase tracking-widest font-bold">CHAOS AGENT</span>
                <h4 className="text-base font-black text-white uppercase mt-0.5">Trap Tactician</h4>
                <div className="mt-2 text-xs font-bold text-white/90">
                  {trapMasterPlayer ? trapMasterPlayer.name : 'None'}
                </div>
                <div className="text-[11px] text-pink-400/90 font-semibold mt-0.5">
                  {trapMasterPlayer?.trapsTriggered || 0} Traps Triggered
                </div>
                <p className="text-[10px] text-white/50 mt-2">
                  Masterminded the most tactical saboteur traps that disrupted the ball trajectory.
                </p>
              </div>
            </div>

            {/* Achievement Milestones list */}
            <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 font-mono">
              <h4 className="text-xs uppercase tracking-wider text-cyan-400 font-bold mb-3 flex items-center gap-1.5">
                <Award className="w-4 h-4" /> Personal Milestones Unlocked
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div
                  className={`p-2.5 rounded-xl border flex items-center gap-3 ${
                    localPlayer?.id === mvpPlayer?.id
                      ? 'bg-amber-950/40 border-amber-400/60 text-amber-200 shadow-[0_0_15px_rgba(251,191,36,0.25)]'
                      : 'bg-white/5 border-white/5 text-white/40'
                  }`}
                >
                  <Trophy className="w-4 h-4 shrink-0 text-amber-400" />
                  <div>
                    <div className="font-bold">Match MVP Honor</div>
                    <div className="text-[10px] opacity-75">Achieve highest eliminations in an 8-player survival battle</div>
                  </div>
                </div>
                <div
                  className={`p-2.5 rounded-xl border flex items-center gap-3 ${
                    localRank === 1 ? 'bg-amber-950/30 border-amber-500/40 text-amber-200' : 'bg-white/5 border-white/5 text-white/40'
                  }`}
                >
                  <Crown className="w-4 h-4 shrink-0" />
                  <div>
                    <div className="font-bold">Victory Protocol: Unlocked</div>
                    <div className="text-[10px] opacity-75">Finish 1st place in an 8-player survival arena</div>
                  </div>
                </div>
                <div
                  className={`p-2.5 rounded-xl border flex items-center gap-3 ${
                    (localPlayer?.bounces || 0) >= 8
                      ? 'bg-cyan-950/30 border-cyan-500/40 text-cyan-200'
                      : 'bg-white/5 border-white/5 text-white/40'
                  }`}
                >
                  <Shield className="w-4 h-4 shrink-0" />
                  <div>
                    <div className="font-bold">Defensive Maestro (8+ Deflections)</div>
                    <div className="text-[10px] opacity-75">Deflect 8 or more supersonic ball strikes</div>
                  </div>
                </div>
                <div
                  className={`p-2.5 rounded-xl border flex items-center gap-3 ${
                    (localPlayer?.trapsPlaced || 0) >= 2
                      ? 'bg-pink-950/30 border-pink-500/40 text-pink-200'
                      : 'bg-white/5 border-white/5 text-white/40'
                  }`}
                >
                  <Zap className="w-4 h-4 shrink-0" />
                  <div>
                    <div className="font-bold">Saboteur Infiltrator (2+ Traps)</div>
                    <div className="text-[10px] opacity-75">Deploy tactical traps as an active saboteur</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Victory Emotes Studio & Taunts */}
        {activeTab === 'emotes' && (
          <div className="flex-1 overflow-y-auto pr-1 flex flex-col items-center justify-center font-mono">
            <div className="w-full max-w-xl p-4 bg-gradient-to-b from-purple-950/20 via-black to-cyan-950/20 border border-white/10 rounded-2xl">
              <div className="flex items-center gap-2 mb-3 text-center justify-center">
                <Crown className="w-5 h-5 text-amber-400" />
                <h3 className="text-sm font-black uppercase text-white tracking-wider">
                  {winner ? `${winner.name}'s Victory Celebrations` : 'Arena Champion Emotes'}
                </h3>
              </div>
              <VictoryEmotes winner={winner} localPlayer={localPlayer} />
            </div>
          </div>
        )}

        {/* Action Buttons Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-white/10 mt-4 font-mono">
          {onBackToCeremony && (
            <button
              id="back-to-ceremony-btn"
              type="button"
              onClick={onBackToCeremony}
              className="w-full sm:w-auto flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold transition-all border border-white/10 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              Victory Podium
            </button>
          )}

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              id="summary-rematch-btn"
              type="button"
              onClick={onRematch}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-gradient-to-r from-cyan-400 to-pink-500 hover:from-cyan-300 hover:to-pink-400 text-black font-black text-xs uppercase italic tracking-wider transition-all shadow-[0_0_20px_rgba(0,243,255,0.4)] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 stroke-[3]" />
              Rematch
            </button>
            <button
              id="summary-lobby-btn"
              type="button"
              onClick={onExitToLobby}
              className="py-3 px-5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs transition-colors border border-white/10 cursor-pointer"
            >
              <LogOut className="w-4 h-4 inline-block mr-1.5" />
              Lobby
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
