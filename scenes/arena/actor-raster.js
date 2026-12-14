// A small software depth buffer lets the same posed meshes pass behind the basket or stands.
// The stationary arena mask is rebuilt only when the view changes.
export function createActorRaster(base, model) {
  const layer = document.createElement('canvas');
  layer.setAttribute('aria-hidden', 'true');
  base.after(layer);
  const ctx = layer.getContext('2d');
  const solids = model.faces.filter((face) =>
    (face.opacity ?? 1) > .55 && face.points.some((point) => point[2] > .14));
  let width = 0, height = 0, pixels, arenaDepth, depth, matrix;
  let left, right, top, bottom;
  const a = [0, 0, 0, 1], b = a.slice(), c = a.slice();
  function project(point, x, z, h, alpha = 1) {
    point[0] = (matrix[0] * x + matrix[4] * z + matrix[8] * h + matrix[12] + 1) * width * .5;
    point[1] = (1 - matrix[1] * x - matrix[5] * z - matrix[9] * h - matrix[13]) * height * .5;
    point[2] = -matrix[2] * x - matrix[6] * z - matrix[10] * h;
    point[3] = alpha;
  }
  function triangle(mask, red, green, blue) {
    const bx = b[0] - a[0], by = b[1] - a[1], cx = c[0] - a[0], cy = c[1] - a[1];
    const det = bx * cy - by * cx;
    if (Math.abs(det) < .008) return;
    const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - .5));
    const x1 = Math.min(width - 1, Math.floor(Math.max(a[0], b[0], c[0]) - .5));
    const y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - .5));
    const y1 = Math.min(height - 1, Math.floor(Math.max(a[1], b[1], c[1]) - .5));
    if (x0 > x1 || y0 > y1) return;
    if (!mask) {
      left = Math.min(left, x0); right = Math.max(right, x1);
      top = Math.min(top, y0); bottom = Math.max(bottom, y1);
    }
    const dx = x0 + .5 - a[0], du = cy / det, dv = -by / det;
    const buffer = mask ? arenaDepth : depth;
    const image = pixels.data;
    for (let y = y0; y <= y1; y++) {
      const dy = y + .5 - a[1];
      let u = (dx * cy - dy * cx) / det, v = (dy * bx - dx * by) / det;
      for (let x = x0, at = y * width + x0; x <= x1; x++, at++, u += du, v += dv) {
        if (u < -.0001 || v < -.0001 || u + v > 1.0001) continue;
        const z = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]);
        if (z < buffer[at] || (!mask && z < arenaDepth[at])) continue;
        buffer[at] = z;
        if (mask) continue;
        const i = at * 4;
        // Overlapping shoe, player and ball shadows share a plane. Keep the
        // darker contribution instead of punching transparent holes in the first.
        const alpha = 255 * (a[3] + u * (b[3] - a[3]) + v * (c[3] - a[3]));
        if (alpha < 255 && image[i + 3] > alpha) continue;
        image[i] = red; image[i + 1] = green; image[i + 2] = blue;
        image[i + 3] = alpha;
      }
    }
  }
  function prepare(camera, frame) {
    if (!ctx) return;
    // Supersample the small silhouettes even on a standard-density display.
    const scale = Math.max(1, Math.min(1560 / Math.max(base.width, base.height),
      base.clientWidth * 2 / base.width));
    const w = Math.max(1, Math.round(base.width * scale)), h = Math.max(1, Math.round(base.height * scale));
    if (w !== width || h !== height) {
      layer.width = width = w; layer.height = height = h;
      pixels = ctx.createImageData(width, height);
      arenaDepth = new Float32Array(width * height);
      depth = new Float32Array(width * height);
      depth.fill(-Infinity);
      left = width; right = -1; top = height; bottom = -1;
    }
    matrix = camera.matrix(frame);
    arenaDepth.fill(-Infinity);
    for (const { points } of solids) {
      project(a, ...points[0]);
      for (let i = 2; i < points.length; i++) {
        project(b, ...points[i - 1]);
        project(c, ...points[i]);
        triangle(true, 0, 0, 0);
      }
    }
  }
  function batch({ vertices, count }, stride) {
    const size = count * stride;
    for (let i = 0; i < size; i += 3 * stride) {
      const j = i + stride, k = j + stride;
      project(a, vertices[i], vertices[i + 1], vertices[i + 2], stride === 7 ? vertices[i + 6] : 1);
      project(b, vertices[j], vertices[j + 1], vertices[j + 2], stride === 7 ? vertices[j + 6] : 1);
      project(c, vertices[k], vertices[k + 1], vertices[k + 2], stride === 7 ? vertices[k + 6] : 1);
      triangle(false, (vertices[i + 3] + vertices[j + 3] + vertices[k + 3]) * 85,
        (vertices[i + 4] + vertices[j + 4] + vertices[k + 4]) * 85,
        (vertices[i + 5] + vertices[j + 5] + vertices[k + 5]) * 85);
    }
  }
  return {
    prepare,
    draw(mesh, shadows) {
      if (!ctx || !pixels) return;
      const oldLeft = left, oldRight = right, oldTop = top, oldBottom = bottom;
      for (let y = top; y <= bottom; y++) {
        const start = y * width + left, end = y * width + right + 1;
        pixels.data.fill(0, start * 4, end * 4);
        depth.fill(-Infinity, start, end);
      }
      left = width; right = -1; top = height; bottom = -1;
      batch(shadows, 7);
      batch(mesh, 6);
      const x0 = Math.min(left, oldLeft), y0 = Math.min(top, oldTop);
      const x1 = Math.max(right, oldRight), y1 = Math.max(bottom, oldBottom);
      if (x0 <= x1 && y0 <= y1) ctx.putImageData(pixels, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    },
    dispose() { layer.remove(); },
  };
}
