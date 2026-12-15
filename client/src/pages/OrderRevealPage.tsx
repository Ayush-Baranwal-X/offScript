import { useEffect } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Play,
  RefreshCw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { useGameSocket } from '../context/SocketContext';
import { soundFx } from '../utils/sound';
import { AvatarBadge } from '../components/AvatarBadge';
import { OrderBanner } from '../components/OrderBanner';
import { TimerBar } from '../components/TimerBar';
import { WordCard } from '../components/WordCard';

export function OrderRevealPage() {
  const {
    room,
    beginRoundFromOrder,
    irlReshuffleOrder,
    irlRevealAll,
    startGame,
    returnToLobby,
  } = useGameSocket();

  useEffect(() => {
    soundFx.orderReveal();
  }, [room?.round, room?.speakingOrder.join(',')]);

  if (!room) return null;

  const me = room.players.find((p) => p.id === room.myPlayerId);
  const isHost = Boolean(me?.isHost);
  const isIrlMode = room.rules.gameMode === 'WORD_AND_ORDER_ONLY';

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#3D8B6E]">
            <Sparkles className="w-3.5 h-3.5" />
            {isIrlMode
              ? `Word & Order Mode • Round ${room.round}`
              : 'Everyone’s Ready!'}
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#261F1D]">
            Randomized Playing Order
          </h1>
          <p className="text-sm text-[#6B5F59] mt-0.5">
            {isIrlMode
              ? 'Give clues, discuss, and vote together in person following this speaking order.'
              : 'Here is the randomly shuffled order for giving clues this game!'}
          </p>
        </div>

        {!isIrlMode && (
          <TimerBar
            phaseEndsAt={room.phaseEndsAt}
            totalSec={4}
            label="Starting clues"
          />
        )}
      </div>

      {/* Private word refresher */}
      {room.myCard && <WordCard card={room.myCard} compact />}

      {/* Detailed Order List */}
      <div className="paper-card rounded-3xl p-5 sm:p-6 space-y-4">
        <OrderBanner
          players={room.players}
          speakingOrder={room.speakingOrder}
          currentTurnPlayerId={null}
          myPlayerId={room.myPlayerId}
          detailed
        />

        {!isIrlMode && isHost && (
          <div className="pt-3 border-t border-[#EFE6DA] flex justify-end">
            <button
              type="button"
              onClick={() => beginRoundFromOrder()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#E86A50] hover:bg-[#D75940] text-white font-bold text-sm shadow-sm cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Begin Round 1 Clues
            </button>
          </div>
        )}
      </div>

      {/* IRL Companion Controls */}
      {isIrlMode && (
        <>
          {room.irlWordsRevealed && room.irlWordPair && (
            <div className="paper-card-warm rounded-3xl p-5 sm:p-6 space-y-4 border-2 border-[#F2A93B]/45">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-[#261F1D]">
                  Full Role & Word Reveal
                </h2>
                <div className="flex flex-wrap gap-2 text-xs font-bold">
                  <span className="px-3 py-1 rounded-full bg-[#E4F3EA] text-[#286B51]">
                    Civilian: {room.irlWordPair.civilian}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#FDE8DF] text-[#B8432B]">
                    Undercover: {room.irlWordPair.undercover}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {room.players.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-3 rounded-2xl bg-white border border-[#EFE6DA]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AvatarBadge avatarId={p.avatar} size="sm" />
                      <span className="font-bold text-sm text-[#261F1D] truncate">
                        {p.name}
                      </span>
                    </div>
                    <div className="text-right">
                      <span
                        className={`text-[11px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                          p.revealedRole === 'CIVILIAN'
                            ? 'bg-[#E4F3EA] text-[#286B51]'
                            : p.revealedRole === 'UNDERCOVER'
                              ? 'bg-[#FDE8DF] text-[#B8432B]'
                              : 'bg-[#EFE8F6] text-[#5B3D78]'
                        }`}
                      >
                        {p.revealedRole?.replace('_', ' ')}
                      </span>
                      <p className="text-xs text-[#6B5F59] mt-0.5">
                        {p.revealedWord ?? 'No Word'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isHost ? (
            <div className="paper-card rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => irlReshuffleOrder()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#FAF6F0] hover:bg-[#EFE6DA] border border-[#E7DDD1] text-xs font-bold text-[#261F1D] transition cursor-pointer"
                >
                  <Shuffle className="w-4 h-4 text-[#E86A50]" />
                  Reshuffle Order
                </button>
                <button
                  type="button"
                  onClick={() => irlRevealAll()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#FDF3DC] hover:bg-[#FAE7BD] border border-[#F2A93B]/35 text-xs font-bold text-[#8E5B0B] transition cursor-pointer"
                >
                  {room.irlWordsRevealed ? (
                    <>
                      <EyeOff className="w-4 h-4" />
                      Hide All Roles
                    </>
                  ) : (
                    <>
                      <Eye className="w-4 h-4" />
                      Reveal All Roles & Words
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => returnToLobby()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl bg-white hover:bg-[#FAF6F0] border border-[#E7DDD1] text-xs font-bold text-[#5C534E] transition cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Lobby
                </button>
                <button
                  type="button"
                  onClick={() => startGame()}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#E86A50] hover:bg-[#D75940] text-white text-xs font-bold shadow-sm transition cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  New Words
                </button>
              </div>
            </div>
          ) : (
            <p className="text-center text-xs font-semibold text-[#7E7068]">
              Host can reshuffle the speaking order, reveal everyone’s roles when finished, or deal new words!
            </p>
          )}
        </>
      )}
    </div>
  );
}
