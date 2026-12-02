import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  CHARACTERS,
  CHAT_LEVELS,
  COMPANION_ORDER,
  SHOP_ITEMS,
  type CompanionId,
  type MoodKey
} from './src/game/data.ts';
import {
  DIVINATION_COST,
  MAX_AFFINITY,
  calculateGiftReward,
  calculateLevel,
  canClaimDaily,
  computeDailyReward,
  drawDivinationFortune,
  evaluateAchievements,
  evaluateQuests,
  getChatLevelStatus,
  validateLoginInput,
  validateRegistrationInput
} from './src/game/rules.ts';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const DATA_FILE = IS_PROD
  ? path.resolve(process.env.TMPDIR || '/tmp', 'crimson-realm-store.json')
  : path.resolve(process.cwd(), '.crimson-realm-store.json');

interface StoredMessage {
  id: string;
  role: 'user' | 'bot' | 'gift';
  text: string;
  actionCue?: string;
  mood?: MoodKey;
  suggestedReplies?: string[];
  giftName?: string;
  ts: number;
}

interface StoredAccount {
  id: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  isGuest: boolean;
  display_name: string;
  crest: string;
  activeCompanion: CompanionId;
  onboardingCompleted: boolean;
  xp: number;
  ember_coins: number;
  moon_shards: number;
  realm_crystals: number;
  streak: number;
  last_daily_claim: string | null;
  last_free_divination: string | null;
  messagesSent: number;
  giftsGiven: number;
  divinationsDrawn: number;
  realmVisits: number;
  affinity: Record<CompanionId, number>;
  chatLevels: Record<CompanionId, number>;
  owned: string[];
  equipped: {
    Room: string;
    Profile: string;
    Badge: string;
  };
  giftsInventory: Record<string, number>;
  claimedQuests: string[];
  chats: Record<CompanionId, StoredMessage[]>;
}

interface StoreData {
  accounts: Record<string, StoredAccount>;
  sessions: Record<string, string>; // token -> accountId
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  const actual = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function createAccountRecord(opts: {
  email: string;
  password: string;
  displayName: string;
  isGuest?: boolean;
  onboardingCompleted?: boolean;
  seededProgress?: boolean;
}): StoredAccount {
  const id = crypto.randomUUID();
  const salt = crypto.randomBytes(16).toString('hex');
  const seeded = Boolean(opts.seededProgress);
  return {
    id,
    email: opts.email.trim().toLowerCase(),
    passwordHash: hashPassword(opts.password, salt),
    passwordSalt: salt,
    isGuest: Boolean(opts.isGuest),
    display_name: opts.displayName.trim(),
    crest: 'sakura',
    activeCompanion: 'hisoka',
    onboardingCompleted: Boolean(opts.onboardingCompleted),
    xp: seeded ? 185 : 40,
    ember_coins: seeded ? 280 : 120,
    moon_shards: seeded ? 24 : 10,
    realm_crystals: seeded ? 4 : 2,
    streak: seeded ? 3 : 1,
    last_daily_claim: null,
    last_free_divination: null,
    messagesSent: seeded ? 2 : 0,
    giftsGiven: 0,
    divinationsDrawn: 0,
    realmVisits: 0,
    affinity: {
      hisoka: seeded ? 18 : 6,
      merry: seeded ? 12 : 4,
      hinata: seeded ? 9 : 4,
      yuri: seeded ? 7 : 4
    },
    chatLevels: {
      hisoka: 1,
      merry: 1,
      hinata: 1,
      yuri: 1
    },
    owned: seeded ? ['moonlit_theme'] : [],
    equipped: {
      Room: seeded ? 'moonlit_theme' : '',
      Profile: '',
      Badge: ''
    },
    giftsInventory: {
      gift_matcha: seeded ? 2 : 1,
      gift_crane: seeded ? 1 : 0,
      gift_hairpin: 0,
      gift_charm: 0
    },
    claimedQuests: [],
    chats: {
      hisoka: [],
      merry: [],
      hinata: [],
      yuri: []
    }
  };
}

function loadStore(): StoreData {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) as StoreData;
      if (parsed && parsed.accounts && parsed.sessions) {
        return parsed;
      }
    }
  } catch {
    // start fresh if store file is malformed
  }
  const demo = createAccountRecord({
    email: 'traveler@crimson.realm',
    password: 'lantern123',
    displayName: 'Akira',
    onboardingCompleted: true,
    seededProgress: true
  });
  const initial: StoreData = {
    accounts: { [demo.id]: demo },
    sessions: {}
  };
  saveStore(initial);
  return initial;
}

