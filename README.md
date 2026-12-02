# makefun-racing-game

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Drawoh-eh/makefun-racing-game/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Drawoh-eh/makefun-racing-game/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

Driftline GP is an original top-down 2D racing game that runs in the browser from plain static files. Race five AI rivals over three laps on three circuits — Harbor Loop, Canyon Switchbacks and Summit Circuit — in one of three cars with different handling. Brake early for the hairpins, pull the handbrake to drift, and watch the lap counter, position, speed readout and minimap as the field stays close to the finish line. Controls: arrow keys or WASD to drive, Space or Shift to drift, P or Esc to pause, R to restart; menus and on-screen driving buttons work with the mouse.

## Run it

```sh
python3 -m http.server 8080 -d game
# then open http://localhost:8080 in a browser

# hand the entry in (copies game/ and screenshots/, writes dossier.json):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=qaafns20&utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>
