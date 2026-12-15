export type Role = 'CIVILIAN' | 'UNDERCOVER' | 'MR_WHITE';

export type DisplayedRole = Role | 'WORD_HOLDER';

export type GameMode = 'FULL_ONLINE' | 'WORD_AND_ORDER_ONLY';

export type GamePhase =
  | 'LOBBY'
  | 'WORD_REVEAL'
  | 'ORDER_REVEAL'
  | 'CLUE_TURN'
  | 'DISCUSS'
  | 'VOTE'
  | 'ELIMINATION_REVEAL'
  | 'MR_WHITE_GUESS'
  | 'GAME_OVER';

export type TieBreakerMode = 'NO_ELIMINATION' | 'REVOTE';

export interface TimerDurations {
  wordRevealSec: number;
  clueTurnSec: number;
  discussSec: number;
  voteSec: number;
  mrWhiteGuessSec: number;
}

export interface CustomWordPair {
  id: string;
  civilian: string;
  undercover: string;
}

export interface RoomRules {
  gameMode: GameMode;
  undercoverCount: number;
  mrWhiteCount: number;
  timersEnabled: boolean;
  timers: TimerDurations;
  revealEliminatedWord: boolean;
  blindRoleIdentity: boolean;
  mrWhiteGuessOnElimination: boolean;
  reshuffleOrderEachRound: boolean;
  protectMrWhiteFirstTurn: boolean;
  preventExactWordClue: boolean;
  tieBreaker: TieBreakerMode;
  anonymousVoting: boolean;
  allowGhostChat: boolean;
  selectedPackIds: string[];
  customWordPairs: CustomWordPair[];
}

export interface WordPackSummary {
  id: string;
  name: string;
  description: string;
  emoji: string;
  count: number;
}

export interface WordPair {
  id: string;
  civilian: string;
  undercover: string;
  packId: string;
}

export interface PublicPlayer {
  id: string;
  name: string;
  avatar: string;
  isHost: boolean;
  isConnected: boolean;
  isAlive: boolean;
  hasSeenWord: boolean;
  hasGivenClueThisRound: boolean;
  isReadyToVote: boolean;
  hasVoted: boolean;
  revealedRole?: Role;
  revealedWord?: string | null;
}

export interface PrivatePlayerCard {
  displayedRole: DisplayedRole;
  word: string | null;
}

export interface ClueEntry {
  id: string;
  round: number;
  playerId: string;
  playerName: string;
  text: string;
  timedOut: boolean;
  createdAt: number;
}

export interface VoteSummary {
  round: number;
  wasSkipped: boolean;
  wasTie: boolean;
  isRevote: boolean;
  skipCount: number;
  aliveCountAtVote: number;
  tallies: Record<string, number>;
  ballots?: Record<string, string>;
  eliminatedPlayerId: string | null;
}

export interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  avatar: string;
  text: string;
  isGhost: boolean;
  isSystem?: boolean;
  createdAt: number;
}

export interface EliminationInfo {
  playerId: string;
  playerName: string;
  role: Role;
  word: string | null;
  awaitingMrWhiteGuess: boolean;
  mrWhiteAttemptedGuess?: string;
}

export interface GameOverResult {
  winner: 'CIVILIAN' | 'UNDERCOVER' | 'MR_WHITE';
  reason: string;
  winningPlayerIds: string[];
  civilianWord: string;
  undercoverWord: string;
  mrWhiteGuess?: string;
}

export interface SanitizedRoomState {
  code: string;
  phase: GamePhase;
  round: number;
  rules: RoomRules;
  players: PublicPlayer[];
  myPlayerId: string;
  myCard: PrivatePlayerCard | null;
  speakingOrder: string[];
  currentTurnPlayerId: string | null;
  phaseEndsAt: number | null;
  clues: ClueEntry[];
  voteHistory: VoteSummary[];
  lastVoteSummary: VoteSummary | null;
  revoteCandidates: string[] | null;
  eliminationInfo: EliminationInfo | null;
  irlWordsRevealed: boolean;
  irlWordPair: { civilian: string; undercover: string } | null;
  gameOver: GameOverResult | null;
  chatMessages: ChatMessage[];
  reactions: Record<string, string>;
  availablePacks: WordPackSummary[];
}

export interface CreateRoomPayload {
  playerName: string;
  avatar: string;
}

export interface JoinRoomPayload {
  code: string;
  playerName: string;
  avatar: string;
}

export interface ReconnectRoomPayload {
  code: string;
  playerId: string;
  reconnectToken: string;
}

export interface RoomJoinedAck {
  ok: boolean;
  error?: string;
  code?: string;
  playerId?: string;
  reconnectToken?: string;
}

export interface GenericAck {
  ok: boolean;
  error?: string;
}
