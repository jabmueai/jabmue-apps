// ทดสอบความปลอดภัย: node tests/security.cjs <BASE_URL> <adminPin> [fresh]
// fresh = ทดสอบกับเซิร์ฟเวอร์ทดสอบ (มีทดสอบล็อกบัญชีแอดมิน) · ไม่ใส่ = เว็บจริง (ไม่ล็อกแอดมิน, คืนข้อมูลเดิมตอนจบ)
const { chromium } = require('playwright');
const [BASE, PIN, FRESH] = process.argv.slice(2);
const res = [];
const check = (n, ok, x = '') => { res.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${x ? '  — ' + x : ''}`); };

(async () => {
  const b = await chromium.launch(BASE.startsWith('https') && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {});
  const c = await b.newContext({ serviceWorkers: 'block', geolocation: { latitude: 13.69, longitude: 101.07 }, permissions: ['geolocation'] });
  const req = c.request;
  const call = async (a, body, qs = '') => {
    const r = body ? await req.post(`${BASE}/api/bus?a=${a}${qs}`, { data: body }) : await req.get(`${BASE}/api/bus?a=${a}${qs}`);
    let j = {}; try { j = await r.json(); } catch {}
    return { s: r.status(), j, h: r.headers() };
  };

  // ---------- header ----------
  const home = await req.get(BASE + '/');
  const h = home.headers();
  check('มี Content-Security-Policy ห้ามสคริปต์จากที่อื่น', /script-src 'self'(;|$)/.test(h['content-security-policy'] || ''));
  check('ห้ามเว็บอื่นฝังหน้าเรา (frame-ancestors / X-Frame-Options)', /frame-ancestors 'none'/.test(h['content-security-policy'] || '') && h['x-frame-options'] === 'DENY');
  check('X-Content-Type-Options: nosniff', h['x-content-type-options'] === 'nosniff');
  check('Referrer-Policy', h['referrer-policy'] === 'strict-origin-when-cross-origin');
  check('Permissions-Policy จำกัดกล้อง/ไมค์', /camera=\(\)/.test(h['permissions-policy'] || ''));
  if (BASE.startsWith('https')) check('HSTS', /max-age=\d{7,}/.test(h['strict-transport-security'] || ''));
  const apiH = (await call('status')).h;
  check('API ไม่ให้ cache ข้อมูลส่วนตัว (status no-store)', /no-store/.test(apiH['cache-control'] || ''));

  // ---------- ไม่มีหน้าไหนโดน CSP บล็อก / ไม่มีสคริปต์ในหน้า ----------
  for (const path of ['/', '/driver', '/admin', '/help', '/demo', '/privacy']) {
    const p = await c.newPage();
    const v = [];
    p.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) v.push(m.text().slice(0, 120)); });
    p.on('pageerror', (e) => v.push(e.message));
    await p.goto(BASE + path); await p.waitForTimeout(2500);
    const inline = await p.evaluate(() => [...document.scripts].filter((s) => !s.src && s.textContent.trim()).length + document.querySelectorAll('[onclick],[onload],[onerror]').length);
    check(`หน้า ${path}: ไม่มี CSP violation และไม่มีสคริปต์ฝังในหน้า`, v.length === 0 && inline === 0, v.join(' | ') || `inline=${inline}`);
    await p.close();
  }
  await req.get(BASE + '/?demo=0');

  // ---------- ข้อมูลไม่หลุด ----------
  const pub = JSON.stringify((await call('config')).j);
  check('config สาธารณะไม่มี hash/salt/รหัส', !/pinHash|salt|"pin"/.test(pub));
  check('หน้าเว็บไม่มีความลับ (ไม่มี token Upstash ใน common.js)', !/UPSTASH|KV_REST|Bearer/.test(await (await req.get(BASE + '/common.js')).text()));
  check('ไฟล์ทดสอบ/เอกสารภายในไม่ถูกเผยแพร่', (await req.get(BASE + '/tests/qa.cjs')).status() === 404 && (await req.get(BASE + '/api/_store.js')).status() === 404);

  // ---------- สิทธิ์ ----------
  check('ไม่มี token → แก้ข้อมูลไม่ได้', (await call('save-config', { config: { routes: [] } })).s === 401);
  check('token ปลอม → แก้ข้อมูลไม่ได้', (await call('save-config', { token: 'x'.repeat(32), config: { routes: [] } })).s === 401);
  check('token รูปแบบแปลก (injection) ถูกปฏิเสธ', (await call('admin-config', { token: 'sess:*' })).s === 401);
  check('GET คำสั่งเขียน → 405', (await call('ping')).s === 405);

  // ---------- แอดมิน: login, สร้างข้อมูลทดสอบ ----------
  let admin = (await call(FRESH ? 'setup' : 'admin-login', { pin: PIN })).j.token;
  if (FRESH && !admin) admin = (await call('admin-login', { pin: PIN })).j.token;
  check('แอดมินเข้าระบบได้', !!admin);
  const backup = (await call('admin-config', { token: admin })).j;
  const evilId = `x');alert(1);//`;
  const cfg = {
    name: backup.name,
    routes: [...backup.routes, { id: evilId, name: 'SEC <img src=x onerror=alert(1)>', color: 'red;background:url(x)', stops: [{ id: '"><svg>', name: 'a', lat: 13.69, lng: 101.07 }, { id: 'ok2', name: 'b', lat: 13.70, lng: 101.08 }], times: ['<b>'] }],
    drivers: [...backup.drivers.map(({ id, name, plate, routeId }) => ({ id, name, plate, routeId })), { id: 'secdrv', name: 'SEC คนขับ', plate: '', routeId: 'x"', pin: '1357' }],
  };
  check('บันทึกข้อมูลทดสอบ', (await call('save-config', { token: admin, config: cfg })).s === 200);
  const saved = (await call('admin-config', { token: admin })).j;
  const sr = saved.routes.find((r) => r.name.startsWith('SEC'));
  check('id อันตรายถูกแทนด้วย id ปลอดภัย', sr && /^[A-Za-z0-9_-]+$/.test(sr.id) && sr.stops.every((s) => /^[A-Za-z0-9_-]+$/.test(s.id)), sr && sr.id);
  check('สีที่ไม่ใช่ #hex ถูกแทนด้วยค่าปกติ', sr && /^#[0-9a-f]{6}$/i.test(sr.color));
  check('เวลาที่ไม่ใช่ HH:MM ถูกตัดทิ้ง', sr && sr.times.length === 0);
  check('routeId คนขับที่แปลกถูกล้าง', saved.drivers.find((d) => d.id === 'secdrv')?.routeId === '');

  // หน้าผู้โดยสารแสดงชื่อ HTML เป็นข้อความ ไม่รันสคริปต์
  const p = await c.newPage();
  let alerted = false;
  p.on('dialog', (d) => { alerted = true; d.dismiss(); });
  await p.goto(`${BASE}/?r=${sr.id}&s=${sr.stops[0].id}`); await p.waitForTimeout(2500);
  check('ชื่อสายที่มี HTML ไม่ถูกรันเป็นโค้ด (XSS)', !alerted && (await p.innerHTML('#wRoute')).includes('&lt;img'));
  await p.close();

  // ---------- คนขับ: เปลี่ยนรหัสแล้ว session เก่าใช้ไม่ได้ ----------
  const d1 = (await call('driver-login', { driverId: 'secdrv', pin: '1357' })).j.token;
  check('คนขับเข้าระบบได้', !!d1);
  check('คนขับส่งตำแหน่งได้', (await call('ping', { token: d1, lat: 13.69, lng: 101.07, routeId: sr.id })).s === 200);
  cfg.drivers = cfg.drivers.map((d) => (d.id === 'secdrv' ? { ...d, pin: '2468' } : d));
  cfg.routes = saved.routes;
  await call('save-config', { token: admin, config: cfg });
  check('เปลี่ยนรหัสคนขับ → มือถือเครื่องเดิมหลุดทันที', (await call('ping', { token: d1, lat: 13.69, lng: 101.07 })).s === 401);
  const d2 = (await call('driver-login', { driverId: 'secdrv', pin: '2468' })).j.token;
  check('รหัสใหม่ใช้ได้', !!d2);
  await call('logout', { token: d2 });
  check('ออกจากระบบ → token ใช้ไม่ได้อีก', (await call('ping', { token: d2, lat: 13.69, lng: 101.07 })).s === 401);

  // ---------- กันเดารหัส ต่อบัญชี ----------
  let codes = [];
  for (let i = 0; i < 11; i++) codes.push((await call('driver-login', { driverId: 'secdrv', pin: String(1000 + i) })).s);
  check('เดารหัสคนขับผิด 10 ครั้ง → ล็อก (429)', codes[10] === 429, codes.join(','));
  check('ล็อกแล้ว รหัสถูกก็เข้าไม่ได้ (กันเดาต่อ)', (await call('driver-login', { driverId: 'secdrv', pin: '2468' })).s === 429);

  if (FRESH) {
    // เปลี่ยนรหัสแอดมิน → session เก่าหลุด
    const other = (await call('admin-login', { pin: PIN })).j.token;
    const r = await call('admin-pin', { token: admin, pin: '9753' });
    check('เปลี่ยนรหัสแอดมิน → ได้ session ใหม่', !!r.j.token);
    check('เปลี่ยนรหัสแอดมิน → เครื่องอื่นหลุด', (await call('admin-config', { token: other })).s === 401);
    admin = r.j.token;
    // จำกัดการค้นหา
    let last = 0;
    for (let i = 0; i < 62; i++) last = (await call('geo', null, `&q=zz${i}`)).s;
    check('ค้นหาสถานที่ถี่เกิน → 429', last === 429);
  }

  // ---------- คืนข้อมูลเดิม ----------
  const restore = { name: backup.name, routes: backup.routes, drivers: backup.drivers.map(({ id, name, plate, routeId }) => ({ id, name, plate, routeId })) };
  const rr = await call('save-config', { token: admin, config: restore });
  const after = (await call('admin-config', { token: admin })).j;
  check('คืนข้อมูลเดิม', rr.s === 200 && !after.routes.some((r) => r.name.startsWith('SEC')) && !after.drivers.some((d) => d.id === 'secdrv'));
  await call('logout', { token: admin });

  console.log(`\n${res.filter(Boolean).length}/${res.length} ผ่าน`);
  await b.close();
})().catch((e) => { console.error('CRASH', e); process.exit(1); });
