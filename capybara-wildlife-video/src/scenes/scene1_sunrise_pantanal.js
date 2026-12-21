import { loadGLBModel } from '../engine/model_loader.js';

/**
 * Scene 1: Bình Minh Pantanal
 * Golden sunrise over a misty Pantanal riverbank with a walking capybara family
 * (including a playful hopping baby), a rigged marsh deer, soaring flamingos & storks,
 * volumetric sunbeams, drifting golden clouds, swaying reeds & palms, and 3D butterflies.
 */
export function createScene(THREE, { raster2d }) {
  const group = new THREE.Group();

  // --- Lighting: Warm golden sunrise + hemisphere fill + cool sky rim ---
  const hemiLight = new THREE.HemisphereLight(0xffdfba, 0x3b5932, 1.2);
  group.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffc978, 2.75);
  sunLight.position.set(-14, 7.5, -18);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 55;
  sunLight.shadow.camera.left = -18;
  sunLight.shadow.camera.right = 18;
  sunLight.shadow.camera.top = 14;
  sunLight.shadow.camera.bottom = -12;
  sunLight.shadow.bias = -0.0005;
  group.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x96ccff, 0.68);
  rimLight.position.set(12, 8, 10);
  group.add(rimLight);

  // --- Glowing Sun Disc & Atmospheric Halo near the horizon ---
  const sunGroup = new THREE.Group();
  sunGroup.position.set(-18, 6.4, -38);

  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(3.3, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff3c8, fog: false })
  );
  sunGroup.add(sunDisc);

  const sunGlowTex = raster2d.createGlowTexture(
    THREE,
    'rgba(255,238,175,1)',
    'rgba(255,165,80,0)'
  );
  const sunHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: sunGlowTex,
      color: 0xffd584,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      fog: false,
    })
  );
  sunHalo.scale.set(24, 24, 1);
  sunGroup.add(sunHalo);
  group.add(sunGroup);

  // --- Warm Volumetric Sunbeam Cones slanting down from the sunrise ---
  const sunbeams = [];
  const beamConfigs = [
    { x: -11.5, y: 7.2, z: -20, radiusTop: 0.8, radiusBot: 4.8, height: 22, rotZ: -0.58, rotX: 0.18, opacity: 0.085, phase: 0.0 },
    { x: -6.5, y: 6.8, z: -15, radiusTop: 0.7, radiusBot: 4.2, height: 20, rotZ: -0.62, rotX: 0.22, opacity: 0.075, phase: 1.4 },
    { x: -2.0, y: 6.4, z: -11, radiusTop: 0.6, radiusBot: 3.6, height: 18, rotZ: -0.65, rotX: 0.25, opacity: 0.065, phase: 2.8 },
    { x: 2.5, y: 6.0, z: -8, radiusTop: 0.55, radiusBot: 3.2, height: 17, rotZ: -0.68, rotX: 0.26, opacity: 0.055, phase: 4.1 },
  ];

  beamConfigs.forEach((cfg) => {
    const beamGeo = new THREE.CylinderGeometry(cfg.radiusTop, cfg.radiusBot, cfg.height, 16, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffe09a,
      transparent: true,
      opacity: cfg.opacity,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(cfg.x, cfg.y, cfg.z);
    beam.rotation.set(cfg.rotX, 0, cfg.rotZ);
    group.add(beam);
    sunbeams.push({ mesh: beam, mat: beamMat, baseOpacity: cfg.opacity, phase: cfg.phase });
  });

  // --- Drifting Golden-Tinted Low-Poly Cloud Puffs ---
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffdfc2,
    emissive: 0xff9f5a,
    emissiveIntensity: 0.32,
    roughness: 0.95,
    metalness: 0.0,
    flatShading: true,
    transparent: true,
    opacity: 0.88,
    fog: false,
  });
  const puffGeo = new THREE.IcosahedronGeometry(1.0, 1);

  const cloudConfigs = [
    { x: -22, y: 11.2, z: -28, scale: 2.4, speed: 0.35, puffs: 4 },
    { x: -8, y: 12.6, z: -32, scale: 3.0, speed: 0.26, puffs: 5 },
    { x: 6, y: 10.8, z: -26, scale: 2.1, speed: 0.42, puffs: 4 },
    { x: 18, y: 13.0, z: -30, scale: 2.7, speed: 0.3, puffs: 5 },
    { x: -14, y: 9.6, z: -22, scale: 1.7, speed: 0.48, puffs: 3 },
  ];

  cloudConfigs.forEach((cfg, idx) => {
    const cloudGroup = new THREE.Group();
    for (let i = 0; i < cfg.puffs; i++) {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      const offsetX = (i - (cfg.puffs - 1) * 0.5) * 1.15;
      const offsetY = Math.sin((i / cfg.puffs) * Math.PI) * 0.55;
      const offsetZ = ((i % 2) - 0.5) * 0.45;
      const puffScale = 0.75 + Math.sin(((i + 0.5) / cfg.puffs) * Math.PI) * 0.55;
      puff.position.set(offsetX, offsetY, offsetZ);
      puff.scale.set(puffScale * 1.35, puffScale * 0.72, puffScale * 0.95);
      cloudGroup.add(puff);
    }
    cloudGroup.position.set(cfg.x, cfg.y, cfg.z);
    cloudGroup.scale.setScalar(cfg.scale);
    group.add(cloudGroup);
    clouds.push({ mesh: cloudGroup, startX: cfg.x, speed: cfg.speed, baseY: cfg.y, phase: idx * 1.3 });
  });

  // --- Terrain Height Helper (lush grassy riverbank sloping into the river) ---
  function getBankHeight(x, z) {
    const riverEdge = z + 1.8 - x * 0.24;
    const slope = Math.tanh(riverEdge * 0.34);
    const undulation =
      Math.sin(x * 0.28) * Math.cos(z * 0.24) * 0.14 +
      Math.sin(x * 0.65 + z * 0.45) * 0.04;
    return slope * 0.72 + undulation - 0.12;
  }

  // --- Lush Grassy Riverbank ---
  const grassTex = raster2d.createGrassTexture(THREE);
  grassTex.repeat.set(12, 12);

  const terrainGeo = new THREE.PlaneGeometry(56, 56, 72, 72);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, getBankHeight(x, z));
  }
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    color: 0x7ba355,
    roughness: 0.92,
    metalness: 0.02,
  });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  group.add(terrain);

  // --- Shimmering Reflective Pantanal River ---
  const waterLevel = -0.14;
  const waterGeo = new THREE.PlaneGeometry(60, 44, 48, 48);
  waterGeo.rotateX(-Math.PI / 2);
  const waterPos = waterGeo.attributes.position;
  const waterBaseY = new Float32Array(waterPos.count);
  for (let i = 0; i < waterPos.count; i++) {
    waterBaseY[i] = waterPos.getY(i);
  }

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e68,
    emissive: 0x3a2410,
    emissiveIntensity: 0.24,
    roughness: 0.14,
    metalness: 0.64,
    transparent: true,
    opacity: 0.9,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.set(2, waterLevel, -8);
  water.receiveShadow = true;
  group.add(water);

  // --- Floating Lily Pads & Water Lilies ---
  const lilyPads = [];
  const padGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.03, 18, 1, false, 0.25, Math.PI * 1.85);
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x3f7d3a,
    roughness: 0.65,
    metalness: 0.05,
  });
  const flowerMat = new THREE.MeshStandardMaterial({
    color: 0xffd6e0,
    emissive: 0x55222b,
    emissiveIntensity: 0.2,
    roughness: 0.5,
  });

  const padCoords = [
    [-2.8, -3.4, 0.95, true],
    [-1.6, -4.2, 0.72, false],
    [1.8, -3.0, 1.05, true],
    [3.1, -2.2, 0.78, false],
    [4.4, -3.8, 0.92, true],
    [0.2, -5.4, 1.15, false],
    [5.8, -1.6, 0.85, true],
    [-4.6, -5.0, 1.0, false],
  ];

  padCoords.forEach(([x, z, scale, hasFlower], idx) => {
    const padGroup = new THREE.Group();
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.scale.setScalar(scale);
    pad.rotation.y = idx * 1.37;
    pad.receiveShadow = true;
    padGroup.add(pad);

    if (hasFlower) {
      const bloom = new THREE.Mesh(new THREE.ConeGeometry(0.11 * scale, 0.14 * scale, 6), flowerMat);
      bloom.rotation.x = Math.PI;
      bloom.position.set(0.05, 0.07, 0);
      padGroup.add(bloom);
    }

    padGroup.position.set(x, waterLevel + 0.02, z);
    group.add(padGroup);
    lilyPads.push({ mesh: padGroup, phase: idx * 1.1, baseY: waterLevel + 0.02 });
  });

  // --- Swaying Reeds & Cattails along the Water's Edge ---
  const reedClusters = [];
  const stalkMat = new THREE.MeshStandardMaterial({ color: 0x4f7d38, roughness: 0.85 });
  const cattailMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
  const stalkGeo = new THREE.CylinderGeometry(0.018, 0.032, 1.45, 5);
  stalkGeo.translate(0, 0.725, 0);
  const headGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.24, 6);

  const reedSpots = [
    [-4.8, -1.8],
    [-3.6, -2.1],
    [-2.2, -2.3],
    [2.6, -1.4],
    [3.8, -0.8],
    [4.9, -0.4],
    [5.9, 0.4],
    [-5.8, -0.8],
    [6.8, 1.1],
  ];

  reedSpots.forEach(([rx, rz], cIdx) => {
    const cluster = new THREE.Group();
    const baseY = getBankHeight(rx, rz);
    cluster.position.set(rx, baseY - 0.05, rz);

    const count = 6 + (cIdx % 3);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + cIdx;
      const dist = 0.08 + (i % 3) * 0.12;
      const hScale = 0.75 + ((i * 37) % 10) * 0.055;

      const stalk = new THREE.Mesh(stalkGeo, stalkMat);
      stalk.position.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);
      stalk.scale.set(1, hScale, 1);
      stalk.rotation.z = Math.sin(angle) * 0.14;
      stalk.rotation.x = Math.cos(angle) * 0.12;
      stalk.castShadow = true;
      cluster.add(stalk);

      if (i % 2 === 0) {
        const head = new THREE.Mesh(headGeo, cattailMat);
        head.position.set(0, 1.18, 0);
        stalk.add(head);
      }
    }

    group.add(cluster);
    reedClusters.push({ mesh: cluster, phase: cIdx * 0.9 });
  });

  // --- Small Riverbank Stones for Grounded Foreground Detail ---
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b675c, roughness: 0.92 });
  const rockCoords = [
    [-3.4, 2.8, 0.26],
    [2.9, 3.2, 0.22],
    [0.8, -0.8, 0.18],
    [-0.9, 3.6, 0.2],
  ];
  rockCoords.forEach(([x, z, r], i) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
    rock.scale.set(1.3, 0.6, 1.0);
    rock.position.set(x, getBankHeight(x, z) + r * 0.15, z);
    rock.rotation.y = i * 1.4;
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
  });

  // --- Moving Hero Family of 3 Capybaras (mother, companion adult, playful baby) ---
  const capyConfigs = [
    {
      role: 'mother',
      startX: -3.2,
      endX: 1.6,
      startZ: 0.85,
      endZ: 1.85,
      targetSize: 2.2,
      phase: 0.0,
      hopFreq: 5.2,
      hopAmp: 0.12,
      waddleAmp: 0.085,
    },
    {
      role: 'adult',
      startX: -4.4,
      endX: 0.35,
      startZ: 1.75,
      endZ: 2.75,
      targetSize: 1.9,
      phase: 1.65,
      hopFreq: 5.2,
      hopAmp: 0.11,
      waddleAmp: 0.08,
    },
    {
      role: 'baby',
      startX: -2.5,
      endX: 2.3,
      startZ: 1.35,
      endZ: 2.35,
      targetSize: 1.05,
      phase: 0.8,
      hopFreq: 7.4,
      hopAmp: 0.17,
      waddleAmp: 0.12,
    },
  ];

  const capybaras = capyConfigs.map((cfg) => {
    const loaderRes = loadGLBModel('./assets/models/capybara.glb', {
      targetSize: cfg.targetSize,
      groundToZero: true,
      rotationY: 0,
    });
    const y = getBankHeight(cfg.startX, cfg.startZ);
    loaderRes.container.position.set(cfg.startX, y - 0.02, cfg.startZ);
    group.add(loaderRes.container);
    return {
      ...loaderRes,
      ...cfg,
    };
  });

  // --- Rigged Marsh Deer walking across the background meadow ---
  const marshDeer = loadGLBModel('./assets/models/deer_animated.glb', {
    targetSize: 2.6,
    groundToZero: true,
    preferredClip: 'Walk',
    timeScale: 0.9,
  });
  const deerStart = { x: -10.8, z: 1.6 };
  const deerEnd = { x: -3.6, z: -0.2 };
  marshDeer.container.position.set(deerStart.x, getBankHeight(deerStart.x, deerStart.z) - 0.02, deerStart.z);
  group.add(marshDeer.container);

  // --- Flock of 3 Animated Flamingos soaring across the golden sunrise sky ---
  const flamingoConfigs = [
    { startX: -17.0, endX: 16.5, baseY: 6.4, baseZ: -13.5, timeScale: 1.0, phase: 0.0, arcZ: 2.4 },
    { startX: -19.2, endX: 14.3, baseY: 7.0, baseZ: -15.2, timeScale: 1.08, phase: 1.2, arcZ: 2.8 },
    { startX: -18.5, endX: 15.0, baseY: 5.9, baseZ: -11.8, timeScale: 0.94, phase: 2.4, arcZ: 2.0 },
  ];
  const flamingos = flamingoConfigs.map((cfg) => {
    const f = loadGLBModel('./assets/models/flamingo.glb', {
      targetSize: 1.8,
      groundToZero: false,
      preferredClip: 'flamingo_flyA_',
      timeScale: cfg.timeScale,
    });
    f.container.position.set(cfg.startX, cfg.baseY, cfg.baseZ);
    group.add(f.container);
    return { ...f, ...cfg };
  });

  // --- Pair of 2 Animated Storks soaring across the golden sunrise sky ---
  const storkConfigs = [
    { startX: -14.5, endX: 17.5, baseY: 5.1, baseZ: -9.8, timeScale: 1.05, phase: 0.4, arcZ: 3.0 },
    { startX: -16.8, endX: 15.2, baseY: 5.7, baseZ: -8.2, timeScale: 0.98, phase: 1.9, arcZ: 2.6 },
  ];
  const storks = storkConfigs.map((cfg) => {
    const s = loadGLBModel('./assets/models/bird.glb', {
      targetSize: 2.0,
      groundToZero: false,
      preferredClip: 'storkFly_B_',
      timeScale: cfg.timeScale,
    });
    s.container.position.set(cfg.startX, cfg.baseY, cfg.baseZ);
    group.add(s.container);
    return { ...s, ...cfg };
  });

  // --- Tropical Palm Trees framing left & right background ---
  const palmConfigs = [
    { x: -6.8, z: -2.6, rotY: 0.4, scaleJitter: 1.02 },
    { x: -9.6, z: -6.8, rotY: 2.1, scaleJitter: 0.94 },
    { x: 7.4, z: -4.2, rotY: -1.1, scaleJitter: 1.05 },
    { x: 10.4, z: -8.4, rotY: 1.6, scaleJitter: 0.92 },
  ];

  const palms = palmConfigs.map((cfg, idx) => {
    const palm = loadGLBModel('./assets/models/tree.glb', {
      targetSize: 7.5 * cfg.scaleJitter,
      groundToZero: true,
      rotationY: cfg.rotY,
    });
    const y = Math.max(getBankHeight(cfg.x, cfg.z), waterLevel - 0.15);
    palm.container.position.set(cfg.x, y - 0.08, cfg.z);
    group.add(palm.container);
    return { ...palm, phase: idx * 1.4 };
  });

  // --- Fluttering 3D Golden Butterflies ---
  const butterflies = [];
  const wingGeo = new THREE.PlaneGeometry(0.18, 0.12);
  wingGeo.translate(0.09, 0, 0);
  const butterflyMat = new THREE.MeshStandardMaterial({
    color: 0xffd147,
    emissive: 0xff9d1a,
    emissiveIntensity: 0.45,
    roughness: 0.4,
    side: THREE.DoubleSide,
  });

  const butterflyConfigs = [
    { cx: -1.2, cy: 1.45, cz: 1.1, rx: 1.4, rz: 0.9, speed: 0.95, phase: 0.0 },
    { cx: 0.6, cy: 1.7, cz: 1.8, rx: 1.2, rz: 1.1, speed: 1.15, phase: 1.7 },
    { cx: -2.4, cy: 1.25, cz: 0.5, rx: 1.0, rz: 0.8, speed: 1.05, phase: 3.1 },
    { cx: 1.9, cy: 1.5, cz: 1.4, rx: 1.3, rz: 0.85, speed: 0.88, phase: 4.5 },
    { cx: -0.3, cy: 1.95, cz: 0.2, rx: 1.6, rz: 1.0, speed: 1.25, phase: 5.4 },
  ];

  butterflyConfigs.forEach((cfg) => {
    const bGroup = new THREE.Group();
    const leftWing = new THREE.Mesh(wingGeo, butterflyMat);
    const rightWing = new THREE.Mesh(wingGeo, butterflyMat);
    rightWing.scale.x = -1;
    bGroup.add(leftWing);
    bGroup.add(rightWing);
    group.add(bGroup);
    butterflies.push({
      group: bGroup,
      leftWing,
      rightWing,
      ...cfg,
    });
  });

  // --- Update Loop ---
  function update(localTime, duration, camera, delta) {
    const dt = Math.min(delta, 0.05);
    const t = duration > 0 ? Math.min(1, Math.max(0, localTime / duration)) : 0;
    const smoothT = t * t * (3 - 2 * t);

    // 1. Moving Capybara Family: waddling/walking along the riverbank with hop-bounce,
    //    side-to-side waddle roll, head-turn/look-around, and squash-and-stretch.
    const motherCfg = capybaras[0];
    const motherX = motherCfg.startX + (motherCfg.endX - motherCfg.startX) * smoothT;
    const motherZ =
      motherCfg.startZ +
      (motherCfg.endZ - motherCfg.startZ) * smoothT +
      Math.sin(localTime * 0.7) * 0.16;

    for (const c of capybaras) {
      c.update(dt);

      let cx;
      let cz;
      let heading;

      if (c.role === 'baby') {
        // Baby capybara playfully hops ahead of mother and circles back around her!
        const loopAngle = localTime * 1.15;
        const aheadOffset = 1.05 + Math.cos(loopAngle) * 0.95;
        const sideOffset = Math.sin(loopAngle) * 0.85;
        cx = motherX + aheadOffset;
        cz = motherZ + 0.35 + sideOffset;

        // Tangent direction of baby's playful loop + forward family progress
        const dx = (motherCfg.endX - motherCfg.startX) / Math.max(duration, 1) - Math.sin(loopAngle) * 0.95 * 1.15;
        const dz = (motherCfg.endZ - motherCfg.startZ) / Math.max(duration, 1) + Math.cos(loopAngle) * 0.85 * 1.15;
        heading = Math.atan2(dx, dz);
      } else {
        cx = c.startX + (c.endX - c.startX) * smoothT;
        cz =
          c.startZ +
          (c.endZ - c.startZ) * smoothT +
          Math.sin(localTime * 0.7 + c.phase) * 0.16;

        const baseHeading = Math.atan2(c.endX - c.startX, c.endZ - c.startZ);
        // Playful head-turn / look-around while walking
        const lookAround = Math.sin(localTime * 1.45 + c.phase * 1.7) * 0.22;
        heading = baseHeading + lookAround;
      }

      const groundY = getBankHeight(cx, cz) - 0.02;
      const hopPhase = localTime * c.hopFreq + c.phase;
      const hopBounce = Math.abs(Math.sin(hopPhase)) * c.hopAmp;

      c.container.position.set(cx, groundY + hopBounce, cz);
      c.container.rotation.y = heading;
      // Side-to-side waddle roll + subtle forward/back pitch
      c.container.rotation.z = Math.sin(hopPhase) * c.waddleAmp;
      c.container.rotation.x = Math.cos(hopPhase * 2) * 0.04;

      // Squash-and-stretch synchronized with the hop-bounce
      const stretch = Math.abs(Math.sin(hopPhase));
      const scaleY = 0.94 + stretch * 0.12;
      const scaleXZ = 1.04 - stretch * 0.07;
      c.container.scale.set(scaleXZ, scaleY, scaleXZ);
    }

    // 2. Rigged Marsh Deer walking across the background meadow
    marshDeer.update(dt);
    const deerX = deerStart.x + (deerEnd.x - deerStart.x) * t;
    const deerZ = deerStart.z + (deerEnd.z - deerStart.z) * t + Math.sin(localTime * 0.5) * 0.25;
    const deerY = getBankHeight(deerX, deerZ) - 0.02;
    marshDeer.container.position.set(deerX, deerY, deerZ);
    marshDeer.container.rotation.y = Math.atan2(deerEnd.x - deerStart.x, deerEnd.z - deerStart.z);

    // 3. Flock of 3 Animated Flamingos soaring across the golden sunrise sky
    for (const f of flamingos) {
      f.update(dt);
      const fx = f.startX + (f.endX - f.startX) * t;
      const fy = f.baseY + Math.sin(localTime * 1.1 + f.phase) * 0.35 + Math.sin(t * Math.PI) * 0.6;
      const fz = f.baseZ + Math.sin(t * Math.PI) * f.arcZ;
      f.container.position.set(fx, fy, fz);
      f.container.rotation.y = Math.PI * 0.46 - Math.cos(t * Math.PI) * 0.12;
      f.container.rotation.z = Math.sin(localTime * 1.1 + f.phase) * 0.09;
    }

    // 4. Pair of 2 Animated Storks soaring across the golden sunrise sky
    for (const s of storks) {
      s.update(dt);
      const sx = s.startX + (s.endX - s.startX) * t;
      const sy = s.baseY + Math.sin(localTime * 0.9 + s.phase) * 0.42 + Math.sin(t * Math.PI) * 0.65;
      const sz = s.baseZ + Math.sin(t * Math.PI) * s.arcZ;
      s.container.position.set(sx, sy, sz);
      s.container.rotation.y = Math.PI * 0.44 - Math.cos(t * Math.PI) * 0.15;
      s.container.rotation.z = Math.sin(localTime * 0.9 + s.phase) * 0.08;
    }

    // 5. Drifting golden-tinted clouds & pulsing volumetric sunbeams
    for (const cl of clouds) {
      cl.mesh.position.x = cl.startX + localTime * cl.speed;
      cl.mesh.position.y = cl.baseY + Math.sin(localTime * 0.35 + cl.phase) * 0.2;
    }
    for (const b of sunbeams) {
      b.mat.opacity = b.baseOpacity * (0.82 + Math.sin(localTime * 0.8 + b.phase) * 0.18);
    }

    // 6. Fluttering 3D golden butterflies
    for (const b of butterflies) {
      const a = localTime * b.speed + b.phase;
      const bx = b.cx + Math.sin(a) * b.rx + smoothT * 1.4;
      const by = b.cy + Math.sin(a * 2.3) * 0.28;
      const bz = b.cz + Math.sin(a * 2.0) * b.rz * 0.5;
      b.group.position.set(bx, by, bz);

      const dx = Math.cos(a) * b.rx * b.speed;
      const dz = Math.cos(a * 2.0) * b.rz * b.speed;
      b.group.rotation.y = Math.atan2(dx, dz);

      const flap = Math.sin(localTime * 19.0 + b.phase * 3.0) * 0.95;
      b.leftWing.rotation.y = flap;
      b.rightWing.rotation.y = -flap;
    }

    // 7. Animated rippling river waves
    for (let i = 0; i < waterPos.count; i++) {
      const wx = waterPos.getX(i);
      const wz = waterPos.getZ(i);
      const wave =
        Math.sin(wx * 0.45 + localTime * 2.1) * 0.034 +
        Math.cos(wz * 0.55 + localTime * 1.65) * 0.026;
      waterPos.setY(i, waterBaseY[i] + wave);
    }
    waterPos.needsUpdate = true;

    // 8. Lily pad bobbing
    for (const pad of lilyPads) {
      pad.mesh.position.y = pad.baseY + Math.sin(localTime * 1.7 + pad.phase) * 0.022;
      pad.mesh.rotation.z = Math.sin(localTime * 1.1 + pad.phase) * 0.035;
    }

    // 9. Swaying reeds & palms in morning breeze
    for (const r of reedClusters) {
      r.mesh.rotation.z = Math.sin(localTime * 1.85 + r.phase) * 0.075;
      r.mesh.rotation.x = Math.cos(localTime * 1.35 + r.phase) * 0.035;
    }
    for (const p of palms) {
      p.container.rotation.z = Math.sin(localTime * 0.95 + p.phase) * 0.022;
    }

    // 10. Subtle sun halo pulse
    const haloScale = 24 + Math.sin(localTime * 1.2) * 1.4;
    sunHalo.scale.set(haloScale, haloScale, 1);

    // 11. Dynamic cinematic camera smoothly tracking the walking capybara family from a 3/4 front hero angle
    const trackX = motherX + 0.35;
    const trackZ = motherZ + 0.35;
    const camOffsetX = 3.9 - smoothT * 0.85 + Math.sin(smoothT * Math.PI) * 0.5;
    const camOffsetY = 2.15 - smoothT * 0.32 + Math.sin(localTime * 0.6) * 0.05;
    const camOffsetZ = 5.4 - smoothT * 0.95;

    camera.position.set(trackX + camOffsetX, camOffsetY, trackZ + camOffsetZ);
    camera.lookAt(trackX, 0.88, trackZ - 0.25);
  }

  return {
    id: 'scene1',
    title: 'Bình Minh Pantanal',
    subtitle:
      'Khi ánh bình minh vàng rực lan tỏa khắp đầm lầy Pantanal, gia đình chuột lang nước capybara vui vẻ dạo bước bên bờ sông mờ sương.',
    callout: {
      heading: 'Chuột Lang Nước',
      sublabel: 'Hydrochoerus hydrochaeris',
      metric: '65 kg',
      fact: 'Loài gặm nhấm lớn nhất thế giới, sống theo bầy đàn hiền hòa ven sông Nam Mỹ.',
    },
    atmosphere: 'dust',
    skyColor: 0xe89f65,
    fogColor: 0xd99b6a,
    fogDensity: 0.014,
    group,
    update,
  };
}
