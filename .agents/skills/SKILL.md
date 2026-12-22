---
name: threejs-html-video
description: Reusable studio skill to build scalable multi-scene animated HTML videos (from short 3–6 scene explainers to 15–30+ scene multi-act documentaries) for ANY topic (history, literature, travel, world documentaries, news explainers, science, wildlife) using a 3D-model-first Three.js pipeline (maximizing real GLB/GLTF models across humans/characters, animals, environments, foliage, architecture, and props), 2D Canvas raster graphics & kinetic typography, procedural Web Audio soundscapes + SFX, voiceover narration, and audio-muxed WebM video export. Supports parallel subagent scene authoring.
---
# Three.js + 2D Raster HTML Video Studio (Universal)

Use this skill to create self-contained, cinematic, multi-scene animated videos rendered directly in HTML for **any subject domain** — **history, literature, travel, world documentaries, news explainers, science, education, or nature/wildlife** — and **any length or scene count** (never arbitrarily limited to 4–5 scenes).

## Scalable Story Structure & Scene Count (No Arbitrary Cap)

Do **not** cap videos to a few scenes. Scale the number of scenes naturally to match the narrative depth, topic complexity, or user-requested runtime:

- **Short / Explainer (3–6 scenes, ~30s–60s)**: Tight hook, 2–4 core beats, punchy outro.
- **Standard Documentary / Story (8–15 scenes, ~1.5–3 min)**: Structured into 2–3 Acts with varied shot types (establishing wide shots, character close-ups, environmental transitions, key milestones).
- **Long-Form / Multi-Act Narrative (16–30+ scenes, ~3–6+ min)**: Organized into **Acts / Chapters** (e.g., *Act I: Origins*, *Act II: Turning Point*, *Act III: Climax & Legacy*) with a shared **Story Bible** (recurring `.glb` characters/locations, color progression, and musical motifs) and **varied scene durations** (e.g., 4s montage cuts to 16s dramatic set-pieces, or auto-sized to voiceover length).

Every video combines:

- **Default Language — Vietnamese (`vi`)**: Unless the user explicitly requests another language, generate all UI labels, opening/closing titles, chapter titles, callout/fact cards, kinetic subtitles, and voiceover narration in **natural, expressive Vietnamese** (using macOS `say -v Linh` or equivalent Vietnamese TTS for headless WebM export).
- **3D-Model-First Composition (Maximize Real GLB/GLTF Coverage)**: Always maximize the use of real `.glb`/`.gltf` 3D models across **every tangible element of the scene** — including **humans & characters** (historical/literary figures, locals, travelers, workers, soldiers, pedestrians, crowds), **animals & wildlife**, **scenery & environments** (trees, palms, mangroves, reeds, bushes, flowers, rocks, cliffs, terrain islands), **architecture & landmarks** (houses, temples, bridges, monuments, docks, fences, streetlamps), **vehicles & vessels**, and **storytelling props**.
  - For living or moving subjects (**humans/characters**, animals, vehicles, windmills, flags), prioritize **rigged 3D models with embedded skeletal animations (`animations.length > 0`)** via `GLTFLoader` + `AnimationMixer` (e.g., `idle`, `walk`, `run`, `talk`, `wave`, `sit`, `work`) so scenes never look frozen. **Rigged alone is NOT enough**: always verify visual aesthetic quality & silhouette (reject ultra-low-poly blocky/origami meshes even if they have animations; fall back to a smooth articulated multi-part rig with procedural PBR textures only when no high-aesthetic rigged `.glb` exists).
  - **Limit procedural Three.js code** strictly to continuous/dynamic elements that cannot be statically modeled: base terrain/heightmap planes, animated water/ocean shaders, sky domes/atmospheric fog, lighting, and soft-textured `THREE.Points` particles (never raw square points). Do **not** build humans, animals, trees, buildings, rocks, boats, or props out of crude boxes/spheres/cones when real `.glb` assets can be sourced.
- **2D Canvas Raster Graphics & Kinetic Typography**: Procedural textures, animated title reveals, dynamic lower-thirds, callout/fact cards, kinetic word-highlighted subtitles, and topic-matched atmospheric particles.
- **Layered Audio (Ambience + SFX + Voiceover Narration)**: Procedural Web Audio soundscapes, scene-specific illustrative SFX, and optional **TTS/voiceover narration** mixed with automatic background ducking.
- **Audio-Muxed WebM Export**: Browser `MediaRecorder` (`video+audio`) and headless CLI export (`Playwright` + `FFmpeg` -> `VP9 + Opus`).

## Architecture

