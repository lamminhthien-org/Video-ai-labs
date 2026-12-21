import * as THREE from 'three';
import { Raster2DEngine } from './engine/raster2d.js';
import { WetlandAudio } from './engine/audio.js';
import { createScene as createScene1 } from './scenes/scene1_sunrise_pantanal.js';
import { createScene as createScene2 } from './scenes/scene2_river_swim.js';
import { createScene as createScene3 } from './scenes/scene3_bird_friends.js';
import { createScene as createScene4 } from './scenes/scene4_wetland_neighbors.js';
import { createScene as createScene5 } from './scenes/scene5_sunset_fireflies.js';

const SCENE_DURATION = 12;
const TOTAL_SCENES = 5;
const TOTAL_DURATION = SCENE_DURATION * TOTAL_SCENES;

const webglCanvas = document.getElementById('webgl-canvas');
const overlayCanvas = document.getElementById('overlay-canvas');
const startOverlay = document.getElementById('start-overlay');
const btnStart = document.getElementById('btn-start');
const btnPlay = document.getElementById('btn-play');
const btnRestart = document.getElementById('btn-restart');
const btnMute = document.getElementById('btn-mute');
const btnRecord = document.getElementById('btn-record');
const slider = document.getElementById('timeline-slider');
const timeDisplay = document.getElementById('time-display');
const scenePillsContainer = document.getElementById('scene-pills');

const renderer = new THREE.WebGLRenderer({
  canvas: webglCanvas,
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.1, 300);
const masterScene = new THREE.Scene();

const raster2d = new Raster2DEngine(overlayCanvas);
const audio = new WetlandAudio();

const sceneFactories = [
  createScene1,
  createScene2,
  createScene3,
  createScene4,
  createScene5,
];

const scenes = sceneFactories.map((factory, index) => {
  const s = factory(THREE, { raster2d });
  s.index = index;
  s.group.visible = false;
  masterScene.add(s.group);
  return s;
});

const pillEls = scenes.map((s, idx) => {
  const btn = document.createElement('button');
  btn.className = 'scene-pill';
  btn.textContent = `${idx + 1}. ${s.title}`;
  btn.addEventListener('click', () => {
    currentTime = idx * SCENE_DURATION + 0.05;
    if (!isPlaying) togglePlay(true);
  });
  scenePillsContainer.appendChild(btn);
  return btn;
});

let currentTime = 0;
let isPlaying = false;
let lastFrameTime = performance.now();
let activeSceneIdx = -1;

function handleResize() {
  const rect = webglCanvas.parentElement.getBoundingClientRect();
  const w = Math.max(320, Math.round(rect.width));
  const h = Math.max(180, Math.round(rect.height));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  raster2d.resize(w, h);
}
window.addEventListener('resize', handleResize);
handleResize();

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function togglePlay(forceState) {
  isPlaying = typeof forceState === 'boolean' ? forceState : !isPlaying;
  btnPlay.textContent = isPlaying ? '⏸ Tạm dừng' : '▶ Tiếp tục';
  if (isPlaying) {
    startOverlay.classList.add('hidden');
    audio.start();
  }
}

btnStart.addEventListener('click', () => {
  currentTime = 0;
  togglePlay(true);
});

btnPlay.addEventListener('click', () => togglePlay());

btnRestart.addEventListener('click', () => {
  currentTime = 0;
  togglePlay(true);
});

btnMute.addEventListener('click', () => {
  audio.setMuted(!audio.muted);
  btnMute.textContent = audio.muted ? '🔇 Đã tắt tiếng' : '🔊 Âm thanh';
});

slider.addEventListener('input', (e) => {
  currentTime = parseFloat(e.target.value);
});

let mediaRecorder = null;
let recordedChunks = [];
let exportCanvas = null;
let exportCtx = null;

btnRecord.addEventListener('click', () => {
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop();
    return;
  }

  exportCanvas = document.createElement('canvas');
  exportCanvas.width = 1280;
  exportCanvas.height = 720;
  exportCtx = exportCanvas.getContext('2d');

  const videoStream = exportCanvas.captureStream(30);
  const audioStream = audio.getAudioStream();
  const tracks = [...videoStream.getVideoTracks()];
  if (audioStream) tracks.push(...audioStream.getAudioTracks());
  const stream = new MediaStream(tracks);
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';

  recordedChunks = [];
  mediaRecorder = new MediaRecorder(stream, { mimeType: mime });
  mediaRecorder.ondataavailable = (e) => {
    if (e.data.size > 0) recordedChunks.push(e.data);
  };
  mediaRecorder.onstop = () => {
    const blob = new Blob(recordedChunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'capybara-in-the-wild.webm';
    a.click();
    URL.revokeObjectURL(url);
    btnRecord.classList.remove('recording');
    btnRecord.textContent = '⏺ Xuất WebM';
    exportCanvas = null;
    exportCtx = null;
  };

  mediaRecorder.start();
  btnRecord.classList.add('recording');
  btnRecord.textContent = '⏹ Dừng & Tải WebM';
  if (!isPlaying) {
    currentTime = 0;
    togglePlay(true);
  }
});

function animate(now) {
  requestAnimationFrame(animate);
  const delta = Math.min((now - lastFrameTime) / 1000, 0.1);
  lastFrameTime = now;

  if (isPlaying) {
    currentTime += delta;
    if (currentTime >= TOTAL_DURATION) {
      currentTime = 0;
    }
  }

  const idx = Math.min(TOTAL_SCENES - 1, Math.floor(currentTime / SCENE_DURATION));
  const localTime = currentTime - idx * SCENE_DURATION;

  if (idx !== activeSceneIdx) {
    scenes.forEach((s, i) => {
      s.group.visible = i === idx;
    });
    const cur = scenes[idx];
    masterScene.background = new THREE.Color(cur.skyColor ?? 0x1a3a2a);
    masterScene.fog = new THREE.FogExp2(cur.fogColor ?? cur.skyColor ?? 0x1a3a2a, cur.fogDensity ?? 0.015);
    pillEls.forEach((el, i) => el.classList.toggle('active', i === idx));
    activeSceneIdx = idx;
    audio.setScene(idx);
  }

  const activeScene = scenes[idx];
  activeScene.update(localTime, SCENE_DURATION, camera, delta);

  renderer.render(masterScene, camera);

  let fadeAlpha = 0;
  if (localTime < 0.6) fadeAlpha = 1 - localTime / 0.6;
  else if (localTime > SCENE_DURATION - 0.6) fadeAlpha = (localTime - (SCENE_DURATION - 0.6)) / 0.6;

  raster2d.render({
    sceneMeta: activeScene,
    localTime,
    duration: SCENE_DURATION,
    globalTime: currentTime,
    totalDuration: TOTAL_DURATION,
    fadeAlpha,
    delta,
  });

  if (exportCtx && exportCanvas) {
    exportCtx.drawImage(webglCanvas, 0, 0, exportCanvas.width, exportCanvas.height);
    exportCtx.drawImage(overlayCanvas, 0, 0, exportCanvas.width, exportCanvas.height);
  }

  slider.value = currentTime.toFixed(2);
  timeDisplay.textContent = `${formatTime(currentTime)} / ${formatTime(TOTAL_DURATION)}`;
}

requestAnimationFrame(animate);
