/**
 * Scene 5: Vũ Điệu Cực Quang (Aurora Borealis Finale)
 * Deep starry night sky, custom-shader Aurora Borealis curtains,
 * moonlit snow ridge with emerald-cyan bounce light, Reindeer & Arctic Fox
 * gazing upward, gentle snowfall, and sweeping crane-up camera.
 */

import { loadGLBModel } from '../engine/model_loader.js';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function createStarfield(THREE) {
  const starCount = 1100;
  const positions = new Float32Array(starCount * 3);
  const scales = new Float32Array(starCount);
  const phases = new Float32Array(starCount);
  const colors = new Float32Array(starCount * 3);

  const palette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xd8ecff),
    new THREE.Color(0xb8f5ff),
    new THREE.Color(0xffe8cc),
    new THREE.Color(0xd6ccff),
  ];

  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.08 + Math.random() * 0.92); // upper hemisphere
    const radius = 110 + Math.random() * 45;

    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi) + 4;
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta) - 20;

    scales[i] = 1.2 + Math.pow(Math.random(), 2.2) * 3.8;
    phases[i] = Math.random() * Math.PI * 2;

    const c = palette[Math.floor(Math.random() * palette.length)];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      attribute float aScale;
      attribute float aPhase;
      attribute vec3 aColor;
      uniform float uTime;
      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        vColor = aColor;
        vTwinkle = 0.55 + 0.45 * sin(uTime * (1.4 + mod(aPhase, 2.2)) + aPhase * 3.1);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aScale * (210.0 / max(-mvPosition.z, 1.0)) * (0.85 + 0.25 * vTwinkle);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        float dist = length(gl_PointCoord - vec2(0.5));
        if (dist > 0.5) discard;
        float core = smoothstep(0.5, 0.05, dist);
        float glow = pow(core, 1.8);
        gl_FragColor = vec4(vColor * (0.9 + 0.4 * vTwinkle), glow * vTwinkle);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geometry, material);
  return { points, material };
}

