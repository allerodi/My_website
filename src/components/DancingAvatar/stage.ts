import {
  AmbientLight, AnimationMixer, Box3, DirectionalLight, Mesh, MeshLambertMaterial, MeshStandardMaterial,
  NoToneMapping, PerspectiveCamera, Scene, SkinnedMesh, Texture, Vector3, WebGLRenderer,
  type AnimationAction, type AnimationClip, type Object3D,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import moreDancesUrl from '../../assets/allerodi-bailes-extra.glb?url';

const FADE = 0.45;
/** 30 frames a second look the same for these dances and cost half. */
const FRAME_TIME = 1 / 30 - 0.004;
const MAX_PIXEL_RATIO = 1.5;
/** The canvas is taller than the character's box (see DancingAvatar.css), so a step forward is not cut. */
const CANVAS_TOP = 0.06;
const CANVAS_HEIGHT = 1.26;

export interface Stage {
  nextDance: () => Promise<void>;
  setPaused: (value: boolean) => void;
  dispose: () => void;
}

/**
 * Draws the character dancing on a transparent canvas. It only draws while the
 * canvas is on screen and the tab is visible, so it costs nothing further down
 * the page. The model brings one dance; the others load on the first tap.
 */
export async function createStage(canvas: HTMLCanvasElement, model: ArrayBuffer, signal: AbortSignal): Promise<Stage> {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.parseAsync(model, '');
  signal.throwIfAborted();

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.toneMapping = NoToneMapping;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));

  const scene = new Scene();
  const key = new DirectionalLight('#ffffff', 2.4);
  key.position.set(1.5, 2.5, 4);
  const rim = new DirectionalLight('#9fc4ff', 1.6);
  rim.position.set(-3, 2, -2.5);
  scene.add(new AmbientLight('#ffffff', 1.7), key, rim);

  const character = gltf.scene;
  let body: Object3D = character;
  character.traverse((object: Object3D) => {
    // The body leaves its resting box while dancing, so it must not be culled.
    object.frustumCulled = false;
    if (object instanceof SkinnedMesh) body = object;
    if (object instanceof Mesh && object.material instanceof MeshStandardMaterial) {
      // A matte material is much cheaper to draw than the physical one.
      const { map, color, vertexColors, transparent, side, depthWrite } = object.material;
      object.material.dispose();
      object.material = new MeshLambertMaterial({ map, color, vertexColors, transparent, side, depthWrite });
    }
  });
  scene.add(character);

  const mixer = new AnimationMixer(character);
  const dances: AnimationClip[] = [...gltf.animations];
  let index = 0;
  let current: AnimationAction = mixer.clipAction(dances[0]).play();
  mixer.update(0);
  character.updateMatrixWorld(true);

  // Frame the standing height, with air above and at the sides for the moves.
  // Only the body counts: the brows and eyelids report bounds far away from it.
  const box = new Box3().setFromObject(body, true);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  const camera = new PerspectiveCamera(24, 1, 0.1, 100);
  const frameHeight = size.y * 1.16;
  const distance = frameHeight / 2 / Math.tan((camera.fov * Math.PI) / 360);
  camera.position.set(center.x, box.min.y + frameHeight * 0.56, center.z + distance);
  camera.lookAt(center.x, box.min.y + frameHeight * 0.47, center.z);

  const draw = () => renderer.render(scene, camera);

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    const boxHeight = height / CANVAS_HEIGHT;
    camera.aspect = width / boxHeight;
    camera.setViewOffset(width, boxHeight, 0, -CANVAS_TOP * boxHeight, width, height);
    draw();
  };
  // Prepares the shaders without blocking the page.
  await renderer.compileAsync(scene, camera);
  if (signal.aborted) {
    renderer.dispose();
    signal.throwIfAborted();
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  resize();

  let frame = 0;
  let last = 0;
  let onScreen = false;
  let paused = false;

  const tick = (time: number) => {
    frame = requestAnimationFrame(tick);
    const now = time / 1000;
    if (now - last < FRAME_TIME) return;
    mixer.update(Math.min(now - last, 0.1));
    last = now;
    draw();
  };
  const sync = () => {
    const run = onScreen && !paused && !document.hidden;
    if (run && !frame) {
      last = performance.now() / 1000;
      frame = requestAnimationFrame(tick);
    } else if (!run && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
  const visibility = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    sync();
  });
  visibility.observe(canvas);
  document.addEventListener('visibilitychange', sync);

  let moreDances: Promise<void> | undefined;
  const loadMoreDances = () => {
    moreDances ??= loader.loadAsync(moreDancesUrl).then(
      extra => { dances.push(...extra.animations); },
      () => { moreDances = undefined; },
    );
    return moreDances;
  };

  return {
    async nextDance() {
      await loadMoreDances();
      if (signal.aborted || dances.length < 2) return;
      index = (index + 1) % dances.length;
      const next = mixer.clipAction(dances[index]);
      next.reset().play();
      next.crossFadeFrom(current, FADE, false);
      current = next;
    },
    setPaused(value) {
      paused = value;
      sync();
    },
    dispose() {
      onScreen = false;
      sync();
      visibility.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', sync);
      mixer.stopAllAction();
      character.traverse((object: Object3D) => {
        if (!(object instanceof Mesh)) return;
        object.geometry.dispose();
        const { material } = object;
        for (const value of Object.values(material)) if (value instanceof Texture) value.dispose();
        material.dispose();
      });
      renderer.dispose();
    },
  };
}
