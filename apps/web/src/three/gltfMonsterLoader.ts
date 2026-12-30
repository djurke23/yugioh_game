import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  buildMonsterHologramForCard,
  type AnimatedMonsterRig,
} from './monsterModels';

/**
 * Optional drop-in high-poly .glb 3D model registry!
 * Place any .glb file inside apps/web/public/models/<filename> and Three.js
 * will automatically load, center, normalize, play embedded animations, and
 * render it instead of the procedural 3D sculpture!
 */
export const GLB_MODEL_PATHS: Record<number, string> = {
  89631139: '/models/blue_eyes.glb',
  23995346: '/models/blue_eyes_ultimate.glb',
  46986414: '/models/dark_magician.glb',
  74677422: '/models/red_eyes.glb',
  44508094: '/models/stardust_dragon.glb',
  1546123: '/models/cyber_end_dragon.glb',
  35809262: '/models/flame_wingman.glb',
  10000000: '/models/obelisk.glb',
  10000010: '/models/ra.glb',
  10000020: '/models/slifer.glb',
};

const sharedLoader = new GLTFLoader();
const missingUrlCache = new Set<string>();

/**
 * Creates a procedural 3D Monster Rig immediately (zero loading flicker) AND
 * asynchronously checks if a custom high-poly `.glb` file exists for `cardId`.
 * If found, smoothly swaps the procedural sculpture with the real `.glb` model!
 */
export function createAdaptiveMonsterRig(cardId: number): {
  rig: AnimatedMonsterRig;
  dispose: () => void;
} {
  const procedural = buildMonsterHologramForCard(cardId);
  const wrapper = new THREE.Group();
  wrapper.add(procedural.group);

  let mixer: THREE.AnimationMixer | null = null;
  let glbActive = false;
  let disposed = false;
  let lastT = 0;

  const glbPath = GLB_MODEL_PATHS[cardId];
  if (glbPath && !missingUrlCache.has(glbPath)) {
    // Quick HEAD check so missing optional .glb files don't log noisy parse errors
    fetch(glbPath, { method: 'HEAD' })
      .then((res) => {
        const ct = res.headers.get('content-type') ?? '';
        if (!res.ok || ct.includes('text/html')) {
          missingUrlCache.add(glbPath);
          return;
        }
        sharedLoader.load(
          glbPath,
          (gltf) => {
            if (disposed) return;
            const model = gltf.scene;
            // Auto-normalize & center the .glb model to ~2.4 world units tall
            const box = new THREE.Box3().setFromObject(model);
            const size = new THREE.Vector3();
            const center = new THREE.Vector3();
            box.getSize(size);
            box.getCenter(center);
            const maxDim = Math.max(size.x, size.y, size.z, 0.001);
            const scale = 2.4 / maxDim;
            model.scale.setScalar(scale);
            model.position.sub(center.multiplyScalar(scale));
            model.position.y += 0.2;

            if (gltf.animations && gltf.animations.length > 0) {
              mixer = new THREE.AnimationMixer(model);
              mixer.clipAction(gltf.animations[0]).play();
            }

            wrapper.remove(procedural.group);
            wrapper.add(model);
            glbActive = true;
          },
          undefined,
          () => {
            missingUrlCache.add(glbPath);
          },
        );
      })
      .catch(() => {
        missingUrlCache.add(glbPath);
      });
  }

  return {
    rig: {
      group: wrapper,
      accentHex: procedural.accentHex,
      update: (t: number) => {
        const dt = Math.max(0, t - lastT);
        lastT = t;
        if (glbActive) {
          mixer?.update(dt);
          wrapper.position.y = Math.sin(t * 2.0) * 0.1;
        } else {
          procedural.update(t);
        }
      },
    },
    dispose: () => {
      disposed = true;
      mixer?.stopAllAction();
    },
  };
}
