import type { RoomRules, TimerDurations } from './types.js';

export const DEFAULT_TIMERS: TimerDurations = {
  wordRevealSec: 25,
  clueTurnSec: 35,
  discussSec: 90,
  voteSec: 45,
  mrWhiteGuessSec: 30,
};

export const DEFAULT_RULES: RoomRules = {
  gameMode: 'FULL_ONLINE',
  undercoverCount: 1,
  mrWhiteCount: 0,
  timersEnabled: true,
  timers: { ...DEFAULT_TIMERS },
  revealEliminatedWord: false,
  blindRoleIdentity: false,
  mrWhiteGuessOnElimination: true,
  reshuffleOrderEachRound: false,
  protectMrWhiteFirstTurn: false,
  preventExactWordClue: true,
  tieBreaker: 'NO_ELIMINATION',
  anonymousVoting: false,
  allowGhostChat: true,
  selectedPackIds: ['everyday', 'food', 'places', 'apps', 'music', 'nature', 'sports', 'people'],
  customWordPairs: [],
};

export const AVATAR_OPTIONS = [
  { id: 'fox', label: 'Clever Fox', emoji: '🦊', bg: '#FDE8DF', border: '#E86A50' },
  { id: 'owl', label: 'Wise Owl', emoji: '🦉', bg: '#FDF3DC', border: '#E39D2D' },
  { id: 'cat', label: 'Cozy Cat', emoji: '🐱', bg: '#F5E8F7', border: '#9E64B5' },
  { id: 'bear', label: 'Warm Bear', emoji: '🐻', bg: '#F3E9DE', border: '#9B6B43' },
  { id: 'rabbit', label: 'Quick Rabbit', emoji: '🐰', bg: '#FFEAF0', border: '#D9658B' },
  { id: 'frog', label: 'Chill Frog', emoji: '🐸', bg: '#E4F3EA', border: '#3D8B6E' },
  { id: 'panda', label: 'Zen Panda', emoji: '🐼', bg: '#ECEAE6', border: '#4A4340' },
  { id: 'otter', label: 'Playful Otter', emoji: '🦦', bg: '#E3F0F7', border: '#3E82A8' },
  { id: 'koala', label: 'Calm Koala', emoji: '🐨', bg: '#EBF0F5', border: '#6A7B8E' },
  { id: 'duck', label: 'Sunny Duck', emoji: '🦆', bg: '#FFF7D6', border: '#D49A1A' },
  { id: 'deer', label: 'Gentle Deer', emoji: '🦌', bg: '#F9ECE2', border: '#BA7046' },
  { id: 'hedgehog', label: 'Spiky Pal', emoji: '🦔', bg: '#EFEBE7', border: '#7D6B5D' },
] as const;

export function getRecommendedRoleCounts(playerCount: number): {
  undercoverCount: number;
  mrWhiteCount: number;
  civilianCount: number;
} {
  if (playerCount <= 4) {
    return {
      undercoverCount: 1,
      mrWhiteCount: 0,
      civilianCount: Math.max(1, playerCount - 1),
    };
  }
  if (playerCount <= 6) {
    return {
      undercoverCount: 1,
      mrWhiteCount: 1,
      civilianCount: playerCount - 2,
    };
  }
  if (playerCount <= 8) {
    return {
      undercoverCount: 2,
      mrWhiteCount: 1,
      civilianCount: playerCount - 3,
    };
  }
  if (playerCount <= 11) {
    return {
      undercoverCount: 2,
      mrWhiteCount: 2,
      civilianCount: playerCount - 4,
    };
  }
  return {
    undercoverCount: 3,
    mrWhiteCount: 2,
    civilianCount: Math.max(1, playerCount - 5),
  };
}

export function validateRoleConfig(
  playerCount: number,
  undercoverCount: number,
  mrWhiteCount: number
): { valid: boolean; civilianCount: number; error?: string; warning?: string } {
  const civilianCount = playerCount - undercoverCount - mrWhiteCount;

  if (playerCount < 3) {
    return {
      valid: false,
      civilianCount,
      error: 'Need at least 3 players in the room to start.',
    };
  }

  if (undercoverCount < 0 || mrWhiteCount < 0) {
    return {
      valid: false,
      civilianCount,
      error: 'Role counts cannot be negative.',
    };
  }

  if (undercoverCount + mrWhiteCount < 1) {
    return {
      valid: false,
      civilianCount,
      error: 'Include at least 1 Undercover or 1 Mr. White.',
    };
  }

  if (civilianCount < 1) {
    return {
      valid: false,
      civilianCount,
      error: 'Need at least 1 Civilian in the group.',
    };
  }

  if (undercoverCount >= civilianCount) {
    return {
      valid: false,
      civilianCount,
      error: 'Civilians must outnumber Undercovers at the start of the game.',
    };
  }

  const warning =
    civilianCount <= undercoverCount + mrWhiteCount
      ? 'Tight odds: impostors start equal to or outnumbering Civilians.'
      : undefined;

  return { valid: true, civilianCount, warning };
}

export function normalizeWordForComparison(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/['’`".,!?()\-_:;]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pluralVariants(word: string): string[] {
  const variants = new Set<string>([word]);
  if (word.length > 4 && word.endsWith('ies')) {
    variants.add(word.slice(0, -3) + 'y');
  }
  if (word.length > 4 && word.endsWith('es')) {
    variants.add(word.slice(0, -2));
  }
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) {
    variants.add(word.slice(0, -1));
  }
  return [...variants];
}

export function isWordGuessMatch(guess: string, target: string): boolean {
  const normGuess = normalizeWordForComparison(guess);
  const normTarget = normalizeWordForComparison(target);
  if (!normGuess || !normTarget) return false;
  if (normGuess === normTarget) return true;

  const targetVariants = new Set(pluralVariants(normTarget));
  return pluralVariants(normGuess).some((v) => targetVariants.has(v));
}

export function containsExactSecretWord(clue: string, secretWord: string | null): boolean {
  if (!secretWord) return false;
  const normClue = normalizeWordForComparison(clue);
  const normSecret = normalizeWordForComparison(secretWord);
  if (!normClue || !normSecret) return false;
  if (normClue === normSecret) return true;
  const clueTokens = normClue.split(' ');
  const secretTokens = normSecret.split(' ');
  if (secretTokens.length === 1) {
    const secretSet = new Set(pluralVariants(normSecret));
    return clueTokens.some((tok) =>
      pluralVariants(tok).some((v) => secretSet.has(v))
    );
  }
  return normClue.includes(normSecret);
}

export function clampTimerSeconds(value: number, min = 10, max = 300): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}
