import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Player,
  PilotProfile,
  PilotAvatarId,
  BannerGradientId,
  BANNER_GRADIENTS,
  NEON_COLORS,
  PILOT_AVATARS,
  ACHIEVEMENTS_CONFIG,
  AchievementId,
} from '../types';
import { PilotAvatarIcon } from './PilotAvatarIcon';
import {
  User,
  Sparkles,
  Palette,
  Check,
  Trophy,
  Shield,
  Zap,
  Activity,
  Edit3,
  Flame,
  ChevronDown,
  Layers,
  Award,
  Lock,
  ChevronRight,
  Crosshair,
  Swords,
  Skull,
  Crown,
  Clock,
  Globe,
} from 'lucide-react';
import {
  LifetimeStats,
  getAchievementsProgress,
  getUnlockedAchievements,
} from '../services/storage';

interface LobbyPlayerCardProps {
  player: Player;
  profile: PilotProfile;
  lifetimeStats: LifetimeStats;
  onUpdateName: (name: string) => void;
  onUpdateColor: (color: string) => void;
  onUpdateBanner: (bannerId: BannerGradientId) => void;
  onOpenAvatarModal: () => void;
  onOpenAchievements?: () => void;
}

export const LobbyPlayerCard: React.FC<LobbyPlayerCardProps> = ({
  player,
  profile,
  lifetimeStats,
  onUpdateName,
  onUpdateColor,
  onUpdateBanner,
  onOpenAvatarModal,
  onOpenAchievements,
}) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(player.name);
  const [showBannerPicker, setShowBannerPicker] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const handleUpdate = () => setRefreshKey((k) => k + 1);
    window.addEventListener('side_out_achievements_updated', handleUpdate);
    window.addEventListener('side_out_stats_updated', handleUpdate);
    return () => {
      window.removeEventListener('side_out_achievements_updated', handleUpdate);
      window.removeEventListener('side_out_stats_updated', handleUpdate);
    };
  }, []);

  const achievements = useMemo(() => {
    return getAchievementsProgress(lifetimeStats);
  }, [lifetimeStats, refreshKey]);

  const currentBannerId = (profile.bannerId || 'cyber_cyan') as BannerGradientId;
  const bannerConfig = BANNER_GRADIENTS[currentBannerId] || BANNER_GRADIENTS.cyber_cyan;
  const avatarConfig = PILOT_AVATARS[profile.avatarId] || PILOT_AVATARS.quantum_atom;

  // Calculate division
  const getDivisionInfo = () => {
    const elims = lifetimeStats.totalEliminations;
    if (elims >= 1000) return { name: 'Apex Grandmaster', color: '#FFB800', rank: 'Tier I' };
    if (elims >= 500) return { name: 'Cyber Master', color: '#BD00FF', rank: 'Tier II' };
    if (elims >= 200) return { name: 'Diamond Vanguard', color: '#00F5FF', rank: 'Tier III' };
    if (elims >= 50) return { name: 'Platinum Striker', color: '#39FF14', rank: 'Tier IV' };
    return { name: 'Gold Pilot', color: '#94A3B8', rank: 'Tier V' };
  };

  const division = getDivisionInfo();
  const winRate = lifetimeStats.matchesPlayed > 0
    ? Math.round((lifetimeStats.victories / lifetimeStats.matchesPlayed) * 1000) / 10
    : 0;

  const unlockedBadges = achievements.filter((a) => a.unlocked);
  const totalBadgesCount = Object.keys(ACHIEVEMENTS_CONFIG).length;

  const renderBadgeIcon = (iconName: string, color: string, className = 'w-3.5 h-3.5') => {
    switch (iconName) {
      case 'Activity':
        return <Activity className={className} style={{ color }} />;
      case 'Shield':
        return <Shield className={className} style={{ color }} />;
      case 'Flame':
        return <Flame className={className} style={{ color }} />;
      case 'Zap':
        return <Zap className={className} style={{ color }} />;
      case 'Crosshair':
        return <Crosshair className={className} style={{ color }} />;
      case 'Swords':
        return <Swords className={className} style={{ color }} />;
      case 'Trophy':
        return <Trophy className={className} style={{ color }} />;
      case 'Skull':
        return <Skull className={className} style={{ color }} />;
      case 'Crown':
        return <Crown className={className} style={{ color }} />;
      case 'Sparkles':
        return <Sparkles className={className} style={{ color }} />;
      case 'Award':
        return <Award className={className} style={{ color }} />;
      case 'Clock':
        return <Clock className={className} style={{ color }} />;
      case 'Globe':
        return <Globe className={className} style={{ color }} />;
      default:
        return <Award className={className} style={{ color }} />;
    }
  };

  const handleSaveName = () => {
    const clean = nameInput.trim() || 'CyberPilot';
    onUpdateName(clean.slice(0, 14));
    setIsEditingName(false);
  };

  return (
    <div
      id="lobby-pilot-card-container"
      className="relative w-full rounded-3xl border overflow-hidden transition-all duration-300 shadow-2xl"
      style={{
        background: '#0a0d14',
        borderColor: bannerConfig.borderHex,
        boxShadow: `0 0 35px ${bannerConfig.glowColor}`,
      }}
    >
      {/* Dynamic Customizable Banner Background Header */}
      <div
        id="lobby-card-banner-header"
        className="relative h-28 sm:h-32 w-full p-4 flex flex-col justify-between overflow-hidden transition-all duration-500"
        style={{
          background: bannerConfig.gradientCss,
        }}
      >
        {/* Subtle Cyber Grid & Particle Lines overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none opacity-40" />

        {/* Top bar over banner: Division Badge, Win Streak Badge & Banner Selector Button */}
        <div className="relative z-10 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <div
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border text-[11px] font-mono font-bold tracking-wide"
              style={{
                borderColor: `${division.color}60`,
                color: division.color,
              }}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>{division.name}</span>
              <span className="text-white/40 text-[9px]">({division.rank})</span>
            </div>

            {/* Win Streak Badge */}
            <div
              id="lobby-player-win-streak-badge"
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full backdrop-blur-md border font-mono text-[11px] font-bold tracking-wide transition-all shadow-md ${
                (lifetimeStats.winStreak || 0) > 0
                  ? 'bg-gradient-to-r from-orange-950/80 via-amber-900/60 to-orange-950/80 border-amber-400 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.5)]'
                  : 'bg-black/60 border-white/10 text-white/50'
              }`}
            >
              <Flame
                className={`w-3.5 h-3.5 ${
                  (lifetimeStats.winStreak || 0) > 0
                    ? 'text-amber-400 fill-amber-400 animate-pulse drop-shadow-[0_0_6px_rgba(251,191,36,0.8)]'
                    : 'text-white/30'
                }`}
              />
              <span className="font-mono">
                {(lifetimeStats.winStreak || 0) > 0
                  ? `${lifetimeStats.winStreak} WIN STREAK`
                  : '0 WIN STREAK'}
              </span>
              {(lifetimeStats.bestWinStreak || 0) > 1 && (
                <span className="text-[9px] text-amber-400/75 font-normal ml-0.5">
                  (Best: {lifetimeStats.bestWinStreak})
                </span>
              )}
            </div>
          </div>

          {/* Banner Theme Switcher Trigger */}
          <button
            id="toggle-banner-picker-btn"
            type="button"
            onClick={() => setShowBannerPicker(!showBannerPicker)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/60 hover:bg-black/90 backdrop-blur-md border border-white/20 hover:border-white/50 text-white/90 text-xs font-mono transition-all cursor-pointer shadow-md"
            title="Customize Card Background Gradient"
          >
            <Palette className="w-3.5 h-3.5" style={{ color: bannerConfig.accentHex }} />
            <span className="hidden sm:inline">Banner Gradient:</span>
            <span className="font-bold text-white text-[11px]">{bannerConfig.name.split(' ')[0]}</span>
            <ChevronDown className={`w-3 h-3 transition-transform ${showBannerPicker ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Bottom Banner Accent Line */}
        <div
          className="absolute bottom-0 left-0 right-0 h-[2px] opacity-75"
          style={{ backgroundColor: bannerConfig.accentHex }}
        />
      </div>

      {/* Expandable Banner Gradient Palette Selector */}
      <AnimatePresence>
        {showBannerPicker && (
          <motion.div
            id="banner-gradient-picker-drawer"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-b border-white/10 bg-black/90 backdrop-blur-xl p-4 overflow-hidden"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-white/70 uppercase">
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                <span>Select Card Banner Gradient</span>
              </div>
              <span className="text-[10px] font-mono text-white/40">10 High-Tech Colorways</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
              {Object.values(BANNER_GRADIENTS).map((bg) => {
                const isSelected = currentBannerId === bg.id;
                return (
                  <button
                    key={bg.id}
                    id={`banner-choice-btn-${bg.id}`}
                    type="button"
                    onClick={() => {
                      onUpdateBanner(bg.id);
                    }}
                    className={`relative p-2 rounded-xl border text-left flex flex-col justify-between h-14 transition-all cursor-pointer overflow-hidden ${
                      isSelected
                        ? 'border-white scale-102 shadow-[0_0_15px_' + bg.accentHex + ']'
                        : 'border-white/10 hover:border-white/30 opacity-80 hover:opacity-100'
                    }`}
                    style={{
                      background: bg.gradientCss,
                    }}
                  >
                    <div className="flex items-center justify-between w-full relative z-10">
                      <span className="text-[10px] font-mono font-bold text-white drop-shadow truncate">
                        {bg.name}
                      </span>
                      {isSelected && <Check className="w-3 h-3 text-white stroke-[3]" />}
                    </div>
                    <div
                      className="w-full h-1 rounded-full relative z-10"
                      style={{ backgroundColor: bg.accentHex }}
                    />
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Card Body (Avatar, Name, Quick Controls & Stats) */}
      <div className="p-4 sm:p-5 relative">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 -mt-10 sm:-mt-12 mb-4">
          {/* Avatar Icon with Click-to-Customize */}
          <div className="flex items-center gap-3.5">
            <button
              id="lobby-card-avatar-btn"
              type="button"
              onClick={onOpenAvatarModal}
              className="relative group cursor-pointer"
              title="Click to change Pilot Avatar Icon"
            >
              <div
                className="p-1 rounded-2xl bg-black border-2 transition-transform group-hover:scale-105"
                style={{ borderColor: player.color }}
              >
                <PilotAvatarIcon
                  avatarId={profile.avatarId}
                  color={player.color}
                  size="xl"
                  showGlow={true}
                />
              </div>
              <div
                className="absolute -bottom-1 -right-1 p-1 rounded-full bg-black border text-cyan-400 group-hover:bg-cyan-400 group-hover:text-black transition-colors"
                style={{ borderColor: player.color }}
              >
                <Edit3 className="w-2.5 h-2.5" />
              </div>
            </button>

            {/* Pilot Call-Sign & Tagline */}
            <div>
              {isEditingName ? (
                <div className="flex items-center gap-1.5">
                  <input
                    id="lobby-card-name-input"
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                    maxLength={14}
                    autoFocus
                    className="bg-black/80 border border-cyan-400 rounded-lg px-2.5 py-1 text-white font-mono font-bold text-base focus:outline-none w-36"
                  />
                  <button
                    type="button"
                    onClick={handleSaveName}
                    className="p-1.5 rounded-lg bg-cyan-400 text-black font-bold hover:bg-cyan-300"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 group">
                  <h3
                    className="text-xl sm:text-2xl font-black italic tracking-tight text-white uppercase font-mono cursor-pointer hover:text-cyan-300 transition-colors"
                    onClick={() => setIsEditingName(true)}
                    title="Click to rename call-sign"
                  >
                    {player.name}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsEditingName(true)}
                    className="opacity-0 group-hover:opacity-100 text-white/40 hover:text-cyan-400 transition-opacity"
                    title="Edit Name"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[11px] font-mono text-white/50">{avatarConfig.name}</span>
                <span className="text-white/20">•</span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/5 text-cyan-300 border border-white/10">
                  {avatarConfig.category.toUpperCase()}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Avatar Dossier Button */}
          <button
            id="open-full-profile-dossier-btn"
            type="button"
            onClick={onOpenAvatarModal}
            className="w-full sm:w-auto px-4 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 hover:border-cyan-400 text-white text-xs font-mono font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm hover:scale-102"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Customize Avatar & Emotes</span>
          </button>
        </div>

        {/* Neon Signature Color Swatches Bar */}
        <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
          <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-white/50">
            NEON SIGNATURE COLOR
          </label>
          <div className="flex items-center gap-1.5 flex-wrap">
            {NEON_COLORS.map((nc) => {
              const isSelected = player.color === nc.hex;
              return (
                <button
                  key={nc.hex}
                  id={`lobby-color-btn-${nc.name.replace(/\s+/g, '-').toLowerCase()}`}
                  type="button"
                  onClick={() => onUpdateColor(nc.hex)}
                  className={`w-6 h-6 rounded-lg flex items-center justify-center border-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-white scale-110 shadow-[0_0_12px_' + nc.hex + ']'
                      : 'border-transparent opacity-75 hover:opacity-100 hover:scale-105'
                  }`}
                  style={{ backgroundColor: nc.hex }}
                  title={nc.name}
                >
                  {isSelected && <Check className="w-3 h-3 text-black stroke-[3]" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Lifetime Telemetry Quick Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-4 pt-3 border-t border-white/10 text-center font-mono">
          <div className="bg-black/40 p-2 rounded-xl border border-white/5">
            <span className="text-[9px] text-white/40 block uppercase">Eliminations</span>
            <span className="text-base font-black text-rose-400">{lifetimeStats.totalEliminations}</span>
          </div>
          <div className="bg-black/40 p-2 rounded-xl border border-white/5">
            <span className="text-[9px] text-white/40 block uppercase">Victories</span>
            <span className="text-base font-black text-amber-400">{lifetimeStats.victories}</span>
          </div>
          <div className="bg-black/40 p-2 rounded-xl border border-white/5 relative overflow-hidden">
            <span className="text-[9px] text-white/40 block uppercase">Win Streak</span>
            <span className={`text-base font-black flex items-center justify-center gap-1 ${
              (lifetimeStats.winStreak || 0) > 0 ? 'text-amber-400' : 'text-white/60'
            }`}>
              <Flame className={`w-3.5 h-3.5 ${
                (lifetimeStats.winStreak || 0) > 0 ? 'fill-amber-400 text-amber-400 animate-pulse' : 'text-white/30'
              }`} />
              {lifetimeStats.winStreak || 0}
            </span>
          </div>
          <div className="bg-black/40 p-2 rounded-xl border border-white/5">
            <span className="text-[9px] text-white/40 block uppercase">Win Rate</span>
            <span className="text-base font-black text-cyan-400">{winRate}%</span>
          </div>
          <div className="bg-black/40 p-2 rounded-xl border border-white/5">
            <span className="text-[9px] text-white/40 block uppercase">Bounces</span>
            <span className="text-base font-black text-emerald-400">{lifetimeStats.bounces}</span>
          </div>
        </div>

        {/* Earned Badges & Milestones Showcase Deck */}
        <div
          id="lobby-card-badges-showcase"
          className="mt-3 pt-3 border-t border-white/10 flex flex-col gap-2"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-white/70">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>Earned Badges & Milestones</span>
              <span className="px-1.5 py-0.2 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[9px]">
                {unlockedBadges.length} / {totalBadgesCount}
              </span>
            </div>

            {onOpenAchievements && (
              <button
                id="view-all-achievements-btn"
                type="button"
                onClick={onOpenAchievements}
                className="flex items-center gap-1 text-[10px] font-mono font-bold text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer group"
              >
                <span>View All</span>
                <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </button>
            )}
          </div>

          {/* Badges Display Row */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {unlockedBadges.length > 0 ? (
              unlockedBadges.map((badgeItem) => {
                const cfg = ACHIEVEMENTS_CONFIG[badgeItem.id];
                if (!cfg) return null;
                return (
                  <button
                    key={badgeItem.id}
                    id={`earned-badge-chip-${badgeItem.id}`}
                    type="button"
                    onClick={onOpenAchievements}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-left cursor-pointer transition-all hover:scale-105 shrink-0 ${cfg.badgeBg}`}
                    style={{
                      borderColor: cfg.badgeColor,
                      boxShadow: `0 0 10px ${cfg.badgeGlow}`,
                    }}
                    title={`${cfg.title} - ${cfg.description} (Unlocked)`}
                  >
                    <div className="p-1 rounded-lg bg-black/50">
                      {renderBadgeIcon(cfg.iconName, cfg.badgeColor, 'w-3.5 h-3.5')}
                    </div>
                    <div className="font-mono">
                      <span className="text-[11px] font-bold text-white block leading-tight truncate max-w-[120px]">
                        {cfg.title}
                      </span>
                      <span
                        className="text-[9px] font-bold block uppercase"
                        style={{ color: cfg.badgeColor }}
                      >
                        {cfg.tier.toUpperCase()}
                      </span>
                    </div>
                  </button>
                );
              })
            ) : null}

            {/* In-Progress Key Milestones preview if fewer than 3 unlocked */}
            {unlockedBadges.length < 3 && (
              <>
                {/* 100 Bounces in a Match milestone preview */}
                {!unlockedBadges.some((b) => b.id === 'bounces_100_match') && (
                  <button
                    type="button"
                    onClick={onOpenAchievements}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-white/10 bg-black/40 hover:bg-black/60 text-left cursor-pointer transition-all hover:border-cyan-400/50 shrink-0"
                    title="100 Bounces in a Match - Perform 100 bounces in a single match"
                  >
                    <div className="p-1 rounded-lg bg-white/5 text-white/40">
                      <Activity className="w-3.5 h-3.5 text-cyan-400" />
                    </div>
                    <div className="font-mono">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-bold text-white/80 block leading-tight">
                          100 Bounces
                        </span>
                        <Lock className="w-2.5 h-2.5 text-white/30" />
                      </div>
                      <span className="text-[8px] text-cyan-400/80 block">
                        Apex Kineticist
                      </span>
                    </div>
                  </button>
                )}

                {/* 5 Consecutive Wins milestone preview */}
                {!unlockedBadges.some((b) => b.id === 'win_streak_5') && (
                  <button
                    type="button"
                    onClick={onOpenAchievements}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-white/10 bg-black/40 hover:bg-black/60 text-left cursor-pointer transition-all hover:border-amber-400/50 shrink-0"
                    title="5 Consecutive Wins - Achieve a 5 match win streak"
                  >
                    <div className="p-1 rounded-lg bg-white/5 text-white/40">
                      <Flame className="w-3.5 h-3.5 text-amber-400" />
                    </div>
                    <div className="font-mono">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-bold text-white/80 block leading-tight">
                          5 Win Streak
                        </span>
                        <Lock className="w-2.5 h-2.5 text-white/30" />
                      </div>
                      <span className="text-[8px] text-amber-400/80 block">
                        Streak: {lifetimeStats.winStreak || 0}/5
                      </span>
                    </div>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
