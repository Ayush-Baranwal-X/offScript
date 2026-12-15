import { useState } from 'react';
import { Check, Copy, MessageCircle, Play, Send, Settings2, Share2, UserX, Users } from 'lucide-react';
import { validateRoleConfig } from '@off-script/shared';
import { useGameSocket } from '../context/SocketContext';
import { AvatarBadge } from '../components/AvatarBadge';
import { RulesStudio } from '../components/RulesStudio';

export function LobbyPage() {
  const {
    room,
    updateRules,
    startGame,
    kickPlayer,
    sendChat,
  } = useGameSocket();

  const [copied, setCopied] = useState(false);
  const [chatText, setChatText] = useState('');
  const [starting, setStarting] = useState(false);
  const [mobileTab, setMobileTab] = useState<'players' | 'rules' | 'chat'>('players');

  if (!room) return null;

  const me = room.players.find((p) => p.id === room.myPlayerId);
  const isHost = Boolean(me?.isHost);
  const roleCheck = validateRoleConfig(
    room.players.length,
    room.rules.undercoverCount,
    room.rules.mrWhiteCount
  );

  const inviteUrl = `${window.location.origin}/room/${room.code}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const shareInvite = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join my Off Script room!',
          text: `Join our Off Script game with room code ${room.code}`,
          url: inviteUrl,
        });
        return;
      } catch {
        // fallback to copy
      }
    }
    await copyLink();
  };

  const handleStart = async () => {
    setStarting(true);
    await startGame();
    setStarting(false);
  };

  const handleChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    const res = await sendChat(chatText);
    if (res.ok) setChatText('');
  };

  const playersCard = (
    <section className="paper-card rounded-3xl p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg font-bold text-[#261F1D]">
          Players ({room.players.length})
        </h3>
        <span className="text-xs font-semibold text-[#7E7068]">
          {room.players.length < 3
            ? `Need ${3 - room.players.length} more`
            : 'Ready to play'}
        </span>
      </div>

      <div className="space-y-2">
        {room.players.map((p) => (
          <div
            key={p.id}
            className={`flex items-center justify-between gap-2.5 p-2.5 rounded-2xl border ${
              p.id === room.myPlayerId
                ? 'bg-[#FFF7F2] border-[#E86A50]/35'
                : 'bg-[#FAF6F0]/65 border-[#EFE6DA]'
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
                  {p.id === room.myPlayerId && (
                    <span className="ml-1 text-xs text-[#E86A50]">(You)</span>
                  )}
                </p>
                <p className="text-[11px] text-[#7E7068]">
                  {p.isConnected ? 'Online' : 'Reconnecting...'}
                </p>
              </div>
            </div>

            {isHost && !p.isHost && (
              <button
                type="button"
                onClick={() => kickPlayer(p.id)}
                title={`Remove ${p.name}`}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[#9D8E85] hover:text-[#B8432B] hover:bg-[#FDE8DF] transition cursor-pointer"
              >
                <UserX className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );

  const chatCard = (
    <section className="paper-card rounded-3xl p-4 sm:p-5 space-y-3">
      <h3 className="font-display text-base font-bold text-[#261F1D]">
        Table Chat
      </h3>
      <div className="h-52 lg:h-44 overflow-y-auto space-y-2 pr-1">
        {room.chatMessages.map((msg) => (
          <div
            key={msg.id}
            className={`text-xs ${
              msg.isSystem
                ? 'text-[#7E7068] italic text-center py-0.5'
                : 'bg-[#FAF6F0] rounded-xl px-3 py-2'
            }`}
          >
            {!msg.isSystem && (
              <span className="font-bold text-[#261F1D] mr-1.5">
                {msg.playerName}:
              </span>
            )}
            <span className="text-[#4A403B]">{msg.text}</span>
          </div>
        ))}
      </div>
      <form onSubmit={handleChat} className="flex gap-2">
        <input
          type="text"
          value={chatText}
          onChange={(e) => setChatText(e.target.value)}
          placeholder="Say hi to the room..."
          maxLength={200}
          className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E7DDD1] text-base sm:text-xs focus:outline-none focus:border-[#E86A50]"
        />
        <button
          type="submit"
          className="px-3.5 py-2.5 rounded-xl bg-[#261F1D] hover:bg-[#3A302D] text-white transition cursor-pointer"
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </section>
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top Invite & Desktop Start Bar */}
      <div className="paper-card-warm rounded-3xl p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#7E7068]">
              Room
            </span>
            <span className="px-3 py-1 rounded-xl bg-[#FDE8DF] text-[#B8432B] font-extrabold tracking-widest text-lg">
              {room.code}
            </span>
            <button
              type="button"
              onClick={shareInvite}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E7DDD1] hover:border-[#E86A50]/50 text-xs font-bold text-[#261F1D] transition cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#3D8B6E]" />
                  Copied!
                </>
              ) : (
                <>
                  {typeof navigator !== 'undefined' && 'share' in navigator ? (
                    <Share2 className="w-3.5 h-3.5 text-[#E86A50]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#7E7068]" />
                  )}
                  Invite Friends
                </>
              )}
            </button>
          </div>
          <p className="text-xs sm:text-sm text-[#6B5F59]">
            {room.rules.gameMode === 'WORD_AND_ORDER_ONLY'
              ? 'Word & Order Only (IRL)'
              : 'Full Online Mode'}{' '}
            • {room.rules.timersEnabled ? 'Timed' : 'Free Play (No Timers)'}
          </p>
        </div>

        {isHost ? (
          <button
            type="button"
            disabled={!roleCheck.valid || starting}
            onClick={handleStart}
            className="hidden lg:inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-[#E86A50] hover:bg-[#D75940] disabled:bg-[#D8CFC6] disabled:cursor-not-allowed text-white font-bold text-base shadow-md shadow-[#E86A50]/20 transition cursor-pointer shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            {starting ? 'Dealing Words...' : 'Start Game'}
          </button>
        ) : (
          <div className="px-4 py-2.5 rounded-2xl bg-[#FDF3DC] border border-[#F2A93B]/35 text-xs font-bold text-[#8E5B0B] text-center">
            Waiting for host to start...
          </div>
        )}
      </div>

      {/* Mobile Tab Switcher */}
      <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-[#EFE6DA]/80 border border-[#E7DDD1] lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab('players')}
          className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
            mobileTab === 'players'
              ? 'bg-white text-[#261F1D] shadow-xs'
              : 'text-[#6B5F59]'
          }`}
        >
          <Users className="w-3.5 h-3.5 text-[#E86A50]" />
          Players ({room.players.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('rules')}
          className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
            mobileTab === 'rules'
              ? 'bg-white text-[#261F1D] shadow-xs'
              : 'text-[#6B5F59]'
          }`}
        >
          <Settings2 className="w-3.5 h-3.5 text-[#3D8B6E]" />
          Rules
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('chat')}
          className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
            mobileTab === 'chat'
              ? 'bg-white text-[#261F1D] shadow-xs'
              : 'text-[#6B5F59]'
          }`}
        >
          <MessageCircle className="w-3.5 h-3.5 text-[#F2A93B]" />
          Chat
        </button>
      </div>

      {/* Mobile Single-Tab Content */}
      <div className="lg:hidden">
        {mobileTab === 'players' && playersCard}
        {mobileTab === 'rules' && (
          <RulesStudio
            rules={room.rules}
            playerCount={room.players.length}
            isHost={isHost}
            availablePacks={room.availablePacks}
            onUpdate={updateRules}
          />
        )}
        {mobileTab === 'chat' && chatCard}
      </div>

      {/* Desktop 2-Column Content */}
      <div className="hidden lg:grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-6">
          {playersCard}
          {chatCard}
        </div>
        <div className="lg:col-span-8">
          <RulesStudio
            rules={room.rules}
            playerCount={room.players.length}
            isHost={isHost}
            availablePacks={room.availablePacks}
            onUpdate={updateRules}
          />
        </div>
      </div>

      {/* Mobile Sticky Bottom Start Bar (Host Only) */}
      {isHost && (
        <div className="fixed bottom-0 inset-x-0 z-20 lg:hidden bg-[#FAF6F0]/95 backdrop-blur-md border-t border-[#E7DDD1] px-4 py-3">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#261F1D] truncate">
                {room.players.length} {room.players.length === 1 ? 'player' : 'players'} in room
              </p>
              <p className="text-[11px] text-[#6B5F59] truncate">
                {room.players.length < 3
                  ? `Need ${3 - room.players.length} more ${3 - room.players.length === 1 ? 'player' : 'players'}`
                  : roleCheck.valid
                    ? `${roleCheck.civilianCount} Civ • ${room.rules.undercoverCount} UC • ${room.rules.mrWhiteCount} MW`
                    : roleCheck.error}
              </p>
            </div>
            <button
              type="button"
              disabled={!roleCheck.valid || starting}
              onClick={handleStart}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#E86A50] hover:bg-[#D75940] disabled:bg-[#D8CFC6] disabled:cursor-not-allowed text-white font-bold text-sm shadow-md shadow-[#E86A50]/20 transition cursor-pointer shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              {starting ? 'Starting...' : 'Start Game'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
