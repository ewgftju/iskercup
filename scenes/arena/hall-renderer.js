import { createHallModel } from './court-model.js';
import { softwarePainter } from './hall-software.js';
import { createAthleteMesh } from './athlete-mesh.js';
import { createContactShadows } from './contact-shadows.js';

const vertex = `
  attribute vec3 aPosition;
  attribute vec4 aColor;
  attribute vec2 aUV;
  attribute vec4 aPenEnd;
  uniform mat4 uCamera;
  uniform float uBias;
  uniform float uPenWidth;
  uniform vec2 uViewport;
  varying vec4 vColor;
  varying vec2 vUV;
  void main(){
    gl_Position=uCamera*vec4(aPosition,1.);
    if(uPenWidth>0.){
      vec2 end=(uCamera*vec4(aPenEnd.xyz,1.)).xy;
      vec2 axis=(end-gl_Position.xy)*uViewport;
      vec2 along=axis/max(length(axis),.001);
      vec2 normal=vec2(-along.y,along.x)*aPenEnd.w;
      gl_Position.xy+=(normal-along*.3)*uPenWidth/uViewport;
    }
    gl_Position.z-=uBias;
    vColor=aColor; vUV=aUV;
  }`;
const fragment = `
  precision mediump float;
  varying vec4 vColor;
  varying vec2 vUV;
  uniform sampler2D uTexture;
  uniform bool uTextured;
  uniform vec4 uTeam;
  void main(){
    vec4 paint=vColor;
    if(uTextured) paint=texture2D(uTexture,vUV)*vec4(1.,1.,1.,vColor.a);
    else if(uTeam.a>.5) paint.rgb=uTeam.rgb*(.63+.55*max(max(vColor.r,vColor.g),vColor.b));
    gl_FragColor=paint;
  }`;

const toRGB = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

