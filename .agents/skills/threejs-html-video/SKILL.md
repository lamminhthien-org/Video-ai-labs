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
- **Three.js 3D Scenes**: Procedural environments, architecture, landmarks, characters/creatures, maps, data sculptures, and custom GLSL shaders.
- **2D Canvas Raster Graphics & Kinetic Typography**: Procedural textures, animated title reveals, dynamic lower-thirds, callout/fact cards, kinetic word-highlighted subtitles, and topic-matched atmospheric particles.
- **Layered Audio (Ambience + SFX + Voiceover Narration)**: Procedural Web Audio soundscapes, scene-specific illustrative SFX, and optional **TTS/voiceover narration** mixed with automatic background ducking.
- **Audio-Muxed WebM Export**: Browser `MediaRecorder` (`video+audio`) and headless CLI export (`Playwright` + `FFmpeg` -> `VP9 + Opus`).

## Architecture

Organize every video project into a clean, reusable ES-module structure:

```text
<video-project>/
├── index.html                 # 16:9 stage, WebGL + 2D overlay canvases, playback & WebM export UI
├── scripts/
│   └── export-webm.mjs        # Headless Playwright + FFmpeg audio/voiceover-muxed WebM exporter
└── src/
    ├── main.js                # Master timeline, scene switcher, crossfades, MediaRecorder (video+audio)
    ├── engine/
    │   ├── raster2d.js        # 2D raster textures + kinetic typography + atmospheric particles
    │   ├── audio.js           # Scene-aware Web Audio ambience + procedural SFX + MediaStream output
    │   └── soundtrack_pcm.js  # Deterministic PCM soundtrack generator for CLI export
    └── scenes/
        ├── scene1_*.js        # Independent 3D scene module (authored in parallel)
        ├── scene2_*.js
        └── ...
```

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
2. **Topic-Matched Atmosphere & Depth**:
   - Layer 3D depth particles with 2D foreground/midground atmospheric particles in `raster2d.js` tailored to the topic (e.g., falling snow for polar/winter, floating golden dust motes for history/literature, rain/bokeh for city/news, embers for battle/volcano, bubbles for ocean, stars for space).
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

## Parallel Subagent Workflow

When creating or upgrading multi-scene videos (3–6+ scenes):
1. **Scaffold/upgrade the core engine first**: `index.html`, `src/main.js`, `src/engine/raster2d.js`, `src/engine/audio.js`, `src/engine/soundtrack_pcm.js`, and `scripts/export-webm.mjs`.
2. **Fan out scene authoring in parallel**: Invoke one subagent per scene (`invoke_subagent`), passing the exact Scene Module Contract, hero framing rules, and topic-specific visual brief.
3. **Export & Automated QA Loop**:
   - Check JS syntax across all modules (`node --check`).
   - Run `scripts/export-webm.mjs` to render fullscreen 1280×720 `.webm` with **VP9 video + Opus audio (soundtrack + SFX + optional voiceover)**.
   - Verify with `ffprobe` that both `video` and `audio` streams exist and audio is non-silent.
   - Extract keyframe PNGs across every scene using `ffmpeg` and visually inspect them to confirm: clear hero subjects/faces, visible atmosphere/particles, dynamic kinetic typography, and clean framing. Iterate until every scene passes.

## Packaging & Reuse (`npx skills` / `ask-skill`)

This skill lives in `.agents/skills/threejs-html-video/SKILL.md` with standard YAML frontmatter (`name`, `description`) so it is automatically discoverable and installable from a Git repository via:
- `npx skills add <owner>/<repo> --skill threejs-html-video` (or `npx ask-skill` / compatible agent skill managers).
- Keep all instructions and contracts domain-agnostic inside `SKILL.md` so any future project (history, literature, travel, news, science, nature) can reuse it directly without project-specific hardcoding.
