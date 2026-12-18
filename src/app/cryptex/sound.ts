interface Instrument {
  context: AudioContext;
  noise: AudioBuffer;
}

// A short, filtered impact excites two inharmonic resonances in the brass.
function strike({ context, noise }: Instrument, at: number, pitch: number, level: number, decay: number) {
  const envelope = (volume: number, duration: number) => {
    const amp = context.createGain();
    amp.gain.setValueAtTime(0, at);
    amp.gain.linearRampToValueAtTime(volume, at + 0.001);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    amp.connect(context.destination);
    return amp;
  };

  const click = context.createBufferSource();
  click.buffer = noise;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = pitch * 3.4;
  click.connect(filter).connect(envelope(level * 2, 0.032));
  click.start(at, Math.random(), 0.032);

  for (const ratio of [1, 2.37]) {
    const tone = context.createOscillator();
    tone.frequency.value = pitch * ratio;
    const duration = decay / Math.sqrt(ratio);
    tone.connect(envelope(level / ratio, duration));
    tone.start(at);
    tone.stop(at + duration);
  }
}

export class CryptexSound {
  private instrument?: Instrument;
  private lastTick = -1;

  enable(): boolean {
    if (this.instrument) return true;
    if (typeof AudioContext === 'undefined') return false;
    try {
      const context = new AudioContext();
      const noise = context.createBuffer(1, Math.ceil(context.sampleRate * 1.2), context.sampleRate);
      this.instrument = { context, noise };
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      void context.resume().catch(() => {
        if (this.instrument?.context === context) this.disable();
      });
      return true;
    } catch {
      this.disable();
      return false;
    }
  }

  disable(): void {
    void this.instrument?.context.close().catch(() => {});
    this.instrument = undefined;
    this.lastTick = -1;
  }

  tick(): void {
    if (!this.instrument) return;
    const now = this.instrument.context.currentTime;
    if (now - this.lastTick < 0.045) return;
    this.lastTick = now;
    strike(this.instrument, now, 740 + Math.random() * 45, 0.048, 0.075);
  }

  slide(opening: boolean): void {
    if (!this.instrument) return;
    const { context, noise } = this.instrument;
    const now = context.currentTime;
    strike(this.instrument, now, 420, 0.08, 0.12);

    // Friction grows brighter as the cylinder accelerates, then dies away at the stop.
    const glide = context.createBufferSource();
    glide.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(260, now);
    filter.frequency.exponentialRampToValueAtTime(1150, now + 0.5);
    filter.frequency.exponentialRampToValueAtTime(230, now + 1.15);
    const amp = context.createGain();
    amp.gain.setValueAtTime(0, now);
    amp.gain.linearRampToValueAtTime(0.13, now + 0.38);
    amp.gain.linearRampToValueAtTime(0, now + 1.15);
    glide.connect(filter).connect(amp).connect(context.destination);
    glide.start(now);

    if (opening) {
      strike(this.instrument, now + 1.08, 525, 0.09, 0.12);
      strike(this.instrument, now + 1.13, 1040, 0.058, 0.32);
    } else {
      strike(this.instrument, now + 1.12, 175, 0.14, 0.18);
    }
  }

  destroy(): void {
    this.disable();
  }
}
