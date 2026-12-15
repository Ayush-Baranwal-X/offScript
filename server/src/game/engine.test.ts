import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_RULES,
  isWordGuessMatch,
  validateRoleConfig,
  type RoomRules,
} from '@off-script/shared';
import { ALL_WORD_PAIRS } from '../data/wordPacks.js';
import {
  beginCluePhaseFromOrder,
  castVote,
  evaluateWinCondition,
  markReadyToVote,
  markWordSeen,
  resetToLobby,
  reshuffleIrlOrder,
  resolveMrWhiteGuess,
  sanitizeRoomForPlayer,
  startGame,
  submitClue,
  type RoomState,
  type ServerPlayer,
} from './engine.js';

function makeTestRoom(playerCount: number, overrides: Partial<RoomRules> = {}): RoomState {
  const players: ServerPlayer[] = Array.from({ length: playerCount }, (_, idx) => ({
    id: `p${idx + 1}`,
    name: `Player ${idx + 1}`,
    avatar: 'fox',
    reconnectToken: `tok-${idx + 1}`,
    isHost: idx === 0,
    isConnected: true,
    role: null,
    word: null,
    isAlive: true,
    hasSeenWord: false,
    hasGivenClueThisRound: false,
    isReadyToVote: false,
    hasVoted: false,
  }));

  return {
    code: 'TEST',
    phase: 'LOBBY',
    round: 0,
    rules: { ...structuredClone(DEFAULT_RULES), ...overrides },
    players,
    civilianWord: '',
    undercoverWord: '',
    usedWordPairKeys: new Set(),
    speakingOrder: [],
    currentTurnIndex: 0,
    phaseEndsAt: null,
    clues: [],
    votes: {},
    voteHistory: [],
    lastVoteSummary: null,
    isRevote: false,
    revoteCandidates: null,
    eliminationInfo: null,
    irlWordsRevealed: false,
    gameOver: null,
    chatMessages: [],
    reactions: {},
    createdAt: Date.now(),
    lastActivityAt: Date.now(),
  };
}

test('validateRoleConfig enforces player counts and civilian majority over undercovers', () => {
  assert.equal(validateRoleConfig(2, 1, 0).valid, false);
  assert.equal(validateRoleConfig(4, 0, 0).valid, false);
  assert.equal(validateRoleConfig(4, 2, 0).valid, false);
  assert.equal(validateRoleConfig(4, 1, 1).valid, true);
  assert.equal(validateRoleConfig(4, 1, 1).civilianCount, 2);
});

test('startGame assigns exact role counts, words, and random speakingOrder', () => {
  const room = makeTestRoom(6, { undercoverCount: 1, mrWhiteCount: 1 });
  const res = startGame(room, ALL_WORD_PAIRS);
  assert.equal(res.ok, true);
  assert.equal(room.phase, 'WORD_REVEAL');

  const civs = room.players.filter((p) => p.role === 'CIVILIAN');
  const undercovers = room.players.filter((p) => p.role === 'UNDERCOVER');
  const whites = room.players.filter((p) => p.role === 'MR_WHITE');

  assert.equal(civs.length, 4);
  assert.equal(undercovers.length, 1);
  assert.equal(whites.length, 1);

  for (const c of civs) assert.equal(c.word, room.civilianWord);
  for (const u of undercovers) assert.equal(u.word, room.undercoverWord);
  assert.equal(whites[0].word, null);
  assert.notEqual(room.civilianWord, room.undercoverWord);

  assert.equal(room.speakingOrder.length, 6);
  assert.equal(new Set(room.speakingOrder).size, 6);
});

