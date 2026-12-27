import { appendFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
const attempts = new Map();
function reply(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}
export function handleInquiry(req, res, next) {
  if (req.url?.split('?')[0] !== '/api/inquiries') return next();
  if (req.method !== 'POST') return reply(res, 405, { error: 'Method not allowed' });
  const ip = req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  for (const [key, value] of attempts) if (now - value.start > 60000) attempts.delete(key);
  const entry = attempts.get(ip) || { start: now, count: 0 };
  if (entry.count >= 10 || (!attempts.has(ip) && attempts.size >= 10000)) return reply(res, 429, { error: 'Try again later' });
  entry.count++; attempts.set(ip, entry);
  let size = 0;
  const chunks = [];
  req.on('data', chunk => { size += chunk.length; if (size <= 16000) chunks.push(chunk); });
  req.on('end', async () => {
    if (size > 16000) return reply(res, 413, { error: 'Request too large' });
    let data;
    try { data = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return reply(res, 400, { error: 'Invalid JSON' }); }
    const name = typeof data?.name === 'string' ? data.name.trim() : '';
    const email = typeof data?.email === 'string' ? data.email.trim() : '';
    const message = typeof data?.message === 'string' ? data.message.trim() : '';
    if (!name || name.length > 100 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10 || message.length > 3000)
      return reply(res, 400, { error: 'Invalid fields' });
    const reference = randomUUID();
    const file = resolve(process.env.INQUIRY_FILE || 'data/inquiries.ndjson');
    try {
      await mkdir(dirname(file), { recursive: true });
      await appendFile(file, JSON.stringify({ reference, name, email, message, createdAt: new Date().toISOString() }) + '\n', { mode: 0o600 });
      reply(res, 201, { reference });
    } catch { reply(res, 500, { error: 'Unable to save request' }); }
  });
  req.on('error', () => { if (!res.headersSent) reply(res, 400, { error: 'Invalid request' }); });
}
