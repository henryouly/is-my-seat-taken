/**
 * Procedural 100% offline Web Audio API cozy foley & marimba synthesizer.
 * Zero external audio assets required.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.12,
    delay = 0,
    slideTo?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playPickup(): void {
    this.playTone(390, 0.09, 'triangle', 0.11, 0, 560);
  }

  public playDrop(): void {
    this.playTone(310, 0.08, 'triangle', 0.12, 0, 210);
  }

  public playHappyChime(): void {
    this.playTone(523.25, 0.16, 'sine', 0.1, 0); // C5
    this.playTone(659.25, 0.18, 'sine', 0.1, 0.06); // E5
    this.playTone(783.99, 0.24, 'triangle', 0.09, 0.12); // G5
  }

  public playUnhappyBlip(): void {
    this.playTone(255, 0.14, 'triangle', 0.09, 0, 195);
    this.playTone(195, 0.18, 'sine', 0.08, 0.08, 165);
  }

  public playHint(): void {
    this.playTone(587.33, 0.15, 'sine', 0.09, 0); // D5
    this.playTone(880.0, 0.24, 'sine', 0.08, 0.08); // A5
  }

  public playUndo(): void {
    this.playTone(360, 0.09, 'triangle', 0.09, 0, 260);
  }

  public playPoke(): void {
    this.playTone(620, 0.08, 'sine', 0.08, 0, 880);
  }

  public playPropToy(): void {
    this.playTone(493.88, 0.12, 'triangle', 0.09, 0);
    this.playTone(659.25, 0.16, 'sine', 0.09, 0.06);
  }

  public playLevelComplete(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.34, 'triangle', 0.12, idx * 0.09);
      this.playTone(n * 0.5, 0.34, 'sine', 0.06, idx * 0.09);
    });
  }
}
