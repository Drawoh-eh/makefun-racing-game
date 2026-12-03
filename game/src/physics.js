import { nearestOnTrack, pointAt } from './tracks.js';

export function createCar({ driver, type, track, index, player = false }) {
  const offset = (index % 2 ? 1 : -1) * 27;
  const along = track.length - ((index >> 1) + 1) * 44;
  const start = pointAt(track, along, offset);

  return {
    driver,
    type,
    track,
    x: start.x,
    y: start.y,
    angle: start.angle,
    vx: 0,
    vy: 0,
    speed: 0,
    along,
    lap: 0,
    sector: start.segment,
    sectorProgress: start.segment,
    finished: false,
    finishTime: 0,
    player,
    offset,
    marks: [],
    smoke: [],
    stylePoints: 0,
    driftTime: 0,
    scrape: 0,
    lastLateral: 0,
  };
}

export function updateCar(car, input, dt, track) {
  const spec = car.type;
  const forwardX = Math.cos(car.angle);
  const forwardY = Math.sin(car.angle);
  const sideX = -forwardY;
  const sideY = forwardX;
  let forwardSpeed = car.vx * forwardX + car.vy * forwardY;
  let sideSpeed = car.vx * sideX + car.vy * sideY;
  const steer = Math.max(-1, Math.min(1, input.steer || 0));
  const handbrake = !!input.handbrake;

  if (input.throttle) {
    forwardSpeed += spec.accel * input.throttle * dt;
  }
  if (input.brake) {
    const brakingForce = forwardSpeed > 0 ? 300 * (0.9 + spec.grip * 0.12) : 130;
    forwardSpeed -= brakingForce * input.brake * dt;
  }
  if (!input.throttle && !input.brake) {
    forwardSpeed *= Math.pow(0.992, dt * 60);
  }

  forwardSpeed = Math.max(-70, Math.min(spec.top * 0.72, forwardSpeed));
  car.angle += (1.1 + Math.min(Math.abs(forwardSpeed) / 105, 1.5))
    * steer * (forwardSpeed < 0 ? -1 : 1) * dt;
  sideSpeed *= Math.max(
    0,
    1 - spec.grip * (handbrake ? 0.24 : 1) * dt * (handbrake ? 1.2 : 6.5),
  );
  sideSpeed += steer * Math.max(0, forwardSpeed) * dt * (handbrake ? 28 : 5);

  car.vx = Math.cos(car.angle) * forwardSpeed - Math.sin(car.angle) * sideSpeed;
  car.vy = Math.sin(car.angle) * forwardSpeed + Math.cos(car.angle) * sideSpeed;
  car.speed = Math.hypot(car.vx, car.vy);
  car.lastLateral = sideSpeed;
  car.x += car.vx * dt;
  car.y += car.vy * dt;

  const nearest = nearestOnTrack(track, car.x, car.y);
  const roadEdge = track.width / 2;
  if (nearest.distance > roadEdge - 8) {
    car.scrape = Math.min(1, car.scrape + dt * 4);
    car.vx *= 0.86;
    car.vy *= 0.86;
  } else {
    car.scrape = Math.max(0, car.scrape - dt * 2);
  }
  if (nearest.distance > roadEdge - 4) {
    car.vx *= Math.pow(0.77, dt * 60);
    car.vy *= Math.pow(0.77, dt * 60);
  }

  car.along = nearest.along;
  recordDriftEffects(car, handbrake, sideSpeed, dt);
  return nearest;
}

function recordDriftEffects(car, handbrake, sideSpeed, dt) {
  if (handbrake && Math.abs(sideSpeed) > 14 && car.speed > 45) {
    const forwardX = Math.cos(car.angle);
    const forwardY = Math.sin(car.angle);
    const rearX = car.x - forwardX * 13;
    const rearY = car.y - forwardY * 13;

    for (const wheelSide of [-1, 1]) {
      const wheelX = rearX - Math.sin(car.angle) * wheelSide * 7;
      const wheelY = rearY + Math.cos(car.angle) * wheelSide * 7;
      car.marks.push({ x: wheelX, y: wheelY, angle: car.angle, alpha: 1 });
      for (let layer = 0; layer < 2; layer++) {
        if (car.smoke.length >= 180) car.smoke.shift();
        const life = layer === 0 ? 0.88 : 1.12;
        const spread = layer === 0 ? 0 : 7;
        car.smoke.push({
          x: wheelX - forwardX * spread,
          y: wheelY - forwardY * spread,
          life,
          maxLife: life,
          size: layer === 0 ? 9 : 13,
          layer,
        });
      }
    }
    car.driftTime += dt;
    car.stylePoints += Math.floor(Math.abs(sideSpeed) * dt * 0.45);
  } else {
    car.driftTime = Math.max(0, car.driftTime - dt * 2);
  }

  for (const mark of car.marks) mark.alpha -= dt * 0.055;
  car.marks = car.marks.filter(mark => mark.alpha > 0).slice(-420);
  for (const puff of car.smoke) puff.life -= dt;
  car.smoke = car.smoke.filter(puff => puff.life > 0);
}
