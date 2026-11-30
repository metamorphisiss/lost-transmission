'use client';
/**
 * KLST sound engine. Every sound is synthesised live with the Web Audio API:
 * no files to load, nothing plays until the visitor turns sound on.
 */
type Ctx = AudioContext;

class SoundEngine {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private bedGain: GainNode | null = null;
  private bedFilter: BiquadFilterNode | null = null;
  private droneGain: GainNode | null = null;
  private whistle: OscillatorNode | null = null;
  private whistleGain: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private crackleTimer: number | null = null;
  private ringTimer: number | null = null;
  enabled = false;

  private init() {
    if (this.ctx) return;
    const ctx = new AudioContext();
    this.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 8;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(comp).connect(ctx.destination);

    // 2s of white noise, reused by every noisy sound
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;

    // room tone: 50Hz mains hum and its harmonics
    [50, 100, 150].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      g.gain.value = [0.05, 0.02, 0.008][i];
      o.connect(g).connect(this.master!);
      o.start();
    });

    // AM static bed: band-passed noise that drifts in and out
    const bed = this.noise(true);
    this.bedFilter = ctx.createBiquadFilter();
    this.bedFilter.type = 'bandpass';
    this.bedFilter.frequency.value = 1800;
    this.bedFilter.Q.value = 0.6;
    this.bedGain = ctx.createGain();
    this.bedGain.gain.value = 0.05;
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 1 / 8; // the 8s carrier clock
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain).connect(this.bedGain.gain);
    lfo.start();
    bed.connect(this.bedFilter).connect(this.bedGain).connect(this.master);
    bed.start();

    // tuning whistle (heterodyne)
    this.whistle = ctx.createOscillator();
    this.whistle.type = 'sine';
    this.whistleGain = ctx.createGain();
    this.whistleGain.gain.value = 0;
    this.whistle.connect(this.whistleGain).connect(this.master);
    this.whistle.start();

    // corridor drone: two low sines beating slowly
    this.droneGain = ctx.createGain();
    this.droneGain.gain.value = 0;
    [55, 55.4].forEach((f) => {
      const o = ctx.createOscillator();
      o.frequency.value = f;
      o.connect(this.droneGain!);
      o.start();
    });
    this.droneGain.connect(this.master);
  }

  private noise(loop = false) {
    const s = this.ctx!.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = loop;
    return s;
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (on) {
      this.init();
      this.ctx!.resume();
      this.master!.gain.setTargetAtTime(0.6, this.ctx!.currentTime, 0.5);
      this.crackleTimer = window.setInterval(() => this.crackle(), 260);
    } else if (this.ctx) {
      this.master!.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
      if (this.crackleTimer) clearInterval(this.crackleTimer);
      this.stopRing();
      window.speechSynthesis?.cancel();
    }
  }

  private get live() { return this.enabled && this.ctx && this.master; }

  /** 0 = clean signal, 1 = all static. Also drives the tuning whistle. */
  setStatic(level: number, whistleHz = 0) {
    if (!this.live) return;
    const t = this.ctx!.currentTime;
    this.bedGain!.gain.setTargetAtTime(0.02 + level * 0.11, t, 0.08);
    this.bedFilter!.frequency.setTargetAtTime(900 + level * 2400, t, 0.1);
    this.whistleGain!.gain.setTargetAtTime(whistleHz ? 0.015 * level : 0, t, 0.05);
    if (whistleHz) this.whistle!.frequency.setTargetAtTime(whistleHz, t, 0.05);
  }

  setDrone(on: boolean) {
    if (!this.live) return;
    this.droneGain!.gain.setTargetAtTime(on ? 0.06 : 0, this.ctx!.currentTime, 1.2);
  }

  private crackle() {
    if (!this.live || Math.random() > 0.55) return;
    this.burst(0.004 + Math.random() * 0.01, 3000, 0.08 * Math.random());
  }

  private burst(dur: number, hp: number, vol: number, bp?: [number, number]) {
    const ctx = this.ctx!;
    const s = this.noise();
    const f = ctx.createBiquadFilter();
    f.type = bp ? 'bandpass' : 'highpass';
    f.frequency.value = hp;
    if (bp) f.frequency.exponentialRampToValueAtTime(bp[1], ctx.currentTime + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    s.connect(f).connect(g).connect(this.master!);
    s.start(ctx.currentTime, Math.random());
    s.stop(ctx.currentTime + dur + 0.05);
  }

  /** split-flap click */
  flap() { if (this.live) this.burst(0.006, 2000 + Math.random() * 400, 0.18); }

  /** paper tear */
  tear() {
    if (!this.live) return;
    for (let i = 0; i < 9; i++) setTimeout(() => this.burst(0.05, 1500, 0.15 + Math.random() * 0.2, [1500, 5000]), i * 45);
  }

  /** bit-crushed static, used on scene changes */
  glitch() { if (this.live) this.burst(0.12, 400, 0.25); }

  /** the KLST interval signal: three FM bells. Falling = lost, rising = home. */
  interval(rising = false, broken = false) {
    if (!this.live) return;
    const ctx = this.ctx!;
    const notes = rising ? [440, 554.37, 659.25] : [659.25, 523.25, 440];
    notes.forEach((f, i) => {
      const t = ctx.currentTime + i * 0.6;
      const car = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modG = ctx.createGain();
      const g = ctx.createGain();
      car.frequency.value = broken ? f * (1 + (Math.random() - 0.5) * 0.04) : f;
      mod.frequency.value = f * 3.5;
      modG.gain.value = f * 1.2;
      mod.connect(modG).connect(car.frequency);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
      car.connect(g).connect(this.master!);
      car.start(t); mod.start(t);
      car.stop(t + 1.9); mod.stop(t + 1.9);
    });
  }

  /** British double ring: 400+450Hz, .4 on .2 off .4 on, 2s off; three rings then 6s silence */
  startRing() {
    if (!this.live || this.ringTimer) return;
    let n = 0;
    const ringOnce = () => {
      const ctx = this.ctx!;
      [0, 0.6].forEach((off) => {
        const t = ctx.currentTime + off;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.05, t + 0.02);
        g.gain.setValueAtTime(0.05, t + 0.38);
        g.gain.linearRampToValueAtTime(0, t + 0.4);
        g.connect(this.master!);
        [400, 450].forEach((f) => { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + 0.42); });
      });
    };
    const tick = () => {
      if (!this.live) return;
      const step = n % 7; // 3 rings (3s each slot) then silence
      if (step < 3) ringOnce();
      n++;
    };
    tick();
    this.ringTimer = window.setInterval(tick, 3000);
  }
  stopRing() { if (this.ringTimer) clearInterval(this.ringTimer); this.ringTimer = null; }

  /** handset pick-up: low thud and a click */
  pickup() {
    if (!this.live) return;
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 80;
    g.gain.setValueAtTime(0.3, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
    o.connect(g).connect(this.master!);
    o.start(); o.stop(ctx.currentTime + 0.1);
    this.burst(0.01, 2500, 0.2);
  }

  /** disconnect beeps */
  hangup() {
    if (!this.live) return;
    const ctx = this.ctx!;
    for (let i = 0; i < 3; i++) {
      const t = ctx.currentTime + 0.15 + i * 0.35;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 425;
      g.gain.setValueAtTime(0.05, t);
      g.gain.setValueAtTime(0, t + 0.2);
      o.connect(g).connect(this.master!);
      o.start(t); o.stop(t + 0.22);
    }
  }

  /** the night operator speaks, low and slow, with the static ducked under him */
  speak(text: string, onEnd?: () => void) {
    if (!this.live || !('speechSynthesis' in window)) { onEnd?.(); return; }
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.78;
    u.pitch = 0.2;
    u.volume = 0.9;
    const voices = window.speechSynthesis.getVoices();
    const v = voices.find((x) => /en-GB/i.test(x.lang) && /male|daniel|george/i.test(x.name)) || voices.find((x) => /^en/i.test(x.lang));
    if (v) u.voice = v;
    this.bedGain?.gain.setTargetAtTime(0.015, this.ctx!.currentTime, 0.3);
    u.onend = () => { this.setStatic(0.3); onEnd?.(); };
    window.speechSynthesis.speak(u);
  }
}

export const sound = new SoundEngine();
