/**
 * Articulated Furry 3D Capybara Rig
 * Procedural fur albedo + bump maps, organic sculpted capybara anatomy,
 * 4 articulated 2-segment legs with webbed paws, animated jaw & ear pivots,
 * and 4 animation modes: 'walk', 'graze', 'swim', 'idle'.
 *
 * Facing direction: +Z (head at +Z, rump at -Z, up at +Y, grounded at min.y = 0).
 */

const _textureCache = new Map();

function createFurTextures(THREE, furTint = 0x8b623c) {
  const key = String(furTint);
  if (_textureCache.has(key)) {
    return _textureCache.get(key);
  }

  const size = 256;
  const baseColor = new THREE.Color(furTint);
  const rBase = Math.round(baseColor.r * 255);
  const gBase = Math.round(baseColor.g * 255);
  const bBase = Math.round(baseColor.b * 255);

  // Deterministic PRNG so textures are consistent across runs
  let seed = (furTint ^ 0x5f3759df) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));

  // 1. Albedo Canvas (256x256)
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const actx = albedoCanvas.getContext('2d');

  // Vertical gradient: darker dorsal back (top) -> warm chestnut mid -> lighter golden belly (bottom)
  const grad = actx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(
    0.0,
    `rgb(${clampByte(rBase * 0.68)}, ${clampByte(gBase * 0.64)}, ${clampByte(bBase * 0.58)})`
  );
  grad.addColorStop(
    0.45,
    `rgb(${clampByte(rBase * 1.0)}, ${clampByte(gBase * 0.98)}, ${clampByte(bBase * 0.95)})`
  );
  grad.addColorStop(
    0.82,
    `rgb(${clampByte(rBase * 1.15)}, ${clampByte(gBase * 1.1)}, ${clampByte(bBase * 0.98)})`
  );
  grad.addColorStop(
    1.0,
    `rgb(${clampByte(rBase * 1.24)}, ${clampByte(gBase * 1.18)}, ${clampByte(bBase * 1.05)})`
  );
  actx.fillStyle = grad;
  actx.fillRect(0, 0, size, size);

  // 2. Bump Canvas (256x256)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, size, size);

  // Layered coarse-hair fur strokes (capybaras have distinct wiry, directional fur)
  const strokeCount = 3400;
  for (let i = 0; i < strokeCount; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 6 + rand() * 14;
    const angle = (rand() - 0.5) * 0.28 + Math.PI * 0.5; // mostly downward/backward grain
    const dx = Math.cos(angle) * len;
    const dy = Math.sin(angle) * len;
    const width = 0.7 + rand() * 1.4;

    // Dorsal-to-belly tone modulation
    const vNorm = y / size;
    const shadeShift = (rand() - 0.48) * 0.38;
    const dorsalFactor = 0.72 + vNorm * 0.42;
    const tone = dorsalFactor + shadeShift;

    const rr = clampByte(rBase * tone + (rand() - 0.5) * 18);
    const gg = clampByte(gBase * tone * 0.97 + (rand() - 0.5) * 14);
    const bb = clampByte(bBase * tone * 0.9 + (rand() - 0.5) * 10);

    actx.strokeStyle = `rgba(${rr}, ${gg}, ${bb}, ${0.42 + rand() * 0.42})`;
    actx.lineWidth = width;
    actx.lineCap = 'round';
    actx.beginPath();
    actx.moveTo(x, y);
    actx.lineTo(x + dx, y + dy);
    actx.stroke();

    // Matching directional hair relief on bump map
    const bVal = clampByte(95 + rand() * 135);
    bctx.strokeStyle = `rgba(${bVal}, ${bVal}, ${bVal}, 0.55)`;
    bctx.lineWidth = width * 0.9;
    bctx.lineCap = 'round';
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + dx, y + dy);
    bctx.stroke();
  }

  // Subtle golden-ochre sun-tipped guard hairs
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 5 + rand() * 9;
    const dx = (rand() - 0.5) * 2.5;
    actx.strokeStyle = `rgba(${clampByte(rBase * 1.32)}, ${clampByte(gBase * 1.24)}, ${clampByte(
      bBase * 1.02
    )}, 0.34)`;
    actx.lineWidth = 0.85;
    actx.beginPath();
    actx.moveTo(x, y);
    actx.lineTo(x + dx, y + len);
    actx.stroke();
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  if (THREE.SRGBColorSpace) {
    map.colorSpace = THREE.SRGBColorSpace;
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  const result = { map, bumpMap };
  _textureCache.set(key, result);
  return result;
}

