import { loadGLBModel } from '../engine/model_loader.js';

export function createScene(THREE, { raster2d } = {}) {
  const group = new THREE.Group();
  const animatedModels = [];
  const swayingReeds = [];
  const swayingTrees = [];
  const floatingPads = [];
  const driftingClouds = [];

  // ---------------------------------------------------------------------------
  // 1. Lighting: Golden-hour sun + soft teal fill + warm rim light
  // ---------------------------------------------------------------------------
  const hemiLight = new THREE.HemisphereLight(0xf6c98e, 0x4c3d2c, 0.85);
  group.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffcf86, 2.7);
  sunLight.position.set(14, 9.5, 8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 45;
  sunLight.shadow.camera.left = -14;
  sunLight.shadow.camera.right = 14;
  sunLight.shadow.camera.top = 12;
  sunLight.shadow.camera.bottom = -12;
  sunLight.shadow.bias = -0.0005;
  group.add(sunLight);

  // Soft teal fill from the river side for crisp shadow separation
  const tealFill = new THREE.DirectionalLight(0x5eb0b0, 0.95);
  tealFill.position.set(-10, 5, 11);
  group.add(tealFill);

  // Warm golden rim light to highlight capybara silhouettes & caiman scales
  const rimLight = new THREE.DirectionalLight(0xffae52, 1.45);
  rimLight.position.set(-4, 4.5, -13);
  group.add(rimLight);

  // Low golden sun disc & atmospheric glow on the horizon
  const sunGroup = new THREE.Group();
  sunGroup.position.set(22, 6.8, -34);
  const sunCore = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xffe9b8, fog: false })
  );
  const sunHalo = new THREE.Mesh(
    new THREE.SphereGeometry(4.4, 24, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffb85c,
      transparent: true,
      opacity: 0.28,
      fog: false,
      depthWrite: false,
    })
  );
  sunGroup.add(sunCore, sunHalo);
  group.add(sunGroup);

  // Drifting warm golden-hour clouds across the Pantanal sky
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffe4be,
    emissive: 0xd98c4a,
    emissiveIntensity: 0.22,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const cloudPuffGeo = new THREE.SphereGeometry(1, 12, 10);
  const cloudSpecs = [
    { x: -18, y: 10.5, z: -26, s: 2.2, speed: 0.42 },
    { x: -4, y: 12.2, z: -30, s: 2.8, speed: 0.34 },
    { x: 12, y: 9.8, z: -24, s: 2.0, speed: 0.48 },
    { x: 24, y: 11.4, z: -29, s: 2.5, speed: 0.38 },
  ];
  for (const cs of cloudSpecs) {
    const cloudGroup = new THREE.Group();
    const puffs = [
      { ox: 0, oy: 0, oz: 0, sx: 1.5, sy: 0.62, sz: 0.9 },
      { ox: -1.1, oy: -0.1, oz: 0.15, sx: 1.05, sy: 0.5, sz: 0.75 },
      { ox: 1.15, oy: -0.08, oz: -0.1, sx: 1.15, sy: 0.52, sz: 0.8 },
      { ox: 0.35, oy: 0.32, oz: 0.05, sx: 0.9, sy: 0.48, sz: 0.7 },
    ];
    for (const pf of puffs) {
      const puff = new THREE.Mesh(cloudPuffGeo, cloudMat);
      puff.scale.set(pf.sx * cs.s, pf.sy * cs.s, pf.sz * cs.s);
      puff.position.set(pf.ox * cs.s, pf.oy * cs.s, pf.oz * cs.s);
      cloudGroup.add(puff);
    }
    cloudGroup.position.set(cs.x, cs.y, cs.z);
    group.add(cloudGroup);
    driftingClouds.push({ mesh: cloudGroup, baseX: cs.x, speed: cs.speed });
  }

  // ---------------------------------------------------------------------------
  // 2. Pantanal Shoreline Terrain (grassy bank -> sandy loam -> muddy shallows)
  // ---------------------------------------------------------------------------
  function getBankHeight(x, z) {
    // Shoreline curves gently across z ≈ 1.4 .. 2.2
    const shoreCurve = 1.65 + Math.sin(x * 0.22) * 0.65 + Math.cos(x * 0.45) * 0.22;
    const distFromShore = shoreCurve - z; // positive = land, negative = water

    let h = 0;
    if (distFromShore > 0) {
      // Gentle rise onto sandy/grassy bank
      h = Math.min(1.65, Math.pow(distFromShore * 0.28, 0.85) * 0.95);
    } else {
      // Shallow riverbed slope
      h = Math.max(-1.1, distFromShore * 0.22);
    }

    // Subtle organic undulations
    h += Math.sin(x * 0.55 + z * 0.35) * 0.06;
    h += Math.cos(x * 0.9 - z * 0.6) * 0.035;
    return h;
  }

  const terrainGeo = new THREE.PlaneGeometry(52, 34, 96, 64);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  const colors = [];
  const colGrass = new THREE.Color(0x5b7038);
  const colDryGrass = new THREE.Color(0x888443);
  const colSand = new THREE.Color(0xc29963);
  const colMud = new THREE.Color(0x5d4a36);
  const colBed = new THREE.Color(0x3a3226);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getBankHeight(x, z);
    posAttr.setY(i, y);

    const n = 0.5 + 0.5 * Math.sin(x * 0.7 + z * 0.8);
    if (y < -0.15) {
      tmpCol.copy(colBed).lerp(colMud, Math.max(0, (y + 0.7) / 0.55));
    } else if (y < 0.18) {
      // Wet muddy waterline
      const t = (y + 0.15) / 0.33;
      tmpCol.copy(colMud).lerp(colSand, t);
    } else if (y < 0.55) {
      // Sandy bank transitioning to grass
      const t = (y - 0.18) / 0.37;
      tmpCol.copy(colSand).lerp(n > 0.5 ? colDryGrass : colGrass, t * 0.85);
    } else {
      // Lush grassy Pantanal bank
      tmpCol.copy(colGrass).lerp(colDryGrass, n * 0.42);
    }

    colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
  }

  terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
  });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  group.add(terrain);

  // Distant low wetland islands across the river for horizon depth
  const islandMat = new THREE.MeshStandardMaterial({
    color: 0x5c623d,
    roughness: 0.95,
    metalness: 0.0,
  });
  const islandSpecs = [
    { x: -16, z: -18, rx: 10, ry: 1.4, rz: 4.5 },
    { x: 4, z: -22, rx: 14, ry: 1.8, rz: 5.5 },
    { x: 20, z: -19, rx: 11, ry: 1.3, rz: 4.2 },
  ];
  for (const isl of islandSpecs) {
    const geo = new THREE.SphereGeometry(1, 20, 12);
    geo.scale(isl.rx, isl.ry, isl.rz);
    const mesh = new THREE.Mesh(geo, islandMat);
    mesh.position.set(isl.x, -0.45, isl.z);
    group.add(mesh);
  }

  // ---------------------------------------------------------------------------
  // 3. Calm Golden-Reflected River Water
  // ---------------------------------------------------------------------------
  const waterGeo = new THREE.PlaneGeometry(58, 32, 64, 40);
  waterGeo.rotateX(-Math.PI / 2);
  const waterBaseY = new Float32Array(waterGeo.attributes.position.count);
  for (let i = 0; i < waterBaseY.length; i++) {
    waterBaseY[i] = waterGeo.attributes.position.getY(i);
  }

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x3b5b55,
    emissive: 0x3a240e,
    emissiveIntensity: 0.35,
    roughness: 0.14,
    metalness: 0.48,
    transparent: true,
    opacity: 0.86,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.set(0, 0.0, 8.5);
  water.receiveShadow = true;
  group.add(water);

  // Shimmering golden sun-reflection ribbon on the water
  const shimmerGeo = new THREE.PlaneGeometry(5.5, 16, 1, 1);
  shimmerGeo.rotateX(-Math.PI / 2);
  const shimmerMat = new THREE.MeshBasicMaterial({
    color: 0xffd28a,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  const shimmer = new THREE.Mesh(shimmerGeo, shimmerMat);
  shimmer.position.set(6.5, 0.03, 7.5);
  shimmer.rotation.y = -0.35;
  group.add(shimmer);

  // ---------------------------------------------------------------------------
  // 4. River Rocks & Flat Basking Rock for the Turtle
  // ---------------------------------------------------------------------------
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x6f685c,
    roughness: 0.88,
    metalness: 0.05,
  });
  const wetRockMat = new THREE.MeshStandardMaterial({
    color: 0x4f4a41,
    roughness: 0.55,
    metalness: 0.12,
  });

  // Flat basking rock for the turtle near the water's edge
  const flatRockGeo = new THREE.CylinderGeometry(0.72, 0.92, 0.32, 10);
  const flatRockPos = flatRockGeo.attributes.position;
  for (let i = 0; i < flatRockPos.count; i++) {
    const vx = flatRockPos.getX(i);
    const vz = flatRockPos.getZ(i);
    const angle = Math.atan2(vz, vx);
    const wobble = 1 + 0.12 * Math.sin(angle * 3) + 0.07 * Math.cos(angle * 5);
    flatRockPos.setX(i, vx * wobble);
    flatRockPos.setZ(i, vz * wobble);
  }
  flatRockGeo.computeVertexNormals();

  const turtleRockPos = { x: 0.65, z: 1.75 };
  const turtleRockY = Math.max(-0.02, getBankHeight(turtleRockPos.x, turtleRockPos.z));
  const flatRock = new THREE.Mesh(flatRockGeo, wetRockMat);
  flatRock.position.set(turtleRockPos.x, turtleRockY + 0.08, turtleRockPos.z);
  flatRock.rotation.y = 0.4;
  flatRock.castShadow = true;
  flatRock.receiveShadow = true;
  group.add(flatRock);

  // Additional river rocks along the shoreline
  const rockSpecs = [
    { x: -5.2, z: 1.5, sx: 0.65, sy: 0.32, sz: 0.5, wet: true },
    { x: -4.6, z: 1.85, sx: 0.35, sy: 0.2, sz: 0.3, wet: true },
    { x: -0.9, z: 1.55, sx: 0.5, sy: 0.24, sz: 0.42, wet: true },
    { x: 1.55, z: 2.05, sx: 0.42, sy: 0.22, sz: 0.36, wet: true },
    { x: 4.9, z: 1.45, sx: 0.72, sy: 0.36, sz: 0.58, wet: false },
    { x: 5.5, z: 1.85, sx: 0.44, sy: 0.24, sz: 0.38, wet: true },
    { x: -2.6, z: -2.2, sx: 0.6, sy: 0.3, sz: 0.52, wet: false },
    { x: 3.8, z: -1.6, sx: 0.55, sy: 0.28, sz: 0.45, wet: false },
  ];
  const baseRockGeo = new THREE.DodecahedronGeometry(1, 1);
  for (const r of rockSpecs) {
    const rock = new THREE.Mesh(baseRockGeo, r.wet ? wetRockMat : rockMat);
    const ry = getBankHeight(r.x, r.z);
    rock.scale.set(r.sx, r.sy, r.sz);
    rock.position.set(r.x, ry + r.sy * 0.35, r.z);
    rock.rotation.set(0.2, r.x * 1.1, 0.15);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
  }

  // ---------------------------------------------------------------------------
  // 5. Swaying Reeds, Cattails & Floating Lily Pads
  // ---------------------------------------------------------------------------
  const reedBladeGeo = new THREE.ConeGeometry(0.035, 1.35, 4);
  reedBladeGeo.translate(0, 0.675, 0);
  const reedMat = new THREE.MeshStandardMaterial({
    color: 0x5f7a3a,
    roughness: 0.85,
  });
  const reedDryMat = new THREE.MeshStandardMaterial({
    color: 0x9b8e48,
    roughness: 0.88,
  });
  const cattailHeadGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.24, 6);
  const cattailMat = new THREE.MeshStandardMaterial({
    color: 0x4d2e1b,
    roughness: 0.9,
  });

  const reedClusters = [
    { x: -6.4, z: 1.6, count: 9, scale: 1.15 },
    { x: -5.0, z: 2.1, count: 7, scale: 0.95 },
    { x: -1.3, z: 2.0, count: 6, scale: 0.85 },
    { x: 0.05, z: 2.35, count: 5, scale: 0.8 },
    { x: 4.5, z: 2.15, count: 8, scale: 1.05 },
    { x: 6.1, z: 1.65, count: 10, scale: 1.2 },
    { x: 7.4, z: 1.9, count: 8, scale: 1.1 },
    { x: -7.5, z: -0.4, count: 7, scale: 1.0 },
  ];

  for (const cl of reedClusters) {
    const clusterGroup = new THREE.Group();
    const baseY = getBankHeight(cl.x, cl.z);
    clusterGroup.position.set(cl.x, Math.min(baseY, 0.05), cl.z);

    for (let i = 0; i < cl.count; i++) {
      const angle = (i / cl.count) * Math.PI * 2 + cl.x;
      const radius = 0.1 + (i % 3) * 0.16;
      const blade = new THREE.Mesh(reedBladeGeo, i % 3 === 0 ? reedDryMat : reedMat);
      const hScale = cl.scale * (0.72 + ((i * 37) % 10) * 0.055);
      blade.scale.set(1, hScale, 1);
      blade.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
      blade.rotation.z = (Math.sin(i * 1.9) * 0.18);
      blade.rotation.x = (Math.cos(i * 2.3) * 0.14);
      blade.castShadow = true;

      if (i % 3 === 1) {
        const head = new THREE.Mesh(cattailHeadGeo, cattailMat);
        head.position.set(0, 1.12, 0);
        blade.add(head);
      }
      clusterGroup.add(blade);
    }

    group.add(clusterGroup);
    swayingReeds.push({
      mesh: clusterGroup,
      phase: cl.x * 0.7 + cl.z * 0.5,
      amp: 0.055 + (cl.scale - 0.8) * 0.04,
    });
  }

  // Floating lily pads on the calm water
  const padGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.025, 14, 1, false, 0.25, Math.PI * 1.85);
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x4b6e35,
    roughness: 0.65,
  });
  const padCoords = [
    { x: -3.2, z: 3.1, s: 1.0 },
    { x: -2.6, z: 3.45, s: 0.75 },
    { x: -0.2, z: 3.25, s: 0.9 },
    { x: 1.8, z: 3.4, s: 1.1 },
    { x: 2.35, z: 3.1, s: 0.7 },
    { x: 4.8, z: 3.3, s: 0.95 },
  ];
  for (const p of padCoords) {
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.scale.set(p.s, 1, p.s);
    pad.position.set(p.x, 0.02, p.z);
    pad.rotation.y = p.x * 1.3;
    pad.receiveShadow = true;
    group.add(pad);
    floatingPads.push({ mesh: pad, baseY: 0.02, phase: p.x * 0.9 + p.z });
  }

  // ---------------------------------------------------------------------------
  // 6. Palm Trees (./assets/models/tree.glb) framing the Pantanal bank
  // ---------------------------------------------------------------------------
  const treeSpecs = [
    { x: -6.8, z: -2.8, size: 7.4, rotY: 0.6 },
    { x: -3.8, z: -5.4, size: 8.2, rotY: 1.9 },
    { x: 0.6, z: -6.2, size: 7.8, rotY: 3.1 },
    { x: 5.4, z: -4.2, size: 8.6, rotY: 4.4 },
    { x: 8.2, z: -2.2, size: 7.0, rotY: 2.3 },
  ];
  for (const t of treeSpecs) {
    const tree = loadGLBModel('./assets/models/tree.glb', {
      targetSize: t.size,
      groundToZero: true,
      rotationY: t.rotY,
    });
    const ty = getBankHeight(t.x, t.z);
    tree.container.position.set(t.x, ty - 0.08, t.z);
    group.add(tree.container);
    animatedModels.push(tree);
    swayingTrees.push({
      container: tree.container,
      phase: t.x * 0.45,
      baseRotZ: (t.x < 0 ? 0.03 : -0.025),
    });
  }

  // ---------------------------------------------------------------------------
  // 7. Wildlife: Active Grazing Capybaras, Sunbathing Caiman, Turtle & Rigged Neighbors
  // ---------------------------------------------------------------------------
  // Adult Capybara (actively stepping & grazing along the sunlit shoreline)
  const capy1 = loadGLBModel('./assets/models/capybara.glb', {
    targetSize: 2.2,
    groundToZero: true,
    rotationY: 0,
  });
  const capy1Start = { x: -4.25, z: -0.55 };
  capy1.container.position.set(capy1Start.x, getBankHeight(capy1Start.x, capy1Start.z) - 0.02, capy1Start.z);
  group.add(capy1.container);
  animatedModels.push(capy1);

  // Younger / Smaller Capybara grazing and stepping alongside
  const capy2 = loadGLBModel('./assets/models/capybara.glb', {
    targetSize: 1.5,
    groundToZero: true,
    rotationY: 0,
  });
  const capy2Start = { x: -2.1, z: 0.25 };
  capy2.container.position.set(capy2Start.x, getBankHeight(capy2Start.x, capy2Start.z) - 0.02, capy2Start.z);
  group.add(capy2.container);
  animatedModels.push(capy2);

  // Black Caiman sunbathing calmly on the right-center muddy bank near water's edge
  const caimanPos = { x: 2.85, z: 0.95 };
  const caimanY = getBankHeight(caimanPos.x, caimanPos.z);
  const caimanBaseRotY = -0.62;
  const caiman = loadGLBModel('./assets/models/caiman.glb', {
    targetSize: 2.8,
    groundToZero: true,
    rotationY: caimanBaseRotY,
    roughnessOverride: 0.58,
  });
  caiman.container.position.set(caimanPos.x, caimanY - 0.03, caimanPos.z);
  group.add(caiman.container);
  animatedModels.push(caiman);

  // Turtle basking on the flat rock near the water's edge
  const turtle = loadGLBModel('./assets/models/turtle.glb', {
    targetSize: 0.9,
    groundToZero: true,
    rotationY: -0.35,
  });
  turtle.container.position.set(turtleRockPos.x, turtleRockY + 0.23, turtleRockPos.z);
  group.add(turtle.container);
  animatedModels.push(turtle);

  // Rigged trotting fox walking along the distant sunlit ridge
  const fox = loadGLBModel('./assets/models/fox_animated.glb', {
    targetSize: 1.5,
    groundToZero: true,
    preferredClip: 'Walk',
    timeScale: 0.9,
  });
  group.add(fox.container);
  animatedModels.push(fox);

  // 2 Rigged flamingos gliding across the golden afternoon sky
  const flamingoSpecs = [
    { startX: -15.5, endX: 16.5, baseY: 5.4, baseZ: -6.5, arcZ: 3.2, phase: 0.0, speed: 1.0 },
    { startX: -18.2, endX: 13.8, baseY: 6.2, baseZ: -8.4, arcZ: 2.6, phase: 1.4, speed: 0.96 },
  ];
  const flamingos = flamingoSpecs.map((spec) => {
    const model = loadGLBModel('./assets/models/flamingo.glb', {
      targetSize: 1.9,
      groundToZero: false,
      preferredClip: 'flamingo_flyA_',
      timeScale: 1.0,
    });
    group.add(model.container);
    animatedModels.push(model);
    return { model, spec };
  });

  // 3 Rigged fish swimming in the foreground shallows
  const fishSpecs = [
    { cx: -2.2, cz: 3.35, rx: 1.8, rz: 0.65, y: -0.14, speed: 0.62, phase: 0.0 },
    { cx: 0.9, cz: 3.95, rx: 2.1, rz: 0.72, y: -0.17, speed: -0.54, phase: 2.1 },
    { cx: 3.6, cz: 3.15, rx: 1.55, rz: 0.58, y: -0.13, speed: 0.68, phase: 4.0 },
  ];
  const fishes = fishSpecs.map((spec) => {
    const model = loadGLBModel('./assets/models/fish_animated.glb', {
      targetSize: 0.65,
      groundToZero: false,
      preferredClip: 'Swimming_Normal',
      timeScale: 1.05,
    });
    group.add(model.container);
    animatedModels.push(model);
    return { model, spec };
  });

  // ---------------------------------------------------------------------------
  // 8. Per-frame Update & Sweeping Panoramic Camera
  // ---------------------------------------------------------------------------
  const camFrom = new THREE.Vector3(-4.8, 2.35, 5.2);
  const camTo = new THREE.Vector3(4.6, 2.55, 5.6);
  const lookFrom = new THREE.Vector3(-2.6, 0.85, -0.2);
  const lookTo = new THREE.Vector3(2.8, 0.55, 0.5);
  const tmpCamPos = new THREE.Vector3();
  const tmpLookAt = new THREE.Vector3();

  function update(localTime, duration, camera, delta) {
    const dt = Math.min(delta || 0.016, 0.1);
    const safeDur = Math.max(duration || 10, 0.001);
    const t = Math.min(Math.max(localTime / safeDur, 0), 1);
    // Smooth ease-in-out for panoramic sweep
    const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    // Update all embedded GLB animations (fox, flamingos, fish, etc.)
    for (const m of animatedModels) {
      m.update(dt);
    }

    // Active Capybara 1: rhythmic waddle-walk along sunlit shoreline + nodding to graze + looking around
    const c1Cycle = (localTime * 0.35) % 1;
    const c1WalkActive = Math.sin(c1Cycle * Math.PI * 2) > -0.2 ? 1 : 0.15;
    const c1X = capy1Start.x + t * 1.95 + Math.sin(localTime * 0.45) * 0.18;
    const c1Z = capy1Start.z + Math.sin(t * Math.PI * 1.3) * 0.35;
    const c1GroundY = getBankHeight(c1X, c1Z) - 0.02;
    const c1Step = Math.abs(Math.sin(localTime * 4.4)) * 0.045 * c1WalkActive;
    const c1GrazeDip = Math.max(0, Math.sin(localTime * 1.35 + 0.4)) * 0.14;
    capy1.container.position.set(c1X, c1GroundY + c1Step, c1Z);
    capy1.container.rotation.y = 0.72 + Math.sin(localTime * 0.9) * 0.24;
    capy1.container.rotation.x = c1GrazeDip;
    capy1.container.rotation.z = Math.sin(localTime * 4.4) * 0.055 * c1WalkActive;

    // Active Capybara 2: stepping & grazing alongside Capybara 1 (out of phase)
    const c2WalkActive = Math.cos(localTime * 0.85) > -0.15 ? 1 : 0.18;
    const c2X = capy2Start.x + t * 1.45 + Math.cos(localTime * 0.52) * 0.14;
    const c2Z = capy2Start.z + Math.cos(t * Math.PI * 1.5) * 0.26;
    const c2GroundY = getBankHeight(c2X, c2Z) - 0.02;
    const c2Step = Math.abs(Math.sin(localTime * 5.0 + 1.1)) * 0.038 * c2WalkActive;
    const c2GrazeDip = Math.max(0, Math.sin(localTime * 1.65 + 2.2)) * 0.16;
    capy2.container.position.set(c2X, c2GroundY + c2Step, c2Z);
    capy2.container.rotation.y = 0.38 + Math.sin(localTime * 1.15 + 1.4) * 0.28;
    capy2.container.rotation.x = c2GrazeDip;
    capy2.container.rotation.z = Math.sin(localTime * 5.0 + 1.1) * 0.05 * c2WalkActive;

    // Black Caiman: slow breathing + subtle lazy shift near the water's edge
    const caimanBreath = 1 + Math.sin(localTime * 0.95) * 0.026;
    const caimanRib = 1 + Math.sin(localTime * 0.95) * 0.014;
    caiman.container.scale.set(caimanRib, caimanBreath, 1);
    caiman.container.rotation.y = Math.sin(localTime * 0.32) * 0.06;
    caiman.container.rotation.z = Math.sin(localTime * 0.48 + 0.7) * 0.018;
    caiman.container.position.x = caimanPos.x + Math.sin(localTime * 0.28) * 0.05;

    // Subtle basking head/body shift for the turtle
    turtle.container.rotation.y = Math.sin(localTime * 0.65) * 0.08;

    // Rigged trotting fox walking along the distant sunlit ridge
    const foxX = -9.5 + ((localTime * 1.35) % 21);
    const foxZ = -5.6 + Math.sin(foxX * 0.28) * 0.95;
    const foxNextX = foxX + 0.2;
    const foxNextZ = -5.6 + Math.sin(foxNextX * 0.28) * 0.95;
    const foxY = getBankHeight(foxX, foxZ) - 0.02;
    fox.container.position.set(foxX, foxY, foxZ);
    fox.container.rotation.y = Math.atan2(foxNextX - foxX, foxNextZ - foxZ);

    // 2 Rigged flamingos gliding across the golden afternoon sky
    for (const { model, spec } of flamingos) {
      const fProg = ((localTime * 0.095 * spec.speed) + spec.phase * 0.12) % 1;
      const fx = spec.startX + (spec.endX - spec.startX) * fProg;
      const fz = spec.baseZ + Math.sin(fProg * Math.PI) * spec.arcZ;
      const fy = spec.baseY + Math.sin(localTime * 1.15 + spec.phase) * 0.35;

      const fProgNext = fProg + 0.01;
      const fxNext = spec.startX + (spec.endX - spec.startX) * fProgNext;
      const fzNext = spec.baseZ + Math.sin(fProgNext * Math.PI) * spec.arcZ;

      model.container.position.set(fx, fy, fz);
      model.container.rotation.y = Math.atan2(fxNext - fx, fzNext - fz);
      model.container.rotation.z = Math.sin(localTime * 0.9 + spec.phase) * 0.12;
    }

    // 3 Rigged fish swimming in the foreground shallows
    for (const { model, spec } of fishes) {
      const angle = localTime * spec.speed + spec.phase;
      const fx = spec.cx + Math.cos(angle) * spec.rx;
      const fz = spec.cz + Math.sin(angle * 2) * spec.rz * 0.5;
      const fy = spec.y + Math.sin(localTime * 2.2 + spec.phase) * 0.025;

      const vx = -Math.sin(angle) * spec.rx * spec.speed;
      const vz = Math.cos(angle * 2) * spec.rz * spec.speed;

      model.container.position.set(fx, fy, fz);
      model.container.rotation.y = Math.atan2(vx, vz);
    }

    // Drifting warm clouds
    for (const cl of driftingClouds) {
      const span = 56;
      const wrappedX = (((cl.baseX + localTime * cl.speed + span / 2) % span) + span) % span - span / 2;
      cl.mesh.position.x = wrappedX;
    }

    // Gentle breeze on reeds & palm trees
    for (const r of swayingReeds) {
      r.mesh.rotation.z = Math.sin(localTime * 1.35 + r.phase) * r.amp;
      r.mesh.rotation.x = Math.cos(localTime * 1.05 + r.phase) * (r.amp * 0.55);
    }
    for (const tr of swayingTrees) {
      tr.container.rotation.z = tr.baseRotZ + Math.sin(localTime * 0.85 + tr.phase) * 0.022;
    }

    // Calm river water ripples & floating lily pads
    const wPos = waterGeo.attributes.position;
    for (let i = 0; i < wPos.count; i++) {
      const wx = wPos.getX(i);
      const wz = wPos.getZ(i);
      const wave =
        Math.sin(wx * 0.45 + localTime * 1.2) * 0.022 +
        Math.cos(wz * 0.6 - localTime * 0.95) * 0.016;
      wPos.setY(i, waterBaseY[i] + wave);
    }
    wPos.needsUpdate = true;

    for (const p of floatingPads) {
      p.mesh.position.y = p.baseY + Math.sin(localTime * 1.3 + p.phase) * 0.012;
      p.mesh.rotation.z = Math.sin(localTime * 1.1 + p.phase) * 0.03;
    }

    // Subtle shimmer pulse
    shimmerMat.opacity = 0.14 + Math.sin(localTime * 1.8) * 0.03;

    // Sweeping panoramic camera from capybaras across shoreline to caiman & horizon
    if (camera) {
      tmpCamPos.lerpVectors(camFrom, camTo, ease);
      // Slight gentle arc out over the water mid-sweep
      tmpCamPos.z += Math.sin(ease * Math.PI) * 0.75;
      tmpCamPos.y += Math.sin(ease * Math.PI) * 0.18;

      tmpLookAt.lerpVectors(lookFrom, lookTo, ease);
      camera.position.copy(tmpCamPos);
      camera.lookAt(tmpLookAt);
    }
  }

  return {
    id: 'scene4',
    title: 'Khu Bảo Tồn Chung',
    subtitle:
      'Trong khu bảo tồn nhiệt đới chung này, capybara ung dung gặm cỏ ngay cạnh cá sấu caiman phơi nắng dưới hàng cọ đung đưa.',
    callout: {
      heading: 'Hệ Sinh Thái Pantanal',
      sublabel: 'Đầm Lầy Nhiệt Đới Lớn Nhất',
      metric: '150K km²',
      fact: 'Ngôi nhà chung của capybara, cá sấu đen caiman, hươu đầm lầy và hơn 650 loài chim.',
    },
    atmosphere: 'dust',
    skyColor: 0xd9a86c,
    fogColor: 0xc2935d,
    fogDensity: 0.012,
    group,
    update,
  };
}
