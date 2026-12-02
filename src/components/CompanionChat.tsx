import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Download,
  Gift,
  Heart,
  Lock,
  MoreVertical,
  Send,
  Smile,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';
import {
  CHARACTERS,
  COMPANION_ORDER,
  SHOP_ITEMS,
  type CompanionId,
  type MoodKey
} from '../game/data';
import { MAX_AFFINITY } from '../game/rules';
import {
  api,
  type ChatLevelsResponse,
  type ChatMessageItem,
  type ProfilePayload
} from '../game/api';
import { CharacterAvatar, CharacterCutout } from './CharacterCutout';
import { realmAudio } from '../utils/sound';
import { triggerAmbientBurst } from './AmbientCanvas';

interface CompanionChatProps {
  companionId: CompanionId;
  profile: ProfilePayload;
  onSelectCompanion: (id: CompanionId) => void;
  onProfileChange: (next: ProfilePayload) => void;
  onNotify: (msg: string) => void;
}

const EMOJI_CHOICES = ['😊', '😄', '🥰', '😉', '🤔', '🌸', '🏮', '🌙', '🍵', '✨', '❤️', '🙏'];
const GIFT_ITEMS = SHOP_ITEMS.filter((item) => item.category === 'Gift');

const MOOD_LABELS: Record<MoodKey, string> = {
  calm: 'Serene',
  joyful: 'Joyful',
  thoughtful: 'Thoughtful',
  affectionate: 'Affectionate',
  playful: 'Playful',
  passionate: 'Passionate',
  mysterious: 'Enigmatic'
};

