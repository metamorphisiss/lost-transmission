'use client';
/**
 * The 404's sound director. Real CC0 recordings (see public/sound/CREDITS.txt),
 * mixed with the Web Audio API. Nothing loads or plays until the visitor turns
 * the power on.
 */
const FILES = [
  'drone', 'hum', 'static', 'static2', 'sweep', 'numbers', 'musicbox', 'whispers', 'whisper2', 'ring', 'pickup', 'hangup',
  'tape', 'rewind', 'typewriter', 'tear', 'valve', 'fluoro', 'heartbeat', 'glitch', 'tick', 'click', 'flicker', 'switch', 'tvoff', 'ominous',
] as const;
export type Sound = (typeof FILES)[number];

type Loop = { src: AudioBufferSourceNode; gain: GainNode; filter: BiquadFilterNode };

class Director {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private muffle!: BiquadFilterNode;
  private buffers = new Map<Sound, AudioBuffer>();
  private loading = new Map<Sound, Promise<AudioBuffer | null>>();
  private loops = new Map<string, Loop>();
  on = false;

  private async init() {
    if (this.ctx) return;
    const ctx = new AudioContext();
    this.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.ratio.value = 6;
    this.muffle = ctx.createBiquadFilter();
    this.muffle.type = 'lowpass';
    this.muffle.frequency.value = 18000;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(this.muffle).connect(comp).connect(ctx.destination);
  }

  load(name: Sound): Promise<AudioBuffer | null> {
    if (this.buffers.has(name)) return Promise.resolve(this.buffers.get(name)!);
    if (this.loading.has(name)) return this.loading.get(name)!;
    const p = fetch(`/sound/${name}.mp3`)
      .then((r) => r.arrayBuffer())
      .then((b) => this.ctx!.decodeAudioData(b))
      .then((buf) => { this.buffers.set(name, buf); return buf; })
      .catch(() => null);
    this.loading.set(name, p);
    return p;
  }

  async setPower(on: boolean) {
    this.on = on;
    if (on) {
      await this.init();
      await this.ctx!.resume();
      this.master.gain.setTargetAtTime(0.9, this.ctx!.currentTime, 0.6);
      // the building itself: always there once the power is on
      this.loop('drone', 'drone', 0.5);
      this.loop('hum', 'hum', 0.25);
    } else if (this.ctx) {
      this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
    }
  }

  /** Start (or retarget) a named loop at a volume. Volume 0 fades it out. */
  async loop(key: string, name: Sound, vol: number, rate = 1, lowpass = 18000) {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime;
    const cur = this.loops.get(key);
    if (cur) {
      cur.gain.gain.setTargetAtTime(vol, t, 0.8);
      cur.src.playbackRate.setTargetAtTime(rate, t, 0.3);
      cur.filter.frequency.setTargetAtTime(lowpass, t, 0.3);
      return;
    }
    if (vol <= 0) return;
    const buf = await this.load(name);
    if (!buf || this.loops.has(key) || !this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.playbackRate.value = rate;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(0, Math.random() * buf.duration);
    gain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.8);
    this.loops.set(key, { src, gain, filter });
  }

  stopLoop(key: string) {
    const l = this.loops.get(key);
    if (!l || !this.ctx) return;
    l.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4);
    const src = l.src;
    setTimeout(() => { try { src.stop(); } catch { /* already stopped */ } }, 1600);
    this.loops.delete(key);
  }

  /** One-shot. Returns the duration in seconds (0 if silent). */
  async play(name: Sound, vol = 0.8, rate = 1, reverse = false): Promise<number> {
    if (!this.on || !this.ctx) return 0;
    let buf = await this.load(name);
    if (!buf || !this.ctx) return 0;
    if (reverse) {
      const r = this.ctx.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate);
      for (let c = 0; c < buf.numberOfChannels; c++) r.getChannelData(c).set(Array.from(buf.getChannelData(c)).reverse());
      buf = r;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(g).connect(this.master);
    src.start();
    return buf.duration / rate;
  }

  /** Muffle everything, as if a door closed (used when a room opens). */
  setMuffled(m: boolean) {
    if (!this.ctx) return;
    this.muffle.frequency.setTargetAtTime(m ? 900 : 18000, this.ctx.currentTime, 0.3);
  }

  preload(names: Sound[]) { if (this.on) names.forEach((n) => this.load(n)); }
}

export const audio = new Director();
