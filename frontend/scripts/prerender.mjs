import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { routes, applySeo } from '../server/seo.mjs';
const root = resolve('dist');
const template = await readFile(resolve(root, 'index.html'), 'utf8');
for (const route of routes) {
  const dir = resolve(root, '.' + route);
  await mkdir(dir, { recursive: true });
  await writeFile(resolve(dir, 'index.html'), applySeo(template, route));
}
await writeFile(resolve(root, '404.html'), applySeo(template, '/not-found'));
