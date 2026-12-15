import { motion } from 'framer-motion';
import type { PublicPlayer } from '@off-script/shared';
import { AvatarBadge } from './AvatarBadge';

interface OrderBannerProps {
  players: PublicPlayer[];
  speakingOrder: string[];
  currentTurnPlayerId: string | null;
  myPlayerId: string;
  detailed?: boolean;
}

export function OrderBanner({
  players,
  speakingOrder,
  currentTurnPlayerId,
  myPlayerId,
  detailed = false,
}: OrderBannerProps) {
  const playerMap = new Map(players.map((p) => [p.id, p]));
  const orderedPlayers = speakingOrder
    .map((id) => playerMap.get(id))
    .filter((p): p is PublicPlayer => Boolean(p));

  if (detailed) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {orderedPlayers.map((player, index) => {
          const isMe = player.id === myPlayerId;
          return (
            <motion.div
              key={player.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              className={`flex items-center gap-3.5 p-3.5 rounded-2xl border transition ${
                isMe
                  ? 'bg-[#FFF5EF] border-[#E86A50]/45 shadow-xs'
                  : 'bg-[#FFFDF9] border-[#E7DDD1]'
              }`}
            >
              <div className="w-9 h-9 rounded-xl bg-[#261F1D] text-white font-display font-bold text-base flex items-center justify-center shrink-0">
                #{index + 1}
              </div>
              <AvatarBadge
                avatarId={player.avatar}
                size="sm"
                isHost={player.isHost}
                isAlive={player.isAlive}
              />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sm text-[#261F1D] truncate">
                  {player.name}
                  {isMe && (
                    <span className="ml-1.5 text-xs font-semibold text-[#E86A50]">
                      (You)
                    </span>
                  )}
                </p>
                <p className="text-xs text-[#7E7068]">
                  {index === 0 ? 'Goes first!' : `Turn ${index + 1}`}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="paper-card-warm rounded-2xl p-3.5 h-full flex flex-col justify-center">
      <div className="flex items-center justify-between mb-2 px-0.5">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7E7068]">
          Speaking Order
        </span>
        <span className="text-[11px] font-semibold text-[#8E8078]">
          {orderedPlayers.length} speakers
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {orderedPlayers.map((player, index) => {
          const isTurn = player.id === currentTurnPlayerId;
          const isMe = player.id === myPlayerId;
          return (
            <div
              key={player.id}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border transition ${
                isTurn
                  ? 'bg-[#FDE8DF] border-[#E86A50] shadow-xs ring-2 ring-[#E86A50]/20'
                  : player.hasGivenClueThisRound
                    ? 'bg-[#F3FAF6] border-[#3D8B6E]/35'
                    : 'bg-white border-[#E7DDD1]'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-md text-[11px] font-bold flex items-center justify-center shrink-0 ${
                  isTurn
                    ? 'bg-[#E86A50] text-white'
                    : 'bg-[#F3ECE2] text-[#5C534E]'
                }`}
              >
                {index + 1}
              </span>
              <span className="text-xs font-bold text-[#261F1D]">
                {player.name}
                {isMe && (
                  <span className="ml-1 text-[10px] font-extrabold text-[#E86A50]">
                    (You)
                  </span>
                )}
              </span>
              {player.hasGivenClueThisRound && (
                <span className="text-[11px] text-[#3D8B6E] font-bold">✓</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
