import type { CompanionId, DivinationOutcome, MoodKey } from './data';

export interface PlayerRecord {
  id: string;
  email: string;
  isGuest: boolean;
  display_name: string;
  crest: string;
  activeCompanion: CompanionId;
  onboardingCompleted: boolean;
  level: number;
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
}

export interface ProfilePayload {
  authenticated: boolean;
  sessionToken?: string;
  player: PlayerRecord;
  affinity: Record<CompanionId, number>;
  chatLevels: Record<CompanionId, number>;
  equipped: {
    Room: string;
    Profile: string;
    Badge: string;
  };
  owned: string[];
  giftsInventory: Record<string, number>;
  hasSanctuaryPass: boolean;
}

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'bot' | 'gift';
  text: string;
  actionCue?: string;
  mood?: MoodKey;
  suggestedReplies?: string[];
  giftName?: string;
  ts: number;
}

export interface QuestItem {
  code: string;
  icon: string;
  title: string;
  description: string;
  goal: number;
  progress: number;
  complete: boolean;
  claimed: boolean;
  coins: number;
  shards: number;
  crystals: number;
  xp: number;
}

export interface ShopItemState {
  code: string;
  name: string;
  category: 'Room' | 'Profile' | 'Badge' | 'Gift' | 'Pass';
  description: string;
  price: number;
  currency: 'coins' | 'crystals';
  icon: string;
  consumable?: boolean;
  bondBoost?: number;
  owned: boolean;
  equipped: boolean;
  quantity: number;
}

export interface AchievementItem {
  code: string;
  icon: string;
  title: string;
  desc: string;
  unlocked: boolean;
}

export interface ChatLevelsResponse {
  current: number;
  levels: Array<{
    level: number;
    title: string;
    affinity: number;
    shards: number;
    gems: number;
    perk: string;
    unlocked: boolean;
    canUnlock: boolean;
  }>;
}

const TOKEN_KEY = 'crimson-realm-session-token';

export function getStoredSessionToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredSessionToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage restrictions
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredSessionToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { 'X-Session-Token': token } : {}),
    ...((options.headers as Record<string, string>) || {})
  };
  const res = await fetch(url, { ...options, headers, credentials: 'same-origin' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.details || data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getSession: () => request<{ authenticated: boolean; profile?: ProfilePayload }>('/api/auth/me'),
  login: async (email: string, password: string) => {
    const out = await request<ProfilePayload>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    if (out.sessionToken) setStoredSessionToken(out.sessionToken);
    return out;
  },
  register: async (displayName: string, email: string, password: string) => {
    const out = await request<ProfilePayload>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ displayName, email, password })
    });
    if (out.sessionToken) setStoredSessionToken(out.sessionToken);
    return out;
  },
  guestEnter: async (autostart = false) => {
    const out = await request<ProfilePayload>('/api/auth/guest', {
      method: 'POST',
      body: JSON.stringify({ autostart })
    });
    if (out.sessionToken) setStoredSessionToken(out.sessionToken);
    return out;
  },
  logout: async () => {
    await request<{ ok: boolean }>('/api/auth/logout', { method: 'POST', body: '{}' }).catch(() => null);
    setStoredSessionToken(null);
  },
  getProfile: () => request<ProfilePayload>('/api/profile'),
  completeOnboarding: (payload: { displayName: string; crest: string; activeCompanion: CompanionId }) =>
    request<{ profile: ProfilePayload; welcomeGift: { coins: number; shards: number; crystals: number; bond: number } }>(
      '/api/onboarding/complete',
      { method: 'POST', body: JSON.stringify(payload) }
    ),
  setActiveCompanion: (companion: CompanionId) =>
    request<{ profile: ProfilePayload }>('/api/profile/companion', {
      method: 'POST',
      body: JSON.stringify({ companion })
    }),
  claimDaily: () =>
    request<{ profile: ProfilePayload; reward: { coins: number; shards: number; crystals: number; xp: number; streak: number } }>(
      '/api/daily/claim',
      { method: 'POST', body: '{}' }
    ),
  getQuests: () => request<QuestItem[]>('/api/quests'),
  claimQuest: (code: string) =>
    request<{ profile: ProfilePayload; reward: { coins: number; shards: number; crystals: number; xp: number } }>(
      `/api/quests/${encodeURIComponent(code)}/claim`,
      { method: 'POST', body: '{}' }
    ),
  getShop: () => request<ShopItemState[]>('/api/shop'),
  buyItem: (code: string) =>
    request<{ profile: ProfilePayload; item: ShopItemState }>(`/api/shop/${encodeURIComponent(code)}/buy`, {
      method: 'POST',
      body: '{}'
    }),
  equipItem: (code: string) =>
    request<{ profile: ProfilePayload }>(`/api/inventory/${encodeURIComponent(code)}/equip`, {
      method: 'POST',
      body: '{}'
    }),
  getAchievements: () => request<AchievementItem[]>('/api/achievements'),
  drawDivination: (lanternIndex: number) =>
    request<{
      profile: ProfilePayload;
      fortune: DivinationOutcome;
      wasFree: boolean;
      costPaid: number;
    }>('/api/divination/draw', { method: 'POST', body: JSON.stringify({ lanternIndex }) }),
  getChatHistory: (character: CompanionId) =>
    request<ChatMessageItem[]>(`/api/chat/history/${encodeURIComponent(character)}`),
  clearChatHistory: (character: CompanionId) =>
    request<{ ok: boolean }>(`/api/chat/history/${encodeURIComponent(character)}`, { method: 'DELETE' }),
  getChatLevels: (character: CompanionId) =>
    request<ChatLevelsResponse>(`/api/chat/levels/${encodeURIComponent(character)}`),
  unlockChatLevel: (character: CompanionId) =>
    request<{ profile: ProfilePayload; level: number; title: string }>(
      `/api/chat/levels/${encodeURIComponent(character)}/unlock`,
      { method: 'POST', body: '{}' }
    ),
  sendChat: (payload: { character: CompanionId; message: string; location?: string }) =>
    request<{
      reply: string;
      actionCue: string;
      mood: MoodKey;
      suggestedReplies: string[];
      reward: { coins: number; shards: number; crystals: number; xp: number; bond: number };
      profile: ProfilePayload;
    }>('/api/chat', { method: 'POST', body: JSON.stringify(payload) }),
  giveGift: (payload: { character: CompanionId; giftCode: string; location?: string }) =>
    request<{
      reply: string;
      actionCue: string;
      mood: MoodKey;
      suggestedReplies: string[];
      isFavorite: boolean;
      giftName: string;
      bondGain: number;
      xpGain: number;
      profile: ProfilePayload;
    }>('/api/gifts/give', { method: 'POST', body: JSON.stringify(payload) }),
  partnerRealmAction: (action: 'walk' | 'lantern', location: string, character: CompanionId) =>
    request<{
      message: string;
      reward: { coins: number; shards: number; xp: number; bond: number };
      profile: ProfilePayload;
    }>('/api/partner-realm/action', {
      method: 'POST',
      body: JSON.stringify({ action, location, character })
    })
};
