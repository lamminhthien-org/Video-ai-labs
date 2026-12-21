import { loadGLBModel } from '../engine/model_loader.js';

export function createScene(THREE, { raster2d }) {
  const group = new THREE.Group();
  const animatedModels = [];

  // ── Lighting: sun-dappled warm key + crisp rim light ──────────────────────
  const hemiLight = new THREE.HemisphereLight(0xd9f7e8, 0x3b593c, 1.05);
  group.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff1cc, 2.45);
  keyLight.position.set(7.5, 11.5, 8.0);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 40;
  keyLight.shadow.camera.left = -15;
  keyLight.shadow.camera.right = 15;
  keyLight.shadow.camera.top = 15;
  keyLight.shadow.camera.bottom = -15;
  keyLight.shadow.bias = -0.0005;
  group.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffe09c, 1.5);
  rimLight.position.set(-6.5, 5.8, -7.2);
  group.add(rimLight);

  const fillLight = new THREE.PointLight(0x9be8c8, 0.72, 18);
  fillLight.position.set(3.5, 2.4, 4.5);
  group.add(fillLight);

  // ── Mossy Meadow Terrain ──────────────────────────────────────────────────
  const grassTex = raster2d.createGrassTexture(THREE);
  grassTex.wrapS = THREE.RepeatWrapping;
  grassTex.wrapT = THREE.RepeatWrapping;
  grassTex.repeat.set(9, 9);

  const groundGeo = new THREE.PlaneGeometry(54, 54, 64, 64);
  const posAttr = groundGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const distCenter = Math.hypot(x, y);
    const mound = Math.sin(x * 0.22) * Math.cos(y * 0.2) * 0.26;
    const streamDip = Math.exp(-Math.pow((x - 5.4 - Math.sin(y * 0.18) * 1.35) / 2.6, 2)) * -0.55;
    const blend = THREE.MathUtils.smoothstep(distCenter, 2.4, 6.2);
    posAttr.setZ(i, mound * blend + streamDip);
  }
  groundGeo.computeVertexNormals();

  const groundMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    color: 0x8fc778,
    roughness: 0.92,
    metalness: 0.02,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Soft mossy pad under the hero capybara
  const mossPadGeo = new THREE.CylinderGeometry(2.35, 2.75, 0.08, 28);
  const mossPadMat = new THREE.MeshStandardMaterial({
    color: 0x5c914b,
    roughness: 0.95,
  });
  const mossPad = new THREE.Mesh(mossPadGeo, mossPadMat);
  mossPad.position.set(0, 0.01, 0);
  mossPad.receiveShadow = true;
  group.add(mossPad);

  // ── Sparkling Stream Water ────────────────────────────────────────────────
  const streamGeo = new THREE.PlaneGeometry(6.8, 50, 16, 48);
  const streamMat = new THREE.MeshStandardMaterial({
    color: 0x3ba396,
    emissive: 0x103c38,
    emissiveIntensity: 0.28,
    roughness: 0.16,
    metalness: 0.25,
    transparent: true,
    opacity: 0.87,
  });
  const stream = new THREE.Mesh(streamGeo, streamMat);
  stream.rotation.x = -Math.PI / 2;
  stream.position.set(5.5, -0.18, 0);
  stream.receiveShadow = true;
  group.add(stream);

  // Sun-dappled water glints & flowing sparkles along the stream
  const glintGroup = new THREE.Group();
  const glintGeo = new THREE.CircleGeometry(0.18, 12);
  const glints = [];
  for (let i = 0; i < 20; i++) {
    const gMat = new THREE.MeshBasicMaterial({
      color: i % 3 === 0 ? 0xfffbe0 : 0xe6fff5,
      transparent: true,
      opacity: 0.35,
    });
    const g = new THREE.Mesh(glintGeo, gMat);
    g.rotation.x = -Math.PI / 2;
    const zPos = -13 + i * 1.35;
    const xPos = 4.25 + Math.sin(i * 1.9) * 1.25;
    g.position.set(xPos, -0.155, zPos);
    g.scale.set(1.9, 0.45, 1);
    glintGroup.add(g);
    glints.push({ mesh: g, phase: i * 0.67, baseX: xPos, baseZ: zPos, speed: 0.5 + (i % 4) * 0.18 });
  }
  group.add(glintGroup);

  // ── Smooth River Stones ───────────────────────────────────────────────────
  const stoneGeo = new THREE.DodecahedronGeometry(0.45, 2);
  const stonePalette = [0x8b908d, 0x767c78, 0x9fa39c, 0x676d68];
  const stoneConfigs = [
    { x: 2.6, z: 1.5, sx: 1.2, sy: 0.48, sz: 0.95, ry: 0.4 },
    { x: 3.1, z: 0.6, sx: 0.85, sy: 0.38, sz: 0.7, ry: 1.1 },
    { x: 3.3, z: -1.4, sx: 1.35, sy: 0.52, sz: 1.05, ry: 2.0 },
    { x: 2.8, z: -2.4, sx: 0.75, sy: 0.35, sz: 0.68, ry: 0.8 },
    { x: 3.7, z: 2.8, sx: 1.1, sy: 0.44, sz: 0.85, ry: 2.6 },
    { x: -1.9, z: 2.3, sx: 0.95, sy: 0.4, sz: 0.8, ry: 1.5 },
    { x: -4.1, z: -0.4, sx: 1.25, sy: 0.48, sz: 1.0, ry: 0.3 },
    { x: 1.5, z: -3.2, sx: 0.9, sy: 0.36, sz: 0.75, ry: 1.9 },
  ];
  stoneConfigs.forEach((s, idx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: stonePalette[idx % stonePalette.length],
      roughness: 0.72,
      metalness: 0.05,
    });
    const stone = new THREE.Mesh(stoneGeo, mat);
    stone.position.set(s.x, 0.06, s.z);
    stone.scale.set(s.sx, s.sy, s.sz);
    stone.rotation.y = s.ry;
    stone.castShadow = true;
    stone.receiveShadow = true;
    group.add(stone);
  });

  // ── Swaying Grass Tufts ───────────────────────────────────────────────────
  const bladeGeo = new THREE.ConeGeometry(0.032, 0.42, 4);
  bladeGeo.translate(0, 0.21, 0);
  const grassBladeColors = [0x4c8d3c, 0x5ca346, 0x3e7a34, 0x6db350];
  const grassTufts = [];
  const tuftCoords = [
    { x: -2.2, z: 1.4 }, { x: 2.1, z: 1.2 }, { x: -3.2, z: -0.8 },
    { x: -1.5, z: -2.5 }, { x: 1.9, z: -2.1 }, { x: 3.0, z: -0.2 },
    { x: -4.6, z: 1.1 }, { x: -0.4, z: 2.6 }, { x: 2.5, z: 2.4 },
    { x: -3.5, z: -3.8 }, { x: 0.6, z: -4.0 }, { x: -5.4, z: -2.6 },
    { x: 3.2, z: -3.6 }, { x: -2.6, z: 3.2 }, { x: 1.1, z: 3.3 },
    { x: -6.2, z: -4.4 }, { x: -2.1, z: -5.2 }, { x: 2.8, z: -5.0 },
  ];

  tuftCoords.forEach((coord, tIdx) => {
    const tuft = new THREE.Group();
    tuft.position.set(coord.x, 0, coord.z);
    const bladeCount = 5;
    const mat = new THREE.MeshStandardMaterial({
      color: grassBladeColors[tIdx % grassBladeColors.length],
      roughness: 0.85,
    });
    for (let b = 0; b < bladeCount; b++) {
      const blade = new THREE.Mesh(bladeGeo, mat);
      const angle = (b / bladeCount) * Math.PI * 2 + tIdx * 0.5;
      blade.rotation.y = angle;
      blade.rotation.z = 0.14 + (b % 3) * 0.08;
      const s = 0.72 + ((tIdx + b) % 4) * 0.2;
      blade.scale.set(1, s, 1);
      tuft.add(blade);
    }
    group.add(tuft);
    grassTufts.push({ node: tuft, phase: tIdx * 0.85 });
  });

  // ── Swaying Wildflowers ───────────────────────────────────────────────────
  const stemGeo = new THREE.CylinderGeometry(0.015, 0.022, 0.34, 5);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x457d3b, roughness: 0.85 });
  const petalGeo = new THREE.SphereGeometry(0.07, 7, 6);
  const flowerColors = [0xffe066, 0xff9f68, 0xf7f4ea, 0xd4a5ff, 0xff7b89, 0x80e5ff];
  const flowerClusters = [
    { x: -1.4, z: 1.9 },
    { x: 1.8, z: 1.8 },
    { x: -2.6, z: 0.8 },
    { x: -3.6, z: -2.6 },
    { x: 1.2, z: -2.3 },
    { x: 2.5, z: -0.7 },
    { x: -0.8, z: -2.8 },
    { x: -4.2, z: 1.6 },
    { x: 2.1, z: 3.1 },
    { x: -2.9, z: -4.1 },
    { x: 0.4, z: 2.8 },
  ];

  const wildflowers = [];
  flowerClusters.forEach((cluster, cIdx) => {
    for (let f = 0; f < 4; f++) {
      const angle = (f / 4) * Math.PI * 2 + cIdx * 0.7;
      const rad = 0.14 + (f % 2) * 0.16;
      const flowerNode = new THREE.Group();
      flowerNode.position.set(
        cluster.x + Math.cos(angle) * rad,
        0,
        cluster.z + Math.sin(angle) * rad
      );

      const stem = new THREE.Mesh(stemGeo, stemMat);
      const hScale = 0.82 + ((cIdx + f) % 3) * 0.25;
      stem.scale.y = hScale;
      stem.position.y = 0.17 * hScale;
      flowerNode.add(stem);

      const bloomMat = new THREE.MeshStandardMaterial({
        color: flowerColors[(cIdx + f) % flowerColors.length],
        roughness: 0.5,
      });
      const bloom = new THREE.Mesh(petalGeo, bloomMat);
      bloom.scale.set(1.15, 0.62, 1.15);
      bloom.position.y = 0.35 * hScale;
      flowerNode.add(bloom);

      group.add(flowerNode);
      wildflowers.push({ node: flowerNode, phase: cIdx * 1.1 + f * 0.5 });
    }
  });

  // ── Fluttering 3D Colorful Butterflies ────────────────────────────────────
  const wingGeo = new THREE.PlaneGeometry(0.16, 0.12);
  wingGeo.translate(0.08, 0, 0);
  const butterflyColors = [0xffcf40, 0xff7eb6, 0x5ce1e6, 0xff9f43, 0xc77dff, 0x9ef01a];
  const butterflies = [];

  for (let i = 0; i < 7; i++) {
    const bGroup = new THREE.Group();
    const wMat = new THREE.MeshBasicMaterial({
      color: butterflyColors[i % butterflyColors.length],
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    });

    const leftWing = new THREE.Mesh(wingGeo, wMat);
    const rightWing = new THREE.Mesh(wingGeo, wMat);
    rightWing.rotation.y = Math.PI;
    bGroup.add(leftWing, rightWing);

    const bodyGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.1, 4);
    bodyGeo.rotateX(Math.PI / 2);
    const body = new THREE.Mesh(bodyGeo, new THREE.MeshBasicMaterial({ color: 0x2b241d }));
    bGroup.add(body);

    const scale = 0.78 + (i % 3) * 0.2;
    bGroup.scale.setScalar(scale);
    group.add(bGroup);

    butterflies.push({
      group: bGroup,
      leftWing,
      rightWing,
      centerX: (i % 2 === 0 ? -1.4 : 1.5) + Math.sin(i * 2.1) * 1.3,
      centerZ: -0.6 + Math.cos(i * 1.7) * 2.0,
      baseY: 0.85 + (i % 4) * 0.35,
      rx: 1.0 + (i % 3) * 0.45,
      rz: 0.9 + ((i + 1) % 3) * 0.4,
      speed: 0.75 + (i % 4) * 0.22,
      flapSpeed: 16 + (i % 3) * 3.5,
      phase: i * 1.35,
    });
  }

  // ── Sunbeams Filtering Through the Canopy ─────────────────────────────────
  const sunbeams = [];
  const beamConfigs = [
    { x: -1.8, y: 5.5, z: -2.2, rTop: 0.55, rBot: 2.3, h: 12.5, rotZ: -0.32, rotX: 0.18, opacity: 0.085 },
    { x: 1.2, y: 5.8, z: -0.5, rTop: 0.48, rBot: 2.1, h: 12.0, rotZ: -0.34, rotX: 0.15, opacity: 0.095 },
    { x: 3.4, y: 5.2, z: -3.6, rTop: 0.6, rBot: 2.5, h: 13.0, rotZ: -0.3, rotX: 0.2, opacity: 0.07 },
    { x: -4.2, y: 5.6, z: -5.0, rTop: 0.65, rBot: 2.6, h: 13.5, rotZ: -0.33, rotX: 0.16, opacity: 0.075 },
  ];

  beamConfigs.forEach((cfg, idx) => {
    const beamGeo = new THREE.CylinderGeometry(cfg.rTop, cfg.rBot, cfg.h, 16, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfff4c2,
      transparent: true,
      opacity: cfg.opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(cfg.x, cfg.y, cfg.z);
    beam.rotation.z = cfg.rotZ;
    beam.rotation.x = cfg.rotX;
    group.add(beam);
    sunbeams.push({ mesh: beam, baseOpacity: cfg.opacity, phase: idx * 1.4, baseX: cfg.x });
  });

  // ── Drifting Soft 3D Clouds ───────────────────────────────────────────────
  const cloudPuffGeo = new THREE.SphereGeometry(1.0, 10, 8);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xfffaf0,
    roughness: 1.0,
    metalness: 0.0,
    transparent: true,
    opacity: 0.86,
  });
  const clouds = [];
  const cloudConfigs = [
    { x: -12, y: 12.5, z: -22, scale: 1.6, speed: 0.32 },
    { x: 4, y: 13.8, z: -26, scale: 2.1, speed: 0.25 },
    { x: 16, y: 11.8, z: -20, scale: 1.45, speed: 0.38 },
    { x: -20, y: 14.2, z: -28, scale: 1.9, speed: 0.28 },
  ];

  cloudConfigs.forEach((cfg, cIdx) => {
    const cloud = new THREE.Group();
    const offsets = [
      { x: 0, y: 0, z: 0, sx: 1.5, sy: 0.72, sz: 0.95 },
      { x: -1.1, y: -0.15, z: 0.2, sx: 1.05, sy: 0.62, sz: 0.85 },
      { x: 1.15, y: -0.1, z: -0.15, sx: 1.15, sy: 0.65, sz: 0.88 },
      { x: 0.3, y: 0.35, z: 0.1, sx: 0.95, sy: 0.6, sz: 0.8 },
    ];
    offsets.forEach((o) => {
      const puff = new THREE.Mesh(cloudPuffGeo, cloudMat);
      puff.position.set(o.x, o.y, o.z);
      puff.scale.set(o.sx, o.sy, o.sz);
      cloud.add(puff);
    });
    cloud.position.set(cfg.x, cfg.y, cfg.z);
    cloud.scale.setScalar(cfg.scale);
    group.add(cloud);
    clouds.push({ node: cloud, baseX: cfg.x, speed: cfg.speed, phase: cIdx * 1.6 });
  });

  // ── Background Swaying Tropical Palm Trees ────────────────────────────────
  const palmPlacements = [
    { x: -7.5, z: -7.2, size: 6.8, ry: 0.4 },
    { x: -2.2, z: -9.5, size: 7.4, ry: 1.7 },
    { x: 3.6, z: -8.6, size: 6.4, ry: 2.5 },
    { x: 9.2, z: -6.4, size: 7.1, ry: 0.9 },
    { x: -9.6, z: -2.0, size: 6.2, ry: 2.1 },
    { x: 10.5, z: 1.8, size: 6.6, ry: 1.2 },
    { x: -6.4, z: -13.0, size: 8.0, ry: 3.0 },
    { x: 6.2, z: -12.5, size: 7.6, ry: 0.2 },
  ];
  const palmNodes = [];

  palmPlacements.forEach((p, idx) => {
    const palm = loadGLBModel('./assets/models/tree.glb', {
      targetSize: p.size,
      groundToZero: true,
      rotationY: p.ry,
    });
    palm.container.position.set(p.x, 0, p.z);
    group.add(palm.container);
    animatedModels.push(palm);
    palmNodes.push({ container: palm.container, phase: idx * 0.9 });
  });

  // ── Hero Capybara (Center Foreground, Expressive & Alive) ─────────────────
  const heroBaseRotY = 0.48;
  const heroCapybara = loadGLBModel('./assets/models/capybara.glb', {
    targetSize: 2.5,
    groundToZero: true,
    rotationY: heroBaseRotY,
    roughnessOverride: 0.85,
  });
  heroCapybara.container.position.set(0, 0.04, 0);
  group.add(heroCapybara.container);
  animatedModels.push(heroCapybara);

  // ── Second Capybara: Waddling/Walking Playfully Around the Meadow ─────────
  const companionCapybara = loadGLBModel('./assets/models/capybara.glb', {
    targetSize: 1.6,
    groundToZero: true,
    rotationY: 1.15,
    roughnessOverride: 0.86,
  });
  companionCapybara.container.position.set(-2.9, 0.02, -1.6);
  group.add(companionCapybara.container);
  animatedModels.push(companionCapybara);

  // ── Parrot 1: Swooping In & Hovering/Perching Above Hero Capybara's Back ──
  const perchParrot = loadGLBModel('./assets/models/parrot.glb', {
    targetSize: 0.85,
    groundToZero: false,
    preferredClip: 'parrot_A_',
    timeScale: 0.9,
  });
  perchParrot.container.position.set(2.4, 2.8, -1.8);
  group.add(perchParrot.container);
  animatedModels.push(perchParrot);

  // ── Parrot 2: Circling Playfully in the Sunlit Clearing ───────────────────
  const circlingParrotA = loadGLBModel('./assets/models/parrot.glb', {
    targetSize: 0.85,
    groundToZero: false,
    preferredClip: 'parrot_A_',
    timeScale: 1.1,
  });
  circlingParrotA.container.position.set(3.4, 3.0, -1.2);
  group.add(circlingParrotA.container);
  animatedModels.push(circlingParrotA);

  // ── Parrot 3: Second Playful Circling Parrot ──────────────────────────────
  const circlingParrotB = loadGLBModel('./assets/models/parrot.glb', {
    targetSize: 0.85,
    groundToZero: false,
    preferredClip: 'parrot_A_',
    timeScale: 1.18,
  });
  circlingParrotB.container.position.set(-3.6, 3.6, -2.4);
  group.add(circlingParrotB.container);
  animatedModels.push(circlingParrotB);

  // ── Rigged Marsh Deer Grazing Peacefully in the Background Meadow ─────────
  const marshDeer = loadGLBModel('./assets/models/deer_animated.glb', {
    targetSize: 2.4,
    groundToZero: true,
    preferredClip: 'Eating',
    rotationY: 0.72,
    timeScale: 0.95,
  });
  marshDeer.container.position.set(-4.9, 0.04, -5.6);
  group.add(marshDeer.container);
  animatedModels.push(marshDeer);

  // ── 2 Animated Storks Gliding Overhead ────────────────────────────────────
  const storkA = loadGLBModel('./assets/models/bird.glb', {
    targetSize: 1.85,
    groundToZero: false,
    preferredClip: 'storkFly_B_',
    timeScale: 0.82,
  });
  storkA.container.position.set(-5.0, 6.2, -10.0);
  group.add(storkA.container);
  animatedModels.push(storkA);

  const storkB = loadGLBModel('./assets/models/bird.glb', {
    targetSize: 1.65,
    groundToZero: false,
    preferredClip: 'storkFly_B_',
    timeScale: 0.76,
  });
  storkB.container.position.set(6.5, 7.3, -12.5);
  group.add(storkB.container);
  animatedModels.push(storkB);

  // ── Update Loop ───────────────────────────────────────────────────────────
  const lookTarget = new THREE.Vector3(0, 0.92, -0.05);

  function getCompanionPos(t) {
    // Playful meandering oval loop around the left-back meadow clearing
    const angle = t * 0.42 + 0.5;
    const x = -3.1 + Math.cos(angle) * 1.45 + Math.sin(angle * 2) * 0.35;
    const z = -1.6 + Math.sin(angle) * 1.85;
    return { x, z };
  }

  function update(localTime, duration, camera, delta) {
    const dt = Math.min(delta || 0.016, 0.1);
    for (let i = 0; i < animatedModels.length; i++) {
      animatedModels[i].update(dt);
    }

    const progress = duration > 0 ? THREE.MathUtils.clamp(localTime / duration, 0, 1) : 0;

    // 1. Hero Capybara: lively chewing/nodding, curious head-turns, breathing squash-stretch
    const breath = Math.sin(localTime * 1.65);
    const chewPulse = Math.sin(localTime * 4.8) * 0.5 + 0.5;
    const chewCycle = Math.max(0, Math.sin(localTime * 0.9)) * chewPulse;
    heroCapybara.container.scale.set(
      1 + breath * 0.022 - chewCycle * 0.012,
      1 - breath * 0.014 + chewCycle * 0.028,
      1 + breath * 0.022
    );
    // Curious head-turns left & right + gentle chewing nod + soft sway
    const headTurn =
      Math.sin(localTime * 0.65) * 0.24 + Math.sin(localTime * 1.35 + 0.8) * 0.09;
    heroCapybara.container.rotation.y = heroBaseRotY + headTurn;
    heroCapybara.container.rotation.x =
      Math.sin(localTime * 2.1) * 0.028 + chewCycle * 0.045;
    heroCapybara.container.rotation.z = Math.sin(localTime * 0.85) * 0.025;
    heroCapybara.container.position.y = 0.04 + chewCycle * 0.015;

    // 2. Companion Capybara: playful waddling/walking around the meadow
    const compPos = getCompanionPos(localTime);
    const compNext = getCompanionPos(localTime + 0.08);
    const waddlePhase = localTime * 7.2;
    const stepBounce = Math.abs(Math.sin(waddlePhase));
    companionCapybara.container.position.set(
      compPos.x,
      0.02 + stepBounce * 0.085,
      compPos.z
    );
    companionCapybara.container.rotation.y = Math.atan2(
      compNext.x - compPos.x,
      compNext.z - compPos.z
    );
    companionCapybara.container.rotation.z = Math.sin(waddlePhase) * 0.095;
    companionCapybara.container.rotation.x = Math.cos(waddlePhase * 2) * 0.04;
    companionCapybara.container.scale.set(
      1 + stepBounce * 0.03,
      1 - stepBounce * 0.035 + 0.02,
      1 + stepBounce * 0.025
    );

    // 3. Parrot 1: swoops in gracefully during first 2.4s, then hovers/perches above hero's back
    const swoopT = THREE.MathUtils.smoothstep(localTime, 0.0, 2.4);
    const hoverX = -0.05 + Math.sin(localTime * 1.05) * 0.18;
    const hoverY = 1.48 + Math.sin(localTime * 2.6) * 0.11;
    const hoverZ = -0.04 + Math.cos(localTime * 1.2) * 0.14;
    const startX = 2.6;
    const startY = 3.1;
    const startZ = -2.0;
    const arcLift = Math.sin(swoopT * Math.PI) * 0.55;
    perchParrot.container.position.set(
      THREE.MathUtils.lerp(startX, hoverX, swoopT),
      THREE.MathUtils.lerp(startY, hoverY, swoopT) + arcLift,
      THREE.MathUtils.lerp(startZ, hoverZ, swoopT)
    );
    const perchTargetRotY = 0.55 + Math.sin(localTime * 0.9) * 0.38;
    perchParrot.container.rotation.y = THREE.MathUtils.lerp(-2.3, perchTargetRotY, swoopT);
    perchParrot.container.rotation.z =
      Math.sin(localTime * 2.2) * 0.09 + (1 - swoopT) * 0.28;

    // 4. Parrot 2: playful circular flight in sunlit clearing
    const orbitAngleA = localTime * 0.62 + 0.6;
    const p2X = Math.cos(orbitAngleA) * 4.1 + 0.4;
    const p2Z = Math.sin(orbitAngleA) * 3.1 - 0.8;
    const p2Y = 2.95 + Math.sin(localTime * 1.7) * 0.42;
    const nextA = orbitAngleA + 0.05;
    const p2NextX = Math.cos(nextA) * 4.1 + 0.4;
    const p2NextZ = Math.sin(nextA) * 3.1 - 0.8;
    circlingParrotA.container.position.set(p2X, p2Y, p2Z);
    circlingParrotA.container.rotation.y = Math.atan2(p2NextX - p2X, p2NextZ - p2Z);
    circlingParrotA.container.rotation.z = 0.26 + Math.sin(localTime * 1.7) * 0.08;

    // 5. Parrot 3: counter-phased playful figure-8 swoop
    const orbitAngleB = -localTime * 0.54 + 2.4;
    const p3X = Math.cos(orbitAngleB) * 4.8 - 0.6;
    const p3Z = Math.sin(orbitAngleB * 2) * 2.2 - 2.6;
    const p3Y = 3.55 + Math.cos(localTime * 1.5 + 1.1) * 0.48;
    const nextB = orbitAngleB - 0.05;
    const p3NextX = Math.cos(nextB) * 4.8 - 0.6;
    const p3NextZ = Math.sin(nextB * 2) * 2.2 - 2.6;
    circlingParrotB.container.position.set(p3X, p3Y, p3Z);
    circlingParrotB.container.rotation.y = Math.atan2(p3NextX - p3X, p3NextZ - p3Z);
    circlingParrotB.container.rotation.z = -0.22 + Math.cos(localTime * 1.5) * 0.08;

    // 6. Marsh Deer: subtle breathing & gentle ear/body shift while grazing
    const deerBreath = Math.sin(localTime * 1.2 + 0.5);
    marshDeer.container.scale.set(
      1 + deerBreath * 0.012,
      1 + deerBreath * 0.016,
      1 + deerBreath * 0.012
    );
    marshDeer.container.rotation.y = 0.72 + Math.sin(localTime * 0.35) * 0.08;

    // 7. 2 Storks gliding overhead in staggered thermal arcs
    const storkAngleA = localTime * 0.24 + 2.1;
    const sAX = Math.cos(storkAngleA) * 11.5;
    const sAZ = -10.8 + Math.sin(storkAngleA) * 5.8;
    const sAY = 6.2 + Math.sin(localTime * 0.75) * 0.45;
    const sANextX = Math.cos(storkAngleA + 0.04) * 11.5;
    const sANextZ = -10.8 + Math.sin(storkAngleA + 0.04) * 5.8;
    storkA.container.position.set(sAX, sAY, sAZ);
    storkA.container.rotation.y = Math.atan2(sANextX - sAX, sANextZ - sAZ);
    storkA.container.rotation.z = 0.14;

    const storkAngleB = -localTime * 0.2 + 0.4;
    const sBX = Math.cos(storkAngleB) * 13.0 + 1.5;
    const sBZ = -13.5 + Math.sin(storkAngleB) * 6.2;
    const sBY = 7.5 + Math.cos(localTime * 0.65) * 0.5;
    const sBNextX = Math.cos(storkAngleB - 0.04) * 13.0 + 1.5;
    const sBNextZ = -13.5 + Math.sin(storkAngleB - 0.04) * 6.2;
    storkB.container.position.set(sBX, sBY, sBZ);
    storkB.container.rotation.y = Math.atan2(sBNextX - sBX, sBNextZ - sBZ);
    storkB.container.rotation.z = -0.14;

    // 8. Fluttering 3D butterflies
    for (let i = 0; i < butterflies.length; i++) {
      const b = butterflies[i];
      const t = localTime * b.speed + b.phase;
      const bx = b.centerX + Math.sin(t) * b.rx;
      const bz = b.centerZ + Math.sin(t * 2) * b.rz * 0.5;
      const by = b.baseY + Math.sin(t * 2.4) * 0.28;
      const nextT = t + 0.06;
      const nbx = b.centerX + Math.sin(nextT) * b.rx;
      const nbz = b.centerZ + Math.sin(nextT * 2) * b.rz * 0.5;
      b.group.position.set(bx, by, bz);
      b.group.rotation.y = Math.atan2(nbx - bx, nbz - bz);
      const flap = Math.sin(localTime * b.flapSpeed + b.phase) * 0.95;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }

    // 9. Swaying palm trees, grass tufts, wildflowers, sunbeams, stream glints & clouds
    for (let i = 0; i < palmNodes.length; i++) {
      const pn = palmNodes[i];
      pn.container.rotation.z = Math.sin(localTime * 0.9 + pn.phase) * 0.022;
      pn.container.rotation.x = Math.cos(localTime * 0.7 + pn.phase) * 0.014;
    }
    for (let i = 0; i < grassTufts.length; i++) {
      const gt = grassTufts[i];
      gt.node.rotation.z = Math.sin(localTime * 1.9 + gt.phase) * 0.09;
      gt.node.rotation.x = Math.cos(localTime * 1.4 + gt.phase) * 0.04;
    }
    for (let i = 0; i < wildflowers.length; i++) {
      const wf = wildflowers[i];
      wf.node.rotation.z = Math.sin(localTime * 1.8 + wf.phase) * 0.085;
    }
    for (let i = 0; i < sunbeams.length; i++) {
      const sb = sunbeams[i];
      sb.mesh.material.opacity =
        sb.baseOpacity * (0.78 + 0.22 * Math.sin(localTime * 0.9 + sb.phase));
      sb.mesh.position.x = sb.baseX + Math.sin(localTime * 0.4 + sb.phase) * 0.18;
    }
    for (let i = 0; i < glints.length; i++) {
      const gl = glints[i];
      gl.mesh.material.opacity =
        0.16 + (Math.sin(localTime * 2.6 + gl.phase) * 0.5 + 0.5) * 0.34;
      gl.mesh.position.x = gl.baseX + Math.sin(localTime * 0.9 + gl.phase) * 0.1;
      gl.mesh.position.z = ((gl.baseZ + localTime * gl.speed + 13) % 26) - 13;
    }
    for (let i = 0; i < clouds.length; i++) {
      const cl = clouds[i];
      cl.node.position.x = ((cl.baseX + localTime * cl.speed + 26) % 52) - 26;
    }

    // 10. Smooth, lively orbiting 3/4 hero camera
    const camAngle = THREE.MathUtils.lerp(0.68, -0.48, progress) + Math.sin(localTime * 0.35) * 0.05;
    const camRadius = THREE.MathUtils.lerp(4.85, 4.1, Math.sin(progress * Math.PI));
    const camY = 1.85 + Math.sin(localTime * 0.45) * 0.16;
    camera.position.set(
      Math.sin(camAngle) * camRadius,
      camY,
      Math.cos(camAngle) * camRadius
    );
    lookTarget.set(
      THREE.MathUtils.lerp(-0.1, -0.35, progress),
      0.96 + Math.sin(localTime * 0.5) * 0.05,
      -0.12
    );
    camera.lookAt(lookTarget);
  }

  return {
    id: 'scene3',
    title: 'Người Bạn Hiền Hòa',
    subtitle:
      'Được mệnh danh là người bạn hiền hòa nhất tự nhiên, chú capybara thảnh thơi đón những chú chim rực rỡ đậu ngay trên lưng mình.',
    callout: {
      heading: 'Tình Bạn Tự Nhiên',
      sublabel: 'Cộng Sinh Đầm Lầy',
      metric: '100% Chill',
      fact: 'Các loài chim thích đậu trên lưng capybara để bắt côn trùng và quan sát từ trên cao.',
    },
    atmosphere: 'dust',
    skyColor: 0x7cb89b,
    fogColor: 0x6ca388,
    fogDensity: 0.013,
    group,
    update,
  };
}
