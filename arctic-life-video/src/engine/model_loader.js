import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const gltfCache = new Map();
const pendingLoads = [];

/**
 * Wait for all registered GLB/GLTF models to finish loading.
 * Exposed on window.__modelsReady so headless exporters can wait before recording.
 */
export function whenAllModelsReady() {
  return Promise.allSettled(pendingLoads);
}

if (typeof window !== 'undefined') {
  window.__modelsReady = () => whenAllModelsReady();
}

function loadRawGLTF(url) {
  if (!gltfCache.has(url)) {
    const p = new Promise((resolve, reject) => {
      loader.load(url, resolve, undefined, reject);
    });
    gltfCache.set(url, p);
  }
  return gltfCache.get(url);
}

/**
 * Load a .glb/.gltf 3D model, normalize its scale & pivot, optionally tint/override materials,
 * and wire up an AnimationMixer if embedded animations exist.
 *
 * Returns an object with:
 *   - container: THREE.Group (can be added to the scene immediately; populated asynchronously)
 *   - ready: Promise<{ model, mixer, animations, size }>
 *   - update(delta): advances AnimationMixer if loaded
 */
export function loadGLBModel(url, options = {}) {
  const {
    targetSize = 2.0,
    groundToZero = true,
    rotationX = 0,
    rotationY = 0,
    rotationZ = 0,
    tintColor = null,
    overrideColor = null,
    materialMap = null, // optional { [materialName]: hexColor } for selective recoloring (e.g. fur white, keep eyes/nose dark)
    smoothNormals = false,
    emissiveColor = null,
    emissiveIntensity = 0.0,
    roughnessOverride = null,
    metalnessOverride = null,
    preferredClip = null, // string regex or index
    timeScale = 1.0,
    onLoaded = null,
  } = options;

  const container = new THREE.Group();
  let mixer = null;

  const ready = loadRawGLTF(url)
    .then((gltf) => {
      const model = cloneSkinned(gltf.scene);

      // Apply pre-grounding orientation fixes (e.g. Z-up to Y-up via rotationX)
      if (rotationX !== 0 || rotationZ !== 0) {
        model.rotation.x += rotationX;
        model.rotation.z += rotationZ;
      }

      // Ensure world matrices & skeletons are up to date before measuring bounds
      model.updateMatrixWorld(true);

      // Normalize bounding box
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const maxDim = Math.max(size.x, size.y, size.z, 0.001);
      const scale = targetSize / maxDim;
      model.scale.multiplyScalar(scale);

      // Recompute bounds after scaling
      model.updateMatrixWorld(true);
      const scaledBox = new THREE.Box3().setFromObject(model);
      const scaledCenter = new THREE.Vector3();
      scaledBox.getCenter(scaledCenter);

      model.position.x -= scaledCenter.x;
      model.position.z -= scaledCenter.z;
      if (groundToZero) {
        model.position.y -= scaledBox.min.y;
      } else {
        model.position.y -= scaledCenter.y;
      }

      if (rotationY !== 0) {
        const pivot = new THREE.Group();
        pivot.add(model);
        pivot.rotation.y = rotationY;
        container.add(pivot);
      } else {
        container.add(model);
      }

      // Material adjustments, shadows & disable frustum culling for rigged/animated meshes
      model.traverse((child) => {
        if (!child.isMesh) return;
        child.castShadow = true;
        child.receiveShadow = true;
        child.frustumCulled = false;
        if (smoothNormals && child.geometry) {
          child.geometry.computeVertexNormals();
        }

        const mats = Array.isArray(child.material) ? child.material : [child.material];
        const clonedMats = mats.map((m) => {
          if (!m) return m;
          const mat = m.clone();
          if (smoothNormals && 'flatShading' in mat) {
            mat.flatShading = false;
            mat.needsUpdate = true;
          }
          if (materialMap && mat.name && Object.prototype.hasOwnProperty.call(materialMap, mat.name) && mat.color) {
            mat.color.set(materialMap[mat.name]);
            mat.needsUpdate = true;
          } else if (overrideColor !== null && mat.color) {
            mat.map = null;
            mat.vertexColors = false;
            mat.color.set(overrideColor);
            mat.needsUpdate = true;
          } else if (tintColor !== null && mat.color) {
            mat.color.set(tintColor);
          }
          if (emissiveColor !== null && mat.emissive) {
            mat.emissive.set(emissiveColor);
            mat.emissiveIntensity = emissiveIntensity;
          }
          if (roughnessOverride !== null && 'roughness' in mat) {
            mat.roughness = roughnessOverride;
          }
          if (metalnessOverride !== null && 'metalness' in mat) {
            mat.metalness = metalnessOverride;
          }
          return mat;
        });
        child.material = Array.isArray(child.material) ? clonedMats : clonedMats[0];
      });

      // Setup AnimationMixer if clips exist
      if (gltf.animations && gltf.animations.length > 0) {
        mixer = new THREE.AnimationMixer(model);
        let clip = gltf.animations[0];
        if (typeof preferredClip === 'number' && gltf.animations[preferredClip]) {
          clip = gltf.animations[preferredClip];
        } else if (typeof preferredClip === 'string') {
          const re = new RegExp(preferredClip, 'i');
          const found = gltf.animations.find((c) => re.test(c.name));
          if (found) clip = found;
        }
        const action = mixer.clipAction(clip);
        action.timeScale = timeScale;
        action.play();
      }

      const result = { model, mixer, animations: gltf.animations || [], size };
      if (onLoaded) onLoaded(result);
      return result;
    })
    .catch((err) => {
      console.warn(`[model_loader] Failed to load ${url}:`, err);
      return null;
    });

  pendingLoads.push(ready);

  return {
    container,
    ready,
    update(delta) {
      if (mixer) mixer.update(delta);
    },
  };
}
