'use strict';
const $ = id => document.getElementById(id);
const cv = $('sky'), g = cv.getContext('2d');
let W = 0, H = 0, t = 0, last = 0, mode = 'menu', rival = 0, lives = 3, callT = 0, muted = false, ac = null;
const keys = {}, held = { dheel: false, taan: false };
let drag = null, loose = [], me, foe;

const RIVALS = [
  { name: 'Tuni, next roof', col: '#1f9e89', hp: 70, power: 14, swap: 2.6 },
  { name: 'Rafiq the tailor', col: '#3454d1', hp: 85, power: 17, swap: 2.2 },
  { name: 'Lalbagh twins', col: '#7b2cbf', hp: 100, power: 20, swap: 1.9 },
  { name: 'Bulbul Ustad', col: '#1b1b1b', hp: 120, power: 23, swap: 1.6 },
  { name: 'Shakrain Champion', col: '#d7263d', hp: 140, power: 26, swap: 1.35 }
];

function resize() {
  const d = Math.min(devicePixelRatio || 1, 2);
  W = cv.clientWidth; H = cv.clientHeight;
  cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('resize', resize);

function tone(f, dur, type = 'triangle', vol = .08, to = f) {
  if (muted || !ac) return;
  const o = ac.createOscillator(), v = ac.createGain(), n = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + dur);
  v.gain.setValueAtTime(vol, n); v.gain.exponentialRampToValueAtTime(.001, n + dur);
  o.connect(v).connect(ac.destination); o.start(n); o.stop(n + dur);
}
function say(msg, sec = 1.6) { $('call').textContent = msg; callT = sec; }

function spawnFoe() {
  const r = RIVALS[rival % RIVALS.length], loop = Math.floor(rival / RIVALS.length);
  const side = rival % 2 ? 1 : -1;
  foe = { ...r, max: r.hp + loop * 30, hp: r.hp + loop * 30, power: r.power + loop * 3,
    side, x: .5 + side * .22, y: .3, bx: side > 0 ? .08 : .92, move: 'taan', next: r.swap, warn: false };
  $('round').textContent = `Rival ${rival + 1}`;
  say(`${r.name} takes the sky`, 2.2);
}
function freshKite() { me = { x: .5, y: .46, vx: 0, vy: 0, hp: 100, crossing: false, safe: 1.5 }; }

function start() {
  try { ac = ac || new AudioContext(); ac.resume(); } catch (e) { ac = null; }
  rival = 0; lives = 3; loose = []; mode = 'play'; freshKite(); spawnFoe();
  $('panel').hidden = true; $('hud').hidden = false; $('pads').hidden = false;
}
function finish(won) {
  mode = 'menu'; held.dheel = held.taan = false;
  for (const k of ['dheel', 'taan']) $(k).classList.remove('on');
  $('pads').hidden = true; $('how').hidden = true; $('panel').hidden = false; $('call').textContent = '';
  $('title').textContent = won ? 'Sky King' : 'Bhokatta';
  $('text').textContent = won ? 'You cut all five rivals. The whole para is shouting your name.'
    : `Your last kite drifts over the rooftops. Rivals cut: ${rival}.`;
  $('go').textContent = 'Fly again';
}

/* string runs from the roof to the kite, sagging a little */
function line(bx, k, sag) {
  const ax = bx * W, ay = H * .86, cx = k.x * W, cy = k.y * H + 22;
  const mx = (ax + cx) / 2, my = (ay + cy) / 2 + sag, p = [];
  for (let i = 0; i <= 18; i++) {
    const s = i / 18, a = (1 - s) * (1 - s), b = 2 * (1 - s) * s, c = s * s;
    p.push([a * ax + b * mx + c * cx, a * ay + b * my + c * cy]);
  }
  return p;
}
function cross(p, q) {
  for (let i = 1; i < p.length; i++) for (let j = 1; j < q.length; j++) {
    const [x1, y1] = p[i - 1], [x2, y2] = p[i], [x3, y3] = q[j - 1], [x4, y4] = q[j];
    const d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
    if (!d) continue;
    const u = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d;
    const v = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
    if (u >= 0 && u <= 1 && v >= 0 && v <= 1) return [x1 + u * (x2 - x1), y1 + u * (y2 - y1)];
  }
  return null;
}
const myLine = () => line(.5, me, held.taan ? 4 : held.dheel ? 60 : 26);
const foeLine = () => line(foe.bx, foe, foe.move === 'taan' ? 4 : 55);
let spark = null, tick = 0;

