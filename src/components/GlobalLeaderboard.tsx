import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  GlobalLeaderboardEntry,
  fetchGlobalLeaderboard,
} from '../services/leaderboard';
import { PilotAvatarIcon } from './PilotAvatarIcon';
import {
  Trophy,
  Crown,
  Medal,
  RefreshCw,
  Search,
  Zap,
  Shield,
  Activity,
  Flame,
  Globe,
  TrendingUp,
  Crosshair,
  Radio,
  Target,
  Sparkles,
  Info,
  Clock,
  User,
} from 'lucide-react';

interface GlobalLeaderboardProps {
  onSelectPilot?: (pilot: GlobalLeaderboardEntry) => void;
}

export const GlobalLeaderboard: React.FC<GlobalLeaderboardProps> = () => {
  const [entries, setEntries] = useState<GlobalLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDivision, setSelectedDivision] = useState<string>('all');
  const [hoveredPilot, setHoveredPilot] = useState<GlobalLeaderboardEntry | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchGlobalLeaderboard();
      setEntries(data);
      setLastRefreshed(new Date());
    } catch (err) {
      console.error('Failed to load global leaderboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredEntries = entries.filter((entry) => {
    const matchesSearch = entry.pilotName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDivision =
      selectedDivision === 'all'
        ? true
        : selectedDivision === 'mine'
        ? entry.isLocalPlayer
        : entry.division.toLowerCase().includes(selectedDivision.toLowerCase());
    return matchesSearch && matchesDivision;
  });

  const handleMouseEnter = (e: React.MouseEvent, pilot: GlobalLeaderboardEntry) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltipPos({
      x: rect.left + rect.width / 2,
      y: rect.top,
    });
    setHoveredPilot(pilot);
  };

  const handleMouseLeave = () => {
    setHoveredPilot(null);
  };

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}m ${s < 10 ? '0' : ''}${s}s`;
  };

  return (
    <div
      id="global-leaderboard-view"
      className="w-full flex flex-col gap-4 font-sans text-white relative"
    >
      {/* Top Banner: Season Overview & Live Status */}
      <div className="relative rounded-3xl p-5 sm:p-6 border border-cyan-500/30 overflow-hidden bg-gradient-to-r from-black/90 via-[#071220] to-black/90 shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-fuchsia-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 text-[10px] font-mono font-bold tracking-widest uppercase">
                RANKED SEASON 1
              </span>
              <span className="flex items-center gap-1 text-[11px] font-mono text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                LIVE GLOBAL NETWORK
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black italic tracking-tighter uppercase text-white flex items-center gap-2">
              GLOBAL PILOT <span className="text-cyan-400">STANDINGS</span>
            </h2>
            <p className="text-white/50 text-xs font-mono max-w-xl mt-0.5">
              Real-time competitive ranking by confirmed arena eliminations. Hover any pilot card to inspect combat telemetry and performance metrics.
            </p>
          </div>

          <div className="flex items-center gap-2 self-stretch md:self-auto justify-end">
            <button
              id="refresh-leaderboard-btn"
              type="button"
              onClick={loadData}
              disabled={loading}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 hover:border-cyan-400 text-xs font-mono font-bold flex items-center gap-2 transition-all cursor-pointer text-white disabled:opacity-50"
              title="Refresh Leaderboard Data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
              <span>{loading ? 'SYNCING...' : 'REFRESH'}</span>
            </button>
          </div>
        </div>

        {/* Season Statistics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-white/10 text-center font-mono">
          <div className="bg-black/40 p-2.5 rounded-2xl border border-white/5">
            <span className="text-[10px] text-white/40 uppercase block">Active Ranked Pilots</span>
            <span className="text-lg font-black text-white">48,920</span>
          </div>
          <div className="bg-black/40 p-2.5 rounded-2xl border border-white/5">
            <span className="text-[10px] text-white/40 uppercase block">Total Elimin. Record</span>
            <span className="text-lg font-black text-rose-400">1,842</span>
          </div>
          <div className="bg-black/40 p-2.5 rounded-2xl border border-white/5">
            <span className="text-[10px] text-white/40 uppercase block">Arena Match Ping</span>
            <span className="text-lg font-black text-emerald-400">~24 ms</span>
          </div>
          <div className="bg-black/40 p-2.5 rounded-2xl border border-white/5">
            <span className="text-[10px] text-white/40 uppercase block">Season Ends In</span>
            <span className="text-lg font-black text-amber-400">18 Days</span>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-black/60 backdrop-blur-xl p-3.5 rounded-2xl border border-white/10">
        {/* Division Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {[
            { id: 'all', label: 'All Divisions' },
            { id: 'apex', label: 'Apex' },
            { id: 'cyber', label: 'Cyber Master' },
            { id: 'diamond', label: 'Diamond' },
            { id: 'platinum', label: 'Platinum' },
            { id: 'mine', label: 'My Standing' },
          ].map((tab) => (
            <button
              key={tab.id}
              id={`leaderboard-filter-${tab.id}`}
              type="button"
              onClick={() => setSelectedDivision(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedDivision === tab.id
                  ? 'bg-cyan-500/25 border border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(0,245,255,0.2)]'
                  : 'bg-white/5 border border-white/5 text-white/60 hover:text-white hover:bg-white/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Field */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="leaderboard-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search pilot call-sign..."
            className="w-full bg-black/80 border border-white/10 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white font-mono placeholder:text-white/30 focus:outline-none focus:border-cyan-400 transition-colors"
          />
        </div>
      </div>

      {/* Leaderboard Table / Cards */}
      <div className="bg-black/80 backdrop-blur-xl rounded-3xl border border-white/10 overflow-hidden shadow-2xl">
        {/* Table Header */}
        <div className="grid grid-cols-12 px-4 sm:px-6 py-3 bg-white/5 border-b border-white/10 text-[10px] font-mono font-bold uppercase tracking-wider text-white/40">
          <div className="col-span-2 sm:col-span-1 text-center">Rank</div>
          <div className="col-span-6 sm:col-span-5">Pilot Identity</div>
          <div className="hidden sm:block col-span-2 text-center">Division</div>
          <div className="col-span-2 sm:col-span-2 text-right">Eliminations</div>
          <div className="col-span-2 sm:col-span-2 text-right">Win Rate / Wins</div>
        </div>

        {/* Rows */}
        <div className="divide-y divide-white/5">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-white/40 font-mono text-xs">
              <RefreshCw className="w-6 h-6 animate-spin text-cyan-400" />
              <span>DOWNLOADING GLOBAL TELEMETRY MATRIX...</span>
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="py-16 text-center text-white/40 font-mono text-xs">
              NO PILOTS FOUND MATCHING CURRENT FILTER CRITERIA
            </div>
          ) : (
            filteredEntries.map((pilot) => {
              const isTop3 = pilot.rank <= 3;
              const isLocal = pilot.isLocalPlayer;

              return (
                <div
                  key={pilot.id}
                  id={`leaderboard-row-${pilot.id}`}
                  onMouseEnter={(e) => handleMouseEnter(e, pilot)}
                  onMouseLeave={handleMouseLeave}
                  className={`grid grid-cols-12 items-center px-4 sm:px-6 py-3.5 transition-all group cursor-pointer relative ${
                    isLocal
                      ? 'bg-cyan-950/40 border-y border-cyan-400/40 shadow-[inset_0_0_20px_rgba(0,245,255,0.15)]'
                      : 'hover:bg-white/[0.04]'
                  }`}
                >
                  {/* Rank Column */}
                  <div className="col-span-2 sm:col-span-1 flex items-center justify-center">
                    {pilot.rank === 1 ? (
                      <div className="w-7 h-7 rounded-xl bg-amber-500/20 border border-amber-400 flex items-center justify-center shadow-[0_0_12px_rgba(255,184,0,0.4)]">
                        <Crown className="w-4 h-4 text-amber-400" />
                      </div>
                    ) : pilot.rank === 2 ? (
                      <div className="w-7 h-7 rounded-xl bg-slate-300/20 border border-slate-300 flex items-center justify-center shadow-[0_0_10px_rgba(255,255,255,0.3)]">
                        <Medal className="w-4 h-4 text-slate-200" />
                      </div>
                    ) : pilot.rank === 3 ? (
                      <div className="w-7 h-7 rounded-xl bg-amber-700/20 border border-amber-600 flex items-center justify-center shadow-[0_0_10px_rgba(217,119,6,0.3)]">
                        <Medal className="w-4 h-4 text-amber-500" />
                      </div>
                    ) : (
                      <span className="font-mono font-bold text-sm text-white/50 group-hover:text-white">
                        #{pilot.rank}
                      </span>
                    )}
                  </div>

                  {/* Pilot Identity Column */}
                  <div className="col-span-6 sm:col-span-5 flex items-center gap-3">
                    <PilotAvatarIcon
                      avatarId={pilot.avatarId}
                      color={pilot.neonColor}
                      size="sm"
                      showGlow={isTop3 || isLocal}
                    />

                    <div className="truncate">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-sm text-white tracking-wide truncate group-hover:text-cyan-300 transition-colors">
                          {pilot.pilotName}
                        </span>
                        {isLocal && (
                          <span className="px-1.5 py-0.2 text-[9px] font-mono font-black rounded bg-cyan-400 text-black uppercase">
                            YOU
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[10px] font-mono text-white/40 mt-0.5">
                        <span className="flex items-center gap-1">
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              pilot.status === 'IN MATCH'
                                ? 'bg-amber-400'
                                : pilot.status === 'ONLINE'
                                ? 'bg-emerald-400'
                                : 'bg-white/20'
                            }`}
                          />
                          {pilot.status}
                        </span>
                        <span>•</span>
                        <span>{pilot.region}</span>
                      </div>
                    </div>
                  </div>

                  {/* Division Column */}
                  <div className="hidden sm:flex col-span-2 justify-center">
                    <span
                      className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold border"
                      style={{
                        backgroundColor: `${pilot.divisionBadgeColor}15`,
                        borderColor: `${pilot.divisionBadgeColor}50`,
                        color: pilot.divisionBadgeColor,
                      }}
                    >
                      {pilot.division}
                    </span>
                  </div>

                  {/* Eliminations Column */}
                  <div className="col-span-2 sm:col-span-2 text-right">
                    <div className="font-mono font-black text-sm text-rose-400 drop-shadow-[0_0_8px_rgba(244,63,94,0.4)]">
                      {pilot.totalEliminations.toLocaleString()}
                    </div>
                    <span className="text-[9px] font-mono text-white/30 block uppercase sm:hidden">
                      ELIMS
                    </span>
                  </div>

                  {/* Win Rate / Victories Column */}
                  <div className="col-span-2 sm:col-span-2 text-right">
                    <div className="font-mono font-black text-sm text-emerald-400">
                      {pilot.winRate}%
                    </div>
                    <div className="text-[10px] font-mono text-white/40">
                      {pilot.victories} wins
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Floating Cyber Telemetry Hover Tooltip */}
      <AnimatePresence>
        {hoveredPilot && (
          <motion.div
            id="pilot-hover-breakdown-tooltip"
            initial={{ opacity: 0, scale: 0.9, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 8 }}
            transition={{ type: 'spring', stiffness: 450, damping: 28 }}
            className="fixed z-50 pointer-events-none w-72 sm:w-80 p-4 rounded-2xl bg-[#0a0d16]/95 backdrop-blur-2xl border shadow-[0_0_30px_rgba(0,245,255,0.25)] text-white font-mono"
            style={{
              borderColor: hoveredPilot.neonColor || '#00F5FF',
              left: Math.min(Math.max(16, tooltipPos.x - 160), window.innerWidth - 340),
              top: Math.max(16, tooltipPos.y - 230),
            }}
          >
            {/* Tooltip Header */}
            <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-white/10">
              <div className="flex items-center gap-2">
                <PilotAvatarIcon
                  avatarId={hoveredPilot.avatarId}
                  color={hoveredPilot.neonColor}
                  size="sm"
                  showGlow={true}
                />
                <div>
                  <div className="font-black text-sm tracking-wide text-white uppercase">
                    {hoveredPilot.pilotName}
                  </div>
                  <div className="text-[9px] text-white/40 uppercase">
                    Rank #{hoveredPilot.rank} • {hoveredPilot.division}
                  </div>
                </div>
              </div>

              <div
                className="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
                style={{
                  backgroundColor: `${hoveredPilot.divisionBadgeColor}20`,
                  color: hoveredPilot.divisionBadgeColor,
                }}
              >
                {hoveredPilot.region}
              </div>
            </div>

            {/* Combat Breakdown Matrix */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-black/60 p-2 rounded-xl border border-white/5">
                <span className="text-[9px] text-white/40 block uppercase">Total Bounces</span>
                <span className="font-black text-cyan-300">
                  {hoveredPilot.bounces.toLocaleString()}
                </span>
              </div>
              <div className="bg-black/60 p-2 rounded-xl border border-white/5">
                <span className="text-[9px] text-white/40 block uppercase">Traps Triggered</span>
                <span className="font-black text-purple-400">
                  {hoveredPilot.trapsTriggered} / {hoveredPilot.trapsPlaced}
                </span>
              </div>
              <div className="bg-black/60 p-2 rounded-xl border border-white/5">
                <span className="text-[9px] text-white/40 block uppercase">Powerups Taken</span>
                <span className="font-black text-amber-300">
                  {hoveredPilot.powerupsCollected}
                </span>
              </div>
              <div className="bg-black/60 p-2 rounded-xl border border-white/5">
                <span className="text-[9px] text-white/40 block uppercase">Avg Survival</span>
                <span className="font-black text-emerald-400">
                  {formatSeconds(hoveredPilot.avgSurvivalSeconds)}
                </span>
              </div>
            </div>

            {/* Favorite Arena & Signature Move */}
            <div className="mt-2.5 pt-2 border-t border-white/10 flex flex-col gap-1 text-[10px]">
              <div className="flex items-center justify-between text-white/60">
                <span>Fav Arena:</span>
                <span className="text-white font-bold">{hoveredPilot.favoriteAesthetic}</span>
              </div>
              <div className="flex items-center justify-between text-white/60">
                <span>Signature Move:</span>
                <span className="text-cyan-400 font-bold truncate max-w-[170px]">
                  {hoveredPilot.signatureMove}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
