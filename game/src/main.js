// Kartografer Kabut — Chart the Fogbound Vale.
// An original open-world charting game: you are the valley's last cartographer.
// Fog swallows every road on the official map, so you walk, ride a hand-cart and
// sail a reed boat across one continuous valley, charting eight landmarks,
// gathering ink shards, and delivering the finished chart to the observatory.
// Static files only, no network, keyboard + mouse, deterministic seeded world.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || '';

let W = 1280, H = 800;
function resize() {
  W = canvas.width = Math.floor(innerWidth * devicePixelRatio);
  H = canvas.height = Math.floor(innerHeight * devicePixelRatio);
}
addEventListener('resize', resize); resize();

// ---------- deterministic random ----------
let seed = 20261225;
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function rr(a, b) { return a + rnd() * (b - a); }
function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }

// ---------- world geometry ----------
const WORLD = { w: 3400, h: 2500 };
// A river bends from the north-west hills to the south-east lake.
function riverX(y) { return 1150 + Math.sin(y / 420) * 330 + Math.sin(y / 137) * 60; }
function riverHalf(y) { return 62 + Math.sin(y / 300) * 16; }
const LAKE = { x: 2620, y: 1980, rx: 520, ry: 330 };
function inLake(x, y) {
  const dx = (x - LAKE.x) / LAKE.rx, dy = (y - LAKE.y) / LAKE.ry;
  return dx * dx + dy * dy < 1;
}
function inWater(x, y) {
  if (inLake(x, y)) return true;
  return Math.abs(x - riverX(y)) < riverHalf(y) && y < 2150;
}
// Roads: polylines the cart loves and the fog hates.
const ROADS = [
  [[420, 2050], [760, 1780], [1080, 1560], [1500, 1420], [1960, 1280], [2380, 1120], [2820, 900]],
  [[760, 1780], [700, 1280], [760, 820], [980, 470], [1420, 330]],
  [[1500, 1420], [1620, 980], [1760, 560], [2100, 380]],
  [[1960, 1280], [2180, 1620], [2320, 1900]],
  [[420, 2050], [980, 2180], [1620, 2240], [2140, 2100]],
];
function distToSeg(px, py, a, b) {
  const vx = b[0] - a[0], vy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((px - a[0]) * vx + (py - a[1]) * vy) / (vx * vx + vy * vy)));
  const dx = px - (a[0] + vx * t), dy = py - (a[1] + vy * t);
  return Math.hypot(dx, dy);
}
function onRoad(x, y) {
  for (const road of ROADS)
    for (let i = 0; i < road.length - 1; i++)
      if (distToSeg(x, y, road[i], road[i + 1]) < 30) return true;
  return false;
}
function elevation(x, y) {
  // Hills rise to the north and west; the south-east sinks to the lake.
  return Math.max(0, (1250 - y) / 1250) * 0.75 + Math.max(0, (900 - x) / 900) * 0.45
       + Math.sin(x / 260) * Math.cos(y / 230) * 0.12;
}

// ---------- landmarks: the eight charting tasks ----------
const LANDMARKS = [
  { id: 'observatory', name: 'Observatory of First Light', x: 1420, y: 300, icon: '🔭', kind: 'dome',
    blurb: 'Deliver the finished chart here.', hue: '#ffd98a' },
  { id: 'bell', name: 'Sunken Bell Tower', x: 760, y: 800, icon: '🔔', kind: 'tower',
    blurb: 'Its bell rings under the fog at dawn.', hue: '#c9b8ff' },
  { id: 'mill', name: 'Windmill of Nine Sails', x: 560, y: 1500, icon: '🌀', kind: 'mill',
    blurb: 'Grinds fog into flour, or so they say.', hue: '#ffe3b3' },
  { id: 'bridge', name: 'Bridge of Two Lanterns', x: 1210, y: 1490, icon: '🏮', kind: 'bridge',
    blurb: 'The only dry crossing of the Sere River.', hue: '#ffb37a' },
  { id: 'stones', name: 'Standing Stones of Aru', x: 2050, y: 640, icon: '🗿', kind: 'stones',
    blurb: 'Older than every map ever drawn here.', hue: '#b8e6c9' },
  { id: 'market', name: 'Fogmarket of Brume', x: 1980, y: 1300, icon: '⛺', kind: 'market',
    blurb: 'Traders sell directions they have not walked.', hue: '#ffc4d6' },
  { id: 'falls', name: 'Whispering Falls', x: 920, y: 420, icon: '💧', kind: 'falls',
    blurb: 'The river is born here, arguing.', hue: '#a8dcff' },
  { id: 'lighthouse', name: 'Lighthouse of the Lake', x: 2820, y: 880, icon: '🗼', kind: 'lighthouse',
    blurb: 'Guides reed boats home through the murk.', hue: '#fff3a6' },
];

// ---------- scatter: forest, rocks, flowers, shards ----------
const trees = [], rocks = [], flowers = [], shards = [], reeds = [];
for (let i = 0; i < 1500; i++) {
  const x = rr(40, WORLD.w - 40), y = rr(40, WORLD.h - 40);
  if (inWater(x, y) || onRoad(x, y)) continue;
  if (LANDMARKS.some(l => Math.hypot(l.x - x, l.y - y) < 120)) continue;
  trees.push({ x, y, s: rr(0.7, 1.5), tone: rnd(), pine: elevation(x, y) > 0.55 || rnd() < 0.35 });
}
for (let i = 0; i < 260; i++) {
  const x = rr(30, WORLD.w - 30), y = rr(30, WORLD.h - 30);
  if (!inWater(x, y)) rocks.push({ x, y, s: rr(0.5, 1.6), a: rr(0, 6.28) });
}
for (let i = 0; i < 700; i++) {
  const x = rr(30, WORLD.w - 30), y = rr(30, WORLD.h - 30);
  if (!inWater(x, y)) flowers.push({ x, y, c: pick(['#ffd166', '#ef476f', '#f8f4ff', '#c77dff', '#ff9e6d']) });
}
for (let i = 0; i < 14; i++) {
  let x, y, guard = 0;
  do { x = rr(150, WORLD.w - 150); y = rr(150, WORLD.h - 150); guard++; }
  while ((inWater(x, y) || onRoad(x, y)) && guard < 60);
  shards.push({ x, y, taken: false, bob: rr(0, 6.28) });
}
for (let i = 0; i < 220; i++) {
  const y = rr(80, 2100), side = rnd() < 0.5 ? -1 : 1;
  reeds.push({ x: riverX(y) + side * (riverHalf(y) + rr(4, 26)), y, s: rr(0.7, 1.3) });
}

