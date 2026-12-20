// Sky Courier — Aurora Run
// A dusk mail run over a lantern-lit archipelago. Thread the glowing courier
// rings in order, mind your fuel and the crosswind, then put the little
// floatplane down gently on the home runway. Three routes, rising wind.
import { ensureAudio, engineSound, chime, fanfare, thump, alarm } from './audio.js';

const cv = document.getElementById('game');
const g = cv.getContext('2d');
const W = 1280, H = 720, HORIZON = 300;

// ---------- deterministic scenery ----------
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const rand = rng(20261220);
const islands = [];
for (let i = 0; i < 46; i++) {
  islands.push({
    x: (rand() - 0.5) * 9000, z: 400 + rand() * 11000,
    r: 260 + rand() * 620, peak: 60 + rand() * 190,
    hue: 150 + rand() * 60, lamps: 3 + Math.floor(rand() * 7),
  });
}
const stars = Array.from({ length: 170 }, () => ({ x: rand() * W, y: rand() * 300, r: rand() * 1.6 + 0.4, tw: rand() * 6.28 }));
const clouds = Array.from({ length: 26 }, () => ({ x: (rand() - 0.5) * 7000, z: 600 + rand() * 9000, y: 620 + rand() * 420, s: 120 + rand() * 260 }));

// ---------- routes ----------
const ROUTES = [
  { name: 'Route 1 · Lantern Bay', rings: 5, wind: 0.0, fuel: 100 },
  { name: 'Route 2 · Gullwind Strait', rings: 7, wind: 0.55, fuel: 92 },
  { name: 'Route 3 · Aurora Shelf', rings: 9, wind: 1.05, fuel: 85 },
];

const S = {
  mode: 'title', route: 0, t: 0, msg: '', msgT: 0, score: 0, best: 0,
  plane: null, rings: [], next: 0, delivered: 0, shake: 0, result: null,
};
const keys = {};
let drag = null;

function newFlight(routeIdx) {
  const route = ROUTES[routeIdx];
  S.route = routeIdx; S.next = 0; S.delivered = 0; S.result = null; S.shake = 0;
  S.plane = {
    x: 0, z: 0, alt: 420, heading: 0, speed: 118, throttle: 0.62,
    pitch: 0, bank: 0, fuel: route.fuel, vy: 0,
  };
  S.rings = [];
  let x = 0, z = 1500, alt = 430;
  for (let i = 0; i < route.rings; i++) {
    x += (rand() - 0.5) * 1500; x = Math.max(-1900, Math.min(1900, x));
    alt = Math.max(240, Math.min(760, alt + (rand() - 0.5) * 300));
    S.rings.push({ x, z, alt, r: 95, done: false });
    z += 1350 + rand() * 500;
  }
  S.runway = { x: 0, z: z + 1600, len: 900, wid: 90 };
  S.mode = 'fly';
  say(route.name + ' — thread ' + route.rings + ' rings, then land on the lit runway');
}
function say(m) { S.msg = m; S.msgT = 4.2; }