Organize every video project into a clean, reusable ES-module structure:

```text
<video-project>/
├── index.html                 # 16:9 stage, WebGL + 2D overlay canvases, importmap (three + three/addons/), playback & WebM export UI
├── assets/
│   └── models/                # Local .glb/.gltf 3D models (humans/characters, animals, foliage, rocks, buildings, vehicles, props — CC0/CC-BY/MIT)
├── scripts/
│   └── export-webm.mjs        # Headless Playwright + FFmpeg audio/voiceover-muxed WebM exporter (serves .glb/.gltf, awaits window.__modelsReady)
└── src/
    ├── main.js                # Master timeline, scene switcher, crossfades, MediaRecorder (video+audio)
    ├── engine/
    │   ├── model_loader.js    # Reusable GLTFLoader + SkeletonUtils.clone + scale/pivot normalization + AnimationMixer + __modelsReady
    │   ├── raster2d.js        # 2D raster textures + kinetic typography + atmospheric particles
    │   ├── audio.js           # Scene-aware Web Audio ambience + procedural SFX + MediaStream output
    │   └── soundtrack_pcm.js  # Deterministic PCM soundtrack generator for CLI export
    └── scenes/
        ├── index.js           # Scene manifest/registry (ordered list of scenes, acts, durations, transitions)
        ├── scene01_*.js       # Independent 3D scene module (authored in parallel)
        ├── scene02_*.js
        └── ...                # Scales cleanly to 10, 20, 30+ scenes (zero-padded numbering)
```

### Scaling Engine Performance for Many Scenes (10–30+ Scenes)

When building longer videos with many scenes, avoid mounting every scene's meshes and `AnimationMixer`s into WebGL simultaneously:
- **Shared `.glb` Asset Cache**: `model_loader.js` caches every loaded `.glb` once by path and clones (`scene.clone()` / `SkeletonUtils.clone`) per scene.
- **Windowed / Lazy Scene Lifecycle**: For 10+ scenes, support optional `mount()` / `unmount()` / `dispose()` hooks in the scene contract (or lazy-create scenes on demand), keeping only the active scene (and next scene during crossfade) attached to the `THREE.Scene` and disposing unused GPU geometries/materials/targets after a scene finishes so WebGL memory stays flat.
- **Manifest-Driven Timeline (`src/scenes/index.js`)**: Register all scenes in a single manifest array (`{ id, act, duration, transition, create }`) rather than hardcoding a fixed number of imports in `main.js`. Support varied transitions (`crossfade`, `cut`, `dip-to-black`) and voiceover-driven durations (`ttsDuration + padding`).

## Real 3D Models (GLB/GLTF) First — Across Every Scene Element

Whenever building a scene, **default to real `.glb`/`.gltf` models for ALL physical objects**:
- **Humans & Characters**: Historical/literary figures, villagers, pedestrians, travelers, farmers, fishermen, scientists, crowds — prefer rigged humanoid `.glb` models with `idle`, `walk`, `talk`, or gesture animations, cloned via `SkeletonUtils.clone` with varied `materialMap` clothing colors and animation time offsets so crowds feel alive.
- **Hero & Ambient Fauna**: Animals, birds, fish, marine life, insects.
- **Environment & Scenery**: Trees, foliage, shrubs, grass clusters, rocks, boulders, cliffs, coral, icebergs, islands.
- **Architecture & Structures**: Houses, villages, temples, towers, bridges, piers, walls, arches, ruins, city blocks.
- **Vehicles & Props**: Boats, ships, cars, trains, lanterns, crates, market stalls, furniture, artifacts.

1. **Verified Free Direct-Download Sources (CC0 / CC-BY / MIT)**:
   - **Poly Pizza** (`https://poly.pizza`, direct `https://static.poly.pizza/*.glb`, CC-BY 3.0 / CC0 — huge library for **humans/characters**, animals, trees, rocks, buildings, landmarks, vehicles, and props; includes Quaternius animated packs and Google Data Arts wildlife).
   - **Quaternius / Kenney** (CC0 public domain 3D kits — *Ultimate Animated Character Pack*, *Universal Animation Library*, *Modular Women/Men*, *Ultimate Animated Animal Pack*, *Ultimate Nature Pack*, *Modular Village/City/Medieval/Sci-Fi Buildings*, *Adventure Props* — cohesive art style across humans, animals, and environments).
   - **Mint.gg Free 3D Models** (`https://mint.gg/free-3d-models`, CC0 1.0 Public Domain, direct `.glb` downloads — high-detail textured organic models, 10k–25k triangles).
   - **Animundo** (`https://animundo.app/animals/<species>/<species>.glb`, CC BY 4.0 — rigged & animated low/mid-poly wildlife `.glb` models with `walk`, `run`, `eat`, `idle`, `sleep` skeletal clips, e.g. `capybara.glb`).
   - **KhronosGroup/glTF-Sample-Assets** (`https://github.com/KhronosGroup/glTF-Sample-Assets` — rigged animated humanoid/character reference models and PBR props).
   - **Mixamo / Blender Exports**: Rigged human characters auto-rigged via Mixamo/AccuRIG or custom `.blend` scenes exported via `File -> Export -> glTF 2.0 (.glb)` with embedded textures and baked skeletal animations.
