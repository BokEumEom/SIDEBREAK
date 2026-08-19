import { PilotAvatarId } from '../types';
import { getLifetimeStats, getPilotProfile } from './storage';

export interface GlobalLeaderboardEntry {
  rank: number;
  id: string;
  pilotName: string;
  avatarId: PilotAvatarId;
  neonColor: string;
  division: 'Apex Grandmaster' | 'Cyber Master' | 'Diamond Vanguard' | 'Platinum Striker' | 'Gold Pilot';
  divisionBadgeColor: string;
  totalEliminations: number;
  victories: number;
  matchesPlayed: number;
  winRate: number; // percentage (e.g. 74.5)
  region: 'NA-WEST' | 'EU-CENTRAL' | 'AP-EAST' | 'KR-SEOUL' | 'GLOBAL';
  status: 'IN MATCH' | 'ONLINE' | 'OFFLINE';
  isLocalPlayer?: boolean;
  // Detailed hover tooltip breakdown stats
  bounces: number;
  trapsPlaced: number;
  trapsTriggered: number;
  powerupsCollected: number;
  avgSurvivalSeconds: number;
  favoriteAesthetic: string;
  signatureMove: string;
}

export const MOCK_GLOBAL_PILOTS: Omit<GlobalLeaderboardEntry, 'rank'>[] = [
  {
    id: 'pilot-top-1',
    pilotName: 'V0RTEX_PULSE',
    avatarId: 'nexus_crown',
    neonColor: '#FFB800',
    division: 'Apex Grandmaster',
    divisionBadgeColor: '#FFB800',
    totalEliminations: 1842,
    victories: 489,
    matchesPlayed: 620,
    winRate: 78.8,
    region: 'GLOBAL',
    status: 'IN MATCH',
    bounces: 16420,
    trapsPlaced: 890,
    trapsTriggered: 640,
    powerupsCollected: 1240,
    avgSurvivalSeconds: 142,
    favoriteAesthetic: 'Volcanic Magma',
    signatureMove: 'Apex Supernova Curve',
  },
  {
    id: 'pilot-top-2',
    pilotName: 'KAI_VALKYRIE',
    avatarId: 'quantum_atom',
    neonColor: '#00F5FF',
    division: 'Apex Grandmaster',
    divisionBadgeColor: '#FFB800',
    totalEliminations: 1620,
    victories: 432,
    matchesPlayed: 580,
    winRate: 74.4,
    region: 'AP-EAST',
    status: 'ONLINE',
    bounces: 14890,
    trapsPlaced: 760,
    trapsTriggered: 520,
    powerupsCollected: 1080,
    avgSurvivalSeconds: 135,
    favoriteAesthetic: 'Cyber Grid',
    signatureMove: 'Quantum Kinetic Ricochet',
  },
  {
    id: 'pilot-top-3',
    pilotName: 'SHADOW_BLAZE',
    avatarId: 'cyber_skull',
    neonColor: '#FF007F',
    division: 'Apex Grandmaster',
    divisionBadgeColor: '#FFB800',
    totalEliminations: 1495,
    victories: 398,
    matchesPlayed: 540,
    winRate: 73.7,
    region: 'NA-WEST',
    status: 'IN MATCH',
    bounces: 13200,
    trapsPlaced: 920,
    trapsTriggered: 710,
    powerupsCollected: 940,
    avgSurvivalSeconds: 128,
    favoriteAesthetic: 'Synthwave Sunset',
    signatureMove: 'Travelling Gravity Mine Trap',
  },
  {
    id: 'pilot-top-4',
    pilotName: 'CHRONO_SPECTRE',
    avatarId: 'matrix_terminal',
    neonColor: '#00FFA3',
    division: 'Cyber Master',
    divisionBadgeColor: '#BD00FF',
    totalEliminations: 1340,
    victories: 345,
    matchesPlayed: 490,
    winRate: 70.4,
    region: 'EU-CENTRAL',
    status: 'ONLINE',
    bounces: 11900,
    trapsPlaced: 650,
    trapsTriggered: 480,
    powerupsCollected: 890,
    avgSurvivalSeconds: 122,
    favoriteAesthetic: 'Glitch Corrupt',
    signatureMove: 'Matrix Edge Overdrive',
  },
  {
    id: 'pilot-top-5',
    pilotName: 'SOLAR_PHOENIX',
    avatarId: 'phoenix_flame',
    neonColor: '#FF5500',
    division: 'Cyber Master',
    divisionBadgeColor: '#BD00FF',
    totalEliminations: 1210,
    victories: 310,
    matchesPlayed: 450,
    winRate: 68.8,
    region: 'KR-SEOUL',
    status: 'ONLINE',
    bounces: 10450,
    trapsPlaced: 580,
    trapsTriggered: 410,
    powerupsCollected: 790,
    avgSurvivalSeconds: 115,
    favoriteAesthetic: 'Volcanic Magma',
    signatureMove: 'Phoenix Flare Angled Cut',
  },
  {
    id: 'pilot-top-6',
    pilotName: 'TITAN_AEGIS',
    avatarId: 'neon_shield',
    neonColor: '#00D2FF',
    division: 'Cyber Master',
    divisionBadgeColor: '#BD00FF',
    totalEliminations: 1080,
    victories: 280,
    matchesPlayed: 420,
    winRate: 66.6,
    region: 'NA-WEST',
    status: 'OFFLINE',
    bounces: 12300,
    trapsPlaced: 420,
    trapsTriggered: 350,
    powerupsCollected: 820,
    avgSurvivalSeconds: 130,
    favoriteAesthetic: 'Frozen Tundra',
    signatureMove: 'Impenetrable Bastion Lock',
  },
  {
    id: 'pilot-top-7',
    pilotName: 'NOVA_STRIKER',
    avatarId: 'cyber_star',
    neonColor: '#A855F7',
    division: 'Diamond Vanguard',
    divisionBadgeColor: '#00F5FF',
    totalEliminations: 950,
    victories: 240,
    matchesPlayed: 380,
    winRate: 63.1,
    region: 'GLOBAL',
    status: 'IN MATCH',
    bounces: 8700,
    trapsPlaced: 490,
    trapsTriggered: 390,
    powerupsCollected: 640,
    avgSurvivalSeconds: 105,
    favoriteAesthetic: 'Supernova Cosmic',
    signatureMove: 'Hyper-Spin Curve Shot',
  },
  {
    id: 'pilot-top-8',
    pilotName: 'RADAR_GHOST',
    avatarId: 'radar_target',
    neonColor: '#FF1493',
    division: 'Diamond Vanguard',
    divisionBadgeColor: '#00F5FF',
    totalEliminations: 830,
    victories: 205,
    matchesPlayed: 340,
    winRate: 60.2,
    region: 'EU-CENTRAL',
    status: 'ONLINE',
    bounces: 7600,
    trapsPlaced: 530,
    trapsTriggered: 440,
    powerupsCollected: 580,
    avgSurvivalSeconds: 98,
    favoriteAesthetic: 'Abyssal Deep',
    signatureMove: 'Crosshair Sniping Angle',
  },
  {
    id: 'pilot-top-9',
    pilotName: 'VOID_ORACLE',
    avatarId: 'void_eye',
    neonColor: '#BD00FF',
    division: 'Diamond Vanguard',
    divisionBadgeColor: '#00F5FF',
    totalEliminations: 740,
    victories: 180,
    matchesPlayed: 310,
    winRate: 58.0,
    region: 'AP-EAST',
    status: 'OFFLINE',
    bounces: 6900,
    trapsPlaced: 410,
    trapsTriggered: 310,
    powerupsCollected: 510,
    avgSurvivalSeconds: 94,
    favoriteAesthetic: 'Cyber Grid',
    signatureMove: 'Blind-Spot Angle Strike',
  },
  {
    id: 'pilot-top-10',
    pilotName: 'BIO_SYNAPSE',
    avatarId: 'hazard_bio',
    neonColor: '#39FF14',
    division: 'Platinum Striker',
    divisionBadgeColor: '#39FF14',
    totalEliminations: 650,
    victories: 155,
    matchesPlayed: 280,
    winRate: 55.3,
    region: 'KR-SEOUL',
    status: 'ONLINE',
    bounces: 5800,
    trapsPlaced: 480,
    trapsTriggered: 390,
    powerupsCollected: 460,
    avgSurvivalSeconds: 88,
    favoriteAesthetic: 'Glitch Corrupt',
    signatureMove: 'Toxic Wall Sabotage',
  },
  {
    id: 'pilot-top-11',
    pilotName: 'GLITCH_ZERO',
    avatarId: 'glitch_cpu',
    neonColor: '#06B6D4',
    division: 'Platinum Striker',
    divisionBadgeColor: '#39FF14',
    totalEliminations: 580,
    victories: 135,
    matchesPlayed: 250,
    winRate: 54.0,
    region: 'NA-WEST',
    status: 'OFFLINE',
    bounces: 5100,
    trapsPlaced: 360,
    trapsTriggered: 290,
    powerupsCollected: 410,
    avgSurvivalSeconds: 84,
    favoriteAesthetic: 'Cyber Grid',
    signatureMove: 'Overclocked Reflex Deflect',
  },
  {
    id: 'pilot-top-12',
    pilotName: 'PLASMA_RAID',
    avatarId: 'plasma_bolt',
    neonColor: '#FFB800',
    division: 'Platinum Striker',
    divisionBadgeColor: '#39FF14',
    totalEliminations: 490,
    victories: 110,
    matchesPlayed: 220,
    winRate: 50.0,
    region: 'EU-CENTRAL',
    status: 'ONLINE',
    bounces: 4400,
    trapsPlaced: 310,
    trapsTriggered: 240,
    powerupsCollected: 350,
    avgSurvivalSeconds: 78,
    favoriteAesthetic: 'Synthwave Sunset',
    signatureMove: 'High-Voltage Corner Spike',
  },
];