function createMoon(THREE) {
  const moonGroup = new THREE.Group();
  moonGroup.position.set(-34, 38, -72);

  const moonGeo = new THREE.SphereGeometry(3.4, 28, 28);
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xeaf6ff });
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  moonGroup.add(moonMesh);

  const haloGeo = new THREE.PlaneGeometry(24, 24);
  const haloMat = new THREE.ShaderMaterial({
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      void main() {
        float d = length(vUv - vec2(0.5)) * 2.0;
        float glow = exp(-d * 3.2) * 0.45 + exp(-d * 7.0) * 0.35;
        gl_FragColor = vec4(0.62, 0.85, 1.0, glow * smoothstep(1.0, 0.1, d));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  moonGroup.add(halo);

  return moonGroup;
}

function createAuroraRibbons(THREE) {
  const auroraGroup = new THREE.Group();
  const materials = [];

  const configs = [
    {
      width: 115,
      height: 30,
      y: 26,
      z: -48,
      xOffset: -4,
      curveAmp: 12,
      curveFreq: 1.35,
      speed: 0.42,
      phase: 0.0,
      intensity: 1.05,
      rotY: 0.08,
    },
    {
      width: 125,
      height: 34,
      y: 31,
      z: -62,
      xOffset: 6,
      curveAmp: 15,
      curveFreq: 1.15,
      speed: 0.34,
      phase: 2.1,
      intensity: 0.92,
      rotY: -0.1,
    },
    {
      width: 100,
      height: 26,
      y: 23,
      z: -36,
      xOffset: -10,
      curveAmp: 10,
      curveFreq: 1.6,
      speed: 0.5,
      phase: 4.3,
      intensity: 0.78,
      rotY: 0.16,
    },
    {
      width: 135,
      height: 38,
      y: 36,
      z: -78,
      xOffset: 0,
      curveAmp: 18,
      curveFreq: 0.95,
      speed: 0.28,
      phase: 1.2,
      intensity: 0.7,
      rotY: -0.04,
    },
  ];

  const vertexShader = `
    uniform float uTime;
    uniform float uSpeed;
    uniform float uPhase;
    varying vec2 vUv;
    varying float vWave;

    void main() {
      vUv = uv;
      vec3 pos = position;

      float t = uTime * uSpeed + uPhase;
      float sway1 = sin(pos.x * 0.065 + t) * 3.8;
      float sway2 = cos(pos.x * 0.12 - t * 1.35 + pos.y * 0.05) * 2.1;
      float heightFactor = smoothstep(0.0, 1.0, uv.y);

      pos.z += (sway1 + sway2) * (0.45 + 0.75 * heightFactor);
      pos.y += sin(pos.x * 0.04 + t * 0.7) * 2.2;

      vWave = sway1 + sway2;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `;

  const fragmentShader = `
    uniform float uTime;
    uniform float uSpeed;
    uniform float uPhase;
    uniform float uIntensity;
    varying vec2 vUv;
    varying float vWave;

    float curtainRay(float x, float t) {
      float r1 = sin(x * 19.0 + t * 1.1) * 0.5 + 0.5;
      float r2 = sin(x * 37.0 - t * 1.7 + sin(x * 8.0 + t * 0.5)) * 0.5 + 0.5;
      float r3 = sin(x * 63.0 + t * 2.3) * 0.5 + 0.5;
      return pow(r1 * 0.5 + r2 * 0.35 + r3 * 0.15, 1.65);
    }

    void main() {
      float t = uTime * uSpeed + uPhase;

      // Horizontal soft fade at ribbon ends
      float edgeX = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);

      // Vertical curtain profile: bright lower band, wispy fading upper veil
      float bottomEdge = smoothstep(0.0, 0.14, vUv.y);
      float topFade = pow(1.0 - smoothstep(0.18, 1.0, vUv.y), 1.45);
      float verticalProfile = bottomEdge * topFade;

      // Shimmering vertical striations / folds
      float shimmer = curtainRay(vUv.x + vWave * 0.008, t);
      float foldBoost = 0.55 + 0.85 * shimmer;

      // Color gradient: emerald green -> luminous cyan -> ethereal violet
      vec3 emerald = vec3(0.08, 0.98, 0.58);
      vec3 cyan = vec3(0.05, 0.88, 0.98);
      vec3 violet = vec3(0.56, 0.24, 0.96);

      float cMix1 = smoothstep(0.08, 0.48, vUv.y + 0.08 * sin(vUv.x * 10.0 + t));
      float cMix2 = smoothstep(0.42, 0.92, vUv.y + 0.06 * cos(vUv.x * 7.0 - t * 0.8));

      vec3 col = mix(emerald, cyan, cMix1);
      col = mix(col, violet, cMix2);

      // Subtle bright lower rim
      float lowerRim = exp(-pow((vUv.y - 0.13) * 9.5, 2.0)) * 0.65;
      col += emerald * lowerRim;

      float alpha = edgeX * verticalProfile * foldBoost * uIntensity * 0.72;
      alpha = clamp(alpha, 0.0, 0.95);

      gl_FragColor = vec4(col * (1.05 + 0.35 * shimmer), alpha);
    }
  `;

  for (const cfg of configs) {
    const geo = new THREE.PlaneGeometry(cfg.width, cfg.height, 96, 20);
    const posAttr = geo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const nx = x / (cfg.width * 0.5);
      const bendZ =
        Math.sin(nx * Math.PI * cfg.curveFreq + cfg.phase) * cfg.curveAmp -
        nx * nx * 14;
      posAttr.setZ(i, bendZ);
    }
    geo.computeVertexNormals();

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: cfg.speed },
        uPhase: { value: cfg.phase },
        uIntensity: { value: cfg.intensity },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cfg.xOffset, cfg.y, cfg.z);
    mesh.rotation.y = cfg.rotY;
    auroraGroup.add(mesh);
    materials.push(mat);
  }

  return { auroraGroup, materials };
}

