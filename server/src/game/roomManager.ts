import crypto from 'node:crypto';
import {
  AVATAR_OPTIONS,
  DEFAULT_RULES,
  DEFAULT_TIMERS,
  clampTimerSeconds,
  getRecommendedRoleCounts,
  type RoomRules,
} from '@off-script/shared';
import type { RoomState, ServerPlayer } from './engine.js';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export class RoomManager {
  private rooms = new Map<string, RoomState>();
  private socketToPlayer = new Map<string, { code: string; playerId: string }>();

  getRoom(code: string): RoomState | undefined {
    return this.rooms.get(code.toUpperCase().trim());
  }

  getBySocket(socketId: string): { room: RoomState; player: ServerPlayer } | null {
    const ref = this.socketToPlayer.get(socketId);
    if (!ref) return null;
    const room = this.rooms.get(ref.code);
    if (!room) return null;
    const player = room.players.find((p) => p.id === ref.playerId);
    if (!player) return null;
    return { room, player };
  }

  bindSocket(socketId: string, code: string, playerId: string): void {
    this.socketToPlayer.set(socketId, { code, playerId });
  }

  unbindSocket(socketId: string): { code: string; playerId: string } | undefined {
    const ref = this.socketToPlayer.get(socketId);
    this.socketToPlayer.delete(socketId);
    return ref;
  }

  private generateRoomCode(): string {
    for (let attempt = 0; attempt < 50; attempt++) {
      let code = '';
      for (let i = 0; i < 4; i++) {
        code +=
          ROOM_CODE_ALPHABET[
            Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)
          ];
      }
      if (!this.rooms.has(code)) return code;
    }
    return crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5);
  }

  private createPlayer(
    name: string,
    avatar: string,
    isHost: boolean
  ): ServerPlayer {
    const validAvatar = AVATAR_OPTIONS.some((a) => a.id === avatar)
      ? avatar
      : AVATAR_OPTIONS[0].id;
    return {
      id: crypto.randomUUID(),
      name: name.trim().slice(0, 20),
      avatar: validAvatar,
      reconnectToken: crypto.randomUUID(),
      isHost,
      isConnected: true,
      role: null,
      word: null,
      isAlive: true,
      hasSeenWord: false,
      hasGivenClueThisRound: false,
      isReadyToVote: false,
      hasVoted: false,
    };
  }

  createRoom(
    socketId: string,
    playerName: string,
    avatar: string
  ): { room: RoomState; player: ServerPlayer } {
    const code = this.generateRoomCode();
    const host = this.createPlayer(playerName, avatar, true);

    const room: RoomState = {
      code,
      phase: 'LOBBY',
      round: 0,
      rules: structuredClone(DEFAULT_RULES),
      players: [host],
      civilianWord: '',
      undercoverWord: '',
      usedWordPairKeys: new Set<string>(),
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

    this.rooms.set(code, room);
    this.bindSocket(socketId, code, host.id);
    return { room, player: host };
  }

  joinRoom(
    socketId: string,
    code: string,
    playerName: string,
    avatar: string
  ): { ok: true; room: RoomState; player: ServerPlayer } | { ok: false; error: string } {
    const normalizedCode = code.toUpperCase().trim();
    const room = this.rooms.get(normalizedCode);
    if (!room) {
      return { ok: false, error: `No room found with code "${normalizedCode}".` };
    }
    if (room.phase !== 'LOBBY') {
      return {
        ok: false,
        error: 'This game is already in progress. Wait for the next round in the lobby.',
      };
    }
    if (room.players.length >= 16) {
      return { ok: false, error: 'Room is full (max 16 players).' };
    }

    const cleanName = playerName.trim().slice(0, 20);
    if (!cleanName) {
      return { ok: false, error: 'Please enter a nickname.' };
    }
    if (
      room.players.some(
        (p) => p.name.toLowerCase() === cleanName.toLowerCase()
      )
    ) {
      return {
        ok: false,
        error: `The name "${cleanName}" is already taken in this room.`,
      };
    }

    const player = this.createPlayer(cleanName, avatar, false);
    room.players.push(player);

    // Keep recommended role balance updated automatically in lobby if still small/default
    if (room.players.length >= 5 && room.rules.undercoverCount === 1 && room.rules.mrWhiteCount === 0) {
      const rec = getRecommendedRoleCounts(room.players.length);
      room.rules.undercoverCount = rec.undercoverCount;
      room.rules.mrWhiteCount = rec.mrWhiteCount;
    }

    room.lastActivityAt = Date.now();
    this.bindSocket(socketId, room.code, player.id);
    return { ok: true, room, player };
  }

  reconnectPlayer(
    socketId: string,
    code: string,
    playerId: string,
    reconnectToken: string
  ): { ok: true; room: RoomState; player: ServerPlayer } | { ok: false; error: string } {
    const room = this.getRoom(code);
    if (!room) {
      return { ok: false, error: 'Room has expired or closed.' };
    }
    const player = room.players.find(
      (p) => p.id === playerId && p.reconnectToken === reconnectToken
    );
    if (!player) {
      return { ok: false, error: 'Could not restore your previous session.' };
    }
    player.isConnected = true;
    room.lastActivityAt = Date.now();
    this.bindSocket(socketId, room.code, player.id);
    return { ok: true, room, player };
  }

  handleDisconnect(socketId: string): { room: RoomState; removed: boolean } | null {
    const ref = this.unbindSocket(socketId);
    if (!ref) return null;
    const room = this.rooms.get(ref.code);
    if (!room) return null;

    const player = room.players.find((p) => p.id === ref.playerId);
    if (!player) return null;

    player.isConnected = false;

    // Transfer host to another connected player if host disconnected in lobby
    if (player.isHost) {
      const nextHost = room.players.find((p) => p.id !== player.id && p.isConnected);
      if (nextHost) {
        player.isHost = false;
        nextHost.isHost = true;
      }
    }

    room.lastActivityAt = Date.now();
    return { room, removed: false };
  }

  leaveRoom(socketId: string): { room: RoomState; playerName: string } | null {
    const ref = this.unbindSocket(socketId);
    if (!ref) return null;
    const room = this.rooms.get(ref.code);
    if (!room) return null;

    const idx = room.players.findIndex((p) => p.id === ref.playerId);
    if (idx === -1) return null;
    const [removed] = room.players.splice(idx, 1);

    if (room.players.length === 0) {
      this.rooms.delete(room.code);
      return null;
    }

    if (removed.isHost) {
      const nextHost =
        room.players.find((p) => p.isConnected) ?? room.players[0];
      if (nextHost) nextHost.isHost = true;
    }

    room.lastActivityAt = Date.now();
    return { room, playerName: removed.name };
  }

  kickPlayer(room: RoomState, targetPlayerId: string): boolean {
    if (room.phase !== 'LOBBY') return false;
    const idx = room.players.findIndex((p) => p.id === targetPlayerId && !p.isHost);
    if (idx === -1) return false;
    room.players.splice(idx, 1);

    for (const [sockId, ref] of this.socketToPlayer.entries()) {
      if (ref.code === room.code && ref.playerId === targetPlayerId) {
        this.socketToPlayer.delete(sockId);
      }
    }
    room.lastActivityAt = Date.now();
    return true;
  }

  updateRules(room: RoomState, partial: Partial<RoomRules>): RoomRules {
    const next: RoomRules = {
      ...room.rules,
      ...partial,
      timers: {
        ...room.rules.timers,
        ...(partial.timers ?? {}),
      },
    };

    next.undercoverCount = Math.max(0, Math.min(10, Math.round(next.undercoverCount)));
    next.mrWhiteCount = Math.max(0, Math.min(10, Math.round(next.mrWhiteCount)));

    next.timers = {
      wordRevealSec: clampTimerSeconds(next.timers.wordRevealSec ?? DEFAULT_TIMERS.wordRevealSec, 10, 120),
      clueTurnSec: clampTimerSeconds(next.timers.clueTurnSec ?? DEFAULT_TIMERS.clueTurnSec, 10, 180),
      discussSec: clampTimerSeconds(next.timers.discussSec ?? DEFAULT_TIMERS.discussSec, 15, 300),
      voteSec: clampTimerSeconds(next.timers.voteSec ?? DEFAULT_TIMERS.voteSec, 15, 180),
      mrWhiteGuessSec: clampTimerSeconds(next.timers.mrWhiteGuessSec ?? DEFAULT_TIMERS.mrWhiteGuessSec, 10, 120),
    };

    if (!Array.isArray(next.selectedPackIds)) {
      next.selectedPackIds = room.rules.selectedPackIds;
    }
    if (!Array.isArray(next.customWordPairs)) {
      next.customWordPairs = room.rules.customWordPairs;
    } else {
      next.customWordPairs = next.customWordPairs
        .filter((p) => p && typeof p.civilian === 'string' && typeof p.undercover === 'string')
        .slice(0, 50);
    }

    room.rules = next;
    room.lastActivityAt = Date.now();
    return next;
  }

  getSocketIdsInRoom(code: string): Array<{ socketId: string; playerId: string }> {
    const result: Array<{ socketId: string; playerId: string }> = [];
    for (const [socketId, ref] of this.socketToPlayer.entries()) {
      if (ref.code === code) {
        result.push({ socketId, playerId: ref.playerId });
      }
    }
    return result;
  }

  cleanupStaleRooms(maxIdleMs = 1000 * 60 * 60 * 4): void {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      const anyConnected = room.players.some((p) => p.isConnected);
      if (!anyConnected && now - room.lastActivityAt > maxIdleMs) {
        this.rooms.delete(code);
      }
    }
  }
}
