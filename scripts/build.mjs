import { cp, copyFile, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = new URL('../', import.meta.url);
const dist = new URL('dist/', root);
const archivedKitModels = fileURLToPath(new URL('assets/kits', root));
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const name of ['assets', 'data', 'src', 'scenes'])
  await cp(new URL(name, root), new URL(name, dist), {
    recursive: true,
    filter: (source) => source !== archivedKitModels,
  });
for (const name of ['index.html', 'style.css'])
  await copyFile(new URL(name, root), new URL(name, dist));
