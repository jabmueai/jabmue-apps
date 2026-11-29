// ของที่ใช้ร่วมกันทุกหน้า: เรียก API, คำนวณระยะทาง/เวลาถึง, แสดงผลภาษาไทย
'use strict';

const API = '/api/bus';

// โหมดตัวอย่าง: เปิดด้วย /demo หรือ ?demo=1 · ปิดด้วย ?demo=0 · ใช้ข้อมูลสมมติในเครื่อง ไม่แตะข้อมูลจริง
const DEMO = (() => {
  const q = new URLSearchParams(location.search).get('demo');
  if (q === '0') sessionStorage.removeItem('bus.demo');
  else if (q !== null || location.pathname.startsWith('/demo')) sessionStorage.setItem('bus.demo', '1');
  return sessionStorage.getItem('bus.demo') === '1';
})();

async function api(action, body, params) {
  if (DEMO && action !== 'geo' && action !== 'road') return demoApi(action, body || {});
  const opt = body
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    : { cache: 'no-store' };
  const qs = params ? '&' + new URLSearchParams(params).toString() : '';
  let r;
  try {
    r = await fetch(`${API}?a=${action}${qs}${body || params ? '' : '&t=' + Math.floor(Date.now() / 5000)}`, opt);
  } catch {
    throw Object.assign(new Error('ไม่มีอินเทอร์เน็ต หรือสัญญาณไม่ดี'), { offline: true });
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'ระบบขัดข้อง'), { status: r.status });
  return j;
}

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// โหมดตัวอย่างเก็บข้อมูลแยก (ขึ้นต้นด้วย demo:) ไม่ปนกับของจริง
const SK = (k) => (DEMO ? 'demo:' + k : k);
const store = {
  get: (k, d = null) => { try { return JSON.parse(localStorage.getItem(SK(k))) ?? d; } catch { return d; } },
  set: (k, v) => localStorage.setItem(SK(k), JSON.stringify(v)),
  del: (k) => localStorage.removeItem(SK(k)),
};

// ---------- ภูมิศาสตร์ ----------
const R_EARTH = 6371000;
const toRad = (d) => (d * Math.PI) / 180;
function dist(a, b) {
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R_EARTH * Math.asin(Math.sqrt(h));
}

// เตรียมเส้นทาง: ระยะสะสมตามเส้น และตำแหน่งของแต่ละป้ายบนเส้น
function buildRoute(route) {
  const road = Boolean(route.path && route.path.length >= 2);
  const pts = road ? route.path : route.stops.map((s) => [s.lat, s.lng]);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
  const g = { route, pts, cum, len: cum[cum.length - 1] || 0, road, factor: road ? 1 : 1.3 };
  let hint = 0;
  g.stopAlong = route.stops.map((s) => {
    const p = project(g, [s.lat, s.lng], hint);
    hint = p.along;
    return p.along;
  });
  return g;
}

// หาจุดบนเส้นทางที่ใกล้ตำแหน่งนี้ที่สุด (along = ระยะจากต้นสาย, off = ห่างจากเส้นกี่เมตร)
function project(g, p, hint) {
  if (g.pts.length === 0) return { along: 0, off: Infinity };
  if (g.pts.length === 1) return { along: 0, off: dist(g.pts[0], p) };
  const kx = Math.cos(toRad(p[0])) * 111320;
  const ky = 110540;
  const cands = [];
  let best = Infinity;
  for (let i = 0; i < g.pts.length - 1; i++) {
    const a = g.pts[i];
    const b = g.pts[i + 1];
    const ax = (a[1] - p[1]) * kx, ay = (a[0] - p[0]) * ky;
    const bx = (b[1] - p[1]) * kx, by = (b[0] - p[0]) * ky;
    const dx = bx - ax, dy = by - ay;
    const L2 = dx * dx + dy * dy;
    let t = L2 ? -(ax * dx + ay * dy) / L2 : 0;
    t = Math.max(0, Math.min(1, t));
    const off = Math.hypot(ax + t * dx, ay + t * dy);
    const along = g.cum[i] + t * (g.cum[i + 1] - g.cum[i]);
    cands.push({ off, along });
    if (off < best) best = off;
  }
  // ถ้าถนนวนผ่านจุดเดิมหลายครั้ง เลือกจุดที่ใกล้ตำแหน่งล่าสุดที่รู้
  const near = cands.filter((c) => c.off <= best + 40);
  if (hint == null || near.length === 1) return near.reduce((x, y) => (y.off < x.off ? y : x));
  return near.reduce((x, y) => (Math.abs(y.along - hint) < Math.abs(x.along - hint) ? y : x));
}

