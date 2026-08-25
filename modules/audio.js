/**
 * サウンド再生モジュール (audio.js)
 * Web Audio API を用いて外部ファイル不要で即時・軽量に心地よい通知チャイムを合成生成します。
 */

let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

/**
 * 心地よい2トーンのベルチャイム音を再生
 * @param {number} [volume=0.3] 音量 (0.0 〜 1.0)
 */
export function playChimeSound(volume = 0.3) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(volume, now);
    masterGain.connect(ctx.destination);

    // 第1音: 659.25 Hz (E5)
    createTone(ctx, masterGain, 659.25, now, 0.35);
    // 第2音: 880.00 Hz (A5)
    createTone(ctx, masterGain, 880.00, now + 0.12, 0.45);
  } catch (error) {
    console.error('サウンド再生エラー:', error);
  }
}

/**
 * 単一のトーンを生成
 */
function createTone(ctx, dest, freq, startTime, duration) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, startTime);

  // エンベロープ (アタック & ディケイ)
  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(0.6, startTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  osc.connect(gain);
  gain.connect(dest);

  osc.start(startTime);
  osc.stop(startTime + duration);
}