function gpuPainter(canvas, model) {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
    depth: true,
  });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const pos = gl.getAttribLocation(program, 'aPosition'),
    color = gl.getAttribLocation(program, 'aColor'),
    uv = gl.getAttribLocation(program, 'aUV'),
    penEnd = gl.getAttribLocation(program, 'aPenEnd');
  const uniforms = Object.fromEntries(
    ['uCamera', 'uBias', 'uTexture', 'uTextured', 'uTeam', 'uPenWidth', 'uViewport'].map((name) => [
      name,
      gl.getUniformLocation(program, name),
    ])
  );
  const batches = new Map();
  function collect(item, line) {
    const opacity = item.opacity ?? 1,
      material = item.material || '',
      width = line ? item.width || 1 : 0;
    const translucent = opacity < 0.999;
    const key = [material, width, translucent].join('/');
    if (!batches.has(key)) batches.set(key, { data: [], material, width, translucent });
    const group = batches.get(key),
      rgb = toRGB(item.color);
    const write = (i) =>
      group.data.push(...item.points[i], ...rgb, opacity, ...(item.uv?.[i] || [0, 0]));
    if (line) {
      // Screen-facing ribbons preserve the different pen nibs on GPUs limited to 1px GL lines.
      const pen = (at, end, side) => {
        write(at);
        group.data.push(...item.points[end], side);
      };
      for (let i = 1; i < item.points.length; i++) {
        const start = i - 1;
        pen(start, i, -1); pen(start, i, 1); pen(i, start, -1);
        pen(start, i, -1); pen(i, start, -1); pen(i, start, 1);
      }
    } else
      for (let i = 2; i < item.points.length; i++) {
        write(0);
        write(i - 1);
        write(i);
      }
  }
  model.faces.forEach((f) => collect(f, false));
  model.lines.forEach((l) => collect(l, true));
  const ordered = [...batches.values()].sort(
    (a, b) => Number(a.translucent) - Number(b.translucent) || Number(!!a.width) - Number(!!b.width)
  );
  for (const b of ordered) {
    b.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b.buffer);
    b.stride = b.width ? 52 : 36;
    b.count = b.data.length / (b.stride / 4);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(b.data), gl.STATIC_DRAW);
    delete b.data;
  }
  gl.enableVertexAttribArray(pos);
  gl.enableVertexAttribArray(color);
  gl.enableVertexAttribArray(uv);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  gl.uniform1i(uniforms.uTexture, 0);
  const textures = new Map();
  const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic');
  const maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  function setTexture(name, image) {
    if (!textures.has(name)) textures.set(name, gl.createTexture());
    gl.bindTexture(gl.TEXTURE_2D, textures.get(name));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // Prefilter the fine pencil grain for distant and oblique views (WebGL 1 needs POT mipmaps).
    let source = image;
    if (name === 'floor' && image.naturalWidth > 0) {
      const width = Math.min(maxTexture, 2048);
      const raster = sheet(width, Math.max(1, width / 2));
      const context = raster.getContext('2d');
      if (context) {
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, 0, 0, raster.width, raster.height);
        source = raster;
      }
    }
    const mipmaps = source !== image;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mipmaps) {
      gl.generateMipmap(gl.TEXTURE_2D);
      if (anisotropy) gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(4, gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    }
  }
  const playerBuffer = gl.createBuffer(), shadowBuffer = gl.createBuffer();
  function drawPlayers(mesh, shadows, upload) {
    gl.disableVertexAttribArray(penEnd);
    gl.uniform1f(uniforms.uPenWidth, 0);
    gl.uniform4f(uniforms.uTeam, 0, 0, 0, 0);
    gl.uniform1i(uniforms.uTextured, 0);
    gl.uniform1f(uniforms.uBias, 0);
    gl.bindTexture(gl.TEXTURE_2D, textures.get('floor'));
    gl.disableVertexAttribArray(uv);
    gl.vertexAttrib2f(uv, 0, 0);
    function draw(batch, buffer, floats) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      if (upload) gl.bufferData(gl.ARRAY_BUFFER, batch.vertices.subarray(0, batch.count * floats), gl.STREAM_DRAW);
      gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, floats * 4, 0);
      gl.vertexAttribPointer(color, floats - 3, gl.FLOAT, false, floats * 4, 12);
      gl.drawArrays(gl.TRIANGLES, 0, batch.count);
    }
    gl.depthMask(false);
    draw(shadows, shadowBuffer, 7);
    gl.depthMask(true);
    draw(mesh, playerBuffer, 6);
    gl.enableVertexAttribArray(uv);
  }
  function render(camera, frame, surfaces, state, mesh, shadows, upload) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uniforms.uCamera, false, camera.matrix(frame));
    gl.uniform2f(uniforms.uViewport, canvas.width, canvas.height);
    const minPen = .45 * canvas.width / (canvas.clientWidth || frame[2]);
    let playersDrawn = false;
    for (const b of ordered) {
      if (b.translucent && !playersDrawn) {
        drawPlayers(mesh, shadows, upload);
        playersDrawn = true;
      }
      const tex = textures.get(b.material),
        team = ['home', 'away'].includes(b.material) && state[b.material];
      const rgb = team ? toRGB(team) : [0, 0, 0];
      gl.uniform4f(uniforms.uTeam, ...rgb, team ? 1 : 0);
      gl.uniform1i(uniforms.uTextured, tex ? 1 : 0);
      // A complete texture must be bound even for the flat-colour shader branch.
      gl.bindTexture(gl.TEXTURE_2D, tex || textures.get('floor'));
      gl.uniform1f(uniforms.uBias, b.width || b.material === 'shadow' ? 0.00012 : 0);
      gl.depthMask(!b.translucent);
      gl.bindBuffer(gl.ARRAY_BUFFER, b.buffer);
      gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, b.stride, 0);
      gl.vertexAttribPointer(color, 4, gl.FLOAT, false, b.stride, 12);
      gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, b.stride, 28);
      if (b.width) {
        gl.enableVertexAttribArray(penEnd);
        gl.vertexAttribPointer(penEnd, 4, gl.FLOAT, false, b.stride, 36);
        gl.uniform1f(uniforms.uPenWidth, Math.max(minPen, b.width * canvas.width / frame[2]));
      } else {
        gl.disableVertexAttribArray(penEnd);
        gl.uniform1f(uniforms.uPenWidth, 0);
      }
      gl.drawArrays(gl.TRIANGLES, 0, b.count);
    }
    if (!playersDrawn) drawPlayers(mesh, shadows, upload);
    gl.depthMask(true);
  }
  function dispose() {
    gl.deleteBuffer(playerBuffer);
    gl.deleteBuffer(shadowBuffer);
    for (const b of ordered) gl.deleteBuffer(b.buffer);
    for (const value of textures.values()) gl.deleteTexture(value);
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return { render, setTexture, dispose };
}

