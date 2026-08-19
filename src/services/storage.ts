import {
  PilotProfile,
  PilotAvatarId,
  PILOT_AVATARS,
  BannerGradientId,
  BANNER_GRADIENTS,
  AchievementId,
  ACHIEVEMENTS_CONFIG,
  AchievementProgress,
  ArenaAestheticId,
} from '../types';

// Local Storage Service for Side Out Lifetime Player Statistics, Achievements & Pilot Profiles

export interface LifetimeStats {
  matchesPlayed: number;
  totalEliminations: number;
  victories: number;
  winStreak: number;
  bestWinStreak: number;
  bounces: number;
  trapsPlaced: number;
  powerupsCollected: number;
  timePlayedSeconds: number;
  lastPlayedTimestamp: number;
}

export interface AchievementRecord {
  unlockedAt: number;
  progress: number;
}

export type UnlockedAchievementsMap = Partial<Record<AchievementId, AchievementRecord>>;

const STORAGE_KEY = 'side_out_pilot_lifetime_stats_v1';
const PROFILE_STORAGE_KEY = 'side_out_pilot_profile_v1';
const ACHIEVEMENTS_STORAGE_KEY = 'side_out_pilot_achievements_v1';
const PLAYED_REALMS_KEY = 'side_out_played_realms_v1';

export const DEFAULT_PILOT_PROFILE: PilotProfile = {
  pilotName: 'CyberPilot',
  avatarId: 'quantum_atom',
  bannerId: 'cyber_cyan',
  neonColor: '#00F5FF',
  title: 'Neon Striker',
  updatedAt: Date.now(),
};

/**
 * Safely load Pilot Profile from LocalStorage.
 */
export function getPilotProfile(): PilotProfile {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_PILOT_PROFILE };
  }

  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PILOT_PROFILE };
    const parsed = JSON.parse(raw);
    const validAvatarId = (parsed.avatarId && parsed.avatarId in PILOT_AVATARS)
      ? (parsed.avatarId as PilotAvatarId)
      : 'quantum_atom';

    const validBannerId = (parsed.bannerId && parsed.bannerId in BANNER_GRADIENTS)
      ? (parsed.bannerId as BannerGradientId)
      : 'cyber_cyan';

    return {
      pilotName: typeof parsed.pilotName === 'string' && parsed.pilotName.trim()
        ? parsed.pilotName.trim().slice(0, 16)
        : 'CyberPilot',
      avatarId: validAvatarId,
      bannerId: validBannerId,
      neonColor: typeof parsed.neonColor === 'string' ? parsed.neonColor : '#00F5FF',
      title: typeof parsed.title === 'string' ? parsed.title : 'Neon Striker',
      updatedAt: Number(parsed.updatedAt) || Date.now(),
    };
  } catch (err) {
    console.warn('Unable to read pilot profile from localStorage:', err);
    return { ...DEFAULT_PILOT_PROFILE };
  }
}

/**
 * Safely save Pilot Profile to LocalStorage.
 */
export function savePilotProfile(profile: Partial<PilotProfile>): PilotProfile {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_PILOT_PROFILE, ...profile, updatedAt: Date.now() };
  }

  try {
    const existing = getPilotProfile();
    const validAvatarId = (profile.avatarId && profile.avatarId in PILOT_AVATARS)
      ? profile.avatarId
      : existing.avatarId;

    const validBannerId = (profile.bannerId && profile.bannerId in BANNER_GRADIENTS)
      ? profile.bannerId
      : (existing.bannerId || 'cyber_cyan');

    const merged: PilotProfile = {
      pilotName: typeof profile.pilotName === 'string' && profile.pilotName.trim()
        ? profile.pilotName.trim().slice(0, 16)
        : (profile.pilotName !== undefined && profile.pilotName === '' ? '' : existing.pilotName),
      avatarId: validAvatarId,
      bannerId: validBannerId,
      neonColor: profile.neonColor || existing.neonColor || '#00F5FF',
      title: profile.title || existing.title || 'Neon Striker',
      updatedAt: Date.now(),
    };

    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(merged));
    window.dispatchEvent(new CustomEvent('side_out_profile_updated', { detail: merged }));
    return merged;
  } catch (err) {
    console.warn('Unable to save pilot profile to localStorage:', err);
    return { ...DEFAULT_PILOT_PROFILE, ...profile, updatedAt: Date.now() };
  }
}



export const DEFAULT_LIFETIME_STATS: LifetimeStats = {
  matchesPlayed: 0,
  totalEliminations: 0,
  victories: 0,
  winStreak: 0,
  bestWinStreak: 0,
  bounces: 0,
  trapsPlaced: 0,
  powerupsCollected: 0,
  timePlayedSeconds: 0,
  lastPlayedTimestamp: Date.now(),
};

