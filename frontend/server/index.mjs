import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { handleInquiry } from './inquiries.mjs';
import { routes } from './seo.mjs';
const root = resolve('dist');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon', '.json': 'application/json' };
createServer((req, res) => handleInquiry(req, res, async () => {
  try {
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); return res.end(); }
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const route = path.replace(/\/$/, '') || '/';
    let file = resolve(root, '.' + path);
    if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403); return res.end(); }
    let status = 200;
    if (routes.includes(route)) file = resolve(root, '.' + (route === '/' ? '' : route), 'index.html');
    else {
      try { if (!(await stat(file)).isFile()) throw new Error(); }
      catch { file = resolve(root, '404.html'); status = 404; }
    }
    const body = await readFile(file);
    res.writeHead(status, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch { if (!res.headersSent) res.writeHead(500); res.end(); }
})).listen(Number(process.env.PORT || 4173), process.env.HOST || '127.0.0.1', () => console.log('Athera server is listening.'));
