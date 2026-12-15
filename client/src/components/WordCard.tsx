import { useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Sparkles } from 'lucide-react';
import type { PrivatePlayerCard } from '@off-script/shared';
import { soundFx } from '../utils/sound';

interface WordCardProps {
  card: PrivatePlayerCard;
  compact?: boolean;
}

const ROLE_META = {
  CIVILIAN: {
    title: 'Civilian',
    badgeBg: 'bg-[#E4F3EA] text-[#286B51] border-[#3D8B6E]/30',
    accent: 'border-[#3D8B6E]/35 bg-gradient-to-br from-[#FFFFFF] to-[#F3FAF6]',
    hint: 'Give subtle clues that fit your word. Spot anyone who sounds slightly off!',
  },
  UNDERCOVER: {
    title: 'Undercover',
    badgeBg: 'bg-[#FDE8DF] text-[#B8432B] border-[#E86A50]/35',
    accent: 'border-[#E86A50]/35 bg-gradient-to-br from-[#FFFFFF] to-[#FFF6F2]',
    hint: 'Your word is close to the Civilians’ word. Blend in without giving yourself away!',
  },
  MR_WHITE: {
    title: 'Mr. White',
    badgeBg: 'bg-[#EFE8F6] text-[#5B3D78] border-[#8D68B3]/35',
    accent: 'border-[#8D68B3]/35 bg-gradient-to-br from-[#FFFFFF] to-[#F8F4FC]',
    hint: 'You have NO word! Listen closely, bluff naturally, and survive — or guess the word if caught.',
  },
  WORD_HOLDER: {
    title: 'Secret Role',
    badgeBg: 'bg-[#FDF3DC] text-[#8E5B0B] border-[#F2A93B]/40',
    accent: 'border-[#F2A93B]/35 bg-gradient-to-br from-[#FFFFFF] to-[#FFFBF2]',
    hint: 'Blind Role mode is on — listen to other clues to figure out if you are Civilian or Undercover!',
  },
} as const;

export function WordCard({ card, compact = false }: WordCardProps) {
  const [revealed, setRevealed] = useState(false);
  const meta = ROLE_META[card.displayedRole];

  const toggleReveal = () => {
    soundFx.cardFlip();
    setRevealed((r) => !r);
  };

  if (compact) {
    return (
      <div className="paper-card rounded-2xl p-3.5 h-full flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider border shrink-0 ${
              revealed
                ? meta.badgeBg
                : 'bg-[#F5EFE6] text-[#6B5F59] border-[#E7DDD1]'
            }`}
          >
            {revealed ? meta.title : 'Secret Card'}
          </span>

          <button
            type="button"
            onClick={toggleReveal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5EFE6] hover:bg-[#ECE2D4] text-xs font-bold text-[#3D332E] transition cursor-pointer shrink-0"
          >
            {revealed ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                Hide
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                Peek
              </>
            )}
          </button>
        </div>

        <div className="min-w-0">
          {revealed ? (
            <p className="font-display font-bold text-lg text-[#261F1D] leading-snug break-words">
              {card.word ?? 'No Word (Bluff!)'}
            </p>
          ) : (
            <p className="text-sm font-semibold text-[#7E7068]">
              Tap <span className="text-[#261F1D] font-bold">Peek</span> to see your secret word
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      layout
      className={`rounded-3xl border-2 p-6 sm:p-8 text-center transition-all shadow-sm ${
        revealed
          ? meta.accent
          : 'border-[#E2D6C7] bg-gradient-to-br from-[#FFFDF9] to-[#F6EFE5]'
      }`}
    >
      {!revealed ? (
        <div className="flex flex-col items-center gap-4 py-4">
          <div className="w-16 h-16 rounded-2xl bg-[#FDE8DF] border border-[#E86A50]/25 flex items-center justify-center text-3xl shadow-xs">
            🎭
          </div>
          <div>
            <p className="font-display text-xl font-semibold text-[#261F1D]">
              Your Secret Script
            </p>
            <p className="text-sm text-[#6B5F59] mt-1 max-w-xs mx-auto">
              Make sure nobody is peeking at your screen before you reveal your card.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleReveal}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#E86A50] hover:bg-[#D75940] text-white font-bold shadow-md shadow-[#E86A50]/25 transition active:scale-[0.98] cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            Tap to Reveal Role & Word
          </button>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <span
            className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider border ${meta.badgeBg}`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {meta.title}
          </span>

          <div className="py-2">
            {card.word ? (
              <>
                <p className="text-xs uppercase tracking-widest text-[#7E7068] font-semibold mb-1">
                  Your Secret Word
                </p>
                <p className="font-display text-3xl sm:text-4xl font-bold text-[#261F1D]">
                  {card.word}
                </p>
              </>
            ) : (
              <>
                <p className="text-xs uppercase tracking-widest text-[#6B4E71] font-semibold mb-1">
                  Blank Script
                </p>
                <p className="font-display text-3xl sm:text-4xl font-bold text-[#5B3D78]">
                  No Word
                </p>
              </>
            )}
          </div>

          <p className="text-sm text-[#5C534E] max-w-sm leading-relaxed">
            {meta.hint}
          </p>

          <button
            type="button"
            onClick={toggleReveal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F3ECE2] hover:bg-[#E8DEC9] text-xs font-bold text-[#4A403B] transition cursor-pointer"
          >
            <EyeOff className="w-3.5 h-3.5" />
            Hide Card
          </button>
        </motion.div>
      )}
    </motion.div>
  );
}