2. **Scene Asset Density & Efficient Scattering**:
   - Never drop a single `.glb` hero onto a bare procedural plane. Populate foreground, midground, and background with multiple `.glb` human/character, environment, architecture, foliage, and prop models to create depth and framing.
   - Reuse loaded `.glb` assets (humans, trees, rocks, reeds, buildings, lamps) across scenes by cloning (`scene.clone()` for static models, `SkeletonUtils.clone` for rigged humans/animals) or batching with `THREE.InstancedMesh` when scattering dozens of repeated static elements, varying scale, Y-rotation, clothing colors (`materialMap`), and animation phase offsets so clusters and crowds look organic while keeping render performance smooth.
3. **Download, Quality, Rigging & Style Cohesion Verification**:
   - Save models locally under `assets/models/<name>.glb` so playback and headless export work reliably offline without CORS issues.
   - Always verify each downloaded `.glb` starts with the 4-byte `glTF` magic header (`head -c 4 file.glb`), has a reasonable size (prefer **> 100 KB** for hero organic subjects, < 15 MB), and **inspect `animations` & `skins` in the glTF JSON** immediately after download.
   - **Avoid the "Rocking Statue" Trap (Static Mesh vs. Rigged `SkinnedMesh`)**:
     - A static sculpted `.glb` (`animations: []`, no skeleton/rig) cannot move its legs, arms, head, or tail independently. **Never** fake walking/running on a static mesh by bouncing or tilting the whole rigid object on land — it will look like a wobbling statue.
     - For hero humans/characters and animals that must walk, run, or gesture, **require a rigged `.glb` with embedded skeletal animations** (e.g., Quaternius, Khronos, Blender/Mixamo/AccuRIG auto-rigged `.glb`).
     - If a subject only has a static sculpted `.glb` available (e.g., sitting/standing pose), **stage it in a pose that matches its sculpt** (resting, standing on a boat/balcony, sunbathing, or partially submerged swimming) and let **rigged companion characters/wildlife + camera choreography + living foliage/water** carry the locomotion.
   - **Aesthetic & Visual Quality Gate (Rigged != Automatic Pass)**:
     - Always inspect rendered keyframes of every `.glb`. **Reject** ultra-low-poly blocky/toy/origami models (often < 80 KB with boxy faces/limbs) even if they have `walk`/`idle` animations — visual appeal and recognizability come first!
     - When no high-aesthetic rigged `.glb` exists for a hero subject, build a **smooth, articulated multi-part 3D rig** (organic sculpted geometry + procedural PBR textures + jointed neck/head/limbs for real `walk`, `idle`, `gesture` cycles) instead of settling for an ugly blocky `.glb`.
     - For `THREE.Points` (splashes, pollen, fireflies, snow), **always** attach a soft circular radial `CanvasTexture` (`map`, `transparent: true`, `depthWrite: false`) so particles never render as harsh white squares.
4. **Engine Integration (`src/engine/model_loader.js`)**:
   - Add `"three/addons/": "https://unpkg.com/three@0.170.0/examples/jsm/"` to `index.html`'s importmap.
   - Use `GLTFLoader` + `SkeletonUtils.clone` (required for cloning rigged/skinned humans and animals cleanly across multiple instances) and cache loaded `gltf` assets by path so environment/prop `.glb` models are fetched only once and reused across scenes.
   - **Critical `SkinnedMesh` & Orientation Fixes**:
     - Set `child.frustumCulled = false` on all loaded meshes so rigged/animated `SkinnedMesh` models with small bind-pose bounding spheres are never culled out of frame.
     - Support pre-grounding `rotationX` / `rotationZ` (for Z-up exported `.glb` models that otherwise stand vertically) and call `model.updateMatrixWorld(true)` **before** measuring `THREE.Box3().setFromObject(model)`.
     - Support `materialMap` (`{ [materialName]: hexColor }`) to selectively recolor clothing/fur/building materials while preserving dark eyes/noses/details, and `smoothNormals: true` (`computeVertexNormals()` + `flatShading = false`) to soften faceted organic meshes.
   - Auto-normalize bounding box to `targetSize`, center X/Z, ground `min.y` to `0`, enable shadows, and wire up `THREE.AnimationMixer` for embedded clips.
   - Register every load in `window.__modelsReady` and await `window.__modelsReady()` in `scripts/export-webm.mjs` before clicking `#btn-start` (and serve `.glb` as `model/gltf-binary`).

