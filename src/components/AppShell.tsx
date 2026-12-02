import type { ReactNode } from 'react';
import {
  Compass,
  Crown,
  Heart,
  Home,
  LogOut,
  Menu,
  MessageCircle,
  Users,
  Volume2,
  VolumeX
} from 'lucide-react';
import { CRESTS, SANCTUARY_BG } from '../game/data';
import { MAX_AFFINITY } from '../game/rules';
import type { ProfilePayload } from '../game/api';
import { CharacterAvatar } from './CharacterCutout';
import { realmAudio } from '../utils/sound';

export type SanctuaryView = 'dashboard' | 'select' | 'chat' | 'hall' | 'partner';

interface AppShellProps {
  activeView: SanctuaryView;
  profile: ProfilePayload;
  muted: boolean;
  onNavigate: (view: SanctuaryView) => void;
  onToggleMute: () => void;
  onOpenMenu: () => void;
  onLogout: () => void;
  children: ReactNode;
}

export function AppShell({
  activeView,
  profile,
  muted,
  onNavigate,
  onToggleMute,
  onOpenMenu,
  onLogout,
  children
}: AppShellProps) {
  const activeAffinity = profile.affinity[profile.player.activeCompanion] || 0;
  const partnerUnlocked = activeAffinity >= MAX_AFFINITY || profile.hasSanctuaryPass;
  const crestObj = CRESTS.find((c) => c.id === profile.player.crest) || CRESTS[0];

  const navItems: Array<{
    id: SanctuaryView;
    label: string;
    icon: typeof Home;
    note?: string;
  }> = [
    { id: 'dashboard', label: 'Sanctuary', icon: Home },
    { id: 'select', label: 'Companions', icon: Users },
    { id: 'chat', label: 'Companion Chat', icon: MessageCircle },
    { id: 'hall', label: 'Traveler Hall', icon: Compass },
    {
      id: 'partner',
      label: 'Partner Realm',
      icon: Heart,
      note: partnerUnlocked ? 'Open' : `${activeAffinity}/${MAX_AFFINITY}`
    }
  ];

  return (
    <div
      data-room-theme={profile.equipped.Room || ''}
      data-profile-frame={profile.equipped.Profile || ''}
      data-badge={profile.equipped.Badge || ''}
      className="relative min-h-screen w-full bg-[#0b0d26] text-[#e4e1fa]"
    >
      {/* Shared Atmospheric Background + Theme Scrim */}
      <div
        className="fixed inset-0 z-0 bg-cover bg-center opacity-55"
        style={{ backgroundImage: `url(${SANCTUARY_BG})` }}
      />
      <div
        className="sanctuary-scrim fixed inset-0 z-[1] transition-all duration-500"
        style={{
          background:
            'linear-gradient(125deg, rgba(11,13,38,0.88) 0%, rgba(24,17,48,0.74) 48%, rgba(11,13,38,0.92) 100%), radial-gradient(circle at 60% 20%, rgba(200,40,60,0.16), transparent 48%)'
        }}
      />

      <div className="relative z-10 grid min-h-screen grid-cols-1 lg:grid-cols-[232px_minmax(0,1fr)]">
        {/* Desktop Sidebar Navigation */}
        <aside className="hidden lg:flex sticky top-0 h-screen flex-col border-r border-[#ffd9a0]/15 bg-[#0c0e28]/90 px-4 py-6">
          <button
            type="button"
            onClick={() => {
              realmAudio.playClick();
              onNavigate('dashboard');
            }}
            className="flex items-center gap-3 px-2 text-left"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#f2b25c]/40 bg-[#6e1226]/55 font-display text-xl text-[#ffd9a0]">
              ✿
            </span>
            <span>
              <span className="block font-display text-base font-bold tracking-[0.14em] text-[#fff1dc]">
                CRIMSON
              </span>
              <span className="block text-[10px] tracking-[0.34em] text-[#d9a6b9]">REALM</span>
            </span>
          </button>

          <nav aria-label="Sanctuary navigation" className="mt-8 flex-1 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    realmAudio.playClick();
                    onNavigate(item.id);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition whitespace-nowrap ${
                    active
                      ? 'border border-[#f2b25c]/40 bg-[#2b1a3d] text-[#fff1dc] shadow-[0_0_24px_rgba(200,40,60,0.2)]'
                      : 'border border-transparent text-[#beb9dc] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#ffd9a0]' : 'text-[#a59fc9]'}`} />
                  <span>{item.label}</span>
                  {item.note && (
                    <span
                      className={`ml-auto text-[11px] tabular-nums ${
                        partnerUnlocked ? 'text-[#8ee0b1]' : 'text-[#c9a8bc]'
                      }`}
                    >
                      {item.note}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Traveler Summary + Sign Out */}
          <div className="mt-4 border-t border-white/10 pt-4 space-y-3">
            <div className="flex items-center gap-3 px-2">
              <CharacterAvatar characterId="yuzuriha" size={40} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#fff1dc]">
                  {profile.player.display_name}
                  {profile.equipped.Badge === 'starlight_badge' && (
                    <span className="ml-1.5 text-[#ffd9a0]" title="Starlight Crest">
                      ✦
                    </span>
                  )}
                </p>
                <p className="text-xs text-[#b5b0d6] tabular-nums">
                  {crestObj.symbol} Lv. {profile.player.level} · {profile.player.streak}d Streak
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  realmAudio.playClick();
                  onOpenMenu();
                }}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/5 py-2 text-xs font-medium text-[#d8d4f2] hover:border-white/30 hover:text-white"
              >
                <Menu className="h-3.5 w-3.5" />
                <span>Menu</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  realmAudio.playClick();
                  onLogout();
                }}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/5 py-2 text-xs font-medium text-[#f2b5c4] hover:border-[#e8435e]/60 hover:bg-[#4a1626]/60"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex min-w-0 flex-col pb-20 lg:pb-0">
          {/* Top Compact Sanctuary HUD Bar */}
          <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#ffd9a0]/15 bg-[#0d0f2a]/85 px-4 py-3 lg:px-7">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  realmAudio.playClick();
                  onNavigate('dashboard');
                }}
                className="lg:hidden font-display text-sm font-bold tracking-[0.14em] text-[#ffd9a0] whitespace-nowrap"
              >
                CRIMSON REALM
              </button>
              <span className="hidden lg:inline font-display text-xs tracking-[0.2em] text-[#d6c2d8] truncate">
                {activeView === 'dashboard' && `WELCOME BACK, ${profile.player.display_name.toUpperCase()}`}
                {activeView === 'select' && 'COMPANION PAVILION'}
                {activeView === 'chat' && 'LANTERN SANCTUARY CHAT'}
                {activeView === 'hall' && 'TRAVELER HALL · SHRINE & BOUTIQUE'}
                {activeView === 'partner' && 'PARTNER REALM SANCTUARY'}
              </span>
            </div>

            {/* Live Tabular Wallet Readouts + Controls */}
            <div className="flex items-center gap-3 sm:gap-5 shrink-0">
              <div className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm tabular-nums">
                <span title="Ember Coins" className="flex items-center gap-1.5 text-[#ffe6c4]">
                  <span className="text-[#f2b25c]">◈</span>
                  <strong className="font-semibold">{profile.player.ember_coins.toLocaleString()}</strong>
                </span>
                <span title="Moon Shards" className="flex items-center gap-1.5 text-[#f0d8ff]">
                  <span className="text-[#e7b4ef]">☾</span>
                  <strong className="font-semibold">{profile.player.moon_shards.toLocaleString()}</strong>
                </span>
                <span title="Realm Crystals" className="flex items-center gap-1.5 text-[#dcd6ff]">
                  <span className="text-[#b9a8ff]">✧</span>
                  <strong className="font-semibold">{profile.player.realm_crystals.toLocaleString()}</strong>
                </span>
                <span
                  title="Traveler Level"
                  className="hidden sm:inline-flex items-center gap-1 text-[#ffd9a0] font-display text-xs"
                >
                  <Crown className="h-3.5 w-3.5" />
                  <span>LV {profile.player.level}</span>
                </span>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#ffd9a0] transition hover:border-[#f2b25c]"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  realmAudio.playClick();
                  onOpenMenu();
                }}
                aria-label="Open Sanctuary menu"
                className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#e4e1fa]"
              >
                <Menu className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* View Content */}
          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile sanctuary navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 grid grid-cols-5 border-t border-[#ffd9a0]/20 bg-[#0b0d26]/95 px-1 py-1.5"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                realmAudio.playClick();
                onNavigate(item.id);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-medium ${
                active ? 'text-[#ffd9a0] bg-white/5' : 'text-[#a8a3cb]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate max-w-full">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
