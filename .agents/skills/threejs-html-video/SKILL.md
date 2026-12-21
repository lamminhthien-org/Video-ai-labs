---
name: threejs-html-video
description: >-
  Reusable studio skill to build multi-scene animated HTML videos for ANY topic
  (history, literature, travel, world documentaries, news explainers, science,
  wildlife) using Three.js 3D scenes, 2D Canvas raster graphics & kinetic
  typography, procedural Web Audio soundscapes + SFX, voiceover narration, and
  audio-muxed WebM video export. Supports parallel subagent scene authoring.
---

# Three.js + 2D Raster HTML Video Studio (Universal)

Use this skill to create self-contained, cinematic, multi-scene animated videos rendered directly in HTML for **any subject domain** — **history, literature, travel, world documentaries, news explainers, science, education, or nature/wildlife**.

Every video combines:
- **Default Language — Vietnamese (`vi`)**: Unless the user explicitly requests another language, generate all UI labels, opening/closing titles, chapter titles, callout/fact cards, kinetic subtitles, and voiceover narration in **natural, expressive Vietnamese** (using macOS `say -v Linh` or equivalent Vietnamese TTS for headless WebM export).
- **Three.js 3D Scenes & Rigged/Animated 3D Models (GLB/GLTF)**: Always prioritize **rigged 3D models with embedded skeletal animations (`animations.length > 0`)** across **ALL categories** — not just animals, but also **humans, characters, vehicles, architecture/landmarks (moving doors/windmills/flags), props, and nature/foliage** — via `GLTFLoader` + `AnimationMixer` so scenes never look frozen. **Rigged alone is NOT enough**: always verify visual aesthetic quality & silhouette (reject ultra-low-poly blocky/origami meshes even if they have animations; fall back to a smooth articulated multi-part rig with procedural fur/PBR textures when no high-aesthetic rigged `.glb` exists). Reserve procedural Three.js code for living environments, terrain, animated water, skyboxes, soft-textured particles (never raw square `THREE.Points`), and custom GLSL shaders.
- **2D Canvas Raster Graphics & Kinetic Typography**: Procedural textures, animated title reveals, dynamic lower-thirds, callout/fact cards, kinetic word-highlighted subtitles, and topic-matched atmospheric particles.
- **Layered Audio (Ambience + SFX + Voiceover Narration)**: Procedural Web Audio soundscapes, scene-specific illustrative SFX, and optional **TTS/voiceover narration** mixed with automatic background ducking.
- **Audio-Muxed WebM Export**: Browser `MediaRecorder` (`video+audio`) and headless CLI export (`Playwright` + `FFmpeg` -> `VP9 + Opus`).

## Architecture

Organize every video project into a clean, reusable ES-module structure:

```text
<video-project>/
├── index.html                 # 16:9 stage, WebGL + 2D overlay canvases, importmap (three + three/addons/), playback & WebM export UI
├── assets/
│   └── models/                # Local .glb/.gltf 3D models (verified binary glTF, CC0/CC-BY/MIT)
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
        ├── scene1_*.js        # Independent 3D scene module (authored in parallel)
        ├── scene2_*.js
        └── ...
```

## Real 3D Models (GLB/GLTF) Over Procedural Subjects

Whenever a video features **animals, people, characters, vehicles, or intricate real-world objects**, **prefer real 3D `.glb`/`.gltf` models** over hand-coded Three.js primitives (spheres/boxes/cylinders):