// รถคันนี้จะถึงป้ายนี้อีกกี่เมตร / กี่นาที
function etaToStop(g, bus, stopIdx) {
  const sa = g.stopAlong[stopIdx];
  // คนขับส่งตำแหน่งบนเส้นทางมาด้วย (แม่นกว่าเมื่อถนนวนกลับทางเดิม) ถ้าไม่มีค่อยคำนวณเอง
  const pos = Number.isFinite(bus.along) && bus.along <= g.len + 50 && bus.off < 1500
    ? { along: bus.along, off: bus.off }
    : project(g, [bus.lat, bus.lng]);
  const straight = dist([bus.lat, bus.lng], [g.route.stops[stopIdx].lat, g.route.stops[stopIdx].lng]);
  if (pos.off > 1500) {
    return { kind: 'off', meters: straight, minutes: null, along: pos.along };
  }
  const slack = 80; // ถือว่าถึงป้ายแล้วถ้าห่างไม่เกินนี้
  let meters, kind;
  if (bus.dir === -1) {
    if (sa <= pos.along + slack) { meters = Math.max(0, pos.along - sa); kind = 'coming'; }
    else { meters = pos.along + sa; kind = 'return'; }
  } else {
    if (sa >= pos.along - slack) { meters = Math.max(0, sa - pos.along); kind = 'coming'; }
    else { meters = (g.len - pos.along) + (g.len - sa); kind = 'return'; }
  }
  const speed = (g.route.speed || 30) / 3.6; // ม./วินาที
  let minutes = (meters * g.factor) / speed / 60;
  if (kind === 'return') minutes += 5; // เวลากลับรถที่ปลายสาย
  if (meters < 150 && kind === 'coming') minutes = 0;
  return { kind, meters: meters * g.factor, minutes: Math.round(minutes), along: pos.along };
}

function headingTo(route, dir) {
  const s = route.stops;
  if (!s.length) return '';
  return dir === -1 ? s[0].name : s[s.length - 1].name;
}

// ---------- รูปแบบการแสดงผล ----------
function fmtDist(m) {
  if (m == null || !Number.isFinite(m)) return '';
  if (m < 1000) return `${Math.round(m / 10) * 10} ม.`;
  return `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} กม.`;
}
function fmtMin(n) {
  if (n == null) return '';
  if (n <= 1) return 'ใกล้ถึงแล้ว';
  if (n < 60) return `${n} นาที`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return m ? `${h} ชม. ${m} นาที` : `${h} ชั่วโมง`;
}
function fmtAgo(ts, now = Date.now()) {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 45) return 'เมื่อสักครู่';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} นาทีที่แล้ว`;
  return `${Math.round(m / 60)} ชม.ที่แล้ว`;
}
const nowHM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

// พูดภาษาไทย (สำหรับคนที่อ่านตัวหนังสือเล็กไม่ถนัด)
function speak(text) {
  if (!('speechSynthesis' in window)) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'th-TH';
  u.rate = 0.9;
  const th = speechSynthesis.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith('th'));
  if (th) u.voice = th;
  speechSynthesis.speak(u);
  return true;
}

function toast(msg, ms = 2600) {
  let t = $('#toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), ms);
}

// ลิงก์ที่แชร์จากโหมดตัวอย่าง ต้องเปิดเป็นโหมดตัวอย่างด้วย
const demoUrl = (url) => (DEMO && !/[?&]demo=/.test(url) ? url + (url.includes('?') ? '&' : '?') + 'demo=1' : url);
async function shareLink(url, text) {
  url = demoUrl(url);
  if (navigator.share) {
    try { await navigator.share({ title: document.title, text, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    toast('คัดลอกลิงก์แล้ว นำไปวางใน LINE ได้เลย');
  } catch {
    prompt('คัดลอกลิงก์นี้', url);
  }
}
const lineShare = (url, text) => `https://line.me/R/share?text=${encodeURIComponent(`${text}\n${demoUrl(url)}`)}`;

