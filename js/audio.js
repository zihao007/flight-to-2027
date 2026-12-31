// SPDX-License-Identifier: CC-BY-NC-SA-4.0
// Project: 2027 跨年烟火大会 (flight-to-2027)
// Author: 吮指原味小p (cccwinp) — https://v.douyin.com/0xs1NcfouF0/
// Repo: https://github.com/cccwinp/flight-to-2027
// Non-commercial use only. Keep author attribution & LICENSE notice intact.
//
// 个人自用改动：已移除背景音乐，只保留烟花音效（升空 + 爆炸 + 余烬噼啪）。
// 保留原版音效合成实现，不改声音参数。

export class MusicBeatEngine {
  constructor() {
    this.ctx = null;
    this.sfxGain = null;
    this.noiseBuf = null;
    this.isPlaying = false;
    this.muted = false;
    this.bassEnergy = 0;
    this.trebleEnergy = 0;
    this.beatPulse = 0;
    this._lastBoomTime = 0;
    this._lastLaunchTime = 0;
    this.audioEl = { paused: true, currentTime: 0 };
  }

  _ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;

    this.ctx = new AC();
    // 烟花音效总线（与原版一致的 0.56）
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.muted ? 0 : 0.56;
    this.sfxGain.connect(this.ctx.destination);

    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * 2.0);
    this.noiseBuf = this.ctx.createBuffer(1, len, rate);
    const nd = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;
  }

  async play() {
    this._ensureContext();
    if (this.ctx && this.ctx.state === 'suspended') {
      try { await this.ctx.resume(); } catch (_) {}
    }
    this.isPlaying = true;
    return true;
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.muted ? 0 : 0.56, this.ctx.currentTime, 0.05);
    }
  }

  // 没有背景音乐：返回 null，让时间轴走无音频的回退计时
  getCurrentTime() { return null; }
  seek() {}

  // 升空尾焰的喷气声
  playRocketLaunch(pan = 0, isHero = false) {
    if (!this.ctx || !this.sfxGain || this.muted || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    if (!isHero && now - this._lastLaunchTime < 0.28) return;
    this._lastLaunchTime = now;

    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    const out = panner || this.sfxGain;
    if (panner) {
      panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      panner.connect(this.sfxGain);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = isHero ? 2.4 : 3.2;
    bp.frequency.setValueAtTime(isHero ? 520 : 680, now);
    bp.frequency.exponentialRampToValueAtTime(isHero ? 1950 : 2200, now + (isHero ? 0.65 : 0.45));

    const g = this.ctx.createGain();
    const peak = isHero ? 0.22 : 0.11;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (isHero ? 0.72 : 0.48));

    src.connect(bp);
    bp.connect(g);
    g.connect(out);
    src.start(now, Math.random() * 0.6);
    src.stop(now + (isHero ? 0.75 : 0.52));
  }

  // 爆炸：低频冲击 + 火药爆裂 + 余烬噼啪（与原版完全一致的合成）
  playFireworkBoom(scale = 1.0, pan = 0, type = 'chrysanthemum') {
    if (!this.ctx || !this.sfxGain || this.muted || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    const isMega = type === 'shakuCrackle' || scale >= 1.85;
    if (!isMega && now - this._lastBoomTime < 0.065) return;
    this._lastBoomTime = now;

    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    const out = panner || this.sfxGain;
    if (panner) {
      panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      panner.connect(this.sfxGain);
    }

    const s = Math.min(1.6, Math.max(0.4, scale));

    // 1) 低频胸腔震撼
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isMega ? 86 : 74, now);
    sub.frequency.exponentialRampToValueAtTime(25, now + (isMega ? 0.55 : 0.36));
    const subG = this.ctx.createGain();
    subG.gain.setValueAtTime(Math.min(0.55, (isMega ? 0.48 : 0.28) * s), now);
    subG.gain.exponentialRampToValueAtTime(0.0001, now + (isMega ? 0.62 : 0.40));
    sub.connect(subG);
    subG.connect(out);
    sub.start(now);
    sub.stop(now + (isMega ? 0.65 : 0.44));

    // 2) 空中火药炸响
    const pop = this.ctx.createBufferSource();
    pop.buffer = this.noiseBuf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(isMega ? 1100 : 760, now);
    lp.frequency.exponentialRampToValueAtTime(120, now + (isMega ? 0.85 : 0.48));
    const pg = this.ctx.createGain();
    pg.gain.setValueAtTime(Math.min(0.58, (isMega ? 0.50 : 0.34) * s), now);
    pg.gain.exponentialRampToValueAtTime(0.0001, now + (isMega ? 0.95 : 0.54));
    pop.connect(lp);
    lp.connect(pg);
    pg.connect(out);
    pop.start(now, Math.random() * 0.5);
    pop.stop(now + (isMega ? 1.0 : 0.58));

    // 3) 金色余烬噼啪
    const crackleDur = type === 'shakuCrackle' ? 2.4 : type === 'kamuroWillow' || type === 'strobeWillow' ? 1.35 : 0.92;
    const crackle = this.ctx.createBufferSource();
    crackle.buffer = this.noiseBuf;
    crackle.loop = true;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.Q.value = 1.2;
    hp.frequency.setValueAtTime(type === 'shakuCrackle' ? 6200 : 5200, now + 0.04);
    const cg = this.ctx.createGain();
    const peakC = (type === 'shakuCrackle' ? 0.34 : 0.16) * Math.min(1.4, s);
    cg.gain.setValueAtTime(0.0001, now + 0.03);
    cg.gain.linearRampToValueAtTime(peakC, now + (type === 'shakuCrackle' ? 0.25 : 0.12));
    cg.gain.exponentialRampToValueAtTime(0.0001, now + crackleDur);
    crackle.connect(hp);
    hp.connect(cg);
    cg.connect(out);
    crackle.start(now + 0.03, Math.random() * 0.6);
    crackle.stop(now + crackleDur + 0.05);
  }

  update(dt) {
    this.beatPulse = Math.max(0, this.beatPulse - dt * 3.8);
    this.bassEnergy *= 0.92;
    this.trebleEnergy *= 0.92;
  }
}
