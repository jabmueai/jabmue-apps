// สร้าง demo-data.json ใหม่ (ต้องต่อเน็ต): node tests/build-demo-data.cjs demo-data.json
// สร้าง bus/demo-data.json: สายรถสาธิตในฉะเชิงเทรา (ป้าย = สถานที่จริง, เส้น = ถนนจริงจาก OSRM)
const fs = require('fs');
const OUT = process.argv[2];
const R = [
  { id: 'd1', name: 'สองแถวในเมือง ตลาดบ้านใหม่ – วัดโสธรฯ', color: '#e11d48', speed: 20,
    note: 'ค่าโดยสาร 10 บาท · วิ่งวนตลอดวัน', times: ['06:00','06:30','07:00','07:30','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','16:30','17:00','17:30','18:00'],
    stops: [['ตลาดบ้านใหม่ 100 ปี',13.69714,101.09079],['ร.ร.เบญจมราชรังสฤษฎิ์',13.69183,101.0763],['ร.ร.ดัดดรุณี',13.68995,101.07502],['รพ.พุทธโสธร',13.68618,101.0732],['ศาลากลางจังหวัด',13.68753,101.07029],['ม.ราชภัฏราชนครินทร์',13.67741,101.0704],['วัดโสธรวรารามวรวิหาร',13.67335,101.06643]] },
  { id: 'd2', name: 'ฉะเชิงเทรา – บางคล้า', color: '#2563eb', speed: 40,
    note: 'ค่าโดยสาร 25 บาท · จอดตลาดน้ำบางคล้า', extra: [0.3, 0.5, 0.7], times: ['05:30','06:30','07:30','08:30','10:00','11:30','13:00','14:30','16:00','17:30'],
    stops: [['สถานีขนส่งฉะเชิงเทรา',13.69218,101.05413],['สถานีรถไฟฉะเชิงเทรา',13.69533,101.05926],['ตลาดบ้านใหม่ 100 ปี',13.69714,101.09079],['วัดโพธิ์บางคล้า',13.72142,101.2022],['ตลาดน้ำบางคล้า',13.72836,101.20743],['รพ.บางคล้า',13.74579,101.2196]] },
  { id: 'd3', name: 'ฉะเชิงเทรา – บ้านโพธิ์', color: '#16a34a', speed: 35,
    note: 'ค่าโดยสาร 20 บาท', extra: [0.5, 0.75], times: ['06:00','07:00','08:00','09:30','11:00','13:00','15:00','16:30','18:00'],
    stops: [['สถานีขนส่งฉะเชิงเทรา',13.69218,101.05413],['ศาลากลางจังหวัด',13.68753,101.07029],['วัดโสธรวรารามวรวิหาร',13.67335,101.06643],['วัดสนามจันทร์',13.6011,101.07856],['รพ.บ้านโพธิ์',13.60112,101.08698]] },
  { id: 'd4', name: 'ฉะเชิงเทรา – บางน้ำเปรี้ยว', color: '#ea580c', speed: 40,
    note: 'ค่าโดยสาร 25 บาท · วันอาทิตย์รถออกถึง 15:00', times: ['05:45','07:00','08:30','10:30','12:30','14:30','16:30'],
    stops: [['สถานีรถไฟฉะเชิงเทรา',13.69533,101.05926],['รพ.บางน้ำเปรี้ยว',13.87171,101.05251]], extra: [0.2, 0.42, 0.65, 0.85] },
];
const D = [
  ['สมศักดิ์ (ลุงศักดิ์)','10-2241 ฉะเชิงเทรา','d1'],['บุญมี','10-3187 ฉะเชิงเทรา','d1'],['จันทร์เพ็ญ (ป้าจันทร์)','10-4420 ฉะเชิงเทรา','d1'],
  ['ประเสริฐ','12-1055 ฉะเชิงเทรา','d2'],['วิชัย','12-2290 ฉะเชิงเทรา','d2'],['สุนทร','12-3712 ฉะเชิงเทรา','d2'],
  ['มานพ','13-0871 ฉะเชิงเทรา','d3'],['สมพร (น้าพร)','13-1964 ฉะเชิงเทรา','d3'],
  ['ชาตรี','14-0532 ฉะเชิงเทรา','d4'],['ทองใบ','14-2218 ฉะเชิงเทรา','d4'],
];
const dist = (a, b) => { const r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r; const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 2 * 6371000 * Math.asin(Math.sqrt(h)); };
(async () => {
  const routes = [];
  for (const r of R) {
    const p = r.stops.map((s) => `${s[1]},${s[2]}`).join(';');
    const j = await fetch(`https://jabmue-bus.vercel.app/api/bus?a=road&p=${p}`).then((x) => x.json());
    if (!j.path) throw new Error('no path ' + r.id);
    // ลดจุด: เก็บจุดที่ห่างกัน >= 15 ม.
    const path = [j.path[0]];
    for (const q of j.path) if (dist(path[path.length - 1], q) >= 15) path.push(q.map((v) => Math.round(v * 1e5) / 1e5));
    path.push(j.path[j.path.length - 1]);
    // ป้ายริมทาง: วางบนเส้นทางจริงตามสัดส่วนระยะ ตั้งชื่อเป็น กม. นับจากต้นสาย
    const cum = [0]; for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + dist(path[i - 1], path[i]));
    const L = cum[cum.length - 1];
    const real = r.stops.map((s) => { let bi = 0, bd = 1e12; path.forEach((q, i) => { const d = dist(q, [s[1], s[2]]); if (d < bd) { bd = d; bi = i; } }); return { name: s[0], lat: s[1], lng: s[2], at: cum[bi] }; });
    const extra = (r.extra || []).map((f) => { const i = cum.findIndex((c) => c >= f * L); return { name: `ป้ายริมทาง กม. ${Math.round(cum[i] / 1000)}`, lat: path[i][0], lng: path[i][1], at: cum[i] }; });
    const stops = [...real, ...extra].sort((a, b) => a.at - b.at).map((s, i) => ({ id: `${r.id}s${i + 1}`, name: s.name, lat: s.lat, lng: s.lng }));
    routes.push({ id: r.id, name: r.name, color: r.color, speed: r.speed, note: r.note, road: true, times: r.times, stops, path });
    console.log('   ', stops.map((s) => s.name).join(' → '));
    console.log(r.id, r.name, (j.meters / 1000).toFixed(1) + ' กม.', path.length, 'จุด');
  }
  const drivers = D.map((d, i) => ({ id: `dd${i + 1}`, name: d[0], plate: d[1], routeId: d[2], hasPin: true }));
  fs.writeFileSync(OUT, JSON.stringify({ name: 'รถโดยสารประจำทาง ฉะเชิงเทรา (ตัวอย่าง)', routes, drivers, updated: 0 }));
  console.log('size', fs.statSync(OUT).size);
})();