/**
 * Fetch simulated global leaderboard standings, dynamically injecting
 * the local user's real career stats into the ladder!
 */
export async function fetchGlobalLeaderboard(): Promise<GlobalLeaderboardEntry[]> {
  // Simulate network latency (250ms - 400ms)
  await new Promise((resolve) => setTimeout(resolve, 280));

  const profile = getPilotProfile();
  const lifetime = getLifetimeStats();

  const localWinRate = lifetime.matchesPlayed > 0
    ? Math.round((lifetime.victories / lifetime.matchesPlayed) * 1000) / 10
    : 0;

  // Determine local player division based on total eliminations
  let localDivision: GlobalLeaderboardEntry['division'] = 'Gold Pilot';
  let badgeColor = '#94A3B8';

  if (lifetime.totalEliminations >= 1000) {
    localDivision = 'Apex Grandmaster';
    badgeColor = '#FFB800';
  } else if (lifetime.totalEliminations >= 500) {
    localDivision = 'Cyber Master';
    badgeColor = '#BD00FF';
  } else if (lifetime.totalEliminations >= 200) {
    localDivision = 'Diamond Vanguard';
    badgeColor = '#00F5FF';
  } else if (lifetime.totalEliminations >= 50) {
    localDivision = 'Platinum Striker';
    badgeColor = '#39FF14';
  }

  const localEntry: Omit<GlobalLeaderboardEntry, 'rank'> = {
    id: 'local-pilot-id',
    pilotName: profile.pilotName || 'CyberPilot',
    avatarId: profile.avatarId || 'quantum_atom',
    neonColor: profile.neonColor || '#00F5FF',
    division: localDivision,
    divisionBadgeColor: badgeColor,
    totalEliminations: lifetime.totalEliminations,
    victories: lifetime.victories,
    matchesPlayed: lifetime.matchesPlayed,
    winRate: localWinRate,
    region: 'GLOBAL',
    status: 'ONLINE',
    isLocalPlayer: true,
    bounces: lifetime.bounces,
    trapsPlaced: lifetime.trapsPlaced,
    trapsTriggered: Math.round(lifetime.trapsPlaced * 0.72),
    powerupsCollected: lifetime.powerupsCollected,
    avgSurvivalSeconds: lifetime.matchesPlayed > 0 ? Math.round(lifetime.timePlayedSeconds / lifetime.matchesPlayed) : 60,
    favoriteAesthetic: 'Cyber Grid',
    signatureMove: 'Tactical Precision Deflection',
  };

  // Combine and sort by eliminations descending
  const combined = [...MOCK_GLOBAL_PILOTS, localEntry].sort(
    (a, b) => b.totalEliminations - a.totalEliminations
  );

  return combined.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));
}
