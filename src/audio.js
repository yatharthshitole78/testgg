export class AudioManager {
  constructor(settings) {
    this.settings = settings;
    this.context = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.musicTimer = null;
    this.note = 0;
  }

  async unlock() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.musicGain = this.context.createGain();
      this.sfxGain = this.context.createGain();
      this.musicGain.connect(this.master);
      this.sfxGain.connect(this.master);
      this.master.connect(this.context.destination);
      this.update(this.settings);
    }
    if (this.context.state === "suspended") await this.context.resume();
    this.startMusic();
  }

  update(settings) {
    this.settings = settings;
    if (!this.context) return;
    const now = this.context.currentTime;
    this.master.gain.setTargetAtTime(settings.soundOn ? 0.7 : 0, now, 0.04);
    this.musicGain.gain.setTargetAtTime(settings.musicVolume / 100 * 0.11, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(settings.sfxVolume / 100 * 0.42, now, 0.04);
  }

  playEffect(kind = "hit") {
    if (!this.context || !this.settings.soundOn || this.settings.sfxVolume === 0) return;
    const now = this.context.currentTime;
    if (kind.startsWith("boss")) {
      this.playBossEffect(kind, now);
      return;
    }
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const pickup = kind === "pickup";
    oscillator.type = pickup ? "sine" : "triangle";
    oscillator.frequency.setValueAtTime(pickup ? 540 : 170, now);
    oscillator.frequency.exponentialRampToValueAtTime(pickup ? 960 : 72, now + (pickup ? 0.22 : 0.14));
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(pickup ? 0.3 : 0.42, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (pickup ? 0.24 : 0.18));
    oscillator.connect(gain);
    gain.connect(this.sfxGain);
    oscillator.start(now);
    oscillator.stop(now + 0.26);
  }

  playBossEffect(kind, now) {
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const noise = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const buffer = this.context.createBuffer(1, Math.floor(this.context.sampleRate * 0.8), this.context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;
    filter.type = "lowpass";
    const duration = kind === "bossRoar" ? 0.8 : kind === "bossSlam" ? 0.45 : 0.34;
    oscillator.type = kind === "bossHit" ? "square" : "sawtooth";
    if (kind === "bossRoar") {
      oscillator.frequency.setValueAtTime(116, now);
      oscillator.frequency.exponentialRampToValueAtTime(48, now + duration);
      filter.frequency.value = 520;
    } else if (kind === "bossWindup") {
      oscillator.frequency.setValueAtTime(90, now);
      oscillator.frequency.exponentialRampToValueAtTime(210, now + duration);
      filter.frequency.value = 1100;
    } else if (kind === "bossSlam") {
      oscillator.frequency.setValueAtTime(115, now);
      oscillator.frequency.exponentialRampToValueAtTime(42, now + duration);
      filter.frequency.value = 380;
    } else {
      oscillator.frequency.setValueAtTime(370, now);
      oscillator.frequency.exponentialRampToValueAtTime(105, now + duration);
      filter.frequency.value = 1800;
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(kind === "bossRoar" ? 0.44 : 0.34, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    filter.frequency.setTargetAtTime(kind === "bossRoar" ? 240 : 700, now, 0.08);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    oscillator.connect(gain);
    oscillator.start(now);
    noise.start(now);
    oscillator.stop(now + duration);
    noise.stop(now + duration);
  }

  startMusic() {
    if (this.musicTimer || !this.context) return;
    const melody = [261.63, 329.63, 392, 329.63, 293.66, 349.23, 392, 349.23];
    this.musicTimer = window.setInterval(() => {
      if (!this.settings.soundOn || this.settings.musicVolume === 0 || !this.context) return;
      const now = this.context.currentTime;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = melody[this.note++ % melody.length];
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      oscillator.connect(gain);
      gain.connect(this.musicGain);
      oscillator.start(now);
      oscillator.stop(now + 0.5);
    }, 560);
  }

  dispose() {
    if (this.musicTimer) window.clearInterval(this.musicTimer);
    if (this.context) this.context.close();
  }
}
