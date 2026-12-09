import { cp, copyFile, mkdir, rm } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const dist = new URL('dist/', root);
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const name of ['assets', 'data', 'src', 'scenes'])
  await cp(new URL(name, root), new URL(name, dist), { recursive: true });
for (const name of ['index.html', 'style.css'])
  await copyFile(new URL(name, root), new URL(name, dist));
