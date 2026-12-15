import { useEffect, useRef } from 'react';
import { ArrowLeft, Crown, RefreshCw, Trophy } from 'lucide-react';
import type { PublicPlayer } from '@off-script/shared';
import { useGameSocket } from '../context/SocketContext';
import { soundFx } from '../utils/sound';
import { recordGameOutcome } from '../utils/storage';
import { AvatarBadge } from '../components/AvatarBadge';

function CastPlayerRow({
  player,
  isWinner,
}: {
  player: PublicPlayer;
  isWinner: boolean;
}) {
  const roleLabel = player.revealedRole?.replace('_', ' ') ?? 'Player';
  const roleBadgeClass =
    player.revealedRole === 'CIVILIAN'
      ? 'bg-[#E4F3EA] text-[#286B51]'
      : player.revealedRole === 'UNDERCOVER'
        ? 'bg-[#FDE8DF] text-[#B8432B]'
        : 'bg-[#EFE8F6] text-[#5B3D78]';

  return (
    <div
      className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition ${
        isWinner
          ? 'bg-[#FFFDF4] border-[#F2A93B]/60 shadow-2xs'
          : 'bg-[#FAF6F0]/75 border-[#EFE6DA]'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <AvatarBadge
          avatarId={player.avatar}
          size="sm"
          isHost={player.isHost}
          isAlive={player.isAlive}
        />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="font-bold text-sm text-[#261F1D] truncate">
              {player.name}
            </p>
            {isWinner && (
              <Crown className="w-3.5 h-3.5 text-[#E39D2D] shrink-0" />
            )}
          </div>
          <p className="text-xs text-[#6B5F59] truncate">
            {player.revealedWord ?? 'No Word'}
            {!player.isAlive && ' • Eliminated'}
          </p>
        </div>
      </div>

      <span
        className={`text-[11px] font-extrabold uppercase px-2.5 py-1 rounded-full shrink-0 ${roleBadgeClass}`}
      >
        {roleLabel}
      </span>
    </div>
  );
}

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
  const {
    winner,
    reason,
    winningPlayerIds,
    civilianWord,
    undercoverWord,
    mrWhiteGuess,
  } = room.gameOver;

  const winnersSet = new Set(winningPlayerIds);
  const winners = room.players.filter((p) => winnersSet.has(p.id));
  const others = room.players.filter((p) => !winnersSet.has(p.id));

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
    <div className="max-w-3xl mx-auto space-y-5 sm:space-y-6">
      {/* Winner Card */}
      <section
        className={`rounded-3xl border-2 bg-gradient-to-br p-5 sm:p-8 text-center space-y-4 shadow-sm ${bannerStyle}`}
      >
        <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto rounded-2xl bg-white/90 flex items-center justify-center shadow-xs">
          <Trophy className="w-7 h-7 sm:w-8 sm:h-8 text-[#F2A93B]" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
            {winnerTitle}
          </h1>
          <p className="text-sm sm:text-base font-medium opacity-90 max-w-md mx-auto">
            {reason}
          </p>
          {mrWhiteGuess && (
            <p className="text-xs font-bold pt-1 opacity-85">
              Winning guess: “{mrWhiteGuess}”
            </p>
          )}
        </div>

        {/* Symmetrical 2-Column Secret Words Reveal */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 w-full max-w-md mx-auto pt-1">
          <div className="p-3 sm:p-3.5 rounded-2xl bg-white/90 border border-white text-left min-w-0">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#286B51]">
              Civilians’ Word
            </div>
            <div className="font-display text-lg sm:text-xl font-bold text-[#261F1D] truncate mt-0.5">
              {civilianWord}
            </div>
          </div>
          <div className="p-3 sm:p-3.5 rounded-2xl bg-white/90 border border-white text-left min-w-0">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#B8432B]">
              Undercovers’ Word
            </div>
            <div className="font-display text-lg sm:text-xl font-bold text-[#261F1D] truncate mt-0.5">
              {undercoverWord}
            </div>
          </div>
        </div>
      </section>

      {/* Organized Winners & Others Reveal */}
      <section className="paper-card rounded-3xl p-4 sm:p-6 space-y-5">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#261F1D] flex items-center gap-2">
              <span>🏆 Winners</span>
            </h2>
            <span className="text-xs font-bold text-[#8E5B0B] bg-[#FDF3DC] px-2.5 py-0.5 rounded-full">
              {winners.length}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {winners.map((p) => (
              <CastPlayerRow key={p.id} player={p} isWinner />
            ))}
          </div>
        </div>

        {others.length > 0 && (
          <div className="space-y-2.5 pt-3 border-t border-[#EFE6DA]">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#7E7068]">
                Other Players
              </h3>
              <span className="text-xs font-bold text-[#7E7068]">
                {others.length}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {others.map((p) => (
                <CastPlayerRow key={p.id} player={p} isWinner={false} />
              ))}
            </div>
          </div>
        )}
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