function saveStore(store: StoreData) {
  try {
    const tmp = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tmp, DATA_FILE);
  } catch {
    // non-fatal if disk write fails
  }
}

const store = loadStore();

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function getSessionTokenFromReq(req: Request): string | null {
  const headerToken = req.header('X-Session-Token');
  if (headerToken) return headerToken.trim();
  const cookies = parseCookies(req.headers.cookie);
  return cookies['cr_session'] || null;
}

function getAuthenticatedAccount(req: Request): StoredAccount | null {
  const token = getSessionTokenFromReq(req);
  if (!token) return null;
  const accountId = store.sessions[token];
  if (!accountId) return null;
  return store.accounts[accountId] || null;
}

function createSession(res: Response, accountId: string): string {
  const token = crypto.randomBytes(24).toString('hex');
  store.sessions[token] = accountId;
  saveStore(store);
  res.setHeader('Set-Cookie', `cr_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`);
  return token;
}

function getAccountStats(acc: StoredAccount) {
  const maxAffinity = Math.max(...COMPANION_ORDER.map((id) => acc.affinity[id] || 0));
  return {
    messagesSent: acc.messagesSent,
    giftsGiven: acc.giftsGiven,
    divinationsDrawn: acc.divinationsDrawn,
    realmVisits: acc.realmVisits,
    maxAffinity,
    onboardingCompleted: acc.onboardingCompleted,
    ownedCount: acc.owned.length,
    level: calculateLevel(acc.xp)
  };
}

function serializeProfile(acc: StoredAccount, sessionToken?: string) {
  const level = calculateLevel(acc.xp);
  return {
    authenticated: true,
    ...(sessionToken ? { sessionToken } : {}),
    player: {
      id: acc.id,
      email: acc.email,
      isGuest: acc.isGuest,
      display_name: acc.display_name,
      crest: acc.crest,
      activeCompanion: acc.activeCompanion,
      onboardingCompleted: acc.onboardingCompleted,
      level,
      xp: acc.xp,
      ember_coins: acc.ember_coins,
      moon_shards: acc.moon_shards,
      realm_crystals: acc.realm_crystals,
      streak: acc.streak,
      last_daily_claim: acc.last_daily_claim,
      last_free_divination: acc.last_free_divination,
      messagesSent: acc.messagesSent,
      giftsGiven: acc.giftsGiven,
      divinationsDrawn: acc.divinationsDrawn,
      realmVisits: acc.realmVisits
    },
    affinity: { ...acc.affinity },
    chatLevels: { ...acc.chatLevels },
    equipped: { ...acc.equipped },
    owned: [...acc.owned],
    giftsInventory: { ...acc.giftsInventory },
    hasSanctuaryPass: acc.owned.includes('sanctuary_pass')
  };
}

function isCompanionId(val: unknown): val is CompanionId {
  return typeof val === 'string' && (COMPANION_ORDER as string[]).includes(val);
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getErrorStatus(err: unknown): number {
  if (!err || typeof err !== 'object') return 502;
  const status = (err as { status?: number; code?: number }).status ?? (err as { code?: number }).code;
  if (typeof status === 'number' && status >= 400 && status <= 599) return status;
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('503') || msg.includes('UNAVAILABLE')) return 503;
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) return 429;
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED')) return 403;
  if (msg.includes('400') || msg.includes('API_KEY_INVALID')) return 400;
  return 502;
}

function isTransientGeminiError(err: unknown): boolean {
  const status = getErrorStatus(err);
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const msg = err instanceof Error ? err.message : String(err);
  return /high demand|unavailable|overloaded|timeout|timed out|ECONNRESET|fetch failed/i.test(msg);
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const status = getErrorStatus(err);
  const raw = err instanceof Error ? err.message : 'Unable to reach Gemini right now.';
  if (status === 503) {
    return {
      status: 503,
      message: 'The companion AI service is experiencing temporary high demand. Please tap Retry in a moment.'
    };
  }
  if (status === 429) {
    return {
      status: 429,
      message: 'Rate limit reached on the Gemini API. Please wait a few seconds and retry.'
    };
  }
  if (status === 403 || status === 400 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(raw)) {
    return {
      status: status === 400 ? 400 : 403,
      message: 'Please check your Gemini API key in Settings > Secrets and try again.'
    };
  }
  return { status: 502, message: 'Unable to reach your companion right now. Please tap Retry.' };
}