// ---------- living things ----------
const npcs = [
  { name: 'Mira the ferryman', x: 1330, y: 1560, c: '#4cc9f0', line: '“The river remembers every crossing.”' },
  { name: 'Old Tam, road-keeper', x: 1960, y: 1360, c: '#f4a261', line: '“Fog took the milestones. Walk anyway.”' },
  { name: 'Sister Wren', x: 790, y: 860, c: '#e9c46a', line: '“Ring the bell and the valley answers.”' },
  { name: 'Pell the ink-grinder', x: 2040, y: 1240, c: '#90e0a8', line: '“Ink shards, friend. Twelve make a chart.”' },
  { name: 'Captain Sora', x: 2760, y: 960, c: '#ff8fab', line: '“My boat fears nothing but shallow maps.”' },
];
for (const n of npcs) { n.homeX = n.x; n.homeY = n.y; n.phase = rr(0, 6.28); }
const deer = Array.from({ length: 16 }, () => ({ x: rr(200, 3200), y: rr(200, 2300), a: rr(0, 6.28), t: rr(0, 9) }));
const birds = Array.from({ length: 22 }, () => ({ x: rr(0, WORLD.w), y: rr(0, WORLD.h), a: rr(0, 6.28), s: rr(26, 48) }));

// ---------- player & game state ----------
const player = {
  x: 470, y: 2020, vx: 0, vy: 0, face: 1, walk: 0,
  mode: 'foot', // foot | cart | boat
  stamina: 100, lantern: true,
};
const cart = { x: 540, y: 1985 };
const boat = { x: 2260, y: 1960 };
const state = {
  started: SHOT !== '' && SHOT !== 'start',
  charted: new Set(), ink: 0, delivered: false,
  fog: new Map(), // cell key -> revealed strength 0..1
  waypoint: null, showMap: SHOT === 'map',
  toast: '', toastT: 0, time: 0.32, // day fraction, starts mid-morning
  weather: 'clear', weatherT: 40, pulse: 0, nearName: '',
};
if (SHOT === 'play') { player.x = 1500; player.y = 1400; player.mode = 'cart'; cart.x = 1500; cart.y = 1400; }
if (SHOT === 'map') { player.x = 1980; player.y = 1300; }
if (SHOT === 'end') {
  player.x = 1420; player.y = 380; state.delivered = true; state.ink = 12;
  for (const l of LANDMARKS) state.charted.add(l.id);
}
for (const l of LANDMARKS) if (SHOT === 'play' || SHOT === 'map') state.charted.add(l.id);
if (SHOT === 'play' || SHOT === 'map') state.ink = 7;

const keys = new Set();
addEventListener('keydown', e => {
  keys.add(e.key.toLowerCase());
  if (e.key === ' ') { e.preventDefault(); chartPulse(); }
  if (e.key.toLowerCase() === 'e') interact();
  if (e.key.toLowerCase() === 'm') state.showMap = !state.showMap;
  if (e.key.toLowerCase() === 'f') player.lantern = !player.lantern;
  if (!state.started && (e.key === 'Enter' || e.key === ' ')) state.started = true;
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', e => {
  if (!state.started) { state.started = true; return; }
  const cam = camera();
  const wx = cam.x + (e.clientX * devicePixelRatio - W / 2) / cam.zoom;
  const wy = cam.y + (e.clientY * devicePixelRatio - H / 2) / cam.zoom;
  state.waypoint = { x: wx, y: wy };
  toast('Waypoint pinned — follow the dotted route.');
});
function toast(msg) { state.toast = msg; state.toastT = 4; statusEl.textContent = msg; }

function camera() {
  const zoom = Math.min(W / 1180, H / 760) * (state.showMap ? 0.62 : 1);
  return { x: player.x, y: player.y, zoom };
}
function revealFog(cx, cy, radius) {
  const cell = 90;
  for (let gx = Math.floor((cx - radius) / cell); gx <= Math.floor((cx + radius) / cell); gx++)
    for (let gy = Math.floor((cy - radius) / cell); gy <= Math.floor((cy + radius) / cell); gy++) {
      const d = Math.hypot(gx * cell + cell / 2 - cx, gy * cell + cell / 2 - cy);
      if (d > radius) continue;
      const k = gx + ',' + gy;
      state.fog.set(k, Math.max(state.fog.get(k) || 0, 1 - d / radius));
    }
}
function chartedPercent() {
  const total = Math.ceil(WORLD.w / 90) * Math.ceil(WORLD.h / 90);
  let sum = 0; for (const v of state.fog.values()) sum += v;
  return Math.min(100, Math.round(100 * sum / total));
}
function chartPulse() {
  if (!state.started || state.pulse > 0) return;
  state.pulse = 1;
  revealFog(player.x, player.y, player.lantern ? 560 : 420);
  toast('Charting pulse — the fog peels back.');
}
function nearestLandmark(maxD) {
  let best = null, bd = maxD;
  for (const l of LANDMARKS) {
    const d = Math.hypot(l.x - player.x, l.y - player.y);
    if (d < bd) { bd = d; best = l; }
  }
  return best;
}
function interact() {
  if (!state.started) { state.started = true; return; }
  const l = nearestLandmark(150);
  if (l && !state.charted.has(l.id)) {
    state.charted.add(l.id);
    revealFog(l.x, l.y, 520);
    toast(`Charted ${l.name} — ${state.charted.size}/8 landmarks. ${l.blurb}`);
    return;
  }
  if (l && l.id === 'observatory' && state.charted.size === 8 && state.ink >= 12 && !state.delivered) {
    state.delivered = true;
    toast('The finished chart is delivered. The vale has a map again!');
    return;
  }
  if (player.mode === 'foot' && Math.hypot(cart.x - player.x, cart.y - player.y) < 80) {
    player.mode = 'cart'; toast('You climb onto the hand-cart. Roads are fast now.');
  } else if (player.mode === 'cart') {
    player.mode = 'foot'; cart.x = player.x + 34; cart.y = player.y + 10;
    toast('You step down from the cart.');
  } else if (player.mode === 'foot' && Math.hypot(boat.x - player.x, boat.y - player.y) < 90) {
    player.mode = 'boat'; toast('You push off in the reed boat. Water is a road too.');
  } else if (player.mode === 'boat') {
    player.mode = 'foot'; boat.x = player.x + 40; boat.y = player.y;
    toast('You beach the reed boat.');
  }
}

