import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Flame, Footprints, Lock, MapPin, Send, Sparkles } from 'lucide-react';
import {
  CHARACTERS,
  REALM_LOCATIONS,
  SANCTUARY_BG,
  type CompanionId,
  type MoodKey
} from '../game/data';
import { MAX_AFFINITY } from '../game/rules';
import { api, type ChatMessageItem, type ProfilePayload } from '../game/api';
import { CharacterAvatar, CharacterCutout } from './CharacterCutout';
import { realmAudio } from '../utils/sound';
import { triggerAmbientBurst } from './AmbientCanvas';

interface PartnerRealmProps {
  profile: ProfilePayload;
  onProfileChange: (next: ProfilePayload) => void;
  onOpenHall: () => void;
  onNotify: (msg: string) => void;
}

export function PartnerRealm({
  profile,
  onProfileChange,
  onOpenHall,
  onNotify
}: PartnerRealmProps) {
  const partnerId: CompanionId = profile.player.activeCompanion;
  const partner = CHARACTERS[partnerId];
  const affinity = profile.affinity[partnerId] || 0;
  const fullyUnlocked = affinity >= MAX_AFFINITY || profile.hasSanctuaryPass;

  const [previewMode, setPreviewMode] = useState(false);
  const [locationId, setLocationId] = useState(REALM_LOCATIONS[0].id);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [partnerMood, setPartnerMood] = useState<MoodKey>(partner.moodKey);
  const [chatError, setChatError] = useState<string | null>(null);
  const [lastFailedWhisper, setLastFailedWhisper] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const activeLocation = REALM_LOCATIONS.find((l) => l.id === locationId) || REALM_LOCATIONS[0];
  const canInteract = fullyUnlocked || previewMode;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    api
      .getChatHistory(partnerId)
      .then((rows) => setMessages(rows.slice(-12)))
      .catch(() => setMessages([]));
  }, [partnerId]);

  const handleRealmAction = async (kind: 'walk' | 'lantern') => {
    setActionBusy(kind);
    try {
      const res = await api.partnerRealmAction(kind, activeLocation.name, partnerId);
      onProfileChange(res.profile);
      if (kind === 'lantern') {
        realmAudio.playDivinationBell();
        triggerAmbientBurst('#f2b25c', 36);
      } else {
        realmAudio.playMessage();
        triggerAmbientBurst('#f6b3c8', 22);
      }
      onNotify(
        `${res.message} (+${res.reward.coins} ◈ · +${res.reward.shards} ☾ · +${res.reward.bond} Bond)`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to perform sanctuary action.');
    } finally {
      setActionBusy(null);
    }
  };

  const sendWhisper = async (rawText: string, isRetry = false) => {
    const text = rawText.trim();
    if (!text || sending) return;
    setChatError(null);
    setLastFailedWhisper(null);
    if (!isRetry) {
      setInput('');
      setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text, ts: Date.now() }]);
    }
    setSending(true);
    try {
      const res = await api.sendChat({
        character: partnerId,
        message: text,
        location: `${activeLocation.name} in the Partner Realm`
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          role: 'bot',
          text: res.reply,
          actionCue: res.actionCue,
          mood: res.mood,
          ts: Date.now()
        }
      ]);
      setPartnerMood(res.mood);
      onProfileChange(res.profile);
      realmAudio.playMessage();
      triggerAmbientBurst(partner.color, 18);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send message right now.';
      setChatError(msg);
      setLastFailedWhisper(text);
    } finally {
      setSending(false);
    }
  };

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    sendWhisper(input);
  };

  return (
    <div className="relative min-h-[calc(100vh-61px)] overflow-hidden">
      {/* Dynamic Location Atmospheric Scrim */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-50"
        style={{ backgroundImage: `url(${SANCTUARY_BG})` }}
      />
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background: `${activeLocation.tint}, linear-gradient(95deg, rgba(10,11,34,0.92) 0%, rgba(12,13,38,0.45) 45%, rgba(10,11,34,0.88) 100%)`
        }}
      />

      <div className="relative z-10 mx-auto grid max-w-[1440px] grid-cols-1 xl:grid-cols-[270px_1fr_360px] gap-5 p-4 sm:p-6 min-h-[calc(100vh-61px)]">
        {/* Left: Sanctuary Info & Location Switcher */}
        <aside className="rounded-2xl border border-[#f6b3c8]/25 bg-[#111235]/88 p-5 flex flex-col justify-between gap-5">
          <div>
            <p className="font-display text-[11px] tracking-[0.2em] text-[#f6b3c8]">SHARED SANCTUARY</p>
            <h1 className="mt-1 font-serif-realm text-3xl font-semibold text-[#ffeef5]">Partner Realm</h1>
            <p className="mt-2 font-serif-realm text-base italic leading-snug text-[#dbd0e8]">
              A quiet lakeside realm shared solely by your avatar and your chosen companion.
            </p>

            {/* Bond Mastery Card */}
            <div className="mt-5 rounded-xl border border-[#f6b3c8]/35 bg-[#361c38]/70 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#f3c6d9]">Bond Mastery</span>
                <strong className="tabular-nums text-white">
                  {Math.min(affinity, MAX_AFFINITY)} / {MAX_AFFINITY}
                </strong>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#d56d9d] to-[#ffe0e9]"
                  style={{ width: `${Math.max(4, Math.min(100, Math.round((affinity / MAX_AFFINITY) * 100)))}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-[#a8edc8]">
                {fullyUnlocked ? 'Full Sanctuary Unlocked' : 'Moonlit Visit Mode Active'}
              </p>
            </div>

            {/* Locations */}
            <div className="mt-5 space-y-2">
              <p className="font-display text-[11px] tracking-[0.18em] text-[#ffd9a0]">SANCTUARY LOCATIONS</p>
              {REALM_LOCATIONS.map((loc) => {
                const active = loc.id === locationId;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => {
                      realmAudio.playClick();
                      setLocationId(loc.id);
                      onNotify(`Moved to ${loc.name}`);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                      active
                        ? 'border-[#f6b3c8]/60 bg-[#3a2042]/80 text-white'
                        : 'border-transparent text-[#d3c9e4] hover:bg-white/5'
                    }`}
                  >
                    <MapPin className="h-4 w-4 shrink-0 text-[#f6b3c8]" />
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold">{loc.name}</span>
                      <span className="block text-[11px] text-[#afa6c8] truncate">{loc.subtitle}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="font-serif-realm text-sm italic text-[#c4b4d2]">
            ✿ Lanterns drift gently over {activeLocation.name}.
          </p>
        </aside>

        {/* Center: Dual Cutout Sanctuary World Stage */}
        <section className="relative flex flex-col justify-between rounded-2xl border border-white/12 bg-[#0d0f2c]/45 p-5 min-h-[540px]">
          <div className="flex items-center justify-between text-xs tracking-[0.16em] text-[#e8d9ed]">
            <span>{activeLocation.name.toUpperCase()}</span>
            <span className="text-[#ffd9a0]">YUZURIHA &amp; {partner.name.toUpperCase()}</span>
          </div>

          {/* Dual Transparent Character Cutouts Standing Together */}
          <div className="relative flex flex-1 items-end justify-center gap-2 sm:gap-6 py-4">
            {/* Player Avatar: Yuzuriha */}
            <div className="relative flex flex-col items-center w-[46%] max-w-[260px]">
              <CharacterCutout
                characterId="yuzuriha"
                mood="calm"
                className="h-[340px] sm:h-[430px] w-full"
                imgClassName="max-h-[340px] sm:max-h-[430px]"
              />
              <div className="-mt-6 z-10 rounded-xl border border-[#ffd9a0]/35 bg-[#100d2c]/90 px-4 py-1.5 text-center shadow-lg">
                <span className="block text-[10px] tracking-[0.16em] text-[#ffd9a0]">YOUR AVATAR</span>
                <strong className="font-serif-realm text-lg text-white">{profile.player.display_name}</strong>
              </div>
            </div>

            <div
              className="self-center text-2xl text-[#f6b3c8]"
              style={{ textShadow: '0 0 14px rgba(246,179,200,0.85)' }}
            >
              ✿
            </div>

            {/* Chosen Companion */}
            <div className="relative flex flex-col items-center w-[46%] max-w-[260px]">
              <CharacterCutout
                characterId={partnerId}
                mood={partnerMood}
                className="h-[340px] sm:h-[430px] w-full"
                imgClassName="max-h-[340px] sm:max-h-[430px]"
              />
              <div
                className="-mt-6 z-10 rounded-xl border bg-[#100d2c]/90 px-4 py-1.5 text-center shadow-lg"
                style={{ borderColor: `${partner.color}88` }}
              >
                <span className="block text-[10px] tracking-[0.16em]" style={{ color: partner.color }}>
                  COMPANION
                </span>
                <strong className="font-serif-realm text-lg text-white">{partner.name}</strong>
              </div>
            </div>
          </div>

          {/* Poetic Caption & Interactive Sanctuary Actions */}
          <div className="space-y-4">
            <p className="mx-auto max-w-lg text-center font-serif-realm text-lg italic text-[#fff2f7]">
              “{activeLocation.caption}”
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={actionBusy !== null}
                onClick={() => handleRealmAction('lantern')}
                className="btn-frame"
              >
                <Flame className="h-4 w-4" />
                <span>{actionBusy === 'lantern' ? 'RELEASING…' : 'RELEASE SKY LANTERN'}</span>
              </button>

              <button
                type="button"
                disabled={actionBusy !== null}
                onClick={() => handleRealmAction('walk')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-[#12143a]/85 px-5 py-3 text-xs font-semibold tracking-wider text-white transition hover:border-[#f6b3c8]"
              >
                <Footprints className="h-4 w-4 text-[#f6b3c8]" />
                <span>{actionBusy === 'walk' ? 'STROLLING…' : 'QUIET STROLL'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Right: Sanctuary Companion Chat */}
        <section className="flex flex-col rounded-2xl border border-[#f6b3c8]/25 bg-[#111235]/90 p-4 min-h-[440px]">
          <div className="flex items-center gap-3 border-b border-white/10 pb-3">
            <CharacterAvatar characterId={partnerId} size={38} />
            <div>
              <h2 className="font-serif-realm text-2xl font-semibold text-[#ffeef5]">{partner.name}</h2>
              <p className="text-[11px] text-[#c7b9d6]">At {activeLocation.name}</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto py-3 space-y-3 max-h-[380px] xl:max-h-none">
            {messages.length === 0 && (
              <p className="font-serif-realm text-base italic text-[#dfd3ea] bg-white/5 rounded-xl p-3">
                “It is peaceful here at {activeLocation.name}. Stay by the lanterns with me for a while.”
              </p>
            )}
            {messages.map((m) => (
              <div
                key={m.id}
                className={`max-w-[90%] space-y-1 ${m.role === 'user' ? 'ml-auto' : ''}`}
              >
                {m.role === 'bot' && m.actionCue && (
                  <p className="text-[10px] italic text-[#d2c1dd] pl-1">{m.actionCue}</p>
                )}
                <div
                  className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#6e385c] text-white'
                      : 'bg-white/10 text-[#f3ebf6]'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {sending && (
              <div className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs text-[#e6d7f0]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#f6b3c8] animate-bounce" />
                <span>{partner.name} is replying…</span>
              </div>
            )}
            {chatError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-2 rounded-xl border border-[#e8435e]/55 bg-[#4a1626]/85 px-3 py-2 text-[11px] text-[#ffd7df]"
              >
                <span>{chatError}</span>
                {lastFailedWhisper && (
                  <button
                    type="button"
                    onClick={() => sendWhisper(lastFailedWhisper, true)}
                    className="shrink-0 rounded-md border border-[#ffd9a0]/50 bg-[#6e1226] px-2 py-1 font-semibold text-[#ffe8cc] hover:bg-[#8c1a33]"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={handleSend} className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3">
            <input
              type="text"
              aria-label={`Whisper to ${partner.name} in Partner Realm`}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Whisper to ${partner.name}…`}
              className="flex-1 rounded-xl border border-[#f6b3c8]/35 bg-[#0c0b24] px-3 py-2.5 text-xs text-white placeholder-[#9e92b5] focus:border-[#f6b3c8] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send sanctuary whisper"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#a74470] text-white hover:brightness-110 disabled:opacity-45"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      </div>

      {/* Mastery Lock Overlay with Moonlit Preview Option */}
      {!canInteract && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#07081c]/82 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#f6b3c8]/40 bg-[#121030] p-7 text-center shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#f6b3c8]/40 bg-[#3d1c3c] text-[#f6b3c8]">
              <Lock className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-serif-realm text-3xl font-semibold text-[#ffeef5]">
              Partner Realm Gate
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#cfc4de]">
              Reach <strong>{MAX_AFFINITY} Affinity</strong> with {partner.name} or unlock the{' '}
              <strong>Partner Realm Key</strong> in the Traveler Hall Boutique for permanent access.
            </p>
            <div className="mt-4">
              <div className="flex justify-between text-xs text-[#f6b3c8] tabular-nums">
                <span>Current Affinity</span>
                <span>
                  {affinity} / {MAX_AFFINITY}
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/12">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#d56d9d] to-[#ffe0e9]"
                  style={{ width: `${Math.max(4, Math.min(100, Math.round((affinity / MAX_AFFINITY) * 100)))}%` }}
                />
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  realmAudio.playGateOpen();
                  triggerAmbientBurst('#f6b3c8', 24);
                  setPreviewMode(true);
                }}
                className="btn-frame w-full"
              >
                <Sparkles className="h-4 w-4" />
                <span>ENTER MOONLIT VISIT</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  realmAudio.playClick();
                  onOpenHall();
                }}
                className="rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-[#ffd9a0] hover:border-[#f2b25c]"
              >
                Visit Traveler Hall Boutique
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
