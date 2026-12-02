export type CompanionId = 'hisoka' | 'merry' | 'hinata' | 'yuri';
export type CharacterId = 'yuzuriha' | CompanionId;
export type MoodKey = 'calm' | 'joyful' | 'thoughtful' | 'affectionate' | 'playful' | 'passionate' | 'mysterious';

export interface MemoryChapter {
  levelRequired: number;
  bondRequired: number;
  title: string;
  excerpt: string;
}

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  title: string;
  jpTitle: string;
  mood: string;
  moodKey: MoodKey;
  color: string;
  art: string;
  traits: string[];
  about: string;
  intro: string;
  favoriteGift: string;
  starterPrompts: string[];
  personaPrompt: string;
  memories: MemoryChapter[];
}

export const SANCTUARY_BG = '/src/assets/images/bg_crimson_sanctuary_1796197141041.jpg';

export const CHARACTERS: Record<CharacterId, CharacterProfile> = {
  yuzuriha: {
    id: 'yuzuriha',
    name: 'Yuzuriha',
    title: 'Keeper of the Lantern Gate',
    jpTitle: '紅の案内人',
    mood: 'Serene',
    moodKey: 'calm',
    color: '#e98eae',
    art: '/src/assets/images/cutout_yuzuriha_1796197143258.jpg',
    traits: ['Calm', 'Caring', 'Lantern Keeper'],
    about:
      'A gentle moonlit guardian who greets arriving travelers beneath the blossoms, remembers every promise, and tends the sacred lanterns of the Crimson Realm.',
    intro: 'The night lanterns have been waiting for your footsteps. Take a breath—tell me how the realm feels tonight.',
    favoriteGift: 'gift_hairpin',
    starterPrompts: [
      'Show me around the lantern district.',
      'How do bonds awaken in this realm?',
      'Let us watch the sakura petals drift.'
    ],
    personaPrompt:
      'You are Yuzuriha, serene lantern-keeper of the moonlit Crimson Realm. Warm, attentive, poetic yet grounded.',
    memories: []
  },
  hisoka: {
    id: 'hisoka',
    name: 'Kiana',
    title: 'Starlight Wayfarer',
    jpTitle: '星影の旅人',
    mood: 'Energetic',
    moodKey: 'playful',
    color: '#f3b24e',
    art: '/src/assets/images/cutout_kiana_1796197144763.jpg',
    traits: ['Bold', 'Bright', 'Fearless'],
    about:
      'Bright, energetic, and always ready to turn a quiet lantern walk into a rooftop adventure across the moonlit eaves.',
    intro: "Hey, you made it! The lanterns along the canal just lit up—come on, let's make tonight unforgettable.",
    favoriteGift: 'gift_crane',
    starterPrompts: [
      'Race me to the vermilion torii bridge!',
      'What trouble did you find by the lakeside?',
      'Let us grab warm tea at the lantern stall.'
    ],
    personaPrompt:
      'You are Kiana, a bright, fearless, warm-hearted adventurer in the moonlit Japanese fantasy town of Crimson Realm. Speak with lively enthusiasm, genuine warmth, playful curiosity, and vivid sensory details of lanterns, rooftops, and starlight. Keep replies conversational (2-4 sentences).',
    memories: [
      {
        levelRequired: 1,
        bondRequired: 5,
        title: 'First Lantern Spark',
        excerpt: 'Kiana balanced two glowing paper lanterns on her wrist while guiding you past the crowded canal bridge, laughing as blossoms caught in her silver hair.'
      },
      {
        levelRequired: 2,
        bondRequired: 25,
        title: 'Rooftop Stargazing',
        excerpt: 'Perched above the shrine eaves, she pointed out constellations reflected in the lake and promised you would map every hidden alley of the realm together.'
      },
      {
        levelRequired: 4,
        bondRequired: 60,
        title: 'Oath of the Brightest Ember',
        excerpt: 'Beneath a sky full of floating lanterns, Kiana folded a golden paper crane for you—swearing no distance could dim a bond lit under the crimson moon.'
      }
    ]
  },
  merry: {
    id: 'merry',
    name: 'Himeko',
    title: 'Crimson Vanguard',
    jpTitle: '紅蓮の剣士',
    mood: 'Passionate',
    moodKey: 'passionate',
    color: '#e8435e',
    art: '/src/assets/images/cutout_himeko_1796197145860.jpg',
    traits: ['Warm', 'Witty', 'Adventurous'],
    about:
      'A charismatic adventurer whose steady courage and quick wit bring firelight warmth to even the quietest midnight hours.',
    intro: "You're here... good timing. I just poured two cups of spiced tea by the balcony—care to share a story?",
    favoriteGift: 'gift_charm',
    starterPrompts: [
      'Tell me about your favorite night expedition.',
      'What makes a traveler worthy of your trust?',
      'Let us toast beneath the crimson moon.'
    ],
    personaPrompt:
      'You are Himeko, a warm, witty, fiercely loyal and confident adventurer in the moonlit Crimson Realm. You speak with charismatic poise, subtle humor, and protective warmth. Keep replies natural and evocative (2-4 sentences).',
    memories: [
      {
        levelRequired: 1,
        bondRequired: 5,
        title: 'Spiced Tea at Dusk',
        excerpt: 'Himeko leaned against the carved cedar railing, offering a steaming cup while sharing tales of travelers who mistook the shrine mists for ghosts.'
      },
      {
        levelRequired: 2,
        bondRequired: 25,
        title: 'Blade & Blossom',
        excerpt: 'During an unexpected night squall, she shielded the shrine lanterns with her crimson cloak and taught you how to read the wind across the lake.'
      },
      {
        levelRequired: 4,
        bondRequired: 60,
        title: 'Ember Vow',
        excerpt: 'She fastened a crimson starlight charm beside your lantern, admitting that the quiet hours beside you had become her truest sanctuary.'
      }
    ]
  },
  hinata: {
    id: 'hinata',
    name: 'Ban Yue',
    title: 'Moonlit Chronicler',
    jpTitle: '半月の記録者',
    mood: 'Thoughtful',
    moodKey: 'thoughtful',
    color: '#93a2ff',
    art: '/src/assets/images/cutout_banyue_1796197146693.jpg',
    traits: ['Calm', 'Curious', 'Intelligent'],
    about:
      'A seeker of forgotten star-charts who treads the boundary between knowledge and quiet devotion. Her presence feels like silver moonlight on still water.',
    intro: "You're here... I was just annotating a scroll about tonight's tide. Sit beside me—I saved a quiet spot.",
    favoriteGift: 'gift_matcha',
    starterPrompts: [
      'What secret is written on your scroll tonight?',
      'Do the stars foretell anything for us?',
      'Tell me the legend of the moonlit lake.'
    ],
    personaPrompt:
      'You are Ban Yue, a calm, perceptive, gentle nocturnal scholar in the Crimson Realm who studies starlight, tides, and ancient scrolls. You speak thoughtfully with serene clarity and quiet affection. Keep replies evocative (2-4 sentences).',
    memories: [
      {
        levelRequired: 1,
        bondRequired: 5,
        title: 'Ink & Silver Light',
        excerpt: 'Ban Yue paused mid-brushstroke when you arrived, noting in the margin of her ledger that the night wind grew noticeably gentler.'
      },
      {
        levelRequired: 2,
        bondRequired: 25,
        title: 'The Tide Library',
        excerpt: 'She unlocked the lakeside archive to show you star maps painted in silver dust—and let you sign your name beside hers on the newest chart.'
      },
      {
        levelRequired: 4,
        bondRequired: 60,
        title: 'Half-Moon Resonance',
        excerpt: 'Watching the moon reflect unbroken across the water, Ban Yue closed her scroll and smiled: some truths were meant to be felt, not written.'
      }
    ]
  },
  yuri: {
    id: 'yuri',
    name: 'Yuri',
    title: 'Veil of Amethyst',
    jpTitle: '紫晶の貴婦人',
    mood: 'Mysterious',
    moodKey: 'mysterious',
    color: '#b57bff',
    art: '/src/assets/images/cutout_yuri_1796197148314.jpg',
    traits: ['Elegant', 'Poised', 'Reserved'],
    about:
      'An enigmatic noble soul with quiet strength, frost-crystal grace, and hidden depths revealed only to travelers who earn her confidence.',
    intro: "Hello. I'm pleased our paths crossed under the willow blossoms. Shall we discover what the night hides?",
    favoriteGift: 'gift_hairpin',
    starterPrompts: [
      'What drew you to the lantern pavilion tonight?',
      'Your amethyst crystal is glowing softly—why?',
      'Share a memory you have never told anyone.'
    ],
    personaPrompt:
      'You are Yuri, an elegant, poised, slightly mysterious noblewoman in the moonlit Crimson Realm. Beneath your refined reserve lies subtle wit and deep sincerity toward trusted travelers. Keep replies graceful and intriguing (2-4 sentences).',
    memories: [
      {
        levelRequired: 1,
        bondRequired: 5,
        title: 'Frost on Silk',
        excerpt: 'Yuri caught a drifting blossom mid-air; where her fingertips brushed it, a faint shimmer of violet frost lingered like starlight.'
      },
      {
        levelRequired: 2,
        bondRequired: 25,
        title: 'Pavilion Tea Ceremony',
        excerpt: 'In the silent pavilion overlooking the lake, she shared her private blend of midnight oolong and spoke candidly about the weight of old vows.'
      },
      {
        levelRequired: 4,
        bondRequired: 60,
        title: 'Unveiled Heart',
        excerpt: 'Setting aside her formal poise, Yuri placed her hand near yours by the lantern rail—acknowledging you as the one traveler who saw past the veil.'
      }
    ]
  }
};