export function CompanionChat({
  companionId,
  profile,
  onSelectCompanion,
  onProfileChange,
  onNotify
}: CompanionChatProps) {
  const char = CHARACTERS[companionId];
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [levels, setLevels] = useState<ChatLevelsResponse | null>(null);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [activeMood, setActiveMood] = useState<MoodKey>(char.moodKey);
  const [actionCue, setActionCue] = useState<string>(`awaits your voice beneath the crimson lanterns`);
  const [suggestions, setSuggestions] = useState<string[]>(char.starterPrompts);
  const [giftDrawerOpen, setGiftDrawerOpen] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [givingGift, setGivingGift] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedText, setLastFailedText] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const affinity = profile.affinity[companionId] || 0;

  useEffect(() => {
    let active = true;
    setActiveMood(char.moodKey);
    setActionCue('awaits your voice beneath the crimson lanterns');
    setSuggestions(char.starterPrompts);
    setErrorMsg(null);
    setLastFailedText(null);
    setGiftDrawerOpen(false);
    setMenuOpen(false);

    Promise.all([api.getChatHistory(companionId), api.getChatLevels(companionId)])
      .then(([hist, lvl]) => {
        if (!active) return;
        setMessages(hist);
        setLevels(lvl);
        const lastBot = [...hist].reverse().find((m) => m.role === 'bot');
        if (lastBot?.mood) setActiveMood(lastBot.mood);
        if (lastBot?.actionCue) setActionCue(lastBot.actionCue);
        if (lastBot?.suggestedReplies?.length) setSuggestions(lastBot.suggestedReplies);
      })
      .catch(() => {
        if (!active) return;
        setMessages([]);
      });

    return () => {
      active = false;
    };
  }, [companionId, char.moodKey, char.starterPrompts]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  const refreshLevels = async () => {
    try {
      const lvl = await api.getChatLevels(companionId);
      setLevels(lvl);
    } catch {
      // ignore
    }
  };

  const sendText = async (rawText: string, isRetry = false) => {
    const text = rawText.trim();
    if (!text || busy) return;

    setErrorMsg(null);
    setLastFailedText(null);
    setEmojiOpen(false);
    if (!isRetry) {
      setInput('');
      const optimisticUser: ChatMessageItem = {
        id: `local-${Date.now()}`,
        role: 'user',
        text,
        ts: Date.now()
      };
      setMessages((prev) => [...prev, optimisticUser]);
    }
    setBusy(true);
    realmAudio.playClick();

    try {
      const res = await api.sendChat({
        character: companionId,
        message: text,
        location: 'Lantern Sanctuary'
      });
      const botMsg: ChatMessageItem = {
        id: `bot-${Date.now()}`,
        role: 'bot',
        text: res.reply,
        actionCue: res.actionCue,
        mood: res.mood,
        suggestedReplies: res.suggestedReplies,
        ts: Date.now()
      };
      setMessages((prev) => [...prev, botMsg]);
      setActiveMood(res.mood);
      setActionCue(res.actionCue);
      setSuggestions(res.suggestedReplies);
      onProfileChange(res.profile);
      realmAudio.playMessage();
      triggerAmbientBurst(char.color, 14);
      onNotify(
        `+${res.reward.coins} Ember · +${res.reward.shards} Shards · +${res.reward.xp} XP · +${res.reward.bond} Bond`
      );
      await refreshLevels();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach companion right now.';
      setErrorMsg(msg);
      setLastFailedText(text);
    } finally {
      setBusy(false);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendText(input);
  };

  const handleGiveGift = async (giftCode: string) => {
    const ownedQty = profile.giftsInventory[giftCode] || 0;
    setGivingGift(giftCode);
    setErrorMsg(null);
    try {
      if (ownedQty <= 0) {
        // Quick purchase first from Traveler satchel
        const bought = await api.buyItem(giftCode);
        onProfileChange(bought.profile);
      }
      const res = await api.giveGift({
        character: companionId,
        giftCode,
        location: 'Lantern Sanctuary'
      });
      const now = Date.now();
      setMessages((prev) => [
        ...prev,
        {
          id: `gift-${now}`,
          role: 'gift',
          text: `Presented ${res.giftName}${res.isFavorite ? ' (Treasured Favorite!)' : ''}`,
          giftName: res.giftName,
          ts: now
        },
        {
          id: `gift-reply-${now}`,
          role: 'bot',
          text: res.reply,
          actionCue: res.actionCue,
          mood: res.mood,
          suggestedReplies: res.suggestedReplies,
          ts: now + 1
        }
      ]);
      setActiveMood(res.mood);
      setActionCue(res.actionCue);
      setSuggestions(res.suggestedReplies);
      onProfileChange(res.profile);
      setGiftDrawerOpen(false);
      realmAudio.playReward();
      triggerAmbientBurst(char.color, 30);
      onNotify(
        `${char.name} loved ${res.giftName}! +${res.bondGain} Bond · +${res.xpGain} XP${res.isFavorite ? ' (Favorite Bonus!)' : ''}`
      );
      await refreshLevels();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to present gift.';
      onNotify(msg);
      setErrorMsg(msg);
    } finally {
      setGivingGift(null);
    }
  };

  const handleUnlockLevel = async () => {
    setUnlocking(true);
    try {
      const res = await api.unlockChatLevel(companionId);
      onProfileChange(res.profile);
      realmAudio.playReward();
      triggerAmbientBurst('#f2b25c', 30);
      onNotify(`Bond Level ${res.level} unlocked — ${res.title}!`);
      await refreshLevels();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Requirements not yet met.');
    } finally {
      setUnlocking(false);
    }
  };

  const handleClear = async () => {
    setMenuOpen(false);
    await api.clearChatHistory(companionId).catch(() => null);
    setMessages([]);
    setSuggestions(char.starterPrompts);
    setActionCue('awaits your voice beneath the crimson lanterns');
    onNotify(`Conversation with ${char.name} cleared.`);
  };

  const handleExport = () => {
    setMenuOpen(false);
    const lines = messages.map((m) =>
      m.role === 'user'
        ? `${profile.player.display_name}: ${m.text}`
        : m.role === 'gift'
          ? `[Gift] ${m.text}`
          : `${char.name}: ${m.text}`
    );
    const blob = new Blob([lines.join('\n\n') || 'No messages yet.'], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `crimson-realm-${char.name.toLowerCase().replace(/\s+/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const currentLvlObj = levels?.levels.find((l) => l.level === levels.current);
  const nextLvlObj = levels?.levels.find((l) => l.level === (levels?.current || 1) + 1);

  return (
    <div className="grid h-[calc(100vh-61px)] grid-cols-1 lg:grid-cols-[240px_1fr_minmax(380px,455px)] overflow-hidden">
      {/* Left: Companion Roster Switcher */}
      <aside className="hidden lg:flex flex-col border-r border-white/10 bg-[#0d0f2d]/85 p-4 overflow-y-auto">
        <p className="font-display text-xs tracking-[0.2em] text-[#ffd9a0] px-2 mb-3">COMPANIONS</p>
        <ul className="space-y-1.5">
          {COMPANION_ORDER.map((cid) => {
            const c = CHARACTERS[cid];
            const active = cid === companionId;
            const bond = profile.affinity[cid] || 0;
            const lvl = profile.chatLevels[cid] || 1;
            return (
              <li key={cid}>
                <button
                  type="button"
                  onClick={() => {
                    realmAudio.playClick();
                    onSelectCompanion(cid);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                    active
                      ? 'bg-[#201c48] text-white shadow-lg'
                      : 'border-transparent text-[#c8c3e6] hover:bg-white/5'
                  }`}
                  style={{ borderColor: active ? `${c.color}88` : undefined }}
                >
                  <CharacterAvatar characterId={cid} size={42} />
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-semibold text-white truncate">{c.name}</p>
                    <p className="text-[11px] text-[#b4afd4] tabular-nums">
                      Lv.{lvl} · {bond}/{MAX_AFFINITY} ♥
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* Center: Live Mood-Reactive Cutout Stage */}
      <section
        aria-label={`${char.name} visual stage`}
        className="relative hidden md:flex flex-col items-center justify-end overflow-hidden px-4 pt-6"
      >
        {/* Luminous Full Moon */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[26%] top-[14%] h-24 w-24 rounded-full"
          style={{
            background: 'radial-gradient(circle at 38% 36%, #fffef6, #e6e2ff 60%, #b9b3e8)',
            boxShadow: `0 0 42px 10px ${char.color}48, 0 0 95px 30px rgba(143,134,224,0.24)`
          }}
        />

        {/* Dynamic Mood Aura behind Cutout */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 h-88 w-88 rounded-full opacity-40 transition-colors duration-700"
          style={{ background: `radial-gradient(circle, ${char.color} 0%, transparent 70%)` }}
        />

        {/* Top Stage Mood & Affinity Readout */}
        <div className="absolute top-4 left-5 right-5 z-10 flex items-center justify-between gap-3">
          <div className="rounded-xl border border-white/15 bg-[#0e1030]/78 px-3.5 py-2">
            <p className="font-display text-xs tracking-[0.16em]" style={{ color: char.color }}>
              {char.name.toUpperCase()} · {MOOD_LABELS[activeMood].toUpperCase()}
            </p>
            <p className="text-xs text-[#cfcbe8] tabular-nums mt-0.5">
              Bond {affinity} / {MAX_AFFINITY}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              realmAudio.playClick();
              setGiftDrawerOpen((v) => !v);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-[#f2b25c]/50 bg-[#52152a]/85 px-3.5 py-2 text-xs font-semibold text-[#ffe8c7] transition hover:bg-[#6f1c38]"
          >
            <Gift className="h-4 w-4 text-[#ffd9a0]" />
            <span>Present Gift</span>
          </button>
        </div>

        {/* Full Transparent Character Cutout */}
        <CharacterCutout
          characterId={companionId}
          mood={activeMood}
          speaking={busy}
          className="h-[78vh] w-full max-w-[540px]"
          imgClassName="max-h-[78vh]"
        />

        {/* Live Stage Action Cue Banner */}
        <div className="relative z-10 mb-5 -mt-12 max-w-md rounded-xl border border-[#ffd9a0]/22 bg-[#0f1132]/86 px-5 py-2.5 text-center shadow-xl">
          <p className="font-serif-realm text-base italic text-[#f1ebff]">
            {char.name} {actionCue}
          </p>
        </div>
      </section>

      {/* Right: Interactive Visual-Novel Chat Panel */}
      <section
        aria-label={`Conversation with ${char.name}`}
        className="relative flex flex-col min-h-0 border-l border-[#ffd9a0]/18 bg-[#101234]/92"
      >
        {/* Chat Header */}
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
          <CharacterAvatar characterId={companionId} size={40} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-base font-bold text-[#fff1dc] truncate">{char.name}</h1>
              <span className="text-xs text-[#ffd9a0]">{MOOD_LABELS[activeMood]}</span>
            </div>
            <p className="text-xs text-[#b5b0d6] truncate">
              {char.title} · Bond {affinity}/{MAX_AFFINITY}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              realmAudio.playClick();
              setGiftDrawerOpen((v) => !v);
            }}
            aria-label="Open gift satchel"
            className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
              giftDrawerOpen
                ? 'border-[#f2b25c] bg-[#5a1830] text-[#ffd9a0]'
                : 'border-white/15 bg-white/5 text-[#ffd9a0] hover:border-[#f2b25c]'
            }`}
          >
            <Gift className="h-4 w-4" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Conversation options"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#d9d6f6] hover:border-white/35"
            >
              <MoreVertical className="h-4 w-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-11 z-30 w-48 rounded-xl border border-[#ffd9a0]/25 bg-[#15173f] p-1.5 shadow-2xl">
                <button
                  type="button"
                  onClick={handleExport}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-[#e4e1fa] hover:bg-white/10"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export Transcript</span>
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-[#ffb8c6] hover:bg-[#4a1626]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear Conversation</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Companion Switcher Strip */}
        <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto border-b border-white/10 px-3 py-2">
          {COMPANION_ORDER.map((cid) => {
            const c = CHARACTERS[cid];
            const active = cid === companionId;
            return (
              <button
                key={cid}
                type="button"
                onClick={() => onSelectCompanion(cid)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                  active ? 'bg-[#2a2252] text-[#ffd9a0] border border-[#f2b25c]/50' : 'text-[#b5b0d6]'
                }`}
              >
                {c.name}
              </button>
            );
          })}
        </div>

        {/* Bond Level Progression Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#17163e]/90 px-4 py-2.5">
          <div className="min-w-0">
            <p className="text-[10px] tracking-[0.16em]" style={{ color: char.color }}>
              CHAT BOND · LEVEL {levels?.current || 1}
            </p>
            <p className="text-xs font-semibold text-[#f6edff] truncate">
              {currentLvlObj?.title || 'First Encounter'}
            </p>
          </div>
          {nextLvlObj ? (
            <button
              type="button"
              disabled={!nextLvlObj.canUnlock || unlocking}
              onClick={handleUnlockLevel}
              title={`Requires ${nextLvlObj.affinity} Affinity, ${nextLvlObj.shards} Shards, ${nextLvlObj.gems} Crystals`}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                nextLvlObj.canUnlock
                  ? 'border border-[#f2b25c] bg-[#6e1226] text-[#ffe9c9] hover:bg-[#8c1a33]'
                  : 'border border-white/15 bg-white/5 text-[#a9a4ca] cursor-not-allowed'
              }`}
            >
              {!nextLvlObj.canUnlock && <Lock className="h-3 w-3" />}
              <span>
                {unlocking
                  ? 'Unlocking…'
                  : nextLvlObj.canUnlock
                    ? `Unlock Lv.${nextLvlObj.level}`
                    : `Lv.${nextLvlObj.level} (${nextLvlObj.affinity}♥ · ${nextLvlObj.shards}☾)`}
              </span>
            </button>
          ) : (
            <span className="text-xs font-semibold text-[#ffd9a0]">MAX BOND ✦</span>
          )}
        </div>

        {/* Gift Satchel Slide-Down Drawer */}
        {giftDrawerOpen && (
          <div className="border-b border-[#ffd9a0]/25 bg-[#19153c] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="font-display text-xs font-semibold tracking-[0.14em] text-[#ffd9a0]">
                PRESENT A GIFT TO {char.name.toUpperCase()}
              </p>
              <button
                type="button"
                onClick={() => setGiftDrawerOpen(false)}
                aria-label="Close gift satchel"
                className="text-[#b5b0d6] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {GIFT_ITEMS.map((g) => {
                const qty = profile.giftsInventory[g.code] || 0;
                const isFav = char.favoriteGift === g.code;
                return (
                  <button
                    key={g.code}
                    type="button"
                    disabled={givingGift !== null}
                    onClick={() => handleGiveGift(g.code)}
                    className="flex flex-col rounded-xl border border-white/12 bg-[#0e1030]/85 p-2.5 text-left transition hover:border-[#f2b25c]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-lg">{g.icon}</span>
                      <span className="text-[11px] tabular-nums text-[#ffd9a0]">
                        {qty > 0 ? `Owned: ${qty}` : `${g.price} ${g.currency === 'coins' ? '◈' : '✧'}`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-white truncate">{g.name}</p>
                    <p className="text-[11px] text-[#b4afd4]">
                      {isFav ? 'Favorite · +50% Bond' : `+${g.bondBoost} Bond`}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 min-h-0">
          {/* Initial Greeting if empty */}
          {messages.length === 0 && (
            <div className="flex items-end gap-2.5 max-w-[92%]">
              <CharacterAvatar characterId={companionId} size={32} />
              <div className="rounded-2xl rounded-bl-sm border border-white/12 bg-[#232552]/90 px-3.5 py-2.5 text-sm leading-relaxed text-[#f2eeff]">
                {char.intro}
              </div>
            </div>
          )}

          {messages.map((m) => {
            if (m.role === 'gift') {
              return (
                <div
                  key={m.id}
                  className="mx-auto flex items-center justify-center gap-2 rounded-xl border border-[#f2b25c]/35 bg-[#3c1b36]/80 px-3.5 py-2 text-xs text-[#ffe6c4]"
                >
                  <Heart className="h-3.5 w-3.5 text-[#f6b3c8]" />
                  <span>{m.text}</span>
                </div>
              );
            }
            const isUser = m.role === 'user';
            return (
              <div
                key={m.id}
                className={`flex items-end gap-2.5 max-w-[92%] ${
                  isUser ? 'ml-auto flex-row-reverse' : ''
                }`}
              >
                {!isUser && <CharacterAvatar characterId={companionId} size={32} />}
                <div className="space-y-1">
                  {!isUser && m.actionCue && (
                    <p className="text-[11px] italic text-[#cbbfe2] pl-1">{m.actionCue}</p>
                  )}
                  <div
                    className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                      isUser
                        ? 'rounded-br-sm border border-[#ffd9a0]/25 text-white'
                        : 'rounded-bl-sm border border-white/12 bg-[#232552]/92 text-[#f2eeff]'
                    }`}
                    style={
                      isUser
                        ? { background: `linear-gradient(135deg, ${char.color}66, #2d2f6a)` }
                        : undefined
                    }
                  >
                    {m.text}
                  </div>
                </div>
              </div>
            );
          })}

          {busy && (
            <div className="flex items-center gap-2.5">
              <CharacterAvatar characterId={companionId} size={32} />
              <div className="flex items-center gap-2 rounded-2xl border border-white/12 bg-[#232552]/90 px-4 py-2.5 text-xs text-[#dfd8f7]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#ffd9a0] animate-bounce" />
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[#ffd9a0] animate-bounce"
                  style={{ animationDelay: '120ms' }}
                />
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[#ffd9a0] animate-bounce"
                  style={{ animationDelay: '240ms' }}
                />
                <span className="ml-1 text-[#cbc4e6]">{char.name} is replying…</span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-xl border border-[#e8435e]/55 bg-[#4a1626]/85 px-3.5 py-2.5 text-xs text-[#ffd7df]"
            >
              <span>{errorMsg}</span>
              {lastFailedText && (
                <button
                  type="button"
                  onClick={() => sendText(lastFailedText, true)}
                  className="shrink-0 rounded-lg border border-[#ffd9a0]/50 bg-[#6e1226] px-2.5 py-1 font-semibold text-[#ffe8cc] hover:bg-[#8c1a33]"
                >
                  Retry
                </button>
              )}
            </div>
          )}

          <div ref={listEndRef} />
        </div>

        {/* Interactive Clickable Dialogue Choices (Visual Novel Branches) */}
        {!busy && suggestions.length > 0 && (
          <div className="border-t border-white/10 bg-[#12143a]/90 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#d8b8c9] mb-2">
              <Sparkles className="h-3.5 w-3.5 text-[#ffd9a0]" />
              <span>Interactive Replies</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {suggestions.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendText(prompt)}
                  className="rounded-lg border border-[#ffd9a0]/20 bg-[#1a1c46]/90 px-3 py-2 text-left text-xs text-[#eeeaff] transition hover:border-[#f2b25c] hover:bg-[#26235c]"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Emoji Picker Popover */}
        {emojiOpen && (
          <div className="absolute bottom-20 right-16 z-30 grid w-52 grid-cols-6 gap-1 rounded-xl border border-[#ffd9a0]/25 bg-[#15173f] p-2 shadow-2xl">
            {EMOJI_CHOICES.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => {
                  setInput((prev) => prev + em);
                  setEmojiOpen(false);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-lg hover:bg-white/10"
              >
                {em}
              </button>
            ))}
          </div>
        )}

        {/* Message Composer */}
        <form onSubmit={handleFormSubmit} className="flex items-center gap-2 border-t border-white/10 p-3">
          <div className="flex flex-1 items-center rounded-xl border border-white/18 bg-[#0b0d26]/90 px-3 focus-within:border-[#f2b25c]">
            <input
              type="text"
              aria-label={`Message ${char.name}`}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Speak to ${char.name}…`}
              className="w-full bg-transparent py-2.5 text-sm text-white placeholder-[#8b87b4] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setEmojiOpen((v) => !v)}
              aria-label="Insert emoji"
              className="p-1.5 text-[#bcb7dd] hover:text-[#ffd9a0]"
            >
              <Smile className="h-4 w-4" />
            </button>
          </div>

          <button
            type="submit"
            disabled={busy || !input.trim()}
            aria-label="Send message"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white transition hover:brightness-110 disabled:opacity-45"
            style={{ background: `linear-gradient(135deg, ${char.color}, #6e1226)` }}
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </section>
    </div>
  );
}
