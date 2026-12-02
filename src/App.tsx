import { useCallback, useEffect, useState } from 'react';
import type { CompanionId } from './game/data';
import { api, type ProfilePayload } from './game/api';
import { AmbientCanvas } from './components/AmbientCanvas';
import { TitleScreen } from './components/TitleScreen';
import { AuthGate } from './components/AuthGate';
import { OnboardingFlow } from './components/OnboardingFlow';
import { AppShell, type SanctuaryView } from './components/AppShell';
import { SanctuaryDashboard } from './components/SanctuaryDashboard';
import { CompanionSelect } from './components/CompanionSelect';
import { CompanionChat } from './components/CompanionChat';
import { TravelerHall, type HallTab } from './components/TravelerHall';
import { PartnerRealm } from './components/PartnerRealm';
import { PauseModal } from './components/PauseModal';
import { realmAudio } from './utils/sound';

type AppStage = 'title' | 'auth' | 'onboarding' | 'sanctuary';

export default function App() {
  const [stage, setStage] = useState<AppStage>('title');
  const [profile, setProfile] = useState<ProfilePayload | null>(null);
  const [view, setView] = useState<SanctuaryView>('dashboard');
  const [hallTab, setHallTab] = useState<HallTab>('divination');
  const [chatCompanion, setChatCompanion] = useState<CompanionId>('hisoka');
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3400);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    if (paused) {
      document.body.dataset.state = 'paused';
    } else if (stage === 'title') {
      document.body.dataset.state = 'title';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [stage, paused]);

  // Initial session check & ?autostart=1 support
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    if (autostart) {
      api
        .guestEnter(true)
        .then((prof) => {
          setProfile(prof);
          setChatCompanion(prof.player.activeCompanion);
          setStage('sanctuary');
          setView('dashboard');
        })
        .catch(() => setStage('auth'));
      return;
    }

    api
      .getSession()
      .then((res) => {
        if (res.authenticated && res.profile) {
          setProfile(res.profile);
          setChatCompanion(res.profile.player.activeCompanion);
        }
      })
      .catch(() => null);
  }, []);

  const handleToggleMute = useCallback(() => {
    const nextMuted = realmAudio.toggleMute();
    setMuted(nextMuted);
    notify(nextMuted ? 'Lantern audio muted' : 'Lantern audio enabled');
  }, [notify]);

  // Global keyboard shortcuts (M for mute, Esc for Pause Menu)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
      if (isTyping) return;

      if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
      } else if (e.key === 'Escape' && stage === 'sanctuary') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, handleToggleMute]);

  const handleEnterFromTitle = () => {
    if (profile) {
      setStage(profile.player.onboardingCompleted ? 'sanctuary' : 'onboarding');
    } else {
      setStage('auth');
    }
  };

  const handleQuickGuest = async () => {
    try {
      const prof = await api.guestEnter(false);
      setProfile(prof);
      setChatCompanion(prof.player.activeCompanion);
      setStage(prof.player.onboardingCompleted ? 'sanctuary' : 'onboarding');
    } catch {
      setStage('auth');
    }
  };

  const handleAuthenticated = (prof: ProfilePayload) => {
    setProfile(prof);
    setChatCompanion(prof.player.activeCompanion);
    if (prof.player.onboardingCompleted) {
      setStage('sanctuary');
      setView('dashboard');
      notify(`Welcome back to the Crimson Realm, ${prof.player.display_name}.`);
    } else {
      setStage('onboarding');
    }
  };

  const handleOnboardingComplete = (updated: ProfilePayload, message: string) => {
    setProfile(updated);
    setChatCompanion(updated.player.activeCompanion);
    setStage('sanctuary');
    setView('dashboard');
    notify(message);
  };

  const handleNavigate = (nextView: SanctuaryView, companion?: CompanionId, nextHallTab?: HallTab) => {
    if (companion) {
      setChatCompanion(companion);
    } else if (nextView === 'chat' && profile) {
      setChatCompanion((prev) => prev || profile.player.activeCompanion);
    }
    if (nextHallTab) {
      setHallTab(nextHallTab);
    }
    setView(nextView);
  };

  const handleLogout = async () => {
    setPaused(false);
    await api.logout();
    setProfile(null);
    setStage('auth');
    notify('You have stepped beyond the lantern gate.');
  };

  return (
    <>
      <AmbientCanvas intensity={stage === 'title' ? 'festive' : view === 'chat' ? 'calm' : 'normal'} />

      {stage === 'title' && (
        <TitleScreen
          muted={muted}
          onToggleMute={handleToggleMute}
          onEnter={handleEnterFromTitle}
          onQuickGuest={handleQuickGuest}
        />
      )}

      {stage === 'auth' && (
        <AuthGate
          onAuthenticated={handleAuthenticated}
          onBackToTitle={() => setStage('title')}
        />
      )}

      {stage === 'onboarding' && profile && (
        <OnboardingFlow profile={profile} onComplete={handleOnboardingComplete} />
      )}

      {stage === 'sanctuary' && profile && (
        <AppShell
          activeView={view}
          profile={profile}
          muted={muted}
          onNavigate={(v) => handleNavigate(v)}
          onToggleMute={handleToggleMute}
          onOpenMenu={() => setPaused(true)}
          onLogout={handleLogout}
        >
          {view === 'dashboard' && (
            <SanctuaryDashboard
              profile={profile}
              onProfileChange={setProfile}
              onNavigate={handleNavigate}
              onNotify={notify}
            />
          )}

          {view === 'select' && (
            <CompanionSelect
              profile={profile}
              onProfileChange={setProfile}
              onEnterChat={(cid) => handleNavigate('chat', cid)}
            />
          )}

          {view === 'chat' && (
            <CompanionChat
              companionId={chatCompanion}
              profile={profile}
              onSelectCompanion={(cid) => setChatCompanion(cid)}
              onProfileChange={setProfile}
              onNotify={notify}
            />
          )}

          {view === 'hall' && (
            <TravelerHall
              profile={profile}
              initialTab={hallTab}
              onProfileChange={setProfile}
              onEnterChat={(cid) => handleNavigate('chat', cid)}
              onNotify={notify}
            />
          )}

          {view === 'partner' && (
            <PartnerRealm
              profile={profile}
              onProfileChange={setProfile}
              onOpenHall={() => handleNavigate('hall', undefined, 'boutique')}
              onNotify={notify}
            />
          )}
        </AppShell>
      )}

      <PauseModal
        open={paused}
        muted={muted}
        playerName={profile?.player.display_name}
        onResume={() => setPaused(false)}
        onToggleMute={handleToggleMute}
        onReplayOnboarding={() => {
          setPaused(false);
          if (profile) setStage('onboarding');
        }}
        onSignOut={handleLogout}
        onReturnToTitle={() => {
          setPaused(false);
          setStage('title');
        }}
      />

      {/* Global Reward & Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed top-16 right-5 z-50 max-w-md rounded-xl border border-[#f2b25c]/55 bg-[#16153a]/95 px-4 py-3 text-left text-xs sm:text-sm font-medium text-[#ffe8c7] shadow-2xl"
        >
          {toast}
        </div>
      )}
    </>
  );
}
