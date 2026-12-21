/**
 * Scene 4: Iceberg & Walrus Colony (Bến Bờ Của Hải Mã)
 * Stylized 3D Arctic seascape with faceted icebergs, tabular ice shelf,
 * procedural walrus colony, gentle ocean waves, and drifting snow.
 */

export function createScene(THREE, { raster2d } = {}) {
  const group = new THREE.Group();

  // --- Lighting ---
  const hemiLight = new THREE.HemisphereLight(0xc8e4ff, 0x3b6482, 1.15);
  group.add(hemiLight);

  // Crisp low-angle Arctic sunlight
  const sunLight = new THREE.DirectionalLight(0xfff4e2, 2.0);
  sunLight.position.set(28, 22, -18);
  group.add(sunLight);

  // Dedicated warm key light illuminating the walrus colony from the front-3/4 angle
  const walrusKeyLight = new THREE.DirectionalLight(0xffead2, 1.85);
  walrusKeyLight.position.set(8, 10, 18);
  group.add(walrusKeyLight);

  // Warm close fill light right over the ice shelf so walrus faces & tusks pop
  const shelfFillLight = new THREE.PointLight(0xffe6cc, 2.4, 22, 1.4);
  shelfFillLight.position.set(-1.5, 4.5, 8.5);
  group.add(shelfFillLight);

  // Cool glacial rim light for faceted icebergs
  const rimLight = new THREE.DirectionalLight(0x6ec6ff, 0.95);
  rimLight.position.set(-24, 10, 20);
  group.add(rimLight);

  // Subtle sun disc glow in the sky
  const sunDiscGeo = new THREE.SphereGeometry(2.6, 16, 16);
  const sunDiscMat = new THREE.MeshBasicMaterial({
    color: 0xfff6e5,
    fog: false,
  });
  const sunDisc = new THREE.Mesh(sunDiscGeo, sunDiscMat);
  sunDisc.position.set(55, 30, -68);
  group.add(sunDisc);

  // --- Ice Texture from raster2d ---
  const iceTexture =
    raster2d && typeof raster2d.createIceTexture === 'function'
      ? raster2d.createIceTexture(THREE)
      : null;
  if (iceTexture) {
    iceTexture.wrapS = THREE.RepeatWrapping;
    iceTexture.wrapT = THREE.RepeatWrapping;
    iceTexture.repeat.set(3, 3);
  }

  // --- Deep Arctic Ocean ---
  const oceanGeo = new THREE.PlaneGeometry(240, 240, 64, 64);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanPos = oceanGeo.attributes.position;
  const oceanBaseY = new Float32Array(oceanPos.count);
  for (let i = 0; i < oceanPos.count; i++) {
    oceanBaseY[i] = oceanPos.getY(i);
  }

  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x0d3652,
    emissive: 0x041524,
    roughness: 0.22,
    metalness: 0.35,
    flatShading: true,
  });
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.position.y = 0;
  group.add(ocean);

  // --- Procedural Faceted Icebergs ---
  function createIceberg(radius, height, seed) {
    const geo = new THREE.ConeGeometry(radius, height, 7, 5, false);
    // Shift so base sits slightly underwater
    geo.translate(0, height * 0.38, 0);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const colBase = new THREE.Color(0x3ba8c9); // deep glacial cyan
    const colMid = new THREE.Color(0x9ce2f5);  // pale ice blue
    const colTop = new THREE.Color(0xf2faff);  // crisp snow white
    const tmpColor = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      const angle = Math.atan2(z, x);
      const normY = THREE.MathUtils.clamp((y + height * 0.12) / height, 0, 1);

      // Sculpt jagged facets and asymmetric ridges
      const ridge =
        1 +
        0.28 * Math.sin(angle * 3 + seed) +
        0.18 * Math.cos(angle * 5 - seed * 1.7) +
        0.14 * Math.sin(normY * 6 + seed * 2.3);

      x *= ridge;
      z *= ridge * (0.85 + 0.25 * Math.cos(seed + normY * 2));

      // Slight lean for dramatic silhouette
      x += normY * normY * Math.sin(seed * 1.3) * radius * 0.32;
      z += normY * normY * Math.cos(seed * 0.9) * radius * 0.22;

      if (normY > 0.85) {
        y += Math.sin(seed * 3.1 + angle) * height * 0.06;
      }

      pos.setXYZ(i, x, y, z);

      // Vertex color gradient from glacial cyan at waterline to snow white at peak
      if (normY < 0.45) {
        tmpColor.lerpColors(colBase, colMid, normY / 0.45);
      } else {
        tmpColor.lerpColors(colMid, colTop, (normY - 0.45) / 0.55);
      }
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      flatShading: true,
      roughness: 0.32,
      metalness: 0.08,
    });

    const bergGroup = new THREE.Group();
    const mainSpire = new THREE.Mesh(geo, mat);
    bergGroup.add(mainSpire);

    // Secondary shoulder spire for richer silhouette
    const subGeo = new THREE.ConeGeometry(radius * 0.58, height * 0.62, 6, 3);
    subGeo.translate(0, height * 0.22, 0);
    const subPos = subGeo.attributes.position;
    const subColors = new Float32Array(subPos.count * 3);
    for (let i = 0; i < subPos.count; i++) {
      const sx = subPos.getX(i);
      const sy = subPos.getY(i);
      const sz = subPos.getZ(i);
      const nY = THREE.MathUtils.clamp(sy / (height * 0.62), 0, 1);
      const sRidge = 1 + 0.22 * Math.sin(Math.atan2(sz, sx) * 4 + seed * 2);
      subPos.setXYZ(i, sx * sRidge, sy, sz * sRidge);
      tmpColor.lerpColors(colBase, colTop, Math.pow(nY, 0.8));
      subColors[i * 3] = tmpColor.r;
      subColors[i * 3 + 1] = tmpColor.g;
      subColors[i * 3 + 2] = tmpColor.b;
    }
    subGeo.setAttribute('color', new THREE.BufferAttribute(subColors, 3));
    subGeo.computeVertexNormals();

    const subSpire = new THREE.Mesh(subGeo, mat);
    subSpire.position.set(
      Math.cos(seed) * radius * 0.55,
      -0.3,
      Math.sin(seed) * radius * 0.45
    );
    subSpire.rotation.z = Math.sin(seed) * 0.14;
    bergGroup.add(subSpire);

    return bergGroup;
  }

  const icebergConfigs = [
    { x: -18, z: -20, r: 8.5, h: 17.5, seed: 1.2 },
    { x: 16, z: -26, r: 10.5, h: 22.0, seed: 2.7 },
    { x: -2, z: -38, r: 12.0, h: 25.0, seed: 4.1 },
    { x: 26, z: -8, r: 6.5, h: 12.5, seed: 5.5 },
    { x: -28, z: -4, r: 7.2, h: 14.0, seed: 3.3 },
    { x: -11, z: -10, r: 4.2, h: 7.8, seed: 6.4 },
  ];

  const icebergs = [];
  for (const cfg of icebergConfigs) {
    const berg = createIceberg(cfg.r, cfg.h, cfg.seed);
    berg.position.set(cfg.x, -0.4, cfg.z);
    group.add(berg);
    icebergs.push({ mesh: berg, baseY: -0.4, seed: cfg.seed });
  }

  // --- Foreground Flat Ice Shelf ---
  const shelfGroup = new THREE.Group();
  const shelfGeo = new THREE.CylinderGeometry(7.2, 8.1, 1.3, 14, 2);
  const shelfPos = shelfGeo.attributes.position;
  for (let i = 0; i < shelfPos.count; i++) {
    const x = shelfPos.getX(i);
    const y = shelfPos.getY(i);
    const z = shelfPos.getZ(i);
    const angle = Math.atan2(z, x);
    const edgeNoise =
      1 +
      0.14 * Math.sin(angle * 3 + 0.5) +
      0.09 * Math.cos(angle * 5 - 1.2) +
      0.06 * Math.sin(angle * 7 + 2.1);
    // Keep top surface relatively flat for the walruses
    const topY = y > 0.2 ? 0.62 + 0.04 * Math.sin(x * 0.7) * Math.cos(z * 0.7) : y;
    shelfPos.setXYZ(i, x * edgeNoise, topY, z * edgeNoise * 0.78);
  }
  shelfGeo.computeVertexNormals();

  const shelfMat = new THREE.MeshStandardMaterial({
    color: 0xe6f5ff,
    map: iceTexture || null,
    roughness: 0.42,
    metalness: 0.06,
    flatShading: true,
  });
  const shelfMesh = new THREE.Mesh(shelfGeo, shelfMat);
  shelfMesh.position.y = 0.05;
  shelfGroup.add(shelfMesh);

  // Submerged cyan ice skirt under the shelf
  const skirtGeo = new THREE.CylinderGeometry(8.0, 6.2, 1.6, 12, 1);
  const skirtMat = new THREE.MeshStandardMaterial({
    color: 0x45b0cf,
    roughness: 0.3,
    metalness: 0.1,
    flatShading: true,
  });
  const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
  skirtMesh.position.y = -0.85;
  skirtMesh.scale.set(1, 1, 0.78);
  shelfGroup.add(skirtMesh);

  // Small ice chunks resting on the shelf edge
  const chunkMat = new THREE.MeshStandardMaterial({
    color: 0xd9f2ff,
    roughness: 0.35,
    flatShading: true,
  });
  const chunkPositions = [
    [-4.8, 0.78, -1.6, 0.65],
    [4.6, 0.74, -2.1, 0.55],
    [3.8, 0.72, 2.6, 0.45],
  ];
  for (const [cx, cy, cz, cs] of chunkPositions) {
    const cGeo = new THREE.DodecahedronGeometry(cs, 0);
    const chunk = new THREE.Mesh(cGeo, chunkMat);
    chunk.position.set(cx, cy, cz);
    chunk.scale.set(1.2, 0.6, 0.9);
    chunk.rotation.set(0.2, cx, 0.1);
    shelfGroup.add(chunk);
  }

  shelfGroup.position.set(0.5, 0, 3.2);
  group.add(shelfGroup);

  // --- Floating Small Ice Floes ---
  const floes = [];
  const floeCoords = [
    [-9.5, 5.5, 1.8, 0.8],
    [10.2, 2.0, 2.2, 1.7],
    [6.5, -6.5, 1.6, 2.9],
    [-6.0, -4.0, 1.4, 4.2],
  ];
  for (const [fx, fz, fr, fseed] of floeCoords) {
    const fGeo = new THREE.CylinderGeometry(fr, fr * 1.12, 0.55, 7);
    const fMesh = new THREE.Mesh(fGeo, shelfMat);
    fMesh.position.set(fx, 0.08, fz);
    fMesh.rotation.y = fseed;
    group.add(fMesh);
    floes.push({ mesh: fMesh, seed: fseed });
  }

  // --- Procedural 3D Walrus Builder ---
  function createCurvedTuskGeometry(length, baseRadius) {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -length * 0.52, length * 0.14),
      new THREE.Vector3(0, -length, -length * 0.06)
    );
    const tubularSegments = 10;
    const radialSegments = 8;
    const geo = new THREE.TubeGeometry(curve, tubularSegments, baseRadius, radialSegments, false);
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i <= tubularSegments; i++) {
      const t = i / tubularSegments;
      const center = curve.getPoint(t);
      // Smoothly taper from full baseRadius to a sharp ivory tip
      const scale = Math.max(0.08, Math.pow(1 - t, 0.85));
      for (let j = 0; j <= radialSegments; j++) {
        const idx = i * (radialSegments + 1) + j;
        v.fromBufferAttribute(pos, idx);
        v.sub(center).multiplyScalar(scale).add(center);
        pos.setXYZ(idx, v.x, v.y, v.z);
      }
    }
    geo.computeVertexNormals();
    return geo;
  }

  function createWalrus({
    scale = 1.0,
    color = 0x8a6450,
    tuskLength = 0.78,
    phase = 0,
  } = {}) {
    const root = new THREE.Group();
    const baseCol = new THREE.Color(color);
    const skinMat = new THREE.MeshStandardMaterial({
      color: baseCol,
      emissive: baseCol.clone().multiplyScalar(0.14),
      roughness: 0.62,
      metalness: 0.04,
      flatShading: true,
    });
    const darkSkinMat = new THREE.MeshStandardMaterial({
      color: baseCol.clone().multiplyScalar(0.8),
      emissive: baseCol.clone().multiplyScalar(0.1),
      roughness: 0.68,
      flatShading: true,
    });
    const muzzleMat = new THREE.MeshStandardMaterial({
      color: baseCol.clone().lerp(new THREE.Color(0xcfa98e), 0.36),
      emissive: baseCol.clone().multiplyScalar(0.16),
      roughness: 0.65,
      flatShading: true,
    });
    const tuskMat = new THREE.MeshStandardMaterial({
      color: 0xfff7e2,
      emissive: 0x4a3f2d,
      emissiveIntensity: 0.25,
      roughness: 0.22,
      metalness: 0.06,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0x0b0d12,
      roughness: 0.08,
      metalness: 0.25,
    });
    const catchlightMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
    });
    const whiskerMat = new THREE.MeshStandardMaterial({
      color: 0xf6efe2,
      emissive: 0x4a4338,
      emissiveIntensity: 0.28,
      roughness: 0.7,
    });

    // Plump body group (animated for breathing)
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    // Main torso
    const torsoGeo = new THREE.SphereGeometry(0.8, 12, 10);
    const torso = new THREE.Mesh(torsoGeo, skinMat);
    torso.scale.set(0.96, 0.8, 1.52);
    torso.position.set(0, 0.54, 0);
    bodyGroup.add(torso);

    // Thick neck / shoulders
    const shoulderGeo = new THREE.SphereGeometry(0.66, 10, 8);
    const shoulder = new THREE.Mesh(shoulderGeo, skinMat);
    shoulder.scale.set(0.94, 0.9, 1.0);
    shoulder.position.set(0, 0.66, 0.78);
    bodyGroup.add(shoulder);

    // Tapered hindquarters
    const rearGeo = new THREE.SphereGeometry(0.56, 10, 8);
    const rear = new THREE.Mesh(rearGeo, skinMat);
    rear.scale.set(0.88, 0.65, 1.15);
    rear.position.set(0, 0.36, -0.95);
    bodyGroup.add(rear);

    // Rear tail flippers
    const tailFlipperGeo = new THREE.SphereGeometry(0.28, 8, 6);
    const leftTail = new THREE.Mesh(tailFlipperGeo, darkSkinMat);
    leftTail.scale.set(0.65, 0.22, 1.35);
    leftTail.position.set(-0.24, 0.14, -1.48);
    leftTail.rotation.y = 0.35;
    bodyGroup.add(leftTail);

    const rightTail = new THREE.Mesh(tailFlipperGeo, darkSkinMat);
    rightTail.scale.set(0.65, 0.22, 1.35);
    rightTail.position.set(0.24, 0.14, -1.48);
    rightTail.rotation.y = -0.35;
    bodyGroup.add(rightTail);

    // Expressive front flippers (sculpted paddles)
    const frontFlipperGeo = new THREE.SphereGeometry(0.36, 9, 7);
    const leftFlipper = new THREE.Mesh(frontFlipperGeo, darkSkinMat);
    leftFlipper.scale.set(1.35, 0.24, 0.78);
    leftFlipper.position.set(-0.78, 0.18, 0.58);
    leftFlipper.rotation.set(0.1, 0.42, -0.2);
    bodyGroup.add(leftFlipper);

    const rightFlipper = new THREE.Mesh(frontFlipperGeo, darkSkinMat);
    rightFlipper.scale.set(1.35, 0.24, 0.78);
    rightFlipper.position.set(0.78, 0.18, 0.58);
    rightFlipper.rotation.set(0.1, -0.42, 0.2);
    bodyGroup.add(rightFlipper);

    // Head group
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.88, 1.2);
    bodyGroup.add(headGroup);

    const craniumGeo = new THREE.SphereGeometry(0.45, 11, 9);
    const cranium = new THREE.Mesh(craniumGeo, skinMat);
    cranium.scale.set(0.98, 0.9, 1.06);
    headGroup.add(cranium);

    // Plump rounded snout / muzzle pads (two prominent cheeks + nose bridge)
    const snoutPadGeo = new THREE.SphereGeometry(0.26, 9, 8);
    const leftPad = new THREE.Mesh(snoutPadGeo, muzzleMat);
    leftPad.position.set(-0.16, -0.1, 0.36);
    leftPad.scale.set(0.98, 0.88, 0.92);
    headGroup.add(leftPad);

    const rightPad = new THREE.Mesh(snoutPadGeo, muzzleMat);
    rightPad.position.set(0.16, -0.1, 0.36);
    rightPad.scale.set(0.98, 0.88, 0.92);
    headGroup.add(rightPad);

    const noseGeo = new THREE.SphereGeometry(0.12, 8, 6);
    const nose = new THREE.Mesh(noseGeo, darkSkinMat);
    nose.scale.set(1.15, 0.72, 0.8);
    nose.position.set(0, 0.03, 0.48);
    headGroup.add(nose);

    // Visible light-colored whisker bristles fanning from the muzzle pads
    const whiskerGeo = new THREE.CylinderGeometry(0.014, 0.007, 0.28, 5);
    for (const side of [-1, 1]) {
      for (let w = 0; w < 6; w++) {
        const row = Math.floor(w / 3);
        const col = w % 3;
        const whisker = new THREE.Mesh(whiskerGeo, whiskerMat);
        whisker.position.set(
          side * (0.24 + col * 0.045),
          -0.08 - row * 0.09 - col * 0.02,
          0.46 - col * 0.035
        );
        whisker.rotation.z = side * (1.18 + col * 0.14 + row * 0.08);
        whisker.rotation.x = 0.22 + row * 0.14;
        headGroup.add(whisker);
      }
    }

    // Two prominent long curved ivory tusks
    const tuskGeo = createCurvedTuskGeometry(tuskLength, 0.068);
    const leftTusk = new THREE.Mesh(tuskGeo, tuskMat);
    leftTusk.position.set(-0.15, -0.18, 0.38);
    leftTusk.rotation.z = 0.07;
    headGroup.add(leftTusk);

    const rightTusk = new THREE.Mesh(tuskGeo, tuskMat);
    rightTusk.position.set(0.15, -0.18, 0.38);
    rightTusk.rotation.z = -0.07;
    headGroup.add(rightTusk);

    // Glossy dark eyes with bright white specular catchlights
    const eyeGeo = new THREE.SphereGeometry(0.058, 10, 8);
    const catchGeo = new THREE.SphereGeometry(0.022, 6, 6);
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(side * 0.23, 0.11, 0.32);
      headGroup.add(eye);

      const catchlight = new THREE.Mesh(catchGeo, catchlightMat);
      catchlight.position.set(side * 0.245, 0.132, 0.365);
      headGroup.add(catchlight);
    }

    root.scale.setScalar(scale);

    return {
      root,
      bodyGroup,
      headGroup,
      leftFlipper,
      rightFlipper,
      phase,
    };
  }

  // 4 Walruses lounging on the foreground ice shelf, oriented 3/4 toward the camera
  const shelfWalrusConfigs = [
    { x: -1.35, z: 2.9, rotY: 0.42, scale: 1.28, color: 0x8a6450, tuskLength: 0.92, phase: 0.0 },
    { x: 1.55, z: 2.55, rotY: -0.48, scale: 1.14, color: 0x9c745e, tuskLength: 0.8, phase: 1.7 },
    { x: 0.15, z: 4.35, rotY: 0.22, scale: 1.0, color: 0x765342, tuskLength: 0.68, phase: 3.1 },
    { x: 3.1, z: 3.65, rotY: -0.78, scale: 0.84, color: 0x9c745e, tuskLength: 0.52, phase: 4.5 },
  ];

  const shelfWalruses = [];
  for (const cfg of shelfWalrusConfigs) {
    const w = createWalrus({
      scale: cfg.scale,
      color: cfg.color,
      tuskLength: cfg.tuskLength,
      phase: cfg.phase,
    });
    w.root.position.set(cfg.x, 0.64, cfg.z);
    w.root.rotation.y = cfg.rotY;
    group.add(w.root);
    shelfWalruses.push(w);
  }

  // 1 Walrus bobbing in the water nearby, facing 3/4 toward camera
  const swimmingWalrus = createWalrus({
    scale: 1.04,
    color: 0x765342,
    tuskLength: 0.72,
    phase: 2.2,
  });
  swimmingWalrus.root.position.set(-4.3, -0.22, 6.2);
  swimmingWalrus.root.rotation.y = 0.55;
  group.add(swimmingWalrus.root);

  // Subtle water ripple ring around the swimming walrus
  const rippleGeo = new THREE.RingGeometry(0.9, 1.35, 24);
  rippleGeo.rotateX(-Math.PI / 2);
  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0x9fd8f0,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
  });
  const ripple = new THREE.Mesh(rippleGeo, rippleMat);
  ripple.position.set(-4.3, 0.06, 6.2);
  group.add(ripple);

  // --- Dense 3D Falling Snow ---
  const snowCount = 850;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowSpeeds = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 64;
    snowPositions[i * 3 + 1] = Math.random() * 26;
    snowPositions[i * 3 + 2] = -38 + Math.random() * 60;
    snowSpeeds[i] = 1.0 + Math.random() * 1.4;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.26,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(snowPoints);

  // --- Animation & Camera Update ---
  const camPos = new THREE.Vector3();
  const camTarget = new THREE.Vector3();

  function update(localTime, duration, camera, delta) {
    const t = localTime;
    const progress = duration > 0 ? THREE.MathUtils.clamp(localTime / duration, 0, 1) : 0;
    const dt = typeof delta === 'number' && delta > 0 ? Math.min(delta, 0.1) : 0.016;

    // 1. Gentle ocean wave motion
    for (let i = 0; i < oceanPos.count; i++) {
      const x = oceanPos.getX(i);
      const z = oceanPos.getZ(i);
      const wave =
        Math.sin(x * 0.14 + t * 1.15) * 0.24 +
        Math.cos(z * 0.18 + t * 0.95) * 0.18 +
        Math.sin((x + z) * 0.09 - t * 0.7) * 0.12;
      oceanPos.setY(i, oceanBaseY[i] + wave);
    }
    oceanPos.needsUpdate = true;

    // 2. Subtle floating bob on icebergs & floes
    for (const b of icebergs) {
      b.mesh.position.y = b.baseY + Math.sin(t * 0.45 + b.seed) * 0.08;
      b.mesh.rotation.z = Math.sin(t * 0.35 + b.seed) * 0.008;
    }
    for (const f of floes) {
      f.mesh.position.y = 0.08 + Math.sin(t * 1.1 + f.seed) * 0.12;
      f.mesh.rotation.x = Math.sin(t * 0.9 + f.seed) * 0.04;
      f.mesh.rotation.z = Math.cos(t * 0.8 + f.seed) * 0.04;
    }

    // 3. Walrus colony breathing & subtle head movement
    for (const w of shelfWalruses) {
      const breath = Math.sin(t * 1.35 + w.phase);
      w.bodyGroup.scale.y = 1 + breath * 0.032;
      w.bodyGroup.scale.x = 1 - breath * 0.015;
      w.headGroup.rotation.y = Math.sin(t * 0.65 + w.phase * 1.3) * 0.16;
      w.headGroup.rotation.x = Math.sin(t * 0.9 + w.phase) * 0.06;
      w.leftFlipper.rotation.z = -0.18 + Math.sin(t * 1.1 + w.phase) * 0.05;
    }

    // 4. Swimming walrus bobbing in the Arctic sea
    const bob = Math.sin(t * 1.6 + swimmingWalrus.phase);
    swimmingWalrus.root.position.y = -0.22 + bob * 0.16;
    swimmingWalrus.root.rotation.x = -0.18 + Math.cos(t * 1.4) * 0.07;
    swimmingWalrus.headGroup.rotation.y = Math.sin(t * 0.85) * 0.25;
    const rippleScale = 1 + ((t * 0.55) % 1) * 0.65;
    ripple.scale.setScalar(rippleScale);
    rippleMat.opacity = 0.45 * (1 - ((t * 0.55) % 1));

    // 5. Dense drifting snow
    const sArr = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      const idx = i * 3;
      sArr[idx] += Math.sin(t * 0.75 + i) * 0.45 * dt + 0.75 * dt;
      sArr[idx + 1] -= snowSpeeds[i] * dt;
      if (sArr[idx + 1] < 0) {
        sArr[idx + 1] = 26;
      }
      if (sArr[idx] > 32) {
        sArr[idx] = -32;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;

    // 6. Hero close-up camera gliding toward the walrus colony with towering icebergs behind
    const ease = progress * progress * (3 - 2 * progress); // smoothstep
    camPos.set(
      THREE.MathUtils.lerp(-6.8, 2.5, ease),
      THREE.MathUtils.lerp(2.5, 2.35, ease) + Math.sin(t * 0.7) * 0.1,
      THREE.MathUtils.lerp(12.6, 8.6, ease)
    );
    camTarget.set(
      THREE.MathUtils.lerp(-0.6, 0.25, ease),
      THREE.MathUtils.lerp(1.65, 1.4, ease),
      THREE.MathUtils.lerp(1.5, 3.0, ease)
    );

    camera.position.copy(camPos);
    camera.lookAt(camTarget);
  }

  return {
    id: 'scene4',
    title: 'Bến Bờ Của Hải Mã',
    subtitle: 'Những tảng băng trôi khổng lồ là nơi đàn hải mã nghỉ ngơi và giữ ấm bên nhau.',
    species: {
      name: 'Hải Mã Bắc Cực',
      latin: 'Odobenus rosmarus',
      temp: '-22°C',
      fact: 'Cặp ngà dài giúp chúng kéo cơ thể nặng hơn 1 tấn lên tảng băng.',
    },
    skyColor: 0x284d73,
    fogColor: 0x456e96,
    fogDensity: 0.013,
    group,
    update,
  };
}
