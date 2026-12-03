import { CAR_TYPES } from './cars.js';
import { standings } from './race.js';
import { TRACKS } from './tracks.js';
import { drawMinimap } from './render.js';

const TEXT_COLOR = '#f5f0dd';
const MINT_COLOR = '#82e8d7';

export function drawHud(context, race, width, height) {
  context.save();

  const player = race.cars.find(car => car.player);
  const playerPosition = standings(race).indexOf(player) + 1;
  const playerIndex = race.cars.indexOf(player);
  const lapTimes = race.lapTimes[playerIndex] || [];
  const latestLap = lapTimes.length ? lapTimes[lapTimes.length - 1] : null;
  const bestLap = lapTimes.length ? Math.min(...lapTimes) : null;

  drawRacePositionPanel(context, race, player, playerPosition);
  drawSpeedPanel(context, player, width);
  drawLapTimesPanel(context, race, latestLap, bestLap, width);
  drawMinimap(context, race, width - 214, 252, 190);
  drawCountdown(context, race, width);
  drawRaceBanner(context, race, width, height);
  drawDriftFeedback(context, player, width, height);

  if (race.phase === 'racing') drawDrivingControls(context, width, height);
  context.restore();
}

function drawDriftFeedback(context, player, width, height) {
  if (player.speed < 55 || (Math.abs(player.lastLateral) < 35 && player.driftTime <= 0)) return;
  const pulse = 0.88 + Math.min(0.12, player.driftTime * 0.08);
  context.save();
  context.globalAlpha = pulse;
  context.fillStyle = '#071817df';
  context.beginPath();
  context.roundRect(width / 2 - 104, height * 0.71, 208, 58, 14);
  context.fill();
  context.strokeStyle = '#f1bd64';
  context.lineWidth = 1.5;
  context.stroke();
  context.textAlign = 'center';
  context.fillStyle = '#ffd775';
  context.font = '1000 22px system-ui';
  context.fillText('DRIFT!', width / 2, height * 0.71 + 25);
  context.fillStyle = '#c9e2d6';
  context.font = '800 12px system-ui';
  context.fillText(`STYLE  ${String(player.stylePoints || 0).padStart(5, '0')}`, width / 2, height * 0.71 + 45);
  context.restore();
}

function drawRacePositionPanel(context, race, player, position) {
  const x = 24;
  const y = 22;
  panel(context, x, y, 236, 118);

  context.textAlign = 'left';
  context.fillStyle = TEXT_COLOR;
  context.font = '900 25px system-ui';
  context.fillText(`LAP ${Math.min(3, player.lap + 1)}/3`, x + 18, y + 36);

  context.fillStyle = MINT_COLOR;
  context.font = '850 21px system-ui';
  context.fillText(`POS ${position}/6`, x + 18, y + 71);

  context.fillStyle = '#d0e0d7';
  context.font = '750 15px system-ui';
  context.fillText(race.track.name, x + 18, y + 99);
}

function drawSpeedPanel(context, player, screenWidth) {
  const width = 180;
  const x = screenWidth - width - 24;
  const y = 22;
  panel(context, x, y, width, 106);

  context.textAlign = 'center';
  context.fillStyle = '#ffffff';
  context.font = '1000 47px system-ui';
  context.fillText(String(Math.round(player.speed * 1.18)), x + width / 2, y + 59);

  context.fillStyle = '#9eb8b3';
  context.font = '850 15px system-ui';
  context.fillText('KM/H', x + width / 2, y + 84);
}

function drawLapTimesPanel(context, race, latestLap, bestLap, screenWidth) {
  const width = 236;
  const x = screenWidth - width - 24;
  const y = 138;
  panel(context, x, y, width, 104);

  const player = race.cars.find(car => car.player);
  const currentLapTime = race.raceTime - (player.lastLapAt || 0);
  const rows = [
    ['NOW', currentLapTime],
    ['LAST', latestLap],
    ['BEST', bestLap],
  ];

  context.textAlign = 'left';
  context.font = '800 18px system-ui';
  rows.forEach(([label, value], index) => {
    context.fillStyle = index === 0 ? MINT_COLOR : '#d6e1dc';
    const shownTime = value === null ? '--:--.--' : formatTime(value);
    context.fillText(`${label}  ${shownTime}`, x + 16, y + 28 + index * 27);
  });
}

