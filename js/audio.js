// SPDX-License-Identifier: CC-BY-NC-SA-4.0
// Project: 2027 跨年烟火大会 (flight-to-2027)
// Author: 吮指原味小p (cccwinp) — https://v.douyin.com/0xs1NcfouF0/
// Repo: https://github.com/cccwinp/flight-to-2027
// Non-commercial use only. Keep author attribution & LICENSE notice intact.
//
// 个人自用改动：已移除音乐与全部音效，保留同名空实现，让时间轴走无音频回退计时。

export class MusicBeatEngine {
  constructor() {
    this.isPlaying = false;
    this.muted = true;
    this.bassEnergy = 0;
    this.trebleEnergy = 0;
    this.beatPulse = 0;
    this.audioEl = { paused: true, currentTime: 0 };
  }
  async play() { return false; }
  setMuted() {}
  getCurrentTime() { return null; }
  seek() {}
  update() {}
  playFireworkBoom() {}
  playRocketLaunch() {}
}
