// The screenshot scenes behind ?shot=cover|title|derelict|end. Each one plays the real
// rules forward from a fresh sector, steered by a simple autopilot (thrust toward the next
// site, brake as it closes, hold still to scan, refuel when the tanks run low), so every
// frame is what a real game looks like and the same seed always gives the same frame.

import { FIELD, RESOURCES, STEP } from './config.js';
import { EVENT_LOSE_FUEL, EVENT_LOSE_HULL, EVENT_WIN } from './sector.js';
import { SCREEN_LOSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

/** Simulated seconds the autopilot may spend on one shot before it gives up. */
const SHOT_LIMIT_SECONDS = 420;
const SAMPLE_RATE = 1 / 30;

/** Thrust toward `target`, braking as the ship closes on it; hold still once in range. */
function autopilotThrust(state, target, range) {
  const ship = state.ship;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const distance = Math.hypot(dx, dy);
  const wantSpeed = distance < range ? 0 : Math.min(280, distance * 1.1);
  const wantVx = distance === 0 ? 0 : (dx / distance) * wantSpeed;
  const wantVy = distance === 0 ? 0 : (dy / distance) * wantSpeed;
  const ax = wantVx - ship.vx;
  const ay = wantVy - ship.vy;
  const magnitude = Math.hypot(ax, ay);
  if (magnitude < 24) return { x: 0, y: 0 };
  return { x: ax / magnitude, y: ay / magnitude };
}

function nearestUncharted(state) {
  let best = null;
  let bestDistance = Infinity;
  for (const site of state.sites) {
    if (site.charted) continue;
    const d = Math.hypot(site.x - state.ship.x, site.y - state.ship.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = site;
    }
  }
  return best;
}

function nearestDepot(state) {
  let best = null;
  let bestDistance = Infinity;
  for (const site of state.sites) {
    if (site.kind !== 'depot') continue;
    const d = Math.hypot(site.x - state.ship.x, site.y - state.ship.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = site;
    }
  }
  return best;
}

/**
 * Fly the real rules until `done(state)` is true or the step budget runs out.
 * `goal` picks the next site to fly to; the pilot refuels first when the tanks are low.
 */
function flyUntil(sector, done, goal) {
  const state = sector.state;
  for (let index = 0; index < SHOT_LIMIT_SECONDS / STEP; index += 1) {
    if (done(state)) return true;
    if (state.lost || state.won) return false;
    let target = goal(state);
    let dock = false;
    if (target === null) return true;
    if (state.fuel < 35 && target.kind !== 'depot') {
      target = nearestDepot(state);
    }
    const range = target.radius + 46;
    const inRange = Math.hypot(target.x - state.ship.x, target.y - state.ship.y) < range;
    if (inRange && target.kind === 'depot' && state.fuel < 92) dock = true;
    if (inRange && target.kind === 'home') dock = true;
    const thrust = autopilotThrust(state, target, range);
    // Depots are charted sites too: scan them like any other site while in range.
    const scan = inRange;
    const events = sector.step(STEP, thrust, scan, dock);
    if (events & (EVENT_WIN | EVENT_LOSE_FUEL | EVENT_LOSE_HULL)) return done(state);
  }
  return done(state);
}

function surveyCount(state, count) {
  return state.charted >= count;
}

/**
 * Set `sector` to the named scene and return the screen to draw over it and the best
 * chart time to show. Unknown names stage the title.
 */
export function stageShot(name, sector) {
  sector.reset();
  const state = sector.state;
  if (name === 'title') {
    for (let index = 0; index < 5 / STEP; index += 1) {
      sector.step(STEP, { x: 0, y: 0 }, false, false);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }

  if (name === 'derelict') {
    // Board Meridian's Wake first, so the log carries a boarding line, then hold a
    // scan mid-channel on the Pale Choir, the colony ship silent 41 years.
    flyUntil(sector, (s) => s.sites.find((site) => site.id === 'meridians-wake').charted,
      () => sector.state.sites.find((site) => site.id === 'meridians-wake'));
    const choir = state.sites.find((site) => site.id === 'pale-choir');
    flyUntil(sector, (s) => {
      const d = Math.hypot(choir.x - s.ship.x, choir.y - s.ship.y);
      return d < choir.radius + 46;
    }, () => choir);
    choir.scanning = true;
    choir.scanProgress = 0.45;
    choir.pulse = 1;
    return { screen: SCREEN_PLAY, best: 0 };
  }

  if (name === 'end') {
    // Chart the whole sector, then fly home and dock: the real win screen, with the
    // real breakdown of a finished survey.
    flyUntil(sector, (s) => s.charted >= 12, (s) => nearestUncharted(s));
    flyUntil(sector, (s) => s.won, () => sector.HOME);
    return { screen: state.won ? SCREEN_WIN : SCREEN_LOSE, best: Math.round(state.elapsed) };
  }

  // Cover: the climactic moment. Eleven sites charted, the last one — the Whispering
  // Rift — mid-scan, tanks nearly dry, the log full of what the survey found.
  flyUntil(sector, (s) => surveyCount(s, 11), (s) => {
    const next = nearestUncharted(s);
    if (next && next.id === 'whispering-rift' && s.charted < 11) {
      return s.sites.find((site) => !site.charted && site.id !== 'whispering-rift') ?? next;
    }
    return next;
  });
  const rift = state.sites.find((site) => site.id === 'whispering-rift');
  if (!rift.charted) {
    flyUntil(sector, (s) => {
      const d = Math.hypot(rift.x - s.ship.x, rift.y - s.ship.y);
      return d < rift.radius + 46;
    }, () => rift);
    state.fuel = 18;
    rift.scanning = true;
    rift.scanProgress = 0.62;
    rift.pulse = 1;
    // The ship is still burning in on the final approach, so its thrust flame reads
    // in the frame instead of a parked dot.
    state.ship.thrusting = true;
    state.ship.angle = Math.atan2(rift.y - state.ship.y, rift.x - state.ship.x);
    state.feedback.push({
      x: rift.x, y: rift.y - rift.radius - 26, text: '+92 SAMPLES', color: '#7df2e2', life: 1.6,
    });
    state.feedback.push({
      x: state.ship.x, y: state.ship.y - 34, text: 'CHART 11/12 — ONE SITE LEFT', color: '#ffc46b', life: 1.6,
    });
  }
  return { screen: SCREEN_PLAY, best: 0 };
}

export { FIELD, RESOURCES, SAMPLE_RATE };
