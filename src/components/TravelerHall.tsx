import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Gift,
  Heart,
  Lock,
  MessageCircle,
  ShoppingBag,
  Sparkles,
  Trophy
} from 'lucide-react';
import {
  CHARACTERS,
  COMPANION_ORDER,
  SANCTUARY_BG,
  SHOP_ITEMS,
  type CompanionId,
  type DivinationOutcome
} from '../game/data';
import { DIVINATION_COST, MAX_AFFINITY, canClaimDaily, getXpProgress } from '../game/rules';
import {
  api,
  type AchievementItem,
  type ProfilePayload,
  type QuestItem,
  type ShopItemState
} from '../game/api';
import { CharacterCutout } from './CharacterCutout';
import { realmAudio } from '../utils/sound';
import { triggerAmbientBurst } from './AmbientCanvas';

export type HallTab = 'divination' | 'quests' | 'boutique' | 'bonds' | 'chronicles';

interface TravelerHallProps {
  profile: ProfilePayload;
  initialTab?: HallTab;
  onProfileChange: (next: ProfilePayload) => void;
  onEnterChat: (companion: CompanionId) => void;
  onNotify: (msg: string) => void;
}

const LANTERNS = [
  { id: 0, name: 'Crimson Lantern', subtitle: 'Path of Courage', glow: '#e8435e' },
  { id: 1, name: 'Moonlit Lantern', subtitle: 'Path of Insight', glow: '#93a2ff' },
  { id: 2, name: 'Sakura Lantern', subtitle: 'Path of Bonds', glow: '#f6b3c8' }
];

