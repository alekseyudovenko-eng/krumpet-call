// Мягкий звонок без внешних файлов — простой колокольчик на Web Audio API.
let ctx = null;
let timer = null;

function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

// Один мягкий «дзынь»: две ноты, быстрая атака, плавное затухание — не резкий и не электронный.
function chime(freqs, startAt, gain = 0.16) {
  const c = audio();
  freqs.forEach((f, i) => {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.value = f;
    osc.connect(g);
    g.connect(c.destination);
    const t = startAt + i * 0.09;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    osc.start(t);
    osc.stop(t + 1);
  });
}

// Низкий мягкий гудок для исходящего вызова («ждём ответа»).
function burr(startAt) {
  const c = audio();
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = 'sine';
  osc.frequency.value = 330;
  osc.connect(g);
  g.connect(c.destination);
  g.gain.setValueAtTime(0, startAt);
  g.gain.linearRampToValueAtTime(0.1, startAt + 0.05);
  g.gain.setValueAtTime(0.1, startAt + 0.35);
  g.gain.linearRampToValueAtTime(0, startAt + 0.45);
  osc.start(startAt);
  osc.stop(startAt + 0.5);
}

export function startRing(kind) {
  stopRing();
  const c = audio();
  const play = () => {
    const now = c.currentTime + 0.05;
    if (kind === 'incoming') chime([880, 1175], now); // ля-ре, приятный «дзынь-дзынь»
    else burr(now);
  };
  play();
  timer = setInterval(play, kind === 'incoming' ? 2200 : 1500);
}

export function stopRing() {
  if (timer) { clearInterval(timer); timer = null; }
}

// Браузеры (особенно на компьютере) не дают звуку играть, пока на странице не было клика/тача —
// «прогреваем» AudioContext по первому жесту, чтобы к моменту реального звонка звук уже работал.
export function unlockAudioOnFirstGesture() {
  const unlock = () => { audio(); cleanup(); };
  const cleanup = () => ['pointerdown', 'keydown', 'touchstart'].forEach((e) => document.removeEventListener(e, unlock));
  ['pointerdown', 'keydown', 'touchstart'].forEach((e) => document.addEventListener(e, unlock, { once: false, passive: true }));
}
