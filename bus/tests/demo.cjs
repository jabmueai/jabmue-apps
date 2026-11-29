// ทดสอบโหมดตัวอย่าง: node tests/demo.cjs <BASE_URL> <โฟลเดอร์เก็บภาพ>
const { chromium, devices } = require('playwright');
const [BASE, SP] = process.argv.slice(2);
const res = []; const check = (n, ok, x = '') => { res.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${x ? '  — ' + x : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(BASE.startsWith('https') ? { proxy: { server: process.env.HTTPS_PROXY } } : {});
  const c = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2, serviceWorkers: 'block' });
  const errs = [], realApi = [];
  c.on('request', (r) => { const u = r.url(); if (u.includes('/api/bus') && !/a=(geo|road)/.test(u)) realApi.push(u); });
  const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('dialog', (d) => d.accept());
  // หน้ารวม
  await p.goto(BASE + '/demo'); await sleep(3500);
  const nb = await p.locator('#map .bus-pin').count();
  check('หน้ารวม: มีรถจำลองบนแผนที่', nb >= 8, `${nb} คัน`);
  check('หน้ารวม: สถิติ', (await p.textContent('#stRoutes')) === '4' && /\d+ คัน/.test(await p.textContent('#stBuses')), `${await p.textContent('#stBuses')} · ${await p.textContent('#stStops')} ป้าย`);
  check('หน้ารวม: แถบโหมดตัวอย่าง', await p.isVisible('.demo-bar'));
  check('ภาพแผนที่ขึ้น', (await p.locator('#map .leaflet-tile-loaded').count()) > 0);
  const snap = () => p.evaluate(() => [...markers.entries()].map(([id, m]) => [id, m.getLatLng().lat, m.getLatLng().lng]));
  const pos1 = await snap();
  await sleep(4500);
  const pos2 = await snap();
  const moved = pos2.filter(([id, la, ln]) => { const o = pos1.find((x) => x[0] === id); return o && (o[1] !== la || o[2] !== ln); }).length;
  check('รถขยับเองตามเวลา', moved >= pos1.length - 3, `ขยับ ${moved} จาก ${pos1.length} คัน (ที่เหลือจอดพักปลายสาย/สัญญาณหาย)`);
  await p.screenshot({ path: SP + '/demo-hub.png' });
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.screenshot({ path: SP + '/demo-hub-full.png', fullPage: true });
  // ผู้โดยสาร
  await p.click('.roles a >> nth=0'); await sleep(2000);
  check('ผู้โดยสาร: เห็น 4 สาย พร้อมจำนวนรถ', (await p.locator('#routeList .choice').count()) === 4 && (await p.textContent('#routeList')).includes('วิ่งอยู่'));
  await p.click('#routeList [data-r="d1"]');
  await p.click('#btnNear'); await sleep(1200);
  const near = await p.textContent('#stopList .on');
  check('ผู้โดยสาร: หาป้ายใกล้ (GPS จำลอง)', near.includes('ตลาดบ้านใหม่'), near.trim().slice(0, 40));
  await p.click('#stopList [data-i="3"]'); await sleep(1500);
  const eta = await p.textContent('#nextEta');
  check('ผู้โดยสาร: เห็นเวลาถึง', /ประมาณ|ใกล้ถึง/.test(eta), `${await p.textContent('#nextLb')} ${eta}`);
  check('ผู้โดยสาร: รายการรถ 3 คัน', (await p.locator('#busList .bus').count()) === 3);
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.screenshot({ path: SP + '/demo-pass.png' });
  // คนขับ
  await p.goto(BASE + '/driver'); await sleep(1500);
  check('คนขับ: รายชื่อ 10 คน', (await p.locator('#whoList [data-id]').count()) === 10);
  await p.click('#whoList [data-id="dd10"]');
  for (const k of '0000') await p.click(`#pad [data-k="${k}"]`);
  await p.click('#pad [data-k="ตกลง"]'); await p.waitForSelector('#vReady:not(.hide)');
  check('คนขับ: รหัสอะไรก็ได้', true);
  await p.click('#btnStart'); await sleep(13000);
  check('คนขับ: แชร์ตำแหน่งได้', (await p.textContent('#runState')).includes('กำลังแชร์'), await p.textContent('#runNext'));
  await p.screenshot({ path: SP + '/demo-driver.png' });
  const p2 = await c.newPage(); p2.on('pageerror', (e) => errs.push(e.message));
  await p2.goto(BASE + '/?demo=1&r=d4&s=d4s6'); await sleep(2500);
  check('รถที่เราขับ ขึ้นในหน้าผู้โดยสาร', (await p2.textContent('#busList')).includes('ทองใบ'));
  // แอดมิน
  await p2.goto(BASE + '/admin'); await sleep(3000);
  check('แอดมิน: เข้าได้ไม่ต้องใส่รหัส', await p2.isVisible('#vMain'));
  const lt = await p2.textContent('#liveTitle');
  check('แอดมิน: เห็นรถทุกคัน', /รถที่วิ่งอยู่ (9|10) คัน/.test(lt), lt);
  await p2.screenshot({ path: SP + '/demo-admin.png' });
  await p2.click('[data-t=routes]');
  check('แอดมิน: 4 สาย', (await p2.locator('#routeList [data-edit]').count()) === 4);
  await p.click('#btnStop'); await sleep(500);
  // ออก
  await p2.goto(BASE + '/?demo=0'); await sleep(2000);
  check('ออกจากโหมดตัวอย่าง → ไม่มีแถบ', !(await p2.isVisible('.demo-bar')));
  const before = realApi.length;
  check('ระหว่างโหมดตัวอย่าง ไม่เรียก API จริงเลย', realApi.filter((u) => !u.includes('a=config') && !u.includes('a=live')).length === 0 && before > 0, `${realApi.length} คำขอหลังออก (config/live ปกติ)`);
  check('ไม่มี JS error', errs.length === 0, errs.join(' | '));
  console.log(`${res.filter(Boolean).length}/${res.length} ผ่าน`);
  await b.close();
})().catch((e) => { console.error('CRASH', e); process.exit(1); });
