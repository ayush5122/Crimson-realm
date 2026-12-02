import { LogOut, Play, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';

interface PauseModalProps {
  open: boolean;
  muted: boolean;
  playerName?: string;
  onResume: () => void;
  onToggleMute: () => void;
  onReplayOnboarding: () => void;
  onSignOut: () => void;
  onReturnToTitle: () => void;
}

export function PauseModal({
  open,
  muted,
  playerName,
  onResume,
  onToggleMute,
  onReplayOnboarding,
  onSignOut,
  onReturnToTitle
}: PauseModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sanctuary Menu"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060718]/80 p-4"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#ffd9a0]/30 bg-[#121438] p-6 text-center shadow-2xl">
        <p className="font-display text-xs tracking-[0.22em] text-[#ffd9a0]">SANCTUARY PAUSED</p>
        <h2 className="mt-1 font-display text-2xl font-bold text-[#fff1dc]">Crimson Realm</h2>
        {playerName && (
          <p className="mt-1 text-xs text-[#beb9dc]">Signed in as {playerName}</p>
        )}

        <div className="mt-6 space-y-2.5">
          <button type="button" onClick={onResume} className="btn-frame w-full">
            <Play className="h-4 w-4" />
            <span>RESUME</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-3 text-xs font-semibold text-[#e4e1fa] hover:border-[#f2b25c]"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            <span>{muted ? 'Unmute Lantern Audio' : 'Mute Lantern Audio'}</span>
          </button>

          <button
            type="button"
            onClick={onReplayOnboarding}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-3 text-xs font-semibold text-[#ffd9a0] hover:border-[#f2b25c]"
          >
            <Sparkles className="h-4 w-4" />
            <span>Replay Initiation Guide</span>
          </button>

          <button
            type="button"
            onClick={onReturnToTitle}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-3 text-xs font-semibold text-[#d4d0ec] hover:border-white/35"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Title Gate</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#e8435e]/45 bg-[#4a1626]/70 py-3 text-xs font-semibold text-[#ffd4de] hover:bg-[#661d34]"
          >
            <LogOut className="h-4 w-4" />
            <span>Switch Account / Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