function sheet(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
function display(text, kind, night) {
  const c = sheet(kind === 'branding' ? 640 : 400, 112),
    d = c.getContext('2d');
  if (!d) return c;
  d.fillStyle = night ? '#101925' : kind === 'branding' ? '#ddd9c9' : '#343631';
  d.fillRect(0, 0, c.width, c.height);
  d.fillStyle = night ? '#ffae6b' : kind === 'branding' ? '#414139' : '#f6ecd4';
  d.textAlign = 'center';
  d.textBaseline = 'middle';
  d.font = kind === 'branding' ? 'bold 49px system-ui,sans-serif' : 'bold 81px monospace';
  d.fillText(text, c.width / 2, c.height * 0.52, c.width * 0.89);
  if (kind !== 'branding') {
    d.fillStyle = 'rgba(9,21,24,.12)';
    for (let y = 2; y < c.height; y += 5) d.fillRect(0, y, c.width, 1);
  }
  return c;
}
function initialFloor(night) {
  const c = sheet(640, 338),
    d = c.getContext('2d');
  if (!d) return c;
  d.fillStyle = night ? '#243342' : '#d1cfc0';
  d.fillRect(0, 0, 640, 338);
  d.fillStyle = night ? '#4a6074' : '#f4f2e9';
  d.fillRect(40, 19, 560, 300);
  d.strokeStyle = night ? '#f4e9d6' : '#42433b';
  d.lineWidth = 2;
  d.strokeRect(40, 19, 560, 300);
  d.beginPath();
  d.moveTo(320, 19);
  d.lineTo(320, 319);
  d.stroke();
  d.beginPath();
  d.arc(320, 169, 36, 0, Math.PI * 2);
  d.stroke();
  for (const side of [40, 484]) {
    d.fillStyle = night ? '#795d50' : '#e3e0d4';
    d.fillRect(side, 120, 116, 98);
    d.strokeRect(side, 120, 116, 98);
  }
  return c;
}

export function mountHallRenderer(host, invalidate) {
  const night = document.documentElement.dataset.theme === 'dark',
    model = createHallModel(night),
    shadows = createContactShadows(),
    surfaces = {
      floor: initialFloor(night),
      board: display('ISKER', 'board', night),
      branding: display('ISKER CUP  /  ATYRAU', 'branding', night),
      clock: display('– –', 'clock', night),
    };
  let canvas, athletes, geometry, lastPlay, lastKits,
    paint,
    dead = false,
    score = null,
    lastWidth = 0,
    lastHeight = 0;
  function attach(software = false) {
    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    host.replaceChildren(canvas);
    if (!software) {
      try {
        paint = gpuPainter(canvas, model);
      } catch {
        paint = null;
      }
    }
    if (software || !paint) {
      // A canvas that has acquired a GL context cannot switch its context type.
      canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      host.replaceChildren(canvas);
      paint = softwarePainter(canvas, model);
    }
    host.dataset.renderer = paint?.setTexture ? 'webgl' : 'canvas';
    athletes = createAthleteMesh(!paint?.setTexture);
    lastPlay = null;
    for (const [key, tex] of Object.entries(surfaces)) paint?.setTexture?.(key, tex);
    canvas.addEventListener('webglcontextlost', lost);
    lastWidth = 0;
    lastHeight = 0;
  }
  function lost(e) {
    e.preventDefault();
    if (dead) return;
    canvas.removeEventListener('webglcontextlost', lost);
    paint = null;
    attach(true);
    invalidate();
  }
  attach();
  const image = new Image();
  image.decoding = 'async';
  image.fetchPriority = 'high';
  image.onload = () => {
    if (dead) return;
    surfaces.floor = image;
    paint?.setTexture?.('floor', image);
    invalidate();
  };
  image.src = '/assets/arena/draft-floor.svg' + (night ? '#night' : '');
  const sizeObserver = new ResizeObserver(invalidate);
  sizeObserver.observe(host);
  // On the software path the hall and its occlusion mask are expensive to paint.
  // Render a strip covering the whole camera move once per angle and pan both
  // canvases together. The DOM pins and hit targets use the actual viewport.
  let strip;
  function pan(camera, frame, bounds) {
    if (strip?.camera !== camera || strip.width !== frame[2] || strip.height !== frame[3]) {
      const corners = bounds.map(p => camera.project(...p));
      const xs = corners.map(p => p[0]), ys = corners.map(p => p[1]);
      const x = Math.min(...xs), y = Math.min(...ys);
      const w = Math.max(...xs) - x + frame[2], h = Math.max(...ys) - y + frame[3];
      strip = { camera, width: frame[2], height: frame[3],
        area: [x - frame[2] / 2, y - frame[3] / 2, w, h] };
      for (const layer of host.children) {
        layer.style.width = 100 * w / frame[2] + '%';
        layer.style.height = 100 * h / frame[3] + '%';
      }
    }
    const [x, y, w, h] = strip.area;
    const transform = `translate(${100 * (x - frame[0]) / w}%,${100 * (y - frame[1]) / h}%)`;
    for (const layer of host.children) layer.style.transform = transform;
    return strip.area;
  }
  function render(camera, frame, state, play, kits, bounds) {
    if (dead || !paint) return;
    if (state.score !== score) {
      score = state.score;
      surfaces.board = display(score, 'board', night);
      paint.setTexture?.('board', surfaces.board);
    }
    const W = host.clientWidth, H = host.clientHeight;
    let width = W, height = H;
    if (!paint.setTexture && bounds) {
      const area = pan(camera, frame, bounds);
      width *= area[2] / frame[2];
      height *= area[3] / frame[3];
      frame = area;
    } else if (strip) {
      strip = null;
      for (const layer of host.children) {
        layer.style.width = layer.style.height = layer.style.transform = '';
      }
    }
    const ratio = Math.min(Math.max(1.5, devicePixelRatio || 1), 2,
      (strip ? 2250 : 1700) / Math.max(width,height,1));
    const w = Math.max(1, Math.round(width * ratio)),
      h = Math.max(1, Math.round(height * ratio));
    if (w !== lastWidth || h !== lastHeight) {
      canvas.width = w;
      canvas.height = h;
      lastWidth = w;
      lastHeight = h;
    }
    const changed = play !== lastPlay || kits !== lastKits;
    if (changed) {
      geometry = athletes.update(play, kits);
      shadows.update(play);
      lastPlay = play;
      lastKits = kits;
    }
    paint.render(camera, frame, surfaces, state, geometry, shadows, changed);
  }
  return {
    render,
    dispose() {
      dead = true;
      sizeObserver.disconnect();
      image.onload = null;
      canvas.removeEventListener('webglcontextlost', lost);
      paint?.dispose();
      host.replaceChildren();
    },
  };
}
