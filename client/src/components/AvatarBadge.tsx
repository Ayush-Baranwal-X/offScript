import { AVATAR_OPTIONS } from '@off-script/shared';

interface AvatarBadgeProps {
  avatarId: string;
  size?: 'sm' | 'md' | 'lg';
  isHost?: boolean;
  isAlive?: boolean;
  isActiveTurn?: boolean;
}

export function AvatarBadge({
  avatarId,
  size = 'md',
  isHost = false,
  isAlive = true,
  isActiveTurn = false,
}: AvatarBadgeProps) {
  const avatar =
    AVATAR_OPTIONS.find((a) => a.id === avatarId) ?? AVATAR_OPTIONS[0];

  const sizeClass =
    size === 'sm'
      ? 'w-9 h-9 text-lg'
      : size === 'lg'
        ? 'w-14 h-14 text-2xl'
        : 'w-11 h-11 text-xl';

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`${sizeClass} rounded-2xl flex items-center justify-center border-2 transition-all ${
          !isAlive ? 'opacity-45 grayscale' : ''
        } ${
          isActiveTurn
            ? 'ring-4 ring-[#E86A50]/30 scale-105'
            : ''
        }`}
        style={{
          backgroundColor: avatar.bg,
          borderColor: isActiveTurn ? '#E86A50' : avatar.border,
        }}
        title={avatar.label}
      >
        <span>{avatar.emoji}</span>
      </div>
      {isHost && (
        <span
          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#F2A93B] border-2 border-white flex items-center justify-center text-[10px] shadow-sm"
          title="Room Host"
        >
          👑
        </span>
      )}
    </div>
  );
}
