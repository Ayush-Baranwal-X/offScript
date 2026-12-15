import {
  containsExactSecretWord,
  isWordGuessMatch,
  validateRoleConfig,
  type ChatMessage,
  type ClueEntry,
  type EliminationInfo,
  type GameOverResult,
  type GamePhase,
  type PrivatePlayerCard,
  type PublicPlayer,
  type Role,
  type RoomRules,
  type SanitizedRoomState,
  type VoteSummary,
  type WordPackSummary,
  type WordPair,
} from '@off-script/shared';

export interface ServerPlayer {
  id: string;
  name: string;
  avatar: string;
  reconnectToken: string;
  isHost: boolean;
  isConnected: boolean;
  role: Role | null;
  word: string | null;
  isAlive: boolean;
  hasSeenWord: boolean;
  hasGivenClueThisRound: boolean;
  isReadyToVote: boolean;
  hasVoted: boolean;
}

export interface RoomState {
  code: string;
  phase: GamePhase;
  round: number;
  rules: RoomRules;
  players: ServerPlayer[];
  civilianWord: string;
  undercoverWord: string;
  usedWordPairKeys: Set<string>;
  speakingOrder: string[];
  currentTurnIndex: number;
  phaseEndsAt: number | null;
  clues: ClueEntry[];
  votes: Record<string, string>;
  voteHistory: VoteSummary[];
  lastVoteSummary: VoteSummary | null;
  isRevote: boolean;
  revoteCandidates: string[] | null;
  eliminationInfo: EliminationInfo | null;
  irlWordsRevealed: boolean;
  gameOver: GameOverResult | null;
  chatMessages: ChatMessage[];
  reactions: Record<string, string>;
  createdAt: number;
  lastActivityAt: number;
}

export type RngFn = () => number;

