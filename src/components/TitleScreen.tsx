import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { CHARACTERS, COMPANION_ORDER, SANCTUARY_BG } from '../game/data';
import { CharacterAvatar, CharacterCutout } from './CharacterCutout';
import { realmAudio } from '../utils/sound';
import { triggerAmbientBurst } from './AmbientCanvas';

interface TitleScreenProps {
  muted: boolean;
  onToggleMute: () => void;
  onEnter: () => void;
  onQuickGuest: () => void;
}

export function TitleScreen({ muted, onToggleMute, onEnter, onQuickGuest }: TitleScreenProps) {
  const [entering, setEntering] = useState(false);

  const handleStart = () => {
    if (entering) return;
    setEntering(true);
    document.body.dataset.state = 'playing';
    realmAudio.playGateOpen();
    triggerAmbientBurst('#f2b25c', 22);
    window.setTimeout(() => {
      onEnter();
    }, 350);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        handleStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#0b0d26] text-[#e4e1fa]">
      {/* Illustrated Moonlit Sanctuary Backdrop */}
      <div
        className="fixed inset-0 z-0 bg-cover bg-center animate-bg-drift"
        style={{ backgroundImage: `url(${SANCTUARY_BG})` }}
      />
      <div
        className="fixed inset-0 z-[1]"
        style={{
          background:
            'linear-gradient(96deg, rgba(11,13,38,0.52) 0%, rgba(11,13,38,0.34) 42%, rgba(11,13,38,0.88) 76%, rgba(11,13,38,0.95) 100%), linear-gradient(180deg, rgba(11,13,38,0.56) 0%, transparent 24%, transparent 78%, rgba(11,13,38,0.9) 100%)'
        }}
      />

      {/* Structured Top Header */}
      <header className="relative z-20 mx-auto flex w-full max-w-[1380px] items-center justify-between px-6 py-5 md:px-12 shrink-0">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#f2b25c]/45 bg-[#6e1226]/65 font-display text-lg text-[#ffd9a0]">
            ✿
          </span>
          <div className="flex items-baseline gap-3">
            <span className="font-display text-sm font-bold tracking-[0.2em] text-[#fff1dc] whitespace-nowrap">
              CRIMSON REALM
            </span>
            <span className="hidden sm:inline text-xs tracking-[0.26em] text-[#ffd9a0]/80 whitespace-nowrap">
              紅蓮の境界
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Unmute lantern audio' : 'Mute lantern audio'}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#ffd9a0]/25 bg-[#12143a]/75 px-3.5 text-xs font-medium text-[#ffd9a0] transition hover:border-[#f2b25c] hover:bg-[#1e1a4a] whitespace-nowrap shrink-0"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          <span className="hidden sm:inline">{muted ? 'Muted' : 'Audio On'}</span>
        </button>
      </header>

      {/* Main Balanced 12-Column Hero Stage */}
      <main className="relative z-10 mx-auto grid w-full max-w-[1380px] flex-1 min-h-0 grid-cols-1 md:grid-cols-12 items-center gap-6 px-6 md:px-12">
        {/* Left 6 Cols: Clean Unobstructed Yuzuriha Lantern Keeper Cutout */}
        <div className="relative flex h-[34vh] md:h-full items-end justify-center md:col-span-6">
          <CharacterCutout
            characterId="yuzuriha"
            mood="calm"
            className="h-full w-full"
            imgClassName="max-h-[34vh] md:max-h-[82vh]"
          />
        </div>

        {/* Right 6 Cols: Organized Brand Crest, Title, Cast Preview & Aligned Actions */}
        <div className="flex flex-col items-center md:items-start text-center md:text-left md:col-span-6 md:pl-4 lg:pl-8">
          <div className="flex items-center gap-4">
            <svg
              width="58"
              height="46"
              viewBox="0 0 86 68"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <circle cx="43" cy="30" r="22" fill="#c8283c" fillOpacity="0.24" stroke="#f2b25c" strokeWidth="1.6" />
              <path d="M15 24C27 19 59 19 71 24" stroke="#ffd9a0" strokeWidth="3" strokeLinecap="round" />
              <path d="M21 31H65" stroke="#f2b25c" strokeWidth="2" strokeLinecap="round" />
              <path d="M29 24V54M57 24V54" stroke="#ffd9a0" strokeWidth="2.5" strokeLinecap="round" />
              <path
                d="M43 34L45.5 40L51.5 42.5L45.5 45L43 51L40.5 45L34.5 42.5L40.5 40L43 34Z"
                fill="#ffd9a0"
              />
            </svg>
            <div className="text-left">
              <p className="font-display text-xs tracking-[0.26em] text-[#ffd9a0]">MOONLIT SANCTUARY</p>
              <p className="text-xs text-[#cfcbe8]">Interactive Companion Realm</p>
            </div>
          </div>

          <h1
            className="mt-4 font-display font-extrabold leading-[0.95] tracking-[0.05em] text-[#ffe8cc] text-balance"
            style={{
              fontSize: 'clamp(42px, 5.8vw, 84px)',
              textShadow: '0 0 22px rgba(255,90,74,0.52), 0 0 42px rgba(200,40,60,0.42), 0 2px 0 #6e1226'
            }}
          >
            CRIMSON
            <span className="block">REALM</span>
          </h1>

          <p className="mt-4 max-w-lg text-sm sm:text-base leading-relaxed text-[#d9d4f2]">
            Cross the lantern gate to converse with four companions, draw nightly omikuji fortunes, and unlock the shared Partner Realm.
          </p>

          {/* Companion Cast Preview Row */}
          <div className="mt-6 flex flex-wrap items-center justify-center md:justify-start gap-3">
            <div className="flex -space-x-2">
              {COMPANION_ORDER.map((cid) => (
                <div key={cid} className="rounded-full ring-2 ring-[#0b0d26]">
                  <CharacterAvatar characterId={cid} size={34} />
                </div>
              ))}
            </div>
            <p className="text-xs text-[#d6cce8]">
              {COMPANION_ORDER.map((cid) => CHARACTERS[cid].name).join(' · ')}
            </p>
          </div>

          {/* Aligned Action Stack */}
          <div className="mt-7 flex w-full max-w-[320px] flex-col gap-3">
            <button
              type="button"
              data-start="true"
              disabled={entering}
              onClick={handleStart}
              className="btn-frame w-full"
            >
              {entering ? 'OPENING GATE…' : 'ENTER REALM'}
            </button>

            <button
              type="button"
              disabled={entering}
              onClick={() => {
                realmAudio.playClick();
                onQuickGuest();
              }}
              className="h-[46px] w-full rounded-xl border border-[#ffd9a0]/30 bg-[#12143a]/78 font-display text-xs tracking-[0.16em] text-[#ffd9a0] transition hover:border-[#f2b25c] hover:bg-[#1e1a4a] whitespace-nowrap"
            >
              GUEST TRAVELER
            </button>
          </div>
        </div>
      </main>

      {/* Anchored Footer Bar — Quote & Control Hints without overlapping cutout */}
      <footer className="relative z-20 mx-auto flex w-full max-w-[1380px] flex-col sm:flex-row items-center justify-between gap-2 border-t border-white/10 px-6 py-3.5 md:px-12 shrink-0">
        <p className="font-serif-realm text-sm sm:text-base italic text-[#e8e1f8] truncate max-w-full">
          Yuzuriha: “The lanterns along the lakeside are lit for you. Cross the gate whenever you are ready.”
        </p>
        <p className="text-xs tracking-[0.14em] text-[#b9b4da] whitespace-nowrap shrink-0">
          Enter / Space Start · M Toggle Audio · Esc Menu
        </p>
      </footer>

      {/* Cloud Curtain Transition */}
      {entering && (
        <div className="fixed inset-0 z-40 pointer-events-none overflow-hidden">
          <div
            className="cloud-left-anim fixed inset-y-[-10%] left-[-8%] w-[58%] rounded-r-full"
            style={{
              background:
                'radial-gradient(ellipse at 50% 50%, rgba(255,248,242,0.96) 0%, rgba(236,225,248,0.92) 60%, rgba(255,255,255,0) 100%)'
            }}
          />
          <div
            className="cloud-right-anim fixed inset-y-[-10%] right-[-8%] w-[58%] rounded-l-full"
            style={{
              background:
                'radial-gradient(ellipse at 50% 50%, rgba(255,248,242,0.96) 0%, rgba(236,225,248,0.92) 60%, rgba(255,255,255,0) 100%)'
            }}
          />
        </div>
      )}
    </div>
  );
}
