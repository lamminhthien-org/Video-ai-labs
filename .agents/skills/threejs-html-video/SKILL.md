---
name: threejs-html-video
description: >-
  Build multi-scene animated HTML videos combining Three.js 3D procedural models/shaders,
  2D Canvas raster graphics & HUD overlays, procedural Web Audio soundscapes, and
  client-side WebM video export. Supports parallel subagent scene authoring.
---

# Three.js + 2D Raster HTML Video Studio

Use this skill when creating self-contained, cinematic animated videos rendered directly in HTML using **Three.js** (3D scenes, procedural animal/environment models, custom GLSL shaders) layered with **2D Canvas raster graphics** (procedural textures, animated HUD, species info cards, subtitles, particles) and **Web Audio API** procedural soundscapes.

## Architecture

Organize every video project into a clean ES-module structure:

```text
<video-project>/
├── index.html                 # 16:9 stage, WebGL + 2D overlay canvases, playback & WebM export UI
└── src/
    ├── main.js                # Master timeline, scene switcher, crossfades, MediaRecorder WebM export
    ├── engine/
    │   ├── raster2d.js        # 2D Canvas raster texture generator + animated HUD/subtitle/particle overlay
    │   └── audio.js           # Procedural Web Audio API ambient soundscape
    └── scenes/
        ├── scene1_*.js        # Independent 3D scene module (authored in parallel)
        ├── scene2_*.js
        └── ...
```

## Shared Scene Module Contract

Every scene module under `src/scenes/` MUST export `createScene(THREE, { raster2d })`:

```js
export function createScene(THREE, { raster2d }) {
  const group = new THREE.Group();
  // Build meshes, lights, particles, shaders inside `group`
  return {
    id: 'scene1',
    title: 'Scene Title',
    subtitle: 'Narrative subtitle shown at bottom of frame.',
    species: {
      name: 'Display Name',
      latin: 'Scientific name',
      temp: '-28°C',
      fact: 'Short educational fact.',
    },
    skyColor: 0x1d2d4a,
    fogColor: 0x3b4d6b,
    fogDensity: 0.014,
    group,
    update(localTime, duration, camera, delta) {
      // Animate meshes/particles and position/lookAt `camera`
    },
  };
}
```

## Parallel Subagent Workflow

When creating multi-scene videos (3–6+ scenes):
1. **Scaffold the core engine first**: `index.html`, `src/main.js`, `src/engine/raster2d.js`, and `src/engine/audio.js`.
2. **Fan out scene creation in parallel**: Invoke one subagent per scene (`invoke_subagent`), passing the exact Scene Module Contract, target file path, visual/animation brief, and shared `raster2d` texture helpers (`createSnowflakeTexture`, `createIceTexture`, etc.).
3. **Verify**:
   - Check JS syntax across all modules (`node --check`).
   - Serve locally (`python3 -m http.server`) and test playback, scene switching, and WebM export.

## 2D Raster Graphics & Visual Polish

- **Procedural 2D Raster Textures**: Generate `CanvasTexture` assets in `raster2d.js` (e.g., snowflakes, ice cracks, fur/water ripples) so scenes look rich with zero external asset failures.
- **Layered 2D Overlay**: Render letterbox bars, vignette, foreground parallax particles, animated chapter badges, species fact cards, subtitles, and crossfade curtains on `#overlay-canvas`.
- **Client-Side Video Export**: Composite `#webgl-canvas` + `#overlay-canvas` onto an offscreen 1280×720 canvas and record via `canvas.captureStream(30)` + `MediaRecorder` (`video/webm`).
- **CLI Headless WebM Export**: Provide `scripts/export-webm.mjs` (Playwright + local static HTTP server) to render fullscreen 1280×720 `.webm` videos directly from the terminal (`npm run export:webm -- --duration 60 --out output/video.webm`).