## Shared Scene Module Contract (Domain-Agnostic)

Every scene module under `src/scenes/` MUST export `createScene(THREE, { raster2d })`:

```js
export function createScene(THREE, { raster2d }) {
  const group = new THREE.Group();
  // Assemble real 3D .glb/.gltf models (humans/characters, animals, environment, architecture, foliage, props), lights, particles, shaders inside `group`
  return {
    id: 'scene01',
    act: 'Act I: Origins', // Optional act/chapter grouping for multi-act videos
    duration: 10,          // Per-scene duration in seconds (varied for pacing, or synced to voiceover)
    transition: 'crossfade', // 'crossfade' | 'cut' | 'dip-to-black'
    title: 'Chapter / Scene Title',
    subtitle: 'Narrative line shown with kinetic word-by-word highlight.',
    narration: 'Optional voiceover script spoken for this scene (defaults to subtitle).',
    callout: {
      // Reusable for ANY topic: historical figure/event, literary work, destination, news stat, species, etc.
      heading: 'Primary Subject Name',
      sublabel: 'Year / Location / Category / Latin Name',
      metric: '1945' /* or '-28°C', '12.4M', '+4.2%' */,
      fact: 'Concise educational or narrative insight.',
    },
    atmosphere: 'snow', // e.g., 'snow' | 'dust' | 'rain' | 'embers' | 'bubbles' | 'stars' | 'none'
    skyColor: 0x1d2d4a,
    fogColor: 0x3b4d6b,
    fogDensity: 0.014,
    group,
    update(localTime, duration, camera, delta) {
      // Animate 3D subjects, environment, and cinematic camera movement
    },
    // Optional lifecycle hooks for large (10–30+ scene) videos to keep WebGL memory flat:
    dispose() {
      // Release scene-specific geometries/textures/materials when unmounted
    },
  };
}
```

## Visual & Cinematography Standards

1. **Clear, Recognizable Hero Subjects & Framing**:
   - **Never frame hero characters, animals, landmarks, or objects solely from behind or in flat silhouette** (unless intentionally dramatic). Use **3/4 front hero angles** or smooth orbiting cameras so key details (faces, eyes with specular catchlights, architectural facades, artifacts, text/diagrams) are crisp and immediately readable.
   - Always pair **key light + cool/warm rim light** so dark subjects never turn into black blobs and bright subjects never blend into bright backgrounds.
2. **Topic-Matched Living Environments, Motion & Depth**:
   - **Never leave a scene feeling static or frozen**: Every scene must have continuous, layered motion — skeletal-animated hero/companion humans and animals (walking, gesturing, swimming, flying), swaying `.glb` foliage/trees/reeds, animated water waves/ripples, drifting clouds or sunbeams, and lively ambient wildlife (birds, butterflies, fish, fireflies).
   - If a specific hero species only has a static `.glb` mesh available, give it **lively locomotion & squash/stretch/head-bob motion** (waddling paths, swimming strokes with wake splashes, playful hops) rather than leaving it parked in one spot.
   - Layer 3D depth particles with 2D foreground/midground atmospheric particles in `raster2d.js` tailored to the topic (e.g., falling snow for polar/winter, floating golden dust motes/pollen for nature/history, rain/bokeh for city/news, embers for battle/volcano, bubbles for ocean, stars/fireflies for night).
3. **Kinetic Typography & Motion Graphics (No Static Corner Clutter)**:
   - Never leave static text boxes parked in corners for an entire scene.
   - **Opening & Closing Cards**: Full cinematic title reveal on Scene 1 intro and closing credits on the final scene outro.
   - **Scene Chapter Title (0.4s–3.8s)**: Dynamic animated reveal (staggered letter/word entrance, expanding glowing accent bar, alternating left/right composition), then clean exit so the 3D scene breathes.
   - **Animated Callout / Fact Card (3.5s–9.6s)**: Slide/mask reveal with pulsing reticle, animated counting metric (year, temperature, percentage, distance), and staggered word-by-word fact reveal.
   - **Kinetic Subtitles**: Clean soft bottom scrim with word-by-word entrance and active-word highlight wave synchronized to pacing.
