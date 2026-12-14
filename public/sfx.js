// The table's sounds: a piece set down, a piece taken, two quick knocks for a
// castle, a bright pair of notes for a check, a rising run for a promotion, the
// closing phrase for a finished game and a tick when the clock gets thin.
//
// Every sound is built in the browser with the Web Audio API, from noise and
// oscillators, so there are no audio files to load, nothing to license, and the
// same sound whether the phone is on wifi or not. The character is the one
// chess.com uses: a short wooden click for a move, a harder knock for a capture,
// a chime for a check, a descending three-note phrase for the end.
//
// Phones block audio until the person touches the page, so the first tap, key
// or touch anywhere unlocks the context and everything after it plays.

const STORE = 'chessSound';

let ctx = null;
let master = null;
let noise = null;
let muted = readMuted();
let unlocked = false;
const lastAt = new Map();
const log = [];

function readMuted() {
  try {
    return localStorage.getItem(STORE) === 'off';
  } catch {
    return false;
  }
}

function saveMuted() {
  try {
    localStorage.setItem(STORE, muted ? 'off' : 'on');
  } catch {
    /* private mode: the choice just does not survive the tab */
  }
}

function audio() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.85;
  master.connect(ctx.destination);
  return ctx;
}

function noiseBuffer() {
  if (noise) return noise;
  const c = audio();
  const len = Math.floor(c.sampleRate * 0.35);
  noise = c.createBuffer(1, len, c.sampleRate);
  const data = noise.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i += 1) {
    // A touch of smoothing keeps the click woody instead of hissy.
    const white = Math.random() * 2 - 1;
    last = last * 0.35 + white * 0.65;
    data[i] = last * (1 - i / len);
  }
  return noise;
}

// One knock: a band of noise for the click of wood, and a short low sine under
// it for the weight of the piece.
function knock(t, { band = 1700, q = 1.05, dur = 0.042, gain = 0.4, thump = 200, thumpGain = 0.2, thumpDur = 0.075 } = {}) {
  const c = ctx;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer();
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = band;
  bp.Q.value = q;
  const hp = c.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 420;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.0025);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp).connect(hp).connect(g).connect(master);
  src.start(t);
  src.stop(t + dur + 0.02);

  if (thumpGain > 0) {
    const osc = c.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(thump * 1.7, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, thump * 0.72), t + thumpDur);
    const og = c.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.linearRampToValueAtTime(thumpGain, t + 0.005);
    og.gain.exponentialRampToValueAtTime(0.0001, t + thumpDur);
    osc.connect(og).connect(master);
    osc.start(t);
    osc.stop(t + thumpDur + 0.02);
  }
}

function tone(t, { freq, dur = 0.16, gain = 0.2, type = 'triangle', to = null, attack = 0.006, release = 0.09 } = {}) {
  const c = ctx;
  const osc = c.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.setValueAtTime(gain, t + Math.max(attack, dur - release));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.03);
}

const SOUNDS = {
  // A piece put down: one soft wooden click.
  move(t) {
    knock(t, { band: 1750, q: 1.1, dur: 0.042, gain: 0.42, thump: 205, thumpGain: 0.3, thumpDur: 0.085 });
  },
  // A piece taken: the click, then a harder second knock with more weight.
  capture(t) {
    knock(t, { band: 1250, q: 0.9, dur: 0.05, gain: 0.5, thump: 150, thumpGain: 0.42, thumpDur: 0.12 });
    knock(t + 0.038, { band: 1900, q: 1.2, dur: 0.032, gain: 0.24, thump: 0, thumpGain: 0 });
  },
  // Castling: the king, then the rook.
  castle(t) {
    knock(t, { band: 1700, q: 1.1, dur: 0.038, gain: 0.34, thump: 200, thumpGain: 0.18, thumpDur: 0.07 });
    knock(t + 0.085, { band: 1600, q: 1.1, dur: 0.038, gain: 0.32, thump: 190, thumpGain: 0.18, thumpDur: 0.07 });
  },
  // Check: two bright notes, up.
  check(t) {
    knock(t, { band: 2600, q: 1.4, dur: 0.025, gain: 0.16, thumpGain: 0 });
    tone(t, { freq: 987.77, dur: 0.1, gain: 0.19, type: 'triangle' });
    tone(t + 0.085, { freq: 1318.5, dur: 0.16, gain: 0.17, type: 'triangle' });
  },
  // Promotion: a short run up.
  promote(t) {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone(t + i * 0.062, { freq: f, dur: 0.13, gain: 0.15, type: 'triangle' });
    });
  },
  // The game is over: the closing phrase, down and settling.
  gameover(t) {
    knock(t, { band: 900, q: 0.8, dur: 0.05, gain: 0.24, thump: 120, thumpGain: 0.3, thumpDur: 0.16 });
    [440, 349.23, 261.63].forEach((f, i) => {
      tone(t + i * 0.135, { freq: f, dur: i === 2 ? 0.42 : 0.2, gain: 0.17, type: 'triangle' });
    });
  },
  // Thin on time: a quiet tick, once a second.
  lowtime(t) {
    tone(t, { freq: 1180, dur: 0.055, gain: 0.09, type: 'square', release: 0.04 });
  },
  // A move that is not allowed.
  illegal(t) {
    tone(t, { freq: 155, dur: 0.11, gain: 0.13, type: 'square', release: 0.06 });
  },
};