function update(dt) {
  const gust = Math.sin(t * .6) * .05 + Math.sin(t * 1.7) * .025;
  let ix = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
  let iy = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
  me.vx += (ix * 1.3 + gust) * dt; me.vy += iy * 1.1 * dt;
  if (drag) { me.vx += (drag.x - me.x) * 7 * dt; me.vy += (drag.y - me.y) * 7 * dt; }
  me.vx *= Math.pow(.08, dt); me.vy *= Math.pow(.08, dt);
  me.x = Math.min(.92, Math.max(.08, me.x + me.vx * dt));
  me.y = Math.min(.66, Math.max(.17, me.y + me.vy * dt));
  me.safe -= dt;

  foe.x = .5 + foe.side * .12 + Math.sin(t * .8) * .2;
  foe.y = .31 + Math.sin(t * 1.25) * .09;
  foe.next -= dt;
  if (foe.next < .55 && !foe.warn) { foe.warn = true; tone(520, .12, 'square', .03); }
  if (foe.next <= 0) { foe.move = foe.move === 'taan' ? 'dheel' : 'taan'; foe.next = foe.swap * (.8 + Math.random() * .5); foe.warn = false; }

  spark = me.safe > 0 ? null : cross(myLine(), foeLine());
  if (spark) {
    if (!me.crossing) say('Strings crossed');
    const mine = held.taan ? 'taan' : held.dheel ? 'dheel' : null;
    const right = foe.move === 'taan' ? 'dheel' : 'taan';
    if (mine === right) { foe.hp -= 34 * dt; me.hp -= foe.power * .2 * dt; }
    else if (mine) { foe.hp -= 6 * dt; me.hp -= foe.power * 1.5 * dt; }
    else { foe.hp -= 7 * dt; me.hp -= foe.power * .7 * dt; }
    tick -= dt;
    if (tick <= 0) { tone(mine === right ? 900 : 180, .05, 'sawtooth', .04); tick = .09; }
  } else if (me.hp < 100) me.hp = Math.min(100, me.hp + 4 * dt);
  me.crossing = !!spark;

  if (foe.hp <= 0) {
    loose.push({ x: foe.x, y: foe.y, col: foe.col, a: 0 });
    tone(330, .5, 'triangle', .12, 880); navigator.vibrate && navigator.vibrate(80);
    rival++;
    if (rival === RIVALS.length) return finish(true);
    spawnFoe(); say('Bhokatta! You cut them loose', 2); me.hp = Math.min(100, me.hp + 35); me.safe = 1.2;
  } else if (me.hp <= 0) {
    loose.push({ x: me.x, y: me.y, col: '#ffb000', a: 0 });
    tone(440, .7, 'triangle', .12, 110); navigator.vibrate && navigator.vibrate([60, 40, 60]);
    lives--;
    if (lives === 0) return finish(false);
    freshKite(); say('Your string snapped. New kite', 2);
  }
  $('foeBar').style.width = Math.max(0, foe.hp / foe.max * 100) + '%';
  $('myBar').style.width = Math.max(0, me.hp) + '%';
  $('lives').textContent = `Kites: ${lives}`;
}

