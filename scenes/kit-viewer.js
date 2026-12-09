import {
  ACESFilmicToneMapping,
  DirectionalLight,
  GLTFLoader,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from '../assets/shot/three-gltf.min.js';

const base = '/assets/kits/';
function freeModel(group) {
  if (!group) return;
  const geometries = new Set(),
    materials = new Set();
  group.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    for (const m of [].concat(object.material || [])) materials.add(m);
  });
  for (const g of geometries) g.dispose();
  const textures = new Set();
  for (const m of materials) {
    for (const value of Object.values(m)) if (value?.isTexture) textures.add(value);
    m.dispose();
  }
  for (const map of textures) {
    map.dispose();
    map.image?.close?.();
  }
}

export async function createKitViewer(canvas, signal) {
  if (signal.aborted) throw new DOMException('Closed', 'AbortError');
  const config = { antialias: true, alpha: true, powerPreference: 'low-power' };
  const gl = canvas.getContext('webgl2', config);
  const renderer = gl ? new WebGLRenderer({ ...config, canvas, context: gl }) : null;
  const software = renderer ? null : (await import('./kit-software.js')).softwareKitPainter(canvas);
  if (signal.aborted) {
    renderer?.dispose();
    software?.dispose();
    throw new DOMException('Closed', 'AbortError');
  }
  canvas.dataset.renderer = renderer ? 'webgl' : 'canvas';
  const scene = new Scene(),
    camera = new PerspectiveCamera(27, 1, 0.05, 20),
    loader = new GLTFLoader();
  if (renderer) {
    renderer.setClearColor(0x152825, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
  }
  scene.add(new HemisphereLight(0xf2f5ed, 0x8b8172, 1.44));
  function light(color, strength, x, y, z) {
    const source = new DirectionalLight(color, strength);
    source.position.set(x, y, z);
    source.target.position.set(0, 0.8, 0);
    scene.add(source, source.target);
  }
  light(0xffe0bb, 2.1, -2.8, 4.2, 3.7);
  light(0xe2ecff, 1.24, 2.4, 2.3, 2.8);
  light(0xffd6aa, 1.8, 0.8, 3.3, -2.6);
  light(0xe2f2f1, 1.05, -1.5, 1.4, -2.8);
  let jersey,
    studio,
    fabric,
    original,
    width = 0,
    height = 0,
    destroyed = false,
    revision = 0;
  let jerseyTask, studioTask;
  const maps = new Map();
  async function model(file) {
    const res = await fetch(base + file, { signal });
    if (!res.ok) throw new Error(file);
    const gltf = await loader.parseAsync(await res.arrayBuffer(), base);
    const group = gltf.scene;
    if (destroyed || signal.aborted) {
      group.traverse((object) => {
        for (const m of [].concat(object.material || [])) {
          m.map?.image?.close?.();
          m.map?.dispose();
        }
      });
      freeModel(group);
      throw new DOMException('Closed', 'AbortError');
    }
    scene.add(group);
    group.visible = false;
    return group;
  }
  function loadJersey() {
    if (!jerseyTask)
      jerseyTask = model('jersey.glb').then((group) => {
        jersey = group;
        group.traverse((o) => {
          if (o.isMesh && o.material?.name === 'KitFabric') fabric = o.material;
        });
        if (!fabric?.map) throw new Error('Missing fabric');
        original = fabric.map;
        fabric.color.set(0xffffff);
        return group;
      });
    return jerseyTask;
  }
  function loadStudio() {
    if (!studioTask) studioTask = model('studio.glb').then((group) => (studio = group));
    return studioTask;
  }
  async function loadTexture(id) {
    if (id === 'isker') return original;
    if (!maps.has(id))
      maps.set(
        id,
        (async () => {
          const img = new Image();
          img.decoding = 'async';
          await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
            img.src = base + 'map/' + id + '.webp';
          });
          if (destroyed || signal.aborted) throw new DOMException('Closed', 'AbortError');
          const map = new original.constructor(img);
          map.flipY = false;
          map.colorSpace = SRGBColorSpace;
          map.wrapS = original.wrapS;
          map.wrapT = original.wrapT;
          map.anisotropy = Math.min(4, renderer?.capabilities.getMaxAnisotropy() || 1);
          map.needsUpdate = true;
          return map;
        })()
      );
    return maps.get(id);
  }
  async function prepare(id, mode) {
    const version = ++revision;
    await Promise.all([loadJersey(), mode === 'locker' ? loadStudio() : null]);
    if (destroyed || signal.aborted || version !== revision) return false;
    const map = await loadTexture(id);
    if (destroyed || signal.aborted || version !== revision) return false;
    if (studio) studio.visible = mode === 'locker';
    jersey.visible = true;
    if (mode === 'locker') jersey.position.set(0.01, 0.55, 0.018);
    else jersey.position.set(0, 0, 0);
    fabric.map = map;
    fabric.needsUpdate = true;
    return true;
  }
  function render(mode, angle, tilt) {
    const w = canvas.parentElement.clientWidth,
      h = canvas.parentElement.clientHeight;
    if (destroyed || !w || !h) return;
    if (width !== w || height !== h) {
      if (renderer) renderer.setSize(w, h, false);
      else software.resize(w, h);
      width = w;
      height = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const locker = mode === 'locker';
    const targetX = locker ? -0.201 : 0,
      targetY = locker ? 0.88 : 0.415;
    const span = locker ? 2.03 : 1.03;
    const radius =
      (span / (2 * Math.tan((camera.fov * Math.PI) / 360))) *
      Math.max(1, (locker ? 0.76 : 0.72) / camera.aspect);
    const yaw = angle + (locker ? 0.2 : 0.07),
      pitch = tilt + (locker ? 0.18 : 0.04),
      flat = radius * Math.cos(pitch);
    camera.position.set(
      targetX + flat * Math.sin(yaw),
      targetY + radius * Math.sin(pitch),
      flat * Math.cos(yaw)
    );
    camera.lookAt(targetX, targetY, 0);
    if (renderer) renderer.render(scene, camera);
    else software.render(scene, camera, mode);
  }
  function dispose() {
    if (destroyed) return;
    destroyed = true;
    revision++;
    signal.removeEventListener('abort', dispose);
    for (const pending of maps.values())
      pending.then(
        (m) => m.dispose(),
        () => {}
      );
    original?.image?.close?.();
    original?.dispose();
    freeModel(jersey);
    freeModel(studio);
    renderer?.dispose();
    renderer?.forceContextLoss();
    software?.dispose();
  }
  signal.addEventListener('abort', dispose, { once: true });
  return { prepare, render, dispose };
}
