import React, { useState } from 'react';
import { BookOpen, Copy, Check, LogOut, Volume2, VolumeX, Wifi, WifiOff } from 'lucide-react';
import { useGameSocket } from '../context/SocketContext';
import { loadProfile, saveProfile } from '../utils/storage';
import { setSoundMuted, soundFx } from '../utils/sound';
import { HelpModal } from './HelpModal';

export function Layout({ children }: { children: React.ReactNode }) {
  const { room, isConnected, errorToast, clearError, leaveRoom } = useGameSocket();
  const [helpOpen, setHelpOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showWakeHint, setShowWakeHint] = useState(false);

  React.useEffect(() => {
    if (isConnected) {
      setShowWakeHint(false);
      return;
    }
    const id = setTimeout(() => setShowWakeHint(true), 2500);
    return () => clearTimeout(id);
  }, [isConnected]);
  const [muted, setMuted] = useState(() => {
    const initial = loadProfile().soundMuted;
    setSoundMuted(initial);
    return initial;
  });

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
    saveProfile({ soundMuted: next });
    if (!next) {
      soundFx.unmutePing();
    }
  };

  const copyInvite = async () => {
    if (!room) return;
    const url = `${window.location.origin}/room/${room.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="sticky top-0 z-30 backdrop-blur-md bg-[#FAF6F0]/90 border-b border-[#E7DDD1]">
        <div className="max-w-5xl mx-auto px-3.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl bg-[#E86A50] text-white flex items-center justify-center text-base sm:text-lg shadow-sm shadow-[#E86A50]/25 shrink-0">
              <span>🎭</span>
              <span
                className={`sm:hidden absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#FAF6F0] ${
                  isConnected ? 'bg-[#3D8B6E]' : 'bg-[#D9483B]'
                }`}
                title={isConnected ? 'Connected' : 'Reconnecting'}
              />
            </div>
            <div className="min-w-0 flex items-center gap-2">
              <span className="font-display text-base sm:text-xl font-bold tracking-tight text-[#261F1D] whitespace-nowrap">
                Off Script
              </span>
              <span
                className={`hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                  isConnected
                    ? 'bg-[#E4F3EA] text-[#286B51]'
                    : 'bg-[#FDE8DF] text-[#B8432B]'
                }`}
                title={isConnected ? 'Connected' : 'Reconnecting'}
              >
                {isConnected ? (
                  <Wifi className="w-3 h-3" />
                ) : (
                  <WifiOff className="w-3 h-3" />
                )}
                <span>{isConnected ? 'Live' : 'Offline'}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {room && (
              <button
                type="button"
                onClick={copyInvite}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[38px] rounded-xl bg-white border border-[#E7DDD1] hover:border-[#E86A50]/50 text-xs font-bold text-[#261F1D] transition cursor-pointer shadow-2xs"
                title="Copy invite link"
              >
                <span className="text-[#7E7068] hidden sm:inline">Room</span>
                <span className="tracking-widest font-extrabold text-[#E86A50]">
                  {room.code}
                </span>
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-[#3D8B6E]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#7E7068]" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={toggleSound}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white border border-[#E7DDD1] hover:bg-[#F5EFE6] text-[#4A403B] flex items-center justify-center transition cursor-pointer"
              title={muted ? 'Unmute sounds' : 'Mute sounds'}
              aria-label="Toggle sound"
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-[#8E8078]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#E86A50]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[38px] rounded-xl bg-white border border-[#E7DDD1] hover:bg-[#F5EFE6] text-xs font-bold text-[#261F1D] transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#E86A50]" />
              <span className="hidden xs:inline sm:hidden">Rules</span>
              <span className="hidden sm:inline">How to Play</span>
            </button>

            {room && (
              <button
                type="button"
                onClick={() => leaveRoom()}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white border border-[#E7DDD1] hover:bg-[#FDE8DF] hover:border-[#E86A50]/40 text-[#6B5F59] hover:text-[#B8432B] flex items-center justify-center transition cursor-pointer"
                title="Leave room"
                aria-label="Leave room"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {errorToast && (
        <div className="fixed bottom-20 sm:bottom-5 inset-x-4 sm:inset-x-auto sm:right-5 z-50 sm:max-w-sm">
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#261F1D] text-white text-sm font-medium shadow-xl">
            <span>{errorToast}</span>
            <button
              type="button"
              onClick={clearError}
              className="text-xs font-bold text-[#F2A93B] hover:underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-5xl w-full mx-auto px-3.5 sm:px-6 py-4 sm:py-8 pb-24 lg:pb-10">
        {!isConnected && showWakeHint && (
          <div className="mb-4 px-4 py-2.5 rounded-2xl bg-[#FDF3DC] border border-[#F2A93B]/40 text-xs font-semibold text-[#8E5B0B] text-center">
            Waking up the game server — this can take ~30 seconds after inactivity. Hang tight!
          </div>
        )}
        {children}
      </main>

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
