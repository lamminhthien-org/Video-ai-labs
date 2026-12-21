/**
 * Scene 3: Thế Giới Dưới Lớp Băng (Underwater Arctic Ocean)
 * Features a glowing ice ceiling, volumetric god rays, a swimming narwhal pod
 * powered by textured 3D GLB narwhal models, a playful Arctic seal GLB,
 * and rising underwater bubbles.
 */

import { loadGLBModel } from '../engine/model_loader.js';

function createBubbleTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(26, 24, 3, 32, 32, 30);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.35, 'rgba(180, 240, 255, 0.55)');
  grad.addColorStop(0.75, 'rgba(110, 215, 255, 0.25)');
  grad.addColorStop(1.0, 'rgba(80, 190, 255, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  return new THREE.CanvasTexture(canvas);
}

export function createScene(THREE, { raster2d } = {}) {
  const group = new THREE.Group();

  // Underwater lighting
  const hemiLight = new THREE.HemisphereLight(0x7be0ff, 0x041526, 1.35);
  group.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0x9beeff, 1.65);
  sunLight.position.set(6, 22, 4);
  group.add(sunLight);

  const causticLight = new THREE.PointLight(0x52d6ff, 2.2, 45, 1.4);
  causticLight.position.set(0, 9, -2);
  group.add(causticLight);

  // Translucent glowing ice ceiling overhead
  const iceTex = raster2d && typeof raster2d.createIceTexture === 'function'
    ? raster2d.createIceTexture(THREE)
    : null;
  if (iceTex) {
    iceTex.wrapS = THREE.RepeatWrapping;
    iceTex.wrapT = THREE.RepeatWrapping;
    iceTex.repeat.set(4, 4);
  }

  const ceilingGeom = new THREE.PlaneGeometry(110, 110, 48, 48);
  ceilingGeom.rotateX(Math.PI / 2); // face downward
  const cPos = ceilingGeom.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const z = cPos.getZ(i);
    const undulation =
      Math.sin(x * 0.14) * Math.cos(z * 0.12) * 1.15 +
      Math.sin(x * 0.35 + z * 0.27) * 0.45;
    cPos.setY(i, undulation);
  }
  ceilingGeom.computeVertexNormals();

  const ceilingMat = new THREE.MeshStandardMaterial({
    map: iceTex,
    color: 0xaef0ff,
    emissive: 0x3bb8e8,
    emissiveIntensity: 0.58,
    roughness: 0.28,
    metalness: 0.05,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const iceCeiling = new THREE.Mesh(ceilingGeom, ceilingMat);
  iceCeiling.position.y = 12.5;
  group.add(iceCeiling);

  // Hanging underwater ice keels for silhouette depth
  const keelMat = new THREE.MeshStandardMaterial({
    map: iceTex,
    color: 0x8be2ff,
    emissive: 0x1d7ca8,
    emissiveIntensity: 0.4,
    roughness: 0.22,
    transparent: true,
    opacity: 0.78,
  });
  const keelConfigs = [
    [-14, 11.2, -16, 4.2, 5.5, 3.8],
    [15, 11.5, -18, 5.0, 6.2, 4.1],
    [-20, 11.8, -4, 3.6, 4.4, 3.5],
    [22, 11.4, -5, 4.5, 5.0, 3.9],
    [2, 12.0, -26, 6.5, 6.8, 4.8],
  ];
  for (const [x, y, z, sx, sy, sz] of keelConfigs) {
    const kGeom = new THREE.ConeGeometry(1, 1, 6);
    kGeom.rotateX(Math.PI); // point downward
    const keel = new THREE.Mesh(kGeom, keelMat);
    keel.position.set(x, y - sy * 0.35, z);
    keel.scale.set(sx, sy, sz);
    keel.rotation.y = x * 0.3;
    group.add(keel);
  }

  // Volumetric-style sunbeam cones (god rays) piercing down from the ice
  const godRays = [];
  const rayConfigs = [
    { x: -6.5, z: -7.0, topR: 1.4, botR: 4.6, h: 24, tiltX: 0.08, tiltZ: -0.14, baseOpacity: 0.13, phase: 0.0 },
    { x: 1.5, z: -4.0, topR: 1.8, botR: 5.8, h: 26, tiltX: 0.06, tiltZ: -0.11, baseOpacity: 0.16, phase: 1.4 },
    { x: 8.5, z: -9.5, topR: 1.2, botR: 4.2, h: 24, tiltX: 0.1, tiltZ: -0.16, baseOpacity: 0.12, phase: 2.7 },
    { x: -1.5, z: -14.0, topR: 2.0, botR: 6.4, h: 27, tiltX: 0.05, tiltZ: -0.09, baseOpacity: 0.11, phase: 4.1 },
    { x: 12.0, z: -2.0, topR: 1.1, botR: 3.8, h: 22, tiltX: 0.07, tiltZ: -0.13, baseOpacity: 0.1, phase: 5.3 },
  ];

  for (const cfg of rayConfigs) {
    const rayGeom = new THREE.CylinderGeometry(cfg.topR, cfg.botR, cfg.h, 20, 1, true);
    const rayMat = new THREE.MeshBasicMaterial({
      color: 0x8ef2ff,
      transparent: true,
      opacity: cfg.baseOpacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const ray = new THREE.Mesh(rayGeom, rayMat);
    ray.position.set(cfg.x, 12.5 - cfg.h * 0.48, cfg.z);
    ray.rotation.set(cfg.tiltX, 0, cfg.tiltZ);
    group.add(ray);
    godRays.push({ mesh: ray, mat: rayMat, baseOpacity: cfg.baseOpacity, phase: cfg.phase });
  }

  // Narwhal pod (3 textured GLB narwhal models with natural tusks)
  const podConfigs = [
    {
      targetSize: 6.2,
      offset: new THREE.Vector3(0, 0.8, 0),
      phase: 0.0,
      swimFreq: 1.65,
      timeScale: 0.9,
    },
    {
      targetSize: 4.6,
      offset: new THREE.Vector3(-4.8, -0.8, -3.5),
      phase: 1.7,
      swimFreq: 1.9,
      timeScale: 1.0,
    },
    {
      targetSize: 4.1,
      offset: new THREE.Vector3(4.2, 1.85, -2.8),
      phase: 3.1,
      swimFreq: 2.1,
      timeScale: 1.1,
    },
  ];

  const pod = podConfigs.map((cfg) => {
    const root = new THREE.Group();
    const handle = loadGLBModel('./assets/models/narwhal.glb', {
      targetSize: cfg.targetSize,
      groundToZero: false,
      emissiveColor: 0x1a3a52,
      emissiveIntensity: 0.12,
      roughnessOverride: 0.42,
      timeScale: cfg.timeScale,
    });
    root.add(handle.container);
    group.add(root);
    return {
      root,
      handle,
      offset: cfg.offset,
      phase: cfg.phase,
      swimFreq: cfg.swimFreq,
    };
  });

  // Playful Arctic Seal (textured GLB seal model)
  const sealRoot = new THREE.Group();
  const sealHandle = loadGLBModel('./assets/models/seal.glb', {
    targetSize: 3.0,
    groundToZero: false,
    emissiveColor: 0x1a3a52,
    emissiveIntensity: 0.12,
    roughnessOverride: 0.4,
    timeScale: 1.0,
  });
  sealRoot.add(sealHandle.container);
  group.add(sealRoot);
  const seal = { root: sealRoot, handle: sealHandle };

  // Rising underwater bubble particles + shimmering bubble streams
  const ambientBubbleCount = 300;
  const streamCount = 4;
  const bubblesPerStream = 45;
  const bubbleCount = ambientBubbleCount + streamCount * bubblesPerStream;
  const bubblePositions = new Float32Array(bubbleCount * 3);
  const bubbleSpeeds = new Float32Array(bubbleCount);
  const bubblePhases = new Float32Array(bubbleCount);
  const bubbleBaseX = new Float32Array(bubbleCount);
  const bubbleBaseZ = new Float32Array(bubbleCount);
  const bubbleIsStream = new Uint8Array(bubbleCount);

  for (let i = 0; i < ambientBubbleCount; i++) {
    const bx = (Math.random() - 0.5) * 44;
    const bz = (Math.random() - 0.5) * 40 - 4;
    bubblePositions[i * 3] = bx;
    bubblePositions[i * 3 + 1] = Math.random() * 24 - 12;
    bubblePositions[i * 3 + 2] = bz;
    bubbleBaseX[i] = bx;
    bubbleBaseZ[i] = bz;
    bubbleSpeeds[i] = 0.65 + Math.random() * 1.35;
    bubblePhases[i] = Math.random() * Math.PI * 2;
    bubbleIsStream[i] = 0;
  }

  const streamOrigins = [
    [-5.5, -5.0],
    [4.2, -3.2],
    [-1.2, -9.5],
    [8.0, -7.8],
  ];
  let idx = ambientBubbleCount;
  for (let s = 0; s < streamCount; s++) {
    const [ox, oz] = streamOrigins[s];
    for (let j = 0; j < bubblesPerStream; j++) {
      const jitterX = (Math.random() - 0.5) * 0.45;
      const jitterZ = (Math.random() - 0.5) * 0.45;
      bubblePositions[idx * 3] = ox + jitterX;
      bubblePositions[idx * 3 + 1] = (j / bubblesPerStream) * 24 - 12 + (Math.random() - 0.5) * 0.5;
      bubblePositions[idx * 3 + 2] = oz + jitterZ;
      bubbleBaseX[idx] = ox + jitterX;
      bubbleBaseZ[idx] = oz + jitterZ;
      bubbleSpeeds[idx] = 1.65 + Math.random() * 0.9;
      bubblePhases[idx] = s * 1.7 + j * 0.35;
      bubbleIsStream[idx] = 1;
      idx++;
    }
  }

  const bubbleTex = createBubbleTexture(THREE);
  const bubbleGeom = new THREE.BufferGeometry();
  bubbleGeom.setAttribute('position', new THREE.BufferAttribute(bubblePositions, 3));
  const bubbleMat = new THREE.PointsMaterial({
    map: bubbleTex,
    color: 0xd8fbff,
    size: 0.38,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const bubbles = new THREE.Points(bubbleGeom, bubbleMat);
  group.add(bubbles);

  // Shimmering marine snow particles drifting gently through the water column
  const snowCount = 340;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowPhases = new Float32Array(snowCount);
  const snowDrift = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 42;
    snowPositions[i * 3 + 1] = Math.random() * 22 - 10;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 36 - 4;
    snowPhases[i] = Math.random() * Math.PI * 2;
    snowDrift[i] = 0.12 + Math.random() * 0.22;
  }
  const snowGeom = new THREE.BufferGeometry();
  snowGeom.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowMat = new THREE.PointsMaterial({
    map: bubbleTex,
    color: 0xbef4ff,
    size: 0.13,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const marineSnow = new THREE.Points(snowGeom, snowMat);
  group.add(marineSnow);

  // Reusable vectors for animation
  const tmpPos = new THREE.Vector3();
  const tmpNext = new THREE.Vector3();
  const sealPos = new THREE.Vector3();
  const sealNext = new THREE.Vector3();

  function evalPodPath(t, out) {
    // Graceful sweeping curve through the sunbeams
    const angle = t * 0.22 - 0.6;
    out.set(
      Math.sin(angle) * 11.5,
      Math.sin(t * 0.45) * 1.4 + 0.5,
      Math.cos(angle) * 7.5 - 8.5
    );
    return out;
  }

  function evalSealPath(t, out) {
    // Playful mid-frame figure-8 / looping path keeping the seal clearly visible with the narwhals
    const s = t * 0.52;
    out.set(
      Math.sin(s) * 4.4 + 1.5,
      Math.sin(s * 2.0) * 1.15 + 0.55,
      Math.cos(s) * 2.6 - 3.6
    );
    return out;
  }

  function update(localTime, duration, camera, delta) {
    const t = localTime;
    const dt = Math.min(delta || 0.016, 0.1);
    const progress = duration > 0 ? Math.min(Math.max(localTime / duration, 0), 1) : 0;

    // Shimmer volumetric god rays & caustic light
    for (const ray of godRays) {
      ray.mat.opacity = ray.baseOpacity * (0.78 + 0.28 * Math.sin(t * 1.1 + ray.phase));
    }
    causticLight.intensity = 2.0 + 0.45 * Math.sin(t * 1.6);
    causticLight.position.x = Math.sin(t * 0.4) * 3.5;

    // Animate narwhal / whale pod
    for (const member of pod) {
      member.handle.update(dt);

      evalPodPath(t + member.phase * 0.12, tmpPos).add(member.offset);
      evalPodPath(t + member.phase * 0.12 + 0.08, tmpNext).add(member.offset);

      tmpPos.y += Math.sin(t * 1.1 + member.phase) * 0.35;
      tmpNext.y += Math.sin((t + 0.08) * 1.1 + member.phase) * 0.35;

      member.root.position.copy(tmpPos);
      member.root.lookAt(tmpNext);

      // Gentle swimming pitch and roll undulation
      const swimCycle = t * member.swimFreq + member.phase;
      member.root.rotateX(Math.sin(swimCycle) * 0.065);
      member.root.rotateZ(Math.cos(swimCycle * 0.75) * 0.09);
    }

    // Animate playful Arctic seal with smooth swimming glide + gentle roll/pitch
    seal.handle.update(dt);
    evalSealPath(t, sealPos);
    evalSealPath(t + 0.06, sealNext);
    seal.root.position.copy(sealPos);
    seal.root.lookAt(sealNext);
    seal.root.rotateX(Math.sin(t * 2.2) * 0.08);
    seal.root.rotateZ(Math.sin(t * 0.7) * 0.28);

    // Animate rising bubbles & shimmering streams
    const posAttr = bubbleGeom.attributes.position;
    for (let i = 0; i < bubbleCount; i++) {
      let by = posAttr.getY(i) + bubbleSpeeds[i] * dt;
      if (by > 12.0) {
        by = -12.0;
      }
      let bx;
      let bz;
      if (bubbleIsStream[i]) {
        const wobble = t * 2.2 + bubblePhases[i] + by * 0.45;
        bx = bubbleBaseX[i] + Math.sin(wobble) * 0.28;
        bz = bubbleBaseZ[i] + Math.cos(wobble) * 0.28;
      } else {
        bx = posAttr.getX(i) + Math.sin(t * 1.4 + bubblePhases[i]) * 0.008;
        bz = posAttr.getZ(i);
      }
      posAttr.setXYZ(i, bx, by, bz);
    }
    posAttr.needsUpdate = true;

    // Animate drifting marine snow
    const snowAttr = snowGeom.attributes.position;
    for (let i = 0; i < snowCount; i++) {
      let sx = snowAttr.getX(i) + Math.sin(t * 0.6 + snowPhases[i]) * 0.004;
      let sy = snowAttr.getY(i) - snowDrift[i] * dt;
      if (sy < -10.5) {
        sy = 11.5;
      }
      snowAttr.setXYZ(i, sx, sy, snowAttr.getZ(i));
    }
    snowAttr.needsUpdate = true;
    snowMat.opacity = 0.48 + 0.14 * Math.sin(t * 1.8);

    // Dreamy gliding underwater camera framed to keep both narwhal pod & ringed seal in view
    if (camera) {
      const camAngle = progress * 0.68 - 0.32;
      camera.position.set(
        Math.sin(camAngle) * 9.5 - 1.2,
        -0.35 + Math.sin(t * 0.35) * 0.85 + progress * 1.1,
        11.2 - progress * 3.4
      );
      const leadPos = pod[0].root.position;
      const focusX = leadPos.x * 0.52 + sealPos.x * 0.34;
      const focusY = leadPos.y * 0.52 + sealPos.y * 0.48 + 0.55;
      const focusZ = leadPos.z * 0.55 + sealPos.z * 0.45 - 0.6;
      camera.lookAt(focusX, focusY, focusZ);
    }
  }

  return {
    id: 'scene3',
    title: 'Thế Giới Dưới Lớp Băng',
    subtitle: 'Bên dưới đại dương băng giá, đàn kỳ lân biển và hải cẩu lướt đi trong làn nước xanh thẳm.',
    species: {
      name: 'Kỳ Lân Biển',
      latin: 'Monodon monoceros',
      temp: '-1.8°C',
      fact: 'Chiếc ngà xoắn ốc có thể dài tới 3 mét, cảm nhận nhiệt độ nước.',
    },
    skyColor: 0x06253f,
    fogColor: 0x072c4a,
    fogDensity: 0.024,
    group,
    update,
  };
}