// ---------- simulation ----------
let last = performance.now();
function update(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.started && !state.delivered) state.time = (state.time + dt / 240) % 1;
  if (state.toastT > 0) state.toastT -= dt;
  if (state.pulse > 0) state.pulse = Math.max(0, state.pulse - dt * 0.8);
  state.weatherT -= dt;
  if (state.weatherT < 0) {
    state.weather = pick(['clear', 'clear', 'breeze', 'rain', 'thick fog']);
    state.weatherT = rr(35, 70);
    if (state.started) toast('Weather turns: ' + state.weather + '.');
  }
  // movement
  let mx = 0, my = 0;
  if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
  if (keys.has('d') || keys.has('arrowright')) mx += 1;
  if (keys.has('w') || keys.has('arrowup')) my -= 1;
  if (keys.has('s') || keys.has('arrowdown')) my += 1;
  const sprint = keys.has('shift') && player.stamina > 1 && player.mode === 'foot';
  if (sprint && (mx || my)) player.stamina = Math.max(0, player.stamina - dt * 26);
  else player.stamina = Math.min(100, player.stamina + dt * 14);
  let speed = player.mode === 'cart' ? (onRoad(player.x, player.y) ? 330 : 150)
            : player.mode === 'boat' ? 240 : (sprint ? 300 : 185);
  if (player.mode === 'foot' && inWater(player.x, player.y)) speed = 80; // wading
  if (mx || my) {
    const len = Math.hypot(mx, my);
    const nx = player.x + mx / len * speed * dt;
    const ny = player.y + my / len * speed * dt;
    const blocked = player.mode === 'boat' ? !inWater(nx, ny) && !onRoad(nx, ny) : false;
    if (!blocked) {
      player.x = Math.max(30, Math.min(WORLD.w - 30, nx));
      player.y = Math.max(30, Math.min(WORLD.h - 30, ny));
      player.face = mx < 0 ? -1 : mx > 0 ? 1 : player.face;
      player.walk += dt * (sprint ? 13 : 9);
    }
    if (player.mode === 'cart') { cart.x = player.x; cart.y = player.y; }
    if (player.mode === 'boat') { boat.x = player.x; boat.y = player.y; }
  }
  revealFog(player.x, player.y, player.lantern ? 430 : 330);
  // pickups
  for (const s of shards) {
    if (!s.taken && Math.hypot(s.x - player.x, s.y - player.y) < 44) {
      s.taken = true; state.ink++;
      toast(`Ink shard gathered — ${state.ink}/12 for the final chart.`);
    }
  }
  const near = nearestLandmark(190);
  state.nearName = near ? near.name : '';
  for (const n of npcs) {
    n.phase += dt * 0.4;
    n.x = n.homeX + Math.sin(n.phase) * 46;
    n.y = n.homeY + Math.cos(n.phase * 0.8) * 30;
  }
  for (const d of deer) {
    d.t -= dt;
    if (d.t < 0) { d.a = rr(0, 6.28); d.t = rr(2, 6); }
    const px = d.x + Math.cos(d.a) * 34 * dt, py = d.y + Math.sin(d.a) * 34 * dt;
    if (!inWater(px, py)) { d.x = px; d.y = py; }
  }
  for (const b of birds) {
    b.x += Math.cos(b.a) * b.s * dt; b.y += Math.sin(b.a) * b.s * dt;
    if (b.x < -60) b.x = WORLD.w + 60; if (b.x > WORLD.w + 60) b.x = -60;
    if (b.y < -60) b.y = WORLD.h + 60; if (b.y > WORLD.h + 60) b.y = -60;
  }
  draw();
  requestAnimationFrame(update);
}

