import { TRACKS } from './tracks.js';
import { createRace, stepRace } from './race.js';
import { drawWorld } from './render.js';
import { drawHud, drawMenu } from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.querySelector('#game');
const context = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
let mode = 'menu';
let race = null;
let trackIndex = 0;
let carIndex = 0;
let paused = false;
let previousFrameTime = 0;
let fixedStepAccumulator = 0;
const seed = Number(new URLSearchParams(location.search).get('seed') || 1);
const shot = stageShot(location.search);

if (shot) {
  race = shot.race;
  mode = shot.shot === 'finish' ? 'results' : 'race';
}

function startRace() {
  race = createRace(TRACKS[trackIndex], carIndex, seed);
  mode = 'race';
  paused = false;
  audio.start();
}

function resizeCanvas() {
  const pixelRatio = Math.min(2, devicePixelRatio || 1);
  canvas.width = innerWidth * pixelRatio;
  canvas.height = innerHeight * pixelRatio;
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

function handleMenuPointer(x, y) {
  if (mode === 'menu') {
    if (y > innerHeight * 0.86) {
      audio.toggle();
      return;
    }
    if (y > innerHeight * 0.72 && y < innerHeight * 0.8) {
      startRace();
    } else if (y > innerHeight * 0.4 && y < innerHeight * 0.62) {
      if (x < innerWidth * 0.5) {
        trackIndex = Math.floor((y - innerHeight * 0.4) / (innerHeight * 0.075)) % 3;
      } else {
        carIndex = Math.floor((y - innerHeight * 0.4) / (innerHeight * 0.075)) % 3;
      }
    }
    return;
  }

  if (paused) {
    if (y < innerHeight * 0.56) {
      if (x < innerWidth / 2) {
        paused = false;
        mode = 'race';
      } else {
        startRace();
      }
    } else {
      paused = false;
      mode = 'menu';
    }
    return;
  }

  if (mode === 'results') {
    if (y > innerHeight * 0.63 && x < innerWidth * 0.5) startRace();
    else mode = 'menu';
  }
}

function handlePointerDown(event) {
  audio.start();
  if (mode !== 'race' || paused) {
    handleMenuPointer(event.clientX, event.clientY);
  }
}

function advanceRaceStep(dt) {
  if (mode !== 'race' || paused || shot) return;

  const controls = input.drive();
  if (input.consume('KeyR')) {
    startRace();
    return;
  }

  stepRace(race, controls, dt);
  audio.engine(race.cars[5].speed);
  if (race.phase === 'results') mode = 'results';
}

function getCameraZoom(playerSpeed) {
  if (shot?.shot === 'start') return 0.92;
  if (mode === 'results') return 1.18;
  return 1.28 - Math.min(0.16, playerSpeed / 1800);
}

function renderFrame(now) {
  if (!previousFrameTime) previousFrameTime = now;
  fixedStepAccumulator += Math.min(0.1, (now - previousFrameTime) / 1000);
  previousFrameTime = now;

  while (fixedStepAccumulator >= 1 / 60) {
    advanceRaceStep(1 / 60);
    fixedStepAccumulator -= 1 / 60;
  }

  const width = innerWidth;
  const height = innerHeight;
  context.clearRect(0, 0, width, height);

  if (race && mode !== 'menu') {
    if (paused) {
      context.fillStyle = '#061516c9';
      context.fillRect(0, 0, width, height);
    }

    const playerSpeed = race.cars[5].speed;
    const zoom = getCameraZoom(playerSpeed);
    const cameraLead = shot?.shot === 'start' ? 450 : 130;
    drawWorld(context, race, width, height, zoom, cameraLead);

    if (mode !== 'results') drawHud(context, race, width, height);
    if (mode === 'results') drawMenu(context, width, height, 'results', race);
    if (paused) {
      drawMenu(context, width, height, 'pause');
      context.fillStyle = '#fff';
      context.textAlign = 'center';
      context.font = '900 48px system-ui';
      context.fillText('PAUSED', width / 2, height * 0.42);
    }
  } else {
    drawMenu(context, width, height, 'menu', null, trackIndex, carIndex);
  }

  requestAnimationFrame(renderFrame);
}

window.addEventListener('resize', resizeCanvas);
canvas.addEventListener('pointerdown', handlePointerDown);
window.addEventListener('keydown', event => {
  if (mode === 'menu') {
    if (event.code === 'ArrowDown') trackIndex = (trackIndex + 1) % 3;
    if (event.code === 'ArrowUp') trackIndex = (trackIndex + 2) % 3;
    if (event.code === 'ArrowRight') carIndex = (carIndex + 1) % 3;
    if (event.code === 'ArrowLeft') carIndex = (carIndex + 2) % 3;
    if (event.code === 'Enter') startRace();
  }
  if ((event.code === 'Escape' || event.code === 'KeyP') && mode === 'race') paused = !paused;
  if (event.code === 'Enter' && mode === 'results') startRace();
});

resizeCanvas();
requestAnimationFrame(renderFrame);

if (shot) {
  let completedPaints = 0;
  const markShotReadyAfterTwoPaints = () => {
    completedPaints++;
    if (completedPaints === 2) {
      window.__shotReady = true;
    } else {
      requestAnimationFrame(markShotReadyAfterTwoPaints);
    }
  };
  requestAnimationFrame(markShotReadyAfterTwoPaints);
}
