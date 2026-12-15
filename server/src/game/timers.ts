import {
  advanceToNextRound,
  beginCluePhaseFromOrder,
  forceAllWordsSeen,
  getCurrentTurnPlayerId,
  resolveMrWhiteGuess,
  resolveVotes,
  startVotePhase,
  submitClue,
  type RoomState,
} from './engine.js';

export type EmitRoomFn = (room: RoomState) => void;

export class RoomTimerManager {
  private handles = new Map<string, NodeJS.Timeout>();

  clear(code: string): void {
    const existing = this.handles.get(code);
    if (existing) {
      clearTimeout(existing);
      this.handles.delete(code);
    }
  }

  scheduleForCurrentPhase(room: RoomState, onRoomUpdated: EmitRoomFn): void {
    this.clear(room.code);

    if (!room.rules.timersEnabled) {
      room.phaseEndsAt = null;
      return;
    }

    let durationSec: number | null = null;

    switch (room.phase) {
      case 'WORD_REVEAL':
        durationSec = room.rules.timers.wordRevealSec;
        break;
      case 'ORDER_REVEAL':
        // In FULL_ONLINE mode, showcase the randomized order for 4 seconds then begin clues
        if (room.rules.gameMode === 'FULL_ONLINE') {
          durationSec = 4;
        }
        break;
      case 'CLUE_TURN':
        durationSec = room.rules.timers.clueTurnSec;
        break;
      case 'DISCUSS':
        durationSec = room.rules.timers.discussSec;
        break;
      case 'VOTE':
        durationSec = room.rules.timers.voteSec;
        break;
      case 'MR_WHITE_GUESS':
        durationSec = room.rules.timers.mrWhiteGuessSec;
        break;
      case 'ELIMINATION_REVEAL':
        durationSec = 5;
        break;
      default:
        durationSec = null;
    }

    if (durationSec === null) {
      room.phaseEndsAt = null;
      return;
    }

    room.phaseEndsAt = Date.now() + durationSec * 1000;

    const handle = setTimeout(() => {
      this.handles.delete(room.code);
      this.handleTimeout(room, onRoomUpdated);
    }, durationSec * 1000);

    this.handles.set(room.code, handle);
  }

  private handleTimeout(room: RoomState, onRoomUpdated: EmitRoomFn): void {
    if (!room.rules.timersEnabled) {
      room.phaseEndsAt = null;
      onRoomUpdated(room);
      return;
    }

    switch (room.phase) {
      case 'WORD_REVEAL':
        forceAllWordsSeen(room);
        break;
      case 'ORDER_REVEAL':
        if (room.rules.gameMode === 'FULL_ONLINE') {
          beginCluePhaseFromOrder(room);
        }
        break;
      case 'CLUE_TURN': {
        const activeId = getCurrentTurnPlayerId(room);
        if (activeId) {
          submitClue(room, activeId, '', true);
        }
        break;
      }
      case 'DISCUSS':
        startVotePhase(room);
        break;
      case 'VOTE':
        resolveVotes(room);
        break;
      case 'MR_WHITE_GUESS': {
        const targetId = room.eliminationInfo?.playerId;
        if (targetId) {
          resolveMrWhiteGuess(room, targetId, '', true);
        }
        break;
      }
      case 'ELIMINATION_REVEAL':
        advanceToNextRound(room);
        break;
      default:
        break;
    }

    this.scheduleForCurrentPhase(room, onRoomUpdated);
    onRoomUpdated(room);
  }
}
