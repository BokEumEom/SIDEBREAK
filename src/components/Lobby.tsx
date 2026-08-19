import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Player,
  NEON_COLORS,
  ArenaAestheticId,
  ARENA_AESTHETICS,
  PilotProfile,
  BannerGradientId,
  PilotAvatarId,
} from '../types';
import {
  Users,
  Bot,
  Play,
  Copy,
  Check,
  Shield,
  Zap,
  Sparkles,
  Volume2,
  VolumeX,
  Flame,
  Waves,
  Terminal,
  Sun,
  Snowflake,
  Cpu,
  Crosshair,
  Trophy,
  Activity,
  RotateCcw,
  Globe,
  Swords,
  Layers,
  Award,
  AlertTriangle,
  ShieldAlert,
  AlertOctagon,
  X,
} from 'lucide-react';
import {
  getLifetimeStats,
  resetLifetimeStats,
  LifetimeStats,
  getPilotProfile,
  savePilotProfile,
  getRageQuitPenalty,
  clearRageQuitPenalty,
  RageQuitPenaltyRecord,
} from '../services/storage';
import { LobbyPlayerCard } from './LobbyPlayerCard';
import { GlobalLeaderboard } from './GlobalLeaderboard';
import { PilotProfileModal } from './PilotProfileModal';
import { AchievementsModal } from './AchievementsModal';
import { PilotAvatarIcon } from './PilotAvatarIcon';
import { getAchievementsProgress } from '../services/storage';

interface LobbyProps {
  players: Player[];
  localPlayer: Player;
  onUpdateName: (name: string) => void;
  onUpdateColor: (color: string) => void;
  onUpdateAvatar?: (avatarId: PilotAvatarId) => void;
  onUpdateBanner?: (bannerId: BannerGradientId) => void;
  onAddBot: () => void;
  onRemoveBot: (id: string) => void;
  onFillBots: () => void;
  onStartGame: () => void;
  onQuickMatch?: () => void;
  isHost: boolean;
  roomId: string;
  botDifficulty: 'easy' | 'medium' | 'hard';
  onSetBotDifficulty: (diff: 'easy' | 'medium' | 'hard') => void;
  soundMuted: boolean;
  onToggleSound: () => void;
  arenaAesthetic?: ArenaAestheticId;
  onSelectAesthetic?: (aesthetic: ArenaAestheticId) => void;
}

