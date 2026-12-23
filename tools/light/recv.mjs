// receives the exported geometry from the local preview page (only listens on this computer)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const dir = process.argv[2];
http.createServer((q, r) => {
  r.setHeader('Access-Control-Allow-Origin', 'http://localhost:8731'); r.setHeader('Access-Control-Allow-Headers', '*');
  if (q.method !== 'POST') return r.end();
  const n = path.basename(decodeURIComponent(q.url)); const w = fs.createWriteStream(path.join(dir, n));
  q.pipe(w); w.on('finish', () => { r.end('ok'); console.log(n); });
}).listen(8799, '127.0.0.1');
