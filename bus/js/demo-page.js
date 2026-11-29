'use strict';
let cfg, map, busLayer, fitted = false;
const markers = new Map();

async function boot() {
  cfg = await api('config');
  $('#stRoutes').textContent = cfg.routes.length;
  $('#stStops').textContent = cfg.routes.reduce((n, r) => n + r.stops.length, 0);
  map = makeMap($('#map'));
  const all = [];
  cfg.routes.forEach((r) => {
    const g = buildRoute(r);
    L.polyline(g.pts, { color: r.color, weight: 5, opacity: 0.75 }).bindTooltip(esc(r.name), { sticky: true }).addTo(map);
    all.push(...g.pts);
    r.stops.forEach((s, i) => L.marker([s.lat, s.lng], { icon: stopIcon(false, i + 1) })
      .bindPopup(`<b>${esc(s.name)}</b><br>${esc(r.name)}<br><a href="/?demo=1&r=${encodeURIComponent(r.id)}&s=${encodeURIComponent(s.id)}">ดูว่ารถอีกกี่นาทีจะถึงป้ายนี้ →</a>`).addTo(map));
  });
  map.fitBounds(L.latLngBounds(all).pad(0.05));
  busLayer = L.layerGroup().addTo(map);
  tick();
  setInterval(tick, 2000);
}

async function tick() {
  if (document.hidden) return;
  const { buses } = await api('live');
  const now = Date.now();
  const fresh = buses.filter((b) => now - b.ts < 150000);
  $('#stBuses').textContent = fresh.length + ' คัน';
  const seen = new Set();
  buses.forEach((b) => {
    const r = cfg.routes.find((x) => x.id === b.routeId);
    if (!r) return;
    seen.add(b.id);
    const stale = now - b.ts > 150000;
    const icon = busIcon(stale ? '#9ca3af' : r.color, b.name.split(' ')[0], b.full);
    const pop = `<b>${esc(b.name)}</b> · ${esc(b.plate)}<br>${esc(r.name)}<br>มุ่งหน้าไป ${esc(headingTo(r, b.dir))}${b.full ? '<br>⚠️ รถเต็ม' : ''}${stale ? '<br>⚠️ สัญญาณหาย ' + fmtAgo(b.ts, now) : ''}`;
    let m = markers.get(b.id);
    if (!m) { m = L.marker([b.lat, b.lng], { icon, zIndexOffset: 1000 }).bindPopup(pop).addTo(busLayer); markers.set(b.id, m); }
    else { m.setLatLng([b.lat, b.lng]); m.setIcon(icon); m.setPopupContent(pop); }
  });
  for (const [id, m] of markers) if (!seen.has(id)) { busLayer.removeLayer(m); markers.delete(id); }
  $('#routeList').innerHTML = cfg.routes.map((r) => {
    const n = fresh.filter((b) => b.routeId === r.id).length;
    return `<div class="rt"><span class="dot" style="background:${r.color}"></span><div class="t"><b>${esc(r.name)}</b>
      <small>${r.stops.length} ป้าย · ${esc(r.stops[0].name)} ↔ ${esc(r.stops[r.stops.length - 1].name)}</small></div>
      <span class="badge ${n ? '' : 'gray'}">วิ่ง ${n} คัน</span></div>`;
  }).join('');
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
boot();
