/**
 * @file: /Users/zwl/Desktop/test2/js/infrastructure/audio/BgmSynthesizer.js
 * @description: 原生 Web Audio 8-bit 复古程序化 BGM 合成器 (Lookahead 调度器 + 双音轨 + 状态滤波器)
 */
export class BgmSynthesizer {
  /**
   * @param {AudioContext} audioCtx 
   */
  constructor(audioCtx) {
    this.ctx = audioCtx;
    this.isPlaying = false;
    this.isMuted = false;
    this.volume = 0.28;

    // 节拍与调度参数 (128 BPM, 4/4 拍)
    this.bpm = 128;
    this.noteDuration = 60 / this.bpm / 4; // 16分音符时长 ~0.117s
    this.lookaheadMs = 25.0; // 调度循环间隔
    this.scheduleAheadTime = 0.1; // 预排程时间窗 100ms
    this.currentNoteIndex = 0;
    this.nextNoteTime = 0.0;
    this.timerId = null;

    // 节点总线
    this.masterGain = null;
    this.filter = null;
    if (this.ctx) {
      this._initNodes();
    }

    // 8 小节 16 分音符旋律 (A 小调五声音阶，0 代表休止符)
    this.melodyPattern = [
      440.00, 0, 523.25, 0, 587.33, 0, 659.25, 587.33,
      523.25, 0, 440.00, 0, 392.00, 0, 440.00, 0,
      440.00, 0, 523.25, 0, 659.25, 0, 783.99, 659.25,
      587.33, 0, 523.25, 0, 587.33, 0, 659.25, 0,
      659.25, 0, 587.33, 0, 523.25, 0, 440.00, 392.00,
      440.00, 0, 523.25, 0, 587.33, 0, 523.25, 0,
      392.00, 0, 440.00, 0, 523.25, 0, 440.00, 392.00,
      329.63, 0, 392.00, 0, 440.00, 0, 0, 0
    ];

    // Bass 低音走向
    this.bassPattern = [
      110.00, 0, 110.00, 0, 130.81, 0, 130.81, 0,
      146.83, 0, 146.83, 0, 110.00, 0, 110.00, 0,
      110.00, 0, 110.00, 0, 130.81, 0, 130.81, 0,
      146.83, 0, 146.83, 0, 164.81, 0, 164.81, 0,
      164.81, 0, 164.81, 0, 146.83, 0, 146.83, 0,
      130.81, 0, 130.81, 0, 110.00, 0, 110.00, 0,
      98.00,  0, 98.00,  0, 110.00, 0, 110.00, 0,
      82.41,  0, 82.41,  0, 110.00, 0, 0, 0
    ];
  }

  _initNodes() {
    if (!this.ctx || this.masterGain) return;
    this.masterGain = this.ctx.createGain();
    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 4000;

    this.masterGain.connect(this.filter);
    this.filter.connect(this.ctx.destination);
  }

  setContext(audioCtx) {
    this.ctx = audioCtx;
    this._initNodes();
  }

  setMuted(muted) {
    this.isMuted = !!muted;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0.0 : this.volume, now);
    }
  }

  start() {
    if (this.isPlaying) return;
    if (!this.ctx) return;
    this._initNodes();

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    this.isPlaying = true;
    this.currentNoteIndex = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.filter.frequency.setValueAtTime(4000, this.ctx.currentTime);
    this.masterGain.gain.setValueAtTime(this.isMuted ? 0.0 : this.volume, this.ctx.currentTime);

    this.timerId = setInterval(() => this._scheduler(), this.lookaheadMs);
  }

  pause() {
    if (!this.isPlaying || !this.ctx) return;
    // 暂停：低通滤波切到 350Hz 沉闷定格
    const now = this.ctx.currentTime;
    this.filter.frequency.exponentialRampToValueAtTime(350, now + 0.15);
  }

  resume() {
    if (!this.isPlaying) {
      this.start();
      return;
    }
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.filter.frequency.exponentialRampToValueAtTime(4000, now + 0.15);
  }

  stop() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  /**
   * 触发游戏结束降调滑音音效 (400ms 指数下坠至 40Hz)
   */
  triggerGameOverDrop() {
    if (!this.isPlaying || !this.ctx) return;
    this.stop();

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.4);

      gain.gain.setValueAtTime(this.isMuted ? 0 : this.volume * 0.8, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.4);

      osc.connect(gain);
      gain.connect(this.filter);

      osc.start(now);
      osc.stop(now + 0.4);
    } catch (e) {
      // 容错防抛
    }
  }

  _scheduler() {
    if (!this.isPlaying || !this.ctx) return;
    while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadTime) {
      this._scheduleNote(this.currentNoteIndex, this.nextNoteTime);
      this._advanceNote();
    }
  }

  _scheduleNote(index, time) {
    if (!this.ctx || !this.masterGain) return;
    const melodyFreq = this.melodyPattern[index];
    const bassFreq = this.bassPattern[index];

    // 1. 旋律音符 (方波)
    if (melodyFreq > 0) {
      try {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(melodyFreq, time);

        gain.gain.setValueAtTime(0.18, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + this.noteDuration * 0.85);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(time);
        osc.stop(time + this.noteDuration);
      } catch (e) {}
    }

    // 2. Bass 低音音符 (三角波)
    if (bassFreq > 0) {
      try {
        const bassOsc = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        bassOsc.type = 'triangle';
        bassOsc.frequency.setValueAtTime(bassFreq, time);

        bassGain.gain.setValueAtTime(0.24, time);
        bassGain.gain.exponentialRampToValueAtTime(0.01, time + this.noteDuration * 0.95);

        bassOsc.connect(bassGain);
        bassGain.connect(this.masterGain);
        bassOsc.start(time);
        bassOsc.stop(time + this.noteDuration);
      } catch (e) {}
    }
  }

  _advanceNote() {
    this.nextNoteTime += this.noteDuration;
    this.currentNoteIndex = (this.currentNoteIndex + 1) % this.melodyPattern.length;
  }
}
