import {
  ACESFilmicToneMapping, AnimationMixer, BoxGeometry, Color, DirectionalLight,
  FogExp2, GLTFLoader, HemisphereLight, InstancedMesh, LoopOnce, MeshStandardMaterial,
  Object3D, PCFSoftShadowMap, PerspectiveCamera, Scene, SRGBColorSpace,
  Vector3, WebGLRenderer
} from './three-gltf.min.js';

const positions = {
  back: { eye: [-1.83, 1.75, -2.51], target: [-0.032, 1.59, 0.105], lens: 73.5 },
  side: { eye: [-3.53, 1.80, -0.22], target: [0, 1.55, 0.13], lens: 65 },
  wide: { eye: [-6.70, 2.68, 0.23], target: [-0.045, 1.78, 1.86], lens: 40 }
};

function smoothstep(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

function addGym(scene, studio) {
  const box = new BoxGeometry();
  const transform = new Object3D();
  for (const [name, spec] of Object.entries(studio.materials)) {
    const blocks = studio.blocks.filter(item => item[0] === name);
    if (!blocks.length) continue;
    const material = new MeshStandardMaterial({ color: `#${spec.color}`, roughness: spec.rough });
    if (spec.emissive) {
      material.emissive.copy(material.color);
      material.emissiveIntensity = spec.emissive;
    }
    const group = new InstancedMesh(box, material, blocks.length);
    blocks.forEach(([, position, size], i) => {
      transform.position.fromArray(position);
      transform.scale.fromArray(size);
      transform.updateMatrix();
      group.setMatrixAt(i, transform.matrix);
    });
    group.instanceMatrix.needsUpdate = true;
    scene.add(group);
  }
}

function lightRig(scene) {
  scene.add(new HemisphereLight(0xe6efff, 0x6a7891, 1.48));
  const add = (color, energy, position, target) => {
    const light = new DirectionalLight(color, energy);
    light.position.fromArray(position);
    light.target.position.fromArray(target);
    scene.add(light, light.target);
    return light;
  };
  const key = add(0xffe7d5, 2.63, [-3, 4.6, -2.2], [0, 1.2, .7]);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4.4, bottom: -4.4, near: .1, far: 13 });
  key.shadow.normalBias = .016;
  key.shadow.bias = -.00035;
  add(0x9dbbff, .93, [2.3, 3.7, -1.5], [0, 1.38, .2]);
  add(0xffc6a8, 2.12, [1.15, 3.7, 1.65], [0, 1.58, 0]);
  add(0xd6e3ff, .8, [-2, 4.8, 3.55], [0, 1.8, 3.5]);
}

function freeScene(scene, renderer) {
  const geometry = new Set(), materials = new Set(), textures = new Set();
  scene.traverse(object => {
    if (object.geometry) geometry.add(object.geometry);
    if (object.skeleton) object.skeleton.dispose();
    if (object.shadow) object.shadow.dispose();
    if (!object.material) return;
    for (const material of [].concat(object.material)) {
      materials.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    }
    if (object.isInstancedMesh) object.dispose();
  });
  for (const texture of textures) { texture.dispose(); texture.image?.close?.(); }
  for (const material of materials) material.dispose();
  for (const item of geometry) item.dispose();
  renderer.dispose();
}

export async function createLive(canvas, signal) {
  const renderer = new WebGLRenderer({ canvas, alpha: false, antialias: true, powerPreference: 'low-power' });
  const scene = new Scene();
  try {
    const get = async (file, asJson = false) => {
      const response = await fetch(new URL(file, import.meta.url), { signal });
      if (!response.ok) throw new Error(`Studio asset unavailable (${response.status}).`);
      return asJson ? response.json() : response.arrayBuffer();
    };
    const [glb, studio] = await Promise.all([get('../shot.glb'), get('./studio.json', true)]);
    const gltf = await new GLTFLoader().parseAsync(glb, '');
    scene.add(gltf.scene);
    if (signal.aborted) throw new DOMException('Studio closed', 'AbortError');
    addGym(scene, studio);
    gltf.scene.traverse(object => {
      if (!object.isMesh) return;
      object.frustumCulled = !object.isSkinnedMesh;
      object.castShadow = !['Court', 'Paint'].includes(object.material.name);
      object.receiveShadow = true;
      if (object.material.name === 'Court') object.material.color.multiplyScalar(.5);
    });
    lightRig(scene);
    scene.background = new Color(0x192635);
    scene.fog = new FogExp2(0x172433, .062);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.21;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFSoftShadowMap;
    const clip = gltf.animations[0];
    const mixer = new AnimationMixer(gltf.scene);
    const action = mixer.clipAction(clip);
    action.setLoop(LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
    action.paused = true;
    const camera = new PerspectiveCamera(35, 1, .045, 48);
    const direction = new Vector3(), target = new Vector3();
    let width = 0, height = 0;
    function render(t, name, yaw, pitch) {
      const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
      if (w !== width || h !== height) {
        renderer.setSize(w, h, false);
        width = w;
        height = h;
      }
      action.time = Math.min(clip.duration, Math.max(0, t * clip.duration));
      mixer.update(0);
      const preset = positions[name];
      const rise = name === 'wide' ? 0 : smoothstep((t - .335) / .11) * (1 - .80 * smoothstep((t - .58) / .36));
      target.fromArray(preset.target);
      direction.fromArray(preset.eye).sub(target);
      const radius = direction.length();
      const angle = Math.atan2(direction.x, direction.z) + yaw;
      const tilt = Math.max(-.12, Math.min(.85, Math.asin(direction.y / radius) + pitch));
      target.y += rise * .25;
      camera.position.set(radius * Math.cos(tilt) * Math.sin(angle), radius * Math.sin(tilt), radius * Math.cos(tilt) * Math.cos(angle)).add(target);
      camera.aspect = w / h;
      camera.fov = 2 * Math.atan(18 / (preset.lens * (1 - .09 * rise) * Math.min(1.42, camera.aspect))) * 180 / Math.PI;
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    }
    return { render, dispose() { mixer.stopAllAction(); mixer.uncacheRoot(gltf.scene); freeScene(scene, renderer); } };
  } catch (error) {
    freeScene(scene, renderer);
    throw error;
  }
}
