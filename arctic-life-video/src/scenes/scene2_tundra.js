/**
 * Scene 2: Arctic Tundra — Arctic Fox & Snowy Owl
 * Stylized 3D winter tundra with rolling snow hills, frosty rocks, snow-dusted shrubs,
 * a rigged 3D Arctic Fox (GLB), a perched 3D Snowy Owl (GLB) on a snowy boulder, and wind-blown snow.
 */

import { loadGLBModel } from '../engine/model_loader.js';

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

  // Hero rocky outcrop coordinates for the perched Snowy Owl (midground along the fox trail)
  const owlPerchX = 1.2;
  const owlPerchZ = Math.sin(owlPerchX * 0.09) * 4.0 - 2.35;
  const owlPerchGroundY = getTerrainHeight(owlPerchX, owlPerchZ);

  // Scatter rocks, pines, and shrubs outside the immediate fox trail & owl outcrop
  for (let i = 0; i < 34; i++) {
    const x = (rand() - 0.5) * 74;
    const z = (rand() - 0.5) * 64;
    const trailZ = Math.sin(x * 0.09) * 4.0;
    if (Math.abs(z - trailZ) < 2.6) continue;
    if (Math.hypot(x - owlPerchX, z - owlPerchZ) < 3.4) continue;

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
  // 4. 3D ARCTIC FOX (Vulpes lagopus) — GLB Model with Embedded Walk Rig
  // =========================================================================
  const foxModel = loadGLBModel('./assets/models/arctic_fox.glb', {
    targetSize: 2.4,
    groundToZero: true,
    materialMap: { Main: 0xf4f7fb, Main_Light: 0xffffff, Grey: 0xd8e2ec },
    roughnessOverride: 0.78,
    preferredClip: 'Walk',
    timeScale: 0.85,
  });
  group.add(foxModel.container);

  // =========================================================================
  // 5. SNOW-COVERED ROCKY OUTCROP & PERCHED 3D SNOWY OWL (Bubo scandiacus)
  // =========================================================================
  const owlPerchGroup = new THREE.Group();
  owlPerchGroup.position.set(owlPerchX, owlPerchGroundY, owlPerchZ);

  // Main flat-topped tundra boulder
  const mainBoulder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.48, 1.55, 8),
    rockMat
  );
  mainBoulder.position.y = 0.68;
  mainBoulder.scale.set(1.18, 1.0, 1.02);
  owlPerchGroup.add(mainBoulder);

  // Flanking side rocks for a natural outcrop silhouette
  const leftRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.78, 0), rockMat);
  leftRock.position.set(-1.12, 0.36, 0.25);
  leftRock.scale.set(1.25, 0.78, 1.0);
  owlPerchGroup.add(leftRock);

  const rightRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), rockMat);
  rightRock.position.set(1.05, 0.32, -0.18);
  rightRock.scale.set(1.15, 0.72, 1.1);
  owlPerchGroup.add(rightRock);

  // Crisp snow cap resting across the flat top of the boulder
  const perchSnowCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 1.08, 0.22, 8),
    frostCapMat
  );
  perchSnowCap.position.y = 1.44;
  perchSnowCap.scale.set(1.14, 1.0, 0.98);
  owlPerchGroup.add(perchSnowCap);

  const sideSnowDrift = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52, 0), frostCapMat);
  sideSnowDrift.position.set(-1.05, 0.72, 0.22);
  sideSnowDrift.scale.set(1.2, 0.35, 0.95);
  owlPerchGroup.add(sideSnowDrift);

  group.add(owlPerchGroup);

  const owlPerchTopY = owlPerchGroundY + 1.54;
  const owlModel = loadGLBModel('./assets/models/snowy_owl.glb', {
    targetSize: 1.55,
    groundToZero: true,
    roughnessOverride: 0.72,
  });
  owlModel.container.position.set(owlPerchX, owlPerchTopY, owlPerchZ);
  group.add(owlModel.container);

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

  function getFoxPosition(time, out) {
    const x = -18 + time * 2.45;
    const z = Math.sin(x * 0.09) * 4.0;
    const y = getTerrainHeight(x, z);
    return out.set(x, y, z);
  }

  function update(localTime, duration, camera, delta) {
    const safeDuration = Math.max(duration || 12, 0.001);
    const progress = THREE.MathUtils.clamp(localTime / safeDuration, 0, 1);
    const dt = Math.min(delta || 0.016, 0.1);

    // --- Animate Arctic Fox walking along the snow trail (GLB rigged Walk clip) ---
    getFoxPosition(localTime, foxPos);
    getFoxPosition(localTime + 0.12, foxNextPos);

    foxModel.container.position.copy(foxPos);
    foxModel.container.lookAt(foxNextPos.x, foxNextPos.y, foxNextPos.z);
    foxModel.update(dt);

    // --- Perched Snowy Owl watching the Arctic Fox trot past ---
    owlModel.container.position.set(owlPerchX, owlPerchTopY, owlPerchZ);
    const angleToFox = Math.atan2(foxPos.x - owlPerchX, foxPos.z - owlPerchZ);
    const gentleScan = Math.sin(localTime * 1.15) * 0.16;
    owlModel.container.rotation.set(
      Math.sin(localTime * 2.1) * 0.025,
      angleToFox * 0.65 + gentleScan,
      Math.cos(localTime * 1.5) * 0.02
    );
    owlModel.update(dt);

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
    subtitle: 'Trên cánh đồng tuyết bao la, cáo Bắc Cực lanh lợi sánh bước dưới ánh mắt cú tuyết trắng.',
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
