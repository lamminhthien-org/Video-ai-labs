import { loadGLBModel } from '../engine/model_loader.js';

function createTwilightSkyTexture(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#12112b');
  grad.addColorStop(0.28, '#1e1b3d');
  grad.addColorStop(0.46, '#432856');
  grad.addColorStop(0.56, '#873d5e');
  grad.addColorStop(0.64, '#d96c4a');
  grad.addColorStop(0.71, '#f7a54a');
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
  const sunsetRim = new THREE.DirectionalLight(0xff9b42, 2.35);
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
  const twilightFill = new THREE.DirectionalLight(0xb2c2ff, 1.05);
  twilightFill.position.set(7.5, 6.2, 12.5);
  group.add(twilightFill);

  // Warm cozy dusk bounce near the huddled herd
  const herdWarmth = new THREE.PointLight(0xffb55a, 1.7, 16, 1.5);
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

  // Subtle high twilight stars
  const starCount = 120;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.34;
    const r = 98;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 8;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xffeccf,
    size: 0.65,
    transparent: true,
    opacity: 0.55,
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
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (let i = 0; i < 18; i++) {
    const t = i / 17;
    const z = -48 + t * 44;
    const width = 4.6 - t * 2.2 + Math.sin(i * 1.7) * 0.6;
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
      baseScaleX: 1,
      phase: i * 0.65,
      baseOpacity: 0.16 + (1 - t) * 0.28,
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

  // --- Silhouetted Tropical Palm Trees Framing the Riverbank ---
  const animatedModels = [];
  const treePlacements = [
    { x: -8.6, y: 0.25, z: -0.6, size: 8.8, rotY: 0.4 },
    { x: -11.4, y: 0.35, z: 3.4, size: 10.2, rotY: 1.5 },
    { x: 8.8, y: 0.25, z: -1.1, size: 9.2, rotY: -0.7 },
    { x: 11.6, y: 0.35, z: 2.9, size: 10.4, rotY: 2.3 },
    { x: -15.5, y: 0.15, z: -12.0, size: 11.0, rotY: 0.9 },
    { x: 16.0, y: 0.15, z: -14.5, size: 11.2, rotY: -1.4 },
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

  // --- Cozy Herd of 4 Capybaras Huddled Peacefully Together (3/4 toward camera) ---
  const capySpecs = [
    { x: -0.9, y: 0.33, z: 3.55, targetSize: 2.3, rotY: 0.45, phase: 0.0 },
    { x: 1.05, y: 0.33, z: 3.25, targetSize: 2.0, rotY: -0.5, phase: 1.4 },
    { x: -2.25, y: 0.35, z: 4.35, targetSize: 1.8, rotY: 0.62, phase: 2.7 },
    { x: 0.12, y: 0.34, z: 4.5, targetSize: 1.1, rotY: -0.18, phase: 3.9 },
  ];

  const herd = [];
  for (const spec of capySpecs) {
    const capy = loadGLBModel('./assets/models/capybara.glb', {
      targetSize: spec.targetSize,
      groundToZero: true,
      rotationY: spec.rotY,
      emissiveColor: 0x3a2414,
      emissiveIntensity: 0.16,
      roughnessOverride: 0.78,
      timeScale: 0.65,
    });
    capy.container.position.set(spec.x, spec.y, spec.z);
    group.add(capy.container);
    animatedModels.push(capy);
    herd.push({
      container: capy.container,
      baseY: spec.y,
      baseRotY: spec.rotY,
      phase: spec.phase,
    });
  }

  // --- 3D Glowing Firefly Particle Cloud ---
  const fireflyCount = 150;
  const fireflyPositions = new Float32Array(fireflyCount * 3);
  const fireflyColors = new Float32Array(fireflyCount * 3);
  const fireflyData = [];

  for (let i = 0; i < fireflyCount; i++) {
    const x = (Math.random() - 0.5) * 24;
    const y = 0.55 + Math.random() * 5.2;
    const z = -10 + Math.random() * 19;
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
      driftAmpX: 0.25 + Math.random() * 0.65,
      driftAmpY: 0.18 + Math.random() * 0.45,
      driftAmpZ: 0.2 + Math.random() * 0.5,
      speed: 0.45 + Math.random() * 0.85,
      pulseSpeed: 1.4 + Math.random() * 2.4,
      phase: Math.random() * Math.PI * 2,
      warmTint: Math.random() * 0.2,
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
    size: 0.42,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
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

    // Update GLB animations
    for (const m of animatedModels) {
      m.update(dt);
    }

    // Gentle breathing / settling motion for the huddled capybaras
    for (const member of herd) {
      const breath = Math.sin(localTime * 1.45 + member.phase);
      member.container.position.y = member.baseY + breath * 0.012;
      member.container.scale.setScalar(1.0 + breath * 0.008);
    }

    // Gentle ripples on the twilight river
    const wPos = waterGeo.attributes.position;
    for (let i = 0; i < wPos.count; i++) {
      const wx = wPos.getX(i);
      const wz = wPos.getZ(i);
      const wave =
        Math.sin(wx * 0.28 + localTime * 1.1) * 0.045 +
        Math.cos(wz * 0.34 - localTime * 0.9) * 0.035;
      wPos.setY(i, waterBaseY[i] + wave);
    }
    wPos.needsUpdate = true;

    // Shimmering golden reflection path across the water
    for (const s of shimmerStrips) {
      const shimmer = 0.5 + 0.5 * Math.sin(localTime * 2.1 + s.phase);
      s.mesh.position.x = s.baseX + Math.sin(localTime * 0.9 + s.phase) * 0.35;
      s.mesh.scale.x = 0.85 + shimmer * 0.32;
      s.mesh.material.opacity = s.baseOpacity * (0.62 + shimmer * 0.55);
    }

    // Subtle sunset halo pulse
    sunHalo.material.opacity = 0.68 + Math.sin(localTime * 0.8) * 0.06;

    // Soft evening breeze in the reeds
    for (const rc of reedClusters) {
      rc.group.rotation.z = Math.sin(localTime * 1.15 + rc.phase) * 0.045;
      rc.group.rotation.x = Math.cos(localTime * 0.85 + rc.phase) * 0.025;
    }

    // Drifting & pulsing 3D fireflies
    const fPos = fireflyGeo.attributes.position;
    const fCol = fireflyGeo.attributes.color;
    for (let i = 0; i < fireflyCount; i++) {
      const d = fireflyData[i];
      const fx = d.baseX + Math.sin(localTime * d.speed + d.phase) * d.driftAmpX;
      const fy =
        d.baseY +
        Math.sin(localTime * d.speed * 0.8 + d.phase * 1.3) * d.driftAmpY +
        Math.sin(localTime * 0.25 + d.phase) * 0.15;
      const fz = d.baseZ + Math.cos(localTime * d.speed * 0.7 + d.phase) * d.driftAmpZ;
      fPos.setXYZ(i, fx, fy, fz);

      const pulse = 0.28 + 0.72 * Math.pow(0.5 + 0.5 * Math.sin(localTime * d.pulseSpeed + d.phase), 1.6);
      fCol.setXYZ(i, pulse, pulse * (0.9 - d.warmTint), pulse * 0.36);
    }
    fPos.needsUpdate = true;
    fCol.needsUpdate = true;

    // Slow, serene pull-back and gentle rise camera ending on a wide twilight portrait
    const camX = 0.55 + (-0.35 - 0.55) * ease;
    const camY = 2.1 + (3.65 - 2.1) * ease;
    const camZ = 8.4 + (13.6 - 8.4) * ease;
    camera.position.set(camX, camY, camZ);

    const lookX = -0.15 + (-0.35 - -0.15) * ease;
    const lookY = 1.25 + (1.75 - 1.25) * ease;
    const lookZ = 3.1 + (0.2 - 3.1) * ease;
    camera.lookAt(lookX, lookY, lookZ);
  }

  return {
    id: 'scene5',
    title: 'Golden Dusk & Fireflies',
    subtitle:
      'When twilight settles over the river, the herd gathers together as fireflies drift into the warm evening sky.',
    callout: {
      heading: 'Social Herd Life',
      sublabel: 'Pantanal Twilight',
      metric: '10–20',
      fact: 'Capybaras huddle together at dusk in tight-knit groups of ten to twenty for warmth and safety.',
    },
    atmosphere: 'fireflies',
    skyColor: 0x1c1b3a,
    fogColor: 0x2a2344,
    fogDensity: 0.015,
    group,
    update,
  };
}