4. **Layered Audio: Ambience + Illustrative SFX + Voiceover Narration**:
   - **Procedural Ambience & SFX**: `audio.js` and `soundtrack_pcm.js` tailor background ambience and illustrative SFX to each scene (e.g., wind/waves/animal calls for nature, parchment/quill/orchestral swells for history/literature, newsroom pulse/whooshes for news, street/ambient chimes for travel).
   - **Voiceover Narration (Thuyết minh)**:
     - Support generating per-scene voiceover audio from `scene.narration` (or `scene.subtitle`) using local TTS (e.g., macOS `say`, `edge-tts`, `piper`) or cloud TTS APIs.
     - During CLI WebM export, align each scene's voiceover clip to its exact scene start timestamp (`adelay`) and mix it over the procedural soundtrack using FFmpeg `sidechaincompress` / volume ducking so the narration is crystal clear over the ambient music and SFX.

## Parallel Multi-Agent Workflow (Multi-Stage & Multi-Slide)

**Always maximize parallelism by spawning multiple subagents (`invoke_subagent`) simultaneously across BOTH independent pipeline stages AND all scenes/slides at once** — never author scenes or hunt assets one-by-one sequentially:

1. **Stage 1 — Parallel Asset Scouting + Engine Scaffolding (Run Simultaneously)**:
   - Spawn **3–4 Model Scout subagents in parallel** to search, download, and verify `.glb` 3D models across **all categories** (e.g., Agent A: humans/characters & hero animals, Agent B: architecture/buildings/landmarks/vehicles, Agent C: trees/foliage/rocks/terrain props, Agent D: ambient wildlife/storytelling props).
   - **At the same time**, scaffold/upgrade the core engine (`index.html`, `src/main.js`, `src/engine/model_loader.js`, `src/engine/raster2d.js`, `src/engine/audio.js`, `src/engine/soundtrack_pcm.js`, `scripts/export-webm.mjs`) so the engine is ready the moment the models finish downloading.
2. **Stage 2 — Parallel Scene / Slide Authoring (Scales to Any Scene Count)**:
   - **Small / Medium (≤ 10 scenes)**: Fan out **one subagent per scene simultaneously** in a single turn.
   - **Large / Long-Form (12–30+ scenes)**: First write a concise **Story Bible & Scene Manifest** (shared recurring `.glb` paths, act color palettes, lighting/continuity notes, and per-scene brief), then fan out in **parallel waves (6–8 scene subagents per wave)** or **Act-based batches (e.g., 1 subagent per 2–4 related scenes)** so every scene stays visually cohesive without hitting concurrency bottlenecks.
   - Pass each agent the exact Scene Module Contract, its assigned human/animal + environment/architecture/prop `.glb` model paths, hero 3/4 framing rules, and topic-specific visual brief.
   - Each scene agent writes/upgrades its scene module and verifies syntax (`node --check`) independently.
3. **Stage 3 — Export, Visual QA & Parallel Fixes**:
   - Run `scripts/export-webm.mjs` to render fullscreen 1280×720 `.webm` with **VP9 video + Opus audio (soundtrack + SFX + optional voiceover)**. For very long videos (15+ scenes / > 3 min), optionally export per-act or per-scene chunks and concatenate via `ffmpeg -f concat` before muxing the full soundtrack + voiceover to avoid browser memory bloat.
   - Verify with `ffprobe` that both `video` and `audio` streams exist and audio is non-silent.
   - Extract keyframe PNGs across every scene using `ffmpeg` and visually inspect them in parallel (`read_file`) — for 12+ scenes, you can also generate an `ffmpeg` storyboard contact sheet (`tile=4x4`) to spot issues at a glance, then inspect individual scenes closely — to confirm: rich `.glb` 3D models across humans, subjects, and environments properly scaled/oriented, clear hero subjects/faces, visible atmosphere/particles, dynamic kinetic typography, and clean framing.
   - If multiple scenes need adjustments, spawn **parallel fixer subagents** (one per scene needing fixes) and re-export until every scene passes.

## Packaging & Reuse (`npx skills` / `ask-skill`)

This skill lives in `.agents/skills/threejs-html-video/SKILL.md` with standard YAML frontmatter (`name`, `description`) so it is automatically discoverable and installable from a Git repository via:

- `npx skills add <owner>/<repo> --skill threejs-html-video` (or `npx ask-skill` / compatible agent skill managers).
- Keep all instructions and contracts domain-agnostic inside `SKILL.md` so any future project (history, literature, travel, news, science, nature) can reuse it directly without project-specific hardcoding.