function parseCompanionJson(
  rawText: string
): {
  reply?: string;
  actionCue?: string;
  mood?: string;
  suggestedReplies?: string[];
  bondGain?: number;
} {
  const stripped = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(stripped);
  } catch {
    const start = stripped.indexOf('{');
    const end = stripped.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(stripped.slice(start, end + 1));
      } catch {
        // Fall through to plain-text reply extraction
      }
    }
    return { reply: stripped };
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

async function generateCompanionTurn(params: {
  companionId: CompanionId;
  travelerName: string;
  bondLevel: number;
  affinity: number;
  location: string;
  history: StoredMessage[];
  userText: string;
  giftContext?: { giftName: string; isFavorite: boolean };
}): Promise<{
  reply: string;
  actionCue: string;
  mood: MoodKey;
  suggestedReplies: string[];
  bondGain: number;
}> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('Gemini API key is not configured on the server.');
  }

  const char = CHARACTERS[params.companionId];
  const levelInfo = CHAT_LEVELS.find((l) => l.level === params.bondLevel) || CHAT_LEVELS[0];
  const recentTurns = params.history
    .slice(-10)
    .map((m) => `${m.role === 'user' ? params.travelerName : char.name}: ${m.text}`)
    .join('\n');

  const systemInstruction = [
    char.personaPrompt,
    `Current location in Crimson Realm: ${params.location}.`,
    `Traveler's name: ${params.travelerName}.`,
    `Bond Level: ${params.bondLevel} (${levelInfo.title}), Affinity: ${params.affinity}/${MAX_AFFINITY}.`,
    'Stay completely in character as an interactive anime RPG companion.',
    'Respond with JSON matching the schema: reply (2-4 engaging sentences addressed to the traveler), actionCue (short evocative physical stage direction like "smiles warmly beside the glowing lantern"), mood (one of calm, joyful, thoughtful, affectionate, playful, passionate, mysterious), suggestedReplies (array of 3 concise, interesting next player dialogue options, each 4-10 words), and bondGain (integer 1 to 3).'
  ].join('\n');

  const promptContent = params.giftContext
    ? `${recentTurns ? `Recent conversation:\n${recentTurns}\n\n` : ''}The traveler (${params.travelerName}) just gifted you "${params.giftContext.giftName}" (${params.giftContext.isFavorite ? 'which is your absolute favorite treasure!' : 'a thoughtful lantern-market token'}). React warmly in character and offer 3 natural follow-up dialogue choices.`
    : `${recentTurns ? `Recent conversation:\n${recentTurns}\n\n` : ''}${params.travelerName}: ${params.userText}`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      reply: { type: Type.STRING, description: 'In-character spoken dialogue reply (2-4 sentences).' },
      actionCue: { type: Type.STRING, description: 'Brief sensory stage action (5-12 words, no asterisks).' },
      mood: {
        type: Type.STRING,
        description: 'One of: calm, joyful, thoughtful, affectionate, playful, passionate, mysterious'
      },
      suggestedReplies: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'Exactly 3 engaging clickable next dialogue options for the player.'
      },
      bondGain: {
        type: Type.INTEGER,
        description: 'Bond points earned this turn (1 to 3).'
      }
    },
    required: ['reply', 'actionCue', 'mood', 'suggestedReplies', 'bondGain']
  };

  // Primary free-tier Gemini 4 model with bounded timeout, failing over cleanly to fast free-tier Gemini 3.1 Flash Lite on 503/timeout
  const attempts: Array<{ model: string; useLowThinking: boolean; timeoutMs: number; backoffMs: number }> = [
    { model: 'gemini-4-hydrogen', useLowThinking: true, timeoutMs: 6000, backoffMs: 250 },
    { model: 'gemini-3.1-flash-lite', useLowThinking: false, timeoutMs: 10000, backoffMs: 400 },
    { model: 'gemini-3.1-flash-lite', useLowThinking: false, timeoutMs: 12000, backoffMs: 0 }
  ];

  let rawText = '';
  let lastError: unknown = null;

  for (let i = 0; i < attempts.length; i += 1) {
    const attempt = attempts[i];
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: attempt.model,
          contents: promptContent,
          config: {
            systemInstruction,
            ...(attempt.useLowThinking ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
            responseMimeType: 'application/json',
            responseSchema
          }
        }),
        attempt.timeoutMs,
        attempt.model
      );
      rawText = (response.text ?? '').trim();
      if (rawText) break;
      lastError = new Error('The companion response returned empty.');
    } catch (err) {
      lastError = err;
      if (!isTransientGeminiError(err)) {
        throw err;
      }
      if (attempt.backoffMs > 0) {
        await sleep(attempt.backoffMs);
      }
    }
  }

  if (!rawText) {
    throw lastError || new Error('The companion response returned empty.');
  }

  const parsed = parseCompanionJson(rawText);

  const allowedMoods: MoodKey[] = [
    'calm',
    'joyful',
    'thoughtful',
    'affectionate',
    'playful',
    'passionate',
    'mysterious'
  ];
  const mood: MoodKey = allowedMoods.includes(parsed.mood as MoodKey)
    ? (parsed.mood as MoodKey)
    : char.moodKey;

  const suggestions = Array.isArray(parsed.suggestedReplies)
    ? parsed.suggestedReplies.filter((s) => typeof s === 'string' && s.trim().length > 0).slice(0, 3)
    : char.starterPrompts;

  return {
    reply: (parsed.reply || '').trim() || char.intro,
    actionCue:
      (parsed.actionCue || '').replace(/^\*+|\*+$/g, '').trim() ||
      'watches the lantern light dance across the blossoms',
    mood,
    suggestedReplies: suggestions.length ? suggestions : char.starterPrompts,
    bondGain: Math.max(1, Math.min(3, Math.round(parsed.bondGain || 2)))
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // ---------- AUTH ROUTES ----------
  app.get('/api/auth/me', (req, res) => {
    const acc = getAuthenticatedAccount(req);
    if (!acc) {
      res.json({ authenticated: false });
      return;
    }
    res.json({ authenticated: true, profile: serializeProfile(acc) });
  });

  app.post('/api/auth/register', (req, res) => {
    const { displayName, email, password } = req.body || {};
    const check = validateRegistrationInput({ displayName, email, password });
    if (!check.ok) {
      res.status(400).json({ error: check.error });
      return;
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = Object.values(store.accounts).find((a) => a.email === normalizedEmail);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists. Try signing in instead.' });
      return;
    }
    const acc = createAccountRecord({
      email: normalizedEmail,
      password: String(password),
      displayName: String(displayName),
      isGuest: false,
      onboardingCompleted: false
    });
    store.accounts[acc.id] = acc;
    const token = createSession(res, acc.id);
    res.status(201).json(serializeProfile(acc, token));
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body || {};
    const check = validateLoginInput({ email, password });
    if (!check.ok) {
      res.status(400).json({ error: check.error });
      return;
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const acc = Object.values(store.accounts).find((a) => a.email === normalizedEmail && !a.isGuest);
    if (!acc || !verifyPassword(String(password), acc.passwordSalt, acc.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password. Try traveler@crimson.realm / lantern123 or create a new account.' });
      return;
    }
    const token = createSession(res, acc.id);
    res.json(serializeProfile(acc, token));
  });

  app.post('/api/auth/guest', (req, res) => {
    const autostart = Boolean(req.body?.autostart);
    const existing = getAuthenticatedAccount(req);
    if (existing && (!autostart || existing.onboardingCompleted)) {
      const token = getSessionTokenFromReq(req) || createSession(res, existing.id);
      res.json(serializeProfile(existing, token));
      return;
    }
    const guest = createAccountRecord({
      email: `guest-${crypto.randomBytes(4).toString('hex')}@crimson.realm`,
      password: crypto.randomBytes(12).toString('hex'),
      displayName: 'Wandering Traveler',
      isGuest: true,
      onboardingCompleted: autostart,
      seededProgress: autostart
    });
    store.accounts[guest.id] = guest;
    const token = createSession(res, guest.id);
    res.status(201).json(serializeProfile(guest, token));
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = getSessionTokenFromReq(req);
    if (token && store.sessions[token]) {
      delete store.sessions[token];
      saveStore(store);
    }
    res.setHeader('Set-Cookie', 'cr_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
    res.json({ ok: true });
  });

  // Require auth middleware helper
  function requireAccount(req: Request, res: Response): StoredAccount | null {
    const acc = getAuthenticatedAccount(req);
    if (!acc) {
      res.status(401).json({ error: 'Please sign in at the lantern gate first.' });
      return null;
    }
    return acc;
  }

  // ---------- PROFILE & ONBOARDING ----------
  app.get('/api/profile', (req, res) => {
    const acc = requireAccount(req, res);
    if (!acc) return;
    res.json(serializeProfile(acc));
  });

  app.post('/api/onboarding/complete', (req, res) => {
    const acc = requireAccount(req, res);
    if (!acc) return;
    const { displayName, crest, activeCompanion } = req.body || {};
    const trimmedName = String(displayName || '').trim();
    if (trimmedName.length >= 2 && trimmedName.length <= 28) {
      acc.display_name = trimmedName;
    }
    if (typeof crest === 'string' && crest.trim()) {
      acc.crest = crest.trim();
    }
    if (isCompanionId(activeCompanion)) {
      acc.activeCompanion = activeCompanion;
    }

    const firstTime = !acc.onboardingCompleted;
    acc.onboardingCompleted = true;
    const welcomeGift = { coins: 150, shards: 20, crystals: 3, bond: 10 };
    if (firstTime) {
      acc.ember_coins += welcomeGift.coins;
      acc.moon_shards += welcomeGift.shards;
      acc.realm_crystals += welcomeGift.crystals;
      acc.xp += 80;
      acc.affinity[acc.activeCompanion] = Math.min(
        MAX_AFFINITY,
        (acc.affinity[acc.activeCompanion] || 0) + welcomeGift.bond
      );
      acc.giftsInventory.gift_matcha = (acc.giftsInventory.gift_matcha || 0) + 1;
    }
    saveStore(store);
    res.json({ profile: serializeProfile(acc), welcomeGift });
  });

  app.post('/api/profile/companion', (req, res) => {
    const acc = requireAccount(req, res);
    if (!acc) return;
    const companion = req.body?.companion;
    if (!isCompanionId(companion)) {
      res.status(400).json({ error: 'Unknown companion.' });
      return;
    }
    acc.activeCompanion = companion;
    saveStore(store);
    res.json({ profile: serializeProfile(acc) });
  });

  // ---------- DAILY BLESSING ----------
  app.post('/api/daily/claim', (req, res) => {
    const acc = requireAccount(req, res);
    if (!acc) return;
    const today = new Date().toISOString().slice(0, 10);
    if (!canClaimDaily(acc.last_daily_claim, today)) {
      res.status(400).json({ error: 'Today’s lantern blessing has already been claimed.' });
      return;
    }
    const reward = computeDailyReward(acc.streak);
    acc.streak = reward.newStreak;
    acc.last_daily_claim = today;
    acc.ember_coins += reward.coins;
    acc.moon_shards += reward.shards;
    acc.realm_crystals += reward.crystals;
    acc.xp += reward.xp;
    saveStore(store);
    res.json({
      profile: serializeProfile(acc),
      reward: { ...reward, streak: reward.newStreak }
    });
  });

  // ---------- QUESTS ----------
  app.get('/api/quests', (req, res) => {
    const acc = requireAccount(req, res);
    if (!acc) return;
    res.json(evaluateQuests(getAccountStats(acc), acc.claimedQuests));
  });

  app.post('/api/quests/:code/claim', (req, res) => {
    const acc = requireAccount(req, res);
    if (!acc) return;
    const quests = evaluateQuests(getAccountStats(acc), acc.claimedQuests);
    const quest = quests.find((q) => q.code === req.params.code);
    if (!quest) {
      res.status(404).json({ error: 'Quest not found.' });
      return;
    }
    if (quest.claimed) {
      res.status(400).json({ error: 'Quest reward already claimed.' });
      return;
    }
    if (!quest.complete) {
      res.status(400).json({ error: 'Complete the quest objective first.' });
      return;
    }
    acc.claimedQuests.push(quest.code);
    acc.ember_coins += quest.coins;
    acc.moon_shards += quest.shards;
    acc.realm_crystals += quest.crystals;
    acc.xp += quest.xp;
    saveStore(store);
    res.json({
      profile: serializeProfile(acc),
      reward: { coins: quest.coins, shards: quest.shards, crystals: quest.crystals, xp: quest.xp }
    });
  });

  // ---------- SHOP & INVENTORY ----------
  app.get('/api/shop', (req, res) => {
    const acc = requireAccount(req, res);
    if (!acc) return;
    const items = SHOP_ITEMS.map((item) => {
      const quantity = item.consumable ? acc.giftsInventory[item.code] || 0 : 0;
      const owned = item.consumable ? quantity > 0 : acc.owned.includes(item.code);
      const equipped =
        (item.category === 'Room' && acc.equipped.Room === item.code) ||
        (item.category === 'Profile' && acc.equipped.Profile === item.code) ||
        (item.category === 'Badge' && acc.equipped.Badge === item.code);
      return { ...item, owned, equipped, quantity };
    });
    res.json(items);
  });

  app.post('/api/shop/:code/buy', (req, res) => {
    const acc = requireAccount(req, res);
    if (!acc) return;
    const item = SHOP_ITEMS.find((x) => x.code === req.params.code);
    if (!item) {
      res.status(404).json({ error: 'Boutique item not found.' });
      return;
    }
    if (!item.consumable && acc.owned.includes(item.code)) {
      res.status(400).json({ error: 'You already own this treasure.' });
      return;
    }
    if (item.currency === 'coins') {
      if (acc.ember_coins < item.price) {
        res.status(400).json({ error: `Requires ${item.price} Ember Coins.` });
        return;
      }
      acc.ember_coins -= item.price;
    } else {
      if (acc.realm_crystals < item.price) {
        res.status(400).json({ error: `Requires ${item.price} Realm Crystals.` });
        return;
      }
      acc.realm_crystals -= item.price;
    }

    if (item.consumable) {
      acc.giftsInventory[item.code] = (acc.giftsInventory[item.code] || 0) + 1;
    } else {
      acc.owned.push(item.code);
      if (item.category === 'Room') acc.equipped.Room = item.code;
      if (item.category === 'Profile') acc.equipped.Profile = item.code;
      if (item.category === 'Badge') acc.equipped.Badge = item.code;
    }
    acc.xp += 15;
    saveStore(store);
    res.json({
      profile: serializeProfile(acc),
      item: {
        ...item,
        owned: true,
        equipped:
          acc.equipped.Room === item.code ||
          acc.equipped.Profile === item.code ||
          acc.equipped.Badge === item.code,
        quantity: item.consumable ? acc.giftsInventory[item.code] || 0 : 1
      }
    });
  });

  app.post('/api/inventory/:code/equip', (req, res) => {
    const acc = requireAccount(req, res);
    if (!acc) return;
    const item = SHOP_ITEMS.find((x) => x.code === req.params.code);
    if (!item || item.consumable || !acc.owned.includes(item.code)) {
      res.status(400).json({ error: 'Item cannot be equipped.' });
      return;
    }
    if (item.category === 'Room') {
      acc.equipped.Room = acc.equipped.Room === item.code ? '' : item.code;
    } else if (item.category === 'Profile') {
      acc.equipped.Profile = acc.equipped.Profile === item.code ? '' : item.code;
    } else if (item.category === 'Badge') {
      acc.equipped.Badge = acc.equipped.Badge === item.code ? '' : item.code;
    }
    saveStore(store);
    res.json({ profile: serializeProfile(acc) });
  });

  // ---------- TRAVELER HALL: LANTERN DIVINATION ----------
  app.post('/api/divination/draw', (req, res) => {
    const acc = requireAccount(req, res);
    if (!acc) return;
    const lanternIndex = Number(req.body?.lanternIndex ?? 0);
    const today = new Date().toISOString().slice(0, 10);
    const wasFree = canClaimDaily(acc.last_free_divination, today);
    const costPaid = wasFree ? 0 : DIVINATION_COST;

    if (!wasFree) {
      if (acc.ember_coins < DIVINATION_COST) {
        res.status(400).json({ error: `Need ${DIVINATION_COST} Ember Coins for another lantern draw.` });
        return;
      }
      acc.ember_coins -= DIVINATION_COST;
    } else {
      acc.last_free_divination = today;
    }

    const fortune = drawDivinationFortune(Math.random(), lanternIndex);
    acc.ember_coins += fortune.coins;
    acc.moon_shards += fortune.shards;
    acc.realm_crystals += fortune.crystals;
    acc.xp += fortune.xp;
    acc.divinationsDrawn += 1;
    if (fortune.bonusGift) {
      acc.giftsInventory[fortune.bonusGift] = (acc.giftsInventory[fortune.bonusGift] || 0) + 1;
    }
    saveStore(store);
    res.json({
      profile: serializeProfile(acc),
      fortune,
      wasFree,
      costPaid
    });
  });

  // ---------- ACHIEVEMENTS ----------
  app.get('/api/achievements', (req, res) => {
    const acc = requireAccount(req, res);
    if (!acc) return;
    res.json(evaluateAchievements(getAccountStats(acc)));
  });

  // ---------- CHAT HISTORY & BOND LEVELS ----------
  app.get('/api/chat/history/:id', (req, res) => {
    const acc = requireAccount(req, res);
    if (!acc) return;
    const id = req.params.id;
    if (!isCompanionId(id)) {
      res.status(400).json({ error: 'Unknown companion.' });
      return;
    }
    res.json(acc.chats[id] || []);
  });

  app.delete('/api/chat/history/:id', (req, res) => {
    const acc = requireAccount(req, res);
    if (!acc) return;
    const id = req.params.id;
    if (!isCompanionId(id)) {
      res.status(400).json({ error: 'Unknown companion.' });
      return;
    }
    acc.chats[id] = [];
    saveStore(store);
    res.json({ ok: true });
  });

  app.get('/api/chat/levels/:id', (req, res) => {
    const acc = requireAccount(req, res);
    if (!acc) return;
    const id = req.params.id;
    if (!isCompanionId(id)) {
      res.status(400).json({ error: 'Unknown companion.' });
      return;
    }
    res.json(getChatLevelStatus(acc.chatLevels[id] || 1, acc.affinity[id] || 0, acc.moon_shards, acc.realm_crystals));
  });

  app.post('/api/chat/levels/:id/unlock', (req, res) => {
    const acc = requireAccount(req, res);
    if (!acc) return;
    const id = req.params.id;
    if (!isCompanionId(id)) {
      res.status(400).json({ error: 'Unknown companion.' });
      return;
    }
    const status = getChatLevelStatus(
      acc.chatLevels[id] || 1,
      acc.affinity[id] || 0,
      acc.moon_shards,
      acc.realm_crystals
    );
    const next = status.levels.find((l) => l.level === status.current + 1);
    if (!next) {
      res.status(400).json({ error: 'Maximum bond level already unlocked.' });
      return;
    }
    if (!next.canUnlock) {
      res.status(400).json({
        error: `Requires ${next.affinity} affinity, ${next.shards} Moon Shards, and ${next.gems} Realm Crystals.`
      });
      return;
    }
    acc.moon_shards -= next.shards;
    acc.realm_crystals -= next.gems;
    acc.chatLevels[id] = next.level;
    acc.xp += 100;
    saveStore(store);
    res.json({ profile: serializeProfile(acc), level: next.level, title: next.title });
  });

  // ---------- INTERACTIVE GEMINI CHAT ----------
  app.post('/api/chat', async (req, res) => {
    const acc = requireAccount(req, res);
    if (!acc) return;
    const { character, message, location } = req.body || {};
    if (!isCompanionId(character)) {
      res.status(400).json({ error: 'Select a valid companion.' });
      return;
    }
    const cleanMessage = String(message || '').trim();
    if (!cleanMessage || cleanMessage.length > 600) {
      res.status(400).json({ error: 'Message must be between 1 and 600 characters.' });
      return;
    }

    const history = acc.chats[character] || [];
    try {
      const aiTurn = await generateCompanionTurn({
        companionId: character,
        travelerName: acc.display_name,
        bondLevel: acc.chatLevels[character] || 1,
        affinity: acc.affinity[character] || 0,
        location: typeof location === 'string' && location.trim() ? location.trim() : 'Lantern Sanctuary',
        history,
        userText: cleanMessage
      });

      const now = Date.now();
      history.push({ id: crypto.randomUUID(), role: 'user', text: cleanMessage, ts: now });
      history.push({
        id: crypto.randomUUID(),
        role: 'bot',
        text: aiTurn.reply,
        actionCue: aiTurn.actionCue,
        mood: aiTurn.mood,
        suggestedReplies: aiTurn.suggestedReplies,
        ts: now + 1
      });
      acc.chats[character] = history.slice(-80);
      acc.activeCompanion = character;
      acc.messagesSent += 1;

      const bonusXp = (acc.chatLevels[character] || 1) >= 2 ? 12 : 0;
      const reward = {
        coins: 18,
        shards: 2,
        crystals: acc.messagesSent % 5 === 0 ? 1 : 0,
        xp: 28 + bonusXp,
        bond: aiTurn.bondGain
      };
      acc.ember_coins += reward.coins;
      acc.moon_shards += reward.shards;
      acc.realm_crystals += reward.crystals;
      acc.xp += reward.xp;
      acc.affinity[character] = Math.min(MAX_AFFINITY, (acc.affinity[character] || 0) + reward.bond);
      saveStore(store);

      res.json({
        reply: aiTurn.reply,
        actionCue: aiTurn.actionCue,
        mood: aiTurn.mood,
        suggestedReplies: aiTurn.suggestedReplies,
        reward,
        profile: serializeProfile(acc)
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // ---------- GIVE GIFT TO COMPANION ----------
  app.post('/api/gifts/give', async (req, res) => {
    const acc = requireAccount(req, res);
    if (!acc) return;
    const { character, giftCode, location } = req.body || {};
    if (!isCompanionId(character)) {
      res.status(400).json({ error: 'Select a valid companion.' });
      return;
    }
    const reward = calculateGiftReward(character, String(giftCode || ''));
    if (!reward.valid) {
      res.status(400).json({ error: 'Unknown gift item.' });
      return;
    }
    const count = acc.giftsInventory[giftCode] || 0;
    if (count <= 0) {
      res.status(400).json({ error: `You have no ${reward.giftName} in your satchel. Visit the Moonlit Boutique to acquire one.` });
      return;
    }

    acc.giftsInventory[giftCode] = count - 1;
    acc.giftsGiven += 1;
    acc.affinity[character] = Math.min(MAX_AFFINITY, (acc.affinity[character] || 0) + reward.bondGain);
    acc.xp += reward.xpGain;
    acc.moon_shards += reward.isFavorite ? 5 : 3;

    const history = acc.chats[character] || [];
    const now = Date.now();
    history.push({
      id: crypto.randomUUID(),
      role: 'gift',
      text: `Presented ${reward.giftName}${reward.isFavorite ? ' (Favorite!)' : ''}`,
      giftName: reward.giftName,
      ts: now
    });

    let reply = reward.isFavorite
      ? `You remembered how much I treasure ${reward.giftName}! I will keep this close whenever the lanterns are lit.`
      : `Thank you for the ${reward.giftName}, ${acc.display_name}. It feels even warmer coming from you.`;
    let actionCue = reward.isFavorite
      ? 'eyes brighten as she holds the treasured gift close'
      : 'accepts your offering with a gentle smile';
    let mood: MoodKey = reward.isFavorite ? 'affectionate' : 'joyful';
    let suggestedReplies = CHARACTERS[character].starterPrompts;

    try {
      const aiTurn = await generateCompanionTurn({
        companionId: character,
        travelerName: acc.display_name,
        bondLevel: acc.chatLevels[character] || 1,
        affinity: acc.affinity[character] || 0,
        location: typeof location === 'string' && location.trim() ? location.trim() : 'Lantern Sanctuary',
        history,
        userText: `Gives ${reward.giftName}`,
        giftContext: { giftName: reward.giftName, isFavorite: reward.isFavorite }
      });
      reply = aiTurn.reply;
      actionCue = aiTurn.actionCue;
      mood = aiTurn.mood;
      suggestedReplies = aiTurn.suggestedReplies;
    } catch {
      // Keep the gift transaction successful even if Gemini is momentarily unreachable
    }

    history.push({
      id: crypto.randomUUID(),
      role: 'bot',
      text: reply,
      actionCue,
      mood,
      suggestedReplies,
      ts: now + 1
    });
    acc.chats[character] = history.slice(-80);
    saveStore(store);

    res.json({
      reply,
      actionCue,
      mood,
      suggestedReplies,
      isFavorite: reward.isFavorite,
      giftName: reward.giftName,
      bondGain: reward.bondGain,
      xpGain: reward.xpGain,
      profile: serializeProfile(acc)
    });
  });

  // ---------- PARTNER REALM INTERACTIONS ----------
  app.post('/api/partner-realm/action', (req, res) => {
    const acc = requireAccount(req, res);
    if (!acc) return;
    const action = req.body?.action === 'lantern' ? 'lantern' : 'walk';
    const location = String(req.body?.location || 'Moonlit Shrine');
    const character: CompanionId = isCompanionId(req.body?.character) ? req.body.character : acc.activeCompanion;

    const reward =
      action === 'lantern'
        ? { coins: 22, shards: 4, xp: 35, bond: 3 }
        : { coins: 15, shards: 3, xp: 25, bond: 2 };

    acc.realmVisits += 1;
    acc.ember_coins += reward.coins;
    acc.moon_shards += reward.shards;
    acc.xp += reward.xp;
    acc.affinity[character] = Math.min(MAX_AFFINITY, (acc.affinity[character] || 0) + reward.bond);
    saveStore(store);

    const charName = CHARACTERS[character].name;
    const message =
      action === 'lantern'
        ? `You and ${charName} release a glowing sky lantern over ${location}, watching it drift toward the silver moon.`
        : `You walk quietly beside ${charName} through ${location} as sakura petals settle across the water.`;

    res.json({ message, reward, profile: serializeProfile(acc) });
  });

  // ---------- VITE / STATIC SERVING ----------
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Crimson Realm server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
