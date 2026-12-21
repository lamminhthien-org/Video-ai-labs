import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const gltfCache = new Map();
const pendingLoads = [];
let cachedFurBump = null;

function getFurBumpTexture() {
  if (cachedFurBump || typeof document === 'undefined') return cachedFurBump;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const len = 4 + Math.random() * 10;
    const shade = Math.floor(85 + Math.random() * 145);
    g.strokeStyle = `rgb(${shade},${shade},${shade})`;
    g.lineWidth = 0.9 + Math.random() * 0.8;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (Math.random() - 0.5) * 2.5, y + len);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.needsUpdate = true;
  cachedFurBump = tex;
  return tex;
}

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

export function loadGLBModel(url, options = {}) {
  const {
    targetSize = 2.0,
    groundToZero = true,
    rotationX = 0,
    rotationY = 0,
    rotationZ = 0,
    tintColor = null,
    overrideColor = null,
    materialMap = null,
    smoothNormals = false,
    emissiveColor = null,
    emissiveIntensity = 0.0,
    roughnessOverride = null,
    metalnessOverride = null,
    preferredClip = null,
    timeScale = 1.0,
    onLoaded = null,
  } = options;

  const container = new THREE.Group();
  let mixer = null;

  const ready = loadRawGLTF(url)
    .then((gltf) => {
      const model = cloneSkinned(gltf.scene);

      if (rotationX !== 0 || rotationZ !== 0) {
        model.rotation.x += rotationX;
        model.rotation.z += rotationZ;
      }

      model.updateMatrixWorld(true);

      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const maxDim = Math.max(size.x, size.y, size.z, 0.001);
      const scale = targetSize / maxDim;
      model.scale.multiplyScalar(scale);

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
          // Give capybara models a soft, matte furry surface instead of shiny clay
          if (url.includes('capybara') && 'roughness' in mat) {
            mat.roughness = 0.96;
            if ('metalness' in mat) mat.metalness = 0.0;
            const furBump = getFurBumpTexture();
            if (furBump) {
              mat.bumpMap = furBump;
              mat.bumpScale = 0.055;
            }
            mat.needsUpdate = true;
          }
          return mat;
        });
        child.material = Array.isArray(child.material) ? clonedMats : clonedMats[0];
      });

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