test('blindRoleIdentity hides Civilian vs Undercover label while keeping word private', () => {
  const room = makeTestRoom(4, {
    undercoverCount: 1,
    mrWhiteCount: 0,
    blindRoleIdentity: true,
  });
  startGame(room, ALL_WORD_PAIRS);

  const civ = room.players.find((p) => p.role === 'CIVILIAN')!;
  const undercover = room.players.find((p) => p.role === 'UNDERCOVER')!;

  const civView = sanitizeRoomForPlayer(room, civ.id, []);
  const ucView = sanitizeRoomForPlayer(room, undercover.id, []);

  assert.equal(civView.myCard?.displayedRole, 'WORD_HOLDER');
  assert.equal(ucView.myCard?.displayedRole, 'WORD_HOLDER');
  assert.equal(civView.myCard?.word, room.civilianWord);
  assert.equal(ucView.myCard?.word, room.undercoverWord);

  // Neither player can see the other player's role or word
  assert.equal(civView.players.find((p) => p.id === undercover.id)?.revealedRole, undefined);
});

test('protectMrWhiteFirstTurn keeps Mr. White out of slot 0 in Round 1', () => {
  for (let i = 0; i < 25; i++) {
    const room = makeTestRoom(5, {
      undercoverCount: 1,
      mrWhiteCount: 1,
      protectMrWhiteFirstTurn: true,
    });
    startGame(room, ALL_WORD_PAIRS);
    const firstPlayer = room.players.find((p) => p.id === room.speakingOrder[0])!;
    assert.notEqual(firstPlayer.role, 'MR_WHITE');
  }
});

test('WORD_AND_ORDER_ONLY mode transitions to ORDER_REVEAL and supports reshuffling', () => {
  const room = makeTestRoom(4, {
    gameMode: 'WORD_AND_ORDER_ONLY',
    undercoverCount: 1,
    mrWhiteCount: 0,
    timersEnabled: false,
  });
  startGame(room, ALL_WORD_PAIRS);

  for (let i = 0; i < 3; i++) {
    const r = markWordSeen(room, room.players[i].id);
    assert.equal(r.transitionedToOrder, false);
  }
  const last = markWordSeen(room, room.players[3].id);
  assert.equal(last.transitionedToOrder, true);
  assert.equal(room.phase, 'ORDER_REVEAL');
  assert.equal(beginCluePhaseFromOrder(room), false);

  reshuffleIrlOrder(room);
  assert.equal(room.round, 2);
  assert.equal(room.speakingOrder.length, 4);
});

test('Skip Voting requires strict majority (> 50%) and skips elimination cleanly', () => {
  const room = makeTestRoom(4, {
    undercoverCount: 1,
    mrWhiteCount: 0,
    timersEnabled: false,
  });
  startGame(room, ALL_WORD_PAIRS);
  room.players.forEach((p) => markWordSeen(room, p.id));
  assert.equal(beginCluePhaseFromOrder(room), true);

  for (const id of room.speakingOrder) {
    submitClue(room, id, 'warm');
  }
  assert.equal(room.phase, 'DISCUSS');

  room.players.forEach((p) => markReadyToVote(room, p.id));
  assert.equal(room.phase, 'VOTE');

  // 3 out of 4 skip (> 2) -> skips voting
  castVote(room, room.players[0].id, 'SKIP');
  castVote(room, room.players[1].id, 'SKIP');
  castVote(room, room.players[2].id, 'SKIP');
  const res = castVote(room, room.players[3].id, room.players[0].id);

  assert.equal(res.ok && res.resolved, true);
  assert.equal(room.lastVoteSummary?.wasSkipped, true);
  assert.equal(room.round, 2);
  assert.equal(room.phase, 'CLUE_TURN');
  assert.equal(room.players.filter((p) => p.isAlive).length, 4);
});

