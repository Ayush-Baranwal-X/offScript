import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Flame, Plus, Sparkles, Trophy, Users } from 'lucide-react';
import { AVATAR_OPTIONS } from '@off-script/shared';
import { useGameSocket } from '../context/SocketContext';
import { loadProfile, loadStats, saveProfile } from '../utils/storage';

export function HomePage() {
  const { createRoom, joinRoom, showError } = useGameSocket();
  const initialProfile = loadProfile();
  const stats = loadStats();

  const [name, setName] = useState(initialProfile.name);
  const [avatar, setAvatar] = useState(initialProfile.avatar);
  const [roomCode, setRoomCode] = useState('');
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);

  useEffect(() => {
    const match = window.location.pathname.match(/^\/room\/([A-Za-z0-9]+)/i);
    if (match?.[1]) {
      setRoomCode(match[1].toUpperCase());
    }
  }, []);

  const persistIdentity = () => {
    saveProfile({ name: name.trim(), avatar });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showError('Please enter your nickname first!');
      return;
    }
    persistIdentity();
    setBusy('create');
    await createRoom(name.trim(), avatar);
    setBusy(null);
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showError('Please enter your nickname first!');
      return;
    }
    if (!roomCode.trim()) {
      showError('Enter the 4-letter room code to join.');
      return;
    }
    persistIdentity();
    setBusy('join');
    await joinRoom(roomCode.trim(), name.trim(), avatar);
    setBusy(null);
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center max-w-2xl mx-auto pt-1 sm:pt-3 space-y-3"
      >
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FDF3DC] border border-[#F2A93B]/40 text-xs font-extrabold text-[#8E5B0B]">
          <Sparkles className="w-3.5 h-3.5" />
          Cozy Social Deduction Party Game
        </div>
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#261F1D] leading-[1.12]">
          Everyone has a script.{' '}
          <span className="text-[#E86A50] italic">Someone’s improvising.</span>
        </h1>
        <p className="text-sm sm:text-base text-[#5C534E] leading-relaxed px-1">
          Join one shared room on your phones, peek at your secret word, give clues in random order, and catch whoever’s going <strong>Off Script</strong>.
        </p>
      </motion.section>

      {/* Main Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* Identity Picker */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.04 }}
          className="lg:col-span-5 paper-card rounded-3xl p-4 sm:p-6 space-y-4"
        >
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#261F1D]">
              1. Pick Your Character
            </h2>
            <p className="text-xs text-[#6B5F59] mt-0.5">
              Saved automatically for your next game night.
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="player-nickname"
              className="block text-xs font-extrabold uppercase tracking-wider text-[#6B5F59]"
            >
              Nickname
            </label>
            <input
              id="player-nickname"
              type="text"
              maxLength={20}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Maya, Captain Chai..."
              className="w-full px-4 py-3 rounded-2xl bg-[#FAF6F0] border border-[#E7DDD1] text-base font-semibold text-[#261F1D] placeholder:text-[#A3968E] focus:outline-none focus:border-[#E86A50] focus:ring-3 focus:ring-[#E86A50]/15"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-extrabold uppercase tracking-wider text-[#6B5F59]">
              Choose Avatar
            </span>
            <div className="grid grid-cols-6 gap-2">
              {AVATAR_OPTIONS.map((opt) => {
                const selected = avatar === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAvatar(opt.id)}
                    title={opt.label}
                    className={`aspect-square min-h-[44px] rounded-2xl border-2 text-xl sm:text-2xl flex items-center justify-center transition cursor-pointer ${
                      selected
                        ? 'scale-105 shadow-sm ring-3 ring-[#E86A50]/25'
                        : 'opacity-85 hover:opacity-100 active:scale-95'
                    }`}
                    style={{
                      backgroundColor: opt.bg,
                      borderColor: selected ? '#E86A50' : opt.border,
                    }}
                  >
                    {opt.emoji}
                  </button>
                );
              })}
            </div>
          </div>

          {stats.gamesPlayed > 0 && (
            <div className="pt-3 border-t border-[#EFE6DA] flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#4A403B]">
                <Trophy className="w-4 h-4 text-[#F2A93B]" />
                {stats.wins}/{stats.gamesPlayed} Wins
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-[#E86A50]">
                <Flame className="w-4 h-4" />
                {stats.currentStreak} Streak (Best {stats.bestStreak})
              </span>
            </div>
          )}
        </motion.div>

        {/* Create or Join */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="lg:col-span-7 space-y-4 sm:space-y-5"
        >
          {/* Join Room first if URL had a room code! */}
          <form
            onSubmit={handleJoin}
            className="paper-card rounded-3xl p-4 sm:p-6 space-y-3.5"
          >
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#261F1D]">
                2. Join Friends with a Code
              </h2>
              <p className="text-xs sm:text-sm text-[#6B5F59]">
                Enter the 4-letter room code shared by your host.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                maxLength={6}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="ROOM CODE (e.g. K7MP)"
                className="flex-1 px-4 py-3 rounded-2xl bg-[#FAF6F0] border border-[#E7DDD1] font-extrabold tracking-widest uppercase text-center sm:text-left text-base text-[#261F1D] placeholder:tracking-normal placeholder:font-medium placeholder:text-[#A3968E] focus:outline-none focus:border-[#3D8B6E]"
              />
              <button
                type="submit"
                disabled={busy !== null}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#261F1D] hover:bg-[#3A302D] disabled:opacity-60 text-white font-bold text-sm transition active:scale-[0.98] cursor-pointer shrink-0"
              >
                {busy === 'join' ? 'Joining...' : 'Join Room'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Host Room */}
          <form
            onSubmit={handleCreate}
            className="paper-card-warm rounded-3xl p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-2 border-[#E86A50]/25"
          >
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#E86A50]">
                <Users className="w-3.5 h-3.5" />
                Or Start a New Table
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#261F1D]">
                Host a Room
              </h2>
              <p className="text-xs sm:text-sm text-[#6B5F59]">
                Get an instant invite link, customize roles, toggle timers, or switch to IRL mode.
              </p>
            </div>
            <button
              type="submit"
              disabled={busy !== null}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#E86A50] hover:bg-[#D75940] disabled:opacity-60 text-white font-bold text-sm shadow-md shadow-[#E86A50]/25 transition active:scale-[0.98] cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              {busy === 'create' ? 'Opening...' : 'Create Room'}
            </button>
          </form>

          {/* Warm Feature Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 sm:p-4 rounded-2xl bg-white/80 border border-[#E7DDD1]">
              <div className="font-bold text-[#261F1D] mb-1">🎲 Random Order</div>
              <p className="text-[#6B5F59]">
                Freshly shuffled speaking order revealed right after everyone checks their word.
              </p>
            </div>
            <div className="p-3.5 sm:p-4 rounded-2xl bg-white/80 border border-[#E7DDD1]">
              <div className="font-bold text-[#261F1D] mb-1">⏱️ Timed or Free</div>
              <p className="text-[#6B5F59]">
                Toggle round clocks on for fast pace, or remove all timers to play freely.
              </p>
            </div>
            <div className="p-3.5 sm:p-4 rounded-2xl bg-white/80 border border-[#E7DDD1]">
              <div className="font-bold text-[#261F1D] mb-1">🪑 Online or IRL</div>
              <p className="text-[#6B5F59]">
                Play fully online or switch to Word & Order Only mode for couch play.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
