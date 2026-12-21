import { loadGLBModel } from '../engine/model_loader.js';

function createTwilightSkyTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#100f28');
  grad.addColorStop(0.26, '#1e1b3e');
  grad.addColorStop(0.45, '#47295c');
  grad.addColorStop(0.55, '#8c3f62');
  grad.addColorStop(0.64, '#dc6d49');
  grad.addColorStop(0.71, '#f9aa4d');
  grad.addColorStop(0.78, '#3d2846');
  grad.addColorStop(1.0, '#181429');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createScene(THREE, { raster2d }) {
  const group = new THREE.Group();

  // --- Lighting: Warm amber sunset rim + soft twilight fill so capybaras are clearly visible ---
  const hemiLight = new THREE.HemisphereLight(0x8e78c4, 0x453226, 1.25);
  group.add(hemiLight);

  // Low warm amber sunset rim light from across the river
  const sunsetRim = new THREE.DirectionalLight(0xff9b42, 2.4);
  sunsetRim.position.set(-10, 6.8, -24);
  sunsetRim.castShadow = true;
  sunsetRim.shadow.mapSize.set(1024, 1024);
  sunsetRim.shadow.camera.near = 2;
  sunsetRim.shadow.camera.far = 55;
  sunsetRim.shadow.camera.left = -16;
  sunsetRim.shadow.camera.right = 16;
  sunsetRim.shadow.camera.top = 12;
  sunsetRim.shadow.camera.bottom = -12;
  group.add(sunsetRim);

  // Soft twilight fill from front-right so the herd's faces & fur are clearly illuminated
  const twilightFill = new THREE.DirectionalLight(0xb2c2ff, 1.08);
  twilightFill.position.set(7.5, 6.2, 12.5);
  group.add(twilightFill);

  // Warm cozy dusk bounce near the huddled herd
  const herdWarmth = new THREE.PointLight(0xffb55a, 1.85, 16, 1.5);
  herdWarmth.position.set(0.1, 2.4, 4.2);
  group.add(herdWarmth);

  // --- Twilight Sky Dome ---
  const skyGeo = new THREE.SphereGeometry(115, 32, 20);
  const skyMat = new THREE.MeshBasicMaterial({
    map: createTwilightSkyTexture(THREE),
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);

  // --- Twinkling High Twilight Stars ---
  const starCount = 165;
  const starPos = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starMeta = [];
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.36;
    const r = 98;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 8;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const warmth = Math.random();
    starColors[i * 3] = 1.0;
    starColors[i * 3 + 1] = 0.9 + warmth * 0.08;
    starColors[i * 3 + 2] = 0.78 + warmth * 0.2;

    starMeta.push({
      phase: Math.random() * Math.PI * 2,
      speed: 1.2 + Math.random() * 2.6,
      baseR: starColors[i * 3],
      baseG: starColors[i * 3 + 1],
      baseB: starColors[i * 3 + 2],
    });
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.72,
    vertexColors: true,
    transparent: true,
    opacity: 0.75,
    fog: false,
    depthWrite: false,
  });
  group.add(new THREE.Points(starGeo, starMat));

  // --- Warm Low Sunset Orb & Halo ---
  const sunGroup = new THREE.Group();
  sunGroup.position.set(-4.5, 4.4, -56);
  const sunOrb = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xffd685, fog: false })
  );
  sunGroup.add(sunOrb);

  const sunGlowTex = raster2d.createGlowTexture(
    THREE,
    'rgba(255,215,130,1)',
    'rgba(255,110,45,0)'
  );
  const sunHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: sunGlowTex,
      color: 0xffa852,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  sunHalo.scale.set(28, 22, 1);
  sunGroup.add(sunHalo);
  group.add(sunGroup);

  // --- Glowing Sunset-Violet & Amber River ---
  const waterGeo = new THREE.PlaneGeometry(150, 90, 48, 32);
  waterGeo.rotateX(-Math.PI / 2);
  const waterBaseY = new Float32Array(waterGeo.attributes.position.count);
  for (let i = 0; i < waterBaseY.length; i++) {
    waterBaseY[i] = waterGeo.attributes.position.getY(i);
  }

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x2a1f45,
    emissive: 0x261538,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.35,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.set(0, 0.0, -24);
  water.receiveShadow = true;
  group.add(water);

  // Shimmering golden sunset path reflecting across the water
  const shimmerStrips = [];
  const shimmerMatBase = new THREE.MeshBasicMaterial({
    color: 0xffb357,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (let i = 0; i < 20; i++) {
    const t = i / 19;
    const z = -48 + t * 44;
    const width = 4.8 - t * 2.2 + Math.sin(i * 1.7) * 0.65;
    const length = 0.75 + (1 - t) * 1.25;
    const mat = shimmerMatBase.clone();
    mat.color.setHex(i % 3 === 0 ? 0xffd584 : 0xff9847);
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(width, length), mat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(-4.2 * (1 - t * 0.65), 0.035 + i * 0.0005, z);
    group.add(strip);
    shimmerStrips.push({
      mesh: strip,
      baseX: strip.position.x,
      phase: i * 0.65,
      baseOpacity: 0.18 + (1 - t) * 0.28,
    });
  }

  // --- Foreground Grassy Riverbank & Distant Shoreline ---
  const grassTex = raster2d.createGrassTexture(THREE);
  grassTex.repeat.set(8, 5);

  const bankGeo = new THREE.PlaneGeometry(46, 22, 36, 18);
  bankGeo.rotateX(-Math.PI / 2);
  const bankPos = bankGeo.attributes.position;
  for (let i = 0; i < bankPos.count; i++) {
    const x = bankPos.getX(i);
    const z = bankPos.getZ(i); // -11 (water edge) to +11 (behind herd)
    const shoreFactor = Math.max(0, Math.min(1, (z + 7.5) / 6.5));
    const curveOffset = Math.sin(x * 0.16) * 0.9;
    const slope = Math.max(0, Math.min(1, (z + 7.0 + curveOffset) / 6.0));
    const gentleMound = Math.sin(x * 0.25) * 0.08 + Math.cos(z * 0.35) * 0.06;
    const y = -0.35 + slope * 0.72 + (shoreFactor > 0.2 ? gentleMound : 0);
    bankPos.setY(i, y);
  }
  bankGeo.computeVertexNormals();

  const bankMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    color: 0x5d6947,
    roughness: 0.92,
    metalness: 0.02,
  });
  const bank = new THREE.Mesh(bankGeo, bankMat);
  bank.position.set(0, 0.0, 6.2);
  bank.receiveShadow = true;
  group.add(bank);

  // Distant misty side bank peninsula for the silhouetted marsh deer
  const mistyBankMat = new THREE.MeshStandardMaterial({
    color: 0x262139,
    roughness: 0.95,
  });
  const mistyBank = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 5.4, 0.7, 16),
    mistyBankMat
  );
  mistyBank.position.set(7.8, 0.02, -16.2);
  mistyBank.scale.set(1.25, 1.0, 0.78);
  mistyBank.receiveShadow = true;
  group.add(mistyBank);

  // Distant dark violet shoreline across the river
  const farShore = new THREE.Mesh(
    new THREE.BoxGeometry(120, 2.2, 8),
    new THREE.MeshStandardMaterial({
      color: 0x1a152e,
      roughness: 0.95,
    })
  );
  farShore.position.set(0, 0.2, -52);
  group.add(farShore);

  // Smooth river stones along the water's edge
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x4b4352,
    roughness: 0.85,
  });
  const stoneCoords = [
    [-3.6, 0.08, 0.5, 0.65, 0.32, 0.5],
    [-2.8, 0.06, 0.9, 0.45, 0.24, 0.38],
    [2.9, 0.09, 0.7, 0.58, 0.28, 0.48],
    [3.8, 0.07, 1.1, 0.42, 0.22, 0.36],
    [-0.4, 0.05, 0.3, 0.36, 0.18, 0.32],
  ];
  for (const [x, y, z, sx, sy, sz] of stoneCoords) {
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), stoneMat);
    stone.position.set(x, y, z);
    stone.scale.set(sx, sy, sz);
    stone.rotation.y = x * 1.3;
    stone.receiveShadow = true;
    group.add(stone);
  }

  // --- Silhouetted Swaying Tropical Palm Trees Framing the Riverbank ---
  const animatedModels = [];
  const swayingTrees = [];
  const treePlacements = [
    { x: -8.6, y: 0.25, z: -0.6, size: 8.8, rotY: 0.4, phase: 0.0 },
    { x: -11.4, y: 0.35, z: 3.4, size: 10.2, rotY: 1.5, phase: 1.1 },
    { x: 8.8, y: 0.25, z: -1.1, size: 9.2, rotY: -0.7, phase: 2.2 },
    { x: 11.6, y: 0.35, z: 2.9, size: 10.4, rotY: 2.3, phase: 3.0 },
    { x: -15.5, y: 0.15, z: -12.0, size: 11.0, rotY: 0.9, phase: 1.7 },
    { x: 16.0, y: 0.15, z: -14.5, size: 11.2, rotY: -1.4, phase: 2.6 },
  ];

  for (const tp of treePlacements) {
    const tree = loadGLBModel('./assets/models/tree.glb', {
      targetSize: tp.size,
      groundToZero: true,
      rotationY: tp.rotY,
      tintColor: 0x2a243b,
      roughnessOverride: 0.92,
    });
    tree.container.position.set(tp.x, tp.y, tp.z);
    group.add(tree.container);
    animatedModels.push(tree);
    swayingTrees.push({ container: tree.container, phase: tp.phase });
  }

  // --- Swaying Reeds & Cattails Along the Bank ---
  const reedClusters = [];
  const reedStemMat = new THREE.MeshStandardMaterial({
    color: 0x2e3b2d,
    roughness: 0.88,
  });
  const cattailMat = new THREE.MeshStandardMaterial({
    color: 0x452b22,
    roughness: 0.9,
  });

  const reedPositions = [
    [-5.6, 0.18, 1.4],
    [-4.9, 0.2, 2.2],
    [-6.4, 0.22, 3.3],
    [5.4, 0.18, 1.2],
    [4.7, 0.22, 2.1],
    [6.3, 0.24, 3.5],
    [-3.9, 0.12, 0.4],
    [4.1, 0.12, 0.5],
  ];

  reedPositions.forEach(([rx, ry, rz], clusterIdx) => {
    const cluster = new THREE.Group();
    cluster.position.set(rx, ry, rz);
    const bladeCount = 7;
    for (let b = 0; b < bladeCount; b++) {
      const h = 1.2 + ((b * 0.27 + clusterIdx * 0.19) % 0.95);
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.032, h, 5),
        reedStemMat
      );
      const angle = (b / bladeCount) * Math.PI * 2;
      const dist = 0.08 + (b % 3) * 0.14;
      stem.position.set(Math.cos(angle) * dist, h * 0.5, Math.sin(angle) * dist);
      stem.rotation.z = (Math.random() - 0.5) * 0.22;
      stem.rotation.x = (Math.random() - 0.5) * 0.18;
      cluster.add(stem);

      if (b % 3 === 0) {
        const head = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.042, 0.22, 4, 6),
          cattailMat
        );
        head.position.set(stem.position.x, h - 0.18, stem.position.z);
        cluster.add(head);
      }
    }
    group.add(cluster);
    reedClusters.push({ group: cluster, phase: clusterIdx * 0.9 });
  });

  // --- Lively Huddled Herd of 4 Capybaras (3 Adults + 1 Playful Baby) ---
  const capySpecs = [
    { x: -1.05, y: 0.33, z: 3.5, targetSize: 2.3, rotY: 0.48, phase: 0.0, isBaby: false },
    { x: 1.15, y: 0.33, z: 3.25, targetSize: 2.0, rotY: -0.52, phase: 1.4, isBaby: false },
    { x: -2.35, y: 0.35, z: 4.35, targetSize: 1.85, rotY: 0.68, phase: 2.7, isBaby: false },
    { x: 0.08, y: 0.34, z: 4.35, targetSize: 1.1, rotY: -0.15, phase: 3.9, isBaby: true },
  ];

  const herd = [];
  for (const spec of capySpecs) {
    const capy = loadGLBModel('./assets/models/capybara.glb', {
      targetSize: spec.targetSize,
      groundToZero: true,
      rotationY: spec.rotY,
      emissiveColor: 0x3a2414,
      emissiveIntensity: 0.18,
      roughnessOverride: 0.78,
      timeScale: spec.isBaby ? 1.05 : 0.7,
    });
    capy.container.position.set(spec.x, spec.y, spec.z);
    group.add(capy.container);
    animatedModels.push(capy);
    herd.push({
      container: capy.container,
      baseX: spec.x,
      baseY: spec.y,
      baseZ: spec.z,
      baseRotY: spec.rotY,
      phase: spec.phase,
      isBaby: spec.isBaby,
    });
  }

  // --- 3 Animated Storks Flying Home Across the Glowing Sunset Sky ---
  const storkSpecs = [
    { startX: 20, endX: -24, baseY: 9.2, baseZ: -25.0, phase: 0.0, timeScale: 1.0 },
    { startX: 23.8, endX: -20.2, baseY: 10.3, baseZ: -28.2, phase: 1.1, timeScale: 0.92 },
    { startX: 22.6, endX: -21.4, baseY: 8.3, baseZ: -22.5, phase: 2.3, timeScale: 1.08 },
  ];

  const storks = [];
  for (const sp of storkSpecs) {
    const stork = loadGLBModel('./assets/models/bird.glb', {
      targetSize: 1.9,
      groundToZero: false,
      rotationY: -Math.PI / 2,
      preferredClip: 'storkFly_B_',
      timeScale: sp.timeScale,
      emissiveColor: 0x4a2818,
      emissiveIntensity: 0.24,
      roughnessOverride: 0.82,
    });
    stork.container.position.set(sp.startX, sp.baseY, sp.baseZ);
    group.add(stork.container);
    animatedModels.push(stork);
    storks.push({ container: stork.container, ...sp });
  }

  // --- Rigged Marsh Deer Silhouetted Gently on the Distant Misty Bank ---
  const marshDeer = loadGLBModel('./assets/models/deer_animated.glb', {
    targetSize: 2.3,
    groundToZero: true,
    rotationY: -1.15,
    preferredClip: 'Idle',
    timeScale: 0.85,
    tintColor: 0x2c243d,
    emissiveColor: 0x3b2218,
    emissiveIntensity: 0.16,
    roughnessOverride: 0.88,
  });
  marshDeer.container.position.set(7.5, 0.34, -16.0);
  group.add(marshDeer.container);
  animatedModels.push(marshDeer);

  // --- Dense Pulsing 3D Firefly Cloud Swirling Around Herd & Water ---
  const fireflyCount = 260;
  const fireflyPositions = new Float32Array(fireflyCount * 3);
  const fireflyColors = new Float32Array(fireflyCount * 3);
  const fireflyData = [];

  for (let i = 0; i < fireflyCount; i++) {
    const nearHerd = i < 110;
    const x = nearHerd
      ? (Math.random() - 0.5) * 9.5
      : (Math.random() - 0.5) * 28;
    const y = nearHerd
      ? 0.55 + Math.random() * 3.4
      : 0.5 + Math.random() * 5.8;
    const z = nearHerd
      ? 1.2 + Math.random() * 5.8
      : -16 + Math.random() * 25;

    fireflyPositions[i * 3] = x;
    fireflyPositions[i * 3 + 1] = y;
    fireflyPositions[i * 3 + 2] = z;

    fireflyColors[i * 3] = 1.0;
    fireflyColors[i * 3 + 1] = 0.92;
    fireflyColors[i * 3 + 2] = 0.45;

    fireflyData.push({
      baseX: x,
      baseY: y,
      baseZ: z,
      swirlRadius: nearHerd ? 0.35 + Math.random() * 0.75 : 0.45 + Math.random() * 0.95,
      driftAmpY: 0.2 + Math.random() * 0.5,
      speed: 0.5 + Math.random() * 0.95,
      pulseSpeed: 1.5 + Math.random() * 2.6,
      phase: Math.random() * Math.PI * 2,
      warmTint: Math.random() * 0.22,
    });
  }

  const fireflyGeo = new THREE.BufferGeometry();
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPositions, 3));
  fireflyGeo.setAttribute('color', new THREE.BufferAttribute(fireflyColors, 3));

  const fireflyTex = raster2d.createGlowTexture(
    THREE,
    'rgba(255,248,175,1)',
    'rgba(255,205,65,0)'
  );
  const fireflyMat = new THREE.PointsMaterial({
    map: fireflyTex,
    size: 0.44,
    vertexColors: true,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const fireflyCloud = new THREE.Points(fireflyGeo, fireflyMat);
  group.add(fireflyCloud);

  // --- Update Loop ---
  function update(localTime, duration, camera, delta) {
    const dt = Math.min(delta || 0.016, 0.05);
    const t = Math.max(0, Math.min(1, localTime / Math.max(duration, 0.001)));
    const ease = 0.5 - 0.5 * Math.cos(t * Math.PI);

    // Update all GLB skeletal/keyframe animations
    for (const m of animatedModels) {
      m.update(dt);
    }

    // Expressive cozy herd motion: adults breathing/nodding/turning toward each other, baby playfully waddling & nuzzling
    for (const member of herd) {
      if (member.isBaby) {
        const waddleCycle = localTime * 0.72;
        const offsetX = Math.sin(waddleCycle) * 0.78;
        const offsetZ = Math.sin(waddleCycle * 2.0) * 0.28;
        const hop = Math.abs(Math.sin(localTime * 4.4)) * 0.045;

        member.container.position.set(
          member.baseX + offsetX,
          member.baseY + hop,
          member.baseZ + offsetZ
        );
        // Turn gently toward whichever adult the baby is nuzzling
        const dirSign = Math.cos(waddleCycle);
        member.container.rotation.y = member.baseRotY + dirSign * 0.42;
        member.container.rotation.z = Math.sin(localTime * 4.4) * 0.065;
        member.container.rotation.x = Math.sin(localTime * 2.6) * 0.045;
      } else {
        const breath = Math.sin(localTime * 1.55 + member.phase);
        const nod = Math.sin(localTime * 1.05 + member.phase * 1.4);
        const turn = Math.sin(localTime * 0.55 + member.phase * 0.9);

        member.container.position.y = member.baseY + breath * 0.016;
        member.container.scale.set(
          1.0 + breath * 0.008,
          1.0 + breath * 0.014,
          1.0 + breath * 0.008
        );
        member.container.rotation.x = nod * 0.045;
        member.container.rotation.y = member.baseRotY + turn * 0.14;
        member.container.rotation.z = Math.cos(localTime * 0.8 + member.phase) * 0.022;
      }
    }

    // 3 storks gliding home across the glowing purple-gold sunset sky
    for (const s of storks) {
      const flightT = (t * 0.92 + (s.phase * 0.03)) % 1.0;
      const sx = s.startX + (s.endX - s.startX) * flightT;
      const sy = s.baseY + Math.sin(localTime * 1.15 + s.phase) * 0.45;
      const sz = s.baseZ + Math.cos(localTime * 0.65 + s.phase) * 0.8;
      s.container.position.set(sx, sy, sz);
      s.container.rotation.z = Math.sin(localTime * 0.9 + s.phase) * 0.07;
      s.container.rotation.x = Math.cos(localTime * 1.15 + s.phase) * 0.04;
    }

    // Gentle twilight silhouette poise for the marsh deer on the distant misty bank
    marshDeer.container.rotation.y = Math.sin(localTime * 0.35) * 0.08;

    // Gentle ripples on the twilight river
    const wPos = waterGeo.attributes.position;
    for (let i = 0; i < wPos.count; i++) {
      const wx = wPos.getX(i);
      const wz = wPos.getZ(i);
      const wave =
        Math.sin(wx * 0.28 + localTime * 1.15) * 0.048 +
        Math.cos(wz * 0.34 - localTime * 0.92) * 0.036;
      wPos.setY(i, waterBaseY[i] + wave);
    }
    wPos.needsUpdate = true;

    // Shimmering golden reflection path across the water
    for (const s of shimmerStrips) {
      const shimmer = 0.5 + 0.5 * Math.sin(localTime * 2.2 + s.phase);
      s.mesh.position.x = s.baseX + Math.sin(localTime * 0.95 + s.phase) * 0.38;
      s.mesh.scale.x = 0.85 + shimmer * 0.34;
      s.mesh.material.opacity = s.baseOpacity * (0.62 + shimmer * 0.56);
    }

    // Subtle sunset halo pulse & warm herd light flicker
    sunHalo.material.opacity = 0.68 + Math.sin(localTime * 0.8) * 0.07;
    herdWarmth.intensity = 1.8 + Math.sin(localTime * 1.6) * 0.14;

    // Twinkling twilight stars
    const sCol = starGeo.attributes.color;
    for (let i = 0; i < starCount; i++) {
      const m = starMeta[i];
      const twinkle = 0.52 + 0.48 * Math.sin(localTime * m.speed + m.phase);
      sCol.setXYZ(i, m.baseR * twinkle, m.baseG * twinkle, m.baseB * twinkle);
    }
    sCol.needsUpdate = true;

    // Soft evening breeze in the silhouetted palms and reeds
    for (const tree of swayingTrees) {
      tree.container.rotation.z = Math.sin(localTime * 0.72 + tree.phase) * 0.022;
      tree.container.rotation.x = Math.cos(localTime * 0.54 + tree.phase) * 0.014;
    }
    for (const rc of reedClusters) {
      rc.group.rotation.z = Math.sin(localTime * 1.18 + rc.phase) * 0.05;
      rc.group.rotation.x = Math.cos(localTime * 0.88 + rc.phase) * 0.028;
    }

    // Dense swirling & pulsing 3D fireflies
    const fPos = fireflyGeo.attributes.position;
    const fCol = fireflyGeo.attributes.color;
    for (let i = 0; i < fireflyCount; i++) {
      const d = fireflyData[i];
      const angle = localTime * d.speed + d.phase;
      const fx = d.baseX + Math.cos(angle) * d.swirlRadius;
      const fy =
        d.baseY +
        Math.sin(angle * 0.85 + d.phase * 0.7) * d.driftAmpY +
        Math.sin(localTime * 0.3 + d.phase) * 0.18;
      const fz = d.baseZ + Math.sin(angle * 0.75) * d.swirlRadius;
      fPos.setXYZ(i, fx, fy, fz);

      const pulse =
        0.24 +
        0.76 * Math.pow(0.5 + 0.5 * Math.sin(localTime * d.pulseSpeed + d.phase), 1.5);
      fCol.setXYZ(i, pulse, pulse * (0.92 - d.warmTint), pulse * 0.34);
    }
    fPos.needsUpdate = true;
    fCol.needsUpdate = true;

    // Serene sweeping pull-back and gentle rise camera ending on a wide twilight portrait
    const camX = 0.65 + (-0.45 - 0.65) * ease;
    const camY = 2.05 + (3.75 - 2.05) * ease;
    const camZ = 8.3 + (13.8 - 8.3) * ease;
    camera.position.set(camX, camY, camZ);

    const lookX = -0.15 + (-0.3 - -0.15) * ease;
    const lookY = 1.25 + (1.85 - 1.25) * ease;
    const lookZ = 3.1 + (-0.2 - 3.1) * ease;
    camera.lookAt(lookX, lookY, lookZ);
  }

  return {
    id: 'scene5',
    title: 'Hoàng Hôn & Đom Đóm',
    subtitle:
      'Khi hoàng hôn buông xuống mặt sông, cả đàn capybara quây quần bên nhau giữa bầu trời lung linh ánh đom đóm.',
    callout: {
      heading: 'Đời Sống Bầy Đàn',
      sublabel: 'Hoàng Hôn Pantanal',
      metric: '10–20 con',
      fact: 'Vào lúc chạng vạng, capybara thường quây quần thành bầy để giữ ấm và bảo vệ nhau.',
    },
    atmosphere: 'fireflies',
    skyColor: 0x1c1b3a,
    fogColor: 0x2a2344,
    fogDensity: 0.015,
    group,
    update,
  };
}