1. **Verified Free Direct-Download Sources (CC0 / CC-BY / MIT)**:
   - **Poly Pizza** (`https://poly.pizza`, direct `https://static.poly.pizza/*.glb`, CC-BY 3.0 / CC0 — great for animals, nature, architecture, props; includes Quaternius animated packs and Google Data Arts wildlife).
   - **Mint.gg Free 3D Models** (`https://mint.gg/free-3d-models`, CC0 1.0 Public Domain, direct `.glb` downloads — high-detail textured organic models, 10k–25k triangles).
   - **Quaternius / Kenney** (CC0 public domain 3D kits, e.g., *Ultimate Animated Animal Pack* with 20+ skeletal animations and clean multi-material slots for cohesive style).
   - **Animundo** (`https://animundo.app/animals/<species>/<species>.glb`, CC BY 4.0 — rigged & animated low/mid-poly wildlife `.glb` models with `walk`, `run`, `eat`, `idle`, `sleep` skeletal clips, e.g. `capybara.glb`).
   - **KhronosGroup/glTF-Sample-Assets** (`https://github.com/KhronosGroup/glTF-Sample-Assets` — rigged animated reference models).
   - **Blender Exports**: Custom `.blend` scenes exported via `File -> Export -> glTF 2.0 (.glb)` with embedded textures and baked skeletal animations.
2. **Download, Quality, Rigging & Style Cohesion Verification**:
   - Save models locally under `assets/models/<name>.glb` so playback and headless export work reliably offline without CORS issues.
   - Always verify each downloaded `.glb` starts with the 4-byte `glTF` magic header (`head -c 4 file.glb`), has a reasonable size (prefer **> 100 KB** for hero organic subjects, < 15 MB), and **inspect `animations` & `skins` in the glTF JSON** immediately after download.
   - **Avoid the "Rocking Statue" Trap (Static Mesh vs. Rigged `SkinnedMesh`)**:
     - A static sculpted `.glb` (`animations: []`, no skeleton/rig) cannot move its legs, head, or tail independently. **Never** fake walking/running on a static mesh by bouncing or tilting the whole rigid object on land — it will look like a wobbling statue.
     - For hero animals/characters that must walk, run, or gesture, **require a rigged `.glb` with embedded skeletal animations** (e.g., Quaternius, Khronos, Blender/Mixamo/AccuRIG auto-rigged `.glb`).
     - If a species only has a static sculpted `.glb` available (e.g., sitting pose), **stage it in a pose that matches its sculpt** (resting, sunbathing, or partially submerged swimming where legs are hidden) and let **rigged companion wildlife + camera choreography + living foliage/water** carry the locomotion.
   - **Aesthetic & Visual Quality Gate (Rigged ≠ Automatic Pass)**:
     - Always inspect rendered keyframes of every rigged `.glb`. **Reject** ultra-low-poly blocky/toy/origami models (often < 80 KB with boxy snouts/cube eyes) even if they have `walk`/`eat` animations — visual appeal and species recognizability come first!
     - When no high-aesthetic rigged `.glb` exists for a hero subject, build a **smooth, articulated multi-part 3D rig** (organic sculpted geometry + procedural fur/PBR textures + jointed neck/head/jaw/limbs for real `walk`, `graze`, `swim`, `idle` cycles) instead of settling for an ugly blocky `.glb`.
     - For `THREE.Points` (splashes, pollen, fireflies, snow), **always** attach a soft circular radial `CanvasTexture` (`map`, `transparent: true`, `depthWrite: false`) so particles never render as harsh white squares.
3. **Engine Integration (`src/engine/model_loader.js`)**:
   - Add `"three/addons/": "https://unpkg.com/three@0.170.0/examples/jsm/"` to `index.html`'s importmap.
   - Use `GLTFLoader` + `SkeletonUtils.clone` (required for cloning rigged/skinned models cleanly across multiple instances).
   - **Critical `SkinnedMesh` & Orientation Fixes**:
     - Set `child.frustumCulled = false` on all loaded meshes so rigged/animated `SkinnedMesh` models with small bind-pose bounding spheres are never culled out of frame.
     - Support pre-grounding `rotationX` / `rotationZ` (for Z-up exported `.glb` models that otherwise stand vertically) and call `model.updateMatrixWorld(true)` **before** measuring `THREE.Box3().setFromObject(model)`.
     - Support `materialMap` (`{ [materialName]: hexColor }`) to selectively recolor fur/clothing materials while preserving dark eyes/noses/details, and `smoothNormals: true` (`computeVertexNormals()` + `flatShading = false`) to soften faceted organic meshes.
   - Auto-normalize bounding box to `targetSize`, center X/Z, ground `min.y` to `0`, enable shadows, and wire up `THREE.AnimationMixer` for embedded clips.
   - Register every load in `window.__modelsReady` and await `window.__modelsReady()` in `scripts/export-webm.mjs` before clicking `#btn-start` (and serve `.glb` as `model/gltf-binary`).