export function play(name) {
  if (muted) return false;
  const make = SOUNDS[name];
  if (!make) return false;
  const c = audio();
  if (!c) return false;
  if (c.state === 'suspended') c.resume().catch(() => {});
  const now = c.currentTime;
  // The same sound twice inside 30ms is one event seen twice, not two moves.
  const prev = lastAt.get(name) || -1;
  if (now - prev < 0.03) return false;
  lastAt.set(name, now);
  try {
    make(now + 0.001);
  } catch {
    return false;
  }
  log.push(name);
  if (log.length > 40) log.shift();
  return true;
}

/** Which sound a finished move makes. Mate ends the game, so it wins. */
export function soundForMove(m) {
  if (!m) return 'move';
  if (m.mate) return 'gameover';
  if (m.check) return 'check';
  if (m.promotion) return 'promote';
  if (typeof m.san === 'string' && m.san.startsWith('O-O')) return 'castle';
  if (m.capture) return 'capture';
  return 'move';
}

/** The first touch, key or click anywhere unlocks audio for the whole visit. */
export function unlock() {
  const c = audio();
  if (!c) return false;
  if (c.state === 'suspended') c.resume().catch(() => {});
  if (!unlocked) {
    unlocked = true;
    // A silent buffer, played from inside the gesture: the shape iOS wants.
    try {
      const b = c.createBuffer(1, 1, c.sampleRate);
      const s = c.createBufferSource();
      s.buffer = b;
      s.connect(c.destination);
      s.start(0);
    } catch {
      /* nothing to do: the context still resumes on its own */
    }
  }
  return true;
}

export function setMuted(next) {
  muted = !!next;
  saveMuted();
  return muted;
}

export function isMuted() {
  return muted;
}

/**
 * Render one sound offline and measure it: how loud it gets, and how long it
 * stays audible. This is how the tests hear the sounds without a speaker.
 */
export async function renderPeak(name, seconds = 0.9) {
  const make = SOUNDS[name];
  if (!make || typeof OfflineAudioContext === 'undefined') return null;
  const rate = 44100;
  const off = new OfflineAudioContext(1, Math.floor(rate * seconds), rate);
  const savedCtx = ctx;
  const savedMaster = master;
  const savedNoise = noise;
  ctx = off;
  noise = null;
  master = off.createGain();
  master.gain.value = 0.85;
  master.connect(off.destination);
  try {
    make(0.001);
  } finally {
    ctx = savedCtx;
    master = savedMaster;
    noise = savedNoise;
  }
  const buf = await off.startRendering();
  const data = buf.getChannelData(0);
  let peak = 0;
  let last = 0;
  for (let i = 0; i < data.length; i += 1) {
    const a = Math.abs(data[i]);
    if (a > peak) peak = a;
    if (a > 0.005) last = i;
  }
  return { peak: Math.round(peak * 1000) / 1000, ms: Math.round((last / rate) * 1000) };
}

export function ready() {
  return unlocked && !!ctx && ctx.state === 'running';
}

/** What has actually played, for the tests and for a quick check on a phone. */
export function played() {
  return log.slice();
}

['pointerdown', 'touchstart', 'keydown', 'click'].forEach((type) => {
  document.addEventListener(type, unlock, { capture: true, passive: true });
});

export const sfx = { play, soundForMove, setMuted, isMuted, unlock, ready, played, renderPeak };
export default sfx;
