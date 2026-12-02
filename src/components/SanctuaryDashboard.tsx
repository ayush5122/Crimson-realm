import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Heart,
  MessageCircle,
  Sparkles,
  Users
} from 'lucide-react';
import { CHARACTERS, SANCTUARY_BG, type CompanionId } from '../game/data';
import { MAX_AFFINITY, canClaimDaily, getXpProgress } from '../game/rules';
import { api, type ProfilePayload, type QuestItem } from '../game/api';
import type { SanctuaryView } from './AppShell';
import type { HallTab } from './TravelerHall';
import { CharacterCutout } from './CharacterCutout';
import { realmAudio } from '../utils/sound';
import { triggerAmbientBurst } from './AmbientCanvas';

interface SanctuaryDashboardProps {
  profile: ProfilePayload;
  onProfileChange: (next: ProfilePayload) => void;
  onNavigate: (view: SanctuaryView, companion?: CompanionId, hallTab?: HallTab) => void;
  onNotify: (msg: string) => void;
}

export function SanctuaryDashboard({
  profile,
  onProfileChange,
  onNavigate,
  onNotify
}: SanctuaryDashboardProps) {
  const [quests, setQuests] = useState<QuestItem[]>([]);
  const [claimingCode, setClaimingCode] = useState<string | null>(null);

  const activeId = profile.player.activeCompanion;
  const companion = CHARACTERS[activeId];
  const affinity = profile.affinity[activeId] || 0;
  const bondLevel = profile.chatLevels[activeId] || 1;
  const xpInfo = getXpProgress(profile.player.xp);
  const partnerUnlocked = affinity >= MAX_AFFINITY || profile.hasSanctuaryPass;
  const today = new Date().toISOString().slice(0, 10);
  const dailyAvailable = canClaimDaily(profile.player.last_daily_claim, today);

  useEffect(() => {
    api
      .getQuests()
      .then(setQuests)
      .catch(() => setQuests([]));
  }, [profile.player.messagesSent, profile.player.giftsGiven, profile.player.divinationsDrawn, profile.player.realmVisits]);

  const handleClaimQuest = async (code: string) => {
    setClaimingCode(code);
    try {
      const res = await api.claimQuest(code);
      realmAudio.playReward();
      triggerAmbientBurst('#f2b25c', 22);
      onProfileChange(res.profile);
      const updated = await api.getQuests();
      setQuests(updated);
      onNotify(`Mission claimed: +${res.reward.coins} Ember · +${res.reward.shards} Shards · +${res.reward.xp} XP`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to claim quest right now.');
    } finally {
      setClaimingCode(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-4 sm:px-7 sm:py-5 space-y-5">
      {/* Main 2-Column Balanced Sanctuary Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.56fr)_minmax(340px,0.94fr)] gap-5 items-stretch">
        {/* Left: Featured Active Companion Cutout Stage */}
        <section
          aria-label="Featured companion stage"
          className="relative min-h-[490px] xl:min-h-[540px] overflow-hidden rounded-2xl border border-[#ffd9a0]/22 bg-[#121233] shadow-2xl flex flex-col justify-between"
        >
          {/* Stage Backdrop */}
          <div
            className="absolute inset-0 bg-cover bg-center opacity-55"
            style={{ backgroundImage: `url(${SANCTUARY_BG})` }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(96deg, rgba(13,12,34,0.22) 0%, rgba(16,13,38,0.48) 44%, rgba(14,12,34,0.94) 68%), linear-gradient(0deg, rgba(11,11,30,0.92) 0%, transparent 40%)'
            }}
          />
          <div
            className="pointer-events-none absolute left-[4%] top-[10%] h-80 w-80 rounded-full opacity-35"
            style={{ background: `radial-gradient(circle, ${companion.color} 0%, transparent 70%)` }}
          />

          {/* Top Stage Header */}
          <div className="relative z-10 flex items-center justify-between px-6 pt-5">
            <span className="font-display text-xs tracking-[0.2em] text-[#ffd9a0]">
              ACTIVE COMPANION · LEVEL {bondLevel}
            </span>
            <button
              type="button"
              onClick={() => {
                realmAudio.playClick();
                onNavigate('select');
              }}
              className="text-xs font-medium text-[#d8d2f4] underline-offset-4 hover:text-[#ffd9a0] hover:underline whitespace-nowrap"
            >
              Switch Companion
            </button>
          </div>

          {/* Left 50%: Full Transparent Companion Cutout */}
          <div className="pointer-events-none relative md:absolute md:left-0 md:bottom-0 md:top-12 md:w-[50%] flex items-end justify-center h-[310px] md:h-auto z-[2]">
            <CharacterCutout
              characterId={activeId}
              mood={companion.moodKey}
              className="h-full w-full"
              imgClassName="max-h-[310px] md:max-h-[490px]"
            />
          </div>

          {/* Right 50%: Companion Dossier, Affinity & Primary CTA */}
          <div className="relative z-10 mt-auto md:mt-0 md:ml-auto md:w-[50%] px-6 pb-6 pt-4 md:py-8 md:pr-7 flex flex-col justify-between gap-5">
            <div>
              <p className="text-xs tracking-[0.2em] text-[#e7b9c7]">{companion.jpTitle}</p>
              <h1 className="mt-1 font-display text-4xl sm:text-5xl font-bold text-[#fff1dc]">
                {companion.name}
              </h1>
              <p className="font-serif-realm text-lg italic text-[#e4bed0]">{companion.title}</p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#cfcbe6]">{companion.about}</p>

              {/* Clean Unboxed Traits */}
              <p className="mt-2.5 text-xs tracking-wide text-[#ffd9a0]/90">
                {companion.traits.join(' · ')}
              </p>

              {/* Affinity Meter */}
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#f6b3c8]">Bond Affinity</span>
                  <span className="tabular-nums text-[#e4e1fa]">
                    {affinity} / {MAX_AFFINITY}
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/12">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(4, Math.min(100, Math.round((affinity / MAX_AFFINITY) * 100)))}%`,
                      background: `linear-gradient(90deg, ${companion.color}, #ffd9a0)`
                    }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-[#b4afd4]">
                  {partnerUnlocked
                    ? 'Partner Realm unlocked — walk together under the moonlit shrine.'
                    : `Reach ${MAX_AFFINITY} affinity or acquire the Partner Realm Key for full sanctuary mode.`}
                </p>
              </div>
            </div>

            {/* Greeting & Primary CTA */}
            <div className="space-y-3.5">
              <div className="rounded-xl border border-[#ffd9a0]/20 bg-[#101232]/84 px-4 py-3">
                <p className="font-serif-realm text-base italic leading-snug text-[#f6edff]">
                  “{companion.intro}”
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  realmAudio.playClick();
                  onNavigate('chat', activeId);
                }}
                className="btn-frame w-full"
              >
                <MessageCircle className="h-4 w-4" />
                <span>TALK TO {companion.name.toUpperCase()}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Right Column: Clean 2-Card Stack (Traveler Progression + Priority Missions) */}
        <div className="flex flex-col gap-5">
          {/* Card 1: Traveler Progression & Daily Blessing Prompt */}
          <section className="rounded-2xl border border-[#ffd9a0]/18 bg-[#141538]/92 p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-[#fff1dc]">
                  {profile.player.display_name}
                </h2>
                <p className="text-xs text-[#b5b0d6]">Traveler Progression</p>
              </div>
              <span className="font-display text-lg font-bold text-[#ffd9a0] tabular-nums">
                LV. {xpInfo.level}
              </span>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-[#c8c4e4] tabular-nums">
                <span>Experience</span>
                <span>
                  {xpInfo.currentIntoLevel} / {xpInfo.requiredForNext} XP
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#d8895f] to-[#ffd9a0] transition-all duration-500"
                  style={{ width: `${xpInfo.percent}%` }}
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 divide-x divide-white/10 border-t border-white/10 pt-3.5 text-center tabular-nums">
              <div>
                <p className="font-display text-lg font-bold text-[#ffd9a0]">{profile.player.streak}</p>
                <p className="text-[11px] text-[#aba6cc]">Day Streak</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold text-[#f6b3c8]">{profile.player.messagesSent}</p>
                <p className="text-[11px] text-[#aba6cc]">Messages</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold text-[#b9a8ff]">{profile.player.giftsGiven}</p>
                <p className="text-[11px] text-[#aba6cc]">Gifts Given</p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
              <span className="text-[#cfcbe6]">
                {dailyAvailable ? 'Daily Lantern Blessing ready' : 'Daily Blessing claimed today'}
              </span>
              <button
                type="button"
                onClick={() => {
                  realmAudio.playClick();
                  onNavigate('hall', undefined, 'divination');
                }}
                className="font-semibold text-[#ffd9a0] hover:underline whitespace-nowrap"
              >
                {dailyAvailable ? 'Claim in Hall →' : 'Visit Shrine →'}
              </button>
            </div>
          </section>

          {/* Card 2: Priority Active Missions */}
          <section className="flex flex-1 flex-col rounded-2xl border border-[#ffd9a0]/18 bg-[#141538]/92 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[#fff1dc]">Active Missions</h2>
              <button
                type="button"
                onClick={() => {
                  realmAudio.playClick();
                  onNavigate('hall', undefined, 'quests');
                }}
                className="text-xs font-medium text-[#d6b6c7] hover:text-[#ffd9a0] hover:underline tabular-nums whitespace-nowrap"
              >
                {quests.filter((q) => q.claimed).length}/{quests.length} · View All
              </button>
            </div>

            <div className="mt-2.5 flex-1 divide-y divide-white/10">
              {quests.slice(0, 3).map((q) => {
                const pct = Math.min(100, Math.round((q.progress / q.goal) * 100));
                return (
                  <div key={q.code} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#f1ecff] truncate">{q.title}</p>
                        <p className="text-xs text-[#aea9cf] tabular-nums">
                          {q.progress}/{q.goal} · +{q.coins} ◈ · +{q.shards} ☾ · +{q.xp} XP
                        </p>
                      </div>
                      {q.claimed ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#8ee0b1] shrink-0">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Claimed</span>
                        </span>
                      ) : q.complete ? (
                        <button
                          type="button"
                          disabled={claimingCode === q.code}
                          onClick={() => handleClaimQuest(q.code)}
                          className="rounded-lg border border-[#f2b25c] bg-[#6e1226] px-3 py-1.5 text-xs font-semibold text-[#ffe9c9] transition hover:bg-[#8c1a33] shrink-0"
                        >
                          {claimingCode === q.code ? 'Claiming…' : 'Claim'}
                        </button>
                      ) : (
                        <span className="text-xs text-[#9c97bd] tabular-nums shrink-0">{pct}%</span>
                      )}
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#c8283c] to-[#f2b25c]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Bottom 4-Card Sanctuary Destinations Strip (Cleanly Above the Fold, Zero Duplication) */}
      <section aria-label="Sanctuary destinations">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              view: 'hall' as const,
              hallTab: 'divination' as HallTab,
              title: 'Lantern Divination',
              sub: 'Draw fortunes & earn daily gifts',
              icon: Sparkles
            },
            {
              view: 'hall' as const,
              hallTab: 'boutique' as HallTab,
              title: 'Moonlit Boutique',
              sub: 'Room themes, frames & gifts',
              icon: Compass
            },
            {
              view: 'select' as const,
              hallTab: undefined,
              title: 'Companion Pavilion',
              sub: 'Meet Kiana, Himeko, Ban Yue & Yuri',
              icon: Users
            },
            {
              view: 'partner' as const,
              hallTab: undefined,
              title: 'Partner Realm',
              sub: partnerUnlocked
                ? 'Shared shrine unlocked'
                : `Moonlit visit · ${affinity}/${MAX_AFFINITY} bond`,
              icon: Heart
            }
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.title}
                type="button"
                onClick={() => {
                  realmAudio.playClick();
                  onNavigate(card.view, undefined, card.hallTab);
                }}
                className="group flex items-center gap-3.5 rounded-2xl border border-[#ffd9a0]/16 bg-[#131538]/88 p-4 text-left transition hover:-translate-y-0.5 hover:border-[#f2b25c]/50 hover:bg-[#1c1a46]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#272052] text-[#ffd9a0]">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-sm font-semibold text-[#fff1dc]">
                    {card.title}
                  </span>
                  <span className="block text-xs text-[#aea9cf] truncate">{card.sub}</span>
                </span>
                <ArrowRight className="h-4 w-4 text-[#c8a6b8] transition-transform group-hover:translate-x-0.5 shrink-0" />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
