/**
 * Scene 2: Arctic Tundra — Arctic Fox & Snowy Owl
 * Stylized 3D winter tundra with rolling snow hills, frosty rocks, snow-dusted shrubs,
 * an animated trotting Arctic Fox, a soaring/flapping Snowy Owl, and wind-blown snow.
 */

export function createScene(THREE, { raster2d } = {}) {
  const group = new THREE.Group();
  group.name = 'scene2_tundra';

  // Deterministic pseudo-random helper so layout is consistent every run
  let seed = 4219;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }

  // Terrain height function shared by ground mesh, props, and fox locomotion
  function getTerrainHeight(x, z) {
    const h1 = Math.sin(x * 0.075 + 0.4) * Math.cos(z * 0.065 - 0.2) * 2.1;
    const h2 = Math.sin(x * 0.16 - z * 0.12) * 0.75;
    const h3 = Math.cos(x * 0.032 + z * 0.038) * 2.6;
    // Gentle trough along the fox's trail near z ~ sin(x*0.09)*4
    const trailZ = Math.sin(x * 0.09) * 4.0;
    const distToTrail = Math.abs(z - trailZ);
    const trailIndent = Math.exp(-(distToTrail * distToTrail) / 2.2) * -0.18;
    return h1 + h2 + h3 + trailIndent - 1.2;
  }

  // =========================================================================
  // 1. LIGHTING (Crisp Arctic Daylight)
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0xdff2ff, 0x7ba1bf, 1.05);
  hemiLight.position.set(0, 40, 0);
  group.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff6e8, 1.55);
  sunLight.position.set(28, 34, 18);
  group.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x8ec5eb, 0.55);
  rimLight.position.set(-24, 16, -22);
  group.add(rimLight);

  // Subtle low Arctic sun disc in the distance
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xfff8e7, fog: false })
  );
  sunDisc.position.set(62, 26, -75);
  group.add(sunDisc);

  // =========================================================================
  // 2. ROLLING SNOW-COVERED HILLS & DISTANT MOUNTAIN RIDGE
  // =========================================================================
  const terrainSize = 140;
  const terrainSegs = 96;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, terrainSegs, terrainSegs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const lowColor = new THREE.Color(0xcde2f2);
  const highColor = new THREE.Color(0xf7fbff);
  const trailColor = new THREE.Color(0xdbeaf6);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getTerrainHeight(x, z);
    posAttr.setY(i, y);

    const t = THREE.MathUtils.clamp((y + 4.5) / 8.5, 0, 1);
    tmpColor.copy(lowColor).lerp(highColor, t);

    // Subtle packed-snow tint along the fox trail
    const trailZ = Math.sin(x * 0.09) * 4.0;
    const dTrail = Math.abs(z - trailZ);
    if (dTrail < 1.3) {
      tmpColor.lerp(trailColor, (1 - dTrail / 1.3) * 0.45);
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.04,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  group.add(terrainMesh);

  // Distant snowy mountain peaks ring
  const mountainMat = new THREE.MeshStandardMaterial({
    color: 0xdbeaf5,
    roughness: 0.92,
    metalness: 0.02,
    flatShading: true,
  });
  const mountainRockMat = new THREE.MeshStandardMaterial({
    color: 0x6f8699,
    roughness: 0.95,
    flatShading: true,
  });

  const mountainGroup = new THREE.Group();
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2 + (rand() - 0.5) * 0.15;
    const dist = 54 + rand() * 14;
    const radius = 8 + rand() * 7;
    const height = 10 + rand() * 14;

    const peakGroup = new THREE.Group();
    const baseCone = new THREE.Mesh(
      new THREE.ConeGeometry(radius, height, 6),
      mountainRockMat
    );
    baseCone.position.y = height * 0.5;
    peakGroup.add(baseCone);

    const snowCap = new THREE.Mesh(
      new THREE.ConeGeometry(radius * 0.78, height * 0.76, 6),
      mountainMat
    );
    snowCap.position.y = height * 0.62;
    peakGroup.add(snowCap);

    peakGroup.position.set(Math.cos(angle) * dist, -2.5, Math.sin(angle) * dist);
    peakGroup.rotation.y = rand() * Math.PI;
    mountainGroup.add(peakGroup);
  }
  group.add(mountainGroup);

  // =========================================================================
  // 3. FROSTY ROCKS & SNOW-DUSTED PINE / TUNDRA SHRUBS
  // =========================================================================
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x5c6d7c,
    roughness: 0.9,
    metalness: 0.05,
    flatShading: true,
  });
  const frostCapMat = new THREE.MeshStandardMaterial({
    color: 0xf1f7fc,
    roughness: 0.85,
    flatShading: true,
  });
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x4b3b30,
    roughness: 0.95,
  });
  const pineMat = new THREE.MeshStandardMaterial({
    color: 0x35574f,
    roughness: 0.88,
    flatShading: true,
  });
  const shrubMat = new THREE.MeshStandardMaterial({
    color: 0x5e6e68,
    roughness: 0.92,
    flatShading: true,
  });

  function createFrostyRock(scale) {
    const rGroup = new THREE.Group();
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(scale, 0), rockMat);
    rock.scale.set(1.2, 0.72, 1.0);
    rGroup.add(rock);

    const snow = new THREE.Mesh(new THREE.DodecahedronGeometry(scale * 0.84, 0), frostCapMat);
    snow.scale.set(1.18, 0.35, 0.96);
    snow.position.y = scale * 0.44;
    rGroup.add(snow);
    return rGroup;
  }

  function createSnowPine(scale) {
    const pGroup = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08 * scale, 0.14 * scale, 0.8 * scale, 6),
      trunkMat
    );
    trunk.position.y = 0.4 * scale;
    pGroup.add(trunk);

    const tiers = 3;
    for (let t = 0; t < tiers; t++) {
      const r = (0.95 - t * 0.24) * scale;
      const h = (1.15 - t * 0.18) * scale;
      const y = (0.95 + t * 0.65) * scale;

      const foliage = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), pineMat);
      foliage.position.y = y;
      pGroup.add(foliage);

      const snowLayer = new THREE.Mesh(
        new THREE.ConeGeometry(r * 0.88, h * 0.55, 7),
        frostCapMat
      );
      snowLayer.position.y = y + h * 0.24;
      pGroup.add(snowLayer);
    }
    return pGroup;
  }

  function createTundraShrub(scale) {
    const sGroup = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.32 * scale, 0),
        i === 2 ? frostCapMat : shrubMat
      );
      puff.position.set(
        (i - 1) * 0.22 * scale,
        (0.18 + (i === 2 ? 0.14 : 0)) * scale,
        ((i % 2) - 0.5) * 0.16 * scale
      );
      puff.scale.set(1.15, 0.72, 1.0);
      sGroup.add(puff);
    }
    return sGroup;
  }

  // Scatter rocks, pines, and shrubs outside the immediate fox trail
  for (let i = 0; i < 34; i++) {
    const x = (rand() - 0.5) * 74;
    const z = (rand() - 0.5) * 64;
    const trailZ = Math.sin(x * 0.09) * 4.0;
    if (Math.abs(z - trailZ) < 2.6) continue;

    const y = getTerrainHeight(x, z);
    const roll = rand();
    let prop;
    if (roll < 0.36) {
      prop = createFrostyRock(0.45 + rand() * 0.9);
      prop.position.set(x, y + 0.1, z);
    } else if (roll < 0.68) {
      prop = createSnowPine(0.85 + rand() * 1.15);
      prop.position.set(x, y - 0.05, z);
    } else {
      prop = createTundraShrub(0.8 + rand() * 0.9);
      prop.position.set(x, y - 0.02, z);
    }
    prop.rotation.y = rand() * Math.PI * 2;
    group.add(prop);
  }

  // =========================================================================
  // 4. PROCEDURAL 3D ARCTIC FOX (Vulpes lagopus)
  // =========================================================================
  function createArcticFox() {
    const fox = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({
      color: 0xf8fbff,
      roughness: 0.78,
      metalness: 0.02,
    });
    const softFurMat = new THREE.MeshStandardMaterial({
      color: 0xebf2f8,
      roughness: 0.82,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x1a1e26,
      roughness: 0.35,
      metalness: 0.1,
    });
    const innerEarMat = new THREE.MeshStandardMaterial({
      color: 0xd9cdd4,
      roughness: 0.9,
    });

    // Body pivot so we can animate breathing/bounding pitch
    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 0.62;
    fox.add(bodyGroup);

    // Torso (sleek elongated body, oriented along +Z)
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), furMat);
    torso.scale.set(0.88, 0.86, 1.85);
    bodyGroup.add(torso);

    // Fluffy chest ruff
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), furMat);
    chest.scale.set(0.95, 1.0, 1.05);
    chest.position.set(0, -0.02, 0.42);
    bodyGroup.add(chest);

    // Neck & Head group
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.24, 0.56);
    bodyGroup.add(headGroup);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.28, 10), furMat);
    neck.rotation.x = 0.35;
    neck.position.set(0, -0.08, -0.05);
    headGroup.add(neck);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), furMat);
    cranium.scale.set(1.02, 0.92, 1.12);
    cranium.position.set(0, 0.06, 0.06);
    headGroup.add(cranium);

    // Snout
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 10), furMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.01, 0.28);
    headGroup.add(snout);

    // Dark nose tip
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), darkMat);
    nose.position.set(0, 0.015, 0.44);
    headGroup.add(nose);

    // Dark glossy eyes
    const eyeGeo = new THREE.SphereGeometry(0.028, 10, 8);
    const leftEye = new THREE.Mesh(eyeGeo, darkMat);
    leftEye.position.set(0.11, 0.09, 0.21);
    headGroup.add(leftEye);
    const rightEye = new THREE.Mesh(eyeGeo, darkMat);
    rightEye.position.set(-0.11, 0.09, 0.21);
    headGroup.add(rightEye);

    // Pointed ears
    const earGeo = new THREE.ConeGeometry(0.075, 0.2, 6);
    const innerGeo = new THREE.ConeGeometry(0.045, 0.13, 6);
    [-1, 1].forEach((side) => {
      const ear = new THREE.Group();
      const outer = new THREE.Mesh(earGeo, furMat);
      const inner = new THREE.Mesh(innerGeo, innerEarMat);
      inner.position.set(0, -0.01, 0.026);
      ear.add(outer, inner);
      ear.position.set(side * 0.11, 0.23, 0.04);
      ear.rotation.z = -side * 0.18;
      ear.rotation.x = 0.12;
      headGroup.add(ear);
    });

    // Bushy tail (pivoted at rump)
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.06, -0.56);
    bodyGroup.add(tailPivot);

    const tailBase = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), furMat);
    tailBase.scale.set(0.95, 0.95, 2.2);
    tailBase.position.set(0, 0.02, -0.34);
    tailPivot.add(tailBase);

    const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 10), softFurMat);
    tailTip.rotation.x = -Math.PI / 2;
    tailTip.position.set(0, 0.02, -0.82);
    tailPivot.add(tailTip);

    // 4 animated legs
    function makeLeg(x, z) {
      const hip = new THREE.Group();
      hip.position.set(x, -0.1, z);

      const upper = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.052, 0.32, 8),
        furMat
      );
      upper.position.y = -0.16;
      hip.add(upper);

      const lower = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.038, 0.28, 8),
        softFurMat
      );
      lower.position.y = -0.41;
      hip.add(lower);

      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), darkMat);
      paw.scale.set(1.0, 0.65, 1.35);
      paw.position.set(0, -0.54, 0.03);
      hip.add(paw);

      bodyGroup.add(hip);
      return hip;
    }

    const legs = {
      fl: makeLeg(0.16, 0.38),
      fr: makeLeg(-0.16, 0.38),
      bl: makeLeg(0.16, -0.38),
      br: makeLeg(-0.16, -0.38),
    };

    return { root: fox, bodyGroup, headGroup, tailPivot, legs };
  }

  const fox = createArcticFox();
  group.add(fox.root);

  // =========================================================================
  // 5. PROCEDURAL 3D SNOWY OWL (Bubo scandiacus)
  // =========================================================================
  function createSnowyOwl() {
    const owl = new THREE.Group();
    const whiteFeatherMat = new THREE.MeshStandardMaterial({
      color: 0xfbfdff,
      roughness: 0.72,
      metalness: 0.02,
    });
    const fleckMat = new THREE.MeshStandardMaterial({
      color: 0x3b444f,
      roughness: 0.8,
    });
    const eyeYellowMat = new THREE.MeshStandardMaterial({
      color: 0xf5c518,
      emissive: 0x6b4f00,
      emissiveIntensity: 0.35,
      roughness: 0.2,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x16191f,
      roughness: 0.3,
    });

    // Plump aerodynamic body (facing +Z)
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), whiteFeatherMat);
    body.scale.set(0.92, 0.82, 1.55);
    owl.add(body);

    // Rounded head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), whiteFeatherMat);
    head.scale.set(1.05, 0.96, 1.0);
    head.position.set(0, 0.14, 0.48);
    owl.add(head);

    // Bright yellow eyes + pupils
    [-1, 1].forEach((side) => {
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), eyeYellowMat);
      iris.position.set(side * 0.11, 0.17, 0.71);
      owl.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), darkMat);
      pupil.position.set(side * 0.115, 0.17, 0.765);
      owl.add(pupil);
    });

    // Curved dark beak
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 6), darkMat);
    beak.rotation.x = Math.PI * 0.62;
    beak.position.set(0, 0.08, 0.77);
    owl.add(beak);

    // Tail fan
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.52), whiteFeatherMat);
    tail.position.set(0, -0.02, -0.66);
    owl.add(tail);

    // Articulated wings (inner + outer segments)
    function makeWing(side) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.28, 0.06, 0.08);

      const innerWing = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.07, 0.52),
        whiteFeatherMat
      );
      innerWing.position.set(side * 0.42, 0, -0.04);
      shoulder.add(innerWing);

      // Subtle dark feather flecks on inner wing
      const fleck1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.076, 0.07), fleckMat);
      fleck1.position.set(side * 0.48, 0.005, -0.18);
      shoulder.add(fleck1);

      const elbow = new THREE.Group();
      elbow.position.set(side * 0.84, 0, -0.02);
      shoulder.add(elbow);

      const outerWing = new THREE.Mesh(
        new THREE.BoxGeometry(0.82, 0.05, 0.38),
        whiteFeatherMat
      );
      outerWing.position.set(side * 0.38, 0, -0.06);
      outerWing.rotation.y = -side * 0.14;
      elbow.add(outerWing);

      const tipFleck = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.056, 0.08), fleckMat);
      tipFleck.position.set(side * 0.62, 0.005, -0.12);
      tipFleck.rotation.y = -side * 0.14;
      elbow.add(tipFleck);

      owl.add(shoulder);
      return { shoulder, elbow };
    }

    const leftWing = makeWing(1);
    const rightWing = makeWing(-1);

    owl.scale.setScalar(1.15);
    return { root: owl, leftWing, rightWing };
  }

  const owl = createSnowyOwl();
  group.add(owl.root);

  // =========================================================================
  // 6. WIND-BLOWN 3D SNOW PARTICLES
  // =========================================================================
  const snowCount = 1200;
  const snowSpreadX = 64;
  const snowSpreadY = 28;
  const snowSpreadZ = 64;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowSpeeds = new Float32Array(snowCount);

  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (rand() - 0.5) * snowSpreadX;
    snowPositions[i * 3 + 1] = rand() * snowSpreadY - 2;
    snowPositions[i * 3 + 2] = (rand() - 0.5) * snowSpreadZ;
    snowSpeeds[i] = 0.7 + rand() * 0.9;
  }

  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));

  const snowTexture =
    raster2d && typeof raster2d.createSnowflakeTexture === 'function'
      ? raster2d.createSnowflakeTexture(THREE)
      : null;

  const snowMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.32,
    map: snowTexture,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });

  const snowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(snowPoints);

  // =========================================================================
  // 7. ANIMATION & DYNAMIC TRACKING CAMERA
  // =========================================================================
  const lookTarget = new THREE.Vector3();
  const foxPos = new THREE.Vector3();
  const foxNextPos = new THREE.Vector3();
  const owlPos = new THREE.Vector3();
  const owlNextPos = new THREE.Vector3();

  function getFoxPosition(time, out) {
    const x = -18 + time * 2.45;
    const z = Math.sin(x * 0.09) * 4.0;
    const y = getTerrainHeight(x, z);
    return out.set(x, y, z);
  }

  function getOwlPosition(time, out) {
    const angle = time * 0.34 - 0.7;
    const x = Math.cos(angle) * 16.5;
    const z = Math.sin(angle) * 12.5 - 2.0;
    const y = 7.2 + Math.sin(time * 0.65) * 1.45;
    return out.set(x, y, z);
  }

  function update(localTime, duration, camera, delta) {
    const safeDuration = Math.max(duration || 12, 0.001);
    const progress = THREE.MathUtils.clamp(localTime / safeDuration, 0, 1);
    const dt = Math.min(delta || 0.016, 0.1);

    // --- Animate Arctic Fox trotting/bounding along the snow trail ---
    getFoxPosition(localTime, foxPos);
    getFoxPosition(localTime + 0.12, foxNextPos);

    const gaitPhase = localTime * 9.5;
    const boundLift = Math.max(0, Math.sin(gaitPhase)) * 0.14;

    fox.root.position.set(foxPos.x, foxPos.y + boundLift, foxPos.z);
    fox.root.lookAt(foxNextPos.x, foxNextPos.y + boundLift, foxNextPos.z);

    // Subtle body pitch and head bob
    fox.bodyGroup.rotation.x = Math.cos(gaitPhase) * 0.07;
    fox.headGroup.rotation.x = -Math.cos(gaitPhase) * 0.06;
    fox.tailPivot.rotation.x = 0.12 + Math.sin(gaitPhase - 0.8) * 0.14;
    fox.tailPivot.rotation.y = Math.sin(localTime * 3.8) * 0.18;

    // Diagonal trot / bound leg cycle
    const frontSwing = Math.sin(gaitPhase) * 0.62;
    const backSwing = Math.sin(gaitPhase + Math.PI * 0.85) * 0.62;
    fox.legs.fl.rotation.x = frontSwing;
    fox.legs.fr.rotation.x = Math.sin(gaitPhase + 0.55) * 0.62;
    fox.legs.bl.rotation.x = backSwing;
    fox.legs.br.rotation.x = Math.sin(gaitPhase + Math.PI * 0.85 + 0.55) * 0.62;

    // --- Animate Snowy Owl flapping and gliding in a wide cinematic arc ---
    getOwlPosition(localTime, owlPos);
    getOwlPosition(localTime + 0.12, owlNextPos);

    owl.root.position.copy(owlPos);
    owl.root.lookAt(owlNextPos);

    // Bank into the turn
    owl.root.rotation.z += -0.22;

    // Alternate between rhythmic wingbeats and outstretched gliding
    const glideEnvelope = THREE.MathUtils.clamp(Math.sin(localTime * 0.75) * 1.4 + 0.45, 0, 1);
    const flapCycle = Math.sin(localTime * 7.2);
    const shoulderAngle = flapCycle * 0.58 * glideEnvelope + (1 - glideEnvelope) * 0.08;
    const elbowAngle = Math.sin(localTime * 7.2 - 0.65) * 0.42 * glideEnvelope;

    owl.leftWing.shoulder.rotation.z = shoulderAngle;
    owl.leftWing.elbow.rotation.z = elbowAngle;
    owl.rightWing.shoulder.rotation.z = -shoulderAngle;
    owl.rightWing.elbow.rotation.z = -elbowAngle;

    // --- Animate wind-blown snow particles ---
    const posArray = snowGeo.attributes.position.array;
    const windX = 3.8;
    const windZ = 1.4;
    for (let i = 0; i < snowCount; i++) {
      const idx = i * 3;
      const spd = snowSpeeds[i];
      posArray[idx] += (windX + Math.sin(localTime + i) * 0.5) * spd * dt;
      posArray[idx + 1] -= 2.1 * spd * dt;
      posArray[idx + 2] += windZ * spd * dt;

      if (posArray[idx] > snowSpreadX * 0.5) posArray[idx] -= snowSpreadX;
      if (posArray[idx + 1] < -2) posArray[idx + 1] += snowSpreadY;
      if (posArray[idx + 2] > snowSpreadZ * 0.5) posArray[idx + 2] -= snowSpreadZ;
    }
    snowGeo.attributes.position.needsUpdate = true;

    // --- Dynamic tracking camera: follow fox, tilt up to owl, then wide heroic frame ---
    if (camera) {
      // Smooth blend from fox tracking (0..0.45) -> owl tilt-up (0.45..0.78) -> wide dual shot (0.78..1)
      const owlFocus = THREE.MathUtils.smoothstep(progress, 0.36, 0.62) *
        (1 - THREE.MathUtils.smoothstep(progress, 0.72, 0.92) * 0.55);

      const camX = foxPos.x + 5.8 - progress * 3.2;
      const camY = foxPos.y + 2.35 + owlFocus * 2.1;
      const camZ = foxPos.z + 7.2 + progress * 4.5;

      camera.position.set(camX, camY, camZ);

      lookTarget.set(
        THREE.MathUtils.lerp(foxPos.x + 1.4, owlPos.x, owlFocus * 0.65),
        THREE.MathUtils.lerp(foxPos.y + 0.85, owlPos.y - 0.6, owlFocus * 0.78),
        THREE.MathUtils.lerp(foxPos.z, owlPos.z, owlFocus * 0.55)
      );
      camera.lookAt(lookTarget);
    }
  }

  // Initialize poses at t = 0
  update(0, 12, null, 0.016);

  return {
    id: 'scene2',
    title: 'Thợ Săn Tuyết Trắng',
    subtitle: 'Trên cánh đồng tuyết bao la, cáo Bắc Cực lanh lợi sánh bước cùng cú tuyết sải cánh.',
    species: {
      name: 'Cáo & Cú Bắc Cực',
      latin: 'Vulpes lagopus · Bubo scandiacus',
      temp: '-34°C',
      fact: 'Bộ lông trắng mùa đông giúp chúng ngụy trang hoàn hảo.',
    },
    skyColor: 0x8bb6d6,
    fogColor: 0xb7d5ea,
    fogDensity: 0.016,
    group,
    update,
  };
}
