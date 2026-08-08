/**
 * 迷宫音效（WebAudio 合成）+ 背景音乐（InnerAudioContext 循环）
 */

const STORAGE_KEY = 'maze_audio_muted';
const BGM_SRC = 'audio/bgm.mp3';
const BGM_VOLUME = 0.38;

export default class Sfx {
  constructor() {
    this.muted = !!Number(wx.getStorageSync(STORAGE_KEY));
    this._unlocked = false;
    this._ctx = null;
    this._master = null;
    this._lastMoveAt = 0;
    this._bgm = null;

    this._initBgm();

    wx.onShow(() => {
      if (!this.muted && this._unlocked) this.resumeBgm();
      if (this._ctx && this._ctx.state === 'suspended' && this._ctx.resume) {
        try {
          this._ctx.resume();
        } catch (e) {
          /* ignore */
        }
      }
    });
    wx.onHide(() => {
      this.pauseBgm();
      if (this._ctx && this._ctx.suspend) {
        try {
          this._ctx.suspend();
        } catch (e) {
          /* ignore */
        }
      }
    });
  }

  _initBgm() {
    try {
      const bgm = wx.createInnerAudioContext();
      bgm.src = BGM_SRC;
      bgm.loop = true;
      bgm.volume = BGM_VOLUME;
      bgm.obeyMuteSwitch = true;
      bgm.autoplay = false;
      // 部分机型 loop 不可靠，结束时手动重播
      bgm.onEnded(() => {
        if (this.muted || !this._unlocked) return;
        try {
          bgm.seek(0);
          bgm.play();
        } catch (e) {
          try {
            bgm.play();
          } catch (e2) {
            /* ignore */
          }
        }
      });
      bgm.onError((err) => {
        console.warn('[sfx] bgm error', err);
      });
      this._bgm = bgm;
    } catch (e) {
      this._bgm = null;
    }
  }

  _ensureCtx() {
    if (this._ctx) return this._ctx;
    try {
      this._ctx = wx.createWebAudioContext
        ? wx.createWebAudioContext()
        : new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      this._ctx = null;
      return null;
    }
    this._master = this._ctx.createGain();
    this._master.gain.value = this.muted ? 0 : 1;
    this._master.connect(this._ctx.destination);
    return this._ctx;
  }

  /** 首次用户手势后解锁（部分机型需要） */
  unlock() {
    if (this._unlocked) return;
    this._unlocked = true;
    const ctx = this._ensureCtx();
    if (ctx && ctx.state === 'suspended' && ctx.resume) {
      try {
        ctx.resume();
      } catch (e) {
        /* ignore */
      }
    }
    if (!this.muted) this.resumeBgm();
  }

  setMuted(muted) {
    this.muted = !!muted;
    try {
      wx.setStorageSync(STORAGE_KEY, this.muted ? 1 : 0);
    } catch (e) {
      /* ignore */
    }
    if (this._master) {
      try {
        this._master.gain.value = this.muted ? 0 : 1;
      } catch (e) {
        /* ignore */
      }
    }
    if (this._bgm) {
      try {
        this._bgm.volume = this.muted ? 0 : BGM_VOLUME;
      } catch (e) {
        /* ignore */
      }
    }
    if (this.muted) this.pauseBgm();
    else if (this._unlocked) this.resumeBgm();
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  _now() {
    return this._ctx ? this._ctx.currentTime : 0;
  }

  _tone({
    freq = 440,
    dur = 0.12,
    type = 'sine',
    vol = 0.2,
    attack = 0.008,
    release = 0.08,
    when = 0,
    slideTo = null
  } = {}) {
    const ctx = this._ensureCtx();
    if (!ctx || this.muted) return;

    const t0 = this._now() + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo != null) {
      osc.frequency.linearRampToValueAtTime(slideTo, t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(attack + 0.01, dur));
    osc.connect(gain);
    gain.connect(this._master);
    osc.start(t0);
    osc.stop(t0 + dur + release);
  }

  _noise({ dur = 0.1, vol = 0.08, attack = 0.002, when = 0 } = {}) {
    const ctx = this._ensureCtx();
    if (!ctx || this.muted) return;

    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;
    src.buffer = buffer;
    const t0 = this._now() + when;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this._master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  play(name) {
    if (this.muted) return;
    switch (name) {
      case 'move':
        this._tone({ freq: 220, dur: 0.07, type: 'triangle', vol: 0.12, attack: 0.003 });
        this._tone({ freq: 440, dur: 0.05, type: 'sine', vol: 0.06, attack: 0.002 });
        break;
      case 'bump':
        this._tone({ freq: 110, dur: 0.1, type: 'triangle', vol: 0.16, attack: 0.002, slideTo: 70 });
        this._noise({ dur: 0.08, vol: 0.06 });
        break;
      case 'click':
        this._tone({ freq: 880, dur: 0.04, type: 'sine', vol: 0.1, attack: 0.001 });
        this._tone({ freq: 1320, dur: 0.03, type: 'sine', vol: 0.05, attack: 0.001 });
        break;
      case 'start':
        this._tone({ freq: 523.25, dur: 0.12, vol: 0.14, when: 0 });
        this._tone({ freq: 659.25, dur: 0.12, vol: 0.14, when: 0.1 });
        this._tone({ freq: 783.99, dur: 0.18, vol: 0.16, when: 0.2 });
        break;
      case 'win':
        this._tone({ freq: 523.25, dur: 0.14, vol: 0.16, when: 0 });
        this._tone({ freq: 659.25, dur: 0.14, vol: 0.16, when: 0.12 });
        this._tone({ freq: 783.99, dur: 0.14, vol: 0.16, when: 0.24 });
        this._tone({ freq: 1046.5, dur: 0.28, vol: 0.18, when: 0.36 });
        break;
      case 'lose':
        this._tone({ freq: 392, dur: 0.18, type: 'triangle', vol: 0.14, when: 0 });
        this._tone({ freq: 311.13, dur: 0.22, type: 'triangle', vol: 0.14, when: 0.16 });
        this._tone({ freq: 233.08, dur: 0.35, type: 'triangle', vol: 0.16, when: 0.34, slideTo: 180 });
        break;
      default:
        break;
    }
  }

  playMove() {
    const now = Date.now();
    if (now - this._lastMoveAt < 70) return;
    this._lastMoveAt = now;
    this.play('move');
  }

  playBump() {
    this.play('bump');
  }

  playClick() {
    this.play('click');
  }

  playStart() {
    this.play('start');
  }

  playWin() {
    this.play('win');
  }

  playLose() {
    this.play('lose');
  }

  resumeBgm() {
    if (this.muted || !this._bgm || !this._unlocked) return;
    try {
      this._bgm.volume = BGM_VOLUME;
      this._bgm.play();
    } catch (e) {
      /* ignore */
    }
  }

  pauseBgm() {
    if (!this._bgm) return;
    try {
      this._bgm.pause();
    } catch (e) {
      /* ignore */
    }
  }

  stopBgm() {
    if (!this._bgm) return;
    try {
      this._bgm.stop();
    } catch (e) {
      /* ignore */
    }
  }
}
