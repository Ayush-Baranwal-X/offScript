import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';
import type {
  CreateRoomPayload,
  GenericAck,
  JoinRoomPayload,
  ReconnectRoomPayload,
  RoomJoinedAck,
  RoomRules,
} from '@off-script/shared';
import { ALL_WORD_PACKS, ALL_WORD_PAIRS } from './data/wordPacks.js';
import {
  advanceToNextRound,
  beginCluePhaseFromOrder,
  castVote,
  forceAllWordsSeen,
  markReadyToVote,
  markWordSeen,
  resetToLobby,
  reshuffleIrlOrder,
  resolveMrWhiteGuess,
  resolveVotes,
  sanitizeRoomForPlayer,
  startGame,
  startVotePhase,
  submitClue,
  type RoomState,
} from './game/engine.js';
import { RoomManager } from './game/roomManager.js';
import { RoomTimerManager } from './game/timers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3001);

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const roomManager = new RoomManager();
const timerManager = new RoomTimerManager();

function emitRoomState(room: RoomState): void {
  const members = roomManager.getSocketIdsInRoom(room.code);
  for (const { socketId, playerId } of members) {
    const state = sanitizeRoomForPlayer(room, playerId, ALL_WORD_PACKS);
    io.to(socketId).emit('room:state', state);
  }
}

function addSystemMessage(room: RoomState, text: string): void {
  room.chatMessages.push({
    id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    playerId: 'system',
    playerName: 'Off Script',
    avatar: 'owl',
    text,
    isGhost: false,
    isSystem: true,
    createdAt: Date.now(),
  });
  if (room.chatMessages.length > 150) {
    room.chatMessages.splice(0, room.chatMessages.length - 150);
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, name: 'Off Script', packs: ALL_WORD_PACKS.length });
});

app.get('/api/packs', (_req, res) => {
  res.json({ packs: ALL_WORD_PACKS });
});

// Serve built client in production
const clientDistPath = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      return next();
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

