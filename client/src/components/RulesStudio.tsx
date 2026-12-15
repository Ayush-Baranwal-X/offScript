import { useState } from 'react';
import {
  Clock,
  Infinity as InfinityIcon,
  Layers,
  Minus,
  Plus,
  PlusCircle,
  Settings2,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import {
  getRecommendedRoleCounts,
  validateRoleConfig,
  type RoomRules,
  type WordPackSummary,
} from '@off-script/shared';

interface RulesStudioProps {
  rules: RoomRules;
  playerCount: number;
  isHost: boolean;
  availablePacks: WordPackSummary[];
  onUpdate: (partial: Partial<RoomRules>) => void;
}

function ToggleRow({
  label,
  description,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label
      className={`flex items-start justify-between gap-4 p-3.5 rounded-2xl border transition ${
        checked
          ? 'bg-[#FFF9F4] border-[#E86A50]/35'
          : 'bg-white border-[#EFE6DA]'
      } ${disabled ? 'opacity-80 cursor-default' : 'cursor-pointer hover:border-[#D9CBB9]'}`}
    >
      <div className="min-w-0">
        <div className="font-bold text-sm text-[#261F1D]">{label}</div>
        <div className="text-xs text-[#6B5F59] mt-0.5 leading-relaxed">
          {description}
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors mt-0.5 ${
          checked ? 'bg-[#E86A50]' : 'bg-[#D6CBC0]'
        } ${disabled ? 'cursor-default' : 'cursor-pointer'}`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </label>
  );
}

export function RulesStudio({
  rules,
  playerCount,
  isHost,
  availablePacks,
  onUpdate,
}: RulesStudioProps) {
  const [customCiv, setCustomCiv] = useState('');
  const [customUc, setCustomUc] = useState('');
  const [showTimersDetail, setShowTimersDetail] = useState(false);

  const roleCheck = validateRoleConfig(
    playerCount,
    rules.undercoverCount,
    rules.mrWhiteCount
  );

  const applyRecommended = () => {
    if (!isHost) return;
    const rec = getRecommendedRoleCounts(Math.max(3, playerCount));
    onUpdate({
      undercoverCount: rec.undercoverCount,
      mrWhiteCount: rec.mrWhiteCount,
    });
  };

  const togglePack = (packId: string) => {
    if (!isHost) return;
    const exists = rules.selectedPackIds.includes(packId);
    const next = exists
      ? rules.selectedPackIds.filter((id) => id !== packId)
      : [...rules.selectedPackIds, packId];
    if (next.length === 0 && rules.customWordPairs.length === 0) return;
    onUpdate({ selectedPackIds: next });
  };

  const addCustomPair = () => {
    if (!isHost) return;
    const c = customCiv.trim();
    const u = customUc.trim();
    if (!c || !u) return;
    onUpdate({
      customWordPairs: [
        ...rules.customWordPairs,
        { id: `cp-${Date.now()}`, civilian: c, undercover: u },
      ],
    });
    setCustomCiv('');
    setCustomUc('');
  };

  const removeCustomPair = (id: string) => {
    if (!isHost) return;
    onUpdate({
      customWordPairs: rules.customWordPairs.filter((p) => p.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      {/* Game Mode */}
      <section className="paper-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-[#261F1D] flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-[#E86A50]" />
            Game Mode
          </h3>
          {!isHost && (
            <span className="text-xs font-semibold text-[#7E7068] bg-[#F3ECE2] px-2.5 py-1 rounded-full">
              Host configures rules
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={!isHost}
            onClick={() => isHost && onUpdate({ gameMode: 'FULL_ONLINE' })}
            className={`text-left p-4 rounded-2xl border-2 transition ${
              rules.gameMode === 'FULL_ONLINE'
                ? 'border-[#E86A50] bg-[#FFF6F2]'
                : 'border-[#EFE6DA] bg-white hover:border-[#DFD2C2]'
            } ${!isHost ? 'cursor-default' : 'cursor-pointer'}`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-[#261F1D]">
                🌐 Full Online Game
              </span>
              {rules.gameMode === 'FULL_ONLINE' && (
                <span className="text-[11px] font-extrabold text-[#E86A50] uppercase">
                  Active
                </span>
              )}
            </div>
            <p className="text-xs text-[#6B5F59] mt-1.5 leading-relaxed">
              Typed clues in random order, live discussion chat, secret voting, skip votes, and Mr. White’s final word guess.
            </p>
          </button>

          <button
            type="button"
            disabled={!isHost}
            onClick={() =>
              isHost && onUpdate({ gameMode: 'WORD_AND_ORDER_ONLY' })
            }
            className={`text-left p-4 rounded-2xl border-2 transition ${
              rules.gameMode === 'WORD_AND_ORDER_ONLY'
                ? 'border-[#3D8B6E] bg-[#F3FAF6]'
                : 'border-[#EFE6DA] bg-white hover:border-[#DFD2C2]'
            } ${!isHost ? 'cursor-default' : 'cursor-pointer'}`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-[#261F1D]">
                🪑 Word & Order Only (IRL)
              </span>
              {rules.gameMode === 'WORD_AND_ORDER_ONLY' && (
                <span className="text-[11px] font-extrabold text-[#3D8B6E] uppercase">
                  Active
                </span>
              )}
            </div>
            <p className="text-xs text-[#6B5F59] mt-1.5 leading-relaxed">
              Everyone sees their secret word and randomized speaking order—then you speak clues, argue, and vote in person!
            </p>
          </button>
        </div>
      </section>

      {/* Role Distribution */}
      <section className="paper-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-[#261F1D] flex items-center gap-2">
            <Users className="w-5 h-5 text-[#F2A93B]" />
            Role Mix ({playerCount} {playerCount === 1 ? 'player' : 'players'})
          </h3>
          {isHost && (
            <button
              type="button"
              onClick={applyRecommended}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FDF3DC] hover:bg-[#FAE7BD] text-xs font-bold text-[#8E5B0B] transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Auto-Balance
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Civilians */}
          <div className="p-4 rounded-2xl bg-[#F3FAF6] border border-[#3D8B6E]/25 flex sm:flex-col justify-between gap-3 min-w-0">
            <div className="min-w-0">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#286B51]">
                Civilians
              </div>
              <div className="text-xs text-[#4E7E6A] mt-0.5">
                Same secret word
              </div>
            </div>
            <div className="flex items-center justify-end sm:justify-between">
              <span className="hidden sm:inline text-[11px] font-semibold text-[#4E7E6A]">
                Auto-filled
              </span>
              <span className="font-display text-3xl font-bold text-[#286B51] tabular-nums leading-none">
                {Math.max(0, roleCheck.civilianCount)}
              </span>
            </div>
          </div>

          {/* Undercovers */}
          <div className="p-4 rounded-2xl bg-[#FFF6F2] border border-[#E86A50]/25 flex sm:flex-col justify-between gap-3 min-w-0">
            <div className="min-w-0">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#B8432B]">
                Undercovers
              </div>
              <div className="text-xs text-[#9A5B4E] mt-0.5">
                Similar word
              </div>
            </div>
            <div className="flex items-center justify-end sm:justify-between gap-2.5 shrink-0">
              {isHost && (
                <button
                  type="button"
                  aria-label="Decrease Undercovers"
                  onClick={() =>
                    onUpdate({
                      undercoverCount: Math.max(0, rules.undercoverCount - 1),
                    })
                  }
                  className="w-9 h-9 rounded-xl bg-white border border-[#E86A50]/30 flex items-center justify-center text-[#B8432B] hover:bg-[#FDE8DF] active:scale-95 transition cursor-pointer shrink-0"
                >
                  <Minus className="w-4 h-4" />
                </button>
              )}
              <span className="font-display text-2xl sm:text-3xl font-bold text-[#B8432B] min-w-[1.5rem] text-center tabular-nums leading-none">
                {rules.undercoverCount}
              </span>
              {isHost && (
                <button
                  type="button"
                  aria-label="Increase Undercovers"
                  onClick={() =>
                    onUpdate({ undercoverCount: rules.undercoverCount + 1 })
                  }
                  className="w-9 h-9 rounded-xl bg-white border border-[#E86A50]/30 flex items-center justify-center text-[#B8432B] hover:bg-[#FDE8DF] active:scale-95 transition cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Mr. White */}
          <div className="p-4 rounded-2xl bg-[#F8F4FC] border border-[#8D68B3]/25 flex sm:flex-col justify-between gap-3 min-w-0">
            <div className="min-w-0">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#5B3D78]">
                Mr. White
              </div>
              <div className="text-xs text-[#7A6194] mt-0.5">
                No word (bluffs)
              </div>
            </div>
            <div className="flex items-center justify-end sm:justify-between gap-2.5 shrink-0">
              {isHost && (
                <button
                  type="button"
                  aria-label="Decrease Mr. Whites"
                  onClick={() =>
                    onUpdate({
                      mrWhiteCount: Math.max(0, rules.mrWhiteCount - 1),
                    })
                  }
                  className="w-9 h-9 rounded-xl bg-white border border-[#8D68B3]/30 flex items-center justify-center text-[#5B3D78] hover:bg-[#EFE8F6] active:scale-95 transition cursor-pointer shrink-0"
                >
                  <Minus className="w-4 h-4" />
                </button>
              )}
              <span className="font-display text-2xl sm:text-3xl font-bold text-[#5B3D78] min-w-[1.5rem] text-center tabular-nums leading-none">
                {rules.mrWhiteCount}
              </span>
              {isHost && (
                <button
                  type="button"
                  aria-label="Increase Mr. Whites"
                  onClick={() =>
                    onUpdate({ mrWhiteCount: rules.mrWhiteCount + 1 })
                  }
                  className="w-9 h-9 rounded-xl bg-white border border-[#8D68B3]/30 flex items-center justify-center text-[#5B3D78] hover:bg-[#EFE8F6] active:scale-95 transition cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {roleCheck.error && (
          <p className="text-xs font-semibold text-[#B8432B] bg-[#FDE8DF] px-3.5 py-2 rounded-xl">
            {roleCheck.error}
          </p>
        )}
        {!roleCheck.error && roleCheck.warning && (
          <p className="text-xs font-semibold text-[#8E5B0B] bg-[#FDF3DC] px-3.5 py-2 rounded-xl">
            {roleCheck.warning}
          </p>
        )}
      </section>

      {/* Timers */}
      <section className="paper-card rounded-3xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
          <div className="flex items-center gap-3.5">
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 transition-colors ${
                rules.timersEnabled
                  ? 'bg-[#FDE8DF] border-[#E86A50]/25 text-[#E86A50]'
                  : 'bg-[#E4F3EA] border-[#3D8B6E]/25 text-[#3D8B6E]'
              }`}
            >
              {rules.timersEnabled ? (
                <Clock className="w-6 h-6" />
              ) : (
                <InfinityIcon className="w-6 h-6" />
              )}
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-[#261F1D]">
                Clocks & Timers
              </h3>
              <p className="text-xs text-[#6B5F59] leading-relaxed">
                {rules.timersEnabled
                  ? 'Every action has a countdown clock to keep rounds snappy.'
                  : 'All clocks removed — play freely at your own pace!'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!isHost}
            onClick={() =>
              isHost && onUpdate({ timersEnabled: !rules.timersEnabled })
            }
            className={`w-full sm:w-auto px-4 py-2.5 rounded-2xl text-xs font-extrabold transition border shrink-0 ${
              rules.timersEnabled
                ? 'bg-[#FDE8DF] text-[#B8432B] border-[#E86A50]/35 hover:bg-[#FAD6C7]'
                : 'bg-[#E4F3EA] text-[#286B51] border-[#3D8B6E]/35 hover:bg-[#D2EBDC]'
            } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
          >
            {rules.timersEnabled ? '⏱️ Timers: ON' : '♾️ Free Play: Untimed'}
          </button>
        </div>

        {rules.timersEnabled && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setShowTimersDetail((s) => !s)}
              className="text-xs font-bold text-[#E86A50] hover:underline cursor-pointer"
            >
              {showTimersDetail
                ? 'Hide timer intervals'
                : 'Customize timer durations'}
            </button>

            {showTimersDetail && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {(
                  [
                    ['wordRevealSec', 'Word Reveal', 10, 90],
                    ['clueTurnSec', 'Clue Turn', 10, 120],
                    ['discussSec', 'Discussion', 20, 240],
                    ['voteSec', 'Voting', 15, 120],
                    ['mrWhiteGuessSec', 'Mr. White Guess', 15, 90],
                  ] as const
                ).map(([key, title, min, max]) => (
                  <div
                    key={key}
                    className="p-3 rounded-2xl bg-[#FAF6F0] border border-[#EFE6DA] flex items-center justify-between gap-3"
                  >
                    <span className="text-xs font-bold text-[#261F1D]">
                      {title}
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={min}
                        max={max}
                        step={5}
                        disabled={!isHost}
                        value={rules.timers[key]}
                        onChange={(e) =>
                          onUpdate({
                            timers: {
                              ...rules.timers,
                              [key]: Number(e.target.value),
                            },
                          })
                        }
                        className="w-24 accent-[#E86A50]"
                      />
                      <span className="text-xs font-extrabold tabular-nums w-9 text-right text-[#4A403B]">
                        {rules.timers[key]}s
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Togglable House Rules */}
      <section className="paper-card rounded-3xl p-5 sm:p-6 space-y-3">
        <h3 className="font-display text-lg font-bold text-[#261F1D]">
          Togglable House Rules
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <ToggleRow
            label="Mr. White Last-Stand Guess"
            description="If Mr. White is voted out, they get one shot to guess the Civilians’ word and steal the win."
            checked={rules.mrWhiteGuessOnElimination}
            disabled={!isHost}
            onChange={(val) => onUpdate({ mrWhiteGuessOnElimination: val })}
          />
          <ToggleRow
            label="Reveal Eliminated Player’s Word"
            description="Show the voted-out player’s secret word alongside their role."
            checked={rules.revealEliminatedWord}
            disabled={!isHost}
            onChange={(val) => onUpdate({ revealEliminatedWord: val })}
          />
          <ToggleRow
            label="Blind Role Identity"
            description="Civilians and Undercovers only see their word—not whether they’re Civilian or Undercover!"
            checked={rules.blindRoleIdentity}
            disabled={!isHost}
            onChange={(val) => onUpdate({ blindRoleIdentity: val })}
          />
          <ToggleRow
            label="Reshuffle Order Every Round"
            description="Generate a brand-new random playing order at the start of every round."
            checked={rules.reshuffleOrderEachRound}
            disabled={!isHost}
            onChange={(val) => onUpdate({ reshuffleOrderEachRound: val })}
          />
          <ToggleRow
            label="Protect Mr. White on Turn 1"
            description="Keep Mr. White from randomly being drawn 1st in Round 1."
            checked={rules.protectMrWhiteFirstTurn}
            disabled={!isHost}
            onChange={(val) => onUpdate({ protectMrWhiteFirstTurn: val })}
          />
          <ToggleRow
            label="Block Secret Word in Clues"
            description="Prevent players from accidentally typing their exact secret word as a clue."
            checked={rules.preventExactWordClue}
            disabled={!isHost}
            onChange={(val) => onUpdate({ preventExactWordClue: val })}
          />
          <ToggleRow
            label="Anonymous Voting"
            description="Hide who voted for whom when tallies are revealed."
            checked={rules.anonymousVoting}
            disabled={!isHost}
            onChange={(val) => onUpdate({ anonymousVoting: val })}
          />
          <ToggleRow
            label="Ghost Lounge Chat"
            description="Allow eliminated players to chat privately with each other while watching."
            checked={rules.allowGhostChat}
            disabled={!isHost}
            onChange={(val) => onUpdate({ allowGhostChat: val })}
          />
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FAF6F0] border border-[#EFE6DA]">
          <div>
            <div className="font-bold text-sm text-[#261F1D]">
              Tie-Breaker Rule
            </div>
            <div className="text-xs text-[#6B5F59]">
              What happens if two or more players tie for most votes.
            </div>
          </div>
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-[#E7DDD1]">
            {(
              [
                ['NO_ELIMINATION', 'No Elimination'],
                ['REVOTE', 'Revote Tied'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                disabled={!isHost}
                onClick={() => isHost && onUpdate({ tieBreaker: val })}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  rules.tieBreaker === val
                    ? 'bg-[#261F1D] text-white'
                    : 'text-[#6B5F59] hover:text-[#261F1D]'
                } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Word Packs & Custom Pairs */}
      <section className="paper-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-[#261F1D] flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#3D8B6E]" />
            Word Packs
          </h3>
          <span className="text-xs font-semibold text-[#6B5F59]">
            {rules.selectedPackIds.length} packs selected
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {availablePacks.map((pack) => {
            const active = rules.selectedPackIds.includes(pack.id);
            return (
              <button
                key={pack.id}
                type="button"
                disabled={!isHost}
                onClick={() => togglePack(pack.id)}
                className={`text-left p-3.5 rounded-2xl border transition flex flex-col justify-between gap-2 ${
                  active
                    ? 'bg-[#F3FAF6] border-[#3D8B6E]/45 shadow-2xs'
                    : 'bg-white border-[#EFE6DA] opacity-70 hover:opacity-100'
                } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="font-bold text-sm text-[#261F1D] leading-snug">
                    <span className="mr-1.5">{pack.emoji}</span>
                    {pack.name}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums shrink-0 ${
                      active
                        ? 'bg-[#3D8B6E]/15 text-[#286B51]'
                        : 'bg-[#F3ECE2] text-[#6B5F59]'
                    }`}
                  >
                    {pack.count}
                  </span>
                </div>
                <p className="text-xs text-[#6B5F59] leading-relaxed">
                  {pack.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Custom Pairs */}
        <div className="pt-2 border-t border-[#EFE6DA] space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-[#7E7068]">
            Custom Word Pairs ({rules.customWordPairs.length})
          </div>
          {isHost && (
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={customCiv}
                onChange={(e) => setCustomCiv(e.target.value)}
                placeholder="Word A (e.g. Chai)"
                maxLength={32}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E7DDD1] text-base sm:text-sm focus:outline-none focus:border-[#E86A50]"
              />
              <input
                type="text"
                value={customUc}
                onChange={(e) => setCustomUc(e.target.value)}
                placeholder="Word B (e.g. Matcha)"
                maxLength={32}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E7DDD1] text-base sm:text-sm focus:outline-none focus:border-[#E86A50]"
              />
              <button
                type="button"
                onClick={addCustomPair}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#261F1D] hover:bg-[#3A302D] text-white text-xs font-bold transition cursor-pointer shrink-0"
              >
                <PlusCircle className="w-4 h-4" />
                Add Pair
              </button>
            </div>
          )}

          {rules.customWordPairs.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {rules.customWordPairs.map((pair) => (
                <span
                  key={pair.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FDF3DC] border border-[#F2A93B]/35 text-xs font-bold text-[#6E4709]"
                >
                  {pair.civilian} / {pair.undercover}
                  {isHost && (
                    <button
                      type="button"
                      onClick={() => removeCustomPair(pair.id)}
                      className="text-[#B8432B] hover:opacity-75 cursor-pointer"
                      aria-label="Remove custom pair"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
