import type { Role } from '@off-script/shared';

export interface PlayerProfile {
  name: string;
  avatar: string;
  soundMuted: boolean;
}

export interface PlaybookStats {
  gamesPlayed: number;
  wins: number;
  civilianWins: number;
  undercoverWins: number;
  mrWhiteWins: number;
  currentStreak: number;
  bestStreak: number;
}

export interface RoomSession {
  code: string;
  playerId: string;
  reconnectToken: string;
}

const PROFILE_KEY = 'offscript_profile_v1';
const STATS_KEY = 'offscript_stats_v1';

const DEFAULT_PROFILE: PlayerProfile = {
  name: '',
  avatar: 'fox',
  soundMuted: false,
};

const DEFAULT_STATS: PlaybookStats = {
  gamesPlayed: 0,
  wins: 0,
  civilianWins: 0,
  undercoverWins: 0,
  mrWhiteWins: 0,
  currentStreak: 0,
  bestStreak: 0,
};

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveProfile(partial: Partial<PlayerProfile>): PlayerProfile {
  const next = { ...loadProfile(), ...partial };
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota issues
  }
  return next;
}

export function loadStats(): PlaybookStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    return { ...DEFAULT_STATS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function recordGameOutcome(won: boolean, role: Role | null): PlaybookStats {
  const cur = loadStats();
  const next: PlaybookStats = {
    gamesPlayed: cur.gamesPlayed + 1,
    wins: cur.wins + (won ? 1 : 0),
    civilianWins: cur.civilianWins + (won && role === 'CIVILIAN' ? 1 : 0),
    undercoverWins: cur.undercoverWins + (won && role === 'UNDERCOVER' ? 1 : 0),
    mrWhiteWins: cur.mrWhiteWins + (won && role === 'MR_WHITE' ? 1 : 0),
    currentStreak: won ? cur.currentStreak + 1 : 0,
    bestStreak: won
      ? Math.max(cur.bestStreak, cur.currentStreak + 1)
      : cur.bestStreak,
  };
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function saveRoomSession(session: RoomSession): void {
  try {
    sessionStorage.setItem(
      `offscript_session_${session.code.toUpperCase()}`,
      JSON.stringify(session)
    );
    sessionStorage.setItem('offscript_active_room', session.code.toUpperCase());
  } catch {
    // ignore
  }
}

export function loadRoomSession(code: string): RoomSession | null {
  try {
    const raw = sessionStorage.getItem(
      `offscript_session_${code.toUpperCase()}`
    );
    if (!raw) return null;
    return JSON.parse(raw) as RoomSession;
  } catch {
    return null;
  }
}

export function clearRoomSession(code?: string): void {
  try {
    if (code) {
      sessionStorage.removeItem(`offscript_session_${code.toUpperCase()}`);
    }
    sessionStorage.removeItem('offscript_active_room');
  } catch {
    // ignore
  }
}