export const Lobby: React.FC<LobbyProps> = ({
  players,
  localPlayer,
  onUpdateName,
  onUpdateColor,
  onUpdateAvatar,
  onUpdateBanner,
  onAddBot,
  onRemoveBot,
  onFillBots,
  onStartGame,
  onQuickMatch,
  isHost,
  roomId,
  botDifficulty,
  onSetBotDifficulty,
  soundMuted,
  onToggleSound,
  arenaAesthetic = 'cybergrid',
  onSelectAesthetic,
}) => {
  const [activeTab, setActiveTab] = useState<'lobby' | 'global_stats'>('lobby');
  const [copied, setCopied] = useState(false);
  const [lifetimeStats, setLifetimeStats] = useState<LifetimeStats>(getLifetimeStats);
  const [pilotProfile, setPilotProfile] = useState<PilotProfile>(getPilotProfile);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isAchievementsModalOpen, setIsAchievementsModalOpen] = useState(false);
  const [achievementsProgress, setAchievementsProgress] = useState(() => getAchievementsProgress(getLifetimeStats()));
  const [rageQuitPenalty, setRageQuitPenalty] = useState<RageQuitPenaltyRecord | null>(getRageQuitPenalty);

  useEffect(() => {
    const handleStatsUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<LifetimeStats>;
      const stats = customEvent.detail || getLifetimeStats();
      setLifetimeStats(stats);
      setAchievementsProgress(getAchievementsProgress(stats));
    };

    const handleProfileUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<PilotProfile>;
      const prof = customEvent.detail || getPilotProfile();
      setPilotProfile(prof);
    };

    const handleAchievementsUpdate = () => {
      const stats = getLifetimeStats();
      setLifetimeStats(stats);
      setAchievementsProgress(getAchievementsProgress(stats));
    };

    const handlePenaltyUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<RageQuitPenaltyRecord>;
      setRageQuitPenalty(customEvent.detail || getRageQuitPenalty());
    };

    const handlePenaltyCleared = () => {
      setRageQuitPenalty(null);
    };

    window.addEventListener('side_break_stats_updated', handleStatsUpdate);
    window.addEventListener('side_break_profile_updated', handleProfileUpdate);
    window.addEventListener('side_break_achievements_updated', handleAchievementsUpdate);
    window.addEventListener('side_break_rage_quit_penalty', handlePenaltyUpdate);
    window.addEventListener('side_break_rage_quit_penalty_cleared', handlePenaltyCleared);
    window.addEventListener('side_out_stats_updated', handleStatsUpdate);
    window.addEventListener('side_out_profile_updated', handleProfileUpdate);
    window.addEventListener('side_out_achievements_updated', handleAchievementsUpdate);
    window.addEventListener('side_out_rage_quit_penalty', handlePenaltyUpdate);
    window.addEventListener('side_out_rage_quit_penalty_cleared', handlePenaltyCleared);
    window.addEventListener('storage', handleStatsUpdate);
    return () => {
      window.removeEventListener('side_break_stats_updated', handleStatsUpdate);
      window.removeEventListener('side_break_profile_updated', handleProfileUpdate);
      window.removeEventListener('side_break_achievements_updated', handleAchievementsUpdate);
      window.removeEventListener('side_break_rage_quit_penalty', handlePenaltyUpdate);
      window.removeEventListener('side_break_rage_quit_penalty_cleared', handlePenaltyCleared);
      window.removeEventListener('side_out_stats_updated', handleStatsUpdate);
      window.removeEventListener('side_out_profile_updated', handleProfileUpdate);
      window.removeEventListener('side_out_achievements_updated', handleAchievementsUpdate);
      window.removeEventListener('side_out_rage_quit_penalty', handlePenaltyUpdate);
      window.removeEventListener('side_out_rage_quit_penalty_cleared', handlePenaltyCleared);
      window.removeEventListener('storage', handleStatsUpdate);
    };
  }, []);

  const copyRoomLink = () => {
    const url = `${window.location.origin}?room=${roomId}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveProfileChanges = (changes: Partial<PilotProfile>) => {
    const updated = savePilotProfile(changes);
    setPilotProfile(updated);
    if (changes.pilotName !== undefined) onUpdateName(updated.pilotName);
    if (changes.neonColor !== undefined) onUpdateColor(updated.neonColor);
    if (changes.avatarId !== undefined && onUpdateAvatar) onUpdateAvatar(updated.avatarId);
    if (changes.bannerId !== undefined && onUpdateBanner) onUpdateBanner(updated.bannerId);
  };

  const handleUpdateBannerChoice = (bannerId: BannerGradientId) => {
    handleSaveProfileChanges({ bannerId });
  };

  const ALL_THEMES: ArenaAestheticId[] = [
    'cybergrid',
    'synthwave',
    'supernova',
    'volcanic',
    'frozen',
    'abyssal',
    'glitch',
  ];

  const getThemeIcon = (id: ArenaAestheticId) => {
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
      id="lobby-screen"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 350, damping: 28 }}
      className="relative z-20 flex flex-col items-center justify-start min-h-full py-4 sm:py-6 px-3 sm:px-6 pb-28 sm:pb-12 max-w-6xl mx-auto text-[#e0e0e0] font-sans"
    >
      {/* Top Header with Sound & Room ID */}
      <div className="w-full flex items-center justify-between mb-3 text-xs font-mono">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-400 font-bold tracking-widest uppercase text-[10px]">
            SESSION: {roomId.toUpperCase()}
          </span>
        </div>

        <button
          id="lobby-sound-toggle-btn"
          type="button"
          onClick={onToggleSound}
          className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/60 border border-white/10 hover:border-cyan-400 text-white/70 hover:text-white transition-colors cursor-pointer"
        >
          {soundMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-400" />}
          <span>{soundMuted ? 'Audio Muted' : 'Audio Active'}</span>
        </button>
      </div>

      {/* Main Title Logo */}
      <div className="text-center mb-4 sm:mb-6">
        <h1 className="text-4xl sm:text-6xl font-black italic tracking-tighter text-white uppercase leading-none drop-shadow-[0_0_30px_rgba(0,243,255,0.4)]">
          Side <span className="text-cyan-400">Break</span>
        </h1>
        <p className="text-white/60 text-xs sm:text-sm max-w-lg mx-auto mt-1 font-mono tracking-wide">
          8-PLAYER SURVIVAL PONG • DEFEND YOUR WALL • DEPLOY TRAVELLING SABOTAGE
        </p>
      </div>

      {/* Rage Quit Penalty Active Deterrent Banner */}
      <AnimatePresence>
        {rageQuitPenalty && (
          <motion.div
            id="lobby-rage-quit-penalty-banner"
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 350, damping: 25 }}
            className="w-full max-w-4xl mx-auto mb-6 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-rose-950/90 via-black/95 to-rose-950/90 border-2 border-rose-500 shadow-[0_0_35px_rgba(244,63,94,0.4)] backdrop-blur-xl relative overflow-hidden"
          >
            {/* Animated Red Hazard Glow Background Line */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-rose-500 via-amber-400 to-rose-500 animate-pulse" />

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="p-3 rounded-2xl bg-rose-500/20 border border-rose-500/50 text-rose-400 shrink-0 shadow-[0_0_15px_rgba(244,63,94,0.5)]">
                  <ShieldAlert className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded-md bg-rose-500 text-black text-[10px] font-black font-mono uppercase tracking-widest">
                      DETERRENT PROTOCOL
                    </span>
                    <h3 className="text-base sm:text-lg font-black italic tracking-wide text-rose-300 uppercase font-mono">
                      Rage Quit Penalty Applied
                    </h3>
                  </div>
                  <p className="text-white/80 text-xs sm:text-sm font-mono mt-1 leading-relaxed">
                    {rageQuitPenalty.message}
                  </p>

                  {/* Telemetry Pills */}
                  <div className="flex items-center gap-2 sm:gap-3 mt-2.5 flex-wrap">
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/60 border border-rose-500/30 text-xs font-mono">
                      <Flame className="w-3.5 h-3.5 text-rose-400 opacity-70" />
                      <span className="text-white/60">Streak Reset:</span>
                      <span className="font-bold text-rose-400 line-through">
                        {rageQuitPenalty.forfeitedStreak}🔥
                      </span>
                      <span className="text-white/40">➔</span>
                      <span className="font-bold text-white bg-rose-500/30 px-1.5 py-0.2 rounded text-[11px]">
                        0🔥 STREAK
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/60 border border-white/10 text-xs font-mono text-white/70">
                      <AlertOctagon className="w-3.5 h-3.5 text-amber-400" />
                      <span>Desertions Logged:</span>
                      <span className="font-bold text-amber-400">{rageQuitPenalty.totalDesertions}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dismiss / Acknowledge Action */}
              <button
                id="dismiss-rage-quit-penalty-btn"
                type="button"
                onClick={() => {
                  clearRageQuitPenalty();
                  setRageQuitPenalty(null);
                }}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/40 border border-rose-500/60 hover:border-rose-400 text-rose-200 hover:text-white font-mono text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 shadow-lg shrink-0"
              >
                <span>Acknowledge Penalty</span>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Primary Navigation Tabs: Mobile-First Single-Row Grid */}
      <div
        id="lobby-nav-tabs"
        className="w-full max-w-2xl grid grid-cols-3 gap-1 sm:gap-2 p-1 sm:p-1.5 rounded-2xl bg-black/85 backdrop-blur-xl border border-white/15 mb-6 shadow-2xl"
      >
        <button
          id="tab-battle-lobby"
          type="button"
          onClick={() => setActiveTab('lobby')}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 sm:py-2.5 rounded-xl font-mono text-[11px] xs:text-xs sm:text-sm font-bold uppercase transition-all cursor-pointer whitespace-nowrap min-w-0 ${
            activeTab === 'lobby'
              ? 'bg-cyan-500/25 border border-cyan-400 text-cyan-300 shadow-[0_0_15px_rgba(0,245,255,0.3)]'
              : 'text-white/60 hover:text-white hover:bg-white/5 border border-transparent'
          }`}
        >
          <Swords className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400 shrink-0" />
          <span className="truncate">Arena <span className="text-[10px] opacity-75 font-normal">({players.length}/8)</span></span>
        </button>

        <button
          id="tab-global-stats"
          type="button"
          onClick={() => setActiveTab('global_stats')}
          className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 sm:py-2.5 rounded-xl font-mono text-[11px] xs:text-xs sm:text-sm font-bold uppercase transition-all cursor-pointer whitespace-nowrap min-w-0 ${
            activeTab === 'global_stats'
              ? 'bg-amber-500/25 border border-amber-400 text-amber-300 shadow-[0_0_15px_rgba(255,184,0,0.3)]'
              : 'text-white/60 hover:text-white hover:bg-white/5 border border-transparent'
          }`}
        >
          <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
          <span className="truncate">Leaderboard</span>
          <span className="hidden md:inline-block px-1.5 py-0.2 rounded bg-amber-400 text-black text-[9px] font-black uppercase shrink-0">
            LIVE
          </span>
        </button>

        <button
          id="tab-achievements-btn"
          type="button"
          onClick={() => setIsAchievementsModalOpen(true)}
          className="flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 sm:py-2.5 rounded-xl font-mono text-[11px] xs:text-xs sm:text-sm font-bold uppercase transition-all cursor-pointer text-white/70 hover:text-white hover:bg-white/10 border border-white/10 hover:border-amber-400/50 group whitespace-nowrap min-w-0"
          title="View Milestones & Earned Badges"
        >
          <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 group-hover:scale-110 transition-transform shrink-0" />
          <span className="truncate">Achievements</span>
          <span className="hidden xs:inline-block px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 text-[9px] sm:text-[10px] font-bold border border-amber-500/40 shrink-0">
            {achievementsProgress.filter((a) => a.unlocked).length}/{achievementsProgress.length}
          </span>
        </button>
      </div>

      {/* Tab Content 1: Active Battle Lobby */}
      {activeTab === 'lobby' && (
        <motion.div
          key="tab-view-lobby"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6"
        >
          {/* Left Column: Player Card with Customizable Banner & Arena Settings */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* Customizable Player Profile Card Component */}
            <LobbyPlayerCard
              player={localPlayer}
              profile={pilotProfile}
              lifetimeStats={lifetimeStats}
              onUpdateName={(val) => {
                onUpdateName(val);
                handleSaveProfileChanges({ pilotName: val });
              }}
              onUpdateColor={(val) => {
                onUpdateColor(val);
                handleSaveProfileChanges({ neonColor: val });
              }}
              onUpdateBanner={handleUpdateBannerChoice}
              onOpenAvatarModal={() => setIsProfileModalOpen(true)}
              onOpenAchievements={() => setIsAchievementsModalOpen(true)}
            />

            {/* Room Sharing Link */}
            <div className="bg-black/60 backdrop-blur-xl p-3.5 rounded-2xl border border-white/10">
              <button
                id="copy-room-link-btn"
                type="button"
                onClick={copyRoomLink}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-cyan-400 text-white/80 hover:text-white text-xs font-mono transition-all cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-cyan-400" />}
                {copied ? 'Invite URL Copied to Clipboard!' : 'Copy Multiplayer Invite URL'}
              </button>
            </div>

            {/* Arena Atmosphere Environment Selector */}
            <div className="bg-black/60 backdrop-blur-xl p-4 rounded-2xl border border-white/10">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="text-[10px] uppercase font-bold tracking-widest font-mono text-cyan-400">
                    Arena Atmosphere
                  </span>
                </div>
                <span className="text-[9px] font-mono text-white/40">7 Reactive Realms</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono">
                {ALL_THEMES.map((themeId) => {
                  const themeData = ARENA_AESTHETICS[themeId];
                  const isSelected = arenaAesthetic === themeId;
                  return (
                    <button
                      key={themeId}
                      type="button"
                      onClick={() => onSelectAesthetic?.(themeId)}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-xl border text-[11px] font-bold transition-all text-left cursor-pointer ${
                        isSelected
                          ? 'bg-white/15 border-cyan-400 text-white shadow-[0_0_10px_rgba(0,243,255,0.2)]'
                          : 'bg-white/5 border-white/10 text-white/60 hover:text-white hover:bg-white/10'
                      }`}
                      title={themeData.subtitle}
                    >
                      {getThemeIcon(themeId)}
                      <span className="truncate">{themeData.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Saboteur Traps Showcase */}
            <div className="bg-black/60 backdrop-blur-xl p-4 rounded-2xl border border-white/10">
              <div className="flex items-center gap-1.5 mb-2">
                <Crosshair className="w-3.5 h-3.5 text-pink-400" />
                <span className="text-[10px] uppercase font-bold tracking-widest font-mono text-pink-400">
                  Saboteur Traps Arsenal
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center font-mono">
                <div className="bg-white/5 p-2 rounded-xl border border-cyan-500/30">
                  <div className="text-cyan-400 font-bold text-xs">Peg Bumper</div>
                  <div className="text-[9px] text-white/40">Deflection</div>
                </div>
                <div className="bg-white/5 p-2 rounded-xl border border-purple-500/30">
                  <div className="text-purple-400 font-bold text-xs">Gravity Well</div>
                  <div className="text-[9px] text-white/40">Trajectory Pull</div>
                </div>
                <div className="bg-white/5 p-2 rounded-xl border border-pink-500/30">
                  <div className="text-pink-400 font-bold text-xs">Spinner</div>
                  <div className="text-[9px] text-white/40">Angular Spin</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: 8-Player Arena Roster & Launch */}
          <div className="lg:col-span-7 flex flex-col justify-between bg-black/80 backdrop-blur-xl p-5 sm:p-6 rounded-3xl border border-white/10 neon-border shadow-2xl">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-cyan-400" />
                  <h2 className="text-base font-bold text-white font-mono tracking-wide">
                    ARENA ROSTER ({players.length} / 8 PILOTS)
                  </h2>
                </div>

                {isHost && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-white/40 font-mono">BOT AI:</span>
                    <select
                      value={botDifficulty}
                      onChange={(e) => onSetBotDifficulty(e.target.value as any)}
                      className="bg-black/80 border border-white/15 text-xs rounded-lg px-2 py-1 text-white font-mono focus:outline-none focus:border-cyan-400"
                    >
                      <option value="easy">Cadet (Easy)</option>
                      <option value="medium">Ace (Medium)</option>
                      <option value="hard">Cyber God (Hard)</option>
                    </select>
                  </div>
                )}
              </div>

              {/* 8-Player Roster Grid with Avatar Icons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
                {Array.from({ length: 8 }).map((_, idx) => {
                  const player = players[idx];
                  return (
                    <div
                      key={idx}
                      className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                        player
                          ? 'bg-white/5 border-white/15 shadow-sm'
                          : 'bg-black/40 border-dashed border-white/10 text-white/30'
                      }`}
                    >
                      {player ? (
                        <div className="flex items-center gap-2.5 overflow-hidden">
                          <PilotAvatarIcon
                            avatarId={player.avatarId || (player.isMe ? pilotProfile.avatarId : 'quantum_atom')}
                            isBot={player.isBot}
                            color={player.color}
                            size="sm"
                            showGlow={true}
                          />

                          <div className="flex flex-col truncate font-mono">
                            <span className="text-xs sm:text-sm font-bold text-white truncate">
                              {player.name} {player.isMe && <span className="text-cyan-400 text-xs">(YOU)</span>}
                            </span>
                            <span className="text-[10px] text-white/40">
                              {player.isBot
                                ? `🤖 Bot [${player.botDifficulty || 'medium'}]`
                                : player.isHost
                                ? '👑 Host Pilot'
                                : '⚡ Pilot'}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-xs font-mono text-white/30">
                          <Shield className="w-3.5 h-3.5" /> Wall #{idx + 1} (Empty)
                        </div>
                      )}

                      {player && player.isBot && isHost && (
                        <button
                          type="button"
                          onClick={() => onRemoveBot(player.id)}
                          className="text-xs font-mono text-rose-400 hover:text-rose-300 px-2 py-1 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 transition-colors cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Quick Bot Controls */}
              {isHost && (
                <div className="flex flex-wrap gap-2 mb-4 font-mono">
                  <button
                    id="add-bot-btn"
                    type="button"
                    onClick={onAddBot}
                    disabled={players.length >= 8}
                    className="flex-1 min-w-[100px] flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none text-xs font-bold text-white/90 transition-colors border border-white/10 cursor-pointer"
                  >
                    <Bot className="w-3.5 h-3.5 text-cyan-400" /> + Add 1 Bot
                  </button>
                  <button
                    id="fill-bots-btn"
                    type="button"
                    onClick={onFillBots}
                    disabled={players.length >= 8}
                    className="flex-1 min-w-[110px] flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-cyan-950/40 hover:bg-cyan-900/50 disabled:opacity-30 disabled:pointer-events-none text-xs font-bold text-cyan-300 transition-colors border border-cyan-500/40 cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5 text-cyan-400" /> Auto Fill (8)
                  </button>
                  <button
                    id="quick-match-pill-btn"
                    type="button"
                    onClick={onQuickMatch || onStartGame}
                    className="flex-1 min-w-[130px] flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-xs font-bold text-amber-300 transition-all border border-amber-500/50 shadow-[0_0_12px_rgba(245,158,11,0.25)] cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400" /> Instant Quick Match
                  </button>
                </div>
              )}
            </div>

            {/* Launch Arena Button & Quick Match Master Action */}
            <div className="pt-3 border-t border-white/10 flex flex-col gap-2.5">
              <button
                id="quick-match-btn"
                type="button"
                onClick={onQuickMatch || onStartGame}
                className="w-full flex items-center justify-center gap-3 py-3.5 px-5 sm:px-6 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 hover:from-amber-300 hover:via-orange-400 hover:to-rose-400 text-black font-black text-sm sm:text-base italic tracking-wider uppercase transition-all shadow-[0_0_25px_rgba(255,170,0,0.4)] hover:shadow-[0_0_35px_rgba(255,100,0,0.6)] cursor-pointer active:scale-[0.99]"
              >
                <Zap className="w-5 h-5 fill-current text-black" />
                <span>QUICK MATCH (VS 7 AI BOTS • RANDOM REALM)</span>
              </button>

              <button
                id="start-battle-btn"
                type="button"
                onClick={onStartGame}
                disabled={players.length < 1}
                className="w-full flex items-center justify-center gap-3 py-3 sm:py-3.5 px-5 sm:px-6 rounded-2xl bg-gradient-to-r from-cyan-400 via-pink-500 to-purple-500 hover:from-cyan-300 hover:via-pink-400 hover:to-purple-400 disabled:opacity-30 disabled:pointer-events-none text-black font-black text-sm sm:text-base italic tracking-wider uppercase transition-all shadow-[0_0_25px_rgba(0,243,255,0.3)] hover:shadow-[0_0_35px_rgba(255,0,127,0.5)] cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                {players.length >= 8
                  ? 'DEPLOY CURRENT ROSTER (8 PILOTS)'
                  : `DEPLOY CURRENT ROSTER (${players.length} PILOT${players.length > 1 ? 'S' : ''} + ${8 - players.length} BOTS)`}
              </button>
              <div className="text-[11px] text-center text-white/50 font-mono">
                ⚡ Quick Match instantly initiates an 8-player battle with 7 bots & a randomized arena!
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Tab Content 2: Global Stats & Leaderboard */}
      {activeTab === 'global_stats' && (
        <motion.div
          key="tab-view-global-stats"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="w-full"
        >
          <GlobalLeaderboard />
        </motion.div>
      )}

      {/* Persistent Pilot Profile Customizer Modal */}
      <PilotProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        profile={pilotProfile}
        onSaveProfile={handleSaveProfileChanges}
        localPlayer={localPlayer}
      />

      {/* Achievements & Milestones Overlay Modal */}
      <AchievementsModal
        isOpen={isAchievementsModalOpen}
        onClose={() => setIsAchievementsModalOpen(false)}
        lifetimeStats={lifetimeStats}
        pilotProfile={pilotProfile}
      />

      {/* Floating Sticky Mobile Launch Bar */}
      {activeTab === 'lobby' && (
        <div className="sm:hidden fixed bottom-0 left-0 right-0 p-2.5 bg-black/95 backdrop-blur-2xl border-t border-white/15 z-40 flex items-center gap-2">
          <button
            id="mobile-quick-match-btn"
            type="button"
            onClick={onQuickMatch || onStartGame}
            className="flex-1 flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-black font-black text-xs uppercase italic tracking-wider shadow-[0_0_20px_rgba(255,170,0,0.4)] active:scale-95 transition-all cursor-pointer"
          >
            <Zap className="w-4 h-4 fill-current" />
            QUICK MATCH
          </button>
          <button
            id="mobile-start-battle-btn"
            type="button"
            onClick={onStartGame}
            disabled={players.length < 1}
            className="flex-1 flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl bg-gradient-to-r from-cyan-400 via-pink-500 to-purple-500 text-black font-black text-xs uppercase italic tracking-wider shadow-[0_0_20px_rgba(0,243,255,0.4)] active:scale-95 transition-all cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            PLAY ({players.length}/8)
          </button>
        </div>
      )}
    </motion.div>
  );
};