function kite(x, y, r, col, tilt) {
  g.save(); g.translate(x, y); g.rotate(tilt);
  g.fillStyle = col; g.strokeStyle = '#2a1533'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, -r); g.lineTo(r * .9, 0); g.lineTo(0, r); g.lineTo(-r * .9, 0); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#fff4dc'; g.beginPath(); g.arc(0, -r * .25, r * .22, 0, 7); g.fill();
  g.strokeStyle = '#2a1533'; g.beginPath(); g.moveTo(0, -r); g.lineTo(0, r);
  g.moveTo(-r * .9, 0); g.quadraticCurveTo(0, -r * .7, r * .9, 0); g.stroke();
  g.fillStyle = col; g.beginPath(); g.moveTo(0, r * .8); g.lineTo(-r * .35, r * 1.4); g.lineTo(r * .35, r * 1.4); g.fill();
  g.restore();
}
function stroke(p, col) {
  g.strokeStyle = col; g.lineWidth = 1.8; g.beginPath();
  p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
}
function scenery() {
  const s = g.createLinearGradient(0, 0, 0, H);
  s.addColorStop(0, '#3d2a6d'); s.addColorStop(.45, '#c8507a'); s.addColorStop(.75, '#ffb000'); s.addColorStop(1, '#ffd98a');
  g.fillStyle = s; g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(W * .76, H * .6, W * .11, 0, 7); g.fill();
  for (let i = 0; i < 6; i++) kite(((i * 137 + t * (4 + i)) % (W + 60)) - 30, H * (.2 + (i % 4) * .09) + Math.sin(t + i) * 6, 6, 'rgba(42,21,51,.45)', .3);
  const roofs = (base, col, step, seed) => {
    for (let x = -10, i = 0; x < W; x += step, i++) {
      const h = base + ((i * seed) % 7) * H * .012;
      g.fillStyle = col; g.fillRect(x, H - h, step - 3, h); g.fillRect(x + 8, H - h - 12, 16, 12);
      g.fillStyle = '#ffcf5c';
      for (let k = 0; k < 2; k++) if ((i + k) % 3) g.fillRect(x + 10 + k * 22, H - h + 18, 8, 11);
    }
  };
  roofs(H * .16, '#8a3b62', 54, 5); roofs(H * .09, '#2a1533', 70, 3);
}

function draw() {
  scenery();
  if (mode === 'play') {
    const fp = foeLine(), mp = myLine();
    stroke(fp, '#fff4dc'); stroke(mp, '#ffe066');
    kite(foe.x * W, foe.y * H, 24, foe.col, Math.sin(t * 2) * .2);
    kite(me.x * W, me.y * H, 28, '#ffb000', me.vx * 1.4);
    g.font = "800 17px 'Baloo Da 2', cursive"; g.textAlign = 'center';
    const label = (foe.move === 'taan' ? 'PULLING' : 'LETTING GO') + (foe.warn ? ' …' : '');
    const lx = Math.min(W - 70, Math.max(70, foe.x * W)), ly = foe.y * H - 36;
    g.fillStyle = foe.warn ? '#ffb000' : '#fff4dc'; g.fillRect(lx - 60, ly - 18, 120, 25);
    g.fillStyle = '#2a1533'; g.fillText(label, lx, ly);
    if (spark) for (let i = 0; i < 7; i++) {
      g.fillStyle = i % 2 ? '#fff' : '#ffe066';
      g.fillRect(spark[0] + (Math.random() - .5) * 22, spark[1] + (Math.random() - .5) * 22, 4, 4);
    }
  } else kite(W * .5 + Math.sin(t) * 40, H * .1 + Math.sin(t * 2) * 8, 26, '#ffb000', Math.sin(t) * .25);
  loose = loose.filter(k => k.y < 1.1 && k.x < 1.2);
  for (const k of loose) kite(k.x * W, k.y * H, 22, k.col, k.a);
}

function frame(ms) {
  const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; t += dt;
  for (const k of loose) { k.x += .09 * dt; k.y += .1 * dt; k.a += 1.5 * dt; }
  if (callT > 0 && (callT -= dt) <= 0) $('call').textContent = '';
  if (mode === 'play') update(dt);
  draw();
  requestAnimationFrame(frame);
}

const point = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / W, y: (e.clientY - r.top) / H }; };
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); drag = point(e); });
cv.addEventListener('pointermove', e => { if (drag) drag = point(e); });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => drag = null);
function hold(k, on) { held[k] = on; $(k).classList.toggle('on', on); }
for (const k of ['dheel', 'taan']) {
  $(k).addEventListener('pointerdown', e => { $(k).setPointerCapture(e.pointerId); hold(k, true); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $(k).addEventListener(n, () => hold(k, false));
}
const map = { KeyA: 'dheel', KeyD: 'taan' };
addEventListener('keydown', e => { keys[e.key] = true; if (map[e.code]) hold(map[e.code], true); if (e.key.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', e => { keys[e.key] = false; if (map[e.code]) hold(map[e.code], false); });
addEventListener('blur', () => { drag = null; hold('dheel', false); hold('taan', false); for (const k in keys) keys[k] = false; });
$('go').addEventListener('click', start);
$('mute').addEventListener('click', () => { muted = !muted; $('mute').textContent = muted ? 'Sound off' : 'Sound on'; });
resize(); requestAnimationFrame(frame);