// ---------- input ----------
addEventListener('keydown', (e) => {
  keys[e.key.toLowerCase()] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
  ensureAudio();
  if (e.key === 'Enter') {
    if (S.mode === 'title') { S.score = 0; newFlight(0); }
    else if (S.mode === 'over') { S.score = 0; newFlight(0); }
    else if (S.mode === 'landed') {
      if (S.route < 2) newFlight(S.route + 1); else { S.mode = 'title'; }
    }
  }
  if (e.key.toLowerCase() === 'r' && (S.mode === 'fly' || S.mode === 'over')) newFlight(S.route);
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
cv.addEventListener('pointerdown', (e) => { ensureAudio(); drag = { x: e.clientX, y: e.clientY }; });
addEventListener('pointerup', () => { drag = null; });
addEventListener('pointermove', (e) => {
  if (!drag || !S.plane) return;
  const p = S.plane;
  p.bank = clamp(p.bank + (e.clientX - drag.x) * 0.004, -1, 1);
  p.pitch = clamp(p.pitch - (e.clientY - drag.y) * 0.004, -1, 1);
  drag = { x: e.clientX, y: e.clientY };
});
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- simulation ----------
function step(dt) {
  S.t += dt;
  if (S.msgT > 0) S.msgT -= dt;
  if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 2.2);
  if (S.mode !== 'fly') { engineSound(0, false); return; }
  const p = S.plane, route = ROUTES[S.route];

  const rollIn = (keys['arrowleft'] || keys['a'] ? -1 : 0) + (keys['arrowright'] || keys['d'] ? 1 : 0);
  const pitchIn = (keys['arrowup'] || keys['w'] ? 1 : 0) + (keys['arrowdown'] || keys['s'] ? -1 : 0);
  if (rollIn) p.bank = clamp(p.bank + rollIn * dt * 2.4, -1, 1);
  else if (!drag) p.bank = lerp(p.bank, 0, dt * 1.6);
  if (pitchIn) p.pitch = clamp(p.pitch + pitchIn * dt * 2.2, -1, 1);
  else if (!drag) p.pitch = lerp(p.pitch, 0, dt * 1.4);
  if (keys['shift']) p.throttle = clamp(p.throttle + dt * 0.55, 0, 1);
  if (keys['control']) p.throttle = clamp(p.throttle - dt * 0.55, 0, 1);

  const targetSpeed = 42 + p.throttle * 165 - p.pitch * 26;
  p.speed = lerp(p.speed, targetSpeed, dt * 0.7);
  p.heading += p.bank * dt * 0.55 * (120 / Math.max(60, p.speed));
  p.vy = p.pitch * 95 - Math.max(0, 78 - p.speed) * 1.15; // stall sink
  p.alt += p.vy * dt;
  const windX = Math.sin(S.t * 0.35) * route.wind * 26;
  p.x += Math.sin(p.heading) * p.speed * dt + windX * dt;
  p.z += Math.cos(p.heading) * p.speed * dt;
  p.fuel = Math.max(0, p.fuel - dt * (0.55 + p.throttle * 1.15));
  if (p.fuel <= 0) { p.throttle = 0; if (Math.floor(S.t * 2) % 4 === 0) alarm(); }
  engineSound(p.throttle, true);

  // rings
  const ring = S.rings[S.next];
  if (ring && Math.abs(p.z - ring.z) < 46) {
    const dx = p.x - ring.x, dy = p.alt - ring.alt;
    if (Math.hypot(dx, dy) < ring.r) {
      ring.done = true; S.next++; S.delivered++;
      const bonus = Math.round(120 + p.speed * 0.4);
      S.score += bonus; chime();
      say(S.next >= S.rings.length ? 'All parcels away — line up on the runway lights' :
        'Parcel delivered +' + bonus + ' · ' + (S.rings.length - S.next) + ' rings to go');
    } else if (p.z > ring.z + 40) {
      say('Missed the ring — circle back, courier');
    }
  }

  // ground / landing
  const rw = S.runway;
  const overRunway = Math.abs(p.x - rw.x) < rw.wid && p.z > rw.z && p.z < rw.z + rw.len;
  if (p.alt <= 26) {
    if (overRunway && S.next >= S.rings.length && p.speed < 132 && p.vy > -46) {
      p.alt = 26;
      const smooth = Math.round(clamp(300 - Math.abs(p.vy) * 4 - Math.max(0, p.speed - 95) * 2, 60, 300));
      S.score += smooth + Math.round(p.fuel * 3);
      S.best = Math.max(S.best, S.score);
      S.result = { smooth, fuel: Math.round(p.fuel) };
      S.mode = 'landed'; thump(); fanfare();
    } else if (overRunway && S.next < S.rings.length) {
      crash('You landed with parcels still aboard');
    } else if (p.speed >= 132 || p.vy <= -46) {
      crash(p.vy <= -46 ? 'Too steep — the floats dug in' : 'Too fast for the strip');
    } else {
      crash('Down in the bay, short of the lights');
    }
  }
  if (p.alt > 1250) { p.alt = 1250; say('Ceiling of the mail lane — ease her down'); }
}
function crash(why) {
  S.mode = 'over'; S.shake = 1; S.result = { why };
  thump(); engineSound(0, false);
}

// ---------- projection ----------
// Camera sits behind/above the plane; world points rotate by -heading.
function project(wx, wz, wy) {
  const p = S.plane;
  const dx = wx - p.x, dz = wz - p.z;
  const c = Math.cos(-p.heading), s = Math.sin(-p.heading);
  const rx = dx * c - dz * s, rz = dx * s + dz * c;
  if (rz < 24) return null;
  const f = 620 / rz;
  return { x: W / 2 + rx * f, y: HORIZON + (p.alt + 46 - wy) * f, f, rz };
}

// ---------- drawing ----------
function sky() {
  const grad = g.createLinearGradient(0, 0, 0, HORIZON + 60);
  grad.addColorStop(0, '#0a1030'); grad.addColorStop(0.45, '#27306b');
  grad.addColorStop(0.78, '#8a4a7d'); grad.addColorStop(1, '#f2a65e');
  g.fillStyle = grad; g.fillRect(0, 0, W, HORIZON + 60);
  for (const st of stars) {
    g.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(S.t * 0.8 + st.tw)) * (1 - st.y / 340);
    g.fillStyle = '#eaf0ff'; g.beginPath(); g.arc(st.x, st.y, st.r, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  // aurora ribbons
  for (let band = 0; band < 3; band++) {
    g.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const y = 66 + band * 34 + Math.sin(x * 0.006 + S.t * 0.35 + band * 1.7) * 26;
      x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.strokeStyle = ['rgba(90,255,190,.34)', 'rgba(120,200,255,.26)', 'rgba(200,140,255,.20)'][band];
    g.lineWidth = 17 - band * 4; g.lineCap = 'round'; g.stroke();
  }
  // low sun
  const sun = g.createRadialGradient(1010, HORIZON - 26, 4, 1010, HORIZON - 26, 150);
  sun.addColorStop(0, 'rgba(255,224,160,.95)'); sun.addColorStop(0.25, 'rgba(255,170,90,.55)');
  sun.addColorStop(1, 'rgba(255,140,80,0)');
  g.fillStyle = sun; g.fillRect(830, HORIZON - 190, 380, 230);
  g.fillStyle = '#ffe9b8'; g.beginPath(); g.arc(1010, HORIZON - 26, 27, 0, 7); g.fill();
}

function sea() {
  const grad = g.createLinearGradient(0, HORIZON, 0, H);
  grad.addColorStop(0, '#5d4a86'); grad.addColorStop(0.25, '#2c3a74'); grad.addColorStop(1, '#101c44');
  g.fillStyle = grad; g.fillRect(0, HORIZON, W, H - HORIZON);
  // sun glitter path
  g.save(); g.globalAlpha = 0.5;
  for (let i = 0; i < 60; i++) {
    const y = HORIZON + 6 + i * 7, wdt = 26 + i * 3.4;
    g.fillStyle = i % 2 ? 'rgba(255,190,110,.35)' : 'rgba(255,220,160,.22)';
    const off = Math.sin(i * 12.9898 + Math.floor(S.t * 3)) * 22;
    g.fillRect(1010 - wdt / 2 + off, y, wdt, 2.4);
  }
  g.restore();
}

function drawWorld() {
  const items = [];
  for (const isl of islands) { const q = project(isl.x, isl.z, 0); if (q) items.push({ q, isl }); }
  for (const cl of clouds) { const q = project(cl.x, cl.z, cl.y); if (q) items.push({ q, cl }); }
  for (const ring of S.rings) { const q = project(ring.x, ring.z, ring.alt); if (q) items.push({ q, ring }); }
  const rw = S.runway;
  items.sort((a, b) => b.q.rz - a.q.rz);
  // runway strip first (flat on the sea)
  drawRunway(rw);
  for (const it of items) {
    if (it.isl) drawIsland(it.isl, it.q);
    else if (it.cl) drawCloud(it.cl, it.q);
    else if (it.ring) drawRing(it.ring, it.q);
  }
}

function drawIsland(isl, q) {
  const wdt = isl.r * q.f, peakH = isl.peak * q.f;
  if (wdt < 3 || q.x < -wdt || q.x > W + wdt) return;
  g.fillStyle = 'rgba(16,34,52,.92)';
  g.beginPath(); g.ellipse(q.x, q.y, wdt, Math.max(2, wdt * 0.16), 0, 0, 7); g.fill();
  const grad = g.createLinearGradient(q.x, q.y - peakH, q.x, q.y);
  grad.addColorStop(0, `hsl(${isl.hue} 42% 34%)`); grad.addColorStop(1, `hsl(${isl.hue} 46% 17%)`);
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(q.x - wdt * 0.72, q.y);
  g.quadraticCurveTo(q.x - wdt * 0.2, q.y - peakH * 0.92, q.x, q.y - peakH);
  g.quadraticCurveTo(q.x + wdt * 0.34, q.y - peakH * 0.7, q.x + wdt * 0.72, q.y);
  g.closePath(); g.fill();
  // village lanterns
  for (let i = 0; i < isl.lamps; i++) {
    const lx = q.x + Math.sin(i * 47.3 + isl.x) * wdt * 0.5;
    const ly = q.y - peakH * (0.12 + (i % 3) * 0.13);
    g.fillStyle = 'rgba(255,205,120,.95)';
    g.beginPath(); g.arc(lx, ly, Math.max(1, 2.6 * q.f), 0, 7); g.fill();
  }
}

function drawCloud(cl, q) {
  const wdt = cl.s * q.f;
  if (wdt < 6) return;
  g.fillStyle = 'rgba(240,225,245,.34)';
  for (const [ox, oy, s] of [[0, 0, 1], [-0.55, 0.16, 0.7], [0.55, 0.14, 0.75], [0.1, -0.22, 0.62]]) {
    g.beginPath(); g.ellipse(q.x + ox * wdt, q.y + oy * wdt * 0.4, wdt * s * 0.62, wdt * s * 0.2, 0, 0, 7); g.fill();
  }
}

function drawRing(ring, q) {
  const idx = S.rings.indexOf(ring);
  const isNext = idx === S.next && S.mode === 'fly';
  const r = ring.r * q.f;
  if (r < 2) return;
  const pulse = isNext ? 1 + Math.sin(S.t * 5) * 0.05 : 1;
  g.save();
  g.shadowColor = ring.done ? 'rgba(120,255,170,.0)' : isNext ? 'rgba(255,190,80,.95)' : 'rgba(140,200,255,.7)';
  g.shadowBlur = isNext ? 26 : 12;
  g.strokeStyle = ring.done ? 'rgba(130,255,180,.4)' : isNext ? '#ffc65e' : 'rgba(150,205,255,.85)';
  g.lineWidth = Math.max(2, 7 * q.f);
  g.beginPath(); g.arc(q.x, q.y, r * pulse, 0, 7); g.stroke();
  g.shadowBlur = 0;
  // lantern beads around the ring
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + S.t * 0.4;
    g.fillStyle = ring.done ? 'rgba(160,255,200,.5)' : '#ffe2a0';
    g.beginPath(); g.arc(q.x + Math.cos(a) * r * pulse, q.y + Math.sin(a) * r * pulse, Math.max(1.2, 3.4 * q.f), 0, 7); g.fill();
  }
  if (isNext) {
    g.fillStyle = '#fff3d6'; g.font = `700 ${Math.max(13, 30 * q.f)}px "Segoe UI", sans-serif`;
    g.textAlign = 'center';
    g.fillText('▼ ' + Math.max(0, Math.round(q.rz)) + ' m', q.x, q.y - r - 14);
  }
  g.restore();
}

function drawRunway(rw) {
  const corners = [
    project(rw.x - rw.wid, rw.z, 0), project(rw.x + rw.wid, rw.z, 0),
    project(rw.x + rw.wid, rw.z + rw.len, 0), project(rw.x - rw.wid, rw.z + rw.len, 0),
  ];
  if (corners.some((c) => !c)) return;
  g.fillStyle = '#232a3d';
  g.beginPath();
  corners.forEach((c, i) => (i === 0 ? g.moveTo(c.x, c.y) : g.lineTo(c.x, c.y)));
  g.closePath(); g.fill();
  // centreline dashes + edge lights
  for (let i = 0; i <= 12; i++) {
    const z = rw.z + (rw.len * i) / 12;
    const c = project(rw.x, z, 0), l = project(rw.x - rw.wid, z, 0), r = project(rw.x + rw.wid, z, 0);
    if (!c || !l || !r) continue;
    if (i % 2 === 0) { g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(c.x - 2 * c.f, c.y - 1, 4 * c.f, Math.max(1.5, 26 * c.f)); }
    g.fillStyle = '#ffd98a';
    g.beginPath(); g.arc(l.x, l.y, Math.max(1.4, 4 * l.f), 0, 7); g.fill();
    g.beginPath(); g.arc(r.x, r.y, Math.max(1.4, 4 * r.f), 0, 7); g.fill();
  }
  const near = corners[0];
  if (S.next >= S.rings.length && S.mode === 'fly') {
    g.fillStyle = '#ffe9b8'; g.font = '700 17px "Segoe UI", sans-serif'; g.textAlign = 'center';
    g.fillText('▼ HOME STRIP — slow & gentle', (corners[0].x + corners[1].x) / 2, Math.min(corners[0].y, corners[1].y) - 16);
  }
  void near;
}

function drawPlane() {
  const p = S.plane;
  const bob = Math.sin(S.t * 2.1) * 5;
  const cx = W / 2 + p.bank * 46, cy = 512 + bob - p.pitch * 26;
  g.save();
  g.translate(cx, cy);
  g.rotate(p.bank * 0.42);
  // wings
  const wingGrad = g.createLinearGradient(-260, 0, 260, 0);
  wingGrad.addColorStop(0, '#b8433a'); wingGrad.addColorStop(0.5, '#e8e2d4'); wingGrad.addColorStop(1, '#b8433a');
  g.fillStyle = wingGrad;
  g.beginPath();
  g.moveTo(-268, 26); g.quadraticCurveTo(-120, -16, -34, -6);
  g.lineTo(34, -6); g.quadraticCurveTo(120, -16, 268, 26);
  g.quadraticCurveTo(120, 40, 0, 34); g.quadraticCurveTo(-120, 40, -268, 26);
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(60,30,30,.45)'; g.lineWidth = 2; g.stroke();
  // wingtip lanterns
  for (const sx of [-262, 262]) {
    g.fillStyle = sx < 0 ? '#ff5d5d' : '#62ffa8';
    g.shadowColor = g.fillStyle; g.shadowBlur = 16;
    g.beginPath(); g.arc(sx, 24, 6, 0, 7); g.fill(); g.shadowBlur = 0;
  }
  // tail
  g.fillStyle = '#c94f43';
  g.beginPath(); g.moveTo(-16, 66); g.lineTo(0, 6); g.lineTo(16, 66); g.lineTo(52, 84); g.lineTo(-52, 84); g.closePath(); g.fill();
  // fuselage
  const body = g.createLinearGradient(0, -58, 0, 92);
  body.addColorStop(0, '#fdf6e3'); body.addColorStop(0.55, '#e8dcc0'); body.addColorStop(1, '#b8a888');
  g.fillStyle = body;
  g.beginPath(); g.ellipse(0, 16, 37, 82, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(90,70,40,.4)'; g.stroke();
  // mail stripe + parcels
  g.fillStyle = '#b8433a'; g.fillRect(-37, 30, 74, 13);
  g.fillStyle = '#8a5a2b';
  g.fillRect(-58, 44, 34, 26); g.fillRect(24, 44, 34, 26);
  g.strokeStyle = '#5d3c1a'; g.strokeRect(-58, 44, 34, 26); g.strokeRect(24, 44, 34, 26);
  // canopy with lit instruments glow
  const can = g.createRadialGradient(-8, -34, 4, 0, -26, 40);
  can.addColorStop(0, '#cfe9ff'); can.addColorStop(0.6, '#5d84b8'); can.addColorStop(1, '#2c4470');
  g.fillStyle = can;
  g.beginPath(); g.ellipse(0, -28, 25, 34, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,214,130,.9)';
  for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-14 + i * 7, -8, 2.1, 0, 7); g.fill(); }
  // propeller blur
  g.save(); g.globalAlpha = 0.35 + p.throttle * 0.3;
  g.fillStyle = '#2b2f3a';
  g.beginPath(); g.ellipse(0, -66, 74, 9, Math.sin(S.t * 46) * 0.16, 0, 7); g.fill();
  g.restore();
  g.fillStyle = '#3a3f4d'; g.beginPath(); g.arc(0, -66, 9, 0, 7); g.fill();
  // floats
  g.fillStyle = '#7d8aa0';
  for (const sx of [-64, 64]) {
    g.beginPath(); g.ellipse(sx, 92, 15, 46, 0, 0, 7); g.fill();
    g.fillRect(sx - 3, 52, 6, 30);
  }
  g.restore();
}

