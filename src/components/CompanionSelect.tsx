import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, MessageCircle } from 'lucide-react';
import { CHARACTERS, COMPANION_ORDER, SHOP_ITEMS, type CompanionId } from '../game/data';
import { MAX_AFFINITY } from '../game/rules';
import { api, type ProfilePayload } from '../game/api';
import { CharacterCutout } from './CharacterCutout';
import { realmAudio } from '../utils/sound';

interface CompanionSelectProps {
  profile: ProfilePayload;
  onProfileChange: (next: ProfilePayload) => void;
  onEnterChat: (companion: CompanionId) => void;
}

export function CompanionSelect({ profile, onProfileChange, onEnterChat }: CompanionSelectProps) {
  const [selectedIdx, setSelectedIdx] = useState(() =>
    Math.max(0, COMPANION_ORDER.indexOf(profile.player.activeCompanion))
  );
  const [saving, setSaving] = useState(false);

  const activeId: CompanionId = COMPANION_ORDER[selectedIdx];
  const activeChar = CHARACTERS[activeId];
  const affinity = profile.affinity[activeId] || 0;
  const bondLvl = profile.chatLevels[activeId] || 1;
  const favGift = SHOP_ITEMS.find((x) => x.code === activeChar.favoriteGift);

  const step = (delta: number) => {
    realmAudio.playClick();
    setSelectedIdx((i) => (i + delta + COMPANION_ORDER.length) % COMPANION_ORDER.length);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleChoose = async (goToChat: boolean) => {
    setSaving(true);
    try {
      const res = await api.setActiveCompanion(activeId);
      onProfileChange(res.profile);
      realmAudio.playReward();
      if (goToChat) onEnterChat(activeId);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-8">
      <div className="text-center mb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#fff1dc]">
          Choose Your Companion
        </h1>
        <p className="mt-2 text-sm text-[#c7c3e4]">
          Each companion remembers your conversations, reacts to your gifts, and unlocks personal story scrolls.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-8 items-center">
        {/* Left: Slanted Parallelogram Cutout Carousel */}
        <div className="flex flex-col items-center">
          <div className="flex w-full items-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous companion"
              className="flex h-14 w-11 shrink-0 items-center justify-center rounded-xl border border-[#ffd9a0]/20 bg-[#12143a]/70 text-[#ffd9a0] transition hover:border-[#f2b25c]"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>

            <div className="grid flex-1 grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 py-4">
              {COMPANION_ORDER.map((cid, idx) => {
                const c = CHARACTERS[cid];
                const isSelected = idx === selectedIdx;
                const bond = profile.affinity[cid] || 0;
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => {
                      realmAudio.playClick();
                      setSelectedIdx(idx);
                    }}
                    aria-pressed={isSelected}
                    aria-label={`Select ${c.name}`}
                    className={`group relative h-[300px] sm:h-[420px] transition-all duration-300 ${
                      isSelected
                        ? 'scale-[1.04] z-10'
                        : 'opacity-72 scale-[0.95] hover:opacity-95'
                    }`}
                    style={{
                      filter: isSelected ? `drop-shadow(0 0 22px ${c.color}88)` : undefined
                    }}
                  >
                    <div
                      className="slant-card absolute inset-0 p-[2px]"
                      style={{ background: isSelected ? c.color : 'rgba(255,255,255,0.22)' }}
                    >
                      <div
                        className="slant-card relative h-full w-full overflow-hidden"
                        style={{
                          background: `linear-gradient(170deg, ${c.color}38, #0e102e 82%)`
                        }}
                      >
                        <CharacterCutout
                          characterId={cid}
                          mood={c.moodKey}
                          breathe={isSelected}
                          fadeBottom={false}
                          className="h-full w-full pt-3"
                          imgClassName="max-h-full scale-105"
                        />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0b0d26] via-[#0b0d26]/80 to-transparent" />
                        <div className="absolute inset-x-0 bottom-4 px-3 text-center">
                          <span className="block font-display text-lg font-bold text-white">
                            {c.name}
                          </span>
                          <span className="block text-[11px] text-[#dcd6f6] tabular-nums">
                            {c.mood} · {bond} ♥
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next companion"
              className="flex h-14 w-11 shrink-0 items-center justify-center rounded-xl border border-[#ffd9a0]/20 bg-[#12143a]/70 text-[#ffd9a0] transition hover:border-[#f2b25c]"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>

          {/* Diamond indicator dots */}
          <div className="mt-3 flex items-center gap-3">
            {COMPANION_ORDER.map((cid, idx) => (
              <button
                key={cid}
                type="button"
                aria-label={`Show ${CHARACTERS[cid].name}`}
                onClick={() => {
                  realmAudio.playClick();
                  setSelectedIdx(idx);
                }}
                className={`h-2.5 w-2.5 rotate-45 transition ${
                  idx === selectedIdx ? 'bg-[#f2b25c] scale-125' : 'bg-white/25 hover:bg-white/50'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Right: Detailed Companion Dossier */}
        <section
          aria-label="Selected companion details"
          className="rounded-2xl border bg-[#131538]/92 p-6 sm:p-7 text-center shadow-2xl"
          style={{ borderColor: `${activeChar.color}55` }}
        >
          <p className="text-xs tracking-[0.22em]" style={{ color: activeChar.color }}>
            {activeChar.jpTitle}
          </p>
          <h2 className="mt-1 font-display text-3xl font-bold text-[#fff1dc]">{activeChar.name}</h2>
          <p className="font-serif-realm text-lg italic text-[#d8c4dd]">{activeChar.title}</p>

          <p className="mt-3 text-xs tracking-wide text-[#ffd9a0]">
            {activeChar.traits.join(' · ')}
          </p>

          <p className="mt-4 text-sm leading-relaxed text-[#d4d0ec]">{activeChar.about}</p>

          <div className="mt-5 rounded-xl border border-white/10 bg-[#0b0d26]/70 p-4 text-left space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#c5c0e4]">Bond Progress (Level {bondLvl})</span>
              <span className="font-semibold tabular-nums" style={{ color: activeChar.color }}>
                {affinity} / {MAX_AFFINITY}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.max(4, Math.min(100, Math.round((affinity / MAX_AFFINITY) * 100)))}%`,
                  background: activeChar.color
                }}
              />
            </div>
            {favGift && (
              <p className="text-xs text-[#b9b4d8]">
                Treasured Gift: <strong className="text-[#ffd9a0]">{favGift.icon} {favGift.name}</strong> (+50% bond bonus)
              </p>
            )}
          </div>

          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleChoose(true)}
              className="btn-frame w-full"
            >
              <MessageCircle className="h-4 w-4" />
              <span>TALK WITH {activeChar.name.toUpperCase()}</span>
            </button>

            <button
              type="button"
              disabled={saving || profile.player.activeCompanion === activeId}
              onClick={() => handleChoose(false)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-3 text-xs font-semibold tracking-wider text-[#e4e1fa] transition hover:border-[#ffd9a0]/50 disabled:opacity-50"
            >
              <Heart className="h-4 w-4" />
              <span>
                {profile.player.activeCompanion === activeId
                  ? 'CURRENT SANCTUARY PARTNER'
                  : 'SET AS SANCTUARY PARTNER'}
              </span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
