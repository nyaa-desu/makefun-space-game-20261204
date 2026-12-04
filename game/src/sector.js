// The sector's rules and state, with no drawing and no browser in it: the survey ship
// Kestrel's Lantern, its fuel and hull, the 12 charted sites, the drifting rocks, the scan
// channel and the discovery log. step() advances one fixed step and returns what happened
// as bit flags, so the caller can react without the world knowing about screens or sound.

import {
  ANOMALY_TABLE, ASTEROID, CHART_TOTAL, FIELD, HOME, RESOURCES, SCAN_MARGIN, SHIP, SITES,
} from './config.js';
import { pickWeighted, range } from './random.js';

export const KIND_PLANET = 'planet';
export const KIND_FIELD = 'field';
export const KIND_DERELICT = 'derelict';
export const KIND_ANOMALY = 'anomaly';
export const KIND_COMET = 'comet';
export const KIND_DEPOT = 'depot';

export const EVENT_CHARTED = 1;
export const EVENT_REFUEL = 2;
export const EVENT_HIT = 4;
export const EVENT_ANOMALY = 8;
export const EVENT_WIN = 16;
export const EVENT_LOSE_FUEL = 32;
export const EVENT_LOSE_HULL = 64;
export const EVENT_SCAN_START = 128;

/** How many log lines the HUD keeps on screen. */
export const LOG_LINES = 5;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function makeStars(random) {
  const stars = [];
  for (let layer = 0; layer < 3; layer += 1) {
    const count = 70 - layer * 18;
    for (let index = 0; index < count; index += 1) {
      stars.push({
        x: random() * FIELD.width,
        y: random() * FIELD.height,
        radius: 0.6 + random() * (1.6 - layer * 0.4),
        twinkle: random() * Math.PI * 2,
        layer,
      });
    }
  }
  return stars;
}

function makeNebulae(random) {
  const nebulae = [];
  const spots = [
    { x: 220, y: 120, radius: 260, color: 'violet' },
    { x: 1050, y: 620, radius: 300, color: 'teal' },
    { x: 700, y: 560, radius: 220, color: 'rose' },
    { x: 980, y: 90, radius: 200, color: 'violet' },
  ];
  for (const spot of spots) {
    nebulae.push({ ...spot, wobble: random() * Math.PI * 2 });
  }
  return nebulae;
}

function makeAsteroids(random) {
  const rocks = [];
  const belts = [
    { cx: 560, cy: 300, rx: 260, ry: 110 },
    { cx: 900, cy: 180, rx: 150, ry: 80 },
  ];
  for (let index = 0; index < ASTEROID.count; index += 1) {
    const belt = belts[index % belts.length];
    const angle = random() * Math.PI * 2;
    const stretch = 0.55 + random() * 0.45;
    const rock = {
      x: belt.cx + Math.cos(angle) * belt.rx * stretch,
      y: belt.cy + Math.sin(angle) * belt.ry * stretch,
      radius: range(random, ASTEROID.minRadius, ASTEROID.maxRadius),
      vx: range(random, -ASTEROID.maxSpeed, ASTEROID.maxSpeed),
      vy: range(random, -ASTEROID.maxSpeed, ASTEROID.maxSpeed),
      spin: range(random, -0.6, 0.6),
      angle: random() * Math.PI * 2,
      crags: [],
    };
    const crags = 5 + Math.floor(random() * 3);
    for (let crag = 0; crag < crags; crag += 1) {
      rock.crags.push(range(random, 0.55, 1));
    }
    rocks.push(rock);
  }
  return rocks;
}

