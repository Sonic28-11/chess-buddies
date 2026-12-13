// Every sound here is built from oscillators at run time, so the app ships no
// audio files, no CDN, and nothing to cache. The mute choice lives in
// localStorage and is read before anything is created, so a muted device never
// even opens an AudioContext.

const MUTE_KEY = 'cb.muted';

let ctx = null;
let master = null;
let noise = null;
let muted = localStorage.getItem(MUTE_KEY) === '1';
let played = 0;
let lastPlayed = '';

export function isMuted() {
  return muted;
}

export function setMuted(next) {
  muted = !!next;
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    /* private mode: the choice just does not survive a reload */
  }
  if (muted && master) master.gain.value = 0;
  return muted;
}

export function toggleMuted() {
  return setMuted(!muted);
}

/** For the tests and the console: what the engine thinks it is doing. */
export function stats() {
  return { muted, played, lastPlayed, context: !!ctx };
}

function audio() {
  if (muted) return null;
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
  } catch {
    return null;
  }
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

/** Called from the first tap or key, because browsers start audio asleep. */
export function unlock() {
  const c = audio();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

function noiseBuffer(c) {
  if (noise) return noise;
  const frames = Math.floor(c.sampleRate * 0.2);
  noise = c.createBuffer(1, frames, c.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  return noise;
}

function tone(c, { from, to = from, type = 'sine', at = 0, dur = 0.14, gain = 0.2, curve = 'exp' }) {
  const t0 = c.currentTime + at;
  const osc = c.createOscillator();
  const env = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  if (to !== from) {
    if (curve === 'exp') osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    else osc.frequency.linearRampToValueAtTime(Math.max(20, to), t0 + dur);
  }
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.012, dur / 3));
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function thud(c, { at = 0, dur = 0.13, gain = 0.16, freq = 900 }) {
  const t0 = c.currentTime + at;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c);
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  filter.frequency.exponentialRampToValueAtTime(freq / 2.4, t0 + dur);
  filter.Q.value = 0.9;
  const env = c.createGain();
  env.gain.setValueAtTime(gain, t0);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
  src.stop(t0 + dur);
}

const VOICES = {
  // a wooden click: the piece landing
  move(c) {
    tone(c, { from: 420, to: 190, type: 'triangle', dur: 0.075, gain: 0.16 });
    thud(c, { dur: 0.05, gain: 0.06, freq: 1400 });
  },
  // heavier, lower, with a bit of grit: something was taken
  capture(c) {
    tone(c, { from: 240, to: 90, type: 'square', dur: 0.13, gain: 0.1 });
    thud(c, { dur: 0.15, gain: 0.2, freq: 800 });
  },
  // two clean notes, attention without alarm
  check(c) {
    tone(c, { from: 660, type: 'triangle', dur: 0.09, gain: 0.15 });
    tone(c, { from: 880, type: 'triangle', at: 0.09, dur: 0.11, gain: 0.13 });
  },
  // a short falling phrase: the game is over
  checkmate(c) {
    tone(c, { from: 523, type: 'triangle', dur: 0.16, gain: 0.16 });
    tone(c, { from: 415, type: 'triangle', at: 0.15, dur: 0.16, gain: 0.15 });
    tone(c, { from: 311, type: 'triangle', at: 0.3, dur: 0.34, gain: 0.14 });
    tone(c, { from: 155, type: 'sine', at: 0.3, dur: 0.4, gain: 0.1 });
  },
  // one soft tick, quiet on purpose
  lowtime(c) {
    tone(c, { from: 1046, type: 'sine', dur: 0.06, gain: 0.09 });
  },
};

export function play(kind) {
  if (muted) return false;
  const voice = VOICES[kind];
  if (!voice) return false;
  played += 1;
  lastPlayed = kind;
  const c = audio();
  if (!c) return false;
  try {
    voice(c);
  } catch {
    /* audio is a nicety, never a reason to break the board */
  }
  return true;
}
