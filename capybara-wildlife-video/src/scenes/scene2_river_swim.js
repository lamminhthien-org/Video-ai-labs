import { loadGLBModel } from '../engine/model_loader.js';

export function createScene(THREE, { raster2d } = {}) {
  const group = new THREE.Group();

  // --- Lighting: Bright tropical daylight + turquoise water bounce + warm rim ---
  const hemiLight = new THREE.HemisphereLight(0xa8e8f5, 0x1e7d78, 1.05);
  group.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff4dc, 2.3);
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
  const waterBounceLight = new THREE.DirectionalLight(0x38d6c4, 0.95);
  waterBounceLight.position.set(-4, -8, 6);
  group.add(waterBounceLight);

  // Warm golden rim light to catch wet fur & lotus petals
  const rimLight = new THREE.DirectionalLight(0xffcf82, 1.15);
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
  const waterGeo = new THREE.PlaneGeometry(160, 160, 72, 72);
  waterGeo.rotateX(-Math.PI / 2);
  const waterPos = waterGeo.attributes.position;
  const baseWaterY = new Float32Array(waterPos.count);
  for (let i = 0; i < waterPos.count; i++) {
    baseWaterY[i] = waterPos.getY(i);
  }

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x1c8b82,
    emissive: 0x093b3c,
    emissiveIntensity: 0.25,
    roughness: 0.14,
    metalness: 0.22,
    transparent: true,
    opacity: 0.84,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // --- Sunlit Water Shimmer Glints ---
  const shimmerGroup = new THREE.Group();
  const shimmerGeo = new THREE.PlaneGeometry(1.1, 0.12);
  shimmerGeo.rotateX(-Math.PI / 2);
  const shimmerMat = new THREE.MeshBasicMaterial({
    color: 0xd8fff8,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const shimmers = [];
  for (let i = 0; i < 42; i++) {
    const m = new THREE.Mesh(shimmerGeo, shimmerMat.clone());
    const x = (Math.sin(i * 12.9898) * 43758.5453 % 1) * 28;
    const z = (Math.cos(i * 78.233) * 43758.5453 % 1) * 42;
    m.position.set(x, 0.025, z);
    m.scale.set(0.6 + (i % 5) * 0.35, 1, 0.7 + (i % 3) * 0.3);
    shimmerGroup.add(m);
    shimmers.push({
      mesh: m,
      baseX: x,
      phase: i * 0.73,
      speed: 1.4 + (i % 4) * 0.45,
    });
  }
  group.add(shimmerGroup);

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
    const bankGeo = new THREE.CylinderGeometry(10, 15, 110, 14, 6);
    bankGeo.rotateX(Math.PI / 2);
    bankGeo.scale(1.2, 0.28, 1.0);
    const bankMesh = new THREE.Mesh(bankGeo, bankMat);
    bankMesh.position.set(xSign * 22, 0.3, 0);
    bankMesh.receiveShadow = true;
    bankGroup.add(bankMesh);

    // Lower wet shoreline strip
    const edgeGeo = new THREE.CylinderGeometry(3.2, 4.5, 110, 10, 1);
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

  // --- Palm / Tropical Trees along Distant Riverbanks ---
  const modelUpdaters = [];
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

  for (const tp of treePlacements) {
    const tree = loadGLBModel('./assets/models/tree.glb', {
      targetSize: tp.size,
      groundToZero: true,
      rotationY: tp.ry,
    });
    tree.container.position.set(tp.x, 0.5, tp.z);
    group.add(tree.container);
    modelUpdaters.push(tree);
  }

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

    // Outer petal ring
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const p = new THREE.Mesh(petalGeo, petalMat);
      p.position.set(Math.cos(a) * 0.14, 0.08, Math.sin(a) * 0.14);
      p.rotation.y = -a + Math.PI / 2;
      p.rotation.x = 0.85;
      lotus.add(p);
    }
    // Inner petal ring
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

    padGroup.position.set(x, 0.035, z);
    group.add(padGroup);
    lilyPads.push({
      mesh: padGroup,
      baseX: x,
      baseZ: z,
      phase: idx * 0.9,
    });
  });

  // --- Expanding Concentric Ripple Rings (Ambient + Animal Wakes) ---
  const rippleGeo = new THREE.RingGeometry(0.45, 0.56, 36);
  rippleGeo.rotateX(-Math.PI / 2);

  function createRipplePool(count, color = 0xbef7f0) {
    const pool = [];
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(rippleGeo, mat);
      mesh.position.y = 0.03;
      group.add(mesh);
      pool.push({
        mesh,
        mat,
        phase: i / count,
      });
    }
    return pool;
  }

  const leadCapyWake = createRipplePool(4, 0xd4fffa);
  const secondCapyWake = createRipplePool(3, 0xc4f5ef);
  const otterWake = createRipplePool(3, 0xbef7f0);
  const turtleWake = createRipplePool(2, 0xbef7f0);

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
        color: 0xcffcf6,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(rippleGeo, mat);
      mesh.position.set(x, 0.028, z);
      group.add(mesh);
      ambientRipples.push({
        mesh,
        mat,
        phase: (idx * 0.27 + r * 0.5) % 1,
      });
    }
  });

  // --- Wildlife Models ---
  // 1. Lead Swimming Capybara (targetSize: 2.1, ~40% submerged so head & back glide above water)
  const leadCapy = loadGLBModel('./assets/models/capybara.glb', {
    targetSize: 2.1,
    groundToZero: true,
    rotationY: 0,
    timeScale: 0.85,
  });
  const leadCapyBaseY = -0.46;
  leadCapy.container.position.set(0.0, leadCapyBaseY, -3.5);
  group.add(leadCapy.container);
  modelUpdaters.push(leadCapy);

  // 2. Companion Swimming Capybara (targetSize: 1.7, ~40% submerged)
  const secondCapy = loadGLBModel('./assets/models/capybara.glb', {
    targetSize: 1.7,
    groundToZero: true,
    rotationY: 0.08,
    timeScale: 0.95,
  });
  const secondCapyBaseY = -0.37;
  secondCapy.container.position.set(-2.35, secondCapyBaseY, -5.6);
  group.add(secondCapy.container);
  modelUpdaters.push(secondCapy);

  // 3. River Otter (targetSize: 1.5, lively wetland companion)
  const otter = loadGLBModel('./assets/models/otter.glb', {
    targetSize: 1.5,
    groundToZero: true,
    rotationY: -0.18,
    timeScale: 1.15,
  });
  const otterBaseY = -0.26;
  otter.container.position.set(2.6, otterBaseY, -2.0);
  group.add(otter.container);
  modelUpdaters.push(otter);

  // 4. Aquatic Turtle (targetSize: 1.0, swimming near lily pads)
  const turtle = loadGLBModel('./assets/models/turtle.glb', {
    targetSize: 1.0,
    groundToZero: true,
    rotationY: 0.35,
    timeScale: 0.8,
  });
  const turtleBaseY = -0.18;
  turtle.container.position.set(3.4, turtleBaseY, 1.6);
  group.add(turtle.container);
  modelUpdaters.push(turtle);

  // Helper to update concentric wake rings behind a moving swimmer
  function updateWakePool(pool, anchorX, anchorZ, time, cycleSpeed, maxScale) {
    for (let i = 0; i < pool.length; i++) {
      const item = pool[i];
      const p = (time * cycleSpeed + item.phase) % 1;
      const s = 0.65 + p * maxScale;
      item.mesh.scale.set(s, 1, s * 1.15);
      // Trail slightly behind the swimmer as the ring expands
      item.mesh.position.set(anchorX, 0.032, anchorZ - p * 1.45);
      item.mat.opacity = Math.sin(p * Math.PI) * 0.48;
    }
  }

  // --- Scene Update ---
  function update(localTime, duration, camera, delta) {
    const dt = Math.min(delta || 0.016, 0.1);
    const t = localTime;
    const progress = duration > 0 ? Math.min(localTime / duration, 1) : 0;

    // Update GLB animations
    for (let i = 0; i < modelUpdaters.length; i++) {
      modelUpdaters[i].update(dt);
    }

    // Animate emerald-teal river waves
    for (let i = 0; i < waterPos.count; i++) {
      const vx = waterPos.getX(i);
      const vz = waterPos.getZ(i);
      const wave =
        Math.sin(vx * 0.32 + t * 1.6) * 0.055 +
        Math.cos(vz * 0.28 - t * 1.35) * 0.045 +
        Math.sin((vx + vz) * 0.18 + t * 2.1) * 0.025;
      waterPos.setY(i, baseWaterY[i] + wave);
    }
    waterPos.needsUpdate = true;

    // Animate sunlit water shimmers
    for (let i = 0; i < shimmers.length; i++) {
      const s = shimmers[i];
      const pulse = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
      s.mesh.material.opacity = 0.12 + pulse * 0.42;
      s.mesh.position.x = s.baseX + Math.sin(t * 0.7 + s.phase) * 0.35;
    }

    // Bob lily pads gently with water
    for (let i = 0; i < lilyPads.length; i++) {
      const lp = lilyPads[i];
      lp.mesh.position.y = 0.035 + Math.sin(t * 1.5 + lp.phase) * 0.025;
      lp.mesh.rotation.z = Math.sin(t * 1.1 + lp.phase) * 0.04;
      lp.mesh.rotation.x = Math.cos(t * 0.9 + lp.phase) * 0.03;
    }

    // Ambient concentric ripples
    for (let i = 0; i < ambientRipples.length; i++) {
      const r = ambientRipples[i];
      const p = (t * 0.32 + r.phase) % 1;
      const s = 0.5 + p * 3.8;
      r.mesh.scale.set(s, 1, s);
      r.mat.opacity = (1 - p) * 0.32;
    }

    // Move Lead Capybara smoothly forward (+Z) with swimming bob
    const leadZ = -3.5 + t * 0.72;
    const leadX = Math.sin(t * 0.45) * 0.32;
    leadCapy.container.position.set(
      leadX,
      leadCapyBaseY + Math.sin(t * 2.4) * 0.045,
      leadZ
    );
    leadCapy.container.rotation.z = Math.sin(t * 1.8) * 0.035;
    leadCapy.container.rotation.x = Math.cos(t * 2.4) * 0.025;
    updateWakePool(leadCapyWake, leadX, leadZ - 0.15, t, 0.55, 2.9);

    // Move Companion Capybara smoothly alongside/behind
    const secZ = -5.6 + t * 0.68;
    const secX = -2.35 + Math.cos(t * 0.4 + 0.8) * 0.35;
    secondCapy.container.position.set(
      secX,
      secondCapyBaseY + Math.sin(t * 2.6 + 1.2) * 0.04,
      secZ
    );
    secondCapy.container.rotation.z = Math.sin(t * 1.9 + 1.0) * 0.035;
    secondCapy.container.rotation.x = Math.cos(t * 2.6 + 1.2) * 0.022;
    updateWakePool(secondCapyWake, secX, secZ - 0.1, t, 0.58, 2.3);

    // Move River Otter playfully in a lively S-curve
    const otterZ = -2.0 + t * 0.84;
    const otterX = 2.6 + Math.sin(t * 1.1) * 0.65;
    otter.container.position.set(
      otterX,
      otterBaseY + Math.sin(t * 3.4) * 0.075,
      otterZ
    );
    otter.container.rotation.y = -0.18 + Math.cos(t * 1.1) * 0.22;
    otter.container.rotation.x = Math.cos(t * 3.4) * 0.06;
    updateWakePool(otterWake, otterX, otterZ - 0.1, t, 0.72, 2.1);

    // Move Aquatic Turtle steadily near the right lily pads
    const turtleZ = 1.6 + t * 0.36;
    const turtleX = 3.4 - Math.sin(t * 0.35) * 0.5;
    turtle.container.position.set(
      turtleX,
      turtleBaseY + Math.sin(t * 2.0 + 0.5) * 0.03,
      turtleZ
    );
    turtle.container.rotation.y = 0.25 - Math.cos(t * 0.35) * 0.12;
    updateWakePool(turtleWake, turtleX, turtleZ, t, 0.42, 1.5);

    // Smooth tracking camera gliding low over the river at a clear 3/4 front angle
    if (camera) {
      const camOffsetX = 3.6 - progress * 1.2 + Math.sin(t * 0.35) * 0.35;
      const camOffsetY = 1.85 + Math.sin(t * 0.5) * 0.12;
      const camOffsetZ = 5.4 - progress * 0.5;

      camera.position.set(
        leadX + camOffsetX,
        camOffsetY,
        leadZ + camOffsetZ
      );
      camera.lookAt(leadX - 0.25, 0.35, leadZ - 0.4);
    }
  }

  return {
    id: 'scene2',
    title: 'Masters of the Water',
    subtitle:
      'With webbed feet and eyes perched high on their heads, capybaras glide effortlessly through cool emerald waters.',
    callout: {
      heading: 'Semi-Aquatic Swimmer',
      sublabel: 'Pantanal River Channel',
      metric: '5 min',
      fact: 'Capybaras can stay submerged for up to five minutes to cool down or evade predators.',
    },
    atmosphere: 'bubbles',
    skyColor: 0x5ca4b8,
    fogColor: 0x4b8e9e,
    fogDensity: 0.012,
    group,
    update,
  };
}
