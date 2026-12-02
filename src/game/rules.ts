import {
  ACHIEVEMENT_DEFINITIONS,
  CHARACTERS,
  CHAT_LEVELS,
  OMIKUJI_POOL,
  QUEST_DEFINITIONS,
  SHOP_ITEMS,
  type CompanionId,
  type DivinationOutcome
} from './data.ts';

export const XP_PER_LEVEL = 250;
export const MAX_AFFINITY = 99;
export const DIVINATION_COST = 25;

export function calculateLevel(xp: number): number {
  const safeXp = Math.max(0, Math.floor(xp || 0));
  return Math.floor(safeXp / XP_PER_LEVEL) + 1;
}

export function getXpProgress(xp: number): {
  level: number;
  currentIntoLevel: number;
  requiredForNext: number;
  percent: number;
} {
  const safeXp = Math.max(0, Math.floor(xp || 0));
  const level = calculateLevel(safeXp);
  const currentIntoLevel = safeXp % XP_PER_LEVEL;
  const percent = Math.max(2, Math.min(100, Math.round((currentIntoLevel / XP_PER_LEVEL) * 100)));
  return {
    level,
    currentIntoLevel,
    requiredForNext: XP_PER_LEVEL,
    percent
  };
}

export function getChatLevelStatus(
  currentLevel: number,
  affinity: number,
  shards: number,
  gems: number
) {
  const normalizedCurrent = Math.max(1, Math.min(CHAT_LEVELS.length, currentLevel || 1));
  return {
    current: normalizedCurrent,
    levels: CHAT_LEVELS.map((lvl) => ({
      ...lvl,
      unlocked: lvl.level <= normalizedCurrent,
      canUnlock:
        lvl.level === normalizedCurrent + 1 &&
        affinity >= lvl.affinity &&
        shards >= lvl.shards &&
        gems >= lvl.gems
    }))
  };
}

export function calculateGiftReward(characterId: CompanionId, giftCode: string): {
  valid: boolean;
  isFavorite: boolean;
  bondGain: number;
  xpGain: number;
  giftName: string;
} {
  const gift = SHOP_ITEMS.find((item) => item.code === giftCode && item.category === 'Gift');
  const character = CHARACTERS[characterId];
  if (!gift || !character) {
    return { valid: false, isFavorite: false, bondGain: 0, xpGain: 0, giftName: '' };
  }
  const isFavorite = character.favoriteGift === gift.code;
  const baseBond = gift.bondBoost ?? 8;
  const baseXp = gift.xpBoost ?? 25;
  return {
    valid: true,
    isFavorite,
    bondGain: isFavorite ? Math.round(baseBond * 1.5) : baseBond,
    xpGain: isFavorite ? Math.round(baseXp * 1.4) : baseXp,
    giftName: gift.name
  };
}

export interface PlayerStatsSnapshot {
  messagesSent: number;
  giftsGiven: number;
  divinationsDrawn: number;
  realmVisits: number;
  maxAffinity: number;
  onboardingCompleted: boolean;
  ownedCount: number;
  level: number;
}

export function evaluateQuests(stats: PlayerStatsSnapshot, claimedCodes: string[]) {
  const claimedSet = new Set(claimedCodes);
  return QUEST_DEFINITIONS.map((quest) => {
    const rawValue = stats[quest.metric] ?? 0;
    const progress = Math.min(quest.goal, Math.max(0, rawValue));
    const claimed = claimedSet.has(quest.code);
    const complete = progress >= quest.goal;
    return {
      ...quest,
      progress,
      complete,
      claimed
    };
  });
}

export function evaluateAchievements(stats: PlayerStatsSnapshot) {
  return ACHIEVEMENT_DEFINITIONS.map((ach) => ({
    code: ach.code,
    icon: ach.icon,
    title: ach.title,
    desc: ach.desc,
    unlocked: ach.check(stats)
  }));
}

export function canClaimDaily(lastDailyClaim: string | null | undefined, todayIso: string): boolean {
  if (!lastDailyClaim) return true;
  return String(lastDailyClaim).slice(0, 10) !== todayIso.slice(0, 10);
}

export function computeDailyReward(previousStreak: number): {
  newStreak: number;
  coins: number;
  shards: number;
  crystals: number;
  xp: number;
} {
  const newStreak = Math.max(1, (previousStreak || 0) + 1);
  const streakBonus = Math.min(newStreak - 1, 7) * 15;
  return {
    newStreak,
    coins: 100 + streakBonus,
    shards: 8 + Math.min(newStreak, 5),
    crystals: 1,
    xp: 60 + Math.min(newStreak, 7) * 10
  };
}

export function drawDivinationFortune(randomZeroToOne: number, lanternIndex: number): DivinationOutcome {
  const clamped = Math.max(0, Math.min(0.9999, randomZeroToOne));
  const offset = ((lanternIndex % 3) * 0.05) % 0.15;
  const roll = (clamped + offset) % 1;
  if (roll < 0.18) return OMIKUJI_POOL[0];
  if (roll < 0.50) return OMIKUJI_POOL[1];
  if (roll < 0.80) return OMIKUJI_POOL[2];
  return OMIKUJI_POOL[3];
}

export function validateRegistrationInput(input: {
  email: string;
  password: string;
  displayName: string;
}): { ok: boolean; error?: string } {
  const email = (input.email || '').trim().toLowerCase();
  const displayName = (input.displayName || '').trim();
  const password = input.password || '';

  if (!displayName || displayName.length < 2) {
    return { ok: false, error: 'Enter a traveler name of at least 2 characters.' };
  }
  if (displayName.length > 28) {
    return { ok: false, error: 'Traveler name must be 28 characters or fewer.' };
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Enter a valid email address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters long.' };
  }
  return { ok: true };
}

export function validateLoginInput(input: {
  email: string;
  password: string;
}): { ok: boolean; error?: string } {
  const email = (input.email || '').trim().toLowerCase();
  const password = input.password || '';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Enter a valid email address.' };
  }
  if (!password) {
    return { ok: false, error: 'Enter your password to cross the lantern gate.' };
  }
  return { ok: true };
}