/**
 * Safely load lifetime stats from LocalStorage.
 */
export function getLifetimeStats(): LifetimeStats {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_LIFETIME_STATS };
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_LIFETIME_STATS };
    const parsed = JSON.parse(raw);
    return {
      matchesPlayed: Number(parsed.matchesPlayed) || 0,
      totalEliminations: Number(parsed.totalEliminations) || 0,
      victories: Number(parsed.victories) || 0,
      winStreak: Number(parsed.winStreak) || 0,
      bestWinStreak: Number(parsed.bestWinStreak) || 0,
      bounces: Number(parsed.bounces) || 0,
      trapsPlaced: Number(parsed.trapsPlaced) || 0,
      powerupsCollected: Number(parsed.powerupsCollected) || 0,
      timePlayedSeconds: Number(parsed.timePlayedSeconds) || 0,
      lastPlayedTimestamp: Number(parsed.lastPlayedTimestamp) || Date.now(),
    };
  } catch (err) {
    console.warn('Unable to read lifetime stats from localStorage:', err);
    return { ...DEFAULT_LIFETIME_STATS };
  }
}

/**
 * Safely save lifetime stats into LocalStorage.
 */
export function saveLifetimeStats(stats: LifetimeStats): boolean {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
    // Dispatch a custom window event so other components or tabs sync immediately
    window.dispatchEvent(new CustomEvent('side_out_stats_updated', { detail: stats }));
    return true;
  } catch (err) {
    console.warn('Unable to persist lifetime stats to localStorage:', err);
    return false;
  }
}

/**
 * Safely load Unlocked Achievements Map from LocalStorage.
 */
export function getUnlockedAchievements(): UnlockedAchievementsMap {
  if (typeof window === 'undefined' || !window.localStorage) {
    return {};
  }

  try {
    const raw = localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Unable to read achievements from localStorage:', err);
    return {};
  }
}

/**
 * Safely save Unlocked Achievements Map to LocalStorage.
 */
export function saveUnlockedAchievements(map: UnlockedAchievementsMap): boolean {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }

  try {
    localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(new CustomEvent('side_out_achievements_updated', { detail: map }));
    return true;
  } catch (err) {
    console.warn('Unable to persist achievements to localStorage:', err);
    return false;
  }
}

/**
 * Get Played Realms set
 */
