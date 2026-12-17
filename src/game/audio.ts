// Background Music (HTMLAudioElement MP3) + Procedural Web Audio API SFX
// Independent Music & SFX volume controls with reliable user-gesture unlock and localStorage persistence
import {
  DEFAULT_MUSIC_VOLUME,
  DEFAULT_SFX_VOLUME,
  clampVolume,
  computeEffectiveVolume,
} from './rules';
import type { TimeOfDay } from './types';

export const BGM_TRACK_URL = '/assets/aistudio/Campus_Morning_Walk_6d3ce689.mp3';
const AUDIO_STORAGE_KEY = 'tinggalkan_yang_baik_audio_v1';

interface StoredAudioPrefs {
  musicVolume?: number;
  sfxVolume?: number;
  muted?: boolean;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private bgmAudio: HTMLAudioElement | null = null;
  private muted = false;
  private musicVolume = DEFAULT_MUSIC_VOLUME;
  private sfxVolume = DEFAULT_SFX_VOLUME;
  private currentMood: TimeOfDay = 'morning';
  private musicShouldPlay = false;
  private unlockBound = false;
  private visibilityBound = false;
  private playInFlight = false;

  constructor() {
    this.loadPreferences();
    this.bindVisibilityListener();
    this.bindGestureUnlock();
  }

  private loadPreferences(): void {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(AUDIO_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as StoredAudioPrefs;
      if (typeof parsed.musicVolume === 'number') {
        this.musicVolume = clampVolume(parsed.musicVolume, DEFAULT_MUSIC_VOLUME);
      }
      if (typeof parsed.sfxVolume === 'number') {
        this.sfxVolume = clampVolume(parsed.sfxVolume, DEFAULT_SFX_VOLUME);
      }
      if (typeof parsed.muted === 'boolean') {
        this.muted = parsed.muted;
      }
    } catch {
      // Ignore storage access or parse errors
    }
  }

  private savePreferences(): void {
    if (typeof window === 'undefined') return;
    try {
      const payload: StoredAudioPrefs = {
        musicVolume: this.musicVolume,
        sfxVolume: this.sfxVolume,
        muted: this.muted,
      };
      window.localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage write errors
    }
  }

