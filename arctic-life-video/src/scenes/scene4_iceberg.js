/**
 * Scene 4: Iceberg & Walrus Colony (Bến Bờ Của Hải Mã)
 * Stylized 3D Arctic seascape with faceted icebergs, tabular ice shelf,
 * 3D GLB walrus colony, gentle ocean waves, and drifting snow.
 */

import { loadGLBModel } from '../engine/model_loader.js';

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

  // --- 3D GLB Walrus Colony on the Foreground Ice Shelf ---
  const walrusConfigs = [
    // Hero bull walrus (high-res textured GLB)
    { x: -1.85, y: 0.64, z: 2.75, rotY: 0.42, targetSize: 3.8, phase: 0.0 },
    // Adult companions arranged in a cohesive herd at 3/4 hero angles
    { x: 2.1, y: 0.64, z: 2.25, rotY: -0.55, targetSize: 3.4, phase: 1.7 },
    { x: -0.1, y: 0.64, z: 4.55, rotY: 0.18, targetSize: 3.2, phase: 3.1 },
    // Younger walrus resting near the edge of the herd
    { x: 3.55, y: 0.64, z: 3.85, rotY: -0.82, targetSize: 2.2, phase: 4.5 },
  ];

  const walrusColony = walrusConfigs.map((cfg) => {
    const handle = loadGLBModel('./assets/models/walrus.glb', {
      targetSize: cfg.targetSize,
      groundToZero: true,
      rotationX: -Math.PI / 2,
      roughnessOverride: 0.72,
      metalnessOverride: 0.05,
    });
    handle.container.position.set(cfg.x, cfg.y, cfg.z);
    handle.container.rotation.y = cfg.rotY;
    group.add(handle.container);
    return {
      handle,
      baseRotY: cfg.rotY,
      phase: cfg.phase,
    };
  });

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

    // 3. Walrus colony gentle breathing, head-swaying idle motion & GLB animation updates
    for (const w of walrusColony) {
      w.handle.update(dt);
      const breath = Math.sin(t * 1.3 + w.phase);
      w.handle.container.scale.set(
        1 - breath * 0.014,
        1 + breath * 0.028,
        1 + breath * 0.012
      );
      w.handle.container.rotation.y =
        w.baseRotY + Math.sin(t * 0.55 + w.phase * 1.3) * 0.065;
      w.handle.container.rotation.z = Math.sin(t * 0.8 + w.phase) * 0.02;
      w.handle.container.rotation.x = Math.sin(t * 0.9 + w.phase * 0.7) * 0.016;
    }

    // 4. Dense drifting snow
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
