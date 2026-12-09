// Low-power devices without WebGL use the same GLTF geometry, fabric UVs and orbit camera.
export function softwareKitPainter(canvas) {
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) throw new Error('Canvas unavailable');
  const meshes = new Map(),
    textures = new WeakMap();
  let image = null,
    depth = null;
  function textureData(map) {
    if (!map?.image) return null;
    if (textures.has(map)) return textures.get(map);
    const source = map.image,
      s = document.createElement('canvas');
    s.width = source.width;
    s.height = source.height;
    const c = s.getContext('2d', { willReadFrequently: true });
    c.drawImage(source, 0, 0);
    const tex = { pixels: c.getImageData(0, 0, s.width, s.height).data, w: s.width, h: s.height };
    textures.set(map, tex);
    return tex;
  }
  function channel(t, i, right, below, diagonal, kx, ky) {
    const top = t[i] + (t[right] - t[i]) * kx;
    const bottom = t[below] + (t[diagonal] - t[below]) * kx;
    return top + (bottom - top) * ky;
  }
  function parts(scene) {
    const parts = [];
    scene.updateMatrixWorld(true);
    scene.traverseVisible((mesh) => {
      if (!mesh.isMesh) return;
      const g = mesh.geometry,
        p = g.getAttribute('position'),
        n = g.getAttribute('normal'),
        uv = g.getAttribute('uv');
      const count = p.count,
        points = new Float32Array(count * 3),
        light = new Float32Array(count),
        st = new Float32Array(count * 2);
      const m = mesh.matrixWorld.elements;
      const normal = mesh.matrixWorld.clone().invert().transpose().elements;
      for (let i = 0; i < count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          v = i * 3;
        points[v] = m[0] * x + m[4] * y + m[8] * z + m[12];
        points[v + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
        points[v + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
        const nx = n?.getX(i) || 0,
          ny = n?.getY(i) || 0,
          nz = n?.getZ(i) || 0;
        const a = normal[0] * nx + normal[4] * ny + normal[8] * nz;
        const b = normal[1] * nx + normal[5] * ny + normal[9] * nz;
        const c = normal[2] * nx + normal[6] * ny + normal[10] * nz;
        const k = 1 / (Math.hypot(a, b, c) || 1);
        const key = Math.max(0, (-0.48 * a + 0.6 * b + 0.64 * c) * k);
        const fill = Math.max(0, (0.72 * a + 0.2 * b + 0.56 * c) * k);
        const rim = Math.max(0, (0.18 * a + 0.54 * b - 0.72 * c) * k);
        light[i] = 0.53 + 0.17 * b * k + 0.44 * key + 0.18 * fill + 0.34 * rim;
        if (uv) {
          st[2 * i] = uv.getX(i);
          st[2 * i + 1] = uv.getY(i);
        }
      }
      const indices = g.index?.array || Uint32Array.from({ length: count }, (_, i) => i);
      const projected = new Float32Array(count * 3);
      const ranges = Array.isArray(mesh.material)
        ? g.groups
        : [{ start: 0, count: indices.length, materialIndex: 0 }];
      for (const range of ranges) {
        const material = Array.isArray(mesh.material)
          ? mesh.material[range.materialIndex]
          : mesh.material;
        parts.push({ points, projected, light, st, indices, range, material });
      }
    });
    return parts;
  }
  function drawTriangles(part, m) {
    const { points, projected: q, indices, range, st, light, material } = part;
    const w = image.width,
      h = image.height,
      pixels = image.data;
    for (let i = 0; i < points.length; i += 3) {
      const x = points[i],
        y = points[i + 1],
        z = points[i + 2];
      const inv = 1 / (m[3] * x + m[7] * y + m[11] * z + m[15]);
      q[i] = (1 + (m[0] * x + m[4] * y + m[8] * z + m[12]) * inv) * w * 0.5;
      q[i + 1] = (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) * inv) * h * 0.5;
      q[i + 2] = inv;
    }
    const mat = material.color.getHex(),
      emissive = material.emissive?.getHex() || 0;
    const r = mat >> 16,
      g = (mat >> 8) & 255,
      b = mat & 255;
    const er = (emissive >> 16) * 0.42,
      eg = ((emissive >> 8) & 255) * 0.42,
      eb = (emissive & 255) * 0.42;
    const tex = textureData(material.map),
      t = tex?.pixels,
      tw = tex?.w,
      th = tex?.h;
    const normalize = tex ? 1 / 255 : 1;
    for (let i = range.start; i < range.start + range.count; i += 3) {
      const a = indices[i],
        bb = indices[i + 1],
        c = indices[i + 2];
      const ai = a * 3,
        bi = bb * 3,
        ci = c * 3;
      const ax = q[ai],
        ay = q[ai + 1],
        az = q[ai + 2],
        bx = q[bi],
        by = q[bi + 1],
        bz = q[bi + 2],
        cx = q[ci],
        cy = q[ci + 1],
        cz = q[ci + 2];
      const dx1 = bx - ax,
        dy1 = by - ay,
        dx2 = cx - ax,
        dy2 = cy - ay;
      const area = dx1 * dy2 - dy1 * dx2;
      if (Math.abs(area) < 0.02 || az <= 0 || bz <= 0 || cz <= 0) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)),
        y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5));
      const x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)),
        y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
      if (x0 > x1 || y0 > y1) continue;
      const dbx = dy2 / area,
        dby = -dx2 / area,
        dcx = -dy1 / area,
        dcy = dx1 / area;
      let b0 = (x0 + 0.5 - ax) * dbx + (y0 + 0.5 - ay) * dby,
        c0 = (x0 + 0.5 - ax) * dcx + (y0 + 0.5 - ay) * dcy;
      const ua = st[2 * a] * az,
        ub = st[2 * bb] * bz - ua,
        uc = st[2 * c] * cz - ua;
      const va = st[2 * a + 1] * az,
        vb = st[2 * bb + 1] * bz - va,
        vc = st[2 * c + 1] * cz - va;
      const la = light[a],
        lb = light[bb] - la,
        lc = light[c] - la;
      for (let y = y0; y <= y1; y++, b0 += dby, c0 += dcy) {
        let pos = y * w + x0,
          v = b0,
          u = c0;
        for (let x = x0; x <= x1; x++, pos++, v += dbx, u += dcx) {
          if (v < -0.00001 || u < -0.00001 || v + u > 1.00001) continue;
          const z = az + v * (bz - az) + u * (cz - az);
          if (z < depth[pos]) continue;
          depth[pos] = z;
          const shade = (la + lb * v + lc * u) * normalize;
          let tr = 1,
            tg = 1,
            tb = 1;
          if (t) {
            const sx = (ua + ub * v + uc * u) / z,
              sy = (va + vb * v + vc * u) / z;
            const tx = (sx - Math.floor(sx)) * (tw - 1),
              ty = (sy - Math.floor(sy)) * (th - 1);
            const ix = tx | 0,
              iy = ty | 0,
              kx = tx - ix,
              ky = ty - iy;
            const i0 = (iy * tw + ix) * 4;
            const i1 = ix + 1 < tw ? i0 + 4 : i0;
            const dy = iy + 1 < th ? tw * 4 : 0;
            tr = channel(t, i0, i1, i0 + dy, i1 + dy, kx, ky);
            tg = channel(t, i0 + 1, i1 + 1, i0 + dy + 1, i1 + dy + 1, kx, ky);
            tb = channel(t, i0 + 2, i1 + 2, i0 + dy + 2, i1 + dy + 2, kx, ky);
          }
          const p = pos * 4;
          pixels[p] = r * tr * shade + er;
          pixels[p + 1] = g * tg * shade + eg;
          pixels[p + 2] = b * tb * shade + eb;
          pixels[p + 3] = 255;
        }
      }
    }
  }
  function resize(w, h) {
    const ratio = Math.min(Math.max(window.devicePixelRatio || 1, 1.25), 1.6, 784 / Math.max(w, h));
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    image = ctx.createImageData(canvas.width, canvas.height);
    depth = new Float32Array(canvas.width * canvas.height);
  }
  function render(scene, camera, mode) {
    if (!image) return;
    camera.updateMatrixWorld(true);
    const proj = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).elements;
    if (!meshes.has(mode)) meshes.set(mode, parts(scene));
    image.data.fill(0);
    depth.fill(0);
    for (const part of meshes.get(mode)) drawTriangles(part, proj);
    ctx.putImageData(image, 0, 0);
  }
  return {
    resize,
    render,
    dispose() {
      meshes.clear();
      image = null;
      depth = null;
    },
  };
}
