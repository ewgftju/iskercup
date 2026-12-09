import http from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary',
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.bin': 'application/octet-stream',
};
const port = Number(process.env.PORT || 3000);
const server = http.createServer((req, res) => {
  try {
    const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const path = resolve(
      root,
      '.' + (name === '/' ? '/index.html' : name === '/api/season' ? '/data/season.json' : name)
    );
    if (
      !path.startsWith(resolve(root) + sep) ||
      name.split('/').some((x) => x.startsWith('.')) ||
      !statSync(path).isFile()
    ) {
      res.writeHead(404).end();
      return;
    }
    res.setHeader('Content-Type', types[extname(path)] || 'application/octet-stream');
    createReadStream(path).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
});
server.listen(port, '0.0.0.0', () => console.log('ISKER Cup listening on ' + port));