// ---------- HUD ----------
function panel(x, y, w, h) {
  g.fillStyle = 'rgba(10,16,38,.62)';
  g.strokeStyle = 'rgba(150,180,255,.35)'; g.lineWidth = 1.5;
  g.beginPath(); g.roundRect(x, y, w, h, 12); g.fill(); g.stroke();
}
function gauge(cx, cy, r, frac, label, value, color) {
  g.strokeStyle = 'rgba(200,215,255,.25)'; g.lineWidth = 7;
  g.beginPath(); g.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
  g.strokeStyle = color;
  g.beginPath(); g.arc(cx, cy, r, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * clamp(frac, 0, 1))); g.stroke();
  g.fillStyle = '#fff'; g.font = '700 21px "Segoe UI", sans-serif'; g.textAlign = 'center';
  g.fillText(value, cx, cy + 5);
  g.fillStyle = 'rgba(210,225,255,.8)'; g.font = '600 11px "Segoe UI", sans-serif';
  g.fillText(label, cx, cy + r + 16);
}
function hud() {
  const p = S.plane;
  // compass strip
  panel(W / 2 - 230, 14, 460, 44);
  const hdg = ((p.heading * 180 / Math.PI) % 360 + 360) % 360;
  g.save(); g.beginPath(); g.rect(W / 2 - 222, 18, 444, 36); g.clip();
  g.font = '700 16px "Segoe UI", sans-serif'; g.textAlign = 'center';
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = -90; d <= 90; d += 15) {
    const deg = Math.round((hdg + d) / 15) * 15;
    const x = W / 2 + (deg - hdg) * 3.4;
    const norm = ((deg % 360) + 360) % 360;
    g.fillStyle = names[norm] ? '#ffd98a' : 'rgba(210,225,255,.75)';
    g.fillText(names[norm] || String(norm), x, 42);
  }
  g.restore();
  g.fillStyle = '#ffc65e';
  g.beginPath(); g.moveTo(W / 2 - 7, 58); g.lineTo(W / 2 + 7, 58); g.lineTo(W / 2, 48); g.closePath(); g.fill();

  // left instruments
  panel(16, H - 168, 316, 152);
  gauge(78, H - 102, 42, p.alt / 1000, 'ALTITUDE m', String(Math.max(0, Math.round(p.alt))), '#7fd4ff');
  gauge(190, H - 102, 42, p.speed / 220, 'SPEED km/h', String(Math.round(p.speed)), p.speed < 80 ? '#ff7d6b' : '#8dffb0');
  gauge(292, H - 102, 30, p.fuel / 100, 'FUEL', String(Math.round(p.fuel)), p.fuel < 22 ? '#ff7d6b' : '#ffd98a');
  if (p.speed < 80 && S.mode === 'fly') {
    g.fillStyle = '#ff8a75'; g.font = '800 17px "Segoe UI", sans-serif'; g.textAlign = 'center';
    g.fillText('⚠ STALL — nose down / more throttle', 174, H - 178);
  }

  // right: route progress + throttle
  panel(W - 332, H - 168, 316, 152);
  g.fillStyle = '#ffe9b8'; g.font = '700 16px "Segoe UI", sans-serif'; g.textAlign = 'left';
  g.fillText(ROUTES[S.route].name, W - 312, H - 138);
  g.fillStyle = '#eaf0ff'; g.font = '600 15px "Segoe UI", sans-serif';
  g.fillText('Parcels  ' + S.delivered + ' / ' + S.rings.length, W - 312, H - 112);
  for (let i = 0; i < S.rings.length; i++) {
    g.fillStyle = S.rings[i].done ? '#62ffa8' : i === S.next ? '#ffc65e' : 'rgba(200,215,255,.35)';
    g.beginPath(); g.arc(W - 300 + i * 26, H - 88, 8, 0, 7); g.fill();
    g.fillStyle = '#10203c'; g.font = '800 10px "Segoe UI", sans-serif'; g.textAlign = 'center';
    g.fillText('✉', W - 300 + i * 26, H - 84);
    g.textAlign = 'left';
  }
  g.fillStyle = '#eaf0ff'; g.font = '600 15px "Segoe UI", sans-serif';
  const wind = Math.sin(S.t * 0.35) * ROUTES[S.route].wind;
  g.fillText('Score  ' + S.score + '   Wind ' + (Math.abs(wind) < 0.05 ? 'calm' : (wind > 0 ? '→ ' : '← ') + Math.abs(wind * 26).toFixed(0) + ' km/h'), W - 312, H - 54);
  g.fillText('Throttle', W - 312, H - 30);
  g.fillStyle = 'rgba(200,215,255,.25)'; g.fillRect(W - 228, H - 42, 196, 12);
  g.fillStyle = '#ffc65e'; g.fillRect(W - 228, H - 42, 196 * p.throttle, 12);

  // artificial horizon mini
  panel(16, 14, 132, 104);
  g.save(); g.beginPath(); g.roundRect(24, 22, 116, 88, 9); g.clip();
  g.translate(82, 66); g.rotate(-p.bank * 0.6); g.translate(0, p.pitch * 22);
  g.fillStyle = '#3d6fb8'; g.fillRect(-90, -70, 180, 70);
  g.fillStyle = '#7a5230'; g.fillRect(-90, 0, 180, 70);
  g.fillStyle = '#fff'; g.fillRect(-90, -1.5, 180, 3);
  g.restore();
  g.strokeStyle = '#ffd98a'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(52, 66); g.lineTo(74, 66); g.lineTo(82, 73); g.lineTo(90, 66); g.lineTo(112, 66); g.stroke();

  if (S.msgT > 0 && S.msg) {
    g.globalAlpha = clamp(S.msgT, 0, 1);
    panel(W / 2 - 340, 70, 680, 42);
    g.fillStyle = '#fff3d6'; g.font = '600 18px "Segoe UI", sans-serif'; g.textAlign = 'center';
    g.fillText(S.msg, W / 2, 97);
    g.globalAlpha = 1;
  }
}

