export function createScene(THREE, { raster2d }) {
  const group = new THREE.Group();

  // --- Textures ---
  const iceTexture = raster2d.createIceTexture(THREE);
  iceTexture.wrapS = THREE.RepeatWrapping;
  iceTexture.wrapT = THREE.RepeatWrapping;
  iceTexture.repeat.set(2, 2);

  const snowTexture = raster2d.createSnowflakeTexture(THREE);

  // --- Lighting ---
  const hemiLight = new THREE.HemisphereLight(0x7ca2d6, 0x1b2e4b, 0.95);
  group.add(hemiLight);

  const sunPos = new THREE.Vector3(-18, 9.5, -72);
  const sunLight = new THREE.DirectionalLight(0xffb67e, 2.3);
  sunLight.position.copy(sunPos);
  group.add(sunLight);

  // Subtle cool-blue rim light from opposite side for depth
  const rimLight = new THREE.DirectionalLight(0x6e9fd8, 0.55);
  rimLight.position.set(24, 14, 30);
  group.add(rimLight);

  // Warm water reflection bounce near the bears
  const bounceLight = new THREE.PointLight(0xff9a6c, 0.8, 45, 1.5);
  bounceLight.position.set(-6, 1.8, -14);
  group.add(bounceLight);

  // --- Golden-Pink Low Dawn Sun & Horizon Glow ---
  const sunGroup = new THREE.Group();
  sunGroup.position.copy(sunPos);

  const sunCore = new THREE.Mesh(
    new THREE.SphereGeometry(5.2, 32, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffdfad,
      fog: false,
    })
  );
  sunGroup.add(sunCore);

  const sunInnerHalo = new THREE.Mesh(
    new THREE.SphereGeometry(8.2, 32, 24),
    new THREE.MeshBasicMaterial({
      color: 0xff9b7a,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  sunGroup.add(sunInnerHalo);

  const sunOuterHalo = new THREE.Mesh(
    new THREE.SphereGeometry(14.5, 32, 24),
    new THREE.MeshBasicMaterial({
      color: 0xe86d8a,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  sunGroup.add(sunOuterHalo);

  group.add(sunGroup);

  // Horizon pink-gold glow band
  const horizonGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 28),
    new THREE.MeshBasicMaterial({
      color: 0xf08a7c,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  horizonGlow.position.set(-10, 7, -84);
  group.add(horizonGlow);

  // --- Rippling Dark-Blue Arctic Sea ---
  const seaGeo = new THREE.PlaneGeometry(240, 240, 56, 56);
  seaGeo.rotateX(-Math.PI / 2);
  const seaPosAttr = seaGeo.attributes.position;
  const seaBaseY = new Float32Array(seaPosAttr.count);
  for (let i = 0; i < seaPosAttr.count; i++) {
    seaBaseY[i] = seaPosAttr.getY(i);
  }

  const seaMat = new THREE.MeshStandardMaterial({
    color: 0x0c2340,
    roughness: 0.22,
    metalness: 0.35,
    flatShading: true,
  });
  const seaMesh = new THREE.Mesh(seaGeo, seaMat);
  seaMesh.position.y = -0.35;
  group.add(seaMesh);

  // --- Distant Snow-Capped Mountain Silhouettes ---
  const mountainGroup = new THREE.Group();
  const mountainBaseMat = new THREE.MeshStandardMaterial({
    color: 0x263a57,
    roughness: 0.9,
    metalness: 0.05,
    flatShading: true,
  });
  const mountainCapMat = new THREE.MeshStandardMaterial({
    color: 0xe6eef9,
    roughness: 0.75,
    metalness: 0.05,
    flatShading: true,
  });

  const mountainSpecs = [
    { x: -64, z: -68, r: 19, h: 22, rot: 0.2 },
    { x: -45, z: -74, r: 24, h: 28, rot: 0.8 },
    { x: -28, z: -76, r: 16, h: 17, rot: 1.4 },
    { x: 6, z: -74, r: 22, h: 25, rot: 0.5 },
    { x: 28, z: -70, r: 26, h: 31, rot: 1.1 },
    { x: 52, z: -64, r: 21, h: 24, rot: 2.0 },
    { x: 70, z: -55, r: 18, h: 19, rot: 0.3 },
  ];

  for (const spec of mountainSpecs) {
    const peak = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.ConeGeometry(spec.r, spec.h, 6),
      mountainBaseMat
    );
    base.position.y = spec.h * 0.5 - 1.2;
    peak.add(base);

    const capH = spec.h * 0.42;
    const capR = spec.r * 0.43;
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(capR, capH, 6),
      mountainCapMat
    );
    cap.position.y = spec.h - capH * 0.5 - 1.15;
    peak.add(cap);

    peak.position.set(spec.x, 0, spec.z);
    peak.rotation.y = spec.rot;
    mountainGroup.add(peak);
  }
  group.add(mountainGroup);

  // --- Ice Floe Builder ---
  const iceTopMat = new THREE.MeshStandardMaterial({
    color: 0xf1f7ff,
    map: iceTexture,
    roughness: 0.65,
    metalness: 0.08,
    flatShading: true,
  });

  const iceSideMat = new THREE.MeshStandardMaterial({
    color: 0x8cc7e8,
    roughness: 0.45,
    metalness: 0.12,
    flatShading: true,
  });

  function createIceFloe(radius, thickness, segments = 10, seed = 1) {
    const floeGroup = new THREE.Group();

    // Sculpted irregular cylinder for top ice slab
    const topGeo = new THREE.CylinderGeometry(
      radius * 0.96,
      radius * 1.04,
      thickness,
      segments,
      1
    );
    const pos = topGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const angle = Math.atan2(vz, vx);
      const jitter =
        1 +
        0.12 * Math.sin(angle * 3 + seed * 1.7) +
        0.07 * Math.cos(angle * 5 - seed * 2.3);
      pos.setX(i, vx * jitter);
      pos.setZ(i, vz * jitter);
    }
    topGeo.computeVertexNormals();

    const slab = new THREE.Mesh(topGeo, [iceSideMat, iceTopMat, iceSideMat]);
    slab.position.y = thickness * 0.2;
    floeGroup.add(slab);

    // Submerged icy underside
    const underGeo = new THREE.CylinderGeometry(
      radius * 0.92,
      radius * 0.55,
      thickness * 1.1,
      segments,
      1
    );
    const underMesh = new THREE.Mesh(underGeo, iceSideMat);
    underMesh.position.y = -thickness * 0.65;
    floeGroup.add(underMesh);

    return floeGroup;
  }

  // Main floating ice floe
  const mainFloe = createIceFloe(7.8, 0.95, 14, 2.4);
  mainFloe.position.set(0, 0, 0);

  // Subtle snowdrifts & ice ridges on the main floe
  const snowRidgeMat = new THREE.MeshStandardMaterial({
    color: 0xf7fbff,
    roughness: 0.85,
    metalness: 0.02,
  });
  const ridgeSpecs = [
    { x: -4.2, z: -2.4, sx: 2.2, sy: 0.55, sz: 1.5 },
    { x: 4.5, z: 2.1, sx: 1.9, sy: 0.45, sz: 1.4 },
    { x: -3.2, z: 3.8, sx: 1.6, sy: 0.4, sz: 1.1 },
  ];
  for (const r of ridgeSpecs) {
    const mound = new THREE.Mesh(
      new THREE.SphereGeometry(1, 12, 8),
      snowRidgeMat
    );
    mound.scale.set(r.sx, r.sy, r.sz);
    mound.position.set(r.x, 0.62, r.z);
    mainFloe.add(mound);
  }
  group.add(mainFloe);

  // Smaller drifting ice floes
  const driftingFloes = [];
  const smallFloeSpecs = [
    { x: -13.5, z: -6.5, r: 3.1, t: 0.65, phase: 0.4, speed: 0.12 },
    { x: 12.8, z: -8.2, r: 3.6, t: 0.7, phase: 1.5, speed: -0.1 },
    { x: -16.0, z: 8.4, r: 2.5, t: 0.55, phase: 2.1, speed: 0.09 },
    { x: 14.5, z: 6.5, r: 2.8, t: 0.6, phase: 3.2, speed: -0.08 },
    { x: -6.5, z: -18.5, r: 4.2, t: 0.75, phase: 0.9, speed: 0.14 },
    { x: 8.2, z: -22.0, r: 3.8, t: 0.7, phase: 2.8, speed: -0.11 },
    { x: -24.0, z: -20.0, r: 4.8, t: 0.8, phase: 4.1, speed: 0.07 },
    { x: 23.5, z: -17.5, r: 4.0, t: 0.75, phase: 5.0, speed: -0.09 },
    { x: 2.5, z: 14.5, r: 2.2, t: 0.5, phase: 1.2, speed: 0.1 },
    { x: -9.8, z: 13.0, r: 2.0, t: 0.48, phase: 3.8, speed: -0.07 },
  ];

  smallFloeSpecs.forEach((spec, idx) => {
    const floe = createIceFloe(spec.r, spec.t, 9, idx + 3.1);
    floe.position.set(spec.x, -0.08, spec.z);
    floe.rotation.y = idx * 0.9;
    group.add(floe);
    driftingFloes.push({
      mesh: floe,
      baseX: spec.x,
      baseZ: spec.z,
      phase: spec.phase,
      speed: spec.speed,
    });
  });

  // --- Procedural 3D Polar Bear Builder ---
  function createPolarBear(scale = 1, isCub = false) {
    const root = new THREE.Group();

    const furMat = new THREE.MeshStandardMaterial({
      color: isCub ? 0xfbfdff : 0xf2f6fa,
      roughness: 0.84,
      metalness: 0.03,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x161a20,
      roughness: 0.25,
      metalness: 0.1,
    });
    const innerEarMat = new THREE.MeshStandardMaterial({
      color: 0xdccbd0,
      roughness: 0.9,
    });

    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 1.05;
    root.add(bodyGroup);

    // Torso (layered rounded forms for organic polar bear silhouette)
    const torsoMain = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 18, 14),
      furMat
    );
    torsoMain.scale.set(0.86, 0.84, 1.48);
    bodyGroup.add(torsoMain);

    const chest = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 16, 12),
      furMat
    );
    chest.scale.set(0.9, 0.88, 0.95);
    chest.position.set(0, 0.04, 0.56);
    bodyGroup.add(chest);

    const rump = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 16, 12),
      furMat
    );
    rump.scale.set(0.92, 0.9, 1.0);
    rump.position.set(0, 0.02, -0.58);
    bodyGroup.add(rump);

    // Tail
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), furMat);
    tail.scale.set(0.85, 0.85, 1.25);
    tail.position.set(0, 0.14, -1.16);
    bodyGroup.add(tail);

    // Neck & Head hierarchy
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.22, 0.88);
    bodyGroup.add(neckGroup);

    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.4, 0.55, 14),
      furMat
    );
    neck.rotation.x = Math.PI * 0.34;
    neck.position.set(0, 0.1, 0.18);
    neckGroup.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.24, 0.42);
    neckGroup.add(headGroup);

    // Cranium
    const cranium = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 16, 12),
      furMat
    );
    cranium.scale.set(0.95, 0.9, 1.15);
    headGroup.add(cranium);

    // Snout
    const snout = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 14, 10),
      furMat
    );
    snout.scale.set(0.86, 0.72, 1.32);
    snout.position.set(0, -0.06, 0.32);
    headGroup.add(snout);

    // Black nose
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), darkMat);
    nose.scale.set(1.15, 0.85, 0.9);
    nose.position.set(0, -0.02, 0.55);
    headGroup.add(nose);

    // Eyes
    const eyeGeo = new THREE.SphereGeometry(0.036, 10, 8);
    const leftEye = new THREE.Mesh(eyeGeo, darkMat);
    leftEye.position.set(0.16, 0.06, 0.24);
    headGroup.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeo, darkMat);
    rightEye.position.set(-0.16, 0.06, 0.24);
    headGroup.add(rightEye);

    // Ears
    const earGeo = new THREE.SphereGeometry(0.095, 10, 8);
    const innerGeo = new THREE.SphereGeometry(0.055, 8, 6);

    const leftEar = new THREE.Mesh(earGeo, furMat);
    leftEar.scale.set(0.9, 1.0, 0.55);
    leftEar.position.set(0.22, 0.24, -0.04);
    headGroup.add(leftEar);

    const leftInner = new THREE.Mesh(innerGeo, innerEarMat);
    leftInner.position.set(0.22, 0.24, 0.0);
    headGroup.add(leftInner);

    const rightEar = new THREE.Mesh(earGeo, furMat);
    rightEar.scale.set(0.9, 1.0, 0.55);
    rightEar.position.set(-0.22, 0.24, -0.04);
    headGroup.add(rightEar);

    const rightInner = new THREE.Mesh(innerGeo, innerEarMat);
    rightInner.position.set(-0.22, 0.24, 0.0);
    headGroup.add(rightInner);

    // Articulated Legs
    function createLeg(x, z, isFront) {
      const legPivot = new THREE.Group();
      legPivot.position.set(x, -0.22, z);

      const upper = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.16, 0.52, 12),
        furMat
      );
      upper.position.y = -0.22;
      legPivot.add(upper);

      const lower = new THREE.Mesh(
        new THREE.CylinderGeometry(0.155, 0.145, 0.44, 12),
        furMat
      );
      lower.position.y = -0.58;
      legPivot.add(lower);

      const paw = new THREE.Mesh(
        new THREE.SphereGeometry(0.165, 12, 8),
        furMat
      );
      paw.scale.set(1.05, 0.52, isFront ? 1.35 : 1.28);
      paw.position.set(0, -0.78, 0.05);
      legPivot.add(paw);

      bodyGroup.add(legPivot);
      return legPivot;
    }

    const legs = {
      fl: createLeg(0.36, 0.62, true),
      fr: createLeg(-0.36, 0.62, true),
      bl: createLeg(0.38, -0.56, false),
      br: createLeg(-0.38, -0.56, false),
    };

    root.scale.setScalar(scale);

    return {
      root,
      bodyGroup,
      neckGroup,
      headGroup,
      legs,
      tail,
    };
  }

  // Place Mother & Cub on the main ice floe
  const mother = createPolarBear(1.05, false);
  mother.root.position.set(1.2, 0.68, 2.2);
  // Face generally toward the sunrise (-x, -z)
  mother.root.rotation.y = Math.PI + 0.34;
  mainFloe.add(mother.root);

  const cub = createPolarBear(0.5, true);
  cub.root.position.set(-0.65, 0.68, 2.9);
  cub.root.rotation.y = Math.PI + 0.22;
  mainFloe.add(cub.root);

  // --- Falling 3D Snow Particles ---
  const snowCount = 550;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowSpeeds = new Float32Array(snowCount);
  const snowOffsets = new Float32Array(snowCount);

  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 52;
    snowPositions[i * 3 + 1] = Math.random() * 22;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 52 - 6;
    snowSpeeds[i] = 0.7 + Math.random() * 1.1;
    snowOffsets[i] = Math.random() * Math.PI * 2;
  }

  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));

  const snowMat = new THREE.PointsMaterial({
    color: 0xeef6ff,
    map: snowTexture,
    size: 0.32,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const snowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(snowPoints);

  // Reusable vectors for smooth camera updates
  const camPos = new THREE.Vector3();
  const camTarget = new THREE.Vector3();

  // --- Animation Loop ---
  function update(localTime, duration, camera, delta) {
    const safeDuration = Math.max(duration || 10, 0.001);
    const t = Math.min(Math.max(localTime / safeDuration, 0), 1);
    const dt = Math.min(delta || 0.016, 0.05);

    // 1. Gentle vertex wave animation on Arctic sea
    for (let i = 0; i < seaPosAttr.count; i++) {
      const x = seaPosAttr.getX(i);
      const z = seaPosAttr.getZ(i);
      const wave =
        Math.sin(x * 0.14 + localTime * 0.95) * 0.16 +
        Math.cos(z * 0.12 - localTime * 0.75) * 0.14 +
        Math.sin((x + z) * 0.08 + localTime * 0.55) * 0.08;
      seaPosAttr.setY(i, seaBaseY[i] + wave);
    }
    seaPosAttr.needsUpdate = true;
    seaGeo.computeVertexNormals();

    // 2. Main ice floe & drifting ice floes bobbing
    mainFloe.position.y = Math.sin(localTime * 0.7) * 0.06;
    mainFloe.rotation.z = Math.sin(localTime * 0.55) * 0.012;
    mainFloe.rotation.x = Math.cos(localTime * 0.45) * 0.01;

    for (const item of driftingFloes) {
      item.mesh.position.y =
        -0.08 + Math.sin(localTime * 0.85 + item.phase) * 0.09;
      item.mesh.position.x =
        item.baseX + Math.sin(localTime * 0.18 + item.phase) * 0.65;
      item.mesh.rotation.z = Math.sin(localTime * 0.6 + item.phase) * 0.025;
      item.mesh.rotation.y += item.speed * dt * 0.25;
    }

    // 3. Polar Bear Mother & Cub walking, nodding, gazing at sunrise
    // Smooth walk phase for first 60% of the scene, then pause & admire dawn
    const walkFactor = Math.max(0, 1 - Math.max(0, (t - 0.45) / 0.25));
    const walkProgress = Math.min(t / 0.62, 1);
    const easedWalk =
      walkProgress < 0.5
        ? 2 * walkProgress * walkProgress
        : 1 - Math.pow(-2 * walkProgress + 2, 2) / 2;

    // Mother moves gently toward the front-left edge of the ice floe
    mother.root.position.x = 1.2 - easedWalk * 1.9;
    mother.root.position.z = 2.2 - easedWalk * 3.1;

    const motherStride = localTime * 3.1;
    const mSwing = Math.sin(motherStride) * 0.32 * walkFactor;
    mother.legs.fl.rotation.x = mSwing;
    mother.legs.br.rotation.x = mSwing;
    mother.legs.fr.rotation.x = -mSwing;
    mother.legs.bl.rotation.x = -mSwing;
    mother.bodyGroup.position.y =
      1.05 + Math.abs(Math.sin(motherStride)) * 0.045 * walkFactor;
    mother.bodyGroup.rotation.z = Math.sin(motherStride) * 0.03 * walkFactor;

    // Mother nods and turns slightly toward the sunrise
    mother.neckGroup.rotation.x =
      -0.08 + Math.sin(localTime * 1.1) * 0.07;
    mother.headGroup.rotation.y = Math.sin(localTime * 0.65) * 0.16;
    mother.headGroup.rotation.x = Math.sin(localTime * 1.3 + 0.5) * 0.06;

    // Cub walks beside mother with a livelier stride
    cub.root.position.x = -0.65 - easedWalk * 1.55 + Math.sin(localTime * 0.9) * 0.08;
    cub.root.position.z = 2.9 - easedWalk * 3.35;

    const cubStride = localTime * 4.8;
    const cSwing = Math.sin(cubStride) * 0.42 * walkFactor;
    cub.legs.fl.rotation.x = cSwing;
    cub.legs.br.rotation.x = cSwing;
    cub.legs.fr.rotation.x = -cSwing;
    cub.legs.bl.rotation.x = -cSwing;
    cub.bodyGroup.position.y =
      1.05 + Math.abs(Math.sin(cubStride)) * 0.065 * walkFactor;

    // Cub looks up toward mother and then toward the sunrise
    cub.neckGroup.rotation.x = -0.14 + Math.sin(localTime * 1.6) * 0.09;
    cub.headGroup.rotation.y =
      0.12 + Math.sin(localTime * 0.95 + 1.0) * 0.24;
    cub.tail.rotation.y = Math.sin(localTime * 4.0) * 0.18;

    // 4. Subtle sun pulse
    const sunPulse = 1 + Math.sin(localTime * 1.2) * 0.03;
    sunInnerHalo.scale.setScalar(sunPulse);
    sunOuterHalo.scale.setScalar(1 + Math.cos(localTime * 0.8) * 0.04);

    // 5. Falling snow particles
    const posArr = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      const idx = i * 3;
      posArr[idx] += Math.sin(localTime * 0.65 + snowOffsets[i]) * 0.35 * dt;
      posArr[idx + 1] -= snowSpeeds[i] * dt;
      posArr[idx + 2] += Math.cos(localTime * 0.45 + snowOffsets[i]) * 0.2 * dt;

      if (posArr[idx + 1] < -1.0) {
        posArr[idx + 1] = 21.0;
        posArr[idx] = (Math.random() - 0.5) * 52;
        posArr[idx + 2] = (Math.random() - 0.5) * 52 - 6;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;

    // 6. Smooth cinematic camera sweep
    const easeT = t * t * (3 - 2 * t);
    camPos.set(
      9.5 - easeT * 5.2,
      4.4 - easeT * 0.8 + Math.sin(easeT * Math.PI) * 0.45,
      11.8 - easeT * 4.6
    );
    camera.position.copy(camPos);

    camTarget.set(
      -0.8 - easeT * 1.2,
      2.1 + easeT * 0.4,
      -1.5 - easeT * 4.5
    );
    camera.lookAt(camTarget);
  }

  return {
    id: 'scene1',
    title: 'Bình Minh Trên Băng Giá',
    subtitle:
      'Giữa vùng biển băng mênh mông, mẹ con gấu Bắc Cực đón ánh bình minh đầu tiên.',
    species: {
      name: 'Gấu Bắc Cực',
      latin: 'Ursus maritimus',
      temp: '-28°C',
      fact: 'Lớp mỡ dày tới 11cm giúp chúng chịu lạnh cực tốt.',
    },
    skyColor: 0x1d2d4a,
    fogColor: 0x3b4d6b,
    fogDensity: 0.014,
    group,
    update,
  };
}