export function getPlayedRealms(): string[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }
  try {
    const raw = localStorage.getItem(PLAYED_REALMS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function recordPlayedRealm(realm: string): string[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }
  try {
    const existing = new Set(getPlayedRealms());
    existing.add(realm);
    const arr = Array.from(existing);
    localStorage.setItem(PLAYED_REALMS_KEY, JSON.stringify(arr));
    return arr;
  } catch {
    return [];
  }
}

/**
 * Get detailed progress of all achievements.
 */
export function getAchievementsProgress(stats?: LifetimeStats): AchievementProgress[] {
  const currentStats = stats || getLifetimeStats();
  const unlockedMap = getUnlockedAchievements();
  const playedRealms = getPlayedRealms();

  return Object.values(ACHIEVEMENTS_CONFIG).map((cfg) => {
    const record = unlockedMap[cfg.id];
    let currentProgress = 0;

    switch (cfg.id) {
      case 'bounces_100_match':
      case 'bounces_50_match':
        currentProgress = record ? cfg.maxProgress : Math.min(cfg.maxProgress, currentStats.bounces);
        break;
      case 'win_streak_5':
      case 'win_streak_3':
        currentProgress = record ? cfg.maxProgress : Math.min(cfg.maxProgress, Math.max(currentStats.winStreak, currentStats.bestWinStreak));
        break;
      case 'first_blood':
        currentProgress = record ? 1 : Math.min(1, currentStats.totalEliminations);
        break;
      case 'elims_10':
      case 'elims_50':
        currentProgress = record ? cfg.maxProgress : Math.min(cfg.maxProgress, currentStats.totalEliminations);
        break;
      case 'elims_5_match':
        currentProgress = record ? cfg.maxProgress : (record?.progress || 0);
        break;
      case 'flawless_victory':
        currentProgress = record ? 1 : 0;
        break;
      case 'trap_master_25':
        currentProgress = record ? cfg.maxProgress : Math.min(cfg.maxProgress, currentStats.trapsPlaced);
        break;
      case 'powerup_hoarder_15':
        currentProgress = record ? cfg.maxProgress : Math.min(cfg.maxProgress, currentStats.powerupsCollected);
        break;
      case 'match_victories_10':
        currentProgress = record ? cfg.maxProgress : Math.min(cfg.maxProgress, currentStats.victories);
        break;
      case 'speed_demon_survival':
        currentProgress = record ? cfg.maxProgress : (record?.progress || 0);
        break;
      case 'all_realms_explorer':
        currentProgress = record ? cfg.maxProgress : Math.min(cfg.maxProgress, playedRealms.length);
        break;
      default:
        currentProgress = record?.progress || 0;
    }

    const isUnlocked = !!record;

    return {
      id: cfg.id,
      unlocked: isUnlocked,
      unlockedAt: record?.unlockedAt,
      currentProgress: isUnlocked ? cfg.maxProgress : Math.min(cfg.maxProgress, currentProgress),
      maxProgress: cfg.maxProgress,
    };
  });
}

/**
 * Record the results of a completed match for the local pilot & evaluate achievements.
 */
export function recordMatchResult(data: {
  isWin: boolean;
  eliminations: number;
  bounces: number;
  trapsPlaced: number;
  powerupsCollected: number;
  durationSeconds: number;
  remainingLives?: number;
  arenaAesthetic?: ArenaAestheticId;
}): { stats: LifetimeStats; newlyUnlocked: AchievementId[] } {
  const current = getLifetimeStats();
  const nextWinStreak = data.isWin ? (current.winStreak || 0) + 1 : 0;
  const nextBestWinStreak = Math.max(current.bestWinStreak || 0, nextWinStreak);

  const updated: LifetimeStats = {
    matchesPlayed: current.matchesPlayed + 1,
    totalEliminations: current.totalEliminations + Math.max(0, data.eliminations || 0),
    victories: current.victories + (data.isWin ? 1 : 0),
    winStreak: nextWinStreak,
    bestWinStreak: nextBestWinStreak,
    bounces: current.bounces + Math.max(0, data.bounces || 0),
    trapsPlaced: current.trapsPlaced + Math.max(0, data.trapsPlaced || 0),
    powerupsCollected: current.powerupsCollected + Math.max(0, data.powerupsCollected || 0),
    timePlayedSeconds: current.timePlayedSeconds + Math.max(0, Math.floor(data.durationSeconds || 0)),
    lastPlayedTimestamp: Date.now(),
  };

  saveLifetimeStats(updated);

  // Track arena realm
  let realms = getPlayedRealms();
  if (data.arenaAesthetic) {
    realms = recordPlayedRealm(data.arenaAesthetic);
  }

  // Evaluate Achievements Milestones
  const unlockedMap = getUnlockedAchievements();
  const newlyUnlocked: AchievementId[] = [];

  const tryUnlock = (id: AchievementId, progressVal?: number) => {
    if (!unlockedMap[id]) {
      const cfg = ACHIEVEMENTS_CONFIG[id];
      unlockedMap[id] = {
        unlockedAt: Date.now(),
        progress: progressVal !== undefined ? progressVal : (cfg ? cfg.maxProgress : 1),
      };
      newlyUnlocked.push(id);
    }
  };

  // 1. Single match bounce milestones (100 Bounces in a Match & 50 Bounces)
  if (data.bounces >= 100) {
    tryUnlock('bounces_100_match', data.bounces);
  }
  if (data.bounces >= 50) {
    tryUnlock('bounces_50_match', data.bounces);
  }

  // 2. Win Streak Milestones (5 Consecutive Wins & 3 Consecutive Wins)
  if (nextWinStreak >= 5 || nextBestWinStreak >= 5) {
    tryUnlock('win_streak_5', 5);
  }
  if (nextWinStreak >= 3 || nextBestWinStreak >= 3) {
    tryUnlock('win_streak_3', 3);
  }

  // 3. Flawless Victory (Win with all 3 lives intact)
  if (data.isWin && (data.remainingLives === undefined || data.remainingLives >= 3)) {
    tryUnlock('flawless_victory', 1);
  }

  // 4. Single match eliminations & first blood
  if (data.eliminations >= 5) {
    tryUnlock('elims_5_match', data.eliminations);
  }
  if (data.eliminations >= 1 || updated.totalEliminations >= 1) {
    tryUnlock('first_blood', 1);
  }

  // 5. Survival duration (120+ seconds)
  if (data.durationSeconds >= 120) {
    tryUnlock('speed_demon_survival', Math.floor(data.durationSeconds));
  }

  // 6. Cumulative Lifetime Milestones
  if (updated.totalEliminations >= 10) {
    tryUnlock('elims_10', updated.totalEliminations);
  }
  if (updated.totalEliminations >= 50) {
    tryUnlock('elims_50', updated.totalEliminations);
  }
  if (updated.victories >= 10) {
    tryUnlock('match_victories_10', updated.victories);
  }
  if (updated.trapsPlaced >= 25) {
    tryUnlock('trap_master_25', updated.trapsPlaced);
  }
  if (updated.powerupsCollected >= 15) {
    tryUnlock('powerup_hoarder_15', updated.powerupsCollected);
  }
  if (realms.length >= 5) {
    tryUnlock('all_realms_explorer', realms.length);
  }

  if (newlyUnlocked.length > 0) {
    saveUnlockedAchievements(unlockedMap);
  }

  return { stats: updated, newlyUnlocked };
}

/**
 * Reset lifetime stats back to initial defaults.
 */
export function resetLifetimeStats(): LifetimeStats {
  const reset = { ...DEFAULT_LIFETIME_STATS, lastPlayedTimestamp: Date.now() };
  saveLifetimeStats(reset);
  return reset;
}

/**
 * Reset all achievements.
 */
export function resetAchievements(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    localStorage.removeItem(ACHIEVEMENTS_STORAGE_KEY);
    localStorage.removeItem(PLAYED_REALMS_KEY);
    window.dispatchEvent(new CustomEvent('side_out_achievements_updated', { detail: {} }));
  } catch (err) {
    console.warn('Unable to reset achievements:', err);
  }
}