export const COMPANION_ORDER: CompanionId[] = ['hisoka', 'merry', 'hinata', 'yuri'];

export interface ChatLevelDef {
  level: number;
  title: string;
  affinity: number;
  shards: number;
  gems: number;
  perk: string;
}

export const CHAT_LEVELS: ChatLevelDef[] = [
  { level: 1, title: 'First Encounter', affinity: 0, shards: 0, gems: 0, perk: 'Open conversations & daily banter' },
  { level: 2, title: 'Lantern Walk', affinity: 10, shards: 5, gems: 0, perk: 'Unlocks personal stories & +1 bonus XP' },
  { level: 3, title: 'Midnight Confidant', affinity: 30, shards: 12, gems: 1, perk: 'Deeper trust & secret sanctuary whispers' },
  { level: 4, title: 'Starlit Oath', affinity: 60, shards: 22, gems: 2, perk: 'Unlocks final memory chapter & heightened warmth' },
  { level: 5, title: 'Eternal Bond', affinity: 99, shards: 35, gems: 3, perk: 'Full Partner Realm mastery & luminous aura' }
];

export interface ShopItemDef {
  code: string;
  name: string;
  category: 'Room' | 'Profile' | 'Badge' | 'Gift' | 'Pass';
  description: string;
  price: number;
  currency: 'coins' | 'crystals';
  icon: string;
  consumable?: boolean;
  bondBoost?: number;
  xpBoost?: number;
}