/**
 * Builds a plump, organic barrel torso using LatheGeometry along Z
 * with a gentle dorsal arch, full belly, broad rounded rump, and tapered chest.
 */
function buildTorsoGeometry(THREE) {
  const pts = [
    new THREE.Vector2(0.001, -0.44),
    new THREE.Vector2(0.11, -0.42),
    new THREE.Vector2(0.20, -0.35),
    new THREE.Vector2(0.245, -0.22),
    new THREE.Vector2(0.258, -0.05),
    new THREE.Vector2(0.248, 0.12),
    new THREE.Vector2(0.215, 0.25),
    new THREE.Vector2(0.155, 0.34),
    new THREE.Vector2(0.08, 0.39),
    new THREE.Vector2(0.001, 0.41),
  ];

  const geo = new THREE.LatheGeometry(pts, 28);
  // Rotate so Lathe Y-axis becomes Z-axis (front = +Z, rump = -Z)
  geo.rotateX(Math.PI / 2);

  // Sculpt cross-section: slightly narrower side-to-side, deeper belly, gentle arched back
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);

    // Slight lateral compression so it's oval rather than a perfect cylinder
    x *= 0.86;

    // Fuller belly underneath, gently arched spine on top
    if (y < 0) {
      y *= 1.06;
    } else {
      y *= 0.96;
    }

    // Subtle rump rise and chest slope
    const spineArch = Math.sin(((z + 0.44) / 0.85) * Math.PI) * 0.025;
    y += spineArch;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted boxy-rounded capybara head & flat-topped blunt snout.
 * Distinctly rectangular-rounded profile with high cranium and deep blunt muzzle.
 */