test('Voting out Mr. White triggers MR_WHITE_GUESS and wins on normalized match', () => {
  const room = makeTestRoom(5, {
    undercoverCount: 1,
    mrWhiteCount: 1,
    mrWhiteGuessOnElimination: true,
  });
  startGame(room, ALL_WORD_PAIRS);
  room.civilianWord = 'Coffee';
  room.players.forEach((p) => {
    if (p.role === 'CIVILIAN') p.word = 'Coffee';
    markWordSeen(room, p.id);
  });
  beginCluePhaseFromOrder(room);
  for (const id of room.speakingOrder) {
    submitClue(room, id, 'morning');
  }
  room.players.forEach((p) => markReadyToVote(room, p.id));

  const mrWhite = room.players.find((p) => p.role === 'MR_WHITE')!;
  const others = room.players.filter((p) => p.id !== mrWhite.id);

  for (const voter of others) {
    castVote(room, voter.id, mrWhite.id);
  }
  castVote(room, mrWhite.id, others[0].id);

  assert.equal(room.phase, 'MR_WHITE_GUESS');

  const guessRes = resolveMrWhiteGuess(room, mrWhite.id, '  coffee! ');
  assert.equal(guessRes.ok && guessRes.won, true);
  assert.equal(room.phase, 'GAME_OVER');
  assert.equal(room.gameOver?.winner, 'MR_WHITE');
});

test('Mr. White wins by surviving down to final 2 players', () => {
  const room = makeTestRoom(4, { undercoverCount: 0, mrWhiteCount: 1 });
  startGame(room, ALL_WORD_PAIRS);

  const civs = room.players.filter((p) => p.role === 'CIVILIAN');
  civs[0].isAlive = false;
  civs[1].isAlive = false;

  const result = evaluateWinCondition(room);
  assert.equal(result?.winner, 'MR_WHITE');
});

test('Tie breaker REVOTE triggers a revote among tied candidates', () => {
  const room = makeTestRoom(4, {
    undercoverCount: 1,
    mrWhiteCount: 0,
    tieBreaker: 'REVOTE',
  });
  startGame(room, ALL_WORD_PAIRS);
  room.players.forEach((p) => markWordSeen(room, p.id));
  beginCluePhaseFromOrder(room);
  for (const id of room.speakingOrder) {
    submitClue(room, id, 'clue');
  }
  room.players.forEach((p) => markReadyToVote(room, p.id));

  const [p1, p2, p3, p4] = room.players;
  castVote(room, p1.id, p2.id);
  castVote(room, p3.id, p2.id);
  castVote(room, p2.id, p1.id);
  castVote(room, p4.id, p1.id);

  assert.equal(room.phase, 'VOTE');
  assert.equal(room.isRevote, true);
  assert.deepEqual(room.revoteCandidates?.sort(), [p1.id, p2.id].sort());
});

test('timersEnabled=false hides phaseEndsAt in sanitized state', () => {
  const room = makeTestRoom(4, { timersEnabled: false });
  startGame(room, ALL_WORD_PAIRS);
  room.phaseEndsAt = Date.now() + 30000;
  const view = sanitizeRoomForPlayer(room, room.players[0].id, []);
  assert.equal(view.phaseEndsAt, null);
});

test('Word guess matching handles whitespace, punctuation, and simple plurals', () => {
  assert.equal(isWordGuessMatch('coffees', 'Coffee'), true);
  assert.equal(isWordGuessMatch('  ice-cream! ', 'Ice Cream'), true);
  assert.equal(isWordGuessMatch('tea', 'Coffee'), false);
});

test('resetToLobby restores room cleanly for rematch', () => {
  const room = makeTestRoom(4);
  startGame(room, ALL_WORD_PAIRS);
  resetToLobby(room);
  assert.equal(room.phase, 'LOBBY');
  assert.equal(room.round, 0);
  assert.equal(room.players.every((p) => p.role === null && p.isAlive), true);
});

test('word packs contain high-quality unique pairs with no duplicates', () => {
  assert.ok(ALL_WORD_PAIRS.length >= 180);
  const seenPairs = new Set<string>();
  for (const pair of ALL_WORD_PAIRS) {
    assert.ok(pair.civilian.trim().length > 0);
    assert.ok(pair.undercover.trim().length > 0);
    assert.notEqual(
      pair.civilian.toLowerCase(),
      pair.undercover.toLowerCase()
    );
    const key = [pair.civilian.toLowerCase(), pair.undercover.toLowerCase()]
      .sort()
      .join('::');
    assert.equal(
      seenPairs.has(key),
      false,
      `Duplicate word pair found: ${pair.civilian} / ${pair.undercover}`
    );
    seenPairs.add(key);
  }
});
