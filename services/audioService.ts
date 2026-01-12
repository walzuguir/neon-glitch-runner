
class AudioService {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isMuted: boolean = false;
  private isMusicPlaying: boolean = false;
  private musicTimeout: any = null;

  private init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
      this.updateMasterVolume();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  private updateMasterVolume() {
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.4, this.ctx!.currentTime, 0.1);
    }
  }

  setMuted(muted: boolean) {
    this.isMuted = muted;
    this.init();
    this.updateMasterVolume();
  }

  playJump() {
    this.init();
    if (this.isMuted) return;
    const osc = this.ctx!.createOscillator();
    const gain = this.ctx!.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, this.ctx!.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, this.ctx!.currentTime + 0.1);
    gain.gain.setValueAtTime(0.1, this.ctx!.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx!.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain!);
    osc.start();
    osc.stop(this.ctx!.currentTime + 0.1);
  }

  playDash() {
    this.init();
    if (this.isMuted) return;
    const noise = this.ctx!.createBufferSource();
    const bufferSize = this.ctx!.sampleRate * 0.2;
    const buffer = this.ctx!.createBuffer(1, bufferSize, this.ctx!.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;
    const gain = this.ctx!.createGain();
    const filter = this.ctx!.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1000;
    gain.gain.setValueAtTime(0.2, this.ctx!.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx!.currentTime + 0.2);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain!);
    noise.start();
  }

  playHack() {
    this.init();
    if (this.isMuted) return;
    const osc = this.ctx!.createOscillator();
    const gain = this.ctx!.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1200, this.ctx!.currentTime);
    osc.frequency.linearRampToValueAtTime(100, this.ctx!.currentTime + 0.4);
    gain.gain.setValueAtTime(0.1, this.ctx!.currentTime);
    gain.gain.linearRampToValueAtTime(0.001, this.ctx!.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(this.masterGain!);
    osc.start();
    osc.stop(this.ctx!.currentTime + 0.4);
  }

  playCollect() {
    this.init();
    if (this.isMuted) return;
    const osc = this.ctx!.createOscillator();
    const gain = this.ctx!.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523.25, this.ctx!.currentTime); // C5
    osc.frequency.setValueAtTime(659.25, this.ctx!.currentTime + 0.05); // E5
    osc.frequency.setValueAtTime(783.99, this.ctx!.currentTime + 0.1); // G5
    gain.gain.setValueAtTime(0.1, this.ctx!.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx!.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(this.masterGain!);
    osc.start();
    osc.stop(this.ctx!.currentTime + 0.2);
  }

  playUnlock() {
    this.init();
    if (this.isMuted) return;
    const now = this.ctx!.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.1);
      gain.gain.setValueAtTime(0.1, now + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.3);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 0.3);
    });
  }

  playHit() {
    this.init();
    if (this.isMuted) return;
    const osc = this.ctx!.createOscillator();
    const gain = this.ctx!.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(80, this.ctx!.currentTime);
    osc.frequency.linearRampToValueAtTime(10, this.ctx!.currentTime + 0.3);
    gain.gain.setValueAtTime(0.2, this.ctx!.currentTime);
    gain.gain.linearRampToValueAtTime(0.001, this.ctx!.currentTime + 0.3);
    osc.connect(gain);
    gain.connect(this.masterGain!);
    osc.start();
    osc.stop(this.ctx!.currentTime + 0.3);
  }

  private playTone(freq: number, time: number, duration: number, vol: number, type: OscillatorType = 'triangle') {
    if (!this.ctx || this.isMuted) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(g);
    g.connect(this.masterGain!);
    osc.start(time);
    osc.stop(time + duration);
  }

  startMusic() {
    this.init();
    if (this.isMusicPlaying) return;
    this.isMusicPlaying = true;
    
    const scheduleNextLoop = () => {
      if (!this.isMusicPlaying || !this.ctx) return;
      
      const now = this.ctx.currentTime;
      const step = 0.15; // 133 BPM aprox
      const root = 146.83; // D3
      
      const scale = [1, 1.189, 1.335, 1.498, 1.782]; 

      for (let i = 0; i < 16; i++) {
        const time = now + i * step;

        if (i % 2 === 0) {
          this.playTone(root / 2, time, step * 1.5, 0.04, 'square');
        }

        if (i % 4 === 0) {
          this.playTone(60, time, 0.1, 0.12, 'sine');
        }

        if (i % 2 !== 0) {
          this.playTone(8000 + Math.random() * 2000, time, 0.05, 0.01, 'sine');
        }

        if (i % 8 === 0 || (i % 8 === 3 && Math.random() > 0.5)) {
          const note = scale[Math.floor(Math.random() * scale.length)];
          this.playTone(root * 2 * note, time, step * 4, 0.02, 'triangle');
        }
        
        if (i % 4 === 2 && Math.random() > 0.7) {
          const note = scale[Math.floor(Math.random() * scale.length)];
          this.playTone(root * 1.5 * note, time, step * 2, 0.015, 'sine');
        }
      }

      this.musicTimeout = setTimeout(scheduleNextLoop, step * 16 * 1000);
    };

    scheduleNextLoop();
  }

  stopMusic() {
    this.isMusicPlaying = false;
    if (this.musicTimeout) {
      clearTimeout(this.musicTimeout);
      this.musicTimeout = null;
    }
  }
}

export const audioService = new AudioService();
