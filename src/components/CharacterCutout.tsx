import { useEffect, useState } from 'react';
import { CHARACTERS, type CharacterId, type MoodKey } from '../game/data';
import { getTransparentCutoutUrl } from '../utils/cutoutProcessor';

const MOOD_GLOW: Record<MoodKey, string> = {
  calm: 'rgba(233, 142, 174, 0.42)',
  joyful: 'rgba(243, 178, 78, 0.52)',
  thoughtful: 'rgba(147, 162, 255, 0.48)',
  affectionate: 'rgba(246, 152, 192, 0.58)',
  playful: 'rgba(255, 198, 92, 0.54)',
  passionate: 'rgba(232, 67, 94, 0.54)',
  mysterious: 'rgba(181, 123, 255, 0.52)'
};

interface CharacterCutoutProps {
  characterId: CharacterId;
  mood?: MoodKey;
  className?: string;
  imgClassName?: string;
  breathe?: boolean;
  speaking?: boolean;
  fadeBottom?: boolean;
  alt?: string;
}

export function CharacterCutout({
  characterId,
  mood,
  className = '',
  imgClassName = '',
  breathe = true,
  speaking = false,
  fadeBottom = true,
  alt
}: CharacterCutoutProps) {
  const char = CHARACTERS[characterId];
  const [cutoutSrc, setCutoutSrc] = useState<string>(char.art);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let mounted = true;
    setFailed(false);
    setCutoutSrc(char.art);
    getTransparentCutoutUrl(char.art).then((url) => {
      if (mounted) setCutoutSrc(url);
    });
    return () => {
      mounted = false;
    };
  }, [char.art]);

  const glowColor = mood ? MOOD_GLOW[mood] : `${char.color}70`;

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-2xl bg-[#16143a]/80 border border-[#ffd9a0]/20 p-6 text-center ${className}`}
      >
        <span className="font-display text-3xl text-[#ffd9a0]">{char.name[0]}</span>
        <span className="mt-2 font-display text-sm tracking-widest text-[#e4e1fa]">{char.name}</span>
      </div>
    );
  }

  return (
    <div
      className={`relative select-none pointer-events-none flex items-end justify-center ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[12%_16%_8%_16%] rounded-full transition-opacity duration-300"
        style={{
          background: `radial-gradient(ellipse at 50% 48%, ${glowColor} 0%, transparent 68%)`,
          opacity: speaking ? 0.9 : 0.6
        }}
      />
      <img
        src={cutoutSrc}
        alt={alt || `${char.name} — ${char.title}`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`relative z-[1] max-h-full w-auto object-contain object-bottom transition-transform duration-300 ${
          breathe ? 'animate-cutout-breathe' : ''
        } ${speaking ? 'scale-[1.03]' : ''} ${imgClassName}`}
        style={
          fadeBottom
            ? {
                WebkitMaskImage: 'linear-gradient(to bottom, #000 78%, transparent 99%)',
                maskImage: 'linear-gradient(to bottom, #000 78%, transparent 99%)'
              }
            : undefined
        }
      />
    </div>
  );
}

export function CharacterAvatar({
  characterId,
  size = 44,
  className = ''
}: {
  characterId: CharacterId;
  size?: number;
  className?: string;
}) {
  const char = CHARACTERS[characterId];
  const [failed, setFailed] = useState(false);

  return (
    <span
      className={`realm-avatar-ring relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border ${className}`}
      style={{
        width: size,
        height: size,
        borderColor: `${char.color}cc`,
        background: `radial-gradient(circle at 50% 30%, ${char.color}44, #14173a 80%)`
      }}
    >
      {failed ? (
        <span className="font-display text-sm font-bold text-[#ffd9a0]">{char.name[0]}</span>
      ) : (
        <img
          src={char.art}
          alt={char.name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover object-top scale-125"
        />
      )}
    </span>
  );
}