export function shuffleArray<T>(items: readonly T[], rng: RngFn = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getAlivePlayers(room: RoomState): ServerPlayer[] {
  return room.players.filter((p) => p.isAlive);
}

export function buildSpeakingOrder(
  players: ServerPlayer[],
  rules: RoomRules,
  round: number,
  rng: RngFn = Math.random
): string[] {
  const aliveIds = players.filter((p) => p.isAlive).map((p) => p.id);
  const shuffled = shuffleArray(aliveIds, rng);

  if (round === 1 && rules.protectMrWhiteFirstTurn && shuffled.length > 1) {
    const playerMap = new Map(players.map((p) => [p.id, p]));
    const firstPlayer = playerMap.get(shuffled[0]);
    if (firstPlayer?.role === 'MR_WHITE') {
      const nonWhiteIndices = shuffled
        .map((id, idx) => ({ id, idx }))
        .filter(({ id, idx }) => idx > 0 && playerMap.get(id)?.role !== 'MR_WHITE');

      if (nonWhiteIndices.length > 0) {
        const swapPick =
          nonWhiteIndices[Math.floor(rng() * nonWhiteIndices.length)].idx;
        [shuffled[0], shuffled[swapPick]] = [shuffled[swapPick], shuffled[0]];
      }
    }
  }

  return shuffled;
}

export function selectWordPair(
  room: RoomState,
  builtInPairs: WordPair[],
  rng: RngFn = Math.random
): { civilian: string; undercover: string; key: string } {
  const customPool = room.rules.customWordPairs
    .filter((p) => p.civilian.trim() && p.undercover.trim())
    .map((p) => ({
      key: `custom:${p.id}`,
      civilian: p.civilian.trim(),
      undercover: p.undercover.trim(),
      allowSwap: false,
    }));

  const packSet = new Set(room.rules.selectedPackIds);
  const packPool = builtInPairs
    .filter((p) => packSet.has(p.packId))
    .map((p) => ({
      key: `pack:${p.id}`,
      civilian: p.civilian,
      undercover: p.undercover,
      allowSwap: true,
    }));

  // Prefer custom pairs if added alongside packs, or merge them cleanly
  const combinedPool =
    customPool.length > 0 && packPool.length === 0
      ? customPool
      : [...customPool, ...packPool];

  const pool =
    combinedPool.length > 0
      ? combinedPool
      : builtInPairs.map((p) => ({
          key: `pack:${p.id}`,
          civilian: p.civilian,
          undercover: p.undercover,
          allowSwap: true,
        }));

  let unused = pool.filter((item) => !room.usedWordPairKeys.has(item.key));
  if (unused.length === 0) {
    // All words in chosen packs were played in this room; reset history for these pools
    for (const item of pool) {
      room.usedWordPairKeys.delete(item.key);
    }
    unused = pool;
  }

  const chosen = unused[Math.floor(rng() * unused.length)];
  room.usedWordPairKeys.add(chosen.key);

  if (chosen.allowSwap && rng() < 0.5) {
    return {
      civilian: chosen.undercover,
      undercover: chosen.civilian,
      key: chosen.key,
    };
  }

  return {
    civilian: chosen.civilian,
    undercover: chosen.undercover,
    key: chosen.key,
  };
}

export function startGame(
  room: RoomState,
  builtInPairs: WordPair[],
  rng: RngFn = Math.random
): { ok: true } | { ok: false; error: string } {
  const validation = validateRoleConfig(
    room.players.length,
    room.rules.undercoverCount,
    room.rules.mrWhiteCount
  );
  if (!validation.valid) {
    return { ok: false, error: validation.error ?? 'Invalid role configuration.' };
  }

  const pair = selectWordPair(room, builtInPairs, rng);
  room.civilianWord = pair.civilian;
  room.undercoverWord = pair.undercover;

  const roles: Role[] = [
    ...Array<Role>(validation.civilianCount).fill('CIVILIAN'),
    ...Array<Role>(room.rules.undercoverCount).fill('UNDERCOVER'),
    ...Array<Role>(room.rules.mrWhiteCount).fill('MR_WHITE'),
  ];
  const shuffledRoles = shuffleArray(roles, rng);

  room.players.forEach((player, idx) => {
    const role = shuffledRoles[idx];
    player.role = role;
    player.word =
      role === 'CIVILIAN'
        ? room.civilianWord
        : role === 'UNDERCOVER'
          ? room.undercoverWord
          : null;
    player.isAlive = true;
    player.hasSeenWord = false;
    player.hasGivenClueThisRound = false;
    player.isReadyToVote = false;
    player.hasVoted = false;
  });

  room.round = 1;
  room.speakingOrder = buildSpeakingOrder(room.players, room.rules, 1, rng);
  room.currentTurnIndex = 0;
  room.clues = [];
  room.votes = {};
  room.voteHistory = [];
  room.lastVoteSummary = null;
  room.isRevote = false;
  room.revoteCandidates = null;
  room.eliminationInfo = null;
  room.irlWordsRevealed = false;
  room.gameOver = null;
  room.reactions = {};
  room.phase = 'WORD_REVEAL';
  room.lastActivityAt = Date.now();

  return { ok: true };
}

export function markWordSeen(
  room: RoomState,
  playerId: string
): { transitionedToOrder: boolean } {
  if (room.phase !== 'WORD_REVEAL') {
    return { transitionedToOrder: false };
  }
  const player = room.players.find((p) => p.id === playerId);
  if (player) {
    player.hasSeenWord = true;
  }

  const allSeen = room.players.every((p) => p.hasSeenWord);
  if (allSeen) {
    room.phase = 'ORDER_REVEAL';
    room.lastActivityAt = Date.now();
    return { transitionedToOrder: true };
  }
  return { transitionedToOrder: false };
}

export function forceAllWordsSeen(room: RoomState): void {
  if (room.phase !== 'WORD_REVEAL') return;
  for (const player of room.players) {
    player.hasSeenWord = true;
  }
  room.phase = 'ORDER_REVEAL';
  room.lastActivityAt = Date.now();
}

export function beginCluePhaseFromOrder(room: RoomState): boolean {
  if (room.phase !== 'ORDER_REVEAL') return false;
  if (room.rules.gameMode !== 'FULL_ONLINE') return false;

  prepareRoundClueTurn(room);
  return true;
}

export function prepareRoundClueTurn(room: RoomState): void {
  for (const p of room.players) {
    p.hasGivenClueThisRound = false;
    p.isReadyToVote = false;
    p.hasVoted = false;
  }
  room.votes = {};
  room.isRevote = false;
  room.revoteCandidates = null;

  // Filter speakingOrder to alive players only
  const aliveSet = new Set(getAlivePlayers(room).map((p) => p.id));
  room.speakingOrder = room.speakingOrder.filter((id) => aliveSet.has(id));
  room.currentTurnIndex = 0;
  room.phase = 'CLUE_TURN';
  room.lastActivityAt = Date.now();
}

export function getCurrentTurnPlayerId(room: RoomState): string | null {
  if (room.phase !== 'CLUE_TURN') return null;
  return room.speakingOrder[room.currentTurnIndex] ?? null;
}

export function submitClue(
  room: RoomState,
  playerId: string,
  rawText: string,
  timedOut = false
): { ok: true; phaseChangedToDiscuss: boolean } | { ok: false; error: string } {
  if (room.phase !== 'CLUE_TURN') {
    return { ok: false, error: 'Not currently in clue phase.' };
  }
  const activeId = getCurrentTurnPlayerId(room);
  if (activeId !== playerId) {
    return { ok: false, error: 'It is not your turn to give a clue.' };
  }
  const player = room.players.find((p) => p.id === playerId && p.isAlive);
  if (!player) {
    return { ok: false, error: 'Player not found or eliminated.' };
  }

  let clueText = rawText.trim().replace(/\s+/g, ' ');
  if (timedOut) {
    clueText = '(No clue given)';
  } else {
    if (!clueText) {
      return { ok: false, error: 'Please enter a clue word or short phrase.' };
    }
    if (clueText.length > 48) {
      return { ok: false, error: 'Clue must be 48 characters or fewer.' };
    }
    if (
      room.rules.preventExactWordClue &&
      containsExactSecretWord(clueText, player.word)
    ) {
      return {
        ok: false,
        error: 'Your clue cannot contain your secret word!',
      };
    }
  }

  room.clues.push({
    id: `clue-${room.round}-${playerId}-${Date.now()}`,
    round: room.round,
    playerId: player.id,
    playerName: player.name,
    text: clueText,
    timedOut,
    createdAt: Date.now(),
  });
  player.hasGivenClueThisRound = true;
  room.lastActivityAt = Date.now();

  if (room.currentTurnIndex + 1 >= room.speakingOrder.length) {
    room.phase = 'DISCUSS';
    return { ok: true, phaseChangedToDiscuss: true };
  }

  room.currentTurnIndex += 1;
  return { ok: true, phaseChangedToDiscuss: false };
}

export function markReadyToVote(
  room: RoomState,
  playerId: string
): { transitionedToVote: boolean } {
  if (room.phase !== 'DISCUSS') return { transitionedToVote: false };
  const player = room.players.find((p) => p.id === playerId && p.isAlive);
  if (!player) return { transitionedToVote: false };

  player.isReadyToVote = true;
  const alivePlayers = getAlivePlayers(room);
  const allReady = alivePlayers.every((p) => p.isReadyToVote);

  if (allReady) {
    startVotePhase(room);
    return { transitionedToVote: true };
  }
  return { transitionedToVote: false };
}

export function startVotePhase(room: RoomState): void {
  for (const p of room.players) {
    p.hasVoted = false;
  }
  room.votes = {};
  room.isRevote = false;
  room.revoteCandidates = null;
  room.phase = 'VOTE';
  room.lastActivityAt = Date.now();
}

export function castVote(
  room: RoomState,
  voterId: string,
  target: string
): { ok: true; resolved: boolean } | { ok: false; error: string } {
  if (room.phase !== 'VOTE') {
    return { ok: false, error: 'Voting is not currently open.' };
  }
  const voter = room.players.find((p) => p.id === voterId && p.isAlive);
  if (!voter) {
    return { ok: false, error: 'Only surviving players may vote.' };
  }

  if (target !== 'SKIP') {
    if (target === voterId) {
      return { ok: false, error: 'You cannot vote for yourself.' };
    }
    const targetPlayer = room.players.find((p) => p.id === target && p.isAlive);
    if (!targetPlayer) {
      return { ok: false, error: 'Invalid vote target.' };
    }
    if (room.revoteCandidates && !room.revoteCandidates.includes(target)) {
      return { ok: false, error: 'Please vote for one of the tied candidates or Skip.' };
    }
  }

  room.votes[voterId] = target;
  voter.hasVoted = true;
  room.lastActivityAt = Date.now();

  const alivePlayers = getAlivePlayers(room);
  const allVoted = alivePlayers.every((p) => p.hasVoted);
  if (allVoted) {
    resolveVotes(room);
    return { ok: true, resolved: true };
  }

  return { ok: true, resolved: false };
}

export function resolveVotes(room: RoomState, rng: RngFn = Math.random): void {
  if (room.phase !== 'VOTE') return;

  const alivePlayers = getAlivePlayers(room);
  const aliveCount = alivePlayers.length;
  let skipCount = 0;
  const tallies: Record<string, number> = {};

  for (const p of alivePlayers) {
    if (!room.revoteCandidates || room.revoteCandidates.includes(p.id)) {
      tallies[p.id] = 0;
    }
  }

  for (const [voterId, target] of Object.entries(room.votes)) {
    if (!alivePlayers.some((p) => p.id === voterId)) continue;
    if (target === 'SKIP') {
      skipCount += 1;
    } else if (target in tallies) {
      tallies[target] += 1;
    }
  }

  const ballots = room.rules.anonymousVoting ? undefined : { ...room.votes };

  // Strict majority (> 50% of alive players) skips voting
  if (skipCount > aliveCount / 2) {
    const summary: VoteSummary = {
      round: room.round,
      wasSkipped: true,
      wasTie: false,
      isRevote: room.isRevote,
      skipCount,
      aliveCountAtVote: aliveCount,
      tallies,
      ballots,
      eliminatedPlayerId: null,
    };
    room.lastVoteSummary = summary;
    room.voteHistory.push(summary);
    room.eliminationInfo = null;
    advanceToNextRound(room, rng);
    return;
  }

  const entries = Object.entries(tallies);
  const maxVotes = entries.reduce((max, [, count]) => Math.max(max, count), 0);

  if (maxVotes === 0) {
    const summary: VoteSummary = {
      round: room.round,
      wasSkipped: true,
      wasTie: false,
      isRevote: room.isRevote,
      skipCount,
      aliveCountAtVote: aliveCount,
      tallies,
      ballots,
      eliminatedPlayerId: null,
    };
    room.lastVoteSummary = summary;
    room.voteHistory.push(summary);
    room.eliminationInfo = null;
    advanceToNextRound(room, rng);
    return;
  }

  const topCandidates = entries
    .filter(([, count]) => count === maxVotes)
    .map(([id]) => id);

  if (topCandidates.length > 1) {
    const summary: VoteSummary = {
      round: room.round,
      wasSkipped: false,
      wasTie: true,
      isRevote: room.isRevote,
      skipCount,
      aliveCountAtVote: aliveCount,
      tallies,
      ballots,
      eliminatedPlayerId: null,
    };
    room.lastVoteSummary = summary;
    room.voteHistory.push(summary);

    if (room.rules.tieBreaker === 'REVOTE' && !room.isRevote) {
      room.isRevote = true;
      room.revoteCandidates = topCandidates;
      room.votes = {};
      for (const p of room.players) {
        p.hasVoted = false;
      }
      room.phase = 'VOTE';
      room.lastActivityAt = Date.now();
      return;
    }

    room.eliminationInfo = null;
    advanceToNextRound(room, rng);
    return;
  }

  // Single player eliminated
  const eliminatedId = topCandidates[0];
  const eliminated = room.players.find((p) => p.id === eliminatedId)!;
  eliminated.isAlive = false;

  const summary: VoteSummary = {
    round: room.round,
    wasSkipped: false,
    wasTie: false,
    isRevote: room.isRevote,
    skipCount,
    aliveCountAtVote: aliveCount,
    tallies,
    ballots,
    eliminatedPlayerId: eliminated.id,
  };
  room.lastVoteSummary = summary;
  room.voteHistory.push(summary);

  const awaitingMrWhiteGuess =
    eliminated.role === 'MR_WHITE' && room.rules.mrWhiteGuessOnElimination;

  room.eliminationInfo = {
    playerId: eliminated.id,
    playerName: eliminated.name,
    role: eliminated.role!,
    word: room.rules.revealEliminatedWord ? eliminated.word : null,
    awaitingMrWhiteGuess,
  };

  if (awaitingMrWhiteGuess) {
    room.phase = 'MR_WHITE_GUESS';
    room.lastActivityAt = Date.now();
    return;
  }

  const gameOver = evaluateWinCondition(room);
  if (gameOver) {
    room.gameOver = gameOver;
    room.phase = 'GAME_OVER';
  } else {
    room.phase = 'ELIMINATION_REVEAL';
  }
  room.lastActivityAt = Date.now();
}

export function resolveMrWhiteGuess(
  room: RoomState,
  playerId: string,
  guess: string,
  timedOut = false
): { ok: true; won: boolean } | { ok: false; error: string } {
  if (room.phase !== 'MR_WHITE_GUESS' || !room.eliminationInfo) {
    return { ok: false, error: 'Not awaiting a Mr. White guess.' };
  }
  if (room.eliminationInfo.playerId !== playerId) {
    return { ok: false, error: 'Only the eliminated Mr. White can submit a guess.' };
  }

  const trimmed = guess.trim();
  if (!timedOut && !trimmed) {
    return { ok: false, error: 'Enter your guess for the Civilians’ word.' };
  }

  if (!timedOut && isWordGuessMatch(trimmed, room.civilianWord)) {
    room.eliminationInfo.awaitingMrWhiteGuess = false;
    room.eliminationInfo.mrWhiteAttemptedGuess = trimmed;
    room.gameOver = {
      winner: 'MR_WHITE',
      reason: `${room.eliminationInfo.playerName} (Mr. White) was voted out and guessed "${room.civilianWord}" correctly!`,
      winningPlayerIds: [playerId],
      civilianWord: room.civilianWord,
      undercoverWord: room.undercoverWord,
      mrWhiteGuess: trimmed,
    };
    room.phase = 'GAME_OVER';
    room.lastActivityAt = Date.now();
    return { ok: true, won: true };
  }

  room.eliminationInfo.awaitingMrWhiteGuess = false;
  room.eliminationInfo.mrWhiteAttemptedGuess = timedOut
    ? '(Timed out)'
    : trimmed;

  const gameOver = evaluateWinCondition(room);
  if (gameOver) {
    room.gameOver = gameOver;
    room.phase = 'GAME_OVER';
  } else {
    room.phase = 'ELIMINATION_REVEAL';
  }
  room.lastActivityAt = Date.now();
  return { ok: true, won: false };
}

export function evaluateWinCondition(room: RoomState): GameOverResult | null {
  const alive = getAlivePlayers(room);
  const aliveCivilians = alive.filter((p) => p.role === 'CIVILIAN');
  const aliveUndercovers = alive.filter((p) => p.role === 'UNDERCOVER');
  const aliveMrWhites = alive.filter((p) => p.role === 'MR_WHITE');

  // 1. Civilians win when all Undercovers and Mr. Whites are eliminated
  if (aliveUndercovers.length === 0 && aliveMrWhites.length === 0) {
    return {
      winner: 'CIVILIAN',
      reason: 'All Undercovers and Mr. Whites have been eliminated!',
      winningPlayerIds: room.players
        .filter((p) => p.role === 'CIVILIAN')
        .map((p) => p.id),
      civilianWord: room.civilianWord,
      undercoverWord: room.undercoverWord,
    };
  }

  // 2. Mr. White wins by surviving until only Mr. White and one other person remain
  if (aliveMrWhites.length > 0 && alive.length <= 2) {
    return {
      winner: 'MR_WHITE',
      reason:
        aliveMrWhites.length === 1
          ? `${aliveMrWhites[0].name} (Mr. White) survived down to the final two!`
          : 'Mr. White survived down to the final two!',
      winningPlayerIds: aliveMrWhites.map((p) => p.id),
      civilianWord: room.civilianWord,
      undercoverWord: room.undercoverWord,
    };
  }

  // 3. Undercovers win when they equal or outnumber remaining Civilians
  if (
    aliveUndercovers.length > 0 &&
    aliveUndercovers.length >= aliveCivilians.length
  ) {
    return {
      winner: 'UNDERCOVER',
      reason:
        'Undercovers survived until they equaled or outnumbered the Civilians!',
      winningPlayerIds: room.players
        .filter((p) => p.role === 'UNDERCOVER')
        .map((p) => p.id),
      civilianWord: room.civilianWord,
      undercoverWord: room.undercoverWord,
    };
  }

  return null;
}

export function advanceToNextRound(
  room: RoomState,
  rng: RngFn = Math.random
): void {
  room.round += 1;
  room.eliminationInfo = null;
  if (room.rules.reshuffleOrderEachRound) {
    room.speakingOrder = buildSpeakingOrder(room.players, room.rules, room.round, rng);
    if (room.rules.gameMode === 'FULL_ONLINE') {
      prepareRoundClueTurn(room);
      return;
    }
  }
  prepareRoundClueTurn(room);
}

export function reshuffleIrlOrder(room: RoomState, rng: RngFn = Math.random): void {
  if (room.rules.gameMode !== 'WORD_AND_ORDER_ONLY') return;
  room.round += 1;
  room.speakingOrder = buildSpeakingOrder(room.players, room.rules, room.round, rng);
  room.lastActivityAt = Date.now();
}

export function resetToLobby(room: RoomState): void {
  room.phase = 'LOBBY';
  room.round = 0;
  room.phaseEndsAt = null;
  room.speakingOrder = [];
  room.currentTurnIndex = 0;
  room.clues = [];
  room.votes = {};
  room.voteHistory = [];
  room.lastVoteSummary = null;
  room.isRevote = false;
  room.revoteCandidates = null;
  room.eliminationInfo = null;
  room.irlWordsRevealed = false;
  room.gameOver = null;
  room.reactions = {};
  for (const p of room.players) {
    p.role = null;
    p.word = null;
    p.isAlive = true;
    p.hasSeenWord = false;
    p.hasGivenClueThisRound = false;
    p.isReadyToVote = false;
    p.hasVoted = false;
  }
  room.lastActivityAt = Date.now();
}

export function sanitizeRoomForPlayer(
  room: RoomState,
  viewerId: string,
  availablePacks: WordPackSummary[]
): SanitizedRoomState {
  const viewer = room.players.find((p) => p.id === viewerId);
  const fullReveal =
    room.phase === 'GAME_OVER' ||
    (room.rules.gameMode === 'WORD_AND_ORDER_ONLY' && room.irlWordsRevealed);

  const players: PublicPlayer[] = room.players.map((p) => {
    const base: PublicPlayer = {
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      isHost: p.isHost,
      isConnected: p.isConnected,
      isAlive: p.isAlive,
      hasSeenWord: p.hasSeenWord,
      hasGivenClueThisRound: p.hasGivenClueThisRound,
      isReadyToVote: p.isReadyToVote,
      hasVoted: p.hasVoted,
    };

    if (fullReveal && p.role) {
      base.revealedRole = p.role;
      base.revealedWord = p.word;
    } else if (!p.isAlive && p.role) {
      base.revealedRole = p.role;
      if (room.rules.revealEliminatedWord) {
        base.revealedWord = p.word;
      }
    }

    return base;
  });

  let myCard: PrivatePlayerCard | null = null;
  if (viewer && viewer.role && room.phase !== 'LOBBY') {
    const hideTeam =
      room.rules.blindRoleIdentity &&
      (viewer.role === 'CIVILIAN' || viewer.role === 'UNDERCOVER');
    myCard = {
      displayedRole: hideTeam ? 'WORD_HOLDER' : viewer.role,
      word: viewer.word,
    };
  }

  const visibleMessages = room.chatMessages.filter((msg) => {
    if (!msg.isGhost) return true;
    // Ghosts and post-game players can read ghost chat
    return fullReveal || (viewer ? !viewer.isAlive : false);
  });

  return {
    code: room.code,
    phase: room.phase,
    round: room.round,
    rules: room.rules,
    players,
    myPlayerId: viewerId,
    myCard,
    speakingOrder: room.speakingOrder,
    currentTurnPlayerId: getCurrentTurnPlayerId(room),
    phaseEndsAt: room.rules.timersEnabled ? room.phaseEndsAt : null,
    clues: room.clues,
    voteHistory: room.voteHistory,
    lastVoteSummary: room.lastVoteSummary,
    revoteCandidates: room.revoteCandidates,
    eliminationInfo: room.eliminationInfo,
    irlWordsRevealed: room.irlWordsRevealed,
    irlWordPair: fullReveal
      ? { civilian: room.civilianWord, undercover: room.undercoverWord }
      : null,
    gameOver: room.gameOver,
    chatMessages: visibleMessages,
    reactions: room.reactions,
    availablePacks,
  };
}
