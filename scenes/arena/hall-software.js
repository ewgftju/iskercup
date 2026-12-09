import { createActorRaster } from './actor-raster.js';

// Keep the stationary stand in one canvas and the animated court in a depth-tested overlay.
export function softwarePainter(canvas, model) {
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return null;
  const actors = createActorRaster(canvas, model);
  const points = [],
    index = new Map();
  function number(point) {
    const key = point.join('|');
    if (!index.has(key)) {
      index.set(key, points.length);
      points.push(point);
    }
    return index.get(key);
  }
  function primitive(item, line) {
    const centre = [0, 0, 0];
    for (const p of item.points) for (let i = 0; i < 3; i++) centre[i] += p[i] / item.points.length;
    const layer =
      item.material === 'floor'
        ? 1
        : item.material === 'shadow'
          ? 2
          : Math.max(...item.points.map((p) => p[2])) <= 0.032
            ? 0
            : 3;
    return { ...item, indices: item.points.map(number), centre: item.sortAnchor || centre, line, layer };
  }
  const items = [
    ...model.faces.map((f) => primitive(f, false)),
    ...model.lines.map((l) => primitive(l, true)),
  ];
  const xy = new Float32Array(points.length * 2);
  const closePath = (q) => {
    const i = q.indices[0] * 2;
    ctx.beginPath();
    ctx.moveTo(xy[i], xy[i + 1]);
    for (let j = 1; j < q.indices.length; j++) {
      const k = q.indices[j] * 2;
      ctx.lineTo(xy[k], xy[k + 1]);
    }
    if (!q.line) ctx.closePath();
  };
  function stamp(q, image) {
    const [i, j, k] = q.indices,
      [u, v] = q.uv[0];
    const u1 = q.uv[1][0] - u,
      u2 = q.uv[2][0] - u,
      v1 = q.uv[1][1] - v,
      v2 = q.uv[2][1] - v;
    const det = u1 * v2 - u2 * v1;
    if (Math.abs(det) < 0.000001) return;
    const x = xy[2 * i],
      y = xy[2 * i + 1],
      x1 = xy[2 * j] - x,
      x2 = xy[2 * k] - x,
      y1 = xy[2 * j + 1] - y,
      y2 = xy[2 * k + 1] - y;
    const a = (x1 * v2 - x2 * v1) / det,
      b = (y1 * v2 - y2 * v1) / det,
      c = (x2 * u1 - x1 * u2) / det,
      d = (y2 * u1 - y1 * u2) / det;
    ctx.save();
    ctx.clip();
    ctx.transform(a, b, c, d, x - u * a - v * c, y - u * b - v * d);
    ctx.drawImage(image, 0, 0, 1, 1);
    ctx.restore();
  }
  function drawHall(camera, frame, surfaces, state) {
    const w = canvas.width,
      h = canvas.height,
      m = camera.matrix(frame);
    for (let i = 0; i < points.length; i++) {
      const [x, z, y] = points[i];
      xy[2 * i] = (m[0] * x + m[4] * z + m[8] * y + m[12] + 1) * w * 0.5;
      xy[2 * i + 1] = (1 - m[1] * x - m[5] * z - m[9] * y - m[13]) * h * 0.5;
    }
    for (const q of items) q.depth = camera.depth(...q.centre) + (q.line ? 0.018 : 0);
    items.sort((a, b) => a.layer - b.layer || a.depth - b.depth);
    ctx.clearRect(0, 0, w, h);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.imageSmoothingQuality = 'high';
    for (const q of items) {
      closePath(q);
      ctx.globalAlpha = q.opacity ?? 1;
      const color =
        ((q.material === 'home' || q.material === 'away') && state[q.material]) || q.color;
      if (q.line) {
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(0.57, ((q.width || 1) * w) / frame[2]);
        ctx.stroke();
      } else if (q.uv && surfaces[q.material]) {
        stamp(q, surfaces[q.material]);
      } else {
        ctx.fillStyle = color;
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  let cached;
  function render(camera, frame, surfaces, state, mesh, shadows) {
    const key = [camera, frame, canvas.width, canvas.height, surfaces.floor, surfaces.board, state.home, state.away];
    if (!cached || key.some((value, i) => value !== cached[i])) {
      drawHall(camera, frame, surfaces, state);
      actors.prepare(camera, frame);
      cached = key;
    }
    actors.draw(mesh, shadows);
  }
  return { render, dispose() { actors.dispose(); } };
}
