import { autopilotInput } from './ai.js';
import { createRace, stepRace, standings } from './race.js';
import { TRACKS } from './tracks.js';

const DEFAULT_TRACK_BY_SHOT = {
  start: 0,
  play: 1,
  drift: 2,
  finish: 0,
};

export function stageShot(query) {
  const params = new URLSearchParams(query);
  const shotName = params.get('shot');
  if (!shotName || !(shotName in DEFAULT_TRACK_BY_SHOT)) return null;

  const defaultTrack = DEFAULT_TRACK_BY_SHOT[shotName];
  const requestedTrack = Number(params.get('track') ?? defaultTrack);
  const trackIndex = ((requestedTrack % TRACKS.length) + TRACKS.length) % TRACKS.length;
  const playerType = Number(params.get('car') || 0);
  const seed = Number(params.get('seed') || 1);
  const race = createRace(TRACKS[trackIndex], playerType, seed);

  if (shotName === 'start') {
    stageStartingGrid(race);
  } else {
    race.phase = 'racing';
    race.count = 0;
    runStagedRace(race, shotName);
  }

  return { shot: shotName, race };
}

function stageStartingGrid(race) {
  race.phase = 'countdown';
  race.count = 2;
  race.clock = 0;
  for (const car of race.cars) {
    car.vx = 0;
    car.vy = 0;
    car.speed = 0;
  }
}

function runStagedRace(race, shotName) {
  // This corner falls inside the mid-lap capture window with the separated pack.
  const driftTarget = shotName === 'drift' ? distanceToVertex(race.track, 6) : 0;
  const maxFrames = shotName === 'finish' ? 18000 : 12000;
  let driftPackPositioned = false;

  for (let frame = 0; frame < maxFrames; frame++) {
    if (shotName === 'drift' && !driftPackPositioned) {
      const player = race.cars.find(car => car.player);
      if (player.lap === 1 && race.raceTime - (player.lastLapAt || 0) < 0.35) {
        for (const car of race.cars) {
          if (!car.player) car.offset = -27;
        }
        driftPackPositioned = true;
      }
    }
    const controls = race.cars.map(car => autopilotInput(car, race.cars, race.track));
    if (shotName === 'drift') {
      addPlayerDriftInput(race, controls, driftTarget);
    }

    stepRace(race, controls, 1 / 60);
    if (isStagedMomentReady(race, shotName)) return;
    if (shotName === 'finish' && race.phase === 'results') return;
  }
}

function addPlayerDriftInput(race, controls, targetDistance) {
  const player = race.cars.find(car => car.player);
  if (player.lap !== 1) return;

  const fromCorner = signedTrackDistance(player.along, targetDistance, race.track.length);
  if (Math.abs(fromCorner) < 90) {
    controls[race.cars.indexOf(player)] = {
      ...controls[race.cars.indexOf(player)],
      handbrake: true,
    };
  }
}

function isStagedMomentReady(race, shotName) {
  const player = race.cars.find(car => car.player);
  const currentLapTime = race.raceTime - (player.lastLapAt || 0);

  if (shotName === 'play') {
    const playerPosition = standings(race).indexOf(player) + 1;
    return player.lap === 1
      && currentLapTime >= 7
      && currentLapTime <= 8.5
      && player.speed > 140
      && playerPosition >= 2
      && playerPosition <= 6;
  }

  if (shotName === 'drift') {
    const slipAngle = getSlipAngle(player);
    const playerPosition = standings(race).indexOf(player) + 1;
    return player.lap === 1
      && currentLapTime >= 5.5
      && currentLapTime <= 9
      && Math.abs(player.lastLateral) > 45
      && slipAngle > 0.7
      && playerPosition >= 2
      && playerPosition <= 6
      && player.speed > 45
      && player.marks.length >= 20
      && player.smoke.length > 0
      && race.cars.filter(car => car !== player
        && Math.hypot(car.x - player.x, car.y - player.y) < 550).length >= 2;
  }

  return shotName !== 'finish';
}

function getSlipAngle(car) {
  const velocityHeading = Math.atan2(car.vy, car.vx);
  const difference = velocityHeading - car.angle;
  return Math.abs(Math.atan2(Math.sin(difference), Math.cos(difference)));
}

function distanceToVertex(track, vertexIndex) {
  let distance = 0;
  for (let index = 0; index < vertexIndex; index++) {
    const point = track.points[index];
    const next = track.points[index + 1];
    distance += Math.hypot(next[0] - point[0], next[1] - point[1]);
  }
  return distance;
}

function signedTrackDistance(from, to, length) {
  let difference = (from - to + length) % length;
  if (difference > length / 2) difference -= length;
  return difference;
}
