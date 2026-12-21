import { loadGLBModel } from '../engine/model_loader.js';

export function createScene(THREE, { raster2d }) {
  const group = new THREE.Group();
  const animatedModels = [];

  // ── Lighting: sun-dappled warm key + crisp rim light ──────────────────────
  const hemiLight = new THREE.HemisphereLight(0xcff0df, 0x3b593c, 0.95);
  group.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff1d0, 2.35);
  keyLight.position.set(7, 11, 8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 38;
  keyLight.shadow.camera.left = -14;
  keyLight.shadow.camera.right = 14;
  keyLight.shadow.camera.top = 14;
  keyLight.shadow.camera.bottom = -14;
  keyLight.shadow.bias = -0.0005;
  group.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffe0a3, 1.45);
  rimLight.position.set(-6, 5.5, -7);
  group.add(rimLight);

  const fillLight = new THREE.PointLight(0x9be2c4, 0.65, 16);
  fillLight.position.set(3.5, 2.2, 4.5);
  group.add(fillLight);

  // ── Mossy Meadow Terrain ──────────────────────────────────────────────────
  const grassTex = raster2d.createGrassTexture(THREE);
  grassTex.wrapS = THREE.RepeatWrapping;
  grassTex.wrapT = THREE.RepeatWrapping;
  grassTex.repeat.set(9, 9);

  const groundGeo = new THREE.PlaneGeometry(52, 52, 64, 64);
  const posAttr = groundGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    // Keep the central resting clearing flat, gently slope toward stream on +X/+Z
    const distCenter = Math.hypot(x, y);
    const mound = Math.sin(x * 0.22) * Math.cos(y * 0.2) * 0.28;
    const streamDip = Math.exp(-Math.pow((x - 5.2 - Math.sin(y * 0.18) * 1.4) / 2.6, 2)) * -0.55;
    const blend = THREE.MathUtils.smoothstep(distCenter, 2.2, 6.0);
    posAttr.setZ(i, mound * blend + streamDip);
  }
  groundGeo.computeVertexNormals();

  const groundMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    color: 0x8fc47a,
    roughness: 0.92,
    metalness: 0.02,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Soft mossy pad under the hero capybara
  const mossPadGeo = new THREE.CylinderGeometry(2.35, 2.7, 0.08, 28);
  const mossPadMat = new THREE.MeshStandardMaterial({
    color: 0x5c8f4b,
    roughness: 0.95,
  });
  const mossPad = new THREE.Mesh(mossPadGeo, mossPadMat);
  mossPad.position.set(0, 0.01, 0);
  mossPad.receiveShadow = true;
  group.add(mossPad);

  // ── Gentle Stream Edge ────────────────────────────────────────────────────
  const streamGeo = new THREE.PlaneGeometry(6.8, 48, 16, 48);
  const streamMat = new THREE.MeshStandardMaterial({
    color: 0x3b9a8e,
    emissive: 0x103835,
    emissiveIntensity: 0.25,
    roughness: 0.18,
    metalness: 0.22,
    transparent: true,
    opacity: 0.86,
  });
  const stream = new THREE.Mesh(streamGeo, streamMat);
  stream.rotation.x = -Math.PI / 2;
  stream.position.set(5.4, -0.18, 0);
  stream.receiveShadow = true;
  group.add(stream);

  // Subtle sun-dappled water glints along the stream
  const glintGroup = new THREE.Group();
  const glintGeo = new THREE.CircleGeometry(0.18, 12);
  const glintMat = new THREE.MeshBasicMaterial({
    color: 0xe6fff5,
    transparent: true,
    opacity: 0.35,
  });
  const glints = [];
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Mesh(glintGeo, glintMat.clone());
    g.rotation.x = -Math.PI / 2;
    const zPos = -11 + i * 1.7;
    const xPos = 4.3 + Math.sin(i * 1.9) * 1.1;
    g.position.set(xPos, -0.16, zPos);
    g.scale.set(1.8, 0.45, 1);
    glintGroup.add(g);
    glints.push({ mesh: g, phase: i * 0.73, baseX: xPos });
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

  // ── Wildflowers & Reeds ───────────────────────────────────────────────────
  const stemGeo = new THREE.CylinderGeometry(0.015, 0.022, 0.32, 5);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x457d3b, roughness: 0.85 });
  const petalGeo = new THREE.SphereGeometry(0.065, 7, 6);
  const flowerColors = [0xffe066, 0xff9f68, 0xf7f4ea, 0xd4a5ff, 0xff7b89];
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
      const hScale = 0.8 + ((cIdx + f) % 3) * 0.25;
      stem.scale.y = hScale;
      stem.position.y = 0.16 * hScale;
      flowerNode.add(stem);

      const bloomMat = new THREE.MeshStandardMaterial({
        color: flowerColors[(cIdx + f) % flowerColors.length],
        roughness: 0.55,
      });
      const bloom = new THREE.Mesh(petalGeo, bloomMat);
      bloom.scale.set(1.1, 0.6, 1.1);
      bloom.position.y = 0.33 * hScale;
      flowerNode.add(bloom);

      group.add(flowerNode);
      wildflowers.push({ node: flowerNode, phase: cIdx * 1.1 + f * 0.5 });
    }
  });

  // ── Background Tropical Palm Trees ────────────────────────────────────────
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

  palmPlacements.forEach((p) => {
    const palm = loadGLBModel('./assets/models/tree.glb', {
      targetSize: p.size,
      groundToZero: true,
      rotationY: p.ry,
    });
    palm.container.position.set(p.x, 0, p.z);
    group.add(palm.container);
    animatedModels.push(palm);
  });

  // ── Hero Capybara (Center Foreground, 3/4 Front Angle) ───────────────────
  const heroCapybara = loadGLBModel('./assets/models/capybara.glb', {
    targetSize: 2.5,
    groundToZero: true,
    rotationY: 0.52,
    roughnessOverride: 0.85,
  });
  heroCapybara.container.position.set(0, 0.04, 0);
  group.add(heroCapybara.container);
  animatedModels.push(heroCapybara);

  // ── Second Smaller Capybara Relaxing Nearby ──────────────────────────────
  const companionCapybara = loadGLBModel('./assets/models/capybara.glb', {
    targetSize: 1.6,
    groundToZero: true,
    rotationY: 1.15,
    roughnessOverride: 0.86,
  });
  companionCapybara.container.position.set(-2.7, 0.02, -1.55);
  group.add(companionCapybara.container);
  animatedModels.push(companionCapybara);

  // ── Parrot 1: Fluttering Gently Right Above/Near Hero Capybara's Back ────
  const perchParrot = loadGLBModel('./assets/models/parrot.glb', {
    targetSize: 0.85,
    groundToZero: false,
    preferredClip: 'parrot_A_',
    timeScale: 0.85,
  });
  perchParrot.container.position.set(-0.08, 1.55, -0.05);
  group.add(perchParrot.container);
  animatedModels.push(perchParrot);

  // ── Parrot 2: Circling Gracefully in the Sunlit Clearing ─────────────────
  const circlingParrot = loadGLBModel('./assets/models/parrot.glb', {
    targetSize: 0.85,
    groundToZero: false,
    preferredClip: 'parrot_A_',
    timeScale: 1.05,
  });
  circlingParrot.container.position.set(3.4, 3.0, -1.2);
  group.add(circlingParrot.container);
  animatedModels.push(circlingParrot);

  // ── Stork: Soaring in the Background ──────────────────────────────────────
  const stork = loadGLBModel('./assets/models/bird.glb', {
    targetSize: 1.8,
    groundToZero: false,
    preferredClip: 'storkFly_B_',
    timeScale: 0.8,
  });
  stork.container.position.set(-5.0, 6.2, -10.0);
  group.add(stork.container);
  animatedModels.push(stork);

  // ── Update Loop ───────────────────────────────────────────────────────────
  const lookTarget = new THREE.Vector3(0, 0.92, -0.05);

  function update(localTime, duration, camera, delta) {
    const dt = Math.min(delta || 0.016, 0.1);
    for (let i = 0; i < animatedModels.length; i++) {
      animatedModels[i].update(dt);
    }

    const progress = duration > 0 ? THREE.MathUtils.clamp(localTime / duration, 0, 1) : 0;

    // Gentle breathing animation on hero & companion capybaras
    const heroBreath = Math.sin(localTime * 1.45);
    heroCapybara.container.scale.set(
      1 + heroBreath * 0.014,
      1 + heroBreath * 0.022,
      1 + heroBreath * 0.014
    );

    const compBreath = Math.sin(localTime * 1.3 + 1.4);
    companionCapybara.container.scale.set(
      1 + compBreath * 0.015,
      1 + compBreath * 0.024,
      1 + compBreath * 0.015
    );

    // Parrot 1: gentle hover/flutter right above the hero capybara's back
    const p1HoverY = 1.56 + Math.sin(localTime * 2.4) * 0.14;
    const p1DriftX = -0.06 + Math.sin(localTime * 0.95) * 0.22;
    const p1DriftZ = -0.04 + Math.cos(localTime * 1.15) * 0.16;
    perchParrot.container.position.set(p1DriftX, p1HoverY, p1DriftZ);
    perchParrot.container.rotation.y = 0.55 + Math.sin(localTime * 0.7) * 0.32;
    perchParrot.container.rotation.z = Math.sin(localTime * 1.9) * 0.08;

    // Parrot 2: graceful circular flight in the sunlit clearing
    const orbitAngle = localTime * 0.52 + 0.6;
    const orbitRx = 4.2;
    const orbitRz = 3.2;
    const p2X = Math.cos(orbitAngle) * orbitRx + 0.4;
    const p2Z = Math.sin(orbitAngle) * orbitRz - 0.8;
    const p2Y = 3.05 + Math.sin(localTime * 1.4) * 0.35;
    const nextAngle = orbitAngle + 0.05;
    const p2NextX = Math.cos(nextAngle) * orbitRx + 0.4;
    const p2NextZ = Math.sin(nextAngle) * orbitRz - 0.8;
    circlingParrot.container.position.set(p2X, p2Y, p2Z);
    circlingParrot.container.rotation.y = Math.atan2(p2NextX - p2X, p2NextZ - p2Z);
    circlingParrot.container.rotation.z = 0.22;

    // Stork: wide, calm soaring arc in the background
    const storkAngle = localTime * 0.22 + 2.1;
    const storkRx = 11.5;
    const storkRz = 6.0;
    const sX = Math.cos(storkAngle) * storkRx;
    const sZ = -11.0 + Math.sin(storkAngle) * storkRz;
    const sY = 6.2 + Math.sin(localTime * 0.7) * 0.45;
    const sNextAngle = storkAngle + 0.04;
    const sNextX = Math.cos(sNextAngle) * storkRx;
    const sNextZ = -11.0 + Math.sin(sNextAngle) * storkRz;
    stork.container.position.set(sX, sY, sZ);
    stork.container.rotation.y = Math.atan2(sNextX - sX, sNextZ - sZ);
    stork.container.rotation.z = 0.14;

    // Subtle breeze on wildflowers & shimmer on stream glints
    for (let i = 0; i < wildflowers.length; i++) {
      const wf = wildflowers[i];
      wf.node.rotation.z = Math.sin(localTime * 1.6 + wf.phase) * 0.06;
    }
    for (let i = 0; i < glints.length; i++) {
      const gl = glints[i];
      gl.mesh.material.opacity = 0.18 + (Math.sin(localTime * 2.2 + gl.phase) * 0.5 + 0.5) * 0.28;
      gl.mesh.position.x = gl.baseX + Math.sin(localTime * 0.8 + gl.phase) * 0.08;
    }

    // Slow, intimate orbiting hero camera (crisp 3/4 front close-up)
    const camAngle = THREE.MathUtils.lerp(0.62, -0.42, progress);
    const camRadius = THREE.MathUtils.lerp(4.7, 4.15, Math.sin(progress * Math.PI));
    const camY = 1.82 + Math.sin(localTime * 0.35) * 0.12;
    camera.position.set(
      Math.sin(camAngle) * camRadius,
      camY,
      Math.cos(camAngle) * camRadius
    );
    lookTarget.set(
      THREE.MathUtils.lerp(-0.08, -0.22, progress),
      0.95 + Math.sin(localTime * 0.4) * 0.04,
      -0.08
    );
    camera.lookAt(lookTarget);
  }

  return {
    id: 'scene3',
    title: "Nature's Gentle Host",
    subtitle:
      "Known as nature's gentlest host, a calm capybara rests on the mossy shore while wetland birds perch peacefully on its back.",
    callout: {
      heading: 'Symbiotic Harmony',
      sublabel: 'Mutual Wildlife Bond',
      metric: '100% Chill',
      fact: 'Birds ride on capybaras to spot insects and keep watch, while grooming their fur.',
    },
    atmosphere: 'dust',
    skyColor: 0x7cb89b,
    fogColor: 0x6ca388,
    fogDensity: 0.013,
    group,
    update,
  };
}
