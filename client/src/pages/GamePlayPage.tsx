import { useEffect, useState } from 'react';
import {
  Check,
  FastForward,
  Ghost,
  MessageCircle,
  Send,
  ShieldAlert,
  SkipForward,
  Sparkles,
  Users,
  Vote,
} from 'lucide-react';
import { useGameSocket } from '../context/SocketContext';
import { soundFx } from '../utils/sound';
import { AvatarBadge } from '../components/AvatarBadge';
import { OrderBanner } from '../components/OrderBanner';
import { TimerBar, useCountdown } from '../components/TimerBar';
import { WordCard } from '../components/WordCard';

const REACTION_EMOJIS = ['🤔', '👀', '✅', '😂', '🎭'];

export function GamePlayPage() {
  const {
    room,
    submitClue,
    readyToVote,
    startVoteNow,
    castVote,
    submitMrWhiteGuess,
    continueAfterElimination,
    hostForceAdvance,
    sendChat,
    sendReaction,
  } = useGameSocket();

  const [clueInput, setClueInput] = useState('');
  const [selectedVote, setSelectedVote] = useState<string | null>(null);
  const [mrWhiteGuessInput, setMrWhiteGuessInput] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [chatTab, setChatTab] = useState<'table' | 'ghost'>('table');
  const [mobileSection, setMobileSection] = useState<'play' | 'social'>('play');
  const [activeClueRound, setActiveClueRound] = useState<number>(1);

  const me = room?.players.find((p) => p.id === room.myPlayerId);
  const isHost = Boolean(me?.isHost);
  const isMyTurn =
    room?.phase === 'CLUE_TURN' &&
    room.currentTurnPlayerId === room.myPlayerId;

  useEffect(() => {
    if (room?.round) {
      setActiveClueRound(room.round);
    }
  }, [room?.round]);

  useEffect(() => {
    if (isMyTurn) {
      soundFx.yourTurn();
      setMobileSection('play');
    }
  }, [isMyTurn, room?.round]);

  useEffect(() => {
    if (room?.phase === 'VOTE' || room?.phase === 'MR_WHITE_GUESS') {
      setSelectedVote(null);
      setMobileSection('play');
    }
  }, [room?.phase, room?.revoteCandidates?.join(',')]);

  if (!room || !me) return null;

  const alivePlayers = room.players.filter((p) => p.isAlive);
  const skipMajorityNeeded = Math.floor(alivePlayers.length / 2) + 1;
  const activeTurnPlayer = room.players.find(
    (p) => p.id === room.currentTurnPlayerId
  );

  const roundClues = room.clues.filter((c) => c.round === activeClueRound);
  const availableRounds = Array.from(
    { length: Math.max(1, room.round) },
    (_, i) => i + 1
  );

  const timerTotal =
    room.phase === 'CLUE_TURN'
      ? room.rules.timers.clueTurnSec
      : room.phase === 'DISCUSS'
        ? room.rules.timers.discussSec
        : room.phase === 'VOTE'
          ? room.rules.timers.voteSec
          : room.phase === 'MR_WHITE_GUESS'
            ? room.rules.timers.mrWhiteGuessSec
            : 5;

  const handleClueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clueInput.trim()) return;
    soundFx.tap();
    const res = await submitClue(clueInput);
    if (res.ok) setClueInput('');
  };

  const handleVoteSubmit = async (target: string) => {
    soundFx.tap();
    setSelectedVote(target);
    await castVote(target);
  };

  const handleMrWhiteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mrWhiteGuessInput.trim()) return;
    soundFx.tap();
    const res = await submitMrWhiteGuess(mrWhiteGuessInput);
    if (res.ok) setMrWhiteGuessInput('');
  };

  const handleChatSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const res = await sendChat(chatInput, chatTab === 'ghost');
    if (res.ok) setChatInput('');
  };

  const filteredMessages = room.chatMessages.filter((m) =>
    chatTab === 'ghost' ? m.isGhost : !m.isGhost
  );

  const mainColumn = (
    <div className="space-y-4 sm:space-y-5">
      {/* CLUE_TURN PHASE */}
      {room.phase === 'CLUE_TURN' && (
        <section className="paper-card-warm rounded-3xl p-4 sm:p-6 space-y-3.5 border-2 border-[#E86A50]/25">
          {isMyTurn ? (
            <>
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#E86A50]">
                <Sparkles className="w-4 h-4" />
                Your Turn to Give a Clue
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#261F1D]">
                Drop one word or short phrase
              </h2>
              <p className="text-xs text-[#6B5F59]">
                Prove you know the word without making it too obvious for Undercovers or Mr. White!
              </p>
              <form
                onSubmit={handleClueSubmit}
                className="flex flex-col sm:flex-row gap-2.5"
              >
                <input
                  type="text"
                  maxLength={48}
                  autoFocus
                  value={clueInput}
                  onChange={(e) => setClueInput(e.target.value)}
                  placeholder="Type your clue..."
                  className="flex-1 px-4 py-3 rounded-2xl bg-white border border-[#E7DDD1] text-base font-semibold focus:outline-none focus:border-[#E86A50]"
                />
                <button
                  type="submit"
                  className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-[#E86A50] hover:bg-[#D75940] text-white font-bold text-sm shadow-sm cursor-pointer shrink-0"
                >
                  Submit Clue
                </button>
              </form>
            </>
          ) : (
            <div className="flex items-center gap-3.5 py-1">
              {activeTurnPlayer && (
                <AvatarBadge
                  avatarId={activeTurnPlayer.avatar}
                  size="lg"
                  isActiveTurn
                />
              )}
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#7E7068]">
                  Listening for Clue...
                </div>
                <h2 className="font-display text-lg sm:text-2xl font-bold text-[#261F1D]">
                  {activeTurnPlayer?.name} is thinking of a clue
                </h2>
              </div>
            </div>
          )}
        </section>
      )}

      {/* DISCUSS PHASE */}
      {room.phase === 'DISCUSS' && (
        <section className="paper-card-warm rounded-3xl p-4 sm:p-6 space-y-4 border-2 border-[#F2A93B]/35">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#B2740F]">
                Discussion Time
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#261F1D]">
                Who sounds Off Script?
              </h2>
            </div>

            {me.isAlive && (
              <button
                type="button"
                disabled={me.isReadyToVote}
                onClick={() => readyToVote()}
                className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer ${
                  me.isReadyToVote
                    ? 'bg-[#E4F3EA] text-[#286B51] border border-[#3D8B6E]/30 cursor-default'
                    : 'bg-[#261F1D] hover:bg-[#3A302D] text-white'
                }`}
              >
                <Check className="w-4 h-4" />
                {me.isReadyToVote
                  ? `Ready (${alivePlayers.filter((p) => p.isReadyToVote).length}/${alivePlayers.length})`
                  : 'Ready to Vote'}
              </button>
            )}
          </div>

          <p className="text-xs sm:text-sm text-[#5C534E]">
            Compare clues below and debate in chat. Voting opens when everyone is ready{room.rules.timersEnabled ? ' or the clock runs out' : ''}.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-[#7E7068] mr-1">
                Vibe:
              </span>
              {REACTION_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => sendReaction(emoji)}
                  className="w-9 h-9 rounded-xl bg-white border border-[#E7DDD1] hover:scale-110 active:scale-95 transition text-base cursor-pointer"
                >
                  {emoji}
                </button>
              ))}
            </div>

            {isHost && (
              <button
                type="button"
                onClick={() => startVoteNow()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#E86A50] hover:bg-[#D75940] text-white text-xs font-bold cursor-pointer"
              >
                <Vote className="w-3.5 h-3.5" />
                Start Vote Now
              </button>
            )}
          </div>
        </section>
      )}

      {/* VOTE PHASE */}
      {room.phase === 'VOTE' && (
        <section className="paper-card-warm rounded-3xl p-4 sm:p-6 space-y-4 border-2 border-[#E86A50]/35">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#E86A50]">
                {room.revoteCandidates ? 'Tie-Breaker Revote' : 'Elimination Vote'}
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#261F1D]">
                {room.revoteCandidates
                  ? 'Choose among the tied suspects'
                  : 'Point out who to eliminate'}
              </h2>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-white border border-[#E7DDD1] text-[#5C534E]">
              {alivePlayers.filter((p) => p.hasVoted).length} /{' '}
              {alivePlayers.length} Voted
            </span>
          </div>

          {me.isAlive ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {alivePlayers
                  .filter((p) => {
                    if (p.id === room.myPlayerId) return false;
                    if (
                      room.revoteCandidates &&
                      !room.revoteCandidates.includes(p.id)
                    ) {
                      return false;
                    }
                    return true;
                  })
                  .map((candidate) => {
                    const chosen = selectedVote === candidate.id;
                    return (
                      <button
                        key={candidate.id}
                        type="button"
                        onClick={() => handleVoteSubmit(candidate.id)}
                        className={`flex items-center justify-between gap-3 p-3.5 min-h-[56px] rounded-2xl border-2 text-left transition cursor-pointer ${
                          chosen
                            ? 'bg-[#FDE8DF] border-[#E86A50]'
                            : 'bg-white border-[#EFE6DA] hover:border-[#E86A50]/50 active:scale-[0.99]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <AvatarBadge avatarId={candidate.avatar} size="sm" />
                          <span className="font-bold text-sm text-[#261F1D] truncate">
                            {candidate.name}
                          </span>
                        </div>
                        <span className="text-xs font-extrabold text-[#E86A50] shrink-0">
                          {chosen ? 'Voted ✓' : 'Accuse'}
                        </span>
                      </button>
                    );
                  })}
              </div>

              <button
                type="button"
                onClick={() => handleVoteSubmit('SKIP')}
                className={`w-full flex items-center justify-between gap-3 p-3.5 min-h-[56px] rounded-2xl border-2 text-left transition cursor-pointer ${
                  selectedVote === 'SKIP'
                    ? 'bg-[#E4F3EA] border-[#3D8B6E] text-[#286B51]'
                    : 'bg-white border-[#E7DDD1] hover:bg-[#FAF6F0] text-[#261F1D] active:scale-[0.99]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 border-2 ${
                      selectedVote === 'SKIP'
                        ? 'bg-white border-[#3D8B6E] text-[#286B51]'
                        : 'bg-[#F3ECE2] border-[#D8CBB8] text-[#5C534E]'
                    }`}
                  >
                    <SkipForward className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate">
                      Skip Voting
                    </div>
                    <div className="text-[11px] text-[#6B5F59]">
                      Keep everyone • needs {skipMajorityNeeded}/{alivePlayers.length} majority
                    </div>
                  </div>
                </div>
                <span
                  className={`text-xs font-extrabold shrink-0 ${
                    selectedVote === 'SKIP' ? 'text-[#286B51]' : 'text-[#5C534E]'
                  }`}
                >
                  {selectedVote === 'SKIP' ? 'Voted ✓' : 'Skip'}
                </span>
              </button>
            </>
          ) : (
            <p className="text-sm text-[#6B5F59]">
              Surviving players are casting their secret ballots...
            </p>
          )}
        </section>
      )}

      {/* MR_WHITE_GUESS PHASE */}
      {room.phase === 'MR_WHITE_GUESS' && room.eliminationInfo && (
        <section className="paper-card-warm rounded-3xl p-5 sm:p-6 space-y-4 border-2 border-[#8D68B3]/45">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EFE8F6] text-[#5B3D78] text-xs font-extrabold uppercase">
            <ShieldAlert className="w-4 h-4" />
            Mr. White Caught — Last Chance!
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#261F1D]">
            {room.eliminationInfo.playerName} was Mr. White!
          </h2>

          {room.eliminationInfo.playerId === room.myPlayerId ? (
            <form onSubmit={handleMrWhiteSubmit} className="space-y-3">
              <p className="text-sm text-[#4A403B]">
                You have <strong>one shot</strong> to guess the Civilians’ secret word. Guess right and you win immediately!
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  autoFocus
                  maxLength={40}
                  value={mrWhiteGuessInput}
                  onChange={(e) => setMrWhiteGuessInput(e.target.value)}
                  placeholder="Enter Civilians' secret word..."
                  className="flex-1 px-4 py-3 rounded-2xl bg-white border border-[#8D68B3]/40 text-base font-bold focus:outline-none focus:border-[#5B3D78]"
                />
                <button
                  type="submit"
                  className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-[#5B3D78] hover:bg-[#492F62] text-white font-bold text-sm cursor-pointer"
                >
                  Lock Guess
                </button>
              </div>
            </form>
          ) : (
            <p className="text-sm text-[#5C534E]">
              Hold your breath — {room.eliminationInfo.playerName} is typing their guess for the Civilians’ secret word...
            </p>
          )}
        </section>
      )}

      {/* ELIMINATION_REVEAL PHASE */}
      {room.phase === 'ELIMINATION_REVEAL' && room.eliminationInfo && (
        <section className="paper-card-warm rounded-3xl p-5 sm:p-6 space-y-4 border-2 border-[#F2A93B]/45">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#B8432B]">
            Role Revealed
          </span>
          <h2 className="font-display text-2xl font-bold text-[#261F1D]">
            {room.eliminationInfo.playerName} was{' '}
            <span className="text-[#E86A50]">
              {room.eliminationInfo.role.replace('_', ' ')}
            </span>
            !
          </h2>

          {room.eliminationInfo.word && (
            <p className="text-sm font-semibold text-[#4A403B]">
              Their secret word was:{' '}
              <span className="px-2.5 py-1 rounded-lg bg-white border border-[#E7DDD1] font-bold">
                {room.eliminationInfo.word}
              </span>
            </p>
          )}

          {room.eliminationInfo.mrWhiteAttemptedGuess && (
            <p className="text-sm text-[#5B3D78] font-semibold">
              Mr. White guessed “{room.eliminationInfo.mrWhiteAttemptedGuess}” — incorrect!
            </p>
          )}

          {room.lastVoteSummary?.ballots && (
            <div className="pt-2 border-t border-[#EFE6DA] flex flex-wrap gap-2">
              {Object.entries(room.lastVoteSummary.ballots).map(
                ([voterId, targetId]) => {
                  const voter = room.players.find((p) => p.id === voterId);
                  const target =
                    targetId === 'SKIP'
                      ? 'Skip'
                      : room.players.find((p) => p.id === targetId)?.name ??
                        '?';
                  return (
                    <span
                      key={voterId}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-white border border-[#EFE6DA] text-[#5C534E]"
                    >
                      <strong>{voter?.name}</strong> → {target}
                    </span>
                  );
                }
              )}
            </div>
          )}

          {isHost && (
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => continueAfterElimination()}
                className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-[#261F1D] hover:bg-[#3A302D] text-white text-xs font-bold cursor-pointer"
              >
                Start Round {room.round + 1}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Clue Board */}
      <section className="paper-card rounded-3xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-[#261F1D]">
            Clue Table
          </h3>
          <div className="flex gap-1.5 overflow-x-auto">
            {availableRounds.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setActiveClueRound(r)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeClueRound === r
                    ? 'bg-[#261F1D] text-white'
                    : 'bg-[#F3ECE2] text-[#6B5F59] hover:text-[#261F1D]'
                }`}
              >
                R{r}
              </button>
            ))}
          </div>
        </div>

        {roundClues.length === 0 ? (
          <p className="text-sm text-[#8E8078] italic py-4 text-center">
            No clues submitted yet for Round {activeClueRound}.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {roundClues.map((clue) => {
              const author = room.players.find(
                (p) => p.id === clue.playerId
              );
              return (
                <div
                  key={clue.id}
                  className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAF6F0] border border-[#EFE6DA]"
                >
                  {author && (
                    <AvatarBadge
                      avatarId={author.avatar}
                      size="sm"
                      isAlive={author.isAlive}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#6B5F59] truncate">
                        {clue.playerName}
                      </span>
                      {room.reactions[clue.playerId] && (
                        <span>{room.reactions[clue.playerId]}</span>
                      )}
                    </div>
                    <p
                      className={`font-display text-base font-bold truncate ${
                        clue.timedOut
                          ? 'text-[#9D8E85] italic'
                          : 'text-[#261F1D]'
                      }`}
                    >
                      “{clue.text}”
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );

  const socialColumn = (
    <div className="space-y-4 sm:space-y-5">
      {/* Roster */}
      <section className="paper-card rounded-3xl p-4 sm:p-5 space-y-3">
        <h3 className="font-display text-base font-bold text-[#261F1D]">
          Players
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {room.players.map((p) => (
            <div
              key={p.id}
              className={`flex items-center gap-2.5 p-2.5 rounded-2xl border ${
                !p.isAlive
                  ? 'bg-[#F5F1EC] border-[#E7DDD1] opacity-65'
                  : 'bg-white border-[#EFE6DA]'
              }`}
            >
              <AvatarBadge
                avatarId={p.avatar}
                size="sm"
                isAlive={p.isAlive}
                isActiveTurn={p.id === room.currentTurnPlayerId}
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#261F1D] truncate">
                  {p.name}
                </p>
                <p className="text-[11px] text-[#7E7068] truncate">
                  {!p.isAlive
                    ? p.revealedRole?.replace('_', ' ') ?? 'Eliminated'
                    : room.phase === 'VOTE'
                      ? p.hasVoted
                        ? 'Voted ✓'
                        : 'Voting...'
                      : room.reactions[p.id] ?? 'In game'}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Table Chat / Ghost Lounge */}
      <section className="paper-card rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-bold text-[#261F1D] flex items-center gap-1.5">
            <MessageCircle className="w-4 h-4 text-[#E86A50]" />
            Room Chat
          </h3>
          {!me.isAlive && room.rules.allowGhostChat && (
            <div className="flex gap-1 bg-[#F3ECE2] p-0.5 rounded-xl text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setChatTab('table')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  chatTab === 'table'
                    ? 'bg-white text-[#261F1D]'
                    : 'text-[#6B5F59]'
                }`}
              >
                Table
              </button>
              <button
                type="button"
                onClick={() => setChatTab('ghost')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                  chatTab === 'ghost'
                    ? 'bg-[#5B3D78] text-white'
                    : 'text-[#6B5F59]'
                }`}
              >
                Ghost Lounge
              </button>
            </div>
          )}
        </div>

        <div className="h-56 overflow-y-auto space-y-2 pr-1">
          {filteredMessages.map((msg) => (
            <div
              key={msg.id}
              className={`text-xs ${
                msg.isSystem
                  ? 'text-[#7E7068] italic text-center py-0.5'
                  : msg.isGhost
                    ? 'bg-[#EFE8F6] text-[#432B59] rounded-xl px-3 py-2'
                    : 'bg-[#FAF6F0] rounded-xl px-3 py-2'
              }`}
            >
              {!msg.isSystem && (
                <span className="font-bold mr-1.5">{msg.playerName}:</span>
              )}
              <span>{msg.text}</span>
            </div>
          ))}
        </div>

        {me.isAlive || chatTab === 'ghost' ? (
          <form onSubmit={handleChatSend} className="flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={
                chatTab === 'ghost'
                  ? 'Whisper in the Ghost Lounge...'
                  : 'Discuss clues...'
              }
              maxLength={240}
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E7DDD1] text-base sm:text-xs focus:outline-none focus:border-[#E86A50]"
            />
            <button
              type="submit"
              className="px-3.5 py-2.5 rounded-xl bg-[#261F1D] hover:bg-[#3A302D] text-white cursor-pointer"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <p className="text-[11px] text-[#7E7068] text-center">
            Eliminated players can talk in the Ghost Lounge so alive players aren’t spoiled!
          </p>
        )}
      </section>
    </div>
  );

  const secondsLeft = useCountdown(room?.phaseEndsAt ?? null);
  const timerPct =
    room?.phaseEndsAt && secondsLeft !== null && timerTotal > 0
      ? Math.max(0, Math.min(100, (secondsLeft / timerTotal) * 100))
      : null;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Unified Balanced Status Bar */}
      <div className="paper-card rounded-2xl px-3.5 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center h-8 px-3 rounded-full bg-[#261F1D] text-white text-xs font-extrabold uppercase tracking-wider">
              Round {room.round}
            </span>
            <span className="inline-flex items-center h-8 px-3 rounded-full bg-[#FAF6F0] border border-[#E7DDD1] text-xs font-bold text-[#5C534E]">
              {alivePlayers.length} Alive
            </span>
            {!me.isAlive && (
              <span className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-[#EFE8F6] text-[#5B3D78] text-xs font-bold">
                <Ghost className="w-3.5 h-3.5" />
                Spectating
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <TimerBar
              phaseEndsAt={room.phaseEndsAt}
              totalSec={timerTotal}
              compact
            />
            {isHost &&
              (room.phase === 'DISCUSS' ||
                room.phase === 'VOTE' ||
                room.phase === 'ELIMINATION_REVEAL') && (
                <button
                  type="button"
                  onClick={() => hostForceAdvance()}
                  className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-[#FAF6F0] border border-[#E7DDD1] hover:bg-[#F3ECE2] text-xs font-bold text-[#5C534E] cursor-pointer"
                  title="Host: Advance current phase"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Advance</span>
                </button>
              )}
          </div>
        </div>

        {timerPct !== null && (
          <div className="h-1.5 w-full rounded-full bg-[#EFE6DA] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                (secondsLeft ?? 99) <= 7 ? 'bg-[#E86A50]' : 'bg-[#F2A93B]'
              }`}
              style={{ width: `${timerPct}%` }}
            />
          </div>
        )}
      </div>

      {/* Private Word Reminder + Speaking Order */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-stretch">
        <div className="md:col-span-5">
          {room.myCard && <WordCard card={room.myCard} compact />}
        </div>
        <div className="md:col-span-7">
          <OrderBanner
            players={room.players}
            speakingOrder={room.speakingOrder}
            currentTurnPlayerId={room.currentTurnPlayerId}
            myPlayerId={room.myPlayerId}
          />
        </div>
      </div>

      {/* Last Vote Result Banner (if any) */}
      {room.lastVoteSummary && room.phase === 'CLUE_TURN' && (
        <div className="px-4 py-3 rounded-2xl bg-[#FDF3DC]/80 border border-[#F2A93B]/35 text-xs font-semibold text-[#6E4709]">
          {room.lastVoteSummary.wasSkipped
            ? room.lastVoteSummary.skipCount === 0
              ? 'Last round: Voting timed out with no votes — nobody was eliminated.'
              : `Last round: Majority voted to skip (${room.lastVoteSummary.skipCount}/${room.lastVoteSummary.aliveCountAtVote}).`
            : room.lastVoteSummary.wasTie
              ? 'Last round: Vote ended in a tie — nobody was eliminated.'
              : `Last round: ${
                  room.players.find(
                    (p) => p.id === room.lastVoteSummary?.eliminatedPlayerId
                  )?.name ?? 'A player'
                } was eliminated.`}
        </div>
      )}

      {/* Mobile Tab Switcher */}
      <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-[#EFE6DA]/80 border border-[#E7DDD1] lg:hidden">
        <button
          type="button"
          onClick={() => setMobileSection('play')}
          className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
            mobileSection === 'play'
              ? 'bg-white text-[#261F1D] shadow-xs'
              : 'text-[#6B5F59]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-[#E86A50]" />
          Play & Clues
        </button>
        <button
          type="button"
          onClick={() => setMobileSection('social')}
          className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
            mobileSection === 'social'
              ? 'bg-white text-[#261F1D] shadow-xs'
              : 'text-[#6B5F59]'
          }`}
        >
          <Users className="w-3.5 h-3.5 text-[#3D8B6E]" />
          Players & Chat ({room.players.length})
        </button>
      </div>

      {/* Mobile View */}
      <div className="lg:hidden">
        {mobileSection === 'play' ? mainColumn : socialColumn}
      </div>

      {/* Desktop View */}
      <div className="hidden lg:grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">{mainColumn}</div>
        <div className="lg:col-span-5">{socialColumn}</div>
      </div>
    </div>
  );
}