## Shared Scene Module Contract (Domain-Agnostic)

Every scene module under `src/scenes/` MUST export `createScene(THREE, { raster2d })`:

```js
export function createScene(THREE, { raster2d }) {
  const group = new THREE.Group();
  // Build 3D subject, environment, lights, particles, shaders inside `group`
  return {
    id: 'scene1',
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
      // Animate 3D subject, environment, and cinematic camera movement
    },
  };
}
```

## Visual & Cinematography Standards

1. **Clear, Recognizable Hero Subjects & Framing**:
   - **Never frame hero characters, animals, landmarks, or objects solely from behind or in flat silhouette** (unless intentionally dramatic). Use **3/4 front hero angles** or smooth orbiting cameras so key details (faces, eyes with specular catchlights, architectural facades, artifacts, text/diagrams) are crisp and immediately readable.
   - Always pair **key light + cool/warm rim light** so dark subjects never turn into black blobs and bright subjects never blend into bright backgrounds.
2. **Topic-Matched Living Environments, Motion & Depth**:
   - **Never leave a scene feeling static or frozen**: Every scene must have continuous, layered motion — skeletal-animated hero/companion models (walking, swimming, flying), swaying foliage/reeds/palm fronds, animated water waves/ripples, drifting clouds or sunbeams, and lively ambient wildlife (birds, butterflies, fish, fireflies).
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
   - Spawn **2–4 Model Scout subagents in parallel** to search, download, and verify `.glb` 3D models for different subject groups (e.g., Agent A: mammals, Agent B: birds/marine, Agent C: props/landmarks).
   - **At the same time**, scaffold/upgrade the core engine (`index.html`, `src/main.js`, `src/engine/model_loader.js`, `src/engine/raster2d.js`, `src/engine/audio.js`, `src/engine/soundtrack_pcm.js`, `scripts/export-webm.mjs`) so the engine is ready the moment the models finish downloading.
2. **Stage 2 — Parallel Scene / Slide Authoring (1 Subagent per Scene/Slide)**:
   - Fan out **one subagent per scene/slide simultaneously** (e.g., 5–8 subagents in a single turn), passing each agent the exact Scene Module Contract, its assigned `.glb` model paths, hero 3/4 framing rules, and topic-specific visual brief.
   - Each scene agent writes/upgrades its scene module and verifies syntax (`node --check`) independently.
3. **Stage 3 — Export, Visual QA & Parallel Fixes**:
   - Run `scripts/export-webm.mjs` to render fullscreen 1280×720 `.webm` with **VP9 video + Opus audio (soundtrack + SFX + optional voiceover)**.
   - Verify with `ffprobe` that both `video` and `audio` streams exist and audio is non-silent.
   - Extract keyframe PNGs across every scene using `ffmpeg` and visually inspect all of them in parallel (`read_file`) to confirm: realistic 3D models properly scaled/oriented, clear hero subjects/faces, visible atmosphere/particles, dynamic kinetic typography, and clean framing.
   - If multiple scenes need adjustments, spawn **parallel fixer subagents** (one per scene needing fixes) and re-export until every scene passes.

## Packaging & Reuse (`npx skills` / `ask-skill`)

This skill lives in `.agents/skills/threejs-html-video/SKILL.md` with standard YAML frontmatter (`name`, `description`) so it is automatically discoverable and installable from a Git repository via:
- `npx skills add <owner>/<repo> --skill threejs-html-video` (or `npx ask-skill` / compatible agent skill managers).
- Keep all instructions and contracts domain-agnostic inside `SKILL.md` so any future project (history, literature, travel, news, science, nature) can reuse it directly without project-specific hardcoding.
