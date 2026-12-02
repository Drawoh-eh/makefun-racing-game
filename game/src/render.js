import { nearestOnTrack, pointAt } from './tracks.js';

const sceneDetailsCache = new WeakMap();

export function drawWorld(context, race, screenWidth, screenHeight, zoom = 1, cameraLead = 130) {
  const track = race.track;
  const player = race.cars.find(car => car.player);
  const cameraTarget = pointAt(track, player.along + cameraLead);
  const scale = Math.min(screenWidth / 980, screenHeight / 650) * zoom;

  context.save();
  context.translate(
    screenWidth / 2 - cameraTarget.x * scale,
    screenHeight / 2 - cameraTarget.y * scale,
  );
  context.scale(scale, scale);

  drawGround(context, track);
  drawRoad(context, track);
  drawFinishStripe(context, track);
  drawStartFinishGantry(context, track);
  drawCornerMarkers(context, track);
  if (race.phase === 'countdown' || race.phase === 'go') drawGridSlots(context, race.cars);
  drawDriftEffects(context, race.cars);
  race.cars.forEach(car => drawCar(context, car));
  drawPlayerMarker(context, player);

  context.restore();
  return { scale, cameraX: cameraTarget.x, cameraY: cameraTarget.y };
}

function drawGround(context, track) {
  context.fillStyle = groundColor(track.theme);
  context.fillRect(-1800, -1600, 3600, 3200);

  if (track.theme === 'harbor') drawHarborGround(context);
  const sceneDetails = getSceneDetails(track);
  sceneDetails.sites.forEach(site => drawScenerySite(context, track.theme, site));
}

function groundColor(theme) {
  if (theme === 'harbor') return '#a79570';
  if (theme === 'canyon') return '#806344';
  return '#385340';
}

function drawHarborGround(context) {
  context.fillStyle = '#28747b';
  context.fillRect(-1800, -1600, 1280, 3200);
  context.fillRect(520, -1600, 1280, 3200);

  context.fillStyle = '#d4bd91';
  context.fillRect(-532, -1600, 13, 3200);
  context.fillRect(519, -1600, 13, 3200);
  context.fillStyle = '#785f43';
  context.fillRect(-516, -1600, 7, 3200);
  context.fillRect(509, -1600, 7, 3200);

  for (let index = 0; index < 28; index++) {
    const y = -1450 + index * 108;
    context.strokeStyle = index % 2 ? '#4b9191' : '#39858b';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(-1500, y);
    context.lineTo(-560, y + 18);
    context.moveTo(560, y - 12);
    context.lineTo(1500, y + 9);
    context.stroke();
  }

  drawHarborBuoys(context);
  drawHarborBoats(context);
}

function drawHarborBuoys(context) {
  for (let index = 0; index < 16; index++) {
    const y = -1300 + index * 170;
    drawBuoy(context, -555, y, index);
    drawBuoy(context, 555, y + 58, index + 3);
  }
}

