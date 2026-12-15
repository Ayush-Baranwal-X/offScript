import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type {
  GenericAck,
  RoomJoinedAck,
  RoomRules,
  SanitizedRoomState,
} from '@off-script/shared';
import { clearRoomSession, loadRoomSession, saveRoomSession } from '../utils/storage';

interface SocketContextValue {
  room: SanitizedRoomState | null;
  isConnected: boolean;
  errorToast: string | null;
  clearError: () => void;
  showError: (msg: string) => void;
  createRoom: (playerName: string, avatar: string) => Promise<RoomJoinedAck>;
  joinRoom: (code: string, playerName: string, avatar: string) => Promise<RoomJoinedAck>;
  leaveRoom: () => Promise<void>;
  kickPlayer: (targetPlayerId: string) => Promise<GenericAck>;
  updateRules: (rules: Partial<RoomRules>) => Promise<GenericAck>;
  startGame: () => Promise<GenericAck>;
  markWordSeen: () => Promise<GenericAck>;
  beginRoundFromOrder: () => Promise<GenericAck>;
  submitClue: (text: string) => Promise<GenericAck>;
  readyToVote: () => Promise<GenericAck>;
  startVoteNow: () => Promise<GenericAck>;
  castVote: (target: string) => Promise<GenericAck>;
  submitMrWhiteGuess: (guess: string) => Promise<GenericAck>;
  continueAfterElimination: () => Promise<GenericAck>;
  hostForceAdvance: () => Promise<GenericAck>;
  irlReshuffleOrder: () => Promise<GenericAck>;
  irlRevealAll: () => Promise<GenericAck>;
  returnToLobby: () => Promise<GenericAck>;
  sendChat: (text: string, isGhost?: boolean) => Promise<GenericAck>;
  sendReaction: (emoji: string) => Promise<GenericAck>;
}

const SocketContext = createContext<SocketContextValue | null>(null);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const socketRef = useRef<Socket | null>(null);
  const [room, setRoom] = useState<SanitizedRoomState | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [errorToast, setErrorToast] = useState<string | null>(null);

  const showError = useCallback((msg: string) => {
    setErrorToast(msg);
  }, []);

  const clearError = useCallback(() => {
    setErrorToast(null);
  }, []);

  useEffect(() => {
    if (!errorToast) return;
    const t = setTimeout(() => setErrorToast(null), 4500);
    return () => clearTimeout(t);
  }, [errorToast]);

  useEffect(() => {
    const socket = io('/', {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
    socketRef.current = socket;

    const tryAutoReconnect = () => {
      const match = window.location.pathname.match(/^\/room\/([A-Za-z0-9]+)/i);
      const urlCode = match?.[1]?.toUpperCase();
      const activeCode = urlCode ?? sessionStorage.getItem('offscript_active_room');
      if (!activeCode) return;

      const session = loadRoomSession(activeCode);
      if (!session) return;

      socket.emit(
        'room:reconnect',
        {
          code: session.code,
          playerId: session.playerId,
          reconnectToken: session.reconnectToken,
        },
        (res: RoomJoinedAck) => {
          if (!res?.ok) {
            clearRoomSession(activeCode);
          }
        }
      );
    };

    socket.on('connect', () => {
      setIsConnected(true);
      tryAutoReconnect();
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('room:state', (nextState: SanitizedRoomState) => {
      setRoom(nextState);
      if (window.location.pathname !== `/room/${nextState.code}`) {
        window.history.replaceState(null, '', `/room/${nextState.code}`);
      }
    });

    socket.on('room:kicked', (payload: { reason?: string }) => {
      clearRoomSession();
      setRoom(null);
      window.history.replaceState(null, '', '/');
      setErrorToast(payload?.reason ?? 'You were removed from the room.');
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const emitWithAck = useCallback(
    <T extends { ok: boolean; error?: string }>(
      event: string,
      payload?: unknown
    ): Promise<T> => {
      return new Promise((resolve) => {
        const socket = socketRef.current;
        if (!socket || !socket.connected) {
          const err = { ok: false, error: 'Not connected to game server.' } as T;
          setErrorToast(err.error!);
          resolve(err);
          return;
        }
        if (payload !== undefined) {
          socket.emit(event, payload, (ack: T) => {
            if (!ack?.ok && ack?.error) setErrorToast(ack.error);
            resolve(ack);
          });
        } else {
          socket.emit(event, (ack: T) => {
            if (!ack?.ok && ack?.error) setErrorToast(ack.error);
            resolve(ack);
          });
        }
      });
    },
    []
  );

  const createRoom = useCallback(
    async (playerName: string, avatar: string) => {
      const ack = await emitWithAck<RoomJoinedAck>('room:create', {
        playerName,
        avatar,
      });
      if (ack.ok && ack.code && ack.playerId && ack.reconnectToken) {
        saveRoomSession({
          code: ack.code,
          playerId: ack.playerId,
          reconnectToken: ack.reconnectToken,
        });
      }
      return ack;
    },
    [emitWithAck]
  );

  const joinRoom = useCallback(
    async (code: string, playerName: string, avatar: string) => {
      const ack = await emitWithAck<RoomJoinedAck>('room:join', {
        code,
        playerName,
        avatar,
      });
      if (ack.ok && ack.code && ack.playerId && ack.reconnectToken) {
        saveRoomSession({
          code: ack.code,
          playerId: ack.playerId,
          reconnectToken: ack.reconnectToken,
        });
      }
      return ack;
    },
    [emitWithAck]
  );

  const leaveRoom = useCallback(async () => {
    const code = room?.code;
    await emitWithAck<GenericAck>('room:leave');
    clearRoomSession(code);
    setRoom(null);
    window.history.replaceState(null, '', '/');
  }, [emitWithAck, room?.code]);

  const value: SocketContextValue = {
    room,
    isConnected,
    errorToast,
    clearError,
    showError,
    createRoom,
    joinRoom,
    leaveRoom,
    kickPlayer: (targetPlayerId) => emitWithAck('room:kick', { targetPlayerId }),
    updateRules: (rules) => emitWithAck('rules:update', rules),
    startGame: () => emitWithAck('game:start'),
    markWordSeen: () => emitWithAck('game:markWordSeen'),
    beginRoundFromOrder: () => emitWithAck('game:beginRoundFromOrder'),
    submitClue: (text) => emitWithAck('game:clue', { text }),
    readyToVote: () => emitWithAck('game:readyToVote'),
    startVoteNow: () => emitWithAck('game:startVoteNow'),
    castVote: (target) => emitWithAck('game:vote', { target }),
    submitMrWhiteGuess: (guess) => emitWithAck('game:mrWhiteGuess', { guess }),
    continueAfterElimination: () => emitWithAck('game:continueAfterElimination'),
    hostForceAdvance: () => emitWithAck('game:hostForceAdvance'),
    irlReshuffleOrder: () => emitWithAck('game:irlReshuffleOrder'),
    irlRevealAll: () => emitWithAck('game:irlRevealAll'),
    returnToLobby: () => emitWithAck('game:returnToLobby'),
    sendChat: (text, isGhost) => emitWithAck('chat:send', { text, isGhost }),
    sendReaction: (emoji) => emitWithAck('chat:react', { emoji }),
  };

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
}

export function useGameSocket(): SocketContextValue {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error('useGameSocket must be used within SocketProvider');
  }
  return ctx;
}
