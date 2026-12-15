import { useEffect, useRef } from 'react';
import { ArrowLeft, RefreshCw, Trophy } from 'lucide-react';
import { useGameSocket } from '../context/SocketContext';
import { soundFx } from '../utils/sound';
import { recordGameOutcome } from '../utils/storage';
import { AvatarBadge } from '../components/AvatarBadge';

export function GameOverPage() {
  const { room, startGame, returnToLobby } = useGameSocket();
  const recordedGameKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!room?.gameOver) return;
    const key = `${room.code}:${room.gameOver.civilianWord}:${room.round}`;
    if (recordedGameKeyRef.current === key) return;
    recordedGameKeyRef.current = key;

    soundFx.win();
    const me = room.players.find((p) => p.id === room.myPlayerId);
    const won = room.gameOver.winningPlayerIds.includes(room.myPlayerId);
    recordGameOutcome(won, me?.revealedRole ?? null);
  }, [room]);

  if (!room || !room.gameOver) return null;

  const me = room.players.find((p) => p.id === room.myPlayerId);
  const isHost = Boolean(me?.isHost);
  const { winner, reason, civilianWord, undercoverWord, mrWhiteGuess } =
    room.gameOver;

  const bannerStyle =
    winner === 'CIVILIAN'
      ? 'from-[#E4F3EA] to-[#F3FAF6] border-[#3D8B6E]/40 text-[#225C46]'
      : winner === 'UNDERCOVER'
        ? 'from-[#FDE8DF] to-[#FFF6F2] border-[#E86A50]/40 text-[#A83B24]'
        : 'from-[#EFE8F6] to-[#F8F4FC] border-[#8D68B3]/40 text-[#5B3D78]';

  const winnerTitle =
    winner === 'CIVILIAN'
      ? 'Civilians Win!'
      : winner === 'UNDERCOVER'
        ? 'Undercovers Win!'
        : 'Mr. White Wins!';

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Winner Card */}
      <section
        className={`rounded-3xl border-2 bg-gradient-to-br p-6 sm:p-8 text-center space-y-4 shadow-sm ${bannerStyle}`}
      >
        <div className="w-16 h-16 mx-auto rounded-2xl bg-white/85 flex items-center justify-center shadow-xs">
          <Trophy className="w-8 h-8 text-[#F2A93B]" />
        </div>
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold">
            {winnerTitle}
          </h1>
          <p className="text-sm sm:text-base font-medium mt-1.5 opacity-90">
            {reason}
          </p>
          {mrWhiteGuess && (
            <p className="text-xs font-bold mt-2 opacity-80">
              Winning guess: “{mrWhiteGuess}”
            </p>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <div className="px-4 py-2.5 rounded-2xl bg-white/90 border border-white text-left">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#286B51]">
              Civilians’ Word
            </div>
            <div className="font-display text-xl font-bold text-[#261F1D]">
              {civilianWord}
            </div>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-white/90 border border-white text-left">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#B8432B]">
              Undercovers’ Word
            </div>
            <div className="font-display text-xl font-bold text-[#261F1D]">
              {undercoverWord}
            </div>
          </div>
        </div>
      </section>

      {/* Full Cast Reveal */}
      <section className="paper-card rounded-3xl p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-xl font-bold text-[#261F1D]">
          The Full Cast
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {room.players.map((p) => {
            const isWinner = room.gameOver?.winningPlayerIds.includes(p.id);
            return (
              <div
                key={p.id}
                className={`flex items-center justify-between p-3.5 rounded-2xl border ${
                  isWinner
                    ? 'bg-[#FFFDF6] border-[#F2A93B]/50'
                    : 'bg-[#FAF6F0]/60 border-[#EFE6DA]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarBadge
                    avatarId={p.avatar}
                    size="sm"
                    isHost={p.isHost}
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-[#261F1D] truncate">
                      {p.name}
                      {isWinner && <span className="ml-1.5">🏆</span>}
                    </p>
                    <p className="text-xs text-[#6B5F59]">
                      {p.revealedWord ?? 'No Word'}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-extrabold uppercase px-2.5 py-1 rounded-full shrink-0 ${
                    p.revealedRole === 'CIVILIAN'
                      ? 'bg-[#E4F3EA] text-[#286B51]'
                      : p.revealedRole === 'UNDERCOVER'
                        ? 'bg-[#FDE8DF] text-[#B8432B]'
                        : 'bg-[#EFE8F6] text-[#5B3D78]'
                  }`}
                >
                  {p.revealedRole?.replace('_', ' ')}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Actions */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
        {isHost ? (
          <>
            <button
              type="button"
              onClick={() => returnToLobby()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-white hover:bg-[#FAF6F0] border border-[#E7DDD1] text-sm font-bold text-[#4A403B] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Lobby & Rules
            </button>
            <button
              type="button"
              onClick={() => startGame()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#E86A50] hover:bg-[#D75940] text-white text-sm font-bold shadow-md shadow-[#E86A50]/20 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Play Again (New Words)
            </button>
          </>
        ) : (
          <p className="text-sm font-semibold text-[#7E7068] mx-auto">
            Waiting for host to start the next round or adjust rules...
          </p>
        )}
      </div>
    </div>
  );
}