export function TravelerHall({
  profile,
  initialTab = 'divination',
  onProfileChange,
  onEnterChat,
  onNotify
}: TravelerHallProps) {
  const [tab, setTab] = useState<HallTab>(initialTab);
  const [quests, setQuests] = useState<QuestItem[]>([]);
  const [shop, setShop] = useState<ShopItemState[]>([]);
  const [shopFilter, setShopFilter] = useState<'All' | 'Gift' | 'Cosmetic'>('All');
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [fortune, setFortune] = useState<DivinationOutcome | null>(null);
  const [pickedLantern, setPickedLantern] = useState<number | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const xp = getXpProgress(profile.player.xp);
  const today = new Date().toISOString().slice(0, 10);
  const dailyAvailable = canClaimDaily(profile.player.last_daily_claim, today);
  const freeDivinationAvailable = canClaimDaily(profile.player.last_free_divination, today);
  const activeCompanion = profile.player.activeCompanion;

  const loadHallData = async () => {
    try {
      const [q, s, a] = await Promise.all([api.getQuests(), api.getShop(), api.getAchievements()]);
      setQuests(q);
      setShop(s);
      setAchievements(a);
    } catch {
      // handled gracefully
    }
  };

  useEffect(() => {
    loadHallData();
  }, [profile.player.level, profile.player.messagesSent, profile.player.giftsGiven, profile.player.divinationsDrawn]);

  const handleDailyClaim = async () => {
    setBusyKey('daily');
    try {
      const res = await api.claimDaily();
      onProfileChange(res.profile);
      realmAudio.playReward();
      triggerAmbientBurst('#f2b25c', 30);
      onNotify(
        `Daily Blessing claimed! +${res.reward.coins} Ember · +${res.reward.shards} Shards · +${res.reward.crystals} Crystal (${res.reward.streak}d Streak)`
      );
      await loadHallData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to claim daily blessing.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDrawFortune = async (lanternIndex: number) => {
    setBusyKey(`lantern-${lanternIndex}`);
    setPickedLantern(lanternIndex);
    try {
      const res = await api.drawDivination(lanternIndex);
      onProfileChange(res.profile);
      setFortune(res.fortune);
      realmAudio.playDivinationBell();
      triggerAmbientBurst(LANTERNS[lanternIndex].glow, 32);
      const giftObj = res.fortune.bonusGift
        ? SHOP_ITEMS.find((x) => x.code === res.fortune.bonusGift)
        : null;
      onNotify(
        `${res.fortune.rank} (${res.fortune.jpRank})! +${res.fortune.coins} Ember · +${res.fortune.shards} Shards${
          res.fortune.crystals ? ` · +${res.fortune.crystals} Crystal` : ''
        }${giftObj ? ` · +1 ${giftObj.name}` : ''}`
      );
      await loadHallData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to draw lantern fortune.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleClaimQuest = async (code: string) => {
    setBusyKey(`quest-${code}`);
    try {
      const res = await api.claimQuest(code);
      onProfileChange(res.profile);
      realmAudio.playReward();
      triggerAmbientBurst('#f2b25c', 22);
      onNotify(`Quest reward claimed: +${res.reward.coins} Ember · +${res.reward.shards} Shards · +${res.reward.xp} XP`);
      await loadHallData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to claim quest.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleShopAction = async (item: ShopItemState) => {
    setBusyKey(`shop-${item.code}`);
    try {
      if (!item.consumable && item.owned) {
        const res = await api.equipItem(item.code);
        onProfileChange(res.profile);
        realmAudio.playClick();
        onNotify(item.equipped ? `${item.name} unequipped.` : `${item.name} equipped!`);
      } else {
        const res = await api.buyItem(item.code);
        onProfileChange(res.profile);
        realmAudio.playReward();
        triggerAmbientBurst('#f2b25c', 24);
        onNotify(
          item.consumable
            ? `Added 1 ${item.name} to your gift satchel.`
            : `${item.name} unlocked and equipped!`
        );
      }
      await loadHallData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to complete exchange.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleQuickGiftFromGallery = async (cid: CompanionId) => {
    const ownedGift = SHOP_ITEMS.find(
      (x) => x.category === 'Gift' && (profile.giftsInventory[x.code] || 0) > 0
    );
    if (!ownedGift) {
      setTab('boutique');
      setShopFilter('Gift');
      onNotify('Your gift satchel is empty—pick up a gift in the Moonlit Boutique first!');
      return;
    }
    setBusyKey(`gallery-gift-${cid}`);
    try {
      const res = await api.giveGift({ character: cid, giftCode: ownedGift.code, location: 'Traveler Hall' });
      onProfileChange(res.profile);
      realmAudio.playReward();
      triggerAmbientBurst(CHARACTERS[cid].color, 26);
      onNotify(`Presented ${res.giftName} to ${CHARACTERS[cid].name}! +${res.bondGain} Bond`);
      await loadHallData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not present gift.');
    } finally {
      setBusyKey(null);
    }
  };

  const filteredShop = shop.filter((item) => {
    if (shopFilter === 'Gift') return item.category === 'Gift';
    if (shopFilter === 'Cosmetic') return item.category !== 'Gift';
    return true;
  });

  const tabs: Array<{ id: HallTab; label: string; icon: typeof Sparkles }> = [
    { id: 'divination', label: 'Lantern Divination', icon: Sparkles },
    { id: 'quests', label: 'Quest Board', icon: BookOpen },
    { id: 'boutique', label: 'Moonlit Boutique', icon: ShoppingBag },
    { id: 'bonds', label: 'Bond Gallery', icon: Heart },
    { id: 'chronicles', label: 'Chronicles', icon: Trophy }
  ];

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-7 space-y-6">
      {/* Traveler Hall Hero Stage with Dual Cutouts (Yuzuriha + Active Companion) */}
      <section className="relative overflow-hidden rounded-2xl border border-[#ffd9a0]/22 bg-[#131438] p-6 sm:p-8 shadow-2xl">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{ backgroundImage: `url(${SANCTUARY_BG})` }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(100deg, rgba(13,14,38,0.96) 0%, rgba(28,18,48,0.85) 55%, rgba(16,14,38,0.55) 100%)'
          }}
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1.25fr_0.9fr] gap-6 items-center">
          <div>
            <p className="font-display text-xs tracking-[0.22em] text-[#ffd9a0]">TRAVELER HALL</p>
            <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold text-[#fff1dc]">
              {profile.player.display_name}’s Sanctuary Hall
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#cfcbe8]">
              Draw nightly omikuji fortunes beneath Yuzuriha’s lanterns, claim mission rewards, equip sanctuary themes, and unlock companion memory scrolls.
            </p>

            {/* Level & XP Bar */}
            <div className="mt-5 flex items-center gap-3 max-w-md">
              <span className="rounded-lg border border-[#f2b25c]/60 bg-[#6e1226]/70 px-3 py-1.5 font-display text-xs font-bold text-[#ffe9c9] tabular-nums whitespace-nowrap">
                LV {xp.level}
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/12">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#d8895f] to-[#ffd9a0] transition-all duration-500"
                  style={{ width: `${xp.percent}%` }}
                />
              </div>
              <span className="text-xs text-[#d6d2ee] tabular-nums whitespace-nowrap">
                {xp.currentIntoLevel} / {xp.requiredForNext} XP
              </span>
            </div>
          </div>

          {/* Right: Dual Cutout Showcase in Hero */}
          <div className="hidden lg:flex items-end justify-end h-[220px] -mb-8">
            <CharacterCutout
              characterId={COMPANION_ORDER[(COMPANION_ORDER.indexOf(activeCompanion) + 1) % COMPANION_ORDER.length]}
              mood="calm"
              breathe={false}
              className="h-[250px] w-[190px] -mr-8"
              imgClassName="max-h-[250px]"
            />
            <CharacterCutout
              characterId={activeCompanion}
              mood={CHARACTERS[activeCompanion].moodKey}
              breathe={false}
              className="h-[250px] w-[190px]"
              imgClassName="max-h-[250px]"
            />
          </div>
        </div>
      </section>

      {/* 4-Currency Wallet + Daily Lantern Blessing */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 tabular-nums">
        {[
          { label: 'Ember Coins', val: profile.player.ember_coins.toLocaleString(), sub: 'Gifts, themes & draws', glyph: '◈', color: '#ffd9a0' },
          { label: 'Moon Shards', val: profile.player.moon_shards.toLocaleString(), sub: 'Unlock bond levels', glyph: '☾', color: '#e7b4ef' },
          { label: 'Realm Crystals', val: profile.player.realm_crystals.toLocaleString(), sub: 'Rare charms & themes', glyph: '✧', color: '#b9a8ff' },
          { label: 'Lantern Streak', val: `${profile.player.streak} ${profile.player.streak === 1 ? 'Day' : 'Days'}`, sub: 'Boosts daily blessings', glyph: '🔥', color: '#ff9c8b' }
        ].map((card) => (
          <div
            key={card.label}
            className="flex items-center gap-3.5 rounded-2xl border border-[#ffd9a0]/16 bg-[#131538]/88 p-4"
          >
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-xl"
              style={{ color: card.color }}
            >
              {card.glyph}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] text-[#b4afd4]">{card.label}</p>
              <p className="font-display text-xl font-bold text-[#fff1dc]">{card.val}</p>
              <p className="text-[11px] text-[#8f8ab2] truncate">{card.sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Daily Blessing Banner */}
      <section className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-[#f2b25c]/35 bg-gradient-to-r from-[#5a1c36]/88 via-[#221a42]/92 to-[#141638]/95 p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl border border-[#ffd9a0]/45 bg-[#ffd9a0]/12 text-2xl">
            🏮
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#fff1dc]">Daily Lantern Blessing</h2>
            <p className="text-xs sm:text-sm text-[#d8d2ee]">
              {dailyAvailable
                ? 'Receive Ember Coins, Moon Shards, a Realm Crystal, and streak XP from the shrine.'
                : 'Today’s lantern blessing has been claimed. Return tomorrow to extend your streak.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={!dailyAvailable || busyKey === 'daily'}
          onClick={handleDailyClaim}
          className="btn-frame shrink-0"
        >
          {busyKey === 'daily' ? 'CLAIMING…' : dailyAvailable ? 'CLAIM BLESSING' : 'CLAIMED TODAY'}
        </button>
      </section>

      {/* Interactive Feature Tab Bar */}
      <div
        role="tablist"
        aria-label="Traveler Hall features"
        className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3"
      >
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                realmAudio.playClick();
                setTab(item.id);
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
                active
                  ? 'border border-[#f2b25c]/55 bg-[#2a1d44] text-[#ffd9a0]'
                  : 'border border-white/10 bg-[#121438]/75 text-[#c0bbe0] hover:border-white/25 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: LANTERN DIVINATION (Interactive Mini-Game with Yuzuriha Cutout) */}
      {tab === 'divination' && (
        <section className="grid grid-cols-1 lg:grid-cols-[310px_1fr] gap-6 items-center rounded-2xl border border-[#ffd9a0]/18 bg-[#121438]/90 p-6">
          {/* Yuzuriha Shrine Host Cutout */}
          <div className="relative flex flex-col items-center">
            <CharacterCutout
              characterId="yuzuriha"
              mood="calm"
              className="h-[310px] w-full"
              imgClassName="max-h-[310px]"
            />
            <div className="-mt-4 w-full rounded-xl border border-[#ffd9a0]/20 bg-[#0d0f2d]/90 p-3.5 text-center">
              <p className="font-display text-xs tracking-[0.16em] text-[#ffd9a0]">YUZURIHA’S SHRINE</p>
              <p className="mt-1 font-serif-realm text-base italic text-[#f1ecff]">
                “Choose the paper lantern that calls to you. Every slip carries a realm blessing.”
              </p>
            </div>
          </div>

          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#fff1dc]">Moonlit Lantern Divination</h2>
                <p className="text-sm text-[#c4bfe2]">
                  {freeDivinationAvailable
                    ? 'Your first omikuji draw today is completely free!'
                    : `Additional draws cost ${DIVINATION_COST} Ember Coins and always return rewards or rare gifts.`}
                </p>
              </div>
              <span className="font-display text-xs tracking-[0.14em] text-[#ffd9a0]">
                {freeDivinationAvailable ? 'FREE DRAW READY' : `${DIVINATION_COST} ◈ PER DRAW`}
              </span>
            </div>

            {/* 3 Interactive Swaying Lanterns */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {LANTERNS.map((lantern, idx) => {
                const isDrawing = busyKey === `lantern-${idx}`;
                const wasPicked = pickedLantern === idx && fortune;
                return (
                  <button
                    key={lantern.id}
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => handleDrawFortune(idx)}
                    className={`group flex flex-col items-center rounded-2xl border p-5 text-center transition hover:-translate-y-1 ${
                      wasPicked
                        ? 'border-[#f2b25c] bg-[#2a1d44]'
                        : 'border-white/14 bg-[#0e1030]/85 hover:border-[#ffd9a0]/55'
                    }`}
                  >
                    {/* Bespoke SVG Paper Lantern */}
                    <div className="relative mb-3 flex items-center justify-center">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute h-20 w-20 rounded-full opacity-45"
                        style={{ background: `radial-gradient(circle, ${lantern.glow} 0%, transparent 70%)` }}
                      />
                      <svg
                        width="68"
                        height="96"
                        viewBox="0 0 68 96"
                        fill="none"
                        aria-hidden="true"
                        className="relative z-[1] animate-lantern-float"
                        style={{ animationDelay: `${idx * 0.55}s` }}
                      >
                        <line x1="34" y1="2" x2="34" y2="14" stroke="#ffd9a0" strokeWidth="2" />
                        <rect x="23" y="14" width="22" height="6" rx="2" fill="#2a1628" stroke="#f2b25c" />
                        <ellipse cx="34" cy="46" rx="22" ry="28" fill={lantern.glow} fillOpacity="0.86" stroke="#ffd9a0" strokeWidth="1.5" />
                        <path d="M14 36H54M12 46H56M14 56H54" stroke="#2c1022" strokeOpacity="0.45" strokeWidth="1.2" />
                        <rect x="23" y="72" width="22" height="6" rx="2" fill="#2a1628" stroke="#f2b25c" />
                        <line x1="34" y1="78" x2="34" y2="92" stroke="#ffd9a0" strokeWidth="2" />
                      </svg>
                    </div>
                    <span className="font-display text-sm font-bold text-[#fff1dc]">{lantern.name}</span>
                    <span className="mt-0.5 text-xs text-[#b8b3d8]">{lantern.subtitle}</span>
                    <span className="mt-3 text-xs font-semibold text-[#ffd9a0]">
                      {isDrawing ? 'Drawing slip…' : freeDivinationAvailable ? 'Draw Free' : `Draw (${DIVINATION_COST} ◈)`}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Revealed Omikuji Fortune Slip */}
            {fortune && (
              <div className="rounded-2xl border border-[#f2b25c]/50 bg-gradient-to-r from-[#291a42] to-[#17153a] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="font-display text-2xl font-bold text-[#ffd9a0]">{fortune.jpRank}</span>
                    <h3 className="font-display text-lg font-bold text-[#fff1dc]">{fortune.rank}</h3>
                  </div>
                  <span className="text-xs text-[#ffe3b8] tabular-nums">
                    +{fortune.coins} ◈ · +{fortune.shards} ☾
                    {fortune.crystals ? ` · +${fortune.crystals} ✧` : ''} · +{fortune.xp} XP
                    {fortune.bonusGift ? ' · +1 Bonus Gift!' : ''}
                  </span>
                </div>
                <p className="mt-2 font-serif-realm text-lg italic text-[#f2edff]">“{fortune.verse}”</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 2: QUEST BOARD */}
      {tab === 'quests' && (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {quests.map((q) => {
            const pct = Math.min(100, Math.round((q.progress / q.goal) * 100));
            return (
              <article
                key={q.code}
                className="flex flex-col justify-between rounded-2xl border border-white/14 bg-[#131538]/90 p-5"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#ffd9a0] tabular-nums">
                    <span className="text-xl">{q.icon}</span>
                    <span>
                      +{q.coins} ◈ · +{q.shards} ☾{q.crystals ? ` · +${q.crystals} ✧` : ''}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold text-[#fff1dc]">{q.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#c2bddf]">{q.description}</p>
                </div>

                <div className="mt-5">
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#c8283c] to-[#f2b25c]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="tabular-nums text-[#b7b2d6]">
                      {q.progress} / {q.goal}
                    </span>
                    {q.claimed ? (
                      <span className="inline-flex items-center gap-1 text-[#8ee0b1] font-semibold">
                        <Check className="h-3.5 w-3.5" />
                        <span>Claimed</span>
                      </span>
                    ) : q.complete ? (
                      <button
                        type="button"
                        disabled={busyKey === `quest-${q.code}`}
                        onClick={() => handleClaimQuest(q.code)}
                        className="rounded-lg border border-[#f2b25c] bg-[#6e1226] px-3.5 py-1.5 font-semibold text-[#ffe9c9] hover:bg-[#8a1a32]"
                      >
                        {busyKey === `quest-${q.code}` ? 'Claiming…' : 'Claim Reward'}
                      </button>
                    ) : (
                      <span className="text-[#9994ba]">In Progress</span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* TAB 3: MOONLIT BOUTIQUE */}
      {tab === 'boutique' && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            {(['All', 'Gift', 'Cosmetic'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => {
                  realmAudio.playClick();
                  setShopFilter(f);
                }}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  shopFilter === f
                    ? 'bg-[#2a2252] text-[#ffd9a0] border border-[#f2b25c]/50'
                    : 'border border-white/10 text-[#bdb8dc] hover:text-white'
                }`}
              >
                {f === 'Gift' ? 'Companion Gifts' : f === 'Cosmetic' ? 'Themes, Frames & Pass' : 'All Treasures'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredShop.map((item) => (
              <article
                key={item.code}
                className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
                  item.equipped
                    ? 'border-[#8ee0b1]/60 bg-[#18223d]/90'
                    : 'border-white/14 bg-[#131538]/90'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">{item.icon}</span>
                    <span className="text-[11px] font-medium text-[#d4b8c8]">
                      {item.consumable
                        ? `Satchel: ${item.quantity}`
                        : item.equipped
                          ? 'Equipped'
                          : item.owned
                            ? 'Owned'
                            : item.category}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold text-[#fff1dc]">{item.name}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#c0bbe0]">{item.description}</p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 pt-3 border-t border-white/10">
                  <strong className="font-display text-sm text-[#ffd9a0] tabular-nums">
                    {item.price} {item.currency === 'coins' ? '◈' : '✧'}
                  </strong>
                  <button
                    type="button"
                    disabled={busyKey === `shop-${item.code}` || (item.category === 'Pass' && item.owned)}
                    onClick={() => handleShopAction(item)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                      item.owned && !item.consumable
                        ? item.equipped
                          ? 'border border-[#8ee0b1]/50 bg-[#1a3d33] text-[#a8edc8]'
                          : 'border border-[#ffd9a0]/50 bg-[#2a2252] text-[#ffd9a0]'
                        : 'border border-[#f2b25c]/60 bg-[#6e1226] text-[#ffe9c9] hover:bg-[#8a1a32]'
                    }`}
                  >
                    {busyKey === `shop-${item.code}`
                      ? 'Working…'
                      : item.consumable
                        ? 'Acquire'
                        : item.category === 'Pass' && item.owned
                          ? 'Unlocked'
                          : item.owned
                            ? item.equipped
                              ? 'Unequip'
                              : 'Equip'
                            : 'Exchange'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4: BOND GALLERY (Heavy Cutout Usage + Unlockable Story Scrolls) */}
      {tab === 'bonds' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {COMPANION_ORDER.map((cid) => {
            const c = CHARACTERS[cid];
            const bond = profile.affinity[cid] || 0;
            const lvl = profile.chatLevels[cid] || 1;
            const pct = Math.min(100, Math.round((bond / MAX_AFFINITY) * 100));
            return (
              <article
                key={cid}
                className="relative overflow-hidden rounded-2xl border bg-[#131538]/92 p-5"
                style={{ borderColor: `${c.color}44` }}
              >
                <div className="grid grid-cols-[135px_1fr] gap-4 items-center">
                  <div className="h-[210px] flex items-end justify-center">
                    <CharacterCutout
                      characterId={cid}
                      mood={c.moodKey}
                      className="h-[210px] w-full"
                      imgClassName="max-h-[210px]"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] tracking-[0.16em]" style={{ color: c.color }}>
                      LEVEL {lvl} · {c.title.toUpperCase()}
                    </p>
                    <h3 className="font-display text-2xl font-bold text-[#fff1dc]">{c.name}</h3>
                    <div className="mt-2 flex items-center justify-between text-xs tabular-nums">
                      <span className="text-[#c5c0e4]">Affinity</span>
                      <span style={{ color: c.color }}>
                        {bond} / {MAX_AFFINITY}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${Math.max(4, pct)}%`, background: c.color }}
                      />
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          realmAudio.playClick();
                          onEnterChat(cid);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#f2b25c]/60 bg-[#6e1226] px-3 py-1.5 text-xs font-semibold text-[#ffe9c9] hover:bg-[#8a1a32]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>Chat</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === `gallery-gift-${cid}`}
                        onClick={() => handleQuickGiftFromGallery(cid)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#ffd9a0] hover:border-[#f2b25c]"
                      >
                        <Gift className="h-3.5 w-3.5" />
                        <span>{busyKey === `gallery-gift-${cid}` ? 'Gifting…' : 'Give Gift'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Unlockable Memory Chapters */}
                <div className="mt-4 border-t border-white/10 pt-3.5 space-y-2">
                  <p className="font-display text-[11px] tracking-[0.16em] text-[#ffd9a0]">
                    MEMORY SCROLLS
                  </p>
                  {c.memories.map((mem) => {
                    const unlocked = bond >= mem.bondRequired;
                    return (
                      <div
                        key={mem.title}
                        className={`rounded-xl border p-3 text-xs ${
                          unlocked
                            ? 'border-white/14 bg-[#0d0f2d]/85 text-[#e4e1fa]'
                            : 'border-white/8 bg-[#0b0d26]/45 text-[#8f8ab2]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <strong className="font-display text-xs text-[#fff1dc]">{mem.title}</strong>
                          <span className="inline-flex items-center gap-1 text-[10px]">
                            {unlocked ? (
                              <span className="text-[#8ee0b1]">Unlocked</span>
                            ) : (
                              <>
                                <Lock className="h-3 w-3" />
                                <span>{mem.bondRequired} Bond</span>
                              </>
                            )}
                          </span>
                        </div>
                        <p className="mt-1 leading-relaxed">
                          {unlocked ? mem.excerpt : 'Deepen your bond through chat and gifts to reveal this memory.'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* TAB 5: CHRONICLES (Achievements) */}
      {tab === 'chronicles' && (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {achievements.map((a) => (
            <article
              key={a.code}
              className={`flex items-center gap-4 rounded-2xl border p-4 ${
                a.unlocked
                  ? 'border-[#f2b25c]/45 bg-[#1a1842]/92'
                  : 'border-white/10 bg-[#111333]/65 opacity-60'
              }`}
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-2xl">
                {a.unlocked ? a.icon : <Award className="h-5 w-5 text-[#8d88b0]" />}
              </span>
              <div>
                <h3 className="font-display text-sm font-bold text-[#fff1dc]">{a.title}</h3>
                <p className="mt-0.5 text-xs text-[#beb9dc]">{a.desc}</p>
                <p className="mt-1 text-[11px] font-semibold" style={{ color: a.unlocked ? '#8ee0b1' : '#958fb8' }}>
                  {a.unlocked ? 'Unlocked' : 'Locked'}
                </p>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