function getRidgeHeight(x, z) {
  // Foreground snow ridge around z = 0..8, sloping down into a valley around z = -18..-32
  const foregroundHill =
    Math.exp(-Math.pow((z - 2.5) / 11.0, 2)) *
    (2.6 + 0.7 * Math.cos(x * 0.14) - 0.015 * x * x);
  const gentleRoll =
    Math.sin(x * 0.09 + 0.6) * Math.cos(z * 0.08) * 0.85 +
    Math.sin(x * 0.22 - z * 0.16) * 0.28;
  const valleyDip = -Math.exp(-Math.pow((z + 24) / 14.0, 2)) * 2.8;
  return foregroundHill + gentleRoll + valleyDip - 1.2;
}

function createTerrain(THREE) {
  const terrainGroup = new THREE.Group();

  // Main snow ridge
  const groundGeo = new THREE.PlaneGeometry(140, 120, 96, 80);
  groundGeo.rotateX(-Math.PI / 2);
  const pos = groundGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i) - 18;
    pos.setZ(i, z);
    pos.setY(i, getRidgeHeight(x, z));
  }
  groundGeo.computeVertexNormals();

  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xcfe4f5,
    roughness: 0.78,
    metalness: 0.05,
    emissive: new THREE.Color(0x072026),
    emissiveIntensity: 0.35,
  });
  const groundMesh = new THREE.Mesh(groundGeo, snowMat);
  groundMesh.receiveShadow = true;
  terrainGroup.add(groundMesh);

  // Frozen glacial lake in the valley reflecting aurora glow
  const lakeGeo = new THREE.PlaneGeometry(110, 32);
  lakeGeo.rotateX(-Math.PI / 2);
  const lakeMat = new THREE.MeshStandardMaterial({
    color: 0x0b2538,
    roughness: 0.14,
    metalness: 0.45,
    emissive: new THREE.Color(0x06383a),
    emissiveIntensity: 0.45,
  });
  const lake = new THREE.Mesh(lakeGeo, lakeMat);
  lake.position.set(0, -2.55, -24);
  terrainGroup.add(lake);

  // Distant jagged arctic mountain silhouettes
  const mountainMat = new THREE.MeshStandardMaterial({
    color: 0x10233a,
    roughness: 0.9,
    metalness: 0.05,
    emissive: new THREE.Color(0x041522),
    emissiveIntensity: 0.35,
    flatShading: true,
  });

  const peaks = [
    { x: -48, z: -56, r: 22, h: 24 },
    { x: -24, z: -64, r: 26, h: 29 },
    { x: 4, z: -70, r: 28, h: 22 },
    { x: 28, z: -62, r: 24, h: 27 },
    { x: 52, z: -54, r: 22, h: 21 },
  ];

  for (const p of peaks) {
    const coneGeo = new THREE.ConeGeometry(p.r, p.h, 7);
    const mesh = new THREE.Mesh(coneGeo, mountainMat);
    mesh.position.set(p.x, p.h * 0.5 - 4.5, p.z);
    mesh.rotation.y = p.x * 0.1;
    terrainGroup.add(mesh);
  }

  return { terrainGroup, snowMat, lakeMat };
}

