class SoundManager {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainLevel = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playCare() {
    this.playTone(523.25, 0.12, 'triangle', 0.09, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.09, 0.08);
  }

  public playLevelUp() {
    this.playTone(523.25, 0.14, 'triangle', 0.1, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.1, 0.1);
    this.playTone(783.99, 0.18, 'triangle', 0.1, 0.2);
    this.playTone(1046.5, 0.28, 'sine', 0.11, 0.32);
  }

  public playLocked() {
    this.playTone(260, 0.12, 'sine', 0.07, 0);
    this.playTone(210, 0.16, 'sine', 0.07, 0.09);
  }

  public playChat() {
    this.playTone(720, 0.08, 'sine', 0.05, 0);
  }

  public playGrowth() {
    this.playTone(440, 0.12, 'sine', 0.09, 0);
    this.playTone(554.37, 0.12, 'sine', 0.09, 0.1);
    this.playTone(659.25, 0.14, 'sine', 0.09, 0.2);
    this.playTone(880, 0.3, 'triangle', 0.1, 0.3);
  }
}

export const soundFX = new SoundManager();
