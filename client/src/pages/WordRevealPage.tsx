import { useState } from 'react';
import { CheckCircle2, Clock, FastForward } from 'lucide-react';
import { useGameSocket } from '../context/SocketContext';
import { AvatarBadge } from '../components/AvatarBadge';
import { TimerBar } from '../components/TimerBar';
import { WordCard } from '../components/WordCard';

export function WordRevealPage() {
  const { room, markWordSeen, hostForceAdvance } = useGameSocket();
  const [submitting, setSubmitting] = useState(false);

  if (!room) return null;

  const me = room.players.find((p) => p.id === room.myPlayerId);
  const isHost = Boolean(me?.isHost);
  const seenCount = room.players.filter((p) => p.hasSeenWord).length;

  const handleSeen = async () => {
    setSubmitting(true);
    await markWordSeen();
    setSubmitting(false);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#E86A50]">
            Step 1 • Secret Briefing
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#261F1D]">
            Check Your Secret Word
          </h1>
        </div>
        <TimerBar
          phaseEndsAt={room.phaseEndsAt}
          totalSec={room.rules.timers.wordRevealSec}
          label="Reveal time"
        />
      </div>

      {room.myCard && <WordCard card={room.myCard} />}

      <div className="paper-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-bold text-sm text-[#261F1D]">
              Ready Check ({seenCount} / {room.players.length})
            </p>
            <p className="text-xs text-[#6B5F59]">
              Once everyone confirms, the randomized playing order will be revealed!
            </p>
          </div>

          {!me?.hasSeenWord ? (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSeen}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#3D8B6E] hover:bg-[#31755B] text-white font-bold text-sm shadow-sm transition cursor-pointer shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? 'Confirming...' : 'I’ve Seen My Word'}
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#E4F3EA] text-[#286B51] text-xs font-extrabold">
              <CheckCircle2 className="w-4 h-4" />
              Ready! Waiting for others...
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {room.players.map((p) => (
            <div
              key={p.id}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold ${
                p.hasSeenWord
                  ? 'bg-[#F3FAF6] border-[#3D8B6E]/35 text-[#286B51]'
                  : 'bg-[#FAF6F0] border-[#E7DDD1] text-[#7E7068]'
              }`}
            >
              <AvatarBadge avatarId={p.avatar} size="sm" />
              <span>{p.name}</span>
              {p.hasSeenWord ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#3D8B6E]" />
              ) : (
                <Clock className="w-3.5 h-3.5 opacity-60" />
              )}
            </div>
          ))}
        </div>

        {isHost && seenCount < room.players.length && (
          <div className="pt-2 border-t border-[#EFE6DA] flex justify-end">
            <button
              type="button"
              onClick={() => hostForceAdvance()}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7E7068] hover:text-[#261F1D] cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" />
              Host: Reveal Order Now
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