function buildHeadGeometry(THREE) {
  const geo = new THREE.SphereGeometry(0.155, 24, 18);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Elongate forward into a long, deep capybara snout (+Z)
    if (z > 0) {
      z *= 1.55;
      // Keep the snout boxy & blunt rather than tapering to a point
      const t = Math.min(1, z / 0.24);
      x *= 0.84 - t * 0.18;
      // Flat top of the capybara snout
      if (y > 0) {
        y *= 0.82 - t * 0.10;
      } else {
        // Deep, full upper lip / jowl
        y *= 0.95 - t * 0.08;
      }
      // Flatten the very front tip of the blunt muzzle
      if (z > 0.205) {
        z = 0.205 + (z - 0.205) * 0.25;
      }
    } else {
      // Rounded back of cranium & full cheeks
      x *= 0.88;
      y *= 0.90;
      z *= 0.92;
    }

    // Subtle flat-topped crown characteristic of capybaras
    if (y > 0.095) {
      y = 0.095 + (y - 0.095) * 0.45;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a single articulated 2-segment leg with a webbed capybara paw.
 */
function buildLeg(THREE, { isFront, furMat, darkFurMat, pawMat }) {
  const hipPivot = new THREE.Group();

  const upperLen = isFront ? 0.19 : 0.21;
  const lowerLen = isFront ? 0.16 : 0.18;
  const upperTopR = isFront ? 0.068 : 0.082;
  const upperBotR = isFront ? 0.048 : 0.052;
  const lowerBotR = 0.036;

  // Upper limb (shoulder/thigh)
  const upperGeo = new THREE.CylinderGeometry(upperTopR, upperBotR, upperLen, 14);
  const upperMesh = new THREE.Mesh(upperGeo, furMat);
  upperMesh.position.y = -upperLen * 0.5;
  upperMesh.castShadow = true;
  upperMesh.receiveShadow = true;
  hipPivot.add(upperMesh);

  // Rounded shoulder/hip cap so joint blends smoothly into torso
  const capGeo = new THREE.SphereGeometry(upperTopR * 1.05, 12, 10);
  const capMesh = new THREE.Mesh(capGeo, furMat);
  capMesh.scale.set(0.95, 1.05, 1.15);
  hipPivot.add(capMesh);

  // Knee / hock pivot
  const kneePivot = new THREE.Group();
  kneePivot.position.set(0, -upperLen, 0);
  hipPivot.add(kneePivot);

  // Knee joint sphere
  const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(upperBotR * 0.96, 10, 8), darkFurMat);
  kneePivot.add(kneeCap);

  // Lower limb
  const lowerGeo = new THREE.CylinderGeometry(upperBotR * 0.92, lowerBotR, lowerLen, 12);
  const lowerMesh = new THREE.Mesh(lowerGeo, darkFurMat);
  lowerMesh.position.y = -lowerLen * 0.5;
  lowerMesh.castShadow = true;
  lowerMesh.receiveShadow = true;
  kneePivot.add(lowerMesh);

  // Webbed paw (capybaras have 4 toes in front, 3 in back, partially webbed)
  const pawGroup = new THREE.Group();
  pawGroup.position.set(0, -lowerLen, 0.015);
  kneePivot.add(pawGroup);

  // Paw pad / webbing base
  const webGeo = new THREE.SphereGeometry(0.044, 12, 8);
  const webMesh = new THREE.Mesh(webGeo, pawMat);
  webMesh.scale.set(1.05, 0.42, isFront ? 1.35 : 1.55);
  webMesh.position.set(0, -0.008, 0.014);
  webMesh.castShadow = true;
  pawGroup.add(webMesh);

  // Individual toe lobes
  const toeCount = isFront ? 4 : 3;
  const toeGeo = new THREE.SphereGeometry(0.016, 8, 6);
  for (let t = 0; t < toeCount; t++) {
    const frac = toeCount === 1 ? 0 : t / (toeCount - 1) - 0.5;
    const toe = new THREE.Mesh(toeGeo, pawMat);
    toe.scale.set(0.85, 0.65, 1.45);
    toe.position.set(frac * 0.056, -0.012, (isFront ? 0.044 : 0.052) - Math.abs(frac) * 0.012);
    pawGroup.add(toe);
  }

  return {
    hipPivot,
    kneePivot,
    pawGroup,
    isFront,
  };
}

/**
 * Creates a fully articulated, furry 3D Capybara rig.
 * @param {object} THREE - Three.js module namespace
 * @param {object} options
 * @param {number} [options.scale=1.0]
 * @param {number} [options.furTint=0x8b623c]
 * @param {'walk'|'graze'|'swim'|'idle'} [options.mode='walk']
 * @param {number} [options.phase=0]
 */
export function createCapybaraRig(THREE, options = {}) {
  const {
    scale = 1.0,
    furTint = 0x8b623c,
    mode: initialMode = 'walk',
    phase = 0,
  } = options;

  const { map, bumpMap } = createFurTextures(THREE, furTint);

  // Primary furry coat material
  const furMat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.028,
    roughness: 0.94,
    metalness: 0.0,
  });

  // Slightly darker velvety fur for snout bridge, lower legs, and ears
  const darkerTint = new THREE.Color(furTint).multiplyScalar(0.76);
  const darkFurMat = new THREE.MeshStandardMaterial({
    color: darkerTint,
    map,
    bumpMap,
    bumpScale: 0.02,
    roughness: 0.94,
    metalness: 0.0,
  });

  // Velvety dark charcoal-brown nose pad
  const noseMat = new THREE.MeshStandardMaterial({
    color: 0x2a211c,
    roughness: 0.58,
    metalness: 0.02,
  });

  // Dark webbed paws
  const pawMat = new THREE.MeshStandardMaterial({
    color: 0x2d241e,
    roughness: 0.85,
    metalness: 0.0,
  });

  // Glossy dark eyes + bright specular catchlight
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x110d0a,
    roughness: 0.08,
    metalness: 0.1,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const innerEarMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a22,
    roughness: 0.92,
    metalness: 0.0,
  });

  // Root container
  const root = new THREE.Group();
  root.name = 'CapybaraRoot';

  // Pelvis / Torso container
  const pelvisGroup = new THREE.Group();
  pelvisGroup.name = 'PelvisGroup';
  root.add(pelvisGroup);

  // 1. Plump barrel torso
  const torsoMesh = new THREE.Mesh(buildTorsoGeometry(THREE), furMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  pelvisGroup.add(torsoMesh);

  // Subtle rounded haunch / rump fullness
  const rumpMesh = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 14), furMat);
  rumpMesh.scale.set(0.92, 0.94, 0.95);
  rumpMesh.position.set(0, -0.01, -0.24);
  rumpMesh.castShadow = true;
  rumpMesh.receiveShadow = true;
  pelvisGroup.add(rumpMesh);

  // Subtle chest fullness
  const chestMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), furMat);
  chestMesh.scale.set(0.92, 0.95, 0.95);
  chestMesh.position.set(0, -0.02, 0.22);
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  pelvisGroup.add(chestMesh);

  // Tiny capybara tail nub
  const tailNub = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), darkFurMat);
  tailNub.scale.set(0.9, 0.75, 1.1);
  tailNub.position.set(0, -0.02, -0.43);
  pelvisGroup.add(tailNub);

  // 2. Neck & Head Hierarchy
  const neckPivot = new THREE.Group();
  neckPivot.name = 'NeckPivot';
  neckPivot.position.set(0, 0.06, 0.30);
  pelvisGroup.add(neckPivot);

  // Thick, sturdy capybara neck
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.155, 0.18, 16), furMat);
  neckMesh.rotation.x = Math.PI * 0.34;
  neckMesh.position.set(0, 0.035, 0.055);
  neckMesh.castShadow = true;
  neckMesh.receiveShadow = true;
  neckPivot.add(neckMesh);

  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.09, 0.135);
  neckPivot.add(headGroup);

  // Sculpted boxy-rounded head & flat-topped blunt snout
  const craniumMesh = new THREE.Mesh(buildHeadGeometry(THREE), furMat);
  craniumMesh.castShadow = true;
  craniumMesh.receiveShadow = true;
  headGroup.add(craniumMesh);

  // Darker velvety snout bridge & blunt nose pad
  const nosePad = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), noseMat);
  nosePad.scale.set(1.02, 0.78, 0.62);
  nosePad.position.set(0, 0.015, 0.202);
  headGroup.add(nosePad);

  // Two sculpted nostrils
  const nostrilGeo = new THREE.SphereGeometry(0.014, 8, 6);
  const nostrilMat = new THREE.MeshStandardMaterial({ color: 0x120d0a, roughness: 0.7 });
  for (const side of [-1, 1]) {
    const nostril = new THREE.Mesh(nostrilGeo, nostrilMat);
    nostril.scale.set(0.85, 1.15, 0.65);
    nostril.position.set(side * 0.031, 0.024, 0.236);
    headGroup.add(nostril);
  }

  // Animated Lower Jaw (for chewing grass in 'graze' mode)
  const jawPivot = new THREE.Group();
  jawPivot.name = 'JawPivot';
  jawPivot.position.set(0, -0.055, 0.05);
  headGroup.add(jawPivot);

  const jawMesh = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 10), darkFurMat);
  jawMesh.scale.set(0.84, 0.52, 1.42);
  jawMesh.position.set(0, -0.018, 0.068);
  jawMesh.castShadow = true;
  jawPivot.add(jawMesh);

  // High-set calm dark glossy eyes with bright specular catchlights
  const eyeGeo = new THREE.SphereGeometry(0.024, 12, 10);
  const catchGeo = new THREE.SphereGeometry(0.007, 8, 6);
  const browGeo = new THREE.SphereGeometry(0.030, 10, 8);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * 0.098, 0.062, 0.048);
    headGroup.add(eye);

    const catchlight = new THREE.Mesh(catchGeo, catchlightMat);
    catchlight.position.set(side * 0.114, 0.072, 0.062);
    headGroup.add(catchlight);

    // Calm, slightly sleepy capybara upper eyelid / brow ridge
    const brow = new THREE.Mesh(browGeo, darkFurMat);
    brow.scale.set(0.9, 0.42, 1.25);
    brow.position.set(side * 0.095, 0.082, 0.046);
    headGroup.add(brow);
  }

  // Small rounded ears set high & back on the head with ear-twitch pivots
  const earPivots = [];
  const earOuterGeo = new THREE.SphereGeometry(0.042, 12, 10);
  const earInnerGeo = new THREE.SphereGeometry(0.028, 10, 8);
  for (const side of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.088, 0.105, -0.058);
    earPivot.rotation.set(-0.18, side * 0.32, -side * 0.28);
    headGroup.add(earPivot);

    const earOuter = new THREE.Mesh(earOuterGeo, darkFurMat);
    earOuter.scale.set(0.48, 1.05, 0.82);
    earOuter.position.set(0, 0.022, 0);
    earOuter.castShadow = true;
    earPivot.add(earOuter);

    const earInner = new THREE.Mesh(earInnerGeo, innerEarMat);
    earInner.scale.set(0.35, 0.88, 0.68);
    earInner.position.set(side * 0.008, 0.022, 0.012);
    earPivot.add(earInner);

    earPivots.push({ pivot: earPivot, side, baseRotZ: -side * 0.28 });
  }

  // 3. Four Articulated Legs
  const legs = {
    frontLeft: buildLeg(THREE, { isFront: true, furMat, darkFurMat, pawMat }),
    frontRight: buildLeg(THREE, { isFront: true, furMat, darkFurMat, pawMat }),
    backLeft: buildLeg(THREE, { isFront: false, furMat, darkFurMat, pawMat }),
    backRight: buildLeg(THREE, { isFront: false, furMat, darkFurMat, pawMat }),
  };

  legs.frontLeft.hipPivot.position.set(0.125, -0.06, 0.21);
  legs.frontRight.hipPivot.position.set(-0.125, -0.06, 0.21);
  legs.backLeft.hipPivot.position.set(0.14, -0.04, -0.22);
  legs.backRight.hipPivot.position.set(-0.14, -0.04, -0.22);

  // Natural slight standing stance bend
  legs.frontLeft.hipPivot.rotation.x = 0.05;
  legs.frontRight.hipPivot.rotation.x = 0.05;
  legs.backLeft.hipPivot.rotation.x = -0.10;
  legs.backRight.hipPivot.rotation.x = -0.10;
  legs.backLeft.kneePivot.rotation.x = 0.16;
  legs.backRight.kneePivot.rotation.x = 0.16;

  pelvisGroup.add(
    legs.frontLeft.hipPivot,
    legs.frontRight.hipPivot,
    legs.backLeft.hipPivot,
    legs.backRight.hipPivot
  );

  // 4. Ground min.y cleanly to 0 at standing height
  root.updateMatrixWorld(true);
  const standingBox = new THREE.Box3().setFromObject(root);
  const basePelvisY = -standingBox.min.y;
  pelvisGroup.position.y = basePelvisY;

  // Apply uniform scale
  root.scale.setScalar(scale);

  // Animation state
  let currentMode = initialMode;
  let internalTime = phase;

  function setMode(nextMode) {
    if (nextMode === 'walk' || nextMode === 'graze' || nextMode === 'swim' || nextMode === 'idle') {
      currentMode = nextMode;
    }
  }

  function getMode() {
    return currentMode;
  }

  function update(time, delta = 0.016, speed = 1) {
    const dt = Math.min(Math.max(delta || 0.016, 0), 0.1);
    internalTime += dt * speed;
    const t = typeof time === 'number' ? time * speed + phase : internalTime;

    // Periodic ear twitch (shared across modes)
    const earCycle = (t * 0.45 + phase * 1.7) % 4.5;
    const earTwitch =
      earCycle < 0.22 ? Math.sin((earCycle / 0.22) * Math.PI * 2) * 0.22 : 0;

    // Reset defaults before mode-specific pose
    pelvisGroup.position.x = 0;
    pelvisGroup.position.y = basePelvisY;
    pelvisGroup.rotation.set(0, 0, 0);
    pelvisGroup.scale.set(1, 1, 1);
    neckPivot.rotation.set(0, 0, 0);
    headGroup.rotation.set(0, 0, 0);
    jawPivot.rotation.x = 0;

    if (currentMode === 'walk') {
      const freq = 4.6;
      const stride = t * freq;

      // Diagonal quadruped gait: FL + BR in phase, FR + BL opposite
      const phaseA = stride;
      const phaseB = stride + Math.PI;

      const driveLeg = (leg, ph, isFront) => {
        const swing = Math.sin(ph);
        const lift = Math.max(0, Math.cos(ph));
        const hipAmp = isFront ? 0.34 : 0.38;
        const baseHip = isFront ? 0.05 : -0.10;
        leg.hipPivot.rotation.x = baseHip + swing * hipAmp;

        // Knee bends during forward swing
        const baseKnee = isFront ? 0.04 : 0.16;
        leg.kneePivot.rotation.x = baseKnee + lift * (isFront ? 0.42 : 0.38);
      };

      driveLeg(legs.frontLeft, phaseA, true);
      driveLeg(legs.backRight, phaseA, false);
      driveLeg(legs.frontRight, phaseB, true);
      driveLeg(legs.backLeft, phaseB, false);

      // Subtle body bounce (2x stride) & gentle hip sway
      pelvisGroup.position.y = basePelvisY + Math.abs(Math.sin(stride)) * 0.018;
      pelvisGroup.rotation.z = Math.sin(stride) * 0.032;
      pelvisGroup.rotation.x = Math.cos(stride * 2) * 0.016;

      // Gentle head bob
      neckPivot.rotation.x = 0.06 + Math.sin(stride * 2 - 0.5) * 0.045;
      neckPivot.rotation.y = Math.sin(stride * 0.5) * 0.04;
    } else if (currentMode === 'graze') {
      // Periodic head-lift to look around every ~9 seconds
      const lookCycle = (t * 0.7 + phase) % 9.0;
      let liftFactor = 0;
      if (lookCycle > 6.6 && lookCycle < 8.6) {
        const u = (lookCycle - 6.6) / 2.0;
        liftFactor = Math.sin(u * Math.PI);
      }

      // Grounded stance with slight forward lean
      pelvisGroup.position.y = basePelvisY - 0.012 * (1 - liftFactor);
      pelvisGroup.rotation.x = 0.05 * (1 - liftFactor);

      // Gentle chest breathing
      const breath = Math.sin(t * 2.1) * 0.015;
      pelvisGroup.scale.set(1 + breath, 1 - breath * 0.5, 1);

      // Neutral slightly braced legs
      legs.frontLeft.hipPivot.rotation.x = 0.10;
      legs.frontRight.hipPivot.rotation.x = 0.04;
      legs.frontLeft.kneePivot.rotation.x = 0.06;
      legs.frontRight.kneePivot.rotation.x = 0.04;
      legs.backLeft.hipPivot.rotation.x = -0.10;
      legs.backRight.hipPivot.rotation.x = -0.10;
      legs.backLeft.kneePivot.rotation.x = 0.16;
      legs.backRight.kneePivot.rotation.x = 0.16;

      // Neck dips down to grass, lifts periodically to scan
      neckPivot.rotation.x = 0.64 * (1 - liftFactor) - 0.08 * liftFactor;
      neckPivot.rotation.y =
        liftFactor > 0.15
          ? Math.sin(t * 1.4) * 0.28 * liftFactor
          : Math.sin(t * 0.85) * 0.18;

      // Rhythmic jaw nibbling / chewing when head is down (and light chewing when up)
      const chew = (Math.sin(t * 9.5) * 0.5 + 0.5) * (0.14 - liftFactor * 0.08);
      jawPivot.rotation.x = chew;
    } else if (currentMode === 'swim') {
      // Horizontal buoyancy bob & gentle roll
      pelvisGroup.position.y = basePelvisY + Math.sin(t * 2.6) * 0.022;
      pelvisGroup.rotation.x = -0.04 + Math.sin(t * 1.9) * 0.025;
      pelvisGroup.rotation.z = Math.sin(t * 1.8) * 0.035;

      // Alternating smooth paddling strokes
      const paddleFreq = 4.2;
      const pA = t * paddleFreq;
      const pB = pA + Math.PI;

      const paddleLeg = (leg, ph, isFront) => {
        const stroke = Math.sin(ph);
        leg.hipPivot.rotation.x = (isFront ? 0.22 : -0.35) + stroke * 0.48;
        leg.kneePivot.rotation.x = 0.35 + Math.max(0, -stroke) * 0.45;
      };

      paddleLeg(legs.frontLeft, pA, true);
      paddleLeg(legs.backRight, pA, false);
      paddleLeg(legs.frontRight, pB, true);
      paddleLeg(legs.backLeft, pB, false);

      // Head held high with eyes & nose comfortably above waterline
      neckPivot.rotation.x = -0.24 + Math.sin(t * 2.6) * 0.03;
      neckPivot.rotation.y = Math.sin(t * 0.7) * 0.12;
    } else {
      // 'idle': calm grounded stance with gentle breathing and slow head turns
      const breath = Math.sin(t * 1.9) * 0.018;
      pelvisGroup.scale.set(1 + breath, 1 - breath * 0.5, 1);

      legs.frontLeft.hipPivot.rotation.x = 0.05;
      legs.frontRight.hipPivot.rotation.x = 0.05;
      legs.frontLeft.kneePivot.rotation.x = 0.02;
      legs.frontRight.kneePivot.rotation.x = 0.02;
      legs.backLeft.hipPivot.rotation.x = -0.10;
      legs.backRight.hipPivot.rotation.x = -0.10;
      legs.backLeft.kneePivot.rotation.x = 0.16;
      legs.backRight.kneePivot.rotation.x = 0.16;

      neckPivot.rotation.x = 0.04 + Math.sin(t * 0.9) * 0.035;
      neckPivot.rotation.y = Math.sin(t * 0.42) * 0.22;
      headGroup.rotation.z = Math.sin(t * 0.35) * 0.05;
    }

    // Apply ear twitch
    for (let i = 0; i < earPivots.length; i++) {
      const e = earPivots[i];
      e.pivot.rotation.z = e.baseRotZ + earTwitch * e.side * (i === 0 ? 1 : 0.7);
    }
  }

  // Initialize first frame pose
  update(phase, 0, 1);

  return {
    group: root,
    root,
    pelvisGroup,
    neckPivot,
    headGroup,
    jawPivot,
    legs,
    setMode,
    getMode,
    update,
  };
}
