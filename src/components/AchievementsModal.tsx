import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AchievementId,
  AchievementCategory,
  AchievementTier,
  AchievementConfig,
  ACHIEVEMENTS_CONFIG,
  AchievementProgress,
  PilotProfile,
} from '../types';
import {
  Award,
  Trophy,
  X,
  Sparkles,
  Flame,
  Zap,
  Shield,
  Crosshair,
  Swords,
  Skull,
  Crown,
  Activity,
  Globe,
  Clock,
  CheckCircle2,
  Lock,
  Filter,
  Layers,
  RotateCcw,
} from 'lucide-react';
import {
  getAchievementsProgress,
  getUnlockedAchievements,
  resetAchievements,
  LifetimeStats,
} from '../services/storage';

interface AchievementsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lifetimeStats: LifetimeStats;
  pilotProfile: PilotProfile;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  isOpen,
  onClose,
  lifetimeStats,
  pilotProfile,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'unlocked' | 'locked'>('all');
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

  const progressList = useMemo(() => {
    return getAchievementsProgress(lifetimeStats);
  }, [lifetimeStats, refreshKey]);

  if (!isOpen) return null;

  const totalAchievements = Object.keys(ACHIEVEMENTS_CONFIG).length;
  const unlockedCount = progressList.filter((p) => p.unlocked).length;
  const completionPercentage = Math.round((unlockedCount / totalAchievements) * 100);

  const getTierRank = () => {
    if (unlockedCount >= 12) return { title: 'Apex Grandmaster', color: '#FFD700', badge: 'Tier I' };
    if (unlockedCount >= 9) return { title: 'Cyber Vanguard', color: '#EC4899', badge: 'Tier II' };
    if (unlockedCount >= 6) return { title: 'Diamond Striker', color: '#00F5FF', badge: 'Tier III' };
    if (unlockedCount >= 3) return { title: 'Neon Veteran', color: '#38BDF8', badge: 'Tier IV' };
    return { title: 'Arena Cadet', color: '#94A3B8', badge: 'Tier V' };
  };

  const rankInfo = getTierRank();

  const getAchievementIcon = (iconName: string, color: string, className = 'w-5 h-5') => {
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

  const getTierBadgeStyle = (tier: AchievementTier) => {
    switch (tier) {
      case 'apex':
        return {
          border: 'border-amber-400',
          bg: 'bg-amber-950/40',
          text: 'text-amber-300',
          label: 'APEX LEGENDARY',
        };
      case 'diamond':
        return {
          border: 'border-pink-400',
          bg: 'bg-pink-950/40',
          text: 'text-pink-300',
          label: 'DIAMOND',
        };
      case 'gold':
        return {
          border: 'border-yellow-400',
          bg: 'bg-yellow-950/40',
          text: 'text-yellow-300',
          label: 'GOLD TIER',
        };
      case 'silver':
        return {
          border: 'border-sky-400',
          bg: 'bg-sky-950/40',
          text: 'text-sky-300',
          label: 'SILVER',
        };
      case 'bronze':
      default:
        return {
          border: 'border-white/20',
          bg: 'bg-white/5',
          text: 'text-white/70',
          label: 'BRONZE',
        };
    }
  };

  const filteredAchievements = progressList.filter((item) => {
    const cfg = ACHIEVEMENTS_CONFIG[item.id];
    if (!cfg) return false;

    const matchesCategory = selectedCategory === 'all' || cfg.category === selectedCategory;
    const matchesStatus =
      filterStatus === 'all' ||
      (filterStatus === 'unlocked' && item.unlocked) ||
      (filterStatus === 'locked' && !item.unlocked);

    return matchesCategory && matchesStatus;
  });

  return (
    <AnimatePresence>
      <div
        id="achievements-modal-backdrop"
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-2xl overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          id="achievements-modal-card"
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ type: 'spring', stiffness: 350, damping: 30 }}
          className="relative w-full max-w-4xl bg-[#090b10] border border-white/15 rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col max-h-[90vh] my-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header Banner */}
          <div className="relative p-5 sm:p-6 bg-gradient-to-r from-[#0d121f] via-[#151c2e] to-[#0d121f] border-b border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-amber-500/20 border border-amber-400/50 shadow-[0_0_20px_rgba(245,158,11,0.3)]">
                <Trophy className="w-7 h-7 text-amber-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-black italic tracking-wider text-white uppercase font-mono">
                    PILOT ACHIEVEMENTS & BADGES
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400 text-[10px] font-mono text-cyan-300 font-bold">
                    MILESTONES
                  </span>
                </div>
                <p className="text-xs text-white/60 font-mono mt-0.5">
                  Unlock prestigious badges and titles by completing octagon combat milestones
                </p>
              </div>
            </div>

            <button
              id="close-achievements-modal-btn"
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-white/70 hover:text-white transition-colors cursor-pointer self-end sm:self-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Pilot Achievement Standing Summary Deck */}
          <div className="p-4 sm:p-6 bg-black/40 border-b border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Rank Card */}
            <div className="bg-white/5 p-3.5 rounded-2xl border border-white/10 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-white/40 block uppercase">Achievement Rank</span>
                <span
                  className="text-base font-black font-mono tracking-tight"
                  style={{ color: rankInfo.color }}
                >
                  {rankInfo.title}
                </span>
              </div>
              <span
                className="px-2.5 py-1 rounded-xl text-xs font-mono font-bold border"
                style={{
                  borderColor: `${rankInfo.color}60`,
                  backgroundColor: `${rankInfo.color}20`,
                  color: rankInfo.color,
                }}
              >
                {rankInfo.badge}
              </span>
            </div>

            {/* Unlocked Badges Counter */}
            <div className="bg-white/5 p-3.5 rounded-2xl border border-white/10 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-white/40 block uppercase">Badges Earned</span>
                <span className="text-base font-black font-mono text-white">
                  {unlockedCount} <span className="text-white/40 text-xs font-normal">/ {totalAchievements}</span>
                </span>
              </div>
              <div className="flex items-center gap-1 text-xs font-mono text-emerald-400 font-bold bg-emerald-950/40 px-2.5 py-1 rounded-xl border border-emerald-500/40">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{completionPercentage}% Complete</span>
              </div>
            </div>

            {/* Overall Progress Bar */}
            <div className="bg-white/5 p-3.5 rounded-2xl border border-white/10 flex flex-col justify-between">
              <div className="flex items-center justify-between text-[10px] font-mono text-white/50 mb-1.5">
                <span>TOTAL MASTERY</span>
                <span className="text-cyan-400 font-bold">{completionPercentage}%</span>
              </div>
              <div className="w-full bg-black/60 rounded-full h-2.5 overflow-hidden border border-white/10 p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-amber-400 to-rose-500 transition-all duration-500 shadow-[0_0_10px_rgba(0,245,255,0.5)]"
                  style={{ width: `${Math.max(4, completionPercentage)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Filters Bar: Category & Status */}
          <div className="p-4 bg-black/60 border-b border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            {/* Category Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 scrollbar-none font-mono">
              {[
                { id: 'all', label: 'All Badges' },
                { id: 'precision', label: 'Precision' },
                { id: 'combat', label: 'Combat' },
                { id: 'survival', label: 'Survival' },
                { id: 'tactics', label: 'Tactics' },
                { id: 'mastery', label: 'Mastery' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  id={`achievement-tab-${tab.id}`}
                  type="button"
                  onClick={() => setSelectedCategory(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === tab.id
                      ? 'bg-cyan-500/25 border border-cyan-400 text-cyan-300 shadow-[0_0_10px_rgba(0,245,255,0.2)]'
                      : 'bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Status Filter Toggle */}
            <div className="flex items-center gap-1.5 font-mono text-xs self-end sm:self-center">
              <span className="text-white/40 text-[11px] hidden sm:inline">Filter:</span>
              {(['all', 'unlocked', 'locked'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold uppercase transition-all cursor-pointer ${
                    filterStatus === st
                      ? 'bg-white/20 border-white/40 text-white'
                      : 'bg-transparent border-transparent text-white/40 hover:text-white/80'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Achievement Cards Grid Scroll Area */}
          <div className="p-4 sm:p-6 overflow-y-auto flex-1 max-h-[50vh] grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredAchievements.map((item) => {
              const cfg = ACHIEVEMENTS_CONFIG[item.id];
              if (!cfg) return null;
              const tierBadge = getTierBadgeStyle(cfg.tier);
              const progressPct = Math.min(100, Math.round((item.currentProgress / item.maxProgress) * 100));

              return (
                <div
                  key={item.id}
                  id={`achievement-card-${item.id}`}
                  className={`relative p-4 rounded-2xl border transition-all duration-300 flex flex-col justify-between overflow-hidden ${
                    item.unlocked
                      ? 'bg-gradient-to-br from-white/10 via-white/5 to-black/60 border-white/25 shadow-lg'
                      : 'bg-black/40 border-white/10 opacity-75 hover:opacity-100'
                  }`}
                  style={{
                    boxShadow: item.unlocked ? `0 0 20px ${cfg.badgeGlow}` : undefined,
                    borderColor: item.unlocked ? cfg.badgeColor : undefined,
                  }}
                >
                  {/* Top Header Row of Card */}
                  <div className="flex items-start gap-3.5">
                    {/* Badge Icon Shield */}
                    <div
                      className={`relative p-3 rounded-2xl border flex items-center justify-center transition-transform shrink-0 ${
                        item.unlocked ? cfg.badgeBg : 'bg-black/60'
                      }`}
                      style={{
                        borderColor: item.unlocked ? cfg.badgeColor : 'rgba(255,255,255,0.15)',
                        boxShadow: item.unlocked ? `0 0 15px ${cfg.badgeGlow}` : undefined,
                      }}
                    >
                      {getAchievementIcon(
                        cfg.iconName,
                        item.unlocked ? cfg.badgeColor : '#64748B',
                        'w-6 h-6'
                      )}
                      {item.unlocked && (
                        <div className="absolute -top-1 -right-1 p-0.5 rounded-full bg-emerald-500 text-black">
                          <CheckCircle2 className="w-3 h-3 stroke-[3]" />
                        </div>
                      )}
                    </div>

                    {/* Title & Description */}
                    <div className="flex-1 min-w-0 font-mono">
                      <div className="flex items-center justify-between gap-1 flex-wrap">
                        <h4 className="text-sm font-bold text-white tracking-wide truncate">
                          {cfg.title}
                        </h4>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${tierBadge.bg} ${tierBadge.border} ${tierBadge.text}`}
                        >
                          {tierBadge.label}
                        </span>
                      </div>
                      <p className="text-xs text-white/60 font-sans mt-0.5 line-clamp-2">
                        {cfg.description}
                      </p>
                    </div>
                  </div>

                  {/* Progress Section & Reward Tag */}
                  <div className="mt-3.5 pt-3 border-t border-white/10 font-mono">
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="text-white/40 flex items-center gap-1">
                        {item.unlocked ? (
                          <span className="text-emerald-400 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Unlocked
                          </span>
                        ) : (
                          <span className="text-white/40 flex items-center gap-1">
                            <Lock className="w-3 h-3" /> In Progress
                          </span>
                        )}
                      </span>
                      <span className="font-bold text-white/90">
                        {item.currentProgress} / {item.maxProgress} {cfg.unit || ''}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-black/80 rounded-full h-1.5 overflow-hidden border border-white/10">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${progressPct}%`,
                          backgroundColor: item.unlocked ? cfg.badgeColor : '#38BDF8',
                          boxShadow: item.unlocked ? `0 0 8px ${cfg.badgeColor}` : undefined,
                        }}
                      />
                    </div>

                    {/* Reward Title Tag */}
                    <div className="flex items-center justify-between mt-2 text-[10px]">
                      <span className="text-white/40">Reward Title:</span>
                      <span
                        className="font-bold px-1.5 py-0.2 rounded bg-white/5 border border-white/10"
                        style={{ color: cfg.badgeColor }}
                      >
                        "{cfg.rewardTitle}"
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredAchievements.length === 0 && (
              <div className="col-span-full py-12 text-center text-white/40 font-mono text-xs">
                No achievements found matching the selected filter.
              </div>
            )}
          </div>

          {/* Footer Bar */}
          <div className="p-4 bg-[#0d121f] border-t border-white/10 flex items-center justify-between flex-wrap gap-2 text-xs font-mono">
            <div className="text-white/40 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Badges are displayed dynamically on your Pilot Dossier Card in the lobby.</span>
            </div>

            <button
              id="close-achievements-bottom-btn"
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-black font-bold font-mono uppercase transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
