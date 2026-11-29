'use strict';
let cfg = null, me = store.get('bus.driver'), pinFor = null, pin = '';
let run = store.get('bus.run'); // { routeId, dir, full }
let watchId = null, wake = null, last = null, lastSent = 0, sending = false, g = null, extreme = null, sentTimer = null, failCount = 0;

const views = ['vLoad', 'vWho', 'vPin', 'vReady', 'vRun'];
function show(v) { views.forEach((x) => $('#' + x).classList.toggle('hide', x !== v)); window.scrollTo(0, 0); }
const driver = () => cfg.drivers.find((d) => d.id === me?.id);
const routeById = (id) => cfg.routes.find((r) => r.id === id);

async function boot() {
  try {
    cfg = await api('config');
    store.set('bus.cfgCache', cfg);
  } catch (e) {
    cfg = store.get('bus.cfgCache');
    if (!cfg) { $('#vLoad').innerHTML = `<p>${esc(e.message)}</p><button class="big pri" data-reload>ลองใหม่</button>`; return; }
  }
  if (me && !driver()) { store.del('bus.driver'); me = null; }
  if (!me) return who();
  if (run && routeById(run.routeId)) return startRun(true);
  ready();
}

function who() {
  if (!cfg.drivers.length) {
    $('#whoList').innerHTML = '<div class="card">ยังไม่มีรายชื่อคนขับ ให้ผู้ดูแลเพิ่มชื่อคุณที่หน้าแอดมินก่อน</div>';
  } else {
    $('#whoList').innerHTML = cfg.drivers.map((d) => `<button class="choice" data-id="${esc(d.id)}"><span style="font-size:32px">👤</span>
      <span class="t">${esc(d.name)}<small>${esc(d.plate || '')}${d.routeId && routeById(d.routeId) ? ' · ' + esc(routeById(d.routeId).name) : ''}</small></span></button>`).join('');
  }
  show('vWho');
}
$('#whoList').onclick = (e) => {
  const b = e.target.closest('[data-id]');
  if (!b) return;
  pinFor = cfg.drivers.find((d) => d.id === b.dataset.id);
  pin = '';
  $('#pinName').textContent = pinFor.name;
  $('#pinErr').classList.add('hide');
  drawPin();
  show('vPin');
};
$('#pinBack').onclick = who;

$('#pad').innerHTML = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'ลบ', '0', 'ตกลง'].map((k) =>
  `<button data-k="${k}" ${k === 'ตกลง' ? 'class="go" style="font-size:24px"' : k === 'ลบ' ? 'style="font-size:22px"' : ''}>${k}</button>`).join('');
function drawPin() {
  const n = Math.max(4, pin.length);
  $('#pinShow').innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join('');
}
$('#pad').onclick = async (e) => {
  const k = e.target.closest('[data-k]')?.dataset.k;
  if (!k) return;
  if (k === 'ลบ') pin = pin.slice(0, -1);
  else if (k === 'ตกลง') return login();
  else if (pin.length < 8) pin += k;
  drawPin();
};
async function login() {
  if (pin.length < 4) return;
  const err = $('#pinErr');
  try {
    const { token } = await api('driver-login', { driverId: pinFor.id, pin });
    me = { id: pinFor.id, token };
    store.set('bus.driver', me);
    ready();
  } catch (e) {
    err.textContent = e.message;
    err.classList.remove('hide');
    pin = '';
    drawPin();
    if (navigator.vibrate) navigator.vibrate(200);
  }
}

