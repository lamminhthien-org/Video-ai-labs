/**
 * Scene 3: Thế Giới Dưới Lớp Băng (Underwater Arctic Ocean)
 * Features a glowing ice ceiling, volumetric god rays, a swimming narwhal pod,
 * a playful Arctic ringed seal, and rising underwater bubbles.
 */

function createNarwhalTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Base gradient: dark slate-grey back to pale cream-white belly
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0.0, '#3e4d5c');
  grad.addColorStop(0.45, '#7c8f9e');
  grad.addColorStop(0.75, '#cfd9e0');
  grad.addColorStop(1.0, '#eef4f7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Characteristic mottled spots along the upper flanks
  for (let i = 0; i < 180; i++) {
    const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * canvas.width;
    const y = (Math.cos(i * 78.233) * 0.5 + 0.5) * canvas.height * 0.68;
    const rx = 2 + (i % 6);
    const ry = 1.5 + (i % 4);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(34, 46, 58, 0.45)' : 'rgba(215, 228, 236, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (i % 5) * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createSealTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0.0, '#4f5a64');
  grad.addColorStop(0.55, '#86929c');
  grad.addColorStop(1.0, '#d5dde2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Ringed seal silver rings with dark centers
  for (let i = 0; i < 65; i++) {
    const x = (Math.sin(i * 19.13) * 0.5 + 0.5) * canvas.width;
    const y = (Math.cos(i * 43.71) * 0.5 + 0.5) * canvas.height * 0.72;
    const r = 4 + (i % 5);
    ctx.strokeStyle = 'rgba(225, 235, 240, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(42, 50, 58, 0.42)';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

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

function createSpiralTuskGeometry(THREE, length = 3.2, baseRadius = 0.065) {
  const radialSegs = 12;
  const heightSegs = 40;
  const geom = new THREE.CylinderGeometry(0.006, baseRadius, length, radialSegs, heightSegs);
  // Align along +Z (forward)
  geom.rotateX(Math.PI / 2);
  geom.translate(0, 0, length * 0.5);

  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = z / length;
    const angle = Math.atan2(y, x);
    // Helical fluted groove along the tusk
    const groove = 1.0 + 0.14 * Math.sin(angle * 3.0 + t * Math.PI * 14.0) * (1.0 - t * 0.7);
    pos.setX(i, x * groove);
    pos.setY(i, y * groove);
  }
  geom.computeVertexNormals();
  return geom;
}

function buildNarwhal(THREE, bodyTex, scale = 1.0, tuskLength = 3.1) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const bodyMat = new THREE.MeshStandardMaterial({
    map: bodyTex,
    roughness: 0.32,
    metalness: 0.08,
  });

  // Streamlined torso
  const torsoGeom = new THREE.SphereGeometry(0.68, 24, 18);
  torsoGeom.scale(0.88, 0.92, 2.85);
  const torso = new THREE.Mesh(torsoGeom, bodyMat);
  root.add(torso);

  // Bulbous forehead (melon)
  const headGeom = new THREE.SphereGeometry(0.56, 20, 16);
  headGeom.scale(0.92, 0.88, 1.15);
  const head = new THREE.Mesh(headGeom, bodyMat);
  head.position.set(0, -0.02, 1.55);
  root.add(head);

  // Subtle dorsal ridge
  const ridgeGeom = new THREE.BoxGeometry(0.12, 0.14, 1.35);
  const ridge = new THREE.Mesh(ridgeGeom, bodyMat);
  ridge.position.set(0, 0.56, -0.35);
  root.add(ridge);

  // Bright glossy eyes with white catchlights
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x070d14,
    roughness: 0.04,
    metalness: 0.18,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyeGeom = new THREE.SphereGeometry(0.068, 12, 12);
  const catchGeom = new THREE.SphereGeometry(0.022, 8, 8);

  const leftEye = new THREE.Mesh(eyeGeom, eyeMat);
  leftEye.position.set(0.45, 0.03, 1.66);
  const leftCatch = new THREE.Mesh(catchGeom, catchlightMat);
  leftCatch.position.set(0.042, 0.028, 0.042);
  leftEye.add(leftCatch);

  const rightEye = new THREE.Mesh(eyeGeom, eyeMat);
  rightEye.position.set(-0.45, 0.03, 1.66);
  const rightCatch = new THREE.Mesh(catchGeom, catchlightMat);
  rightCatch.position.set(-0.042, 0.028, 0.042);
  rightEye.add(rightCatch);

  root.add(leftEye, rightEye);

  // Gleaming spiral ivory tusk
  const tuskMat = new THREE.MeshStandardMaterial({
    color: 0xfaf5e8,
    roughness: 0.16,
    metalness: 0.12,
    emissive: 0x3b4844,
    emissiveIntensity: 0.35,
  });
  const tuskGeom = createSpiralTuskGeometry(THREE, tuskLength, 0.068);
  const tusk = new THREE.Mesh(tuskGeom, tuskMat);
  tusk.position.set(0.06, -0.06, 2.02);
  root.add(tusk);

  // Pectoral fins
  const finGeom = new THREE.SphereGeometry(0.38, 14, 10);
  finGeom.scale(1.5, 0.16, 0.72);
  const leftFin = new THREE.Mesh(finGeom, bodyMat);
  leftFin.position.set(0.68, -0.22, 0.62);
  leftFin.rotation.set(0.15, -0.42, -0.28);
  const rightFin = new THREE.Mesh(finGeom, bodyMat);
  rightFin.position.set(-0.68, -0.22, 0.62);
  rightFin.rotation.set(0.15, 0.42, 0.28);
  root.add(leftFin, rightFin);

  // Articulated tail peduncle + fluke
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -1.55);
  root.add(tailPivot);

  const peduncleGeom = new THREE.CylinderGeometry(0.16, 0.36, 1.35, 14);
  peduncleGeom.rotateX(Math.PI / 2);
  const peduncle = new THREE.Mesh(peduncleGeom, bodyMat);
  peduncle.position.set(0, 0, -0.62);
  tailPivot.add(peduncle);

  const flukePivot = new THREE.Group();
  flukePivot.position.set(0, 0, -1.25);
  tailPivot.add(flukePivot);

  const flukeGeom = new THREE.SphereGeometry(0.55, 16, 10);
  flukeGeom.scale(1.85, 0.12, 0.75);
  const leftFluke = new THREE.Mesh(flukeGeom, bodyMat);
  leftFluke.position.set(0.45, 0, -0.15);
  leftFluke.rotation.y = 0.32;
  const rightFluke = new THREE.Mesh(flukeGeom, bodyMat);
  rightFluke.position.set(-0.45, 0, -0.15);
  rightFluke.rotation.y = -0.32;
  flukePivot.add(leftFluke, rightFluke);

  return {
    root,
    tailPivot,
    flukePivot,
    leftFin,
    rightFin,
  };
}

function buildRingedSeal(THREE, sealTex) {
  const root = new THREE.Group();

  const sealMat = new THREE.MeshStandardMaterial({
    map: sealTex,
    roughness: 0.38,
    metalness: 0.05,
  });

  // Plump streamlined body
  const bodyGeom = new THREE.SphereGeometry(0.46, 20, 16);
  bodyGeom.scale(0.95, 0.88, 2.05);
  const body = new THREE.Mesh(bodyGeom, sealMat);
  root.add(body);

  // Head + snout
  const headGeom = new THREE.SphereGeometry(0.31, 16, 14);
  const head = new THREE.Mesh(headGeom, sealMat);
  head.position.set(0, 0.08, 0.92);
  root.add(head);

  const snoutGeom = new THREE.SphereGeometry(0.16, 12, 10);
  snoutGeom.scale(1.0, 0.78, 1.25);
  const snout = new THREE.Mesh(snoutGeom, sealMat);
  snout.position.set(0, 0.02, 1.18);
  root.add(snout);

  // Nose & big dark glossy eyes with white catchlights
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x070c12,
    roughness: 0.04,
    metalness: 0.18,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), darkMat);
  nose.position.set(0, 0.04, 1.34);

  const eyeGeom = new THREE.SphereGeometry(0.068, 12, 12);
  const catchGeom = new THREE.SphereGeometry(0.022, 8, 8);
  const smallCatchGeom = new THREE.SphereGeometry(0.011, 6, 6);

  const lEye = new THREE.Mesh(eyeGeom, darkMat);
  lEye.position.set(0.195, 0.145, 1.11);
  const lCatch1 = new THREE.Mesh(catchGeom, catchlightMat);
  lCatch1.position.set(0.036, 0.03, 0.042);
  const lCatch2 = new THREE.Mesh(smallCatchGeom, catchlightMat);
  lCatch2.position.set(0.044, -0.015, 0.036);
  lEye.add(lCatch1, lCatch2);

  const rEye = new THREE.Mesh(eyeGeom, darkMat);
  rEye.position.set(-0.195, 0.145, 1.11);
  const rCatch1 = new THREE.Mesh(catchGeom, catchlightMat);
  rCatch1.position.set(-0.036, 0.03, 0.042);
  const rCatch2 = new THREE.Mesh(smallCatchGeom, catchlightMat);
  rCatch2.position.set(-0.044, -0.015, 0.036);
  rEye.add(rCatch1, rCatch2);

  root.add(nose, lEye, rEye);

  // Cute whiskers on both sides of the snout
  const whiskerMat = new THREE.MeshBasicMaterial({
    color: 0xe8f6ff,
    transparent: true,
    opacity: 0.85,
  });
  const whiskerGeom = new THREE.CylinderGeometry(0.003, 0.006, 0.28, 5);
  whiskerGeom.rotateZ(Math.PI / 2);
  for (const side of [-1, 1]) {
    for (let w = 0; w < 4; w++) {
      const whisker = new THREE.Mesh(whiskerGeom, whiskerMat);
      whisker.position.set(
        side * (0.14 + w * 0.012),
        0.015 - w * 0.018,
        1.24 - w * 0.022
      );
      whisker.rotation.y = side * (-0.28 - w * 0.12);
      whisker.rotation.z = side * (0.12 - w * 0.11);
      root.add(whisker);
    }
  }

  // Front flippers
  const flipperGeom = new THREE.SphereGeometry(0.24, 12, 8);
  flipperGeom.scale(1.4, 0.16, 0.65);
  const leftFlipper = new THREE.Mesh(flipperGeom, sealMat);
  leftFlipper.position.set(0.45, -0.12, 0.36);
  leftFlipper.rotation.set(0.1, -0.5, -0.25);
  const rightFlipper = new THREE.Mesh(flipperGeom, sealMat);
  rightFlipper.position.set(-0.45, -0.12, 0.36);
  rightFlipper.rotation.set(0.1, 0.5, 0.25);
  root.add(leftFlipper, rightFlipper);

  // Hind flippers pivot
  const hindPivot = new THREE.Group();
  hindPivot.position.set(0, -0.02, -0.92);
  root.add(hindPivot);

  const hindGeom = new THREE.SphereGeometry(0.22, 12, 8);
  hindGeom.scale(0.65, 0.16, 1.55);
  const leftHind = new THREE.Mesh(hindGeom, sealMat);
  leftHind.position.set(0.15, 0, -0.22);
  leftHind.rotation.y = 0.24;
  const rightHind = new THREE.Mesh(hindGeom, sealMat);
  rightHind.position.set(-0.15, 0, -0.22);
  rightHind.rotation.y = -0.24;
  hindPivot.add(leftHind, rightHind);

  return {
    root,
    hindPivot,
    leftFlipper,
    rightFlipper,
  };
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

  // Narwhal pod (3 narwhals: lead, wingman, smaller juvenile)
  const narwhalTex = createNarwhalTexture(THREE);
  const pod = [
    {
      model: buildNarwhal(THREE, narwhalTex, 1.05, 3.2),
      offset: new THREE.Vector3(0, 0.8, 0),
      phase: 0.0,
      tailFreq: 2.4,
    },
    {
      model: buildNarwhal(THREE, narwhalTex, 0.92, 2.7),
      offset: new THREE.Vector3(-4.2, -0.7, -3.4),
      phase: 1.7,
      tailFreq: 2.65,
    },
    {
      model: buildNarwhal(THREE, narwhalTex, 0.72, 1.85),
      offset: new THREE.Vector3(3.6, 1.8, -2.6),
      phase: 3.1,
      tailFreq: 3.1,
    },
  ];
  for (const member of pod) {
    group.add(member.model.root);
  }

  // Playful Arctic Ringed Seal
  const sealTex = createSealTexture(THREE);
  const seal = buildRingedSeal(THREE, sealTex);
  seal.root.scale.setScalar(1.22);
  group.add(seal.root);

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

    // Animate narwhal pod
    for (const member of pod) {
      evalPodPath(t + member.phase * 0.12, tmpPos).add(member.offset);
      evalPodPath(t + member.phase * 0.12 + 0.08, tmpNext).add(member.offset);

      tmpPos.y += Math.sin(t * 1.1 + member.phase) * 0.35;
      tmpNext.y += Math.sin((t + 0.08) * 1.1 + member.phase) * 0.35;

      member.model.root.position.copy(tmpPos);
      member.model.root.lookAt(tmpNext);

      // Undulating tail fluke & gentle pectoral fin banking
      const swimCycle = t * member.tailFreq + member.phase;
      member.model.tailPivot.rotation.x = Math.sin(swimCycle) * 0.22;
      member.model.flukePivot.rotation.x = Math.sin(swimCycle - 0.85) * 0.36;
      member.model.leftFin.rotation.z = -0.28 + Math.sin(swimCycle * 0.5) * 0.08;
      member.model.rightFin.rotation.z = 0.28 - Math.sin(swimCycle * 0.5) * 0.08;
    }

    // Animate playful Arctic ringed seal
    evalSealPath(t, sealPos);
    evalSealPath(t + 0.06, sealNext);
    seal.root.position.copy(sealPos);
    seal.root.lookAt(sealNext);
    seal.root.rotateZ(Math.sin(t * 0.58) * 0.42); // playful barrel roll bank

    const sealKick = t * 5.4;
    seal.hindPivot.rotation.y = Math.sin(sealKick) * 0.44;
    seal.leftFlipper.rotation.z = -0.25 + Math.cos(sealKick * 0.55) * 0.28;
    seal.rightFlipper.rotation.z = 0.25 - Math.cos(sealKick * 0.55) * 0.28;
    seal.leftFlipper.rotation.y = -0.5 + Math.sin(sealKick * 0.55) * 0.24;
    seal.rightFlipper.rotation.y = 0.5 - Math.sin(sealKick * 0.55) * 0.24;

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
      const leadPos = pod[0].model.root.position;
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
