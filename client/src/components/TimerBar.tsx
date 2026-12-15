import { useEffect, useRef, useState } from 'react';
import { Clock, Infinity as InfinityIcon } from 'lucide-react';
import { soundFx } from '../utils/sound';

interface TimerBarProps {
  phaseEndsAt: number | null;
  totalSec?: number;
  label?: string;
}

export function TimerBar({ phaseEndsAt, totalSec, label }: TimerBarProps) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const lastTickRef = useRef<number | null>(null);

  useEffect(() => {
    if (!phaseEndsAt) {
      setSecondsLeft(null);
      lastTickRef.current = null;
      return;
    }

    const update = () => {
      const diff = Math.max(0, Math.ceil((phaseEndsAt - Date.now()) / 1000));
      setSecondsLeft(diff);
      if (diff > 0 && diff <= 5 && lastTickRef.current !== diff) {
        lastTickRef.current = diff;
        soundFx.tick();
      }
    };

    update();
    const id = setInterval(update, 250);
    return () => clearInterval(id);
  }, [phaseEndsAt]);

  if (phaseEndsAt === null || secondsLeft === null) {
    return (
      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3ECE2] text-[#6B5F59] text-xs font-semibold">
        <InfinityIcon className="w-3.5 h-3.5 text-[#3D8B6E]" />
        <span>Free Play (No Timer)</span>
      </div>
    );
  }

  const urgent = secondsLeft <= 7;
  const pct =
    totalSec && totalSec > 0
      ? Math.max(0, Math.min(100, (secondsLeft / totalSec) * 100))
      : null;

  return (
    <div className="flex flex-col gap-1.5 min-w-[160px]">
      <div
        className={`inline-flex items-center justify-between gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
          urgent
            ? 'bg-[#FDE8DF] text-[#C9482F] border border-[#E86A50]/40'
            : 'bg-[#FDF3DC] text-[#8E5B0B] border border-[#F2A93B]/35'
        }`}
      >
        <span className="inline-flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5" />
          {label ?? 'Time left'}
        </span>
        <span className="tabular-nums text-sm">{secondsLeft}s</span>
      </div>
      {pct !== null && (
        <div className="h-1.5 w-full rounded-full bg-[#EFE6DA] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              urgent ? 'bg-[#E86A50]' : 'bg-[#F2A93B]'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );
}