export interface RageQuitPenaltyRecord {
  timestamp: number;
  forfeitedStreak: number;
  message: string;
  totalDesertions: number;
}

const RAGE_QUIT_PENALTY_KEY = 'side_out_rage_quit_penalty_v1';
const ACTIVE_MATCH_FLAG_KEY = 'side_out_active_match_flag_v1';

/**
 * Mark that an active match is in progress (to catch tab closes / reloads).
 */
export function markActiveMatchStarted(): void {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    sessionStorage.setItem(ACTIVE_MATCH_FLAG_KEY, JSON.stringify({ startedAt: Date.now() }));
  } catch (err) {
    console.warn('Unable to mark active match:', err);
  }
}

/**
 * Mark that the active match completed normally or returned cleanly.
 */
export function markActiveMatchEnded(): void {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    sessionStorage.removeItem(ACTIVE_MATCH_FLAG_KEY);
  } catch (err) {
    console.warn('Unable to clear active match flag:', err);
  }
}

/**
 * Check if the user previously had an uncompleted active match (e.g. page refresh / close during active play).
 */
export function checkAndHandleAbandonedMatch(): RageQuitPenaltyRecord | null {
  if (typeof window === 'undefined' || !window.sessionStorage) return null;
  try {
    const raw = sessionStorage.getItem(ACTIVE_MATCH_FLAG_KEY);
    if (raw) {
      sessionStorage.removeItem(ACTIVE_MATCH_FLAG_KEY);
      return applyRageQuitPenalty('Match Abandoned: The match was terminated prematurely before conclusion.');
    }
  } catch (err) {
    console.warn('Unable to check abandoned match flag:', err);
  }
  return null;
}

/**
 * Apply Rage Quit Penalty: Resets current Win Streak to 0 and records penalty notification.
 */
export function applyRageQuitPenalty(customReason?: string): RageQuitPenaltyRecord {
  const currentStats = getLifetimeStats();
  const forfeited = currentStats.winStreak || 0;

  // Reset Win Streak to 0 as deterrent
  currentStats.winStreak = 0;
  saveLifetimeStats(currentStats);

  const existingPenalty = getRageQuitPenalty();
  const totalDesertions = (existingPenalty?.totalDesertions || 0) + 1;

  const penaltyRecord: RageQuitPenaltyRecord = {
    timestamp: Date.now(),
    forfeitedStreak: forfeited,
    message: customReason || (forfeited > 0
      ? `Rage Quit Penalty: You abandoned an active match. Your ${forfeited}-game Win Streak has been reduced to zero.`
      : 'Rage Quit Penalty: You abandoned an active match. Your Win Streak has been reset to zero as a deterrent.'),
    totalDesertions,
  };

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      localStorage.setItem(RAGE_QUIT_PENALTY_KEY, JSON.stringify(penaltyRecord));
      window.dispatchEvent(new CustomEvent('side_out_rage_quit_penalty', { detail: penaltyRecord }));
    } catch (err) {
      console.warn('Unable to store rage quit penalty:', err);
    }
  }

  return penaltyRecord;
}

/**
 * Get active or recent Rage Quit Penalty record.
 */
export function getRageQuitPenalty(): RageQuitPenaltyRecord | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = localStorage.getItem(RAGE_QUIT_PENALTY_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Clear the Rage Quit Penalty acknowledgment banner.
 */
export function clearRageQuitPenalty(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    localStorage.removeItem(RAGE_QUIT_PENALTY_KEY);
    window.dispatchEvent(new CustomEvent('side_out_rage_quit_penalty_cleared'));
  } catch (err) {
    console.warn('Unable to clear rage quit penalty:', err);
  }
}

