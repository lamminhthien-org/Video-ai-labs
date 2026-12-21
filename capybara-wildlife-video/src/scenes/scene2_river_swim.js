import { loadGLBModel } from '../engine/model_loader.js';
import { createCapybaraRig } from '../engine/capybara_rig.js';

export function createScene(THREE, { raster2d } = {}) {
  const group = new THREE.Group();

  // --- Lighting: Bright tropical daylight + turquoise water bounce + warm rim ---
  const hemiLight = new THREE.HemisphereLight(0xb2ecfa, 0x1a7873, 1.1);
  group.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff4dc, 2.35);
  sunLight.position.set(16, 26, 14);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 80;
  sunLight.shadow.camera.left = -22;
  sunLight.shadow.camera.right = 22;
  sunLight.shadow.camera.top = 22;
  sunLight.shadow.camera.bottom = -22;
  sunLight.shadow.bias = -0.0005;
  group.add(sunLight);

  // Turquoise water bounce light from below
  const waterBounceLight = new THREE.DirectionalLight(0x3ce0ce, 1.0);
  waterBounceLight.position.set(-4, -8, 6);
  group.add(waterBounceLight);

  // Warm golden rim light to catch wet fur, splashes & lotus petals
  const rimLight = new THREE.DirectionalLight(0xffcf82, 1.2);
  rimLight.position.set(-14, 10, -18);
  group.add(rimLight);

  // --- Riverbed (deep emerald-teal base under translucent water) ---
  const riverBedGeo = new THREE.PlaneGeometry(160, 160);
  riverBedGeo.rotateX(-Math.PI / 2);
  const riverBedMat = new THREE.MeshStandardMaterial({
    color: 0x0b3d40,
    roughness: 0.95,
    metalness: 0.0,
  });
  const riverBed = new THREE.Mesh(riverBedGeo, riverBedMat);
  riverBed.position.y = -1.6;
  group.add(riverBed);

  // --- Animated Emerald-Teal River Surface ---
  const waterGeo = new THREE.PlaneGeometry(160, 160, 76, 76);
  waterGeo.rotateX(-Math.PI / 2);
  const waterPos = waterGeo.attributes.position;
  const baseWaterY = new Float32Array(waterPos.count);
  for (let i = 0; i < waterPos.count; i++) {
    baseWaterY[i] = waterPos.getY(i);
  }

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x1a8c82,
    emissive: 0x083b3c,
    emissiveIntensity: 0.28,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.91,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // Helper for consistent wave height at any (x, z, t)
  function getWaveHeight(x, z, t) {
    return (
      Math.sin(x * 0.34 + t * 1.9) * 0.06 +
      Math.cos(z * 0.3 - t * 1.65) * 0.05 +
      Math.sin((x + z) * 0.2 + t * 2.4) * 0.028
    );
  }

  // --- Sunlit Water Shimmer Glints ---
  const shimmerGroup = new THREE.Group();
  const shimmerGeo = new THREE.PlaneGeometry(1.15, 0.12);
  shimmerGeo.rotateX(-Math.PI / 2);
  const shimmerMat = new THREE.MeshBasicMaterial({
    color: 0xe2fffb,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const shimmers = [];
  for (let i = 0; i < 48; i++) {
    const m = new THREE.Mesh(shimmerGeo, shimmerMat.clone());
    const x = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 26;
    const z = ((Math.cos(i * 78.233) * 43758.5453) % 1) * 46;
    m.position.set(x, 0.03, z);
    m.scale.set(0.6 + (i % 5) * 0.35, 1, 0.7 + (i % 3) * 0.3);
    shimmerGroup.add(m);
    shimmers.push({
      mesh: m,
      baseX: x,
      phase: i * 0.73,
      speed: 1.6 + (i % 4) * 0.45,
    });
  }
  group.add(shimmerGroup);

  // --- Drifting Tropical Clouds ---
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xdff6ff,
    emissiveIntensity: 0.25,
    roughness: 0.92,
    transparent: true,
    opacity: 0.88,
  });
  const cloudGeo = new THREE.SphereGeometry(1, 10, 8);
  const cloudConfigs = [
    { x: -24, y: 18, z: -26, s: 3.4, speed: 0.42 },
    { x: 14, y: 21, z: -18, s: 4.1, speed: 0.34 },
    { x: -12, y: 19, z: 4, s: 3.2, speed: 0.48 },
    { x: 26, y: 22, z: 16, s: 4.4, speed: 0.31 },
    { x: -28, y: 20, z: 28, s: 3.8, speed: 0.38 },
    { x: 6, y: 23, z: 36, s: 3.6, speed: 0.44 },
  ];
  cloudConfigs.forEach((cfg, idx) => {
    const cg = new THREE.Group();
    const puffs = [
      [0, 0, 0, 1.0, 0.55, 0.85],
      [-0.85, -0.1, 0.15, 0.72, 0.45, 0.65],
      [0.9, -0.08, -0.1, 0.78, 0.48, 0.7],
      [0.2, 0.22, -0.2, 0.65, 0.45, 0.6],
    ];
    for (const [px, py, pz, sx, sy, sz] of puffs) {
      const puff = new THREE.Mesh(cloudGeo, cloudMat);
      puff.position.set(px, py, pz);
      puff.scale.set(sx, sy, sz);
      cg.add(puff);
    }
    cg.scale.setScalar(cfg.s);
    cg.position.set(cfg.x, cfg.y, cfg.z);
    group.add(cg);
    clouds.push({
      mesh: cg,
      baseX: cfg.x,
      baseY: cfg.y,
      speed: cfg.speed,
      phase: idx * 1.1,
    });
  });

  // --- Lush Distant Riverbanks (Left & Right) ---
  const bankMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e35,
    roughness: 0.9,
    metalness: 0.02,
  });
  const mudEdgeMat = new THREE.MeshStandardMaterial({
    color: 0x4c402c,
    roughness: 0.95,
  });

  function createRiverbank(side) {
    const bankGroup = new THREE.Group();
    const xSign = side === 'left' ? -1 : 1;

    // Main sloped earthen bank
    const bankGeo = new THREE.CylinderGeometry(10, 15, 118, 14, 6);
    bankGeo.rotateX(Math.PI / 2);
    bankGeo.scale(1.2, 0.28, 1.0);
    const bankMesh = new THREE.Mesh(bankGeo, bankMat);
    bankMesh.position.set(xSign * 22, 0.3, 0);
    bankMesh.receiveShadow = true;
    bankGroup.add(bankMesh);

    // Lower wet shoreline strip
    const edgeGeo = new THREE.CylinderGeometry(3.2, 4.5, 118, 10, 1);
    edgeGeo.rotateX(Math.PI / 2);
    edgeGeo.scale(1.0, 0.2, 1.0);
    const edgeMesh = new THREE.Mesh(edgeGeo, mudEdgeMat);
    edgeMesh.position.set(xSign * 13.5, -0.15, 0);
    edgeMesh.receiveShadow = true;
    bankGroup.add(edgeMesh);

    // Lush riverside foliage mounds & reeds
    const bushMat = new THREE.MeshStandardMaterial({
      color: 0x2d7a36,
      roughness: 0.85,
    });
    const reedMat = new THREE.MeshStandardMaterial({
      color: 0x4f9442,
      roughness: 0.75,
    });
    const bushGeo = new THREE.DodecahedronGeometry(1.5, 1);
    const reedGeo = new THREE.CylinderGeometry(0.03, 0.06, 2.2, 5);

    for (let i = 0; i < 18; i++) {
      const z = -42 + i * 5.2 + Math.sin(i * 2.1) * 1.4;
      const x = xSign * (13.8 + (i % 3) * 1.9);
      const bush = new THREE.Mesh(bushGeo, bushMat);
      const s = 0.8 + (i % 4) * 0.35;
      bush.scale.set(s * 1.3, s * 0.8, s * 1.2);
      bush.position.set(x, 0.65, z);
      bush.castShadow = true;
      bush.receiveShadow = true;
      bankGroup.add(bush);

      // Cluster of reeds near the waterline
      for (let r = 0; r < 3; r++) {
        const reed = new THREE.Mesh(reedGeo, reedMat);
        reed.position.set(
          xSign * (11.5 + r * 0.45 + (i % 2) * 0.4),
          0.75,
          z + (r - 1) * 0.45
        );
        reed.rotation.z = xSign * (-0.08 - r * 0.05);
        reed.rotation.x = (r - 1) * 0.07;
        bankGroup.add(reed);
      }
    }

    return bankGroup;
  }

  group.add(createRiverbank('left'));
  group.add(createRiverbank('right'));

  // --- Swaying Palm / Tropical Trees along Both Riverbanks ---
  const modelUpdaters = [];
  const swayingTrees = [];
  const treePlacements = [
    { x: -16.5, z: -26, size: 7.5, ry: 0.4 },
    { x: -19.0, z: -14, size: 8.8, ry: 1.7 },
    { x: -16.0, z: -3, size: 7.2, ry: 2.9 },
    { x: -18.5, z: 9, size: 9.0, ry: 0.9 },
    { x: -16.2, z: 21, size: 7.8, ry: 4.1 },
    { x: -19.5, z: 33, size: 8.4, ry: 5.2 },
    { x: 16.5, z: -24, size: 8.2, ry: 2.1 },
    { x: 18.8, z: -11, size: 7.6, ry: 0.5 },
    { x: 15.8, z: 1, size: 8.6, ry: 3.7 },
    { x: 19.2, z: 13, size: 7.4, ry: 1.3 },
    { x: 16.4, z: 25, size: 8.9, ry: 4.8 },
    { x: 18.5, z: 36, size: 7.9, ry: 2.6 },
  ];

  treePlacements.forEach((tp, idx) => {
    const tree = loadGLBModel('./assets/models/tree.glb', {
      targetSize: tp.size,
      groundToZero: true,
      rotationY: tp.ry,
    });
    tree.container.position.set(tp.x, 0.5, tp.z);
    group.add(tree.container);
    modelUpdaters.push(tree);
    swayingTrees.push({
      container: tree.container,
      phase: idx * 0.85,
      amp: 0.024 + (idx % 3) * 0.008,
    });
  });

  // --- Floating Lily Pads & Pink/White Lotus Blossoms ---
  const lilyPadShape = new THREE.Shape();
  const padRadius = 0.55;
  const notchAngle = 0.24;
  lilyPadShape.moveTo(0, 0);
  lilyPadShape.absarc(0, 0, padRadius, notchAngle, Math.PI * 2 - notchAngle, false);
  lilyPadShape.lineTo(0, 0);

  const lilyPadGeo = new THREE.ShapeGeometry(lilyPadShape, 24);
  lilyPadGeo.rotateX(-Math.PI / 2);

  const lilyPadMatA = new THREE.MeshStandardMaterial({
    color: 0x3b8f42,
    roughness: 0.55,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const lilyPadMatB = new THREE.MeshStandardMaterial({
    color: 0x2e7a39,
    roughness: 0.6,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const petalGeo = new THREE.ConeGeometry(0.11, 0.32, 5);
  petalGeo.scale(1.0, 1.0, 0.45);
  const stamenGeo = new THREE.SphereGeometry(0.08, 8, 8);
  const stamenMat = new THREE.MeshStandardMaterial({
    color: 0xffd54f,
    emissive: 0x553b00,
    emissiveIntensity: 0.3,
    roughness: 0.4,
  });

  function createLotusBlossom(isPink) {
    const lotus = new THREE.Group();
    const petalMat = new THREE.MeshStandardMaterial({
      color: isPink ? 0xff9ec4 : 0xfff7fa,
      emissive: isPink ? 0x3d1022 : 0x221a1e,
      emissiveIntensity: 0.2,
      roughness: 0.38,
    });

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const p = new THREE.Mesh(petalGeo, petalMat);
      p.position.set(Math.cos(a) * 0.14, 0.08, Math.sin(a) * 0.14);
      p.rotation.y = -a + Math.PI / 2;
      p.rotation.x = 0.85;
      lotus.add(p);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const p = new THREE.Mesh(petalGeo, petalMat);
      p.scale.set(0.75, 0.8, 0.75);
      p.position.set(Math.cos(a) * 0.08, 0.11, Math.sin(a) * 0.08);
      p.rotation.y = -a + Math.PI / 2;
      p.rotation.x = 0.42;
      lotus.add(p);
    }

    const stamen = new THREE.Mesh(stamenGeo, stamenMat);
    stamen.position.y = 0.11;
    lotus.add(stamen);
    return lotus;
  }

  const lilyPads = [];
  const padCoords = [
    [-4.8, -6.5, 1.15, true, true],
    [-6.2, -5.2, 0.9, false, false],
    [-5.5, -1.8, 1.05, true, false],
    [-7.1, 1.4, 1.25, true, true],
    [-5.9, 3.1, 0.85, false, false],
    [-6.4, 7.6, 1.1, true, false],
    [-4.9, 10.2, 0.95, true, true],
    [5.2, -5.4, 1.1, true, false],
    [6.5, -3.8, 0.9, false, false],
    [4.9, 0.6, 1.2, true, true],
    [6.8, 2.2, 0.95, false, false],
    [5.6, 5.8, 1.15, true, false],
    [4.7, 8.9, 1.0, true, true],
    [7.2, 11.4, 1.25, false, false],
    [-8.5, 5.2, 1.3, true, true],
    [8.2, -0.8, 1.15, true, false],
    [-3.6, 13.5, 1.0, true, false],
    [3.8, 14.2, 1.1, true, true],
  ];

  padCoords.forEach(([x, z, scale, hasLotus, isPink], idx) => {
    const padGroup = new THREE.Group();
    const pad = new THREE.Mesh(lilyPadGeo, idx % 2 === 0 ? lilyPadMatA : lilyPadMatB);
    pad.scale.setScalar(scale);
    pad.rotation.y = idx * 1.17;
    pad.receiveShadow = true;
    padGroup.add(pad);

    if (hasLotus) {
      const lotus = createLotusBlossom(isPink);
      lotus.scale.setScalar(scale * 0.95);
      lotus.position.y = 0.02;
      padGroup.add(lotus);
    }

    padGroup.position.set(x, 0.04, z);
    group.add(padGroup);
    lilyPads.push({
      mesh: padGroup,
      baseX: x,
      baseZ: z,
      phase: idx * 0.9,
    });
  });

  // --- Expanding White-Foam Wake Rings (Ambient + Animal Wakes) ---
  const rippleGeo = new THREE.RingGeometry(0.42, 0.58, 36);
  rippleGeo.rotateX(-Math.PI / 2);

  function createRipplePool(count, color = 0xe8ffff) {
    const pool = [];
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(rippleGeo, mat);
      mesh.position.y = 0.036;
      group.add(mesh);
      pool.push({
        mesh,
        mat,
        phase: i / count,
      });
    }
    return pool;
  }

  const leadCapyWake = createRipplePool(6, 0xffffff);
  const secondCapyWake = createRipplePool(5, 0xf2ffff);
  const otterWake = createRipplePool(3, 0xd8fff9);
  const turtleWake = createRipplePool(2, 0xcffaf5);

  const ambientRipples = [];
  const ambientSpots = [
    [-4.2, -3.5],
    [4.4, 1.8],
    [-6.0, 5.5],
    [5.8, 7.2],
    [-2.5, 11.0],
  ];
  ambientSpots.forEach(([x, z], idx) => {
    for (let r = 0; r < 2; r++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xd8fff9,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(rippleGeo, mat);
      mesh.position.set(x, 0.03, z);
      group.add(mesh);
      ambientRipples.push({
        mesh,
        mat,
        phase: (idx * 0.27 + r * 0.5) % 1,
      });
    }
  });

  // --- Rising 3D Water Splash Droplets (THREE.Points) around Swimming Capybaras ---
  const SPLASH_COUNT = 120;
  const splashPositions = new Float32Array(SPLASH_COUNT * 3);
  const splashSeeds = [];
  for (let i = 0; i < SPLASH_COUNT; i++) {
    splashSeeds.push({
      owner: i < 70 ? 0 : 1, // 0 = lead capy, 1 = second capy
      phase: (i * 0.137) % 1,
      angle: (i * 2.39996) % (Math.PI * 2),
      radius: 0.45 + (i % 7) * 0.12,
      peakHeight: 0.32 + (i % 5) * 0.11,
      driftZ: 0.4 + (i % 6) * 0.16,
      speed: 1.05 + (i % 4) * 0.22,
    });
  }
  const splashGeo = new THREE.BufferGeometry();
  splashGeo.setAttribute('position', new THREE.BufferAttribute(splashPositions, 3));
  const splashTex = raster2d?.createGlowTexture
    ? raster2d.createGlowTexture(THREE, 'rgba(235,252,255,0.9)', 'rgba(200,245,255,0)')
    : null;
  const splashMat = new THREE.PointsMaterial({
    color: 0xf4ffff,
    map: splashTex,
    size: 0.18,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const splashPoints = new THREE.Points(splashGeo, splashMat);
  group.add(splashPoints);

  // --- Wildlife Models ---
  // 1. Lead Swimming Capybara (smooth, furry, articulated rig paddling through the emerald water)
  const leadCapy = createCapybaraRig(THREE, {
    scale: 1.15,
    mode: 'swim',
    furTint: 0x8c6239,
    phase: 0,
  });
  const leadCapyBaseY = -0.48;
  leadCapy.group.position.set(0.0, leadCapyBaseY, -4.0);
  group.add(leadCapy.group);

  // 2. Companion Swimming Capybara (smooth, furry, articulated rig paddling alongside)
  const secondCapy = createCapybaraRig(THREE, {
    scale: 0.95,
    mode: 'swim',
    furTint: 0x9c7146,
    phase: 1.6,
  });
  const secondCapyBaseY = -0.40;
  secondCapy.group.position.set(-2.2, secondCapyBaseY, -6.2);
  secondCapy.group.rotation.y = 0.08;
  group.add(secondCapy.group);

  // 3. River Otter (lively wetland companion)
  const otter = loadGLBModel('./assets/models/otter.glb', {
    targetSize: 1.5,
    groundToZero: true,
    rotationY: -0.18,
    timeScale: 1.2,
  });
  const otterBaseY = -0.25;
  otter.container.position.set(2.7, otterBaseY, -2.4);
  group.add(otter.container);
  modelUpdaters.push(otter);

  // 4. Aquatic Turtle (swimming near lily pads)
  const turtle = loadGLBModel('./assets/models/turtle.glb', {
    targetSize: 1.0,
    groundToZero: true,
    rotationY: 0.35,
    timeScale: 0.9,
  });
  const turtleBaseY = -0.17;
  turtle.container.position.set(3.5, turtleBaseY, 1.4);
  group.add(turtle.container);
  modelUpdaters.push(turtle);

  // 5. Rigged Swimming Fish (6 fish darting & weaving visibly near the surface around the capybaras)
  const fishSpecs = [
    { offsetX: 1.55, offsetZ: 1.25, radiusX: 1.2, radiusZ: 1.4, speed: 1.45, phase: 0.0, depth: -0.06 },
    { offsetX: -1.45, offsetZ: 1.75, radiusX: 1.35, radiusZ: 1.1, speed: 1.65, phase: 1.4, depth: -0.08 },
    { offsetX: 2.1, offsetZ: -1.3, radiusX: 1.0, radiusZ: 1.5, speed: 1.55, phase: 2.7, depth: -0.05 },
    { offsetX: -2.65, offsetZ: -0.5, radiusX: 1.15, radiusZ: 1.3, speed: 1.38, phase: 4.1, depth: -0.07 },
    { offsetX: 0.35, offsetZ: 2.75, radiusX: 1.5, radiusZ: 0.95, speed: 1.75, phase: 5.3, depth: -0.06 },
    { offsetX: -0.75, offsetZ: -2.1, radiusX: 1.25, radiusZ: 1.2, speed: 1.5, phase: 3.4, depth: -0.07 },
  ];
  const swimmingFish = fishSpecs.map((spec) => {
    const fish = loadGLBModel('./assets/models/fish_animated.glb', {
      targetSize: 0.7,
      groundToZero: false,
      preferredClip: 'Swimming_Normal',
      timeScale: 1.2,
    });
    group.add(fish.container);
    modelUpdaters.push(fish);
    return { model: fish, spec };
  });

  // 6. Animated Flamingos (2 flamingos flying low over the river channel)
  const flamingoSpecs = [
    { startX: -7.5, startZ: 14.0, velX: 1.05, velZ: -1.45, baseY: 3.35, phase: 0.0 },
    { startX: -10.2, startZ: 16.4, velX: 1.02, velZ: -1.42, baseY: 3.9, phase: 1.1 },
  ];
  const flyingFlamingos = flamingoSpecs.map((spec) => {
    const flamingo = loadGLBModel('./assets/models/flamingo.glb', {
      targetSize: 1.7,
      groundToZero: false,
      preferredClip: 'flamingo_flyA_',
      timeScale: 1.15,
    });
    group.add(flamingo.container);
    modelUpdaters.push(flamingo);
    return { model: flamingo, spec };
  });

  // Helper to update concentric white-foam wake rings behind a moving swimmer
  function updateWakePool(pool, anchorX, anchorZ, time, cycleSpeed, maxScale) {
    for (let i = 0; i < pool.length; i++) {
      const item = pool[i];
      const p = (time * cycleSpeed + item.phase) % 1;
      const s = 0.62 + p * maxScale;
      item.mesh.scale.set(s, 1, s * 1.28);
      item.mesh.position.set(anchorX, 0.048, anchorZ - p * 1.75);
      item.mat.opacity = Math.sin(p * Math.PI) * 0.72;
    }
  }

  // --- Scene Update ---
  function update(localTime, duration, camera, delta) {
    const dt = Math.min(delta || 0.016, 0.1);
    const t = localTime;
    const progress = duration > 0 ? Math.min(localTime / duration, 1) : 0;

    // Update all GLB skeletal animations
    for (let i = 0; i < modelUpdaters.length; i++) {
      modelUpdaters[i].update(dt);
    }

    // Animate emerald-teal river waves
    for (let i = 0; i < waterPos.count; i++) {
      const vx = waterPos.getX(i);
      const vz = waterPos.getZ(i);
      waterPos.setY(i, baseWaterY[i] + getWaveHeight(vx, vz, t));
    }
    waterPos.needsUpdate = true;

    // Animate sunlit water shimmers
    for (let i = 0; i < shimmers.length; i++) {
      const s = shimmers[i];
      const pulse = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
      s.mesh.material.opacity = 0.14 + pulse * 0.44;
      s.mesh.position.x = s.baseX + Math.sin(t * 0.8 + s.phase) * 0.4;
    }

    // Drift tropical clouds overhead
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.mesh.position.x = c.baseX + t * c.speed;
      c.mesh.position.y = c.baseY + Math.sin(t * 0.4 + c.phase) * 0.25;
    }

    // Gently sway riverside palm trees in the breeze
    for (let i = 0; i < swayingTrees.length; i++) {
      const st = swayingTrees[i];
      st.container.rotation.z = Math.sin(t * 1.15 + st.phase) * st.amp;
      st.container.rotation.x = Math.cos(t * 0.9 + st.phase) * (st.amp * 0.7);
    }

    // Bob lily pads gently with water
    for (let i = 0; i < lilyPads.length; i++) {
      const lp = lilyPads[i];
      const wh = getWaveHeight(lp.baseX, lp.baseZ, t);
      lp.mesh.position.y = 0.04 + wh * 0.65;
      lp.mesh.rotation.z = Math.sin(t * 1.4 + lp.phase) * 0.05;
      lp.mesh.rotation.x = Math.cos(t * 1.1 + lp.phase) * 0.04;
    }

    // Ambient concentric ripples
    for (let i = 0; i < ambientRipples.length; i++) {
      const r = ambientRipples[i];
      const p = (t * 0.35 + r.phase) % 1;
      const s = 0.5 + p * 4.0;
      r.mesh.scale.set(s, 1, s);
      r.mat.opacity = (1 - p) * 0.34;
    }

    // 1. Lead Capybara: Smooth deep-water forward glide (+Z) with articulated paddling
    leadCapy.update(localTime, dt, 1.1);
    const leadZ = -4.0 + t * 0.88;
    const leadX = Math.sin(t * 0.48) * 0.72;
    const leadVx = Math.cos(t * 0.48) * 0.72 * 0.48;
    const leadWave = getWaveHeight(leadX, leadZ, t);
    leadCapy.group.position.set(
      leadX,
      leadCapyBaseY + leadWave * 0.4 + Math.sin(t * 1.7) * 0.035,
      leadZ
    );
    leadCapy.group.rotation.y = Math.atan2(leadVx, 0.88) * 0.75;
    leadCapy.group.rotation.z = Math.sin(t * 1.4) * 0.025 - leadVx * 0.06;
    leadCapy.group.rotation.x = Math.cos(t * 1.7) * 0.022;
    updateWakePool(leadCapyWake, leadX, leadZ - 0.15, t, 0.65, 3.3);

    // 2. Companion Capybara: Smooth deep-water glide alongside/behind with articulated paddling
    secondCapy.update(localTime, dt, 1.1);
    const secZ = -6.2 + t * 0.85;
    const secX = -2.2 + Math.cos(t * 0.44 + 0.7) * 0.65;
    const secVx = -Math.sin(t * 0.44 + 0.7) * 0.65 * 0.44;
    const secWave = getWaveHeight(secX, secZ, t);
    secondCapy.group.position.set(
      secX,
      secondCapyBaseY + secWave * 0.4 + Math.sin(t * 1.85 + 1.1) * 0.035,
      secZ
    );
    secondCapy.group.rotation.y = 0.06 + Math.atan2(secVx, 0.85) * 0.75;
    secondCapy.group.rotation.z = Math.sin(t * 1.5 + 1.0) * 0.022 - secVx * 0.06;
    secondCapy.group.rotation.x = Math.cos(t * 1.85 + 1.1) * 0.02;
    updateWakePool(secondCapyWake, secX, secZ - 0.12, t, 0.7, 2.6);

    // Update 3D water splash droplets rising & arching around both swimming capybaras
    const posArr = splashGeo.attributes.position.array;
    for (let i = 0; i < SPLASH_COUNT; i++) {
      const sd = splashSeeds[i];
      const p = (t * sd.speed + sd.phase) % 1;
      const anchorX = sd.owner === 0 ? leadX : secX;
      const anchorZ = sd.owner === 0 ? leadZ : secZ;
      const spread = sd.radius * (0.45 + p * 0.95);
      const px = anchorX + Math.cos(sd.angle + t * 0.4) * spread;
      const pz = anchorZ + Math.sin(sd.angle) * (spread * 0.7) - p * sd.driftZ;
      // Parabolic arc rising from waterline and falling back
      const py = 0.04 + Math.sin(p * Math.PI) * sd.peakHeight;
      posArr[i * 3] = px;
      posArr[i * 3 + 1] = py;
      posArr[i * 3 + 2] = pz;
    }
    splashGeo.attributes.position.needsUpdate = true;

    // 3. River Otter: Lively playful S-curve alongside
    const otterZ = -2.4 + t * 0.98;
    const otterX = 2.7 + Math.sin(t * 1.25) * 0.78;
    const otterVx = Math.cos(t * 1.25) * 0.78 * 1.25;
    otter.container.position.set(
      otterX,
      otterBaseY + Math.sin(t * 3.8) * 0.08,
      otterZ
    );
    otter.container.rotation.y = Math.atan2(otterVx, 0.98) * 0.65;
    otter.container.rotation.x = Math.cos(t * 3.8) * 0.07;
    otter.container.rotation.z = -otterVx * 0.09;
    updateWakePool(otterWake, otterX, otterZ - 0.1, t, 0.78, 2.2);

    // 4. Aquatic Turtle: Steady swim near right lily pads
    const turtleZ = 1.4 + t * 0.42;
    const turtleX = 3.5 - Math.sin(t * 0.42) * 0.55;
    turtle.container.position.set(
      turtleX,
      turtleBaseY + Math.sin(t * 2.2 + 0.5) * 0.035,
      turtleZ
    );
    turtle.container.rotation.y = 0.22 - Math.cos(t * 0.42) * 0.14;
    updateWakePool(turtleWake, turtleX, turtleZ, t, 0.48, 1.6);

    // 5. Rigged Swimming Fish darting & weaving around the capybaras
    for (let i = 0; i < swimmingFish.length; i++) {
      const { model, spec } = swimmingFish[i];
      const ang = t * spec.speed + spec.phase;
      const fx = leadX + spec.offsetX + Math.sin(ang) * spec.radiusX;
      const fz = leadZ + spec.offsetZ + Math.cos(ang * 0.85) * spec.radiusZ;
      const dvx = Math.cos(ang) * spec.radiusX * spec.speed;
      const dvz = 0.92 - Math.sin(ang * 0.85) * spec.radiusZ * spec.speed * 0.85;
      const fy = spec.depth + Math.sin(t * 3.2 + spec.phase) * 0.06;

      model.container.position.set(fx, fy, fz);
      model.container.rotation.y = Math.atan2(dvx, dvz);
      model.container.rotation.z = -Math.sin(ang) * 0.18;
      model.container.rotation.x = Math.cos(t * 3.2 + spec.phase) * 0.08;
    }

    // 6. Animated Flamingos flying low over the river channel
    for (let i = 0; i < flyingFlamingos.length; i++) {
      const { model, spec } = flyingFlamingos[i];
      const fx = spec.startX + t * spec.velX + Math.sin(t * 0.55 + spec.phase) * 1.1;
      const fz = leadZ + spec.startZ + t * spec.velZ;
      const fy = spec.baseY + Math.sin(t * 2.1 + spec.phase) * 0.28;
      const dvx = spec.velX + Math.cos(t * 0.55 + spec.phase) * 1.1 * 0.55;
      const dvz = 0.92 + spec.velZ;

      model.container.position.set(fx, fy, fz);
      model.container.rotation.y = Math.atan2(dvx, dvz);
      model.container.rotation.z = -Math.cos(t * 0.55 + spec.phase) * 0.14;
    }

    // Steady, cinematic low-angle 3/4 tracking shot gliding over the emerald river
    if (camera) {
      const camOffsetX = 3.55 - progress * 1.15;
      const camOffsetY = 1.42 + Math.sin(t * 0.35) * 0.06;
      const camOffsetZ = 5.05 - progress * 0.75;

      camera.position.set(
        leadX * 0.45 + camOffsetX,
        camOffsetY,
        leadZ + camOffsetZ
      );
      camera.lookAt(leadX * 0.6 - 0.3, 0.34, leadZ - 0.45);
    }
  }

  return {
    id: 'scene2',
    title: 'Bậc Thầy Bơi Lội',
    subtitle:
      'Nhờ đôi chân có màng và đôi mắt nằm cao trên đầu, đàn capybara bơi lội uyển chuyển giữa làn nước ngọc bích mát lành.',
    callout: {
      heading: 'Bơi Lội Điêu Luyện',
      sublabel: 'Dòng Sông Pantanal',
      metric: '5 phút',
      fact: 'Capybara có thể lặn dưới nước tới năm phút để giải nhiệt hoặc tránh kẻ săn mồi.',
    },
    atmosphere: 'bubbles',
    skyColor: 0x5ca4b8,
    fogColor: 0x4b8e9e,
    fogDensity: 0.012,
    group,
    update,
  };
}