export function createSector(random) {
  const ship = {
    x: HOME.x + 70, y: HOME.y - 40, vx: 0, vy: 0, angle: -Math.PI / 4,
    thrusting: false, invulnerable: 0,
  };
  const sites = SITES.map((site) => ({
    ...site, charted: false, scanProgress: 0, scanning: false, pulse: 0,
  }));
  const state = {
    ship,
    sites,
    asteroids: makeAsteroids(random),
    stars: makeStars(random),
    nebulae: makeNebulae(random),
    fuel: RESOURCES.fuelMax,
    hull: RESOURCES.hullMax,
    credits: RESOURCES.creditsStart,
    samples: RESOURCES.samplesStart,
    charted: 0,
    elapsed: 0,
    log: [],
    feedback: [],
    scanTarget: null,
    docked: false,
    won: false,
    lost: null,
    anomalyCount: 0,
    derelictCount: 0,
  };

  function logLine(text) {
    state.log.push({ time: state.elapsed, text });
    if (state.log.length > 40) state.log.shift();
  }

  function addFeedback(x, y, text, color) {
    state.feedback.push({ x, y, text, color, life: 1.6 });
    if (state.feedback.length > 8) state.feedback.shift();
  }

  function reset() {
    ship.x = HOME.x + 70;
    ship.y = HOME.y - 40;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = -Math.PI / 4;
    ship.thrusting = false;
    ship.invulnerable = 0;
    for (const site of sites) {
      site.charted = false;
      site.scanProgress = 0;
      site.scanning = false;
      site.pulse = 0;
    }
    state.asteroids = makeAsteroids(random);
    state.fuel = RESOURCES.fuelMax;
    state.hull = RESOURCES.hullMax;
    state.credits = RESOURCES.creditsStart;
    state.samples = RESOURCES.samplesStart;
    state.charted = 0;
    state.elapsed = 0;
    state.log = [];
    state.feedback = [];
    state.scanTarget = null;
    state.docked = false;
    state.won = false;
    state.lost = null;
    state.anomalyCount = 0;
    state.derelictCount = 0;
    logLine('Survey launched. Captain Ilya Voss aboard the Kestrel\u2019s Lantern.');
    logLine('Chart all 12 sites of the Veyl Sector, then return to Hearthgate.');
  }

  /** The nearest site (or home) whose scan ring the ship is inside, or null. */
  function nearestInRange() {
    let best = null;
    let bestDistance = Infinity;
    for (const site of sites) {
      const d = distance(ship.x, ship.y, site.x, site.y) - site.radius;
      if (d < SCAN_MARGIN && d < bestDistance) {
        bestDistance = d;
        best = site;
      }
    }
    const homeDistance = distance(ship.x, ship.y, HOME.x, HOME.y) - HOME.radius;
    if (homeDistance < SCAN_MARGIN && homeDistance < bestDistance) return { home: true };
    return best;
  }

  function finishSurvey(site) {
    site.charted = true;
    site.scanning = false;
    state.charted += 1;
    state.fuel = Math.max(0, state.fuel - SHIP.scanBurn);
    state.samples += site.reward;
    state.credits += 12 + Math.floor(site.reward / 4);
    addFeedback(site.x, site.y - site.radius - 18, `+${site.reward} SAMPLES`, '#7df2e2');
    if (site.kind === KIND_DERELICT) {
      state.derelictCount += 1;
      logLine(`BOARDED ${site.name} — ${site.flavor}`);
    } else {
      logLine(`CHARTED ${site.name} — ${site.flavor}`);
    }
    if (site.kind === KIND_ANOMALY || site.kind === KIND_COMET) {
      state.anomalyCount += 1;
      const outcome = pickWeighted(random, ANOMALY_TABLE);
      if (outcome.kind === 'cache') state.samples += 40;
      else if (outcome.kind === 'fuel') state.fuel = Math.min(RESOURCES.fuelMax, state.fuel + 25);
      else if (outcome.kind === 'flare') state.hull = Math.max(0, state.hull - 12);
      else if (outcome.kind === 'echo') state.credits += 45;
      logLine(outcome.text);
      addFeedback(site.x, site.y + site.radius + 24, outcome.text.split(' — ')[0], '#ff5df2');
      return EVENT_CHARTED | EVENT_ANOMALY;
    }
    if (state.charted === CHART_TOTAL) {
      logLine('STAR CHART COMPLETE — 12/12. Return to Hearthgate Station to close the survey.');
      addFeedback(ship.x, ship.y - 30, 'CHART COMPLETE — RETURN HOME', '#ffc46b');
    }
    return EVENT_CHARTED;
  }

  function refuelAt(site) {
    const missing = RESOURCES.fuelMax - state.fuel;
    if (missing <= 0.5) return 0;
    const affordable = Math.min(missing, state.credits / RESOURCES.refuelRate);
    if (affordable <= 0.5) {
      logLine(`${site.name}: not enough credits to refuel. Sable sighs.`);
      return 0;
    }
    const bought = Math.floor(affordable);
    state.fuel += bought;
    state.credits -= bought * RESOURCES.refuelRate;
    logLine(`REFUELLED at ${site.name} — +${bought} fuel for ${bought * RESOURCES.refuelRate} credits.`);
    addFeedback(site.x, site.y - site.radius - 18, `+${bought} FUEL`, '#ffc46b');
    return EVENT_REFUEL;
  }

  /**
   * One fixed step. `thrust` is {x, y} in [-1, 1] each way; `scan` starts or holds a
   * scan channel; `dock` asks to refuel at a depot or close the chart at home.
   * Returns the EVENT_* flags of what happened this step.
   */
  function step(dt, thrust, scan, dock) {
    if (state.won || state.lost) return 0;
    let events = 0;
    state.elapsed += dt;

    const magnitude = Math.hypot(thrust.x, thrust.y);
    ship.thrusting = magnitude > 0.05 && state.fuel > 0;
    if (ship.thrusting) {
      const nx = thrust.x / Math.max(1, magnitude);
      const ny = thrust.y / Math.max(1, magnitude);
      ship.vx += nx * SHIP.accel * dt;
      ship.vy += ny * SHIP.accel * dt;
      ship.angle = Math.atan2(ny, nx);
      state.fuel = Math.max(0, state.fuel - SHIP.thrustBurn * dt);
    }
    const drag = Math.exp(-SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    if (ship.x < 16) { ship.x = 16; ship.vx = Math.abs(ship.vx) * 0.4; }
    if (ship.x > FIELD.width - 16) { ship.x = FIELD.width - 16; ship.vx = -Math.abs(ship.vx) * 0.4; }
    if (ship.y < 16) { ship.y = 16; ship.vy = Math.abs(ship.vy) * 0.4; }
    if (ship.y > FIELD.height - 16) { ship.y = FIELD.height - 16; ship.vy = -Math.abs(ship.vy) * 0.4; }
    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);

    for (const rock of state.asteroids) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.angle += rock.spin * dt;
      if (rock.x < -30) rock.x = FIELD.width + 30;
      if (rock.x > FIELD.width + 30) rock.x = -30;
      if (rock.y < -30) rock.y = FIELD.height + 30;
      if (rock.y > FIELD.height + 30) rock.y = -30;
      if (ship.invulnerable === 0 && distance(ship.x, ship.y, rock.x, rock.y) < rock.radius + SHIP.radius - 2) {
        state.hull = Math.max(0, state.hull - ASTEROID.hitDamage);
        ship.invulnerable = ASTEROID.invulnerable;
        ship.vx += (ship.x - rock.x) * 1.1;
        ship.vy += (ship.y - rock.y) * 1.1;
        events |= EVENT_HIT;
        logLine(`ROCK STRIKE — hull ${Math.round(state.hull)}. Sable: "That one had our name on it."`);
        addFeedback(ship.x, ship.y - 26, `-${ASTEROID.hitDamage} HULL`, '#ff5d5d');
      }
    }

    for (const site of sites) site.pulse = Math.max(0, site.pulse - dt * 2);

    const target = nearestInRange();
    state.scanTarget = target && !target.home ? target : null;
    if (scan && target && !target.home && !target.charted) {
      if (!target.scanning) {
        target.scanning = true;
        events |= EVENT_SCAN_START;
      }
      target.scanProgress += dt / RESOURCES.scanSeconds;
      target.pulse = 1;
      if (target.scanProgress >= 1) {
        target.scanProgress = 0;
        events |= finishSurvey(target);
      }
    } else {
      for (const site of sites) site.scanning = false;
    }
    if (dock && target) {
      if (target.home) {
        if (state.charted === CHART_TOTAL) {
          state.won = true;
          state.docked = true;
          logLine('DOCKED at Hearthgate. The Veyl Sector is charted — survey complete.');
          return events | EVENT_WIN;
        }
        logLine(`Hearthgate: chart ${state.charted}/12 first. The survey is not done, Captain.`);
      } else if (target.kind === KIND_DEPOT) {
        events |= refuelAt(target);
      }
    }

    for (let index = state.feedback.length - 1; index >= 0; index -= 1) {
      state.feedback[index].life -= dt;
      state.feedback[index].y -= 14 * dt;
      if (state.feedback[index].life <= 0) state.feedback.splice(index, 1);
    }

    if (state.hull <= 0) {
      state.lost = 'hull';
      logLine('HULL LOST — the Lantern breaks apart among the rocks of the Veyl Sector.');
      return events | EVENT_LOSE_HULL;
    }
    if (state.fuel <= 0 && !ship.thrusting) {
      state.lost = 'fuel';
      logLine('ADRIFT — the tanks ran dry. The Lantern drifts, lights dimming, far from home.');
      return events | EVENT_LOSE_FUEL;
    }
    return events;
  }

  reset();
  return { state, reset, step, nearestInRange, HOME };
}