// ---------- screens ----------
function banner(title, lines, foot) {
  g.fillStyle = 'rgba(6,10,28,.55)'; g.fillRect(0, 0, W, H);
  panel(W / 2 - 430, 128, 860, 400);
  g.textAlign = 'center';
  g.fillStyle = '#ffd98a'; g.font = '800 58px Georgia, serif';
  g.fillText(title, W / 2, 216);
  g.fillStyle = '#eaf0ff'; g.font = '500 21px "Segoe UI", sans-serif';
  lines.forEach((ln, i) => g.fillText(ln, W / 2, 276 + i * 34));
  g.fillStyle = '#8dffb0'; g.font = '700 23px "Segoe UI", sans-serif';
  g.fillText(foot, W / 2, 486);
}

function draw() {
  g.save();
  if (S.shake > 0) g.translate((Math.random() - 0.5) * 16 * S.shake, (Math.random() - 0.5) * 12 * S.shake);
  sky(); sea();
  if (S.plane) { drawWorld(); drawPlane(); }
  g.restore();
  if (S.mode === 'title') {
    banner('Sky Courier', [
      '— A U R O R A   R U N —',
      'Dusk mail over the lantern archipelago. Thread every glowing',
      'courier ring in order, watch fuel, wind and airspeed, then',
      'set the floatplane down gently on the home strip.',
      '',
      'Arrows / WASD fly · Shift / Ctrl throttle · drag to steer',
    ], 'Press ENTER to take off');
  } else if (S.mode === 'landed') {
    banner('Delivered!', [
      ROUTES[S.route].name + ' complete — every parcel home.',
      'Touchdown bonus +' + S.result.smooth + ' · fuel left ' + S.result.fuel + '%',
      'Score ' + S.score + (S.best ? ' · best ' + S.best : ''),
      S.route < 2 ? 'Next: ' + ROUTES[S.route + 1].name + ' (more wind, tighter fuel)' : 'All three routes flown. The aurora salutes you, courier.',
    ], S.route < 2 ? 'Press ENTER for the next route' : 'Press ENTER to fly again');
    hud();
  } else if (S.mode === 'over') {
    banner('Down in the bay', [
      S.result.why + '.',
      'Parcels delivered ' + S.delivered + ' / ' + S.rings.length + ' · score ' + S.score,
      'The lantern boats will tow her in by morning.',
    ], 'Press R to refly this route · ENTER for Route 1');
    hud();
  } else {
    hud();
  }
}