  private bindVisibilityListener(): void {
    if (typeof document === 'undefined' || this.visibilityBound) return;
    this.visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this.bgmAudio && !this.bgmAudio.paused) {
          this.bgmAudio.pause();
        }
      } else {
        this.syncBgmPlayback();
      }
    });
  }

  private handleGlobalGesture = (): void => {
    this.unlock();
    const bgmReady =
      !this.musicShouldPlay ||
      this.muted ||
      this.musicVolume <= 0 ||
      Boolean(this.bgmAudio && !this.bgmAudio.paused);
    const ctxReady = !this.ctx || this.ctx.state === 'running';

    if (bgmReady && ctxReady && this.unlockBound) {
      this.unbindGestureUnlock();
    }
  };

  private bindGestureUnlock(): void {
    if (typeof window === 'undefined' || this.unlockBound) return;
    this.unlockBound = true;
    window.addEventListener('click', this.handleGlobalGesture, true);
    window.addEventListener('touchend', this.handleGlobalGesture, true);
    window.addEventListener('keydown', this.handleGlobalGesture, true);
    window.addEventListener('pointerdown', this.handleGlobalGesture, true);
  }

  private unbindGestureUnlock(): void {
    if (typeof window === 'undefined' || !this.unlockBound) return;
    this.unlockBound = false;
    window.removeEventListener('click', this.handleGlobalGesture, true);
    window.removeEventListener('touchend', this.handleGlobalGesture, true);
    window.removeEventListener('keydown', this.handleGlobalGesture, true);
    window.removeEventListener('pointerdown', this.handleGlobalGesture, true);
  }

  private ensureBgmAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }
    if (!this.bgmAudio) {
      const audio = new Audio(BGM_TRACK_URL);
      audio.loop = true;
      audio.preload = 'auto';
      audio.setAttribute('playsinline', 'true');
      audio.volume = computeEffectiveVolume(this.musicVolume, this.muted);
      audio.muted = this.muted || this.musicVolume <= 0;
      audio.addEventListener('canplay', () => {
        if (
          this.musicShouldPlay &&
          !this.muted &&
          this.musicVolume > 0 &&
          audio.paused &&
          !this.playInFlight
        ) {
          this.syncBgmPlayback();
        }
      });
      this.bgmAudio = audio;
    }
    return this.bgmAudio;
  }

  private syncBgmPlayback(): void {
    const audio = this.ensureBgmAudio();
    if (!audio) return;

    const effective = computeEffectiveVolume(this.musicVolume, this.muted);
    audio.volume = effective;
    audio.muted = effective <= 0;

    if (!this.musicShouldPlay || (typeof document !== 'undefined' && document.hidden)) {
      if (!audio.paused) {
        audio.pause();
      }
      return;
    }

    if (effective <= 0) {
      if (!audio.paused) {
        audio.pause();
      }
      return;
    }

    if (audio.paused && !this.playInFlight) {
      this.playInFlight = true;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            this.playInFlight = false;
          })
          .catch(() => {
            this.playInFlight = false;
            // Browser blocked autoplay prior to user activation; keep retrying on gestures
            this.bindGestureUnlock();
          });
      } else {
        this.playInFlight = false;
      }
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        this.bindGestureUnlock();
      });
    }
    return this.ctx;
  }

  private withRunningContext(fn: (ctx: AudioContext, scale: number) => void): void {
    const scale = this.getSfxScale();
    if (scale <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'running') {
      fn(ctx, scale);
      return;
    }

    ctx
      .resume()
      .then(() => {
        if (ctx.state === 'running' && this.getSfxScale() > 0.001) {
          fn(ctx, this.getSfxScale());
        }
      })
      .catch(() => {
        this.bindGestureUnlock();
      });
  }

  private getSfxScale(): number {
    return computeEffectiveVolume(this.sfxVolume, this.muted);
  }

  public unlock(): void {
    if (!this.muted && this.sfxVolume > 0) {
      this.ensureContext();
    }
    this.syncBgmPlayback();
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    this.savePreferences();
    if (!mute) {
      this.unlock();
    } else {
      this.syncBgmPlayback();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public setMusicVolume(volume: number): void {
    this.musicVolume = clampVolume(volume, DEFAULT_MUSIC_VOLUME);
    this.savePreferences();
    this.syncBgmPlayback();
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setSfxVolume(volume: number): void {
    this.sfxVolume = clampVolume(volume, DEFAULT_SFX_VOLUME);
    this.savePreferences();
    if (!this.muted && this.sfxVolume > 0) {
      this.ensureContext();
    }
  }

  public setMusicMood(mood: TimeOfDay, shouldPlay = true): void {
    this.currentMood = mood;
    this.musicShouldPlay = shouldPlay;
    this.syncBgmPlayback();
  }

  public getDebugState(): {
    bgmSrc: string;
    musicVolume: number;
    sfxVolume: number;
    muted: boolean;
    effectiveMusicVolume: number;
    effectiveSfxVolume: number;
    bgmLoop: boolean;
    bgmPaused: boolean;
    bgmReadyState: number;
    bgmCurrentTime: number;
    bgmDuration: number;
    bgmError: number | null;
    audioContextState: string;
    mood: TimeOfDay;
  } {
    const audio = this.ensureBgmAudio();
    return {
      bgmSrc: audio ? audio.getAttribute('src') || audio.src : BGM_TRACK_URL,
      musicVolume: this.musicVolume,
      sfxVolume: this.sfxVolume,
      muted: this.muted,
      effectiveMusicVolume: computeEffectiveVolume(this.musicVolume, this.muted),
      effectiveSfxVolume: computeEffectiveVolume(this.sfxVolume, this.muted),
      bgmLoop: audio ? audio.loop : true,
      bgmPaused: audio ? audio.paused : true,
      bgmReadyState: audio ? audio.readyState : 0,
      bgmCurrentTime: audio ? audio.currentTime : 0,
      bgmDuration: audio && Number.isFinite(audio.duration) ? audio.duration : 0,
      bgmError: audio?.error ? audio.error.code : null,
      audioContextState: this.ctx ? this.ctx.state : 'uninitialized',
      mood: this.currentMood,
    };
  }

  public playSfxPreview(): void {
    this.withRunningContext((ctx, scale) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.08);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.22 * scale, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    });
  }

  public playTypeTick(): void {
    const scale = this.getSfxScale();
    if (scale <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520 + Math.random() * 90, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055 * scale, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playPickup(): void {
    this.withRunningContext((ctx, scale) => {
      const now = ctx.currentTime;
      const pitchJitter = 0.95 + Math.random() * 0.1;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(360 * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(690 * pitchJitter, now + 0.085);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.24 * scale, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    });
  }

  public playCorrectBin(): void {
    this.withRunningContext((ctx, scale) => {
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.065;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.22 * scale, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.26);
      });
    });
  }

  public playWrongBin(): void {
    this.withRunningContext((ctx, scale) => {
      const now = ctx.currentTime;
      [0, 0.12].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + offset;
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(idx === 0 ? 190 : 152, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.15 * scale, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.12);
      });
    });
  }

  public playPageTurn(): void {
    this.withRunningContext((ctx, scale) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.18 * scale, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    });
  }

  public playStampThud(): void {
    this.withRunningContext((ctx, scale) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.12);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.28 * scale, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    });
  }

  public playTidyClick(): void {
    this.withRunningContext((ctx, scale) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.055);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.2 * scale, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    });
  }

  public playWipeTick(): void {
    const scale = this.getSfxScale();
    if (scale <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280 + Math.random() * 140, now);
    osc.frequency.linearRampToValueAtTime(420, now + 0.045);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.06 * scale, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playReturnChime(): void {
    this.withRunningContext((ctx, scale) => {
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.06;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.2 * scale, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.27);
      });
    });
  }
}

export const soundEngine = new SoundEngine();
