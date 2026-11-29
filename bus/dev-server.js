// ทดสอบในเครื่อง: node dev-server.js แล้วเปิด http://localhost:3000
// (บน Vercel ไม่ได้ใช้ไฟล์นี้)
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import handler from './api/bus.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const port = Number(process.env.PORT || 3000);
// ใช้ header ชุดเดียวกับ vercel.json (CSP ฯลฯ) จะได้ทดสอบเหมือนของจริง
const vcfg = JSON.parse(await fs.readFile(path.join(root, 'vercel.json'), 'utf8'));
const applyHeaders = (res, p) => {
  for (const h of vcfg.headers || []) if (new RegExp('^' + h.source.replace('(.*)', '.*') + '$').test(p)) for (const { key, value } of h.headers) if (!/Strict-Transport|upgrade/i.test(key)) res.setHeader(key, value.replace('; upgrade-insecure-requests', ''));
};

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  applyHeaders(res, u.pathname);
  if (u.pathname.startsWith('/api/bus')) {
    let raw = '';
    for await (const c of req) raw += c;
    req.query = Object.fromEntries(u.searchParams);
    try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = {}; }
    res.status = (c) => { res.statusCode = c; return res; };
    res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    return handler(req, res);
  }
  let p = u.pathname === '/' ? '/index.html' : u.pathname;
  if (!path.extname(p)) p += '.html';
  const file = path.join(root, path.normalize(p));
  if (!file.startsWith(root) || file.includes(`${path.sep}api${path.sep}`)) { res.statusCode = 404; return res.end(); }
  try {
    const data = await fs.readFile(file);
    res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
    res.end(data);
  } catch {
    res.statusCode = 404;
    res.end('not found');
  }
}).listen(port, () => console.log(`http://localhost:${port}`));