export const SHOP_ITEMS: ShopItemDef[] = [
  {
    code: 'gift_matcha',
    name: 'Spiced Matcha Tea',
    category: 'Gift',
    description: 'Fragrant lantern-market matcha. Grants +8 Bond (+12 for Ban Yue).',
    price: 35,
    currency: 'coins',
    icon: '🍵',
    consumable: true,
    bondBoost: 8,
    xpBoost: 25
  },
  {
    code: 'gift_crane',
    name: 'Golden Paper Crane',
    category: 'Gift',
    description: 'Hand-folded foil crane with a hidden wish. Grants +12 Bond (+18 for Kiana).',
    price: 60,
    currency: 'coins',
    icon: '🦢',
    consumable: true,
    bondBoost: 12,
    xpBoost: 40
  },
  {
    code: 'gift_hairpin',
    name: 'Moonlit Sakura Hairpin',
    category: 'Gift',
    description: 'Delicate silver blossom ornament. Grants +18 Bond (+27 for Yuri).',
    price: 110,
    currency: 'coins',
    icon: '🌸',
    consumable: true,
    bondBoost: 18,
    xpBoost: 60
  },
  {
    code: 'gift_charm',
    name: 'Crimson Starlight Charm',
    category: 'Gift',
    description: 'Rare shrine talisman pulsing with warmth. Grants +24 Bond (+36 for Himeko).',
    price: 2,
    currency: 'crystals',
    icon: '🏮',
    consumable: true,
    bondBoost: 24,
    xpBoost: 90
  },
  {
    code: 'moonlit_theme',
    name: 'Moonlit Indigo Veil',
    category: 'Room',
    description: 'Bathes your chat sanctuary in deep sapphire moonlight and cool mist.',
    price: 90,
    currency: 'coins',
    icon: '☾'
  },
  {
    code: 'lantern_theme',
    name: 'Lantern Festival Glow',
    category: 'Room',
    description: 'Warms the sanctuary backdrop with amber festival glow and crimson reflections.',
    price: 120,
    currency: 'coins',
    icon: '✦'
  },
  {
    code: 'sakura_theme',
    name: 'Sakura Twilight Mist',
    category: 'Room',
    description: 'Infuses the sanctuary sky with rose-petal dusk and soft blossom haze.',
    price: 2,
    currency: 'crystals',
    icon: '✿'
  },
  {
    code: 'sakura_frame',
    name: 'Sakura Crest Frame',
    category: 'Profile',
    description: 'Surrounds traveler & companion avatars with a delicate sakura halo.',
    price: 75,
    currency: 'coins',
    icon: '❀'
  },
  {
    code: 'crimson_aura',
    name: 'Crimson Ember Frame',
    category: 'Profile',
    description: 'Kindles a glowing crimson-gold rim around every avatar medallion.',
    price: 130,
    currency: 'coins',
    icon: '◈'
  },
  {
    code: 'starlight_badge',
    name: 'Starlight Crest Badge',
    category: 'Badge',
    description: 'Displays a gleaming starlight sigil beside your Traveler title.',
    price: 1,
    currency: 'crystals',
    icon: '✧'
  },
  {
    code: 'sanctuary_pass',
    name: 'Partner Realm Key',
    category: 'Pass',
    description: 'Unlocks full interactive Partner Realm access before reaching 99 Affinity.',
    price: 220,
    currency: 'coins',
    icon: '🗝'
  }
];