// ---------- drawing helpers ----------
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(16,24,38,${alpha})`;
  roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
}
function text(str, x, y, size, color = '#f4ead5', align = 'left', weight = '600') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillText(str, x + 1.5, y + 1.5);
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}

function drawTerrain(cam) {
  const z = cam.zoom;
  const x0 = cam.x - W / 2 / z, y0 = cam.y - H / 2 / z;
  const x1 = cam.x + W / 2 / z, y1 = cam.y + H / 2 / z;
  // meadow base with elevation tint, in coarse tiles
  const tile = 170;
  for (let gx = Math.floor(x0 / tile) * tile; gx < x1; gx += tile)
    for (let gy = Math.floor(y0 / tile) * tile; gy < y1; gy += tile) {
      const e = elevation(gx + tile / 2, gy + tile / 2);
      const g = Math.floor(118 + e * 40), rC = Math.floor(74 + e * 66);
      ctx.fillStyle = `rgb(${rC},${g},${Math.floor(66 + e * 30)})`;
      ctx.fillRect(gx, gy, tile + 1, tile + 1);
    }
  // soft meadow patches
  ctx.fillStyle = 'rgba(255,236,170,0.10)';
  for (let i = 0; i < 40; i++) {
    const px = ((i * 613) % WORLD.w), py = ((i * 389) % WORLD.h);
    if (px > x0 - 200 && px < x1 + 200 && py > y0 - 200 && py < y1 + 200) {
      ctx.beginPath(); ctx.ellipse(px, py, 150, 84, i, 0, 6.29); ctx.fill();
    }
  }
  // lake
  const lakeGrad = ctx.createRadialGradient(LAKE.x, LAKE.y, 60, LAKE.x, LAKE.y, LAKE.rx);
  lakeGrad.addColorStop(0, '#3d8fc4'); lakeGrad.addColorStop(0.75, '#2a6ea3'); lakeGrad.addColorStop(1, '#7fb8a4');
  ctx.fillStyle = lakeGrad;
  ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, -0.18, 0, 6.29); ctx.fill();
  // river
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [wdt, col] of [[150, '#7fb8a4'], [124, '#2a6ea3'], [86, '#3d8fc4'], [34, 'rgba(190,230,255,0.5)']]) {
    ctx.strokeStyle = col; ctx.lineWidth = wdt;
    ctx.beginPath();
    for (let y = -40; y <= 2180; y += 60) {
      const x = riverX(y);
      if (y === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // roads
  for (const road of ROADS) {
    for (const [wdt, col] of [[46, 'rgba(120,92,58,0.85)'], [34, '#c8a468'], [6, 'rgba(255,240,200,0.65)']]) {
      ctx.strokeStyle = col; ctx.lineWidth = wdt;
      if (wdt === 6) ctx.setLineDash([26, 30]); else ctx.setLineDash([]);
      ctx.beginPath();
      road.forEach((p, i) => i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]));
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  // flowers, reeds, rocks
  for (const f of flowers) {
    if (f.x < x0 || f.x > x1 || f.y < y0 || f.y > y1) continue;
    ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, 4, 0, 6.29); ctx.fill();
  }
  ctx.strokeStyle = '#4e7d4a'; ctx.lineWidth = 3;
  for (const r of reeds) {
    if (r.x < x0 || r.x > x1 || r.y < y0 || r.y > y1) continue;
    ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + 5, r.y - 30 * r.s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r.x + 8, r.y); ctx.lineTo(r.x + 4, r.y - 24 * r.s); ctx.stroke();
  }
  for (const r of rocks) {
    if (r.x < x0 - 40 || r.x > x1 + 40 || r.y < y0 - 40 || r.y > y1 + 40) continue;
    ctx.fillStyle = '#8d9299';
    ctx.beginPath(); ctx.ellipse(r.x, r.y, 17 * r.s, 12 * r.s, r.a, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#aeb4ba';
    ctx.beginPath(); ctx.ellipse(r.x - 4 * r.s, r.y - 4 * r.s, 10 * r.s, 7 * r.s, r.a, 0, 6.29); ctx.fill();
  }
}

function drawTree(t) {
  const s = t.s;
  ctx.fillStyle = 'rgba(0,0,0,0.20)';
  ctx.beginPath(); ctx.ellipse(t.x + 8 * s, t.y + 6 * s, 24 * s, 10 * s, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#6b4a2f'; ctx.fillRect(t.x - 3 * s, t.y - 14 * s, 6 * s, 18 * s);
  if (t.pine) {
    const greens = ['#1f5138', '#276544', '#2f7a4f'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = greens[i];
      const wdt = (34 - i * 8) * s, top = t.y - (58 - i * 4) * s + i * 16 * s;
      ctx.beginPath();
      ctx.moveTo(t.x - wdt / 2, top + 30 * s); ctx.lineTo(t.x, top); ctx.lineTo(t.x + wdt / 2, top + 30 * s);
      ctx.closePath(); ctx.fill();
    }
  } else {
    const cols = t.tone < 0.3 ? ['#3e7d3a', '#57a047', '#7cc46a']
               : t.tone < 0.75 ? ['#2f6b3c', '#45914f', '#69b96a'] : ['#8a5a24', '#c07f2e', '#e0a44a'];
    cols.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(t.x + (i - 1) * 13 * s, t.y - (26 + (i === 1 ? 12 : 0)) * s, (24 - i * 3) * s, 0, 6.29);
      ctx.fill();
    });
  }
}

function drawLandmark(l, now) {
  const { x, y } = l;
  const charted = state.charted.has(l.id);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(x + 14, y + 34, 74, 24, 0, 0, 6.29); ctx.fill();
  if (l.kind === 'dome' || l.kind === 'tower' || l.kind === 'lighthouse') {
    ctx.fillStyle = '#e8ddc8'; ctx.fillRect(x - 30, y - 96, 60, 128);
    ctx.fillStyle = '#cbbd9e'; ctx.fillRect(x - 30, y - 96, 16, 128);
    ctx.fillStyle = '#5b4a68';
    ctx.beginPath(); ctx.arc(x, y - 96, 38, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffd98a'; ctx.fillRect(x - 10, y - 64, 20, 30);
    ctx.fillStyle = '#7a5c3e'; ctx.fillRect(x - 13, y - 6, 26, 38);
    if (l.kind === 'lighthouse') {
      const beam = 0.25 + 0.2 * Math.sin(now / 900);
      ctx.fillStyle = `rgba(255,243,166,${beam})`;
      ctx.beginPath(); ctx.moveTo(x, y - 110);
      ctx.lineTo(x - 330, y - 190); ctx.lineTo(x - 330, y - 40); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e4572e'; ctx.fillRect(x - 30, y - 60, 60, 18); ctx.fillRect(x - 30, y - 20, 60, 18);
    }
    if (l.kind === 'tower') { ctx.font = '44px serif'; ctx.textAlign = 'center'; ctx.fillText('🔔', x, y - 78); }
    if (l.kind === 'dome') {
      ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(x + 8, y - 118); ctx.lineTo(x + 62, y - 168); ctx.stroke();
    }
  } else if (l.kind === 'mill') {
    ctx.fillStyle = '#e8ddc8';
    ctx.beginPath(); ctx.moveTo(x - 34, y + 36); ctx.lineTo(x - 18, y - 84);
    ctx.lineTo(x + 18, y - 84); ctx.lineTo(x + 34, y + 36); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a44a3f';
    ctx.beginPath(); ctx.moveTo(x - 26, y - 82); ctx.lineTo(x, y - 116); ctx.lineTo(x + 26, y - 82); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(x, y - 72); ctx.rotate(now / 2400);
    ctx.strokeStyle = '#f4ead5'; ctx.lineWidth = 7;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -66); ctx.stroke();
      ctx.fillStyle = 'rgba(244,234,213,0.85)'; ctx.fillRect(2, -66, 20, 44);
    }
    ctx.restore();
    ctx.fillStyle = '#7a5c3e'; ctx.fillRect(x - 12, y + 2, 24, 34);
  } else if (l.kind === 'bridge') {
    ctx.fillStyle = '#8a6d4f'; ctx.fillRect(x - 150, y - 22, 300, 44);
    ctx.fillStyle = '#a98a63'; ctx.fillRect(x - 150, y - 22, 300, 12);
    for (let i = -3; i <= 3; i++) { ctx.fillStyle = '#6b5138'; ctx.fillRect(x + i * 42 - 4, y - 34, 8, 68); }
    for (const sx of [-128, 128]) {
      ctx.fillStyle = '#3a2e22'; ctx.fillRect(x + sx - 3, y - 92, 6, 62);
      const glow = ctx.createRadialGradient(x + sx, y - 100, 2, x + sx, y - 100, 46);
      glow.addColorStop(0, 'rgba(255,196,110,0.95)'); glow.addColorStop(1, 'rgba(255,196,110,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x + sx, y - 100, 46, 0, 6.29); ctx.fill();
      ctx.font = '30px serif'; ctx.textAlign = 'center'; ctx.fillText('🏮', x + sx, y - 92);
    }
  } else if (l.kind === 'stones') {
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2, sx = x + Math.cos(a) * 78, sy = y + Math.sin(a) * 46;
      ctx.fillStyle = i % 2 ? '#9aa3a8' : '#7e8a90';
      roundRect(sx - 15, sy - 66 - (i % 3) * 10, 30, 78 + (i % 3) * 10, 8); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(sx - 15, sy - 66 - (i % 3) * 10, 9, 78);
    }
    ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(x, y - 8, 9, 0, 6.29); ctx.fill();
  } else if (l.kind === 'market') {
    const tents = [['#e4572e', -86, 6], ['#2a9d8f', 0, -26], ['#e9c46a', 88, 4], ['#9b5de5', -44, 44], ['#f15bb5', 52, 46]];
    for (const [c, ox, oy] of tents) {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(x + ox - 44, y + oy + 28); ctx.lineTo(x + ox, y + oy - 44);
      ctx.lineTo(x + ox + 44, y + oy + 28); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.moveTo(x + ox, y + oy - 44); ctx.lineTo(x + ox + 44, y + oy + 28);
      ctx.lineTo(x + ox + 12, y + oy + 28); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4a3626'; ctx.fillRect(x + ox - 11, y + oy + 2, 22, 26);
    }
    ctx.strokeStyle = 'rgba(255,217,138,0.8)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x - 120, y - 70); ctx.quadraticCurveTo(x, y - 30, x + 120, y - 70); ctx.stroke();
    for (let i = 0; i <= 8; i++) {
      ctx.fillStyle = ['#ffd166', '#ef476f', '#4cc9f0'][i % 3];
      ctx.beginPath(); ctx.arc(x - 120 + i * 30, y - 70 + Math.sin(i / 8 * Math.PI) * 22, 5, 0, 6.29); ctx.fill();
    }
  } else if (l.kind === 'falls') {
    ctx.fillStyle = '#7e8a90';
    ctx.beginPath(); ctx.moveTo(x - 110, y + 50); ctx.lineTo(x - 70, y - 90);
    ctx.lineTo(x + 60, y - 110); ctx.lineTo(x + 110, y + 50); ctx.closePath(); ctx.fill();
    const fall = ctx.createLinearGradient(x, y - 100, x, y + 60);
    fall.addColorStop(0, 'rgba(220,245,255,0.95)'); fall.addColorStop(1, 'rgba(120,200,240,0.75)');
    ctx.fillStyle = fall; ctx.fillRect(x - 24, y - 102, 48, 152);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(x - 34 + (i * 37) % 70, y + 52 + Math.sin(now / 300 + i) * 5, 13 - i % 4, 0, 6.29); ctx.fill();
    }
  }
  // name plate + charted tick
  const label = (charted ? '✓ ' : '') + l.name;
  ctx.font = '700 21px Georgia, serif';
  const tw = ctx.measureText(label).width + 30;
  panel(x - tw / 2, y + 52, tw, 34, 0.78);
  text(label, x, y + 70, 21, charted ? '#b8e6c9' : '#ffe9bd', 'center', '700');
}

function drawPerson(x, y, coat, face, walkPhase, hat) {
  const bob = Math.sin(walkPhase) * 2.4;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, y + 22, 17, 7, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#3a2e3f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  const step = Math.sin(walkPhase) * 9;
  ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.lineTo(x + step, y + 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.lineTo(x - step, y + 22); ctx.stroke();
  ctx.fillStyle = coat;
  roundRect(x - 13, y - 22 + bob, 26, 32, 9); ctx.fill();
  ctx.strokeStyle = coat; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x, y - 12 + bob); ctx.lineTo(x + face * 17, y + 2 + bob); ctx.stroke();
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(x, y - 32 + bob, 11, 0, 6.29); ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath(); ctx.ellipse(x, y - 40 + bob, 17, 6, 0, 0, 6.29); ctx.fill();
  ctx.fillRect(x - 9, y - 52 + bob, 18, 13);
}
function drawCart(x, y, now) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, y + 24, 52, 14, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#8a5a33'; roundRect(x - 46, y - 16, 92, 34, 8); ctx.fill();
  ctx.fillStyle = '#a9713f'; roundRect(x - 46, y - 16, 92, 13, 8); ctx.fill();
  ctx.fillStyle = '#f4ead5'; roundRect(x - 34, y - 34, 46, 22, 5); ctx.fill(); // chart rolls
  ctx.strokeStyle = '#c9b48a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - 28, y - 26); ctx.lineTo(x + 4, y - 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 28, y - 19); ctx.lineTo(x - 4, y - 19); ctx.stroke();
  for (const sx of [-32, 32]) {
    ctx.save(); ctx.translate(x + sx, y + 22); ctx.rotate(now / 260 + sx);
    ctx.strokeStyle = '#5b3d22'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, 6.29); ctx.stroke();
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -15); ctx.stroke(); }
    ctx.restore();
  }
  ctx.font = '22px serif'; ctx.textAlign = 'center'; ctx.fillText('🧭', x + 30, y - 24);
}
function drawBoat(x, y, now) {
  const bob = Math.sin(now / 620) * 3;
  ctx.fillStyle = 'rgba(0,0,0,0.20)';
  ctx.beginPath(); ctx.ellipse(x, y + 20 + bob, 58, 15, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#b0894f';
  ctx.beginPath(); ctx.moveTo(x - 58, y + bob); ctx.quadraticCurveTo(x, y + 34 + bob, x + 58, y + bob);
  ctx.lineTo(x + 42, y - 14 + bob); ctx.lineTo(x - 42, y - 14 + bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4ead5';
  ctx.beginPath(); ctx.moveTo(x, y - 74 + bob); ctx.lineTo(x, y - 14 + bob); ctx.lineTo(x + 38, y - 14 + bob);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6b5138'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y - 78 + bob); ctx.lineTo(x, y - 8 + bob); ctx.stroke();
  ctx.fillStyle = '#e4572e'; ctx.fillRect(x, y - 78 + bob, 20, 9);
}

function drawFog(cam) {
  // Fog is a soft veil everywhere the chart is still blank; revealed cells clear it.
  const cell = 90;
  const x0 = cam.x - W / 2 / cam.zoom, y0 = cam.y - H / 2 / cam.zoom;
  const x1 = cam.x + W / 2 / cam.zoom, y1 = cam.y + H / 2 / cam.zoom;
  const base = state.weather === 'thick fog' ? 0.52 : 0.34;
  for (let gx = Math.floor(x0 / cell); gx <= Math.floor(x1 / cell); gx++)
    for (let gy = Math.floor(y0 / cell); gy <= Math.floor(y1 / cell); gy++) {
      const v = state.fog.get(gx + ',' + gy) || 0;
      const a = base * (1 - v);
      if (a < 0.02) continue;
      ctx.fillStyle = `rgba(226,235,244,${a})`;
      ctx.fillRect(gx * cell - 14, gy * cell - 14, cell + 28, cell + 28);
    }
  // drifting fog banks
  const now = performance.now();
  ctx.fillStyle = 'rgba(238,244,250,0.20)';
  for (let i = 0; i < 14; i++) {
    const bx = ((i * 977 + now / 90 * (1 + i % 3)) % (WORLD.w + 600)) - 300;
    const by = (i * 521) % WORLD.h;
    if (bx < x0 - 260 || bx > x1 + 260 || by < y0 - 160 || by > y1 + 160) continue;
    ctx.beginPath(); ctx.ellipse(bx, by, 230, 62, 0.2, 0, 6.29); ctx.fill();
  }
  if (state.pulse > 0) {
    ctx.strokeStyle = `rgba(255,217,138,${state.pulse * 0.8})`;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(player.x, player.y, (1 - state.pulse) * 560 + 40, 0, 6.29); ctx.stroke();
  }
  if (player.lantern) {
    const g = ctx.createRadialGradient(player.x, player.y - 10, 10, player.x, player.y - 10, 240);
    g.addColorStop(0, 'rgba(255,205,120,0.30)'); g.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(player.x, player.y - 10, 240, 0, 6.29); ctx.fill();
  }
}

function drawRoute() {
  const target = state.waypoint || (() => {
    const left = LANDMARKS.filter(l => !state.charted.has(l.id));
    if (!left.length) return LANDMARKS[0];
    return left.sort((a, b) =>
      Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0];
  })();
  if (!target) return;
  ctx.strokeStyle = 'rgba(255,217,138,0.9)'; ctx.lineWidth = 4;
  ctx.setLineDash([4, 16]); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(player.x, player.y - 6);
  ctx.quadraticCurveTo((player.x + target.x) / 2, Math.min(player.y, target.y) - 90, target.x, target.y - 20);
  ctx.stroke(); ctx.setLineDash([]);
  ctx.font = '30px serif'; ctx.textAlign = 'center';
  ctx.fillText('📍', target.x, target.y - 128 + Math.sin(performance.now() / 380) * 6);
}

function dayTint() {
  const t = state.time; // 0 dawn, 0.5 noon, 1 dusk
  const dark = Math.max(0, Math.abs(t - 0.5) - 0.32) * 1.5;
  if (dark > 0.01) { ctx.fillStyle = `rgba(18,24,58,${Math.min(0.42, dark)})`; ctx.fillRect(0, 0, W, H); }
  const warm = Math.max(0, 0.22 - Math.abs(t - 0.06)) + Math.max(0, 0.22 - Math.abs(t - 0.94));
  if (warm > 0.01) { ctx.fillStyle = `rgba(255,150,80,${warm * 0.55})`; ctx.fillRect(0, 0, W, H); }
}
function drawWeather() {
  if (state.weather !== 'rain') return;
  ctx.strokeStyle = 'rgba(190,220,255,0.55)'; ctx.lineWidth = 2;
  const now = performance.now();
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const x = (i * 173 + now / 2.2) % W, y = (i * 311 + now / 1.4) % H;
    ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22);
  }
  ctx.stroke();
}

function questText() {
  if (state.delivered) return 'Chart delivered — the Fogbound Vale is mapped again. 🏆';
  const left = LANDMARKS.filter(l => !state.charted.has(l.id));
  if (left.length) return `Chart the landmarks (${state.charted.size}/8) — next: ${left[0].name}. Press E beside one.`;
  if (state.ink < 12) return `Landmarks done! Gather ink shards (${state.ink}/12) for the final chart.`;
  return 'Chart complete — deliver it to the Observatory of First Light (E).';
}

function drawMinimap(big) {
  const mw = big ? Math.min(W * 0.72, 980) : 300;
  const mh = mw * WORLD.h / WORLD.w;
  const mx = big ? (W - mw) / 2 : W - mw - 22;
  const my = big ? (H - mh) / 2 : 22;
  panel(mx - 12, my - 44, mw + 24, mh + 62, big ? 0.94 : 0.86);
  text(big ? '🗺️  THE FOGBOUND VALE — YOUR CHART' : '🗺️ CHART', mx, my - 22, big ? 25 : 19, '#ffd98a', 'left', '700');
  const sx = v => mx + v / WORLD.w * mw, sy = v => my + v / WORLD.h * mh;
  // parchment land
  ctx.fillStyle = '#d9c493'; roundRect(mx, my, mw, mh, 8); ctx.fill();
  ctx.save(); roundRect(mx, my, mw, mh, 8); ctx.clip();
  ctx.fillStyle = '#a9bd7a'; ctx.fillRect(mx, my, mw, mh * 0.45);
  ctx.fillStyle = '#3d8fc4';
  ctx.beginPath(); ctx.ellipse(sx(LAKE.x), sy(LAKE.y), LAKE.rx / WORLD.w * mw, LAKE.ry / WORLD.h * mh, -0.18, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#3d8fc4'; ctx.lineWidth = Math.max(3, mw / 90); ctx.lineCap = 'round';
  ctx.beginPath();
  for (let y = 0; y <= 2150; y += 90) { const x = riverX(y); y === 0 ? ctx.moveTo(sx(x), sy(y)) : ctx.lineTo(sx(x), sy(y)); }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(138,109,79,0.9)'; ctx.lineWidth = Math.max(2, mw / 150);
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach((p, i) => i === 0 ? ctx.moveTo(sx(p[0]), sy(p[1])) : ctx.lineTo(sx(p[0]), sy(p[1])));
    ctx.stroke();
  }
  // fog cells still blank on the chart
  const cell = 90, cw = cell / WORLD.w * mw, ch = cell / WORLD.h * mh;
  ctx.fillStyle = 'rgba(240,244,248,0.78)';
  for (let gx = 0; gx < WORLD.w / cell; gx++)
    for (let gy = 0; gy < WORLD.h / cell; gy++) {
      const v = state.fog.get(gx + ',' + gy) || 0;
      if (v > 0.55) continue;
      ctx.globalAlpha = 0.78 * (1 - v / 0.55);
      ctx.fillRect(mx + gx * cw, my + gy * ch, cw + 1, ch + 1);
    }
  ctx.globalAlpha = 1;
  for (const l of LANDMARKS) {
    const done = state.charted.has(l.id);
    ctx.font = `${big ? 26 : 19}px serif`; ctx.textAlign = 'center';
    ctx.fillText(l.icon, sx(l.x), sy(l.y));
    if (big) text((done ? '✓ ' : '') + l.name, sx(l.x), sy(l.y) + 26, 17, done ? '#1f5138' : '#4a3626', 'center', '700');
  }
  // player arrow
  ctx.save(); ctx.translate(sx(player.x), sy(player.y));
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(9, 9); ctx.lineTo(0, 4); ctx.lineTo(-9, 9); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
  if (big) text(`Charted ${chartedPercent()}% of the vale · ${state.charted.size}/8 landmarks · ink ${state.ink}/12 — M to close`,
    W / 2, my + mh + 34, 21, '#ffe9bd', 'center', '700');
}

function drawHUD() {
  const s = Math.min(W / 1280, H / 800);
  // title + quest (top-left)
  panel(20, 20, 520 * s + 90, 104 * s + 22);
  text('🧭 KARTOGRAFER KABUT', 42, 48 * s + 6, 27 * s + 5, '#ffd98a', 'left', '800');
  text(questText(), 42, 92 * s + 14, 19 * s + 3, '#f4ead5');
  text(`Charted ${chartedPercent()}% · landmarks ${state.charted.size}/8 · ink ${state.ink}/12 · ${state.weather}`,
    42, 124 * s + 16, 18 * s + 3, '#b8e6c9');
  // stamina + mode (bottom-left)
  panel(20, H - 108, 330, 88);
  text(player.mode === 'cart' ? '🛒 Hand-cart (roads are fast)' : player.mode === 'boat' ? '⛵ Reed boat' : '🚶 On foot',
    42, H - 82, 21, '#ffe9bd', 'left', '700');
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; roundRect(42, H - 62, 270, 15, 7); ctx.fill();
  ctx.fillStyle = player.stamina > 30 ? '#7cc46a' : '#e4572e';
  roundRect(42, H - 62, 270 * player.stamina / 100, 15, 7); ctx.fill();
  text('stamina', 42, H - 34, 15, '#cbbd9e');
  // controls (bottom-right)
  panel(W - 500, H - 108, 480, 88);
  text('WASD move · Shift sprint · E interact', W - 478, H - 80, 19, '#f4ead5');
  text('Space pulse · M chart · F lantern · click waypoint', W - 478, H - 50, 19, '#f4ead5');
  if (state.nearName) {
    const label = '📍 ' + state.nearName;
    ctx.font = '700 24px Georgia, serif';
    const tw = ctx.measureText(label).width + 44;
    panel((W - tw) / 2, 26, tw, 48);
    text(label, W / 2, 51, 24, '#ffe9bd', 'center', '700');
  }
  if (state.toastT > 0 && state.toast) {
    ctx.font = '600 22px Georgia, serif';
    const tw = Math.min(W - 80, ctx.measureText(state.toast).width + 52);
    panel((W - tw) / 2, H - 176, tw, 50, 0.9);
    text(state.toast, W / 2, H - 150, 22, '#fff3d6', 'center');
  }
}

function drawTitle() {
  ctx.fillStyle = 'rgba(10,16,28,0.55)'; ctx.fillRect(0, 0, W, H);
  const cx = W / 2, cy = H / 2;
  panel(cx - 470, cy - 268, 940, 536, 0.92);
  text('🧭', cx, cy - 196, 74, '#ffd98a', 'center');
  text('KARTOGRAFER KABUT', cx, cy - 118, 58, '#ffd98a', 'center', '800');
  text('Chart the Fogbound Vale', cx, cy - 66, 30, '#b8e6c9', 'center', '700');
  const lines = [
    'Fog swallowed every road on the official map. You are the valley’s',
    'last cartographer: cross one open world on foot, by hand-cart and',
    'by reed boat; chart 8 landmarks, gather 12 ink shards, and deliver',
    'the finished chart to the Observatory of First Light.',
    '',
    'WASD / arrows — move        Shift — sprint        E — chart / vehicle',
    'Space — charting pulse      M — your chart      F — lantern',
    'Click — pin a waypoint and follow the dotted route',
  ];
  lines.forEach((ln, i) => text(ln, cx, cy - 8 + i * 34, 22, i < 4 ? '#f4ead5' : '#cbbd9e', 'center'));
  const pulse = 0.75 + 0.25 * Math.sin(performance.now() / 420);
  ctx.globalAlpha = pulse;
  text('▶  Press Enter or click to start charting', cx, cy + 224, 27, '#ffd98a', 'center', '800');
  ctx.globalAlpha = 1;
}
function drawWin() {
  ctx.fillStyle = 'rgba(10,20,16,0.5)'; ctx.fillRect(0, 0, W, H);
  const cx = W / 2, cy = H / 2;
  panel(cx - 450, cy - 230, 900, 460, 0.94);
  text('🏆', cx, cy - 158, 76, '#ffd98a', 'center');
  text('THE VALE HAS A MAP AGAIN', cx, cy - 82, 44, '#ffd98a', 'center', '800');
  text(`8/8 landmarks charted · 12/12 ink shards · ${chartedPercent()}% of the fog lifted`, cx, cy - 28, 25, '#b8e6c9', 'center', '700');
  const lines = [
    'The observatory unrolls your chart under the first light.',
    'Roads, river, lake and every lantern-lit bridge are ink again —',
    'and somewhere below, the Fogmarket starts selling directions',
    'it has finally, actually walked.',
  ];
  lines.forEach((ln, i) => text(ln, cx, cy + 30 + i * 36, 23, '#f4ead5', 'center'));
  text('Keep exploring — the vale is yours. M opens your chart.', cx, cy + 196, 22, '#ffe9bd', 'center', '700');
}

function draw() {
  const now = performance.now();
  const cam = camera();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#5d7d4a'; ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2, H / 2); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-cam.x, -cam.y);
  drawTerrain(cam);
  drawRoute();
  // ink shards
  for (const s of shards) {
    if (s.taken) continue;
    const bobY = Math.sin(now / 480 + s.bob) * 6;
    const g = ctx.createRadialGradient(s.x, s.y + bobY, 2, s.x, s.y + bobY, 44);
    g.addColorStop(0, 'rgba(199,125,255,0.85)'); g.addColorStop(1, 'rgba(199,125,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y + bobY, 44, 0, 6.29); ctx.fill();
    ctx.font = '34px serif'; ctx.textAlign = 'center'; ctx.fillText('🖋️', s.x, s.y + bobY);
  }
  // sorted by y: trees, landmarks, people, vehicles, deer
  const x0 = cam.x - W / 2 / cam.zoom - 160, x1 = cam.x + W / 2 / cam.zoom + 160;
  const y0 = cam.y - H / 2 / cam.zoom - 200, y1 = cam.y + H / 2 / cam.zoom + 200;
  const drawables = [];
  for (const t of trees) if (t.x > x0 && t.x < x1 && t.y > y0 && t.y < y1) drawables.push([t.y, () => drawTree(t)]);
  for (const l of LANDMARKS) if (l.x > x0 - 200 && l.x < x1 + 200 && l.y > y0 - 200 && l.y < y1 + 200)
    drawables.push([l.y + 30, () => drawLandmark(l, now)]);
  for (const d of deer) if (d.x > x0 && d.x < x1 && d.y > y0 && d.y < y1)
    drawables.push([d.y, () => {
      ctx.font = '36px serif'; ctx.textAlign = 'center'; ctx.fillText('🦌', d.x, d.y);
    }]);
  for (const n of npcs) if (n.x > x0 && n.x < x1 && n.y > y0 && n.y < y1)
    drawables.push([n.y, () => {
      drawPerson(n.x, n.y, n.c, 1, now / 300 + n.phase, '#5b4a68');
      if (Math.hypot(n.x - player.x, n.y - player.y) < 210) {
        ctx.font = '600 19px Georgia, serif';
        const tw = ctx.measureText(n.line).width + 34;
        panel(n.x - tw / 2, n.y - 122, tw, 40, 0.88);
        text(n.line, n.x, n.y - 101, 19, '#fff3d6', 'center');
        text(n.name, n.x, n.y + 44, 17, '#ffe9bd', 'center', '700');
      }
    }]);
  if (player.mode !== 'cart') drawables.push([cart.y, () => drawCart(cart.x, cart.y, now)]);
  if (player.mode !== 'boat') drawables.push([boat.y, () => drawBoat(boat.x, boat.y, now)]);
  drawables.push([player.y + 1, () => {
    if (player.mode === 'cart') { drawCart(player.x, player.y, now); drawPerson(player.x - 6, player.y - 26, '#2a9d8f', player.face, 0, '#e4572e'); }
    else if (player.mode === 'boat') { drawBoat(player.x, player.y, now); drawPerson(player.x - 16, player.y - 18, '#2a9d8f', player.face, 0, '#e4572e'); }
    else drawPerson(player.x, player.y, '#2a9d8f', player.face, player.walk, '#e4572e');
    ctx.font = '24px serif'; ctx.textAlign = 'center';
    ctx.fillText(player.lantern ? '🏮' : '', player.x + player.face * 24, player.y - 6);
  }]);
  drawables.sort((a, b) => a[0] - b[0]).forEach(d => d[1]());
  for (const b of birds) {
    ctx.strokeStyle = 'rgba(30,40,55,0.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    const flap = Math.sin(now / 160 + b.x) * 7;
    ctx.beginPath();
    ctx.moveTo(b.x - 13, b.y + flap); ctx.quadraticCurveTo(b.x, b.y - 6, b.x + 13, b.y + flap);
    ctx.stroke();
  }
  drawFog(cam);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  dayTint();
  drawWeather();
  if (state.started) { drawHUD(); drawMinimap(state.showMap); }
  if (!state.started) drawTitle();
  if (state.delivered && SHOT !== 'play') drawWin();
}
// Pre-reveal around the start and every landmark so screenshots show a lived-in chart.
revealFog(player.x, player.y, 620);
if (SHOT) for (const l of LANDMARKS) revealFog(l.x, l.y, 430);
if (SHOT === 'play') toast('Charted Fogmarket of Brume — 8/8 landmarks. Ink 7/12.');
if (SHOT === 'map') toast('Your chart: fog lifts where you have walked.');
statusEl.textContent = 'Kartografer Kabut loaded. Press Enter to start charting.';
requestAnimationFrame(update);