function createSnowfall(THREE, raster2d) {
  const count = 880;
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 44;
    positions[i * 3 + 1] = Math.random() * 24 - 1;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 38 + 4;
    speeds[i] = 0.55 + Math.random() * 0.95;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const snowTex =
    raster2d && typeof raster2d.createSnowflakeTexture === 'function'
      ? raster2d.createSnowflakeTexture(THREE)
      : null;

  const mat = new THREE.PointsMaterial({
    color: 0xeaf9ff,
    size: 0.3,
    map: snowTex || undefined,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  return { points, positions, speeds, phases, count };
}

export function createScene(THREE, { raster2d } = {}) {
  const group = new THREE.Group();

  // --- Lighting ---
  const hemiLight = new THREE.HemisphereLight(0xb8e6ff, 0x0b1a30, 0.72);
  group.add(hemiLight);

  // Soft warm-silver moonlight key light on hero animal faces (reads as crisp moonlit white/cream)
  const faceKeyLight = new THREE.DirectionalLight(0xfff4e6, 1.45);
  faceKeyLight.position.set(-6, 11, 15);
  group.add(faceKeyLight);

  // Cool silver moonlight rim from upper-left sky
  const moonLight = new THREE.DirectionalLight(0xa8d4ff, 0.85);
  moonLight.position.set(-28, 34, -40);
  group.add(moonLight);

  // Emerald-cyan rim/bounce lights from the aurora behind the animals
  const auroraBounceGreen = new THREE.PointLight(0x1effa8, 2.2, 55, 1.4);
  auroraBounceGreen.position.set(-4, 14, -10);
  group.add(auroraBounceGreen);

  const auroraBounceCyan = new THREE.PointLight(0x18d8ff, 1.6, 50, 1.4);
  auroraBounceCyan.position.set(10, 16, -16);
  group.add(auroraBounceCyan);

  // --- Sky, Stars, Moon, Aurora ---
  const { points: starfield, material: starMat } = createStarfield(THREE);
  group.add(starfield);

  const moon = createMoon(THREE);
  group.add(moon);

  const { auroraGroup, materials: auroraMaterials } = createAuroraRibbons(THREE);
  group.add(auroraGroup);

  // --- Snow Ridge & Distant Mountains ---
  const { terrainGroup, snowMat, lakeMat } = createTerrain(THREE);
  group.add(terrainGroup);

  // --- 3D GLB Animals on the Snow Ridge (3/4 hero angles under the Aurora) ---
  const heroReindeer = loadGLBModel('./assets/models/reindeer.glb', {
    targetSize: 2.8,
    groundToZero: true,
    emissiveColor: 0x0d423e,
    emissiveIntensity: 0.24,
    roughnessOverride: 0.65,
  });
  const heroX = -1.75;
  const heroZ = 3.1;
  const heroBaseRotY = 0.62;
  heroReindeer.container.position.set(heroX, getRidgeHeight(heroX, heroZ) - 0.06, heroZ);
  heroReindeer.container.rotation.y = heroBaseRotY;
  group.add(heroReindeer.container);

  const companionReindeer = loadGLBModel('./assets/models/reindeer.glb', {
    targetSize: 2.3,
    groundToZero: true,
    emissiveColor: 0x0a3440,
    emissiveIntensity: 0.22,
    roughnessOverride: 0.68,
  });
  const compX = -0.15;
  const compZ = 3.75;
  const compBaseRotY = 0.34;
  companionReindeer.container.position.set(compX, getRidgeHeight(compX, compZ) - 0.05, compZ);
  companionReindeer.container.rotation.y = compBaseRotY;
  group.add(companionReindeer.container);

  const arcticFox = loadGLBModel('./assets/models/arctic_fox.glb', {
    targetSize: 1.35,
    groundToZero: true,
    tintColor: 0xeaf4ff,
    emissiveColor: 0x103c48,
    emissiveIntensity: 0.24,
    preferredClip: 'Survey',
    timeScale: 0.75,
  });
  const foxX = 2.05;
  const foxZ = 4.15;
  const foxBaseRotY = -0.58;
  arcticFox.container.position.set(foxX, getRidgeHeight(foxX, foxZ) - 0.04, foxZ);
  arcticFox.container.rotation.y = foxBaseRotY;
  group.add(arcticFox.container);

  // Subtle aurora-tinted rim light dedicated to crisply outlining the ridge animals
  const animalRimLight = new THREE.PointLight(0x4effd6, 1.4, 18, 1.5);
  animalRimLight.position.set(0.2, 4.8, 0.8);
  group.add(animalRimLight);

  // --- Gentle Falling Snow ---
  const snow = createSnowfall(THREE, raster2d);
  group.add(snow.points);

  // --- Per-frame Update ---
  function update(localTime, duration, camera, delta) {
    const dt = Math.min(delta || 0.016, 0.1);
    const tNorm = smoothstep(0, 1, localTime / Math.max(duration || 10, 0.001));

    // Animate star twinkling
    starMat.uniforms.uTime.value = localTime;

    // Animate aurora curtains
    for (const mat of auroraMaterials) {
      mat.uniforms.uTime.value = localTime;
    }

    // Pulse aurora bounce lights on snow and lake
    const pulseA = 0.5 + 0.5 * Math.sin(localTime * 0.85);
    const pulseB = 0.5 + 0.5 * Math.cos(localTime * 0.62 + 1.1);
    auroraBounceGreen.intensity = 1.85 + pulseA * 0.85;
    auroraBounceGreen.position.x = -4 + Math.sin(localTime * 0.35) * 6;
    auroraBounceCyan.intensity = 1.3 + pulseB * 0.75;
    auroraBounceCyan.position.x = 10 + Math.cos(localTime * 0.28) * 5;
    snowMat.emissiveIntensity = 0.3 + pulseA * 0.12;
    lakeMat.emissiveIntensity = 0.38 + pulseB * 0.18;

    // Advance GLB model animations
    heroReindeer.update(dt);
    companionReindeer.update(dt);
    arcticFox.update(dt);

    // Subtle aurora rim pulse on the ridge animals
    animalRimLight.intensity = 1.15 + pulseA * 0.55;

    // Gentle life-like breathing & sky-gazing motion
    const heroBreath = 1 + Math.sin(localTime * 1.35) * 0.014;
    heroReindeer.container.scale.set(1, heroBreath, 1);
    heroReindeer.container.rotation.x = -0.05 + Math.sin(localTime * 0.65) * 0.025;
    heroReindeer.container.rotation.y = heroBaseRotY + Math.sin(localTime * 0.35) * 0.05;

    const compBreath = 1 + Math.sin(localTime * 1.55 + 1.1) * 0.015;
    companionReindeer.container.scale.set(1, compBreath, 1);
    companionReindeer.container.rotation.x = -0.06 + Math.sin(localTime * 0.8 + 0.9) * 0.03;
    companionReindeer.container.rotation.y = compBaseRotY + Math.sin(localTime * 0.42 + 0.7) * 0.06;

    const foxBreath = 1 + Math.sin(localTime * 1.9 + 2.0) * 0.016;
    arcticFox.container.scale.set(1, foxBreath, 1);
    arcticFox.container.rotation.x = -0.04 + Math.sin(localTime * 0.95 + 1.6) * 0.025;
    arcticFox.container.rotation.y = foxBaseRotY + Math.sin(localTime * 0.48 + 1.3) * 0.07;

    // Update falling snow particles
    const posArr = snow.positions;
    for (let i = 0; i < snow.count; i++) {
      const idx = i * 3;
      posArr[idx] += Math.sin(localTime * 0.7 + snow.phases[i]) * 0.38 * dt;
      posArr[idx + 1] -= snow.speeds[i] * dt;
      if (posArr[idx + 1] < -1.5) {
        posArr[idx + 1] = 23;
        posArr[idx] = (Math.random() - 0.5) * 44;
      }
    }
    snow.points.geometry.attributes.position.needsUpdate = true;

    // Sweeping crane-up camera: starts at a 3/4 hero angle framing the animals' faces with the aurora behind & above, then cranes up into the glowing sky
    const camX = 1.6 - tNorm * 4.2 + Math.sin(tNorm * Math.PI) * 1.1;
    const camY = 2.55 + Math.pow(tNorm, 1.3) * 9.6;
    const camZ = 10.6 - tNorm * 5.2;
    camera.position.set(camX, camY, camZ);

    const lookX = 0.0 - tNorm * 1.2;
    const lookY = 2.9 + tNorm * 20.8;
    const lookZ = -12.0 - tNorm * 32.0;
    camera.lookAt(lookX, lookY, lookZ);
  }

  return {
    id: 'scene5',
    title: 'Vũ Điệu Cực Quang',
    subtitle: 'Khi màn đêm buông xuống, dải cực quang rực rỡ thắp sáng cả bầu trời Bắc Cực.',
    species: {
      name: 'Cực Quang Bắc Cực',
      latin: 'Aurora Borealis',
      temp: '-40°C',
      fact: 'Ánh sáng kỳ ảo từ gió mặt trời va chạm với khí quyển Trái Đất.',
    },
    skyColor: 0x040b18,
    fogColor: 0x061326,
    fogDensity: 0.012,
    group,
    update,
  };
}
