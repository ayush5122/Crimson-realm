import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Gift, Sparkles } from 'lucide-react';
import {
  CHARACTERS,
  COMPANION_ORDER,
  CRESTS,
  SANCTUARY_BG,
  type CompanionId
} from '../game/data';
import { api, type ProfilePayload } from '../game/api';
import { CharacterCutout } from './CharacterCutout';
import { realmAudio } from '../utils/sound';
import { triggerAmbientBurst } from './AmbientCanvas';

interface OnboardingFlowProps {
  profile: ProfilePayload;
  onComplete: (updated: ProfilePayload, message: string) => void;
}

export function OnboardingFlow({ profile, onComplete }: OnboardingFlowProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [displayName, setDisplayName] = useState(
    profile.player.display_name === 'Wandering Traveler' ? '' : profile.player.display_name
  );
  const [crest, setCrest] = useState(profile.player.crest || 'sakura');
  const [companionIdx, setCompanionIdx] = useState(
    Math.max(0, COMPANION_ORDER.indexOf(profile.player.activeCompanion))
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const selectedCompanionId: CompanionId = COMPANION_ORDER[companionIdx];
  const selectedCompanion = CHARACTERS[selectedCompanionId];
  const selectedCrest = CRESTS.find((c) => c.id === crest) || CRESTS[0];

  useEffect(() => {
    if (step !== 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setCompanionIdx((i) => (i + 1) % COMPANION_ORDER.length);
        realmAudio.playClick();
      } else if (e.key === 'ArrowLeft') {
        setCompanionIdx((i) => (i - 1 + COMPANION_ORDER.length) % COMPANION_ORDER.length);
        realmAudio.playClick();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  const handleNextFromStep1 = () => {
    const clean = displayName.trim();
    if (clean.length < 2) {
      setError('Enter a traveler name of at least 2 characters before continuing.');
      return;
    }
    setError(null);
    realmAudio.playClick();
    setStep(2);
  };

  const handleFinish = async () => {
    setBusy(true);
    setError(null);
    try {
      const finalName = displayName.trim().length >= 2 ? displayName.trim() : profile.player.display_name;
      const result = await api.completeOnboarding({
        displayName: finalName,
        crest,
        activeCompanion: selectedCompanionId
      });
      realmAudio.playReward();
      triggerAmbientBurst(selectedCompanion.color, 34);
      onComplete(
        result.profile,
        `Welcome, ${result.profile.player.display_name}! Received +${result.welcomeGift.coins} Ember, +${result.welcomeGift.shards} Shards, +${result.welcomeGift.crystals} Crystals & +${result.welcomeGift.bond} Bond with ${selectedCompanion.name}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete onboarding.');
      setBusy(false);
    }
  };

  const activeCutoutId = step === 1 ? 'yuzuriha' : selectedCompanionId;
  const activeCutoutChar = CHARACTERS[activeCutoutId];

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#0b0d26] text-[#e4e1fa]">
      <div
        className="fixed inset-0 z-0 bg-cover bg-center opacity-65"
        style={{ backgroundImage: `url(${SANCTUARY_BG})` }}
      />
      <div
        className="fixed inset-0 z-[1]"
        style={{
          background:
            'linear-gradient(120deg, rgba(11,13,38,0.88) 0%, rgba(22,16,52,0.72) 50%, rgba(11,13,38,0.92) 100%)'
        }}
      />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1260px] flex-col justify-between px-5 py-6 md:px-10">
        {/* Step Progress Header */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="font-display text-sm tracking-[0.2em] text-[#ffd9a0]">CRIMSON REALM · INITIATION</div>

          <ol className="flex items-center gap-3 text-xs font-medium" aria-label="Onboarding steps">
            {[
              { n: 1 as const, label: '01. Identity & Crest' },
              { n: 2 as const, label: '02. First Companion' },
              { n: 3 as const, label: '03. Welcome Blessing' }
            ].map((item) => (
              <li
                key={item.n}
                className={`flex items-center gap-1.5 transition ${
                  step === item.n
                    ? 'text-[#ffd9a0] font-semibold'
                    : step > item.n
                      ? 'text-[#8ee0b1]'
                      : 'text-[#8c88b3]'
                }`}
              >
                {step > item.n && <Check className="h-3.5 w-3.5" />}
                <span>{item.label}</span>
              </li>
            ))}
          </ol>
        </header>

        {/* Main 2-column stage */}
        <main className="my-6 grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(300px,43%)_1fr]">
          {/* Left: Live Cutout Guide / Chosen Companion */}
          <div className="relative flex flex-col items-center justify-end min-h-[320px] lg:min-h-[580px]">
            <div
              className="pointer-events-none absolute inset-x-6 bottom-8 h-72 rounded-full opacity-40 transition-colors duration-500"
              style={{ background: `radial-gradient(circle, ${activeCutoutChar.color} 0%, transparent 70%)` }}
            />
            <CharacterCutout
              characterId={activeCutoutId}
              mood={activeCutoutChar.moodKey}
              className="h-[320px] lg:h-[530px] w-full"
              imgClassName="max-h-[320px] lg:max-h-[530px]"
            />
            <div className="relative z-10 -mt-6 w-full max-w-md rounded-2xl border border-[#ffd9a0]/25 bg-[#111338]/90 px-5 py-4 shadow-2xl">
              <p className="font-display text-xs tracking-[0.16em]" style={{ color: activeCutoutChar.color }}>
                {activeCutoutChar.name} · {activeCutoutChar.title}
              </p>
              <p className="mt-1.5 font-serif-realm text-lg italic leading-snug text-[#f2edff]">
                {step === 1
                  ? `“Every lantern remembers the name of the traveler who lights it. How shall the realm call you?”`
                  : step === 2
                    ? `“${selectedCompanion.intro}”`
                    : `“Our lantern vow is sealed, ${displayName.trim() || 'Traveler'}. Accept this satchel of moonlit gifts and step into the Sanctuary.”`}
              </p>
            </div>
          </div>

          {/* Right: Interactive Onboarding Step Card */}
          <section className="rounded-2xl border border-[#ffd9a0]/25 bg-[#121438]/92 p-6 sm:p-8 shadow-2xl">
            {step === 1 && (
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#fff1dc]">
                  Shape Your Traveler Identity
                </h1>
                <p className="mt-2 text-sm text-[#c7c3e4]">
                  Companions will remember your chosen name during conversations, shrine fortunes, and unlocked story memories.
                </p>

                <div className="mt-6">
                  <label htmlFor="onboard-name" className="block text-xs font-semibold text-[#e4e1fa] mb-2">
                    Your Traveler Name
                  </label>
                  <input
                    id="onboard-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => {
                      setDisplayName(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Enter your name (e.g. Sora)"
                    className="w-full rounded-xl border border-white/15 bg-[#0b0d26]/90 px-4 py-3.5 text-base text-white placeholder-[#7f7ba8] focus:border-[#f2b25c] focus:outline-none"
                  />
                </div>

                <div className="mt-6">
                  <p className="text-xs font-semibold text-[#e4e1fa] mb-3">Choose Your Moonlit Crest</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {CRESTS.map((item) => {
                      const active = crest === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            realmAudio.playClick();
                            setCrest(item.id);
                          }}
                          className={`flex items-center gap-3.5 rounded-xl border p-3.5 text-left transition ${
                            active
                              ? 'border-[#f2b25c] bg-[#2a2252] text-white'
                              : 'border-white/12 bg-[#0b0d26]/65 text-[#cbc7e8] hover:border-white/30'
                          }`}
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1c1a42] text-xl text-[#ffd9a0]">
                            {item.symbol}
                          </span>
                          <span className="min-w-0">
                            <span className="block font-display text-sm font-semibold text-[#fff1dc]">
                              {item.name}
                            </span>
                            <span className="block text-xs text-[#b5b1d8] truncate">{item.blessing}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {error && (
                  <p role="alert" className="mt-4 rounded-xl border border-[#e8435e]/50 bg-[#4a1626]/80 px-4 py-2.5 text-xs text-[#ffd7df]">
                    {error}
                  </p>
                )}

                <div className="mt-7 flex items-center justify-end">
                  <button type="button" onClick={handleNextFromStep1} className="btn-frame">
                    <span>CHOOSE COMPANION</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#fff1dc]">
                  Choose Your First Companion
                </h1>
                <p className="mt-2 text-sm text-[#c7c3e4]">
                  You can converse with all four companions anytime, but your starter partner begins with a{' '}
                  <strong className="text-[#ffd9a0]">+10 Bond Resonance</strong> head start.
                </p>

                <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {COMPANION_ORDER.map((cid, idx) => {
                    const c = CHARACTERS[cid];
                    const active = idx === companionIdx;
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => {
                          realmAudio.playClick();
                          setCompanionIdx(idx);
                        }}
                        aria-pressed={active}
                        className={`group relative flex flex-col items-center overflow-hidden rounded-xl border p-2.5 transition ${
                          active
                            ? 'bg-[#221d4a] scale-[1.02]'
                            : 'border-white/12 bg-[#0b0d26]/70 opacity-80 hover:opacity-100'
                        }`}
                        style={{ borderColor: active ? c.color : undefined }}
                      >
                        <div className="h-28 w-full overflow-hidden rounded-lg bg-[#0b0d26]">
                          <img
                            src={c.art}
                            alt={c.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-top scale-110 transition-transform duration-300 group-hover:scale-120"
                          />
                        </div>
                        <span className="mt-2 font-display text-sm font-semibold text-white">{c.name}</span>
                        <span className="text-[11px] text-[#bdb9de]">{c.mood}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 rounded-xl border border-white/12 bg-[#0d0f2e]/80 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold text-[#fff1dc]">
                      {selectedCompanion.name} · {selectedCompanion.title}
                    </h2>
                    <span className="text-xs text-[#cfcbe8]">
                      {selectedCompanion.traits.join(' · ')}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#d1cde9]">{selectedCompanion.about}</p>
                </div>

                <div className="mt-7 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      realmAudio.playClick();
                      setStep(1);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#0b0d26]/70 px-4 py-3 text-sm font-medium text-[#d8d4f2] hover:border-white/35"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      realmAudio.playClick();
                      setStep(3);
                    }}
                    className="btn-frame"
                  >
                    <span>SEAL RESONANCE</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#fff1dc]">
                  Claim Your Welcome Blessing
                </h1>
                <p className="mt-2 text-sm text-[#c7c3e4]">
                  Your Traveler Pass is inscribed. Explore the Sanctuary Dashboard, talk with companions, draw fortunes in the Traveler Hall, and unlock the shared Partner Realm.
                </p>

                {/* Summary row */}
                <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-white/10 py-3.5 text-sm">
                  <div>
                    <span className="text-xs text-[#9c98c2]">Traveler: </span>
                    <strong className="font-display text-[#fff1dc]">
                      {displayName.trim() || profile.player.display_name}
                    </strong>
                  </div>
                  <div>
                    <span className="text-xs text-[#9c98c2]">Crest: </span>
                    <strong className="text-[#ffd9a0]">
                      {selectedCrest.symbol} {selectedCrest.name}
                    </strong>
                  </div>
                  <div>
                    <span className="text-xs text-[#9c98c2]">Partner: </span>
                    <strong style={{ color: selectedCompanion.color }}>{selectedCompanion.name}</strong>
                  </div>
                </div>

                {/* Welcome Satchel rewards */}
                <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Ember Coins', value: '+150 ◈', color: '#ffd9a0' },
                    { label: 'Moon Shards', value: '+20 ☾', color: '#e7b4ef' },
                    { label: 'Realm Crystals', value: '+3 ✧', color: '#b9a8ff' },
                    { label: `${selectedCompanion.name} Bond`, value: '+10 ♥', color: selectedCompanion.color }
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-white/12 bg-[#0d0f2e]/80 p-3.5 text-center"
                    >
                      <p className="font-display text-lg font-bold tabular-nums" style={{ color: item.color }}>
                        {item.value}
                      </p>
                      <p className="mt-1 text-xs text-[#b8b4d8]">{item.label}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center gap-2.5 text-xs text-[#d6d2ee]">
                  <Gift className="h-4 w-4 text-[#ffd9a0] shrink-0" />
                  <span>Also includes 1 Spiced Matcha Tea gift in your satchel to present during your first chat!</span>
                </div>

                {error && (
                  <p role="alert" className="mt-4 rounded-xl border border-[#e8435e]/50 bg-[#4a1626]/80 px-4 py-2.5 text-xs text-[#ffd7df]">
                    {error}
                  </p>
                )}

                <div className="mt-7 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      realmAudio.playClick();
                      setStep(2);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#0b0d26]/70 px-4 py-3 text-sm font-medium text-[#d8d4f2] hover:border-white/35"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                  </button>

                  <button type="button" disabled={busy} onClick={handleFinish} className="btn-frame">
                    <Sparkles className="h-4 w-4" />
                    <span>{busy ? 'ENTERING SANCTUARY…' : 'CLAIM & ENTER SANCTUARY'}</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        </main>

        <div className="text-center text-xs text-[#9c98c2]">
          Step {step} of 3 · You can switch companions and customize themes anytime in the Sanctuary.
        </div>
      </div>
    </div>
  );
}