function drawCountdown(context, race, screenWidth) {
  if (race.phase !== 'countdown' && race.phase !== 'go') return;

  context.textAlign = 'center';
  context.fillStyle = '#ffffff';
  context.font = '1000 72px system-ui';
  context.fillText(race.count || 'GO', screenWidth / 2, 105);

  for (let light = 0; light < 3; light++) {
    context.fillStyle = light < race.count ? '#ff413a' : '#293436';
    context.beginPath();
    context.arc(screenWidth / 2 - 43 + light * 43, 136, 13, 0, Math.PI * 2);
    context.fill();
  }
}

function drawRaceBanner(context, race, screenWidth, screenHeight) {
  if (race.bannerTime <= 0) return;

  context.textAlign = 'center';
  context.font = '1000 38px system-ui';
  context.fillStyle = race.banner === 'FINISH' ? '#ffd66f' : '#ffffff';
  context.fillText(race.banner, screenWidth / 2, screenHeight * 0.23);
}

function drawDrivingControls(context, screenWidth, screenHeight) {
  const buttons = [
    ['◀', 0.08],
    ['▶', 0.19],
    ['BRAKE', 0.79],
    ['GAS', 0.92],
  ];

  buttons.forEach(([label, horizontalPosition]) => {
    const buttonX = screenWidth * horizontalPosition;
    context.fillStyle = '#07191aaa';
    context.beginPath();
    context.roundRect(buttonX - 36, screenHeight - 76, 72, 56, 14);
    context.fill();
    context.fillStyle = '#e9f2e8';
    context.font = '800 14px system-ui';
    context.textAlign = 'center';
    context.fillText(label, buttonX, screenHeight - 42);
  });

  context.fillStyle = '#a6d8d0';
  context.font = '700 13px system-ui';
  context.textAlign = 'center';
  context.fillText('SPACE / SHIFT  DRIFT', screenWidth / 2, screenHeight - 23);
}