function drawBuoy(context, x, y, variant) {
  context.fillStyle = '#173d42';
  context.beginPath();
  context.ellipse(x, y + 4, 9, 5, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = variant % 2 ? '#f1d072' : '#e97860';
  context.beginPath();
  context.arc(x, y, 5, 0, Math.PI * 2);
  context.fill();
}

function drawHarborBoats(context) {
  const boats = [
    [-980, -850, 0.16],
    [-1130, 140, -0.18],
    [-920, 890, 0.1],
    [1030, -1000, -0.12],
    [1200, -230, 0.2],
    [1020, 760, -0.1],
  ];
  boats.forEach(([x, y, angle], index) => drawBoat(context, x, y, angle, index));
}

function drawBoat(context, x, y, angle, index) {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.fillStyle = '#18383c';
  context.beginPath();
  context.moveTo(32, 0);
  context.lineTo(19, 10);
  context.lineTo(-25, 9);
  context.lineTo(-34, 0);
  context.lineTo(-25, -9);
  context.lineTo(19, -10);
  context.closePath();
  context.fill();
  context.fillStyle = index % 2 ? '#f0e2c4' : '#e9c675';
  context.fillRect(-17, -5, 28, 10);
  context.fillStyle = '#dce9df';
  context.beginPath();
  context.moveTo(7, -4);
  context.lineTo(23, 0);
  context.lineTo(7, 4);
  context.closePath();
  context.fill();
  context.restore();
}

function getSceneDetails(track) {
  const cached = sceneDetailsCache.get(track);
  if (cached) return cached;

  const details = {
    sites: buildScenerySites(track),
    cornerMarkers: buildCornerMarkers(track),
  };
  sceneDetailsCache.set(track, details);
  return details;
}

function buildScenerySites(track) {
  const sites = [];
  const spacing = 132;
  const count = Math.ceil(track.length / spacing);

  for (let index = 0; index < count; index++) {
    const distance = index * spacing + 34;
    const size = 18 + (index * 11 % 19);
    const footprintRadius = size * 1.8;
    for (const side of [-1, 1]) {
      let offset = track.width / 2 + footprintRadius + 12 + (index * 17 % 24);
      let position = pointAt(track, distance, side * offset);
      let nearest = nearestOnTrack(track, position.x, position.y);
      const minimumDistance = track.width / 2 + footprintRadius + 8;
      if (nearest.distance < minimumDistance) {
        offset += 52;
        position = pointAt(track, distance, side * offset);
        nearest = nearestOnTrack(track, position.x, position.y);
      }
      if (nearest.distance < minimumDistance) continue;

      sites.push({
        x: position.x,
        y: position.y,
        size,
        variant: index,
        side,
      });
    }
  }
  return sites;
}

function drawScenerySite(context, theme, site) {
  if (theme === 'harbor') drawHarborTree(context, site);
  else if (theme === 'canyon') drawCanyonRock(context, site);
  else drawSummitPine(context, site);
}

function drawHarborTree(context, site) {
  const size = site.size;
  context.fillStyle = '#6b5139';
  context.fillRect(site.x - 3, site.y - 2, 6, size * 0.78);
  context.fillStyle = '#425b42';
  context.beginPath();
  context.arc(site.x, site.y, size * 0.62, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#55704c';
  context.beginPath();
  context.arc(site.x - size * 0.2, site.y - size * 0.15, size * 0.36, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#78845a';
  context.beginPath();
  context.arc(site.x + size * 0.22, site.y + size * 0.12, size * 0.22, 0, Math.PI * 2);
  context.fill();
}

function drawCanyonRock(context, site) {
  const size = site.size;
  drawRockLayer(context, site.x, site.y + size * 0.18, size * 1.25, '#594b38', site.variant);
  drawRockLayer(context, site.x - size * 0.09, site.y, size, '#aa8050', site.variant + 1);
  drawRockLayer(context, site.x + size * 0.13, site.y - size * 0.18, size * 0.65, '#c09560', site.variant + 2);

  if (site.variant % 2 === 0) {
    context.fillStyle = '#b59160';
    context.beginPath();
    context.ellipse(site.x + size * 1.1, site.y + size * 0.46, size * 0.7, size * 0.24, -0.18, 0, Math.PI * 2);
    context.fill();
  }
}

function drawRockLayer(context, x, y, size, color, variant) {
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(x - size, y + size * 0.14);
  context.lineTo(x - size * 0.62, y - size * 0.48);
  context.lineTo(x - size * 0.14, y - size * 0.64);
  context.lineTo(x + size * 0.31, y - size * 0.43);
  context.lineTo(x + size, y + size * 0.05);
  context.lineTo(x + size * 0.7, y + size * 0.49);
  context.lineTo(x - size * 0.53, y + size * 0.56);
  context.closePath();
  context.fill();

  context.strokeStyle = variant % 2 ? '#d0a36c' : '#866949';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(x - size * 0.42, y - size * 0.31);
  context.lineTo(x + size * 0.18, y - size * 0.2);
  context.lineTo(x + size * 0.57, y + size * 0.13);
  context.stroke();
}

function drawSummitPine(context, site) {
  const size = site.size;
  context.fillStyle = '#62734c';
  context.beginPath();
  context.ellipse(site.x, site.y + size * 0.47, size * 0.95, size * 0.33, 0, 0, Math.PI * 2);
  context.fill();

  if (site.variant % 3 === 0) {
    context.fillStyle = '#718555';
    context.beginPath();
    context.ellipse(site.x + size, site.y + size * 0.32, size * 0.52, size * 0.2, -0.2, 0, Math.PI * 2);
    context.fill();
  }

  context.fillStyle = '#574936';
  context.fillRect(site.x - 3, site.y - size * 0.1, 6, size * 0.75);
  drawPineTier(context, site.x, site.y - size * 0.72, size * 0.95, '#284839');
  drawPineTier(context, site.x, site.y - size * 0.24, size * 0.72, '#315743');
  drawPineTier(context, site.x, site.y + size * 0.17, size * 0.52, '#3b674b');
}

function drawPineTier(context, x, y, radius, color) {
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(x, y - radius);
  context.lineTo(x - radius * 0.8, y + radius * 0.42);
  context.lineTo(x + radius * 0.8, y + radius * 0.42);
  context.closePath();
  context.fill();
}

function buildCornerMarkers(track) {
  const markers = [];
  let distance = 0;

  for (let index = 0; index < track.points.length; index++) {
    const previous = track.points[(index + track.points.length - 1) % track.points.length];
    const current = track.points[index];
    const next = track.points[(index + 1) % track.points.length];
    const incomingAngle = Math.atan2(current[1] - previous[1], current[0] - previous[0]);
    const outgoingAngle = Math.atan2(next[1] - current[1], next[0] - current[0]);
    const turn = Math.atan2(
      Math.sin(outgoingAngle - incomingAngle),
      Math.cos(outgoingAngle - incomingAngle),
    );

    if (Math.abs(turn) > 0.38) {
      const outside = turn > 0 ? -1 : 1;
      let offset = track.width / 2 + 30;
      let point = pointAt(track, distance, outside * offset);
      let nearest = nearestOnTrack(track, point.x, point.y);
      if (nearest.distance < track.width / 2 + 20) {
        offset += 40;
        point = pointAt(track, distance, outside * offset);
        nearest = nearestOnTrack(track, point.x, point.y);
      }
      if (nearest.distance >= track.width / 2 + 18) {
        markers.push({ x: point.x, y: point.y, turn });
      }
    }

    const nextLength = Math.hypot(next[0] - current[0], next[1] - current[1]);
    distance += nextLength;
  }
  return markers;
}

function drawCornerMarkers(context, track) {
  getSceneDetails(track).cornerMarkers.forEach((marker, index) => {
    if (index % 3 === 0) drawTireStack(context, marker.x, marker.y);
    else drawCone(context, marker.x, marker.y);
  });
}

function drawTireStack(context, x, y) {
  for (let layer = 0; layer < 3; layer++) {
    context.fillStyle = layer % 2 ? '#29302f' : '#171f20';
    context.beginPath();
    context.ellipse(x, y - layer * 5, 13, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#515857';
    context.lineWidth = 1.5;
    context.stroke();
  }
}

function drawCone(context, x, y) {
  context.fillStyle = '#e47845';
  context.beginPath();
  context.moveTo(x, y - 9);
  context.lineTo(x - 7, y + 6);
  context.lineTo(x + 7, y + 6);
  context.closePath();
  context.fill();
  context.fillStyle = '#fff0d5';
  context.fillRect(x - 4, y + 1, 8, 2);
}

function drawRoad(context, track) {
  const centerline = () => {
    context.beginPath();
    track.points.forEach((point, index) => {
      if (index === 0) context.moveTo(point[0], point[1]);
      else context.lineTo(point[0], point[1]);
    });
    context.closePath();
    context.lineJoin = 'round';
    context.lineCap = 'round';
  };

  context.strokeStyle = '#182526';
  strokeTrack(context, track, centerline, track.width + 40);
  context.strokeStyle = '#a9b1a5';
  strokeTrack(context, track, centerline, track.width + 20);
  context.strokeStyle = '#454e4d';
  strokeTrack(context, track, centerline, track.width);
  drawRoadCurbs(context, track);

  context.setLineDash([15, 14]);
  context.strokeStyle = '#d7d2bd';
  context.lineWidth = 2;
  centerline();
  context.stroke();
  context.setLineDash([]);
}

function strokeTrack(context, track, makePath, width) {
  context.lineWidth = width;
  makePath();
  context.stroke();
}

function drawRoadCurbs(context, track) {
  for (let index = 0; index < track.points.length; index++) {
    const start = track.points[index];
    const end = track.points[(index + 1) % track.points.length];
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    const length = Math.hypot(dx, dy);
    const normalX = -dy / length;
    const normalY = dx / length;
    const markerCount = Math.floor(length / 34);

    for (let marker = 0; marker < markerCount; marker++) {
      const amount = (marker + 0.5) / markerCount;
      for (const side of [-1, 1]) {
        context.strokeStyle = marker % 2 ? '#f2e8d4' : '#d85650';
        context.lineWidth = 6;
        context.beginPath();
        context.moveTo(
          start[0] + dx * amount + normalX * side * track.width / 2,
          start[1] + dy * amount + normalY * side * track.width / 2,
        );
        context.lineTo(
          start[0] + dx * amount + normalX * side * (track.width / 2 + 5),
          start[1] + dy * amount + normalY * side * (track.width / 2 + 5),
        );
        context.stroke();
      }
    }
  }
}

function drawFinishStripe(context, track) {
  const start = pointAt(track, 0);
  context.save();
  context.translate(start.x, start.y);
  context.rotate(start.angle + Math.PI / 2);
  const tileWidth = track.width / 12;
  for (let row = 0; row < 2; row++) {
    for (let column = 0; column < 12; column++) {
      context.fillStyle = (row + column) % 2 ? '#111718' : '#f7f3e6';
      context.fillRect(-track.width / 2 + column * tileWidth, row * 7 - 3, tileWidth, 7);
    }
  }
  context.restore();
}

function drawStartFinishGantry(context, track) {
  const start = pointAt(track, 0);
  context.save();
  context.translate(start.x, start.y);
  context.rotate(start.angle + Math.PI / 2);

  const halfRoad = track.width / 2;
  context.fillStyle = '#152728';
  context.fillRect(-halfRoad - 17, -7, 12, 38);
  context.fillRect(halfRoad + 5, -7, 12, 38);
  context.fillStyle = '#e8b95f';
  context.fillRect(-halfRoad - 20, 25, 18, 5);
  context.fillRect(halfRoad + 2, 25, 18, 5);

  context.fillStyle = '#162d30';
  context.beginPath();
  context.roundRect(-halfRoad - 13, -27, track.width + 26, 17, 4);
  context.fill();
  context.fillStyle = '#f4d276';
  context.font = '900 10px system-ui';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('DRIFTLINE  •  GP', 0, -18);
  context.restore();
}

function drawGridSlots(context, cars) {
  cars.forEach((car, index) => {
    context.save();
    context.translate(car.x, car.y);
    context.rotate(car.angle);
    context.fillStyle = '#dfe4d922';
    context.fillRect(-21, -16, 42, 32);
    context.strokeStyle = car.player ? '#f2cb68' : '#e4dfcbcc';
    context.lineWidth = car.player ? 2.5 : 1.8;
    context.strokeRect(-21, -16, 42, 32);
    context.fillStyle = '#fff4d8';
    context.font = '900 9px system-ui';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(String(index + 1), -13, -9);
    context.restore();
  });
}

function drawDriftEffects(context, cars) {
  for (const car of cars) {
    for (const mark of car.marks) {
      context.globalAlpha = Math.max(0, mark.alpha) * 0.82;
      context.fillStyle = '#121718';
      context.beginPath();
      context.arc(mark.x, mark.y, 3.4, 0, Math.PI * 2);
      context.fill();
    }

    for (const puff of car.smoke) {
      const strength = Math.max(0, puff.life / 0.65);
      context.globalAlpha = Math.min(0.5, strength * 0.48);
      context.fillStyle = '#e3e8e3';
      context.beginPath();
      context.arc(puff.x, puff.y, 7 + (1 - strength) * 11, 0, Math.PI * 2);
      context.fill();
    }
  }
  context.globalAlpha = 1;
}

function drawCar(context, car) {
  context.save();
  context.translate(car.x, car.y);
  context.rotate(car.angle);

  if (car.scrape > 0.35) drawScrapeSparks(context, car.scrape);
  drawCarShadow(context);
  drawWheels(context, car.type.silhouette);
  drawCarBody(context, car);
  context.restore();
}

function drawScrapeSparks(context, scrape) {
  context.strokeStyle = `rgba(255,190,91,${scrape * 0.85})`;
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(-16, -11);
  context.lineTo(-21, -17);
  context.moveTo(12, 10);
  context.lineTo(18, 16);
  context.stroke();
}

function drawCarShadow(context) {
  context.save();
  context.shadowColor = 'rgba(0, 0, 0, 0.48)';
  context.shadowBlur = 10;
  context.shadowOffsetX = 2;
  context.shadowOffsetY = 5;
  context.fillStyle = 'rgba(4, 10, 11, 0.72)';
  context.beginPath();
  context.ellipse(0, 2, 25, 14, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawWheels(context, silhouette) {
  context.fillStyle = '#0d1314';
  const wheelY = silhouette === 'wide' ? 11 : 9;
  for (const wheelX of [-14, 11]) {
    context.fillRect(wheelX, -wheelY - 2, 8, 4);
    context.fillRect(wheelX, wheelY - 2, 8, 4);
  }
}

function drawCarBody(context, car) {
  const silhouette = car.type.silhouette;
  context.fillStyle = car.driver.color;
  context.strokeStyle = '#101819';
  context.lineWidth = 2;
  context.beginPath();

  if (silhouette === 'wide') {
    traceCarShape(context, [
      [24, 0], [18, -10], [8, -13], [-11, -13], [-21, -11], [-25, -7],
      [-25, 7], [-21, 11], [-11, 13], [8, 13], [18, 10],
    ]);
  } else if (silhouette === 'arrow') {
    traceCarShape(context, [
      [29, 0], [18, -5], [5, -10], [-12, -9], [-22, -5], [-24, 0],
      [-22, 5], [-12, 9], [5, 10], [18, 5],
    ]);
  } else {
    traceCarShape(context, [
      [26, 0], [18, -8], [8, -11], [-11, -10], [-20, -7], [-23, -4],
      [-23, 4], [-20, 7], [-11, 10], [8, 11], [18, 8],
    ]);
  }

  context.closePath();
  context.fill();
  context.stroke();
  drawCarCockpit(context, silhouette);
  drawCarSpoiler(context, silhouette);
  drawCarHighlights(context, car);
}

function traceCarShape(context, points) {
  points.forEach(([x, y], index) => {
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
}

function drawCarCockpit(context, silhouette) {
  context.fillStyle = '#172c31';
  context.beginPath();
  if (silhouette === 'arrow') {
    traceCarShape(context, [[12, 0], [5, -5], [-8, -6], [-13, 0], [-8, 6], [5, 5]]);
  } else if (silhouette === 'wide') {
    traceCarShape(context, [[12, -1], [5, -7], [-8, -7], [-14, -4], [-14, 4], [-8, 7], [5, 7]]);
  } else {
    traceCarShape(context, [[13, -1], [6, -6], [-7, -6], [-13, -3], [-13, 3], [-7, 6], [6, 6]]);
  }
  context.closePath();
  context.fill();

  context.fillStyle = '#b7d8d4';
  context.globalAlpha = 0.52;
  context.beginPath();
  context.moveTo(9, -2);
  context.lineTo(2, -4);
  context.lineTo(-7, -4);
  context.lineTo(-10, -2);
  context.closePath();
  context.fill();
  context.globalAlpha = 1;
}

function drawCarSpoiler(context, silhouette) {
  context.fillStyle = '#101718';
  const width = silhouette === 'wide' ? 29 : silhouette === 'arrow' ? 21 : 25;
  context.fillRect(-22, -width / 2, 5, width);
  if (silhouette === 'arrow') {
    context.beginPath();
    context.moveTo(-18, -7);
    context.lineTo(-25, -11);
    context.lineTo(-20, -2);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(-18, 7);
    context.lineTo(-25, 11);
    context.lineTo(-20, 2);
    context.closePath();
    context.fill();
  }
}

function drawCarHighlights(context, car) {
  context.fillStyle = '#fff0c0';
  context.fillRect(19, -6, 4, 3);
  context.fillRect(19, 3, 4, 3);
  context.fillStyle = '#f3e1bd';
  context.fillRect(-22, -5, 3, 10);

  if (car.player) {
    context.strokeStyle = '#fff2ca';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, -2);
    context.lineTo(10, 0);
    context.stroke();
  } else {
    context.fillStyle = 'rgba(255,255,255,0.45)';
    context.fillRect(2, -1, 10, 2);
  }
}

function drawPlayerMarker(context, player) {
  const markerY = player.y - 36;
  context.save();
  context.fillStyle = '#f8f4df';
  context.strokeStyle = '#14383a';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(player.x, markerY - 1);
  context.lineTo(player.x - 9, markerY - 14);
  context.lineTo(player.x + 9, markerY - 14);
  context.closePath();
  context.fill();
  context.stroke();
  context.restore();
}

export function drawMinimap(context, race, x, y, size) {
  const track = race.track;
  const points = track.points;
  const minX = Math.min(...points.map(point => point[0]));
  const maxX = Math.max(...points.map(point => point[0]));
  const minY = Math.min(...points.map(point => point[1]));
  const maxY = Math.max(...points.map(point => point[1]));
  const mapScale = (size - 28) / Math.max(maxX - minX, maxY - minY);
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  context.save();
  context.fillStyle = '#07191bf0';
  context.beginPath();
  context.roundRect(x, y, size, size, 15);
  context.fill();
  context.strokeStyle = '#b3c3ba66';
  context.lineWidth = 1;
  context.stroke();

  context.save();
  context.translate(x + size / 2 - centerX * mapScale, y + size / 2 - centerY * mapScale);
  context.scale(mapScale, mapScale);
  traceTrack(context, points);
  context.lineJoin = 'round';
  context.lineCap = 'round';
  context.lineWidth = track.width + 24;
  context.strokeStyle = '#121b1d';
  context.stroke();
  context.lineWidth = track.width + 9;
  context.strokeStyle = '#9ba7a0';
  context.stroke();
  context.lineWidth = track.width;
  context.strokeStyle = '#45504f';
  context.stroke();
  context.restore();

  for (const car of race.cars) {
    const dotX = x + size / 2 + (car.x - centerX) * mapScale;
    const dotY = y + size / 2 + (car.y - centerY) * mapScale;
    const radius = car.player ? 8 : 5.5;
    context.fillStyle = car.driver.color;
    context.beginPath();
    context.arc(dotX, dotY, radius, 0, Math.PI * 2);
    context.fill();
    context.lineWidth = car.player ? 2.5 : 1.2;
    context.strokeStyle = car.player ? '#ffffff' : '#10191a';
    context.stroke();
  }
  context.restore();
}

function traceTrack(context, points) {
  context.beginPath();
  points.forEach((point, index) => {
    if (index === 0) context.moveTo(point[0], point[1]);
    else context.lineTo(point[0], point[1]);
  });
  context.closePath();
}