// ---------- ก่อนออกรถ ----------
let pick = { routeId: null, dir: 1 };
function ready() {
  const d = driver();
  $('#hiName').textContent = `สวัสดี ${d.name}`;
  $('#hiPlate').textContent = d.plate ? `ทะเบียน ${d.plate}` : '';
  const routes = cfg.routes.filter((r) => r.stops.length >= 2);
  pick.routeId = routeById(pick.routeId) ? pick.routeId : (routeById(d.routeId) ? d.routeId : routes[0]?.id);
  $('#routePick').classList.toggle('hide', routes.length < 2);
  $('#routeList').innerHTML = routes.map((r) => `<button class="choice${r.id === pick.routeId ? ' on' : ''}" data-r="${esc(r.id)}"><span class="dot" style="background:${r.color}"></span><span class="t">${esc(r.name)}</span></button>`).join('');
  drawDir();
  $('#btnStart').disabled = !pick.routeId;
  if (!routes.length) $('#dirList').innerHTML = '<div class="status warn">ยังไม่มีสายรถที่มีป้ายครบ ให้ผู้ดูแลตั้งค่าก่อน</div>';
  show('vReady');
}
function drawDir() {
  const r = routeById(pick.routeId);
  if (!r) return;
  $('#dirList').innerHTML = [1, -1].map((d) => `<button class="choice${pick.dir === d ? ' on' : ''}" data-d="${d}"><span style="font-size:28px">${d === 1 ? '➡️' : '⬅️'}</span>
    <span class="t">ไป ${esc(headingTo(r, d))}<small>จาก ${esc(headingTo(r, -d))}</small></span></button>`).join('');
}
$('#routeList').onclick = (e) => { const b = e.target.closest('[data-r]'); if (b) { pick.routeId = b.dataset.r; ready(); } };
$('#dirList').onclick = (e) => { const b = e.target.closest('[data-d]'); if (b) { pick.dir = Number(b.dataset.d); drawDir(); } };
$('#btnLogout').onclick = () => { if (confirm('ออกจากระบบ?')) { api('logout', { token: me.token }).catch(() => {}); store.del('bus.driver'); me = null; who(); } };
$('#btnStart').onclick = () => {
  run = { routeId: pick.routeId, dir: pick.dir, full: false };
  store.set('bus.run', run);
  startRun(false);
};