// ---------- แผนที่ (Leaflet + OpenStreetMap) ----------
// ภาพแผนที่: ใช้ OpenStreetMap ก่อน ถ้าโหลดไม่ขึ้น (บางเน็ต/VPN/เบราว์เซอร์ในแอป LINE ถูกบล็อก) สลับเจ้าถัดไปอัตโนมัติ
// ทุกเจ้าในรายการนี้ใช้ได้ฟรีโดยไม่ต้องมี API key
const OSM_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const TILES = [
  { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: OSM_ATTR, maxZoom: 19 },
  { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', attribution: 'Tiles &copy; Esri', maxZoom: 19 },
  { url: 'https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png', attribution: OSM_ATTR + ' &copy; OSM France', maxZoom: 19, subdomains: 'abc' },
];
const TILE_KEY = 'bus.tiles3';
function makeMap(el, opts = {}) {
  const m = L.map(el, { zoomControl: true, attributionControl: true, ...opts });
  let i = Number(sessionStorage.getItem(TILE_KEY) || 0) % TILES.length;
  let layer = null, ok = 0, bad = 0, timer = null;
  const next = () => {
    if (ok > 0 || i >= TILES.length - 1) return;
    i++;
    sessionStorage.setItem(TILE_KEY, String(i));
    use(i);
  };
  const use = (n) => {
    if (layer) m.removeLayer(layer);
    ok = 0; bad = 0;
    const t = TILES[n];
    // ส่ง Referer เสมอ (OSM ไม่ให้ภาพถ้าไม่มี) แม้เบราว์เซอร์ในแอปจะตั้งค่าไม่ส่ง
    layer = L.tileLayer(t.url, { maxZoom: t.maxZoom, attribution: t.attribution, subdomains: t.subdomains || 'abc', referrerPolicy: 'strict-origin-when-cross-origin', crossOrigin: false }).addTo(m);
    layer.on('tileload', () => { ok++; clearTimeout(timer); });
    layer.on('tileerror', () => { bad++; if (bad >= 3 && ok === 0 && n === i) next(); });
    // โหลดนานเกินไปแต่ไม่ error (บางเน็ตค้าง) ก็สลับเหมือนกัน
    clearTimeout(timer);
    timer = setTimeout(() => { if (ok === 0 && n === i && navigator.onLine !== false) next(); }, 8000);
  };
  use(i);
  m.setView([13.4, 101.0], 6);
  // ถ้ากล่องแผนที่เปลี่ยนขนาด (เช่น เพิ่งแสดง) ให้วาดใหม่ ไม่งั้นจะเป็นพื้นเทา
  if (window.ResizeObserver) new ResizeObserver(() => m.invalidateSize()).observe(el);
  return m;
}
function busIcon(color, label, full) {
  return L.divIcon({
    className: 'bus-pin',
    html: `<div class="bus-pin-in" style="background:${color}">🚌</div>${label ? `<div class="bus-pin-lb">${esc(label)}${full ? ' · เต็ม' : ''}</div>` : ''}`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
}
function stopIcon(sel, n) {
  return L.divIcon({
    className: 'stop-pin',
    html: `<div class="stop-pin-in${sel ? ' sel' : ''}">${n ?? ''}</div>`,
    iconSize: sel ? [30, 30] : [22, 22],
    iconAnchor: sel ? [15, 15] : [11, 11],
  });
}
const meIcon = () => L.divIcon({ className: 'me-pin', html: '<div class="me-pin-in"></div>', iconSize: [20, 20], iconAnchor: [10, 10] });

function getPosition(opts = {}) {
  return new Promise((ok, no) => {
    if (!navigator.geolocation) return no(new Error('เครื่องนี้หาตำแหน่งไม่ได้'));
    navigator.geolocation.getCurrentPosition(ok, (e) => no(new Error(gpsError(e))), { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000, ...opts });
  });
}
function gpsError(e) {
  if (e && e.code === 1) return 'ยังไม่ได้อนุญาตให้ใช้ตำแหน่ง กรุณากด "อนุญาต" (ดูวิธีด้านล่าง)';
  if (e && e.code === 3) return 'หาตำแหน่งนานเกินไป ลองออกไปที่โล่งแล้วลองใหม่';
  return 'หาตำแหน่งไม่ได้ ลองเปิด GPS ในมือถือแล้วลองใหม่';
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
// ปุ่ม "ลองใหม่" (ไม่ใช้ onclick ในหน้า เพื่อให้ CSP บล็อกสคริปต์แปลกปลอมได้)
document.addEventListener('click', (e) => { if (e.target.closest('[data-reload]')) location.reload(); });
if (!window.L && document.querySelector('script[src*="leaflet"]')) {
  window.addEventListener('load', () => { if (!window.L) toast('โหลดแผนที่ไม่ได้ ลองปิด VPN หรือรีเฟรชหน้า', 5000); });
}

// =====================================================================
// โหมดตัวอย่าง (DEMO): สายรถในฉะเชิงเทรา + รถจำลองวิ่งตามเวลาจริง
// ทุกคนที่เปิดพร้อมกันจะเห็นรถอยู่ตำแหน่งเดียวกัน เพราะคำนวณจากนาฬิกา
// =====================================================================
let demoBaseP = null;
const demoBase = () => (demoBaseP ||= fetch('/demo-data.json').then((r) => r.json()));
const demoGeoCache = new Map();
function demoGeo(route) {
  const k = route.id + ':' + (route.path || []).length + ':' + route.stops.length;
  if (!demoGeoCache.has(k)) demoGeoCache.set(k, buildRoute(route));
  return demoGeoCache.get(k);
}
function pointAt(g, along) {
  along = Math.max(0, Math.min(g.len, along));
  let i = 1;
  while (i < g.cum.length - 1 && g.cum[i] < along) i++;
  const a = g.pts[i - 1], b = g.pts[i], seg = g.cum[i] - g.cum[i - 1] || 1, t = (along - g.cum[i - 1]) / seg;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
const TURN = 180; // วินาทีที่จอดพักปลายสาย
function demoBuses(cfg, now) {
  const mine = store.get('mybus');
  const out = [];
  const byRoute = {};
  cfg.drivers.forEach((d) => (byRoute[d.routeId] ||= []).push(d));
  for (const [rid, ds] of Object.entries(byRoute)) {
    const route = cfg.routes.find((r) => r.id === rid);
    if (!route || route.stops.length < 2) continue;
    const g = demoGeo(route);
    const v = (route.speed || 30) / 3.6 / g.factor;
    const T = (2 * g.len) / v + 2 * TURN;
    ds.forEach((d, k) => {
      if (mine && mine.id === d.id) return; // คนที่กำลังลองเป็นคนขับคันนี้อยู่
      if (d.id === 'dd10') return; // ให้มีคนขับที่ไม่ได้ออกรถ 1 คน (ดูในหน้าแอดมิน)
      // ป้าจันทร์: สัญญาณหายเป็นช่วง ๆ (10 นาทีจากทุก 30 นาที) รถค้างที่ตำแหน่งสุดท้าย ให้เห็นสถานะ "สัญญาณหาย"
      const lost = d.id === 'dd3' && Math.floor(now / 600000) % 3 === 0;
      const tNow = lost ? Math.floor(now / 600000) * 600000 : now;
      const phase = (tNow / 1000 + (k / ds.length) * T + rid.charCodeAt(1) * 97) % T;
      const go = g.len / v;
      let along, dir;
      if (phase < go) { along = phase * v; dir = 1; }
      else if (phase < go + TURN) { along = g.len; dir = -1; }
      else if (phase < 2 * go + TURN) { along = g.len - (phase - go - TURN) * v; dir = -1; }
      else { along = 0; dir = 1; }
      const [lat, lng] = pointAt(g, along);
      const slot = Math.floor(now / 240000);
      out.push({
        id: d.id, name: d.name, plate: d.plate, routeId: rid, dir, lat, lng, along, off: 0,
        spd: phase < go || (phase > go + TURN && phase < 2 * go + TURN) ? v : 0,
        full: (slot + k) % 5 === 0,
        ts: lost ? tNow : now - Math.floor((now / 1000) % 9) * 1000,
      });
    });
  }
  if (mine && now - mine.ts < 15 * 60 * 1000) out.push(mine);
  return out;
}
async function demoApi(action, body) {
  const base = await demoBase();
  const cfg = store.get('cfg') || structuredClone(base);
  const now = Date.now();
  const pub = () => ({ ...cfg, drivers: cfg.drivers.map(({ id, name, plate, routeId }) => ({ id, name, plate, routeId })) });
  switch (action) {
    case 'config': return pub();
    case 'live': return { now, buses: demoBuses(cfg, now) };
    case 'status': return { db: true, hasAdmin: true, demo: true };
    case 'setup': case 'admin-login': return { token: 'demo' };
    case 'admin-config': return cfg;
    case 'admin-pin': return { ok: true };
    case 'save-config': {
      const c = structuredClone(body.config);
      c.drivers.forEach((d) => { if (d.pin) { d.hasPin = true; delete d.pin; } });
      store.set('cfg', c);
      return { ok: true, updated: now };
    }
    case 'driver-login':
      if (!cfg.drivers.some((d) => d.id === body.driverId)) throw Object.assign(new Error('ไม่พบชื่อคนขับ'), { status: 404 });
      if (!/^\d{4,8}$/.test(String(body.pin || ''))) throw Object.assign(new Error('ใส่ตัวเลขอย่างน้อย 4 ตัว'), { status: 401 });
      return { token: 'demo-' + body.driverId };
    case 'ping': {
      const id = String(body.token || '').replace(/^demo-/, '');
      const d = cfg.drivers.find((x) => x.id === id);
      if (!d) throw Object.assign(new Error('กรุณาเข้าสู่ระบบใหม่'), { status: 401 });
      store.set('mybus', { id, name: d.name, plate: d.plate, routeId: body.routeId, dir: body.dir === -1 ? -1 : 1, lat: body.lat, lng: body.lng, spd: body.spd, full: !!body.full, along: body.along, off: body.off, ts: now });
      return { ok: true, ts: now };
    }
    case 'stop': store.del('mybus'); return { ok: true };
    default: throw Object.assign(new Error('ไม่รู้จักคำสั่ง'), { status: 404 });
  }
}

// GPS จำลอง: ผู้โดยสาร/แอดมิน = ยืนอยู่แถวตลาดบ้านใหม่ · คนขับ = รถวิ่งเองตามเส้นทางที่เลือก (เร็วกว่าจริง 6 เท่า)
if (DEMO) {
  const HERE = { latitude: 13.6966, longitude: 101.0899 };
  const pos = (c) => ({ coords: { accuracy: 8, speed: null, heading: null, altitude: null, ...c }, timestamp: Date.now() });
  const watches = new Map();
  let wid = 0;
  const fake = {
    getCurrentPosition(ok) { setTimeout(() => ok(pos(HERE)), 400); },
    watchPosition(ok) {
      const id = ++wid;
      let g = null, along = 0, dir = 1;
      const step = async () => {
        const run = store.get('bus.run');
        const cfg = store.get('cfg') || (await demoBase());
        const route = run && cfg.routes.find((r) => r.id === run.routeId);
        if (!route) return ok(pos(HERE));
        if (!g || g.route.id !== route.id) {
          g = demoGeo(route);
          dir = run.dir === -1 ? -1 : 1;
          const saved = store.get('simAlong');
          along = saved && saved.r === route.id ? saved.a : dir === 1 ? 0 : g.len;
        }
        along += dir * ((route.speed || 30) / 3.6) * 2 * 6;
        if (along >= g.len) { along = g.len; dir = -1; }
        if (along <= 0) { along = 0; dir = 1; }
        store.set('simAlong', { r: route.id, a: along });
        const [latitude, longitude] = pointAt(g, along);
        ok(pos({ latitude, longitude, speed: ((route.speed || 30) / 3.6) }));
      };
      step();
      watches.set(id, setInterval(step, 2000));
      return id;
    },
    clearWatch(id) { clearInterval(watches.get(id)); watches.delete(id); store.del('simAlong'); },
  };
  try { Object.defineProperty(navigator, 'geolocation', { value: fake, configurable: true }); } catch { /* */ }

  // แถบบอกว่าอยู่ในโหมดตัวอย่าง
  const page = location.pathname.replace(/\.html$/, '');
  const hint = page.startsWith('/driver') ? 'ใส่รหัสอะไรก็ได้ 4 ตัว · กดเริ่มวิ่งแล้วรถจะวิ่งเอง'
    : page.startsWith('/admin') ? 'แก้ไขได้ทุกอย่าง แต่เก็บไว้ในเครื่องนี้เท่านั้น'
    : page.startsWith('/demo') ? '' : 'รถในแผนที่เป็นรถจำลอง วิ่งตามเวลาจริง';
  if (page.startsWith('/admin') && !store.get('bus.admin')) store.set('bus.admin', 'demo');
  document.addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('div');
    b.className = 'demo-bar';
    b.innerHTML = `<b>🎬 โหมดตัวอย่าง</b> · ข้อมูลสมมติ ฉะเชิงเทรา${hint ? `<br><small>${hint}</small>` : ''}
      <span class="demo-acts">${page.startsWith('/demo') ? '' : '<a href="/demo">หน้ารวม</a>'}<a href="#" id="demoReset">เริ่มใหม่</a><a href="/?demo=0">ออก</a></span>`;
    document.body.prepend(b);
    b.querySelector('#demoReset').onclick = (e) => {
      e.preventDefault();
      Object.keys(localStorage).filter((k) => k.startsWith('demo:')).forEach((k) => localStorage.removeItem(k));
      location.reload();
    };
  });
}