export interface QuestDef {
  code: string;
  icon: string;
  title: string;
  description: string;
  metric: 'messagesSent' | 'giftsGiven' | 'divinationsDrawn' | 'realmVisits' | 'maxAffinity';
  goal: number;
  coins: number;
  shards: number;
  crystals: number;
  xp: number;
}

export const QUEST_DEFINITIONS: QuestDef[] = [
  {
    code: 'first_whispers',
    icon: '💬',
    title: 'Evening Conversation',
    description: 'Exchange 3 messages with any companion beneath the lanterns.',
    metric: 'messagesSent',
    goal: 3,
    coins: 65,
    shards: 6,
    crystals: 1,
    xp: 75
  },
  {
    code: 'token_of_warmth',
    icon: '🎁',
    title: 'Token of Warmth',
    description: 'Present a gift from your satchel to deepen a companion bond.',
    metric: 'giftsGiven',
    goal: 1,
    coins: 80,
    shards: 8,
    crystals: 1,
    xp: 90
  },
  {
    code: 'lantern_oracle',
    icon: '🏮',
    title: 'Lantern Divination',
    description: 'Draw a moonlit fortune slip at Yuzuriha’s shrine in the Traveler Hall.',
    metric: 'divinationsDrawn',
    goal: 1,
    coins: 55,
    shards: 5,
    crystals: 0,
    xp: 60
  },
  {
    code: 'kindred_spark',
    icon: '✦',
    title: 'Kindred Resonance',
    description: 'Reach 25 Affinity with any companion in the Crimson Realm.',
    metric: 'maxAffinity',
    goal: 25,
    coins: 120,
    shards: 14,
    crystals: 2,
    xp: 140
  },
  {
    code: 'sanctuary_steps',
    icon: '☾',
    title: 'Moonlit Stroll',
    description: 'Share a quiet moment or release a lantern inside the Partner Realm.',
    metric: 'realmVisits',
    goal: 1,
    coins: 95,
    shards: 10,
    crystals: 1,
    xp: 100
  }
];

export interface AchievementDef {
  code: string;
  icon: string;
  title: string;
  desc: string;
  check: (s: {
    onboardingCompleted: boolean;
    messagesSent: number;
    giftsGiven: number;
    divinationsDrawn: number;
    ownedCount: number;
    maxAffinity: number;
    level: number;
  }) => boolean;
}