// ---------- screenshot staging (?shot=title|rings|landing|win) ----------
function stageShot(name) {
  newFlight(0);
  const p = S.plane;
  if (name === 'title') { S.mode = 'title'; p.z = 900; p.alt = 460; }
  if (name === 'rings') {
    p.z = S.rings[1].z - 1050; p.x = S.rings[1].x - 260; p.alt = S.rings[1].alt + 30;
    p.bank = 0.35; p.speed = 146; p.throttle = 0.74; S.rings[0].done = true; S.next = 1; S.delivered = 1;
    S.score = 184; say('Parcel delivered +184 · 4 rings to go');
  }
  if (name === 'landing') {
    S.rings.forEach((r) => { r.done = true; }); S.next = S.rings.length; S.delivered = S.rings.length;
    p.z = S.runway.z - 1250; p.x = 60; p.alt = 210; p.speed = 104; p.throttle = 0.34; p.pitch = -0.18;
    S.score = 812; say('All parcels away — line up on the runway lights');
  }
  if (name === 'win') {
    S.rings.forEach((r) => { r.done = true; }); S.next = S.rings.length; S.delivered = S.rings.length;
    p.z = S.runway.z + 320; p.alt = 60; p.speed = 88; p.throttle = 0.2;
    S.score = 1246; S.best = 1246; S.result = { smooth: 268, fuel: 41 }; S.mode = 'landed';
  }
  S.t = 7.3;
  draw();
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  stageShot(shot);
} else {
  newFlight(0); S.mode = 'title';
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    step(dt); draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
