import { useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, Sparkles, UserPlus } from 'lucide-react';
import { CHARACTERS, COMPANION_ORDER, SANCTUARY_BG, type CompanionId } from '../game/data';
import { validateLoginInput, validateRegistrationInput } from '../game/rules';
import { api, type ProfilePayload } from '../game/api';
import { CharacterCutout } from './CharacterCutout';
import { realmAudio } from '../utils/sound';
import { triggerAmbientBurst } from './AmbientCanvas';

interface AuthGateProps {
  onAuthenticated: (profile: ProfilePayload) => void;
  onBackToTitle: () => void;
}

export function AuthGate({ onAuthenticated, onBackToTitle }: AuthGateProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [greeterIdx, setGreeterIdx] = useState(0);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const greeterId: CompanionId = COMPANION_ORDER[greeterIdx];
  const greeter = CHARACTERS[greeterId];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'login') {
      const check = validateLoginInput({ email, password });
      if (!check.ok) {
        setError(check.error || 'Please check your credentials.');
        return;
      }
    } else {
      const check = validateRegistrationInput({ displayName, email, password });
      if (!check.ok) {
        setError(check.error || 'Please fill in all required fields.');
        return;
      }
    }

    setBusy(true);
    try {
      const profile =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register(displayName, email, password);
      realmAudio.playReward();
      triggerAmbientBurst(greeter.color, 26);
      onAuthenticated(profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate right now.');
    } finally {
      setBusy(false);
    }
  };

  const handleGuest = async () => {
    setError(null);
    setBusy(true);
    try {
      const profile = await api.guestEnter(false);
      realmAudio.playGateOpen();
      triggerAmbientBurst('#f2b25c', 22);
      onAuthenticated(profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create guest session.');
    } finally {
      setBusy(false);
    }
  };

  const fillDemoAccount = () => {
    realmAudio.playClick();
    setMode('login');
    setEmail('traveler@crimson.realm');
    setPassword('lantern123');
    setError(null);
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#0b0d26] text-[#e4e1fa]">
      <div
        className="fixed inset-0 z-0 bg-cover bg-center opacity-65"
        style={{ backgroundImage: `url(${SANCTUARY_BG})` }}
      />
      <div
        className="fixed inset-0 z-[1]"
        style={{
          background:
            'linear-gradient(115deg, rgba(11,13,38,0.88) 0%, rgba(22,16,54,0.72) 48%, rgba(11,13,38,0.92) 100%)'
        }}
      />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1260px] flex-col justify-between px-5 py-6 md:px-10">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              realmAudio.playClick();
              onBackToTitle();
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-[#ffd9a0]/20 bg-[#12143a]/70 px-3.5 py-2 text-xs font-medium text-[#e4e1fa] transition hover:border-[#f2b25c] hover:text-[#ffd9a0]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Title Gate</span>
          </button>

          <span className="font-display text-sm tracking-[0.2em] text-[#ffd9a0]">CRIMSON REALM</span>
        </div>

        {/* Center 2-column gate */}
        <div className="my-6 grid grid-cols-1 items-center gap-8 lg:grid-cols-[1fr_minmax(410px,470px)]">
          {/* Left: Live Companion Cutout Greeter */}
          <div className="relative flex flex-col items-center justify-end min-h-[340px] lg:min-h-[600px]">
            <div
              className="pointer-events-none absolute inset-x-6 bottom-8 h-72 rounded-full opacity-40"
              style={{ background: `radial-gradient(circle, ${greeter.color} 0%, transparent 70%)` }}
            />
            <CharacterCutout
              characterId={greeterId}
              mood={greeter.moodKey}
              className="h-[340px] lg:h-[550px] w-full"
              imgClassName="max-h-[340px] lg:max-h-[550px]"
            />

            <div className="relative z-10 -mt-6 w-full max-w-md rounded-2xl border border-[#ffd9a0]/25 bg-[#111338]/88 p-5 shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-display text-base font-semibold text-[#fff1dc]">{greeter.name}</p>
                  <p className="text-xs text-[#cfcbe8]">
                    {greeter.title} · {greeter.mood}
                  </p>
                </div>
                <div className="flex items-center gap-1.5" role="group" aria-label="Switch greeting companion">
                  {COMPANION_ORDER.map((cid, idx) => (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => {
                        realmAudio.playClick();
                        setGreeterIdx(idx);
                      }}
                      aria-label={`Greet with ${CHARACTERS[cid].name}`}
                      className={`h-8 rounded-lg px-2.5 text-xs font-medium transition ${
                        idx === greeterIdx
                          ? 'bg-[#ffd9a0]/20 text-[#ffd9a0] border border-[#f2b25c]'
                          : 'border border-white/10 text-[#b7b3d8] hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {CHARACTERS[cid].name.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-3 font-serif-realm text-lg italic leading-snug text-[#f1ecff]">
                “{greeter.intro}”
              </p>
            </div>
          </div>

          {/* Right: Login / Register Form Panel */}
          <section
            aria-label="Traveler account access"
            className="rounded-2xl border border-[#ffd9a0]/25 bg-[#121438]/90 p-6 sm:p-8 shadow-2xl"
          >
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#fff1dc]">
              {mode === 'login' ? 'Return to the Realm' : 'Inscribe Your Name'}
            </h1>
            <p className="mt-1.5 text-sm text-[#c6c2e4]">
              {mode === 'login'
                ? 'Sign in to restore your companion bonds, lantern fortunes, and unlocked memories.'
                : 'Create a Traveler pass to save your companion bonds and begin your guided initiation.'}
            </p>

            {/* Segmented Mode Tabs */}
            <div className="mt-6 grid grid-cols-2 gap-1.5 rounded-xl bg-[#0b0d26]/80 p-1 border border-white/10">
              <button
                type="button"
                onClick={() => {
                  realmAudio.playClick();
                  setMode('login');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
                  mode === 'login'
                    ? 'bg-[#2a2356] text-[#ffd9a0] shadow-sm'
                    : 'text-[#b5b1d6] hover:text-white'
                }`}
              >
                <KeyRound className="h-4 w-4" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  realmAudio.playClick();
                  setMode('register');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
                  mode === 'register'
                    ? 'bg-[#2a2356] text-[#ffd9a0] shadow-sm'
                    : 'text-[#b5b1d6] hover:text-white'
                }`}
              >
                <UserPlus className="h-4 w-4" />
                <span>Create Account</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-semibold text-[#dcd8f5] mb-1.5">
                    Traveler Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Sora, Ren, Mei"
                    className="w-full rounded-xl border border-white/15 bg-[#0b0d26]/85 px-4 py-3 text-sm text-white placeholder-[#7f7ba8] focus:border-[#f2b25c] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-[#dcd8f5] mb-1.5">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="traveler@crimson.realm"
                  className="w-full rounded-xl border border-white/15 bg-[#0b0d26]/85 px-4 py-3 text-sm text-white placeholder-[#7f7ba8] focus:border-[#f2b25c] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-semibold text-[#dcd8f5] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
                    className="w-full rounded-xl border border-white/15 bg-[#0b0d26]/85 px-4 py-3 pr-11 text-sm text-white placeholder-[#7f7ba8] focus:border-[#f2b25c] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#a7a3cc] hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#e8435e]/60 bg-[#4a1626]/85 px-4 py-3 text-xs leading-relaxed text-[#ffd7df]"
                >
                  {error}
                </div>
              )}

              <button type="submit" disabled={busy} className="btn-frame w-full mt-2">
                {busy ? 'CROSSING GATE…' : mode === 'login' ? 'SIGN IN' : 'BEGIN INITIATION'}
              </button>
            </form>

            {/* Quick actions */}
            <div className="mt-5 pt-5 border-t border-white/10 space-y-3">
              <button
                type="button"
                disabled={busy}
                onClick={handleGuest}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#ffd9a0]/30 bg-[#1a1844] px-4 py-3 text-sm font-semibold text-[#ffd9a0] transition hover:border-[#f2b25c] hover:bg-[#252158]"
              >
                <Sparkles className="h-4 w-4" />
                <span>Continue as Guest Traveler</span>
              </button>

              {mode === 'login' && (
                <div className="flex items-center justify-between gap-2 text-xs text-[#b5b1d6]">
                  <span>Returning demo account available</span>
                  <button
                    type="button"
                    onClick={fillDemoAccount}
                    className="font-semibold text-[#ffd9a0] underline-offset-4 hover:underline"
                  >
                    Use Demo Credentials
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="text-center text-xs text-[#9c98c2]">
          Progress, companion bonds, and unlocked memories are saved to your Traveler account.
        </div>
      </div>
    </div>
  );
}