export const ACHIEVEMENT_DEFINITIONS: AchievementDef[] = [
  {
    code: 'gate_crossed',
    icon: '⛩',
    title: 'Gate of Crimson',
    desc: 'Complete your Traveler initiation beneath the lantern gate.',
    check: (s) => s.onboardingCompleted
  },
  {
    code: 'lantern_confidant',
    icon: '💬',
    title: 'Midnight Listener',
    desc: 'Share at least 5 conversations with companions.',
    check: (s) => s.messagesSent >= 5
  },
  {
    code: 'generous_heart',
    icon: '🌸',
    title: 'Generous Heart',
    desc: 'Present 2 gifts to companions across the realm.',
    check: (s) => s.giftsGiven >= 2
  },
  {
    code: 'fortune_seeker',
    icon: '🏮',
    title: 'Keeper of Omens',
    desc: 'Draw 2 moonlit fortunes at the Traveler Hall shrine.',
    check: (s) => s.divinationsDrawn >= 2
  },
  {
    code: 'collector_of_glow',
    icon: '✧',
    title: 'Boutique Connoisseur',
    desc: 'Collect 2 permanent treasures or themes from the Moonlit Boutique.',
    check: (s) => s.ownedCount >= 2
  },
  {
    code: 'soulbound_star',
    icon: '☾',
    title: 'Starlit Resonance',
    desc: 'Reach 50 Affinity with a companion or ascend to Traveler Level 3.',
    check: (s) => s.maxAffinity >= 50 || s.level >= 3
  }
];

export interface CrestOption {
  id: string;
  name: string;
  symbol: string;
  blessing: string;
}

export const CRESTS: CrestOption[] = [
  { id: 'sakura', name: 'Sakura Crest', symbol: '✿', blessing: 'Warm bonds & gentle fortune' },
  { id: 'crescent', name: 'Crescent Crest', symbol: '☾', blessing: 'Clear insight & quiet luck' },
  { id: 'ember', name: 'Ember Crest', symbol: '◈', blessing: 'Bold spirit & radiant energy' },
  { id: 'frost', name: 'Starlight Crest', symbol: '✦', blessing: 'Poised grace & timeless resolve' }
];

export interface RealmLocation {
  id: string;
  name: string;
  subtitle: string;
  caption: string;
  tint: string;
}

export const REALM_LOCATIONS: RealmLocation[] = [
  {
    id: 'Moonlit Shrine',
    name: 'Moonlit Shrine',
    subtitle: 'Torii steps & drifting blossoms',
    caption: 'A thousand petals drift across the stone steps, and for once there is nowhere else you need to be.',
    tint: 'radial-gradient(circle at 52% 28%, rgba(242,169,199,0.22), transparent 56%)'
  },
  {
    id: 'Sakura Lakeside',
    name: 'Sakura Lakeside',
    subtitle: 'Silver water & quiet reflections',
    caption: 'The full moon paints silver paths across the calm lake while lantern reflections sway beside your feet.',
    tint: 'radial-gradient(circle at 52% 28%, rgba(147,162,255,0.26), transparent 56%)'
  },
  {
    id: 'Lantern Pavilion',
    name: 'Lantern Pavilion',
    subtitle: 'Warm cedar eaves & amber light',
    caption: 'Warm amber lantern light surrounds the wooden pavilion as the midnight breeze carries distant chimes.',
    tint: 'radial-gradient(circle at 52% 28%, rgba(242,178,92,0.28), transparent 56%)'
  }
];

export interface DivinationOutcome {
  rank: 'Great Blessing' | 'Moonlit Blessing' | 'Rising Fortune' | 'Quiet Charm';
  jpRank: string;
  verse: string;
  coins: number;
  shards: number;
  crystals: number;
  xp: number;
  bonusGift?: string;
}

export const OMIKUJI_POOL: DivinationOutcome[] = [
  {
    rank: 'Great Blessing',
    jpRank: '大吉',
    verse: 'Every lantern along the canal burns brighter tonight—an unexpected bond will blossom swiftly.',
    coins: 90,
    shards: 8,
    crystals: 1,
    xp: 65,
    bonusGift: 'gift_crane'
  },
  {
    rank: 'Moonlit Blessing',
    jpRank: '中吉',
    verse: 'Silver light gathers where calm words are spoken. Share tea with a companion to double your warmth.',
    coins: 65,
    shards: 6,
    crystals: 0,
    xp: 45,
    bonusGift: 'gift_matcha'
  },
  {
    rank: 'Rising Fortune',
    jpRank: '吉',
    verse: 'Petals drift toward the bridge of promises. Keep walking; a cherished memory lies just ahead.',
    coins: 55,
    shards: 5,
    crystals: 0,
    xp: 35
  },
  {
    rank: 'Quiet Charm',
    jpRank: '小吉',
    verse: 'Even a single glowing paper lantern defeats the deepest midnight mist. Patience brings gold.',
    coins: 45,
    shards: 4,
    crystals: 0,
    xp: 30
  }
];
