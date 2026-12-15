import { X, BookOpen, Users, Trophy, Lightbulb, Sparkles } from 'lucide-react';

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

export function HelpModal({ open, onClose }: HelpModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#261F1D]/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl bg-[#FFFDF9] border border-[#E7DDD1] shadow-2xl p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#EFE6DA]">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#E86A50] mb-1">
              <BookOpen className="w-3.5 h-3.5" />
              How to Play Off Script
            </div>
            <h2 className="font-display text-2xl font-bold text-[#261F1D]">
              Rules, Roles & Strategy Tips
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-[#F3ECE2] hover:bg-[#E7DDD1] text-[#4A403B] transition cursor-pointer"
            aria-label="Close help"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-6 mt-5 text-sm text-[#4A403B] leading-relaxed">
          <p className="text-base text-[#261F1D]">
            <strong>Off Script</strong> is a word-based social deduction game for a group. Most players are <strong>Civilians</strong> sharing the same secret word, while a few secretly receive a different word or no word at all. Everyone listens to each other’s clues to figure out who doesn’t share the same script.
          </p>

          <section className="space-y-2.5">
            <h3 className="font-display text-lg font-bold text-[#261F1D] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#E86A50]" />
              The Roles
            </h3>
            <div className="grid gap-2.5">
              <div className="p-3.5 rounded-2xl bg-[#F3FAF6] border border-[#3D8B6E]/25">
                <strong className="text-[#286B51]">Civilians</strong> — All receive the same secret word. Give clues that prove you know it, and identify anyone who doesn’t share it.
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FFF6F2] border border-[#E86A50]/25">
                <strong className="text-[#B8432B]">Undercovers</strong> — Receive a word similar or related to the Civilians’ word. Try to sound like you have the same word without revealing yours.
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F8F4FC] border border-[#8D68B3]/25">
                <strong className="text-[#5B3D78]">Mr. White</strong> — Receives <strong>no word at all</strong>. Bluff based on the clues you hear! Mr. White wins either by surviving until only Mr. White and one other player remain, <strong>or</strong> (when voted out) by guessing the Civilians’ secret word in one final shot.
              </div>
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="font-display text-lg font-bold text-[#261F1D] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#F2A93B]" />
              Each Round
            </h3>
            <ol className="list-decimal list-inside space-y-1.5 pl-1">
              <li>
                <strong>Check Your Word & Order:</strong> Each player views their role and word privately. Once everyone is ready, the game reveals a fresh <strong>randomized playing order</strong>.
              </li>
              <li>
                <strong>Give a Clue:</strong> Going in the playing order, each player shares one word or short phrase related to their secret word—specific enough to prove you know it, subtle enough not to give it away.
              </li>
              <li>
                <strong>Discuss:</strong> Talk about whose clue felt vague, suspicious, or slightly out of step.
              </li>
              <li>
                <strong>Vote (or Skip):</strong> Vote for the player you suspect. The player with the most votes is eliminated—unless a <strong>majority</strong> of remaining players vote to <strong>Skip Voting</strong>.
              </li>
              <li>
                <strong>Reveal the Role:</strong> The eliminated player’s role is revealed (and their word too, if that rule is enabled). If Mr. White is eliminated, they get one chance to guess the Civilians’ word!
              </li>
            </ol>
          </section>

          <section className="p-4 rounded-2xl bg-[#FDF3DC]/65 border border-[#F2A93B]/35 space-y-1.5">
            <h4 className="font-display font-bold text-base text-[#261F1D]">
              Example: “Coffee” vs. “Tea”
            </h4>
            <p>
              Suppose the Civilians’ word is <strong>“coffee”</strong> and the Undercover’s word is <strong>“tea”</strong>. Clues like <em>“morning”</em>, <em>“hot”</em>, <em>“mug”</em>, or <em>“caffeine”</em> fit both words, letting the Undercover blend in. A clue like <em>“espresso”</em> strongly suggests coffee—but saying it might help the Undercover guess the Civilians’ word, or make the clue-giver look suspicious!
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="font-display text-lg font-bold text-[#261F1D] flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#3D8B6E]" />
              How to Win
            </h3>
            <ul className="list-disc list-inside space-y-1.5 pl-1">
              <li>
                <strong>Civilians win</strong> by eliminating all Undercovers and Mr. White.
              </li>
              <li>
                <strong>Undercovers win</strong> when they survive until they equal or outnumber the remaining Civilians.
              </li>
              <li>
                <strong>Mr. White wins</strong> by surviving until only Mr. White and one other person remain, <strong>or</strong> by correctly guessing the Civilians’ word after being eliminated.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="font-display text-lg font-bold text-[#261F1D] flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-[#E86A50]" />
              Pro Tips
            </h3>
            <ul className="list-disc list-inside space-y-1.5 pl-1">
              <li>
                Give clues that fit your word, but avoid naming it or giving away its most obvious association.
              </li>
              <li>
                Listen for clues that are too broad to be useful or that seem to fit a different word.
              </li>
              <li>
                Don’t accuse someone just because their clue differs from yours; they may be a Civilian describing the same word from another angle.
              </li>
              <li>
                As an Undercover, use the clues already given to infer the Civilians’ word, then offer a clue that could plausibly fit both words.
              </li>
            </ul>
          </section>
        </div>

        <div className="mt-6 pt-4 border-t border-[#EFE6DA] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-2xl bg-[#261F1D] hover:bg-[#3A302D] text-white font-bold text-sm transition cursor-pointer"
          >
            Got It, Let’s Play
          </button>
        </div>
      </div>
    </div>
  );
}