// ---------- กำลังวิ่ง ----------
function startRun(resumed) {
  const r = routeById(run.routeId);
  g = buildRoute(r);
  extreme = null;
  last = null;
  lastSent = 0;
  drawRun();
  show('vRun');
  $('#runSent').textContent = 'กำลังหาตำแหน่ง GPS...';
  if (!navigator.geolocation) return gpsFail({ code: 2 });
  watchId = navigator.geolocation.watchPosition(onPos, gpsFail, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
  keepAwake();
  clearInterval(sentTimer);
  sentTimer = setInterval(() => {
    drawSent();
    // ถ้ารถจอดนิ่ง GPS อาจไม่ส่งค่าใหม่ ส่งตำแหน่งเดิมซ้ำทุก 45 วินาที ให้ผู้โดยสารรู้ว่ายังวิ่งอยู่
    if (!last) return;
    const age = Date.now() - lastSent;
    if (age > 45000 || (age > 8000 && movedSinceSent() > 30)) send();
  }, 5000);
  if (resumed) toast('แชร์ตำแหน่งต่อจากเดิม');
}
function drawRun() {
  const r = routeById(run.routeId);
  $('#runRoute').innerHTML = `<span style="color:${r.color}">●</span> ${esc(r.name)}`;
  $('#runDir').textContent = headingTo(r, run.dir);
  const f = $('#btnFull');
  f.classList.toggle('on', run.full);
  f.textContent = run.full ? '🚫 รถเต็มแล้ว (กดเมื่อมีที่ว่าง)' : '🙋 รถยังว่าง (กดเมื่อรถเต็ม)';
}
function drawSent() {
  if (!lastSent) return;
  const s = Math.round((Date.now() - lastSent) / 1000);
  const bad = failCount > 0;
  $('#runState').innerHTML = bad ? '⚠️ ส่งไม่ได้ กำลังลองใหม่' : '<span class="live-dot"></span> กำลังแชร์ตำแหน่ง';
  $('#runState').style.color = bad ? 'var(--bad)' : 'var(--ok)';
  $('#runSent').textContent = bad ? 'สัญญาณเน็ตไม่ดี ไม่ต้องทำอะไร ระบบจะส่งเองเมื่อมีสัญญาณ' : `ส่งตำแหน่งล่าสุด ${s < 5 ? 'เมื่อกี้' : s + ' วินาทีที่แล้ว'}`;
}

function onPos(p) {
  const c = p.coords;
  last = { lat: c.latitude, lng: c.longitude, acc: c.accuracy, spd: c.speed != null && c.speed >= 0 ? c.speed : null };
  const pr = project(g, [last.lat, last.lng], extreme?.along);
  last.along = pr.along;
  last.off = pr.off;
  autoDirection(pr);
  // ป้ายถัดไป
  const r = g.route;
  let ni = -1;
  if (pr.off < 1500) {
    if (run.dir === 1) ni = g.stopAlong.findIndex((a) => a > pr.along + 50);
    else for (let i = g.stopAlong.length - 1; i >= 0; i--) if (g.stopAlong[i] < pr.along - 50) { ni = i; break; }
  }
  $('#runNext').textContent = pr.off >= 1500 ? `อยู่นอกเส้นทาง (ห่างเส้นทาง ${fmtDist(pr.off)})`
    : ni >= 0 ? `ป้ายถัดไป: ${r.stops[ni].name} (อีก ${fmtDist(Math.abs(g.stopAlong[ni] - pr.along) * g.factor)})` : 'ใกล้ถึงปลายทางแล้ว';
  const age = Date.now() - lastSent;
  if (age > 30000 || (movedSinceSent() > 30 && age > 8000)) send();
}

// เดาทิศทางเอง: ถ้ารถวิ่งย้อนทางเกิน 400 ม. แปลว่ากลับรถแล้ว
function autoDirection(pr) {
  if (pr.off > 300 || !Number.isFinite(pr.along)) return;
  if (!extreme) { extreme = { along: pr.along }; return; }
  if (run.dir === 1) {
    if (pr.along > extreme.along) extreme.along = pr.along;
    else if (extreme.along - pr.along > 400) flip(true, pr.along);
  } else {
    if (pr.along < extreme.along) extreme.along = pr.along;
    else if (pr.along - extreme.along > 400) flip(true, pr.along);
  }
}
function flip(auto, along) {
  run.dir = -run.dir;
  store.set('bus.run', run);
  extreme = along != null ? { along } : null;
  drawRun();
  toast(`${auto ? 'ระบบเปลี่ยนให้อัตโนมัติ: ' : ''}ตอนนี้มุ่งหน้าไป ${headingTo(g.route, run.dir)}`, 3500);
  if (last) send();
}
$('#btnFlip').onclick = () => flip(false, last?.along);
$('#btnFull').onclick = () => { run.full = !run.full; store.set('bus.run', run); drawRun(); if (last) send(); };

let lastSentPos = null;
const movedSinceSent = () => (lastSentPos ? dist([lastSentPos.lat, lastSentPos.lng], [last.lat, last.lng]) : Infinity);
async function send() {
  if (sending || !last) return;
  sending = true;
  const pos = { ...last };
  try {
    await api('ping', { token: me.token, routeId: run.routeId, dir: run.dir, full: run.full, ...pos });
    lastSent = Date.now();
    lastSentPos = pos;
    failCount = 0;
  } catch (e) {
    failCount++;
    if (e.status === 401) {
      stopRun(false);
      store.del('bus.driver');
      me = null;
      alert('กรุณาเข้าสู่ระบบใหม่');
      return who();
    }
    if (!lastSent) lastSent = Date.now() - 1;
  } finally {
    sending = false;
    drawSent();
  }
}

function gpsFail(e) {
  $('#runState').innerHTML = '⚠️ หาตำแหน่งไม่ได้';
  $('#runState').style.color = 'var(--bad)';
  $('#runSent').innerHTML = `${esc(gpsError(e))}<br><small>วิธีแก้: เปิด GPS (ตำแหน่ง) ในมือถือ แล้วอนุญาตให้เว็บนี้ใช้ตำแหน่ง จากนั้นกด "หยุดวิ่ง" แล้วเริ่มใหม่</small>`;
}

async function keepAwake() {
  try { if ('wakeLock' in navigator) wake = await navigator.wakeLock.request('screen'); } catch { /* บางเครื่องไม่รองรับ */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && watchId != null) { keepAwake(); if (last) send(); }
});

function stopRun(tellServer = true) {
  if (watchId != null) navigator.geolocation.clearWatch(watchId);
  watchId = null;
  clearInterval(sentTimer);
  try { wake?.release(); } catch { /* */ }
  wake = null;
  run = null;
  store.del('bus.run');
  if (tellServer && me) api('stop', { token: me.token }).catch(() => {});
}
$('#btnStop').onclick = () => {
  if (!confirm('หยุดแชร์ตำแหน่ง? ผู้โดยสารจะไม่เห็นรถของคุณ')) return;
  stopRun(true);
  toast('หยุดแล้ว ขอบคุณครับ 🙏');
  ready();
};

boot();