io.on('connection', (socket) => {
  socket.on(
    'room:create',
    (payload: CreateRoomPayload, ack?: (res: RoomJoinedAck) => void) => {
      const name = (payload?.playerName ?? '').trim();
      if (!name) {
        ack?.({ ok: false, error: 'Please enter a nickname.' });
        return;
      }

      const { room, player } = roomManager.createRoom(
        socket.id,
        name,
        payload.avatar
      );
      addSystemMessage(room, `${player.name} opened the room.`);
      emitRoomState(room);
      ack?.({
        ok: true,
        code: room.code,
        playerId: player.id,
        reconnectToken: player.reconnectToken,
      });
    }
  );

  socket.on(
    'room:join',
    (payload: JoinRoomPayload, ack?: (res: RoomJoinedAck) => void) => {
      const res = roomManager.joinRoom(
        socket.id,
        payload?.code ?? '',
        payload?.playerName ?? '',
        payload?.avatar ?? 'fox'
      );
      if (!res.ok) {
        ack?.({ ok: false, error: res.error });
        return;
      }
      addSystemMessage(res.room, `${res.player.name} joined the room.`);
      emitRoomState(res.room);
      ack?.({
        ok: true,
        code: res.room.code,
        playerId: res.player.id,
        reconnectToken: res.player.reconnectToken,
      });
    }
  );

  socket.on(
    'room:reconnect',
    (payload: ReconnectRoomPayload, ack?: (res: RoomJoinedAck) => void) => {
      const res = roomManager.reconnectPlayer(
        socket.id,
        payload?.code ?? '',
        payload?.playerId ?? '',
        payload?.reconnectToken ?? ''
      );
      if (!res.ok) {
        ack?.({ ok: false, error: res.error });
        return;
      }
      emitRoomState(res.room);
      ack?.({
        ok: true,
        code: res.room.code,
        playerId: res.player.id,
        reconnectToken: res.player.reconnectToken,
      });
    }
  );

  socket.on('room:leave', (ack?: (res: GenericAck) => void) => {
    const res = roomManager.leaveRoom(socket.id);
    if (res) {
      addSystemMessage(res.room, `${res.playerName} left the room.`);
      emitRoomState(res.room);
    }
    ack?.({ ok: true });
  });

  socket.on(
    'room:kick',
    (payload: { targetPlayerId: string }, ack?: (res: GenericAck) => void) => {
      const ctx = roomManager.getBySocket(socket.id);
      if (!ctx || !ctx.player.isHost) {
        ack?.({ ok: false, error: 'Only the host can remove players.' });
        return;
      }
      const target = ctx.room.players.find(
        (p) => p.id === payload?.targetPlayerId
      );
      const targetSockets = roomManager
        .getSocketIdsInRoom(ctx.room.code)
        .filter((m) => m.playerId === payload?.targetPlayerId);

      const kicked = roomManager.kickPlayer(ctx.room, payload?.targetPlayerId);
      if (!kicked) {
        ack?.({ ok: false, error: 'Unable to remove player right now.' });
        return;
      }
      for (const s of targetSockets) {
        io.to(s.socketId).emit('room:kicked', {
          reason: 'The host removed you from the room.',
        });
      }
      if (target) {
        addSystemMessage(ctx.room, `${target.name} was removed from the lobby.`);
      }
      emitRoomState(ctx.room);
      ack?.({ ok: true });
    }
  );

  socket.on(
    'rules:update',
    (payload: Partial<RoomRules>, ack?: (res: GenericAck) => void) => {
      const ctx = roomManager.getBySocket(socket.id);
      if (!ctx) {
        ack?.({ ok: false, error: 'Not in a room.' });
        return;
      }
      if (!ctx.player.isHost) {
        ack?.({ ok: false, error: 'Only the host can update room rules.' });
        return;
      }
      if (ctx.room.phase !== 'LOBBY') {
        ack?.({ ok: false, error: 'Rules can only be edited in the lobby.' });
        return;
      }
      roomManager.updateRules(ctx.room, payload ?? {});
      emitRoomState(ctx.room);
      ack?.({ ok: true });
    }
  );

  socket.on('game:start', (ack?: (res: GenericAck) => void) => {
    const ctx = roomManager.getBySocket(socket.id);
    if (!ctx) {
      ack?.({ ok: false, error: 'Not in a room.' });
      return;
    }
    if (!ctx.player.isHost) {
      ack?.({ ok: false, error: 'Only the host can start the game.' });
      return;
    }
    if (ctx.room.phase !== 'LOBBY' && ctx.room.phase !== 'GAME_OVER') {
      ack?.({ ok: false, error: 'Game is already running.' });
      return;
    }

    const result = startGame(ctx.room, ALL_WORD_PAIRS);
    if (!result.ok) {
      ack?.({ ok: false, error: result.error });
      return;
    }

    addSystemMessage(
      ctx.room,
      'New game started! Check your secret card privately.'
    );
    timerManager.scheduleForCurrentPhase(ctx.room, emitRoomState);
    emitRoomState(ctx.room);
    ack?.({ ok: true });
  });

  socket.on('game:markWordSeen', (ack?: (res: GenericAck) => void) => {
    const ctx = roomManager.getBySocket(socket.id);
    if (!ctx) return ack?.({ ok: false, error: 'Not in a room.' });

    const { transitionedToOrder } = markWordSeen(ctx.room, ctx.player.id);
    if (transitionedToOrder) {
      addSystemMessage(
        ctx.room,
        'Everyone has seen their words — here is the randomized playing order!'
      );
      timerManager.scheduleForCurrentPhase(ctx.room, emitRoomState);
    }
    emitRoomState(ctx.room);
    ack?.({ ok: true });
  });

  socket.on('game:beginRoundFromOrder', (ack?: (res: GenericAck) => void) => {
    const ctx = roomManager.getBySocket(socket.id);
    if (!ctx) return ack?.({ ok: false, error: 'Not in a room.' });
    if (!ctx.player.isHost) {
      return ack?.({ ok: false, error: 'Only the host can start the round.' });
    }
    if (beginCluePhaseFromOrder(ctx.room)) {
      timerManager.scheduleForCurrentPhase(ctx.room, emitRoomState);
      emitRoomState(ctx.room);
    }
    ack?.({ ok: true });
  });

  socket.on(
    'game:clue',
    (payload: { text: string }, ack?: (res: GenericAck) => void) => {
      const ctx = roomManager.getBySocket(socket.id);
      if (!ctx) return ack?.({ ok: false, error: 'Not in a room.' });

      const res = submitClue(ctx.room, ctx.player.id, payload?.text ?? '');
      if (!res.ok) {
        return ack?.({ ok: false, error: res.error });
      }
      if (res.phaseChangedToDiscuss) {
        addSystemMessage(
          ctx.room,
          `All clues for Round ${ctx.room.round} are in! Discuss who sounds off script.`
        );
      }
      timerManager.scheduleForCurrentPhase(ctx.room, emitRoomState);
      emitRoomState(ctx.room);
      ack?.({ ok: true });
    }
  );

  socket.on('game:readyToVote', (ack?: (res: GenericAck) => void) => {
    const ctx = roomManager.getBySocket(socket.id);
    if (!ctx) return ack?.({ ok: false, error: 'Not in a room.' });

    const { transitionedToVote } = markReadyToVote(ctx.room, ctx.player.id);
    if (transitionedToVote) {
      addSystemMessage(ctx.room, 'Voting is now open!');
      timerManager.scheduleForCurrentPhase(ctx.room, emitRoomState);
    }
    emitRoomState(ctx.room);
    ack?.({ ok: true });
  });

  socket.on('game:startVoteNow', (ack?: (res: GenericAck) => void) => {
    const ctx = roomManager.getBySocket(socket.id);
    if (!ctx || !ctx.player.isHost) {
      return ack?.({ ok: false, error: 'Only the host can open voting.' });
    }
    if (ctx.room.phase === 'DISCUSS') {
      startVotePhase(ctx.room);
      addSystemMessage(ctx.room, 'Voting is now open!');
      timerManager.scheduleForCurrentPhase(ctx.room, emitRoomState);
      emitRoomState(ctx.room);
    }
    ack?.({ ok: true });
  });

  socket.on(
    'game:vote',
    (payload: { target: string }, ack?: (res: GenericAck) => void) => {
      const ctx = roomManager.getBySocket(socket.id);
      if (!ctx) return ack?.({ ok: false, error: 'Not in a room.' });

      const prevPhase = ctx.room.phase;
      const prevRevote = ctx.room.isRevote;
      const res = castVote(ctx.room, ctx.player.id, payload?.target ?? '');
      if (!res.ok) {
        return ack?.({ ok: false, error: res.error });
      }

      if (res.resolved) {
        const summary = ctx.room.lastVoteSummary;
        if (summary?.wasSkipped) {
          addSystemMessage(
            ctx.room,
            `Majority chose to skip voting (${summary.skipCount}/${summary.aliveCountAtVote}). Moving to Round ${ctx.room.round}.`
          );
        } else if (summary?.wasTie && ctx.room.phase === 'VOTE' && !prevRevote) {
          addSystemMessage(
            ctx.room,
            'Tie vote! Time for a revote among the tied players.'
          );
        } else if (summary?.wasTie) {
          addSystemMessage(
            ctx.room,
            `Tie vote — nobody was eliminated. Moving to Round ${ctx.room.round}.`
          );
        } else if (ctx.room.eliminationInfo) {
          addSystemMessage(
            ctx.room,
            `${ctx.room.eliminationInfo.playerName} was eliminated (${ctx.room.eliminationInfo.role.replace('_', ' ')}).`
          );
        }

        if (prevPhase !== ctx.room.phase || ctx.room.isRevote !== prevRevote) {
          timerManager.scheduleForCurrentPhase(ctx.room, emitRoomState);
        }
      }

      emitRoomState(ctx.room);
      ack?.({ ok: true });
    }
  );

  socket.on(
    'game:mrWhiteGuess',
    (payload: { guess: string }, ack?: (res: GenericAck) => void) => {
      const ctx = roomManager.getBySocket(socket.id);
      if (!ctx) return ack?.({ ok: false, error: 'Not in a room.' });

      const res = resolveMrWhiteGuess(
        ctx.room,
        ctx.player.id,
        payload?.guess ?? ''
      );
      if (!res.ok) {
        return ack?.({ ok: false, error: res.error });
      }
      if (res.won) {
        addSystemMessage(
          ctx.room,
          `${ctx.player.name} guessed "${ctx.room.civilianWord}" and won the game!`
        );
      } else {
        addSystemMessage(
          ctx.room,
          `${ctx.player.name} guessed "${payload?.guess?.trim()}" — not the word!`
        );
      }
      timerManager.scheduleForCurrentPhase(ctx.room, emitRoomState);
      emitRoomState(ctx.room);
      ack?.({ ok: true });
    }
  );

  socket.on('game:continueAfterElimination', (ack?: (res: GenericAck) => void) => {
    const ctx = roomManager.getBySocket(socket.id);
    if (!ctx || !ctx.player.isHost) {
      return ack?.({ ok: false, error: 'Only the host can continue.' });
    }
    if (ctx.room.phase === 'ELIMINATION_REVEAL') {
      advanceToNextRound(ctx.room);
      timerManager.scheduleForCurrentPhase(ctx.room, emitRoomState);
      emitRoomState(ctx.room);
    }
    ack?.({ ok: true });
  });

  socket.on('game:hostForceAdvance', (ack?: (res: GenericAck) => void) => {
    const ctx = roomManager.getBySocket(socket.id);
    if (!ctx || !ctx.player.isHost) {
      return ack?.({ ok: false, error: 'Only the host can advance.' });
    }
    const room = ctx.room;
    if (room.phase === 'WORD_REVEAL') {
      forceAllWordsSeen(room);
    } else if (room.phase === 'ORDER_REVEAL') {
      beginCluePhaseFromOrder(room);
    } else if (room.phase === 'DISCUSS') {
      startVotePhase(room);
    } else if (room.phase === 'VOTE') {
      resolveVotes(room);
    } else if (room.phase === 'ELIMINATION_REVEAL') {
      advanceToNextRound(room);
    }
    timerManager.scheduleForCurrentPhase(room, emitRoomState);
    emitRoomState(room);
    ack?.({ ok: true });
  });

  socket.on('game:irlReshuffleOrder', (ack?: (res: GenericAck) => void) => {
    const ctx = roomManager.getBySocket(socket.id);
    if (!ctx || !ctx.player.isHost) {
      return ack?.({ ok: false, error: 'Only the host can reshuffle order.' });
    }
    reshuffleIrlOrder(ctx.room);
    emitRoomState(ctx.room);
    ack?.({ ok: true });
  });

  socket.on('game:irlRevealAll', (ack?: (res: GenericAck) => void) => {
    const ctx = roomManager.getBySocket(socket.id);
    if (!ctx || !ctx.player.isHost) {
      return ack?.({ ok: false, error: 'Only the host can reveal words.' });
    }
    if (ctx.room.rules.gameMode === 'WORD_AND_ORDER_ONLY') {
      ctx.room.irlWordsRevealed = !ctx.room.irlWordsRevealed;
      emitRoomState(ctx.room);
    }
    ack?.({ ok: true });
  });

  socket.on('game:returnToLobby', (ack?: (res: GenericAck) => void) => {
    const ctx = roomManager.getBySocket(socket.id);
    if (!ctx || !ctx.player.isHost) {
      return ack?.({ ok: false, error: 'Only the host can return to lobby.' });
    }
    timerManager.clear(ctx.room.code);
    resetToLobby(ctx.room);
    addSystemMessage(ctx.room, 'Returned to the lobby.');
    emitRoomState(ctx.room);
    ack?.({ ok: true });
  });

  socket.on(
    'chat:send',
    (
      payload: { text: string; isGhost?: boolean },
      ack?: (res: GenericAck) => void
    ) => {
      const ctx = roomManager.getBySocket(socket.id);
      if (!ctx) return ack?.({ ok: false, error: 'Not in a room.' });

      const text = (payload?.text ?? '').trim().slice(0, 240);
      if (!text) return ack?.({ ok: false, error: 'Message cannot be empty.' });

      const wantsGhost = Boolean(payload?.isGhost);
      if (wantsGhost && ctx.player.isAlive && ctx.room.phase !== 'GAME_OVER') {
        return ack?.({ ok: false, error: 'Ghost chat is for eliminated players.' });
      }
      if (
        !wantsGhost &&
        !ctx.player.isAlive &&
        ctx.room.phase !== 'LOBBY' &&
        ctx.room.phase !== 'GAME_OVER'
      ) {
        return ack?.({
          ok: false,
          error: 'Eliminated players can only chat in the Ghost Lounge until the game ends.',
        });
      }

      if (wantsGhost && !ctx.room.rules.allowGhostChat) {
        return ack?.({ ok: false, error: 'Ghost chat is disabled in this room.' });
      }

      ctx.room.chatMessages.push({
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        playerId: ctx.player.id,
        playerName: ctx.player.name,
        avatar: ctx.player.avatar,
        text,
        isGhost: wantsGhost,
        createdAt: Date.now(),
      });
      if (ctx.room.chatMessages.length > 150) {
        ctx.room.chatMessages.splice(0, ctx.room.chatMessages.length - 150);
      }
      emitRoomState(ctx.room);
      ack?.({ ok: true });
    }
  );

  socket.on(
    'chat:react',
    (payload: { emoji: string }, ack?: (res: GenericAck) => void) => {
      const ctx = roomManager.getBySocket(socket.id);
      if (!ctx) return ack?.({ ok: false, error: 'Not in a room.' });
      const allowed = ['🤔', '👀', '✅', '😂', '🎭'];
      if (!allowed.includes(payload?.emoji)) {
        return ack?.({ ok: false, error: 'Invalid reaction.' });
      }
      ctx.room.reactions[ctx.player.id] = payload.emoji;
      emitRoomState(ctx.room);
      ack?.({ ok: true });
    }
  );

  socket.on('disconnect', () => {
    const res = roomManager.handleDisconnect(socket.id);
    if (res) {
      emitRoomState(res.room);
    }
  });
});

setInterval(() => {
  roomManager.cleanupStaleRooms();
}, 1000 * 60 * 15);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Off Script server listening on http://0.0.0.0:${PORT}`);
});
