// Ember Clash — all sound is synthesized with WebAudio, no audio files.
// A punch is a filtered noise burst plus a low thump; a block is a metallic ping;
// the round bell is a struck triangle wave; the KO is a low boom.
export function createAudio() {
  let context = null;
  let noiseBuffer = null;

  function ensure() {
    if (context) return context;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      context = new AC();
      const length = Math.floor(context.sampleRate * 0.4);
      noiseBuffer = context.createBuffer(1, length, context.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, duration, type, volume, slideTo) {
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  function noise(duration, filterFreq, volume) {
    const ctx = ensure();
    if (!ctx || !noiseBuffer) return;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
    source.stop(ctx.currentTime + duration);
  }

  return {
    /** Unlock audio on the first user gesture; safe to call any time. */
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    jab() { noise(0.08, 1800, 0.25); tone(160, 0.09, 'sine', 0.35, 70); },
    kick() { noise(0.12, 1200, 0.35); tone(120, 0.14, 'sine', 0.45, 50); },
    block() { tone(880, 0.08, 'square', 0.12, 660); tone(1320, 0.06, 'triangle', 0.08); },
    whiff() { noise(0.09, 2600, 0.10); },
    special() { tone(220, 0.35, 'sawtooth', 0.18, 880); noise(0.3, 3000, 0.15); },
    hit() { noise(0.1, 900, 0.4); tone(90, 0.16, 'sine', 0.5, 40); },
    ko() { tone(60, 0.7, 'sine', 0.6, 28); noise(0.5, 500, 0.4); },
    bell() { tone(1244, 0.5, 'triangle', 0.25); tone(1866, 0.4, 'triangle', 0.12); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.2), i * 120)); },
  };
}
