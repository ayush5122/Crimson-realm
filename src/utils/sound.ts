class RealmAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => null);
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean) {
    this.muted = val;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainPeak = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  public playClick() {
    const pitch = 520 + (Math.random() - 0.5) * 40;
    this.playTone(pitch, 0.11, 'triangle', 0.05);
  }

  public playGateOpen() {
    // Japanese Yo pentatonic rising lantern chord (D5, E5, G5, A5, D6)
    const notes = [587.33, 659.25, 783.99, 880.0, 1174.66];
    notes.forEach((n, i) => this.playTone(n, 0.55, 'sine', 0.06, i * 0.075));
  }

  public playReward() {
    this.playTone(659.25, 0.25, 'triangle', 0.07, 0);
    this.playTone(880.0, 0.3, 'triangle', 0.07, 0.08);
    this.playTone(1318.5, 0.5, 'sine', 0.07, 0.16);
  }

  public playMessage() {
    this.playTone(740, 0.14, 'sine', 0.045, 0);
    this.playTone(987.77, 0.22, 'sine', 0.04, 0.06);
  }

  public playDivinationBell() {
    this.playTone(523.25, 0.9, 'sine', 0.08, 0);
    this.playTone(1046.5, 0.7, 'triangle', 0.04, 0.02);
    this.playTone(1567.98, 0.6, 'sine', 0.03, 0.09);
  }
}

export const realmAudio = new RealmAudioEngine();
