import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateGiftReward,
  calculateLevel,
  canClaimDaily,
  computeDailyReward,
  drawDivinationFortune,
  evaluateAchievements,
  evaluateQuests,
  getChatLevelStatus,
  getXpProgress,
  validateLoginInput,
  validateRegistrationInput
} from './rules';

test('level and XP progress compute cleanly', () => {
  assert.equal(calculateLevel(0), 1);
  assert.equal(calculateLevel(249), 1);
  assert.equal(calculateLevel(250), 2);
  assert.equal(calculateLevel(600), 3);

  const progress = getXpProgress(375);
  assert.equal(progress.level, 2);
  assert.equal(progress.currentIntoLevel, 125);
  assert.equal(progress.percent, 50);
});

test('chat level unlock rules check affinity, shards, and gems', () => {
  const locked = getChatLevelStatus(1, 8, 5, 0);
  assert.equal(locked.levels[1].canUnlock, false);

  const ready = getChatLevelStatus(1, 10, 5, 0);
  assert.equal(ready.levels[1].canUnlock, true);
  assert.equal(ready.levels[2].canUnlock, false);
});

test('favorite gifts award 1.5x bond multiplier', () => {
  const fav = calculateGiftReward('hisoka', 'gift_crane');
  assert.equal(fav.valid, true);
  assert.equal(fav.isFavorite, true);
  assert.equal(fav.bondGain, 18);

  const normal = calculateGiftReward('merry', 'gift_crane');
  assert.equal(normal.valid, true);
  assert.equal(normal.isFavorite, false);
  assert.equal(normal.bondGain, 12);
});

test('daily reward claim checks ISO date and scales streak bonus', () => {
  assert.equal(canClaimDaily(null, '2026-12-02'), true);
  assert.equal(canClaimDaily('2026-12-01', '2026-12-02'), true);
  assert.equal(canClaimDaily('2026-12-02', '2026-12-02'), false);

  const day1 = computeDailyReward(0);
  assert.equal(day1.newStreak, 1);
  assert.equal(day1.coins, 100);

  const day4 = computeDailyReward(3);
  assert.equal(day4.newStreak, 4);
  assert.equal(day4.coins, 145);
});

test('quests and achievements evaluate player stats accurately', () => {
  const stats = {
    messagesSent: 5,
    giftsGiven: 2,
    divinationsDrawn: 1,
    realmVisits: 1,
    maxAffinity: 30,
    onboardingCompleted: true,
    ownedCount: 2,
    level: 2
  };
  const quests = evaluateQuests(stats, ['first_whispers']);
  const firstWhispers = quests.find((q) => q.code === 'first_whispers');
  const tokenOfWarmth = quests.find((q) => q.code === 'token_of_warmth');
  assert.equal(firstWhispers?.claimed, true);
  assert.equal(tokenOfWarmth?.complete, true);
  assert.equal(tokenOfWarmth?.claimed, false);

  const achievements = evaluateAchievements(stats);
  assert.equal(achievements.find((a) => a.code === 'gate_crossed')?.unlocked, true);
  assert.equal(achievements.find((a) => a.code === 'lantern_confidant')?.unlocked, true);
  assert.equal(achievements.find((a) => a.code === 'generous_heart')?.unlocked, true);
  assert.equal(achievements.find((a) => a.code === 'soulbound_star')?.unlocked, false);
});

test('divination fortune draw produces valid tiered outcomes', () => {
  const great = drawDivinationFortune(0.05, 0);
  assert.equal(great.rank, 'Great Blessing');
  assert.equal(great.crystals, 1);

  const quiet = drawDivinationFortune(0.85, 0);
  assert.equal(quiet.rank, 'Quiet Charm');
  assert.equal(quiet.coins, 45);
});

test('auth validation rejects invalid inputs and accepts valid credentials', () => {
  assert.equal(validateRegistrationInput({ displayName: 'A', email: 'test@example.com', password: 'password123' }).ok, false);
  assert.equal(validateRegistrationInput({ displayName: 'Sora', email: 'not-an-email', password: 'password123' }).ok, false);
  assert.equal(validateRegistrationInput({ displayName: 'Sora', email: 'sora@realm.jp', password: '123' }).ok, false);
  assert.equal(validateRegistrationInput({ displayName: 'Sora', email: 'sora@realm.jp', password: 'lantern123' }).ok, true);

  assert.equal(validateLoginInput({ email: '', password: '' }).ok, false);
  assert.equal(validateLoginInput({ email: 'sora@realm.jp', password: '' }).ok, false);
  assert.equal(validateLoginInput({ email: 'sora@realm.jp', password: 'lantern123' }).ok, true);
});
