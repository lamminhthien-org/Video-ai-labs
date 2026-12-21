import { loadGLBModel } from '../engine/model_loader.js';

/**
 * Scene 1: Dawn in the Pantanal
 * Golden sunrise over a misty Pantanal riverbank with a hero capybara family,
 * framing tropical palms, lily pads, swaying reeds, and a gliding stork.
 */
export function createScene(THREE, { raster2d }) {
  const group = new THREE.Group();

  // --- Lighting: Warm golden sunrise + hemisphere fill + cool sky rim ---
  const hemiLight = new THREE.HemisphereLight(0xffdfba, 0x3b5932, 1.15);
  group.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffc978, 2.65);
  sunLight.position.set(-14, 7.5, -18);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 55;
  sunLight.shadow.camera.left = -16;
  sunLight.shadow.camera.right = 16;
  sunLight.shadow.camera.top = 14;
  sunLight.shadow.camera.bottom = -12;
  sunLight.shadow.bias = -0.0005;
  group.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x96ccff, 0.65);
  rimLight.position.set(12, 8, 10);
  group.add(rimLight);

  // --- Glowing Sun Disc & Atmospheric Halo near the horizon ---
  const sunGroup = new THREE.Group();
  sunGroup.position.set(-18, 6.2, -38);

  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff2c6, fog: false })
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
      opacity: 0.78,
      depthWrite: false,
      fog: false,
    })
  );
  sunHalo.scale.set(22, 22, 1);
  sunGroup.add(sunHalo);
  group.add(sunGroup);

  // --- Terrain Height Helper (lush grassy riverbank sloping into the river) ---
  function getBankHeight(x, z) {
    // Bank is elevated on the foreground/left-center, sloping gently into the river toward -z and +x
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
    emissiveIntensity: 0.22,
    roughness: 0.14,
    metalness: 0.62,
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
    [-4.4, -1.7],
    [-3.6, -2.1],
    [-2.2, -2.3],
    [2.6, -1.4],
    [3.8, -0.8],
    [4.9, -0.4],
    [5.7, 0.6],
    [-5.5, -0.8],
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
      stalk.rotation.z = (Math.sin(angle) * 0.14);
      stalk.rotation.x = (Math.cos(angle) * 0.12);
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
    [-2.4, 0.6, 0.26],
    [2.3, 1.5, 0.22],
    [0.8, -0.8, 0.18],
    [-0.9, 2.2, 0.2],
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

  // --- Hero Family of 3 Capybaras (1 large adult, 1 medium adult, 1 baby pup) ---
  const capyConfigs = [
    { x: -1.15, z: 0.45, targetSize: 2.2, rotY: 0.58, phase: 0.0, breathAmp: 0.018 },
    { x: 1.15, z: 0.85, targetSize: 1.9, rotY: -0.46, phase: 1.7, breathAmp: 0.02 },
    { x: 0.05, z: 1.38, targetSize: 1.05, rotY: 0.22, phase: 3.1, breathAmp: 0.026 },
  ];

  const capybaras = capyConfigs.map((cfg) => {
    const loaderRes = loadGLBModel('./assets/models/capybara.glb', {
      targetSize: cfg.targetSize,
      groundToZero: true,
      rotationY: cfg.rotY,
    });
    const y = getBankHeight(cfg.x, cfg.z);
    loaderRes.container.position.set(cfg.x, y - 0.02, cfg.z);
    group.add(loaderRes.container);
    return {
      ...loaderRes,
      baseY: y - 0.02,
      baseRotY: cfg.rotY,
      phase: cfg.phase,
      breathAmp: cfg.breathAmp,
    };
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

  // --- Animated Stork gliding across the golden sunrise sky ---
  const stork = loadGLBModel('./assets/models/bird.glb', {
    targetSize: 2.0,
    groundToZero: false,
    preferredClip: 'storkFly_B_',
    timeScale: 1.05,
  });
  stork.container.position.set(-14, 5.4, -9.5);
  group.add(stork.container);

  // --- Update Loop ---
  function update(localTime, duration, camera, delta) {
    const dt = Math.min(delta, 0.05);
    const t = duration > 0 ? Math.min(1, Math.max(0, localTime / duration)) : 0;
    const smoothT = t * t * (3 - 2 * t);

    // 1. Subtle breathing & gentle nodding on the capybara family
    for (const c of capybaras) {
      c.update(dt);
      const breath = Math.sin(localTime * 2.1 + c.phase);
      c.container.scale.set(
        1 + breath * c.breathAmp * 0.45,
        1 + breath * c.breathAmp,
        1 + breath * c.breathAmp * 0.45
      );
      c.container.rotation.x = Math.sin(localTime * 1.15 + c.phase * 1.3) * 0.035;
      c.container.rotation.z = Math.cos(localTime * 0.85 + c.phase) * 0.018;
    }

    // 2. Gentle water ripples
    for (let i = 0; i < waterPos.count; i++) {
      const wx = waterPos.getX(i);
      const wz = waterPos.getZ(i);
      const wave =
        Math.sin(wx * 0.45 + localTime * 1.8) * 0.028 +
        Math.cos(wz * 0.55 + localTime * 1.45) * 0.022;
      waterPos.setY(i, waterBaseY[i] + wave);
    }
    waterPos.needsUpdate = true;

    // 3. Lily pad bobbing
    for (const pad of lilyPads) {
      pad.mesh.position.y = pad.baseY + Math.sin(localTime * 1.6 + pad.phase) * 0.018;
      pad.mesh.rotation.z = Math.sin(localTime * 1.1 + pad.phase) * 0.03;
    }

    // 4. Swaying reeds & palms in morning breeze
    for (const r of reedClusters) {
      r.mesh.rotation.z = Math.sin(localTime * 1.7 + r.phase) * 0.06;
      r.mesh.rotation.x = Math.cos(localTime * 1.3 + r.phase) * 0.03;
    }
    for (const p of palms) {
      p.container.rotation.z = Math.sin(localTime * 0.9 + p.phase) * 0.018;
    }

    // 5. Animated stork gliding gracefully across the golden sunrise sky
    stork.update(dt);
    const storkX = -13.5 + t * 27.0;
    const storkY = 5.2 + Math.sin(localTime * 0.9) * 0.45 + Math.sin(t * Math.PI) * 0.7;
    const storkZ = -10.5 + Math.sin(t * Math.PI) * 3.2;
    stork.container.position.set(storkX, storkY, storkZ);
    stork.container.rotation.y = Math.PI * 0.44 - Math.cos(t * Math.PI) * 0.16;
    stork.container.rotation.z = Math.sin(localTime * 0.9) * 0.08;

    // 6. Subtle sun halo pulse
    const haloScale = 22 + Math.sin(localTime * 1.2) * 1.2;
    sunHalo.scale.set(haloScale, haloScale, 1);

    // 7. Smooth cinematic 3/4 hero camera push-in + gentle arc
    const startPos = { x: 3.6, y: 2.35, z: 7.7 };
    const endPos = { x: 1.35, y: 1.72, z: 5.15 };
    const arcX = Math.sin(smoothT * Math.PI) * 0.55;
    camera.position.set(
      startPos.x + (endPos.x - startPos.x) * smoothT + arcX,
      startPos.y + (endPos.y - startPos.y) * smoothT,
      startPos.z + (endPos.z - startPos.z) * smoothT
    );
    camera.lookAt(-0.1, 0.82, 0.65);
  }

  return {
    id: 'scene1',
    title: 'Dawn in the Pantanal',
    subtitle:
      'As golden light breaks over the Pantanal wetlands, a capybara family greets the morning along the misty riverbank.',
    callout: {
      heading: 'Capybara',
      sublabel: 'Hydrochoerus hydrochaeris',
      metric: '65 kg',
      fact: "The world's largest rodent, living in social herds near South American rivers.",
    },
    atmosphere: 'dust',
    skyColor: 0xe89f65,
    fogColor: 0xd99b6a,
    fogDensity: 0.014,
    group,
    update,
  };
}
