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
  // 1. LIGHTING (Crisp Arctic Daylight + Soft Hero Rim Light)
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0xd9eeff, 0x6789a8, 0.95);
  hemiLight.position.set(0, 40, 0);
  group.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff4e0, 1.65);
  sunLight.position.set(22, 26, 20);
  group.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x9ed4ff, 0.95);
  rimLight.position.set(-18, 14, -20);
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
    // Subtle warm cream tint + darker cool-shadow underfur for crisp contrast against snow
    const furMat = new THREE.MeshStandardMaterial({
      color: 0xfff7ea,
      roughness: 0.76,
      metalness: 0.02,
    });
    const softFurMat = new THREE.MeshStandardMaterial({
      color: 0xd6dee8,
      roughness: 0.84,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x10141c,
      roughness: 0.14,
      metalness: 0.18,
    });
    const catchlightMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
    });
    const innerEarMat = new THREE.MeshStandardMaterial({
      color: 0xe6a6b0,
      roughness: 0.85,
    });
    const earTipMat = new THREE.MeshStandardMaterial({
      color: 0x4b5563,
      roughness: 0.82,
    });

    // Body pivot so we can animate breathing/bounding pitch
    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 0.62;
    fox.add(bodyGroup);

    // Torso (sleek elongated body, oriented along +Z)
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), furMat);
    torso.scale.set(0.9, 0.88, 1.85);
    bodyGroup.add(torso);

    // Subtle shaded underbelly for silhouette separation against snow
    const underbelly = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 10), softFurMat);
    underbelly.scale.set(0.84, 0.55, 1.55);
    underbelly.position.set(0, -0.11, 0);
    bodyGroup.add(underbelly);

    // Fluffy chest ruff
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), furMat);
    chest.scale.set(0.98, 1.02, 1.08);
    chest.position.set(0, -0.01, 0.42);
    bodyGroup.add(chest);

    // Neck & Head group
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.25, 0.56);
    bodyGroup.add(headGroup);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.28, 12), furMat);
    neck.rotation.x = 0.35;
    neck.position.set(0, -0.08, -0.05);
    headGroup.add(neck);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), furMat);
    cranium.scale.set(1.06, 0.94, 1.12);
    cranium.position.set(0, 0.06, 0.06);
    headGroup.add(cranium);

    // Fluffy cheek ruffs
    [-1, 1].forEach((side) => {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), furMat);
      cheek.scale.set(1.05, 0.82, 0.95);
      cheek.position.set(side * 0.145, 0.0, 0.11);
      headGroup.add(cheek);
    });

    // Fluffy tapered snout
    const snoutBase = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), furMat);
    snoutBase.scale.set(1.0, 0.88, 1.25);
    snoutBase.position.set(0, 0.015, 0.21);
    headGroup.add(snoutBase);

    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.32, 12), furMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.01, 0.3);
    headGroup.add(snout);

    // Prominent glossy black nose tip
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), darkMat);
    nose.scale.set(1.15, 0.9, 1.0);
    nose.position.set(0, 0.02, 0.46);
    headGroup.add(nose);

    // Bright glossy dark eyes with crisp white specular catchlights
    const eyeGeo = new THREE.SphereGeometry(0.04, 12, 10);
    const catchGeo = new THREE.SphereGeometry(0.013, 8, 8);
    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(eyeGeo, darkMat);
      eye.position.set(side * 0.115, 0.095, 0.225);
      headGroup.add(eye);

      const catchlight = new THREE.Mesh(catchGeo, catchlightMat);
      catchlight.position.set(side * 0.124, 0.11, 0.258);
      headGroup.add(catchlight);
    });

    // Pointed ears with pink inner accents & dark rim tips
    const earGeo = new THREE.ConeGeometry(0.088, 0.24, 8);
    const innerGeo = new THREE.ConeGeometry(0.055, 0.16, 8);
    const tipGeo = new THREE.ConeGeometry(0.036, 0.08, 8);
    [-1, 1].forEach((side) => {
      const ear = new THREE.Group();
      const outer = new THREE.Mesh(earGeo, furMat);
      const inner = new THREE.Mesh(innerGeo, innerEarMat);
      inner.position.set(0, -0.015, 0.032);
      const tip = new THREE.Mesh(tipGeo, earTipMat);
      tip.position.set(0, 0.095, 0);
      ear.add(outer, inner, tip);
      ear.position.set(side * 0.125, 0.245, 0.04);
      ear.rotation.z = -side * 0.22;
      ear.rotation.x = 0.12;
      headGroup.add(ear);
    });

    // Extra-bushy tail (pivoted at rump)
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.06, -0.56);
    bodyGroup.add(tailPivot);

    const tailBase = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), furMat);
    tailBase.scale.set(1.0, 1.0, 2.25);
    tailBase.position.set(0, 0.03, -0.36);
    tailPivot.add(tailBase);

    const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 12), softFurMat);
    tailTip.rotation.x = -Math.PI / 2;
    tailTip.position.set(0, 0.03, -0.88);
    tailPivot.add(tailTip);

    // 4 animated legs
    function makeLeg(x, z) {
      const hip = new THREE.Group();
      hip.position.set(x, -0.1, z);

      const upper = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.054, 0.32, 8),
        furMat
      );
      upper.position.y = -0.16;
      hip.add(upper);

      const lower = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.04, 0.28, 8),
        softFurMat
      );
      lower.position.y = -0.41;
      hip.add(lower);

      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), darkMat);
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

    fox.scale.setScalar(1.38);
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
      color: 0xfffcf6,
      roughness: 0.72,
      metalness: 0.02,
    });
    const fleckMat = new THREE.MeshStandardMaterial({
      color: 0x2c3440,
      roughness: 0.78,
    });
    const eyeYellowMat = new THREE.MeshStandardMaterial({
      color: 0xffd000,
      emissive: 0x8a6400,
      emissiveIntensity: 0.55,
      roughness: 0.16,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x10141c,
      roughness: 0.22,
    });
    const catchlightMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
    });

    // Plump aerodynamic body (facing +Z)
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), whiteFeatherMat);
    body.scale.set(0.94, 0.84, 1.55);
    owl.add(body);

    // Rounded head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), whiteFeatherMat);
    head.scale.set(1.08, 0.96, 1.02);
    head.position.set(0, 0.14, 0.48);
    owl.add(head);

    // Clear bright yellow eyes + pupils + catchlights
    [-1, 1].forEach((side) => {
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), eyeYellowMat);
      iris.position.set(side * 0.12, 0.17, 0.72);
      owl.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), darkMat);
      pupil.position.set(side * 0.125, 0.17, 0.785);
      owl.add(pupil);

      const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), catchlightMat);
      catchlight.position.set(side * 0.136, 0.188, 0.818);
      owl.add(catchlight);
    });

    // Prominent curved dark beak
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.19, 6), darkMat);
    beak.rotation.x = Math.PI * 0.62;
    beak.position.set(0, 0.08, 0.79);
    owl.add(beak);

    // Tail fan with dark bar accent
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.54), whiteFeatherMat);
    tail.position.set(0, -0.02, -0.66);
    owl.add(tail);

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.056, 0.08), fleckMat);
    tailBar.position.set(0, -0.018, -0.82);
    owl.add(tailBar);

    // Articulated wings (inner + outer segments)
    function makeWing(side) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.28, 0.06, 0.08);

      const innerWing = new THREE.Mesh(
        new THREE.BoxGeometry(0.88, 0.07, 0.54),
        whiteFeatherMat
      );
      innerWing.position.set(side * 0.44, 0, -0.04);
      shoulder.add(innerWing);

      // Crisp dark feather flecks on inner wing for contrast against sky
      const fleck1 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.078, 0.085), fleckMat);
      fleck1.position.set(side * 0.48, 0.005, -0.18);
      shoulder.add(fleck1);

      const elbow = new THREE.Group();
      elbow.position.set(side * 0.86, 0, -0.02);
      shoulder.add(elbow);

      const outerWing = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.05, 0.4),
        whiteFeatherMat
      );
      outerWing.position.set(side * 0.4, 0, -0.06);
      outerWing.rotation.y = -side * 0.14;
      elbow.add(outerWing);

      const tipFleck = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.058, 0.095), fleckMat);
      tipFleck.position.set(side * 0.64, 0.005, -0.12);
      tipFleck.rotation.y = -side * 0.14;
      elbow.add(tipFleck);

      owl.add(shoulder);
      return { shoulder, elbow };
    }

    const leftWing = makeWing(1);
    const rightWing = makeWing(-1);

    owl.scale.setScalar(1.28);
    return { root: owl, leftWing, rightWing };
  }

  const owl = createSnowyOwl();
  group.add(owl.root);

  // =========================================================================
  // 6. DENSE WIND-BLOWN 3D SNOW PARTICLES
  // =========================================================================
  const snowCount = 1600;
  const snowSpreadX = 36;
  const snowSpreadY = 18;
  const snowSpreadZ = 36;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowSpeeds = new Float32Array(snowCount);

  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (rand() - 0.5) * snowSpreadX;
    snowPositions[i * 3 + 1] = rand() * snowSpreadY - 2;
    snowPositions[i * 3 + 2] = (rand() - 0.5) * snowSpreadZ;
    snowSpeeds[i] = 0.75 + rand() * 1.0;
  }

  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));

  const snowTexture =
    raster2d && typeof raster2d.createSnowflakeTexture === 'function'
      ? raster2d.createSnowflakeTexture(THREE)
      : null;

  const snowMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.48,
    sizeAttenuation: true,
    map: snowTexture,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });

  const snowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(snowPoints);

  // =========================================================================
  // 7. ANIMATION & 3/4 FRONT-TRACKING HERO CAMERA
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

  // Swoop the Snowy Owl visibly right through the upper-middle of the camera frame
  function getOwlPosition(time, safeDuration, out) {
    const p = THREE.MathUtils.clamp(time / safeDuration, 0, 1);
    const fx = -18 + time * 2.45;
    const fz = Math.sin(fx * 0.09) * 4.0;
    const fy = getTerrainHeight(fx, fz);

    // Sweeps from upper-left/back across the upper-middle of the hero frame
    const x = fx - 4.2 + p * 8.6;
    const y = fy + 2.45 + Math.sin(p * Math.PI * 2.0) * 0.45 + (1 - Math.sin(p * Math.PI)) * 0.6;
    const z = fz - 2.3 + Math.sin(p * Math.PI) * 1.15;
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

    // --- Animate Snowy Owl swooping & flapping visibly through upper-middle frame ---
    getOwlPosition(localTime, safeDuration, owlPos);
    getOwlPosition(localTime + 0.12, safeDuration, owlNextPos);

    owl.root.position.copy(owlPos);
    owl.root.lookAt(owlNextPos);

    // Gentle banking into the swoop
    owl.root.rotation.z += -0.18 * Math.cos(progress * Math.PI);

    // Continuous expressive flapping with brief gliding pauses
    const glideEnvelope = THREE.MathUtils.clamp(Math.sin(localTime * 0.9) * 1.1 + 0.65, 0.25, 1);
    const flapCycle = Math.sin(localTime * 7.8);
    const shoulderAngle = flapCycle * 0.64 * glideEnvelope + (1 - glideEnvelope) * 0.08;
    const elbowAngle = Math.sin(localTime * 7.8 - 0.65) * 0.46 * glideEnvelope;

    owl.leftWing.shoulder.rotation.z = shoulderAngle;
    owl.leftWing.elbow.rotation.z = elbowAngle;
    owl.rightWing.shoulder.rotation.z = -shoulderAngle;
    owl.rightWing.elbow.rotation.z = -elbowAngle;

    // --- Animate dense wind-blown snow particles centered around the hero fox ---
    const posArray = snowGeo.attributes.position.array;
    const windX = 4.6;
    const windZ = 1.6;
    const halfX = snowSpreadX * 0.5;
    const halfZ = snowSpreadZ * 0.5;
    for (let i = 0; i < snowCount; i++) {
      const idx = i * 3;
      const spd = snowSpeeds[i];
      posArray[idx] += (windX + Math.sin(localTime * 1.4 + i) * 0.8) * spd * dt;
      posArray[idx + 1] -= 2.4 * spd * dt;
      posArray[idx + 2] += (windZ + Math.cos(localTime * 1.1 + i) * 0.4) * spd * dt;

      if (posArray[idx] > foxPos.x + halfX) posArray[idx] -= snowSpreadX;
      if (posArray[idx] < foxPos.x - halfX) posArray[idx] += snowSpreadX;
      if (posArray[idx + 1] < foxPos.y - 2) posArray[idx + 1] += snowSpreadY;
      if (posArray[idx + 1] > foxPos.y + snowSpreadY - 2) posArray[idx + 1] -= snowSpreadY;
      if (posArray[idx + 2] > foxPos.z + halfZ) posArray[idx + 2] -= snowSpreadZ;
      if (posArray[idx + 2] < foxPos.z - halfZ) posArray[idx + 2] += snowSpreadZ;
    }
    snowGeo.attributes.position.needsUpdate = true;

    // --- 3/4 Front-Tracking Hero Camera (Fox face crisp & close, Owl swooping above) ---
    if (camera) {
      const owlPresence = Math.sin(progress * Math.PI);

      const camX = foxPos.x + 3.25 - progress * 0.55;
      const camY = foxPos.y + 1.48 + owlPresence * 0.32;
      const camZ = foxPos.z + 3.45 + progress * 0.55;

      camera.position.set(camX, camY, camZ);

      lookTarget.set(
        foxPos.x + 0.45,
        foxPos.y + 1.05 + owlPresence * 0.35,
        foxPos.z - 0.15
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