function panel(context, x, y, width, height) {
  context.fillStyle = '#07191aee';
  context.beginPath();
  context.roundRect(x, y, width, height, 13);
  context.fill();
  context.strokeStyle = '#84d6c866';
  context.lineWidth = 1;
  context.stroke();
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toFixed(2).padStart(5, '0')}`;
}

export function drawMenu(context, width, height, menu, race = null, trackIndex = 0, carIndex = 0) {
  context.save();
  context.fillStyle = menu === 'results' ? '#041213f4' : '#051213e8';
  context.fillRect(0, 0, width, height);
  context.textAlign = 'center';

  if (menu === 'results' && race) {
    drawResultsScreen(context, width, height, race);
  } else if (menu === 'pause') {
    drawPauseScreen(context, width, height);
  } else {
    drawTitleScreen(context, width, height, trackIndex, carIndex);
  }

  context.restore();
}

function drawTitleScreen(context, width, height, trackIndex, carIndex) {
  context.fillStyle = '#fff3d4';
  context.font = '1000 66px system-ui';
  context.fillText('DRIFTLINE GP', width / 2, height * 0.19);
  context.fillStyle = '#76ddd0';
  context.font = '700 15px system-ui';
  context.fillText('RACE THE EDGE. OWN THE LINE.', width / 2, height * 0.24);

  drawTrackSelector(context, width, height, trackIndex);
  drawCarSelector(context, width, height, carIndex);
  drawButton(context, width / 2 - 95, height * 0.72, 190, 'START RACE');

  context.fillStyle = '#b8cbc5';
  context.font = '600 13px system-ui';
  context.fillText('WASD / ARROWS DRIVE     SPACE DRIFT     P PAUSE     R RESTART', width / 2, height * 0.84);
  context.fillText('◉ SOUND ON', width / 2, height * 0.89);
}

function drawTrackSelector(context, width, height, selectedTrack) {
  const left = width / 2 - 250;
  context.textAlign = 'center';
  context.fillStyle = '#f6efdb';
  context.font = '800 18px system-ui';
  context.fillText('TRACK', left, height * 0.37);

  TRACKS.forEach((track, index) => {
    const rowY = height * 0.44 + index * 34;
    context.fillStyle = index === selectedTrack ? '#ffd36f' : '#f6efdb';
    context.font = '700 16px system-ui';
    context.fillText(`${index + 1}  ${track.name}`, left, rowY);
    drawTrackPreview(context, track, left + 94, rowY - 8, 32, index === selectedTrack);
  });
}

function drawTrackPreview(context, track, centerX, centerY, size, selected) {
  const minX = Math.min(...track.points.map(point => point[0]));
  const maxX = Math.max(...track.points.map(point => point[0]));
  const minY = Math.min(...track.points.map(point => point[1]));
  const maxY = Math.max(...track.points.map(point => point[1]));
  const scale = size / Math.max(maxX - minX, maxY - minY);

  context.save();
  context.translate(centerX - (minX + maxX) / 2 * scale, centerY - (minY + maxY) / 2 * scale);
  context.scale(scale, scale);
  context.beginPath();
  track.points.forEach((point, index) => {
    if (index === 0) context.moveTo(point[0], point[1]);
    else context.lineTo(point[0], point[1]);
  });
  context.closePath();
  context.strokeStyle = selected ? '#ffd36f' : '#6a8983';
  context.lineWidth = 13;
  context.stroke();
  context.strokeStyle = '#273434';
  context.lineWidth = 6;
  context.stroke();
  context.restore();
}

function drawCarSelector(context, width, height, selectedCar) {
  const centerX = width / 2 + 80;
  context.fillStyle = '#f6efdb';
  context.font = '800 18px system-ui';
  context.fillText('CAR', centerX, height * 0.37);

  CAR_TYPES.forEach((car, index) => {
    const rowY = height * (0.4 + index * 0.075) + 14;
    context.fillStyle = index === selectedCar ? '#ffd36f' : '#f6efdb';
    context.font = '700 16px system-ui';
    const carLabel = `${car.name.toUpperCase()}  •  ${['BALANCED', 'GRIP', 'DRIFT'][index]}`;
    context.fillText(carLabel, centerX, rowY);
    drawCarStats(context, car, centerX, rowY);
  });
}

function drawCarStats(context, car, centerX, rowY) {
  const stats = [
    ['TOP', car.top / 300],
    ['ACC', car.accel / 200],
    ['GRIP', car.grip / 1.4],
    ['SLIDE', car.drift / 1.2],
  ];
  const colors = ['#ff8c67', '#80dfcf', '#f2c45d', '#b49bff'];

  context.save();
  context.textAlign = 'left';
  context.font = '700 9px system-ui';
  stats.forEach(([label, value], barIndex) => {
    const x = centerX - 106 + (barIndex % 2) * 112;
    const y = rowY + 10 + Math.floor(barIndex / 2) * 14;
    context.fillStyle = '#b8cbc5';
    context.fillText(label, x, y + 4);
    context.fillStyle = '#3a514e';
    context.fillRect(x + 34, y, 66, 4);
    context.fillStyle = colors[barIndex];
    context.fillRect(x + 34, y, 66 * Math.max(0, Math.min(1, value)), 4);
  });
  context.restore();
}

function drawPauseScreen(context, width, height) {
  context.fillStyle = '#fff3d4';
  context.font = '1000 58px system-ui';
  context.fillText('PAUSED', width / 2, height * 0.42);
  drawButton(context, width / 2 - 160, height * 0.48, 150, 'RESUME');
  drawButton(context, width / 2 + 10, height * 0.48, 150, 'RESTART');
  drawButton(context, width / 2 - 75, height * 0.58, 150, 'MENU');
}

function drawResultsScreen(context, width, height, race) {
  context.fillStyle = '#fff3d4';
  context.font = '1000 62px system-ui';
  context.fillText('RACE COMPLETE', width / 2, height * 0.16);

  context.fillStyle = MINT_COLOR;
  context.font = '800 20px system-ui';
  context.fillText(`${race.track.name.toUpperCase()}  •  RESULTS`, width / 2, height * 0.215);
  drawFinishRibbon(context, width / 2, height * 0.26);
  drawResultsTable(context, width, height, race);

  drawButton(context, width / 2 - 160, height * 0.77, 150, 'RACE AGAIN');
  drawButton(context, width / 2 + 10, height * 0.77, 150, 'MENU');
}

function drawFinishRibbon(context, centerX, centerY) {
  const ribbonWidth = 230;
  const ribbonHeight = 34;
  const left = centerX - ribbonWidth / 2;
  const top = centerY - ribbonHeight / 2;
  const cellSize = 11;

  context.fillStyle = '#e4b85f';
  context.beginPath();
  context.roundRect(left, top, ribbonWidth, ribbonHeight, 8);
  context.fill();

  context.save();
  context.beginPath();
  context.roundRect(left, top, ribbonWidth, ribbonHeight, 8);
  context.clip();
  for (let row = 0; row < 2; row++) {
    for (let column = 0; column < 7; column++) {
      context.fillStyle = (row + column) % 2 === 0 ? '#fff8e8' : '#152121';
      context.fillRect(left + 10 + column * cellSize, top + 6 + row * cellSize, cellSize, cellSize);
    }
  }
  context.restore();

  context.fillStyle = '#152121';
  context.font = '1000 16px system-ui';
  context.textAlign = 'center';
  context.fillText('FINISH', centerX + 43, centerY + 6);
}

function drawResultsTable(context, width, height, race) {
  const tableWidth = Math.min(width - 80, 940);
  const left = (width - tableWidth) / 2;
  const headerY = height * 0.315;
  const rowsY = height * 0.355;
  const rowHeight = 39;
  const finishOrder = standings(race);
  const columns = {
    place: left + 34,
    driver: left + 102,
    car: left + 397,
    total: left + 630,
    best: left + 790,
  };

  context.textAlign = 'left';
  context.fillStyle = '#8fa9a3';
  context.font = '800 14px system-ui';
  context.fillText('POS', columns.place, headerY);
  context.fillText('DRIVER', columns.driver, headerY);
  context.fillText('CAR', columns.car, headerY);
  context.fillText('TOTAL', columns.total, headerY);
  context.fillText('BEST LAP', columns.best, headerY);

  finishOrder.forEach((car, index) => {
    const rowTop = rowsY + index * rowHeight;
    const rowCenter = rowTop + rowHeight / 2;
    const lapTimes = race.lapTimes[race.cars.indexOf(car)] || [];
    const bestLap = lapTimes.length ? Math.min(...lapTimes) : 0;

    if (car.player) {
      context.fillStyle = '#4e755f88';
      context.beginPath();
      context.roundRect(left + 8, rowTop - 3, tableWidth - 16, rowHeight - 2, 9);
      context.fill();
      context.strokeStyle = '#f5d070';
      context.lineWidth = 1.5;
      context.stroke();
    }

    context.fillStyle = car.player ? '#ffe39a' : '#f7f4e8';
    context.font = car.player ? '900 19px system-ui' : '750 18px system-ui';
    context.textAlign = 'left';
    context.fillText(String(index + 1).padStart(2, '0'), columns.place, rowCenter + 6);
    context.fillText(car.player ? 'YOU' : car.driver.name, columns.driver, rowCenter + 6);
    context.fillText(car.type.name, columns.car, rowCenter + 6);
    context.fillText(formatTime(car.finishTime), columns.total, rowCenter + 6);
    context.fillText(formatTime(bestLap), columns.best, rowCenter + 6);
  });
}

function drawButton(context, x, y, width, label) {
  context.fillStyle = '#e8b95f';
  context.beginPath();
  context.roundRect(x, y, width, 46, 12);
  context.fill();
  context.fillStyle = '#152121';
  context.font = '900 15px system-ui';
  context.textAlign = 'center';
  context.fillText(label, x + width / 2, y + 29);
}
