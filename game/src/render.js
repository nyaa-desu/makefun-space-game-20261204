// Drawing only: the sector's state and the current screen in, pixels out. One art
// direction throughout — deep indigo space, violet/teal/rose nebulae, warm amber lamp
// glow on the ship and the stations, planets with rim light and atmosphere. The 1280x720
// sector is scaled to fit the window and centred; the margin is filled with backdrop.

import { CHART_TOTAL, FIELD, FONT, HOME, PALETTE, RESOURCES } from './config.js';
import { KIND_ANOMALY, KIND_COMET, KIND_DERELICT, KIND_DEPOT, KIND_FIELD, KIND_PLANET, LOG_LINES } from './sector.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

const HUD = { top: 16, height: 54 };
const CHART_PANEL = { x: 996, y: 84, width: 280, row: 22 };
const LOG_PANEL = { x: 16, y: 560, width: 420, row: 20 };

function cachedLabel(prefix) {
  let value = null;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fuelLabel = cachedLabel('FUEL ');
  const hullLabel = cachedLabel('HULL ');
  const creditsLabel = cachedLabel('CR ');
  const samplesLabel = cachedLabel('SAMPLES ');
  const chartLabel = cachedLabel('CHART ');
  const timeLabel = cachedLabel('');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${size}:${weight ?? ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ?? ''} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.fillText(value, x, y);
  }

  function bar(x, y, width, height, fraction, fill, empty) {
    context.fillStyle = empty;
    context.fillRect(x, y, width, height);
    context.fillStyle = fill;
    context.fillRect(x, y, Math.max(0, Math.min(1, fraction)) * width, height);
  }

  function drawStars(state, time) {
    for (const star of state.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(time * 1.4 + star.twinkle);
      context.globalAlpha = twinkle * (0.5 + star.layer * 0.18);
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawNebulae(state, time) {
    const colors = {
      violet: PALETTE.nebulaViolet,
      teal: PALETTE.nebulaTeal,
      rose: PALETTE.nebulaRose,
    };
    for (const nebula of state.nebulae) {
      const wobble = 1 + 0.06 * Math.sin(time * 0.25 + nebula.wobble);
      const gradient = context.createRadialGradient(
        nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius * wobble,
      );
      gradient.addColorStop(0, colors[nebula.color]);
      gradient.addColorStop(1, 'rgba(7,10,24,0)');
      context.globalAlpha = 0.55;
      context.fillStyle = gradient;
      context.fillRect(nebula.x - nebula.radius, nebula.y - nebula.radius, nebula.radius * 2, nebula.radius * 2);
    }
    context.globalAlpha = 1;
  }

  function drawPlanet(site, time) {
    const glow = context.createRadialGradient(site.x, site.y, site.radius * 0.4, site.x, site.y, site.radius * 1.7);
    glow.addColorStop(0, site.color + '44');
    glow.addColorStop(1, 'rgba(7,10,24,0)');
    context.fillStyle = glow;
    context.fillRect(site.x - site.radius * 1.8, site.y - site.radius * 1.8, site.radius * 3.6, site.radius * 3.6);

    const body = context.createRadialGradient(
      site.x - site.radius * 0.35, site.y - site.radius * 0.4, site.radius * 0.1,
      site.x, site.y, site.radius,
    );
    body.addColorStop(0, '#ffffff');
    body.addColorStop(0.35, site.color);
    body.addColorStop(1, '#0a0d20');
    context.fillStyle = body;
    context.beginPath();
    context.arc(site.x, site.y, site.radius, 0, Math.PI * 2);
    context.fill();

    // Surface marks: bands on the gas giant, craters on the ice world, glow cracks on Emberfall.
    context.save();
    context.beginPath();
    context.arc(site.x, site.y, site.radius, 0, Math.PI * 2);
    context.clip();
    if (site.id === 'veyl-prime') {
      context.globalAlpha = 0.35;
      context.fillStyle = '#ffffff';
      for (let band = -2; band <= 2; band += 1) {
        context.fillRect(site.x - site.radius, site.y + band * site.radius * 0.32, site.radius * 2, site.radius * 0.12);
      }
      context.globalAlpha = 1;
    } else if (site.id === 'threnody') {
      context.globalAlpha = 0.5;
      context.strokeStyle = '#e8f4ff';
      context.lineWidth = 1.5;
      for (let crack = 0; crack < 4; crack += 1) {
        context.beginPath();
        context.moveTo(site.x - site.radius * 0.7, site.y - site.radius * 0.5 + crack * site.radius * 0.4);
        context.lineTo(site.x + site.radius * 0.6, site.y - site.radius * 0.3 + crack * site.radius * 0.4);
        context.stroke();
      }
      context.globalAlpha = 1;
    } else if (site.id === 'emberfall') {
      context.globalAlpha = 0.8;
      context.strokeStyle = '#ffb347';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(site.x - site.radius * 0.6, site.y + site.radius * 0.2);
      context.lineTo(site.x, site.y - site.radius * 0.1);
      context.lineTo(site.x + site.radius * 0.5, site.y + site.radius * 0.35);
      context.stroke();
      context.globalAlpha = 1;
    } else if (site.id === 'mirell') {
      context.globalAlpha = 0.45;
      context.fillStyle = '#2c6e3f';
      context.beginPath();
      context.arc(site.x - site.radius * 0.3, site.y + site.radius * 0.2, site.radius * 0.5, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = 1;
    }
    // Rim light: warm amber on the sunward side.
    const rim = context.createLinearGradient(site.x - site.radius, site.y - site.radius, site.x + site.radius, site.y + site.radius);
    rim.addColorStop(0, 'rgba(255,196,107,0.55)');
    rim.addColorStop(0.5, 'rgba(255,196,107,0)');
    rim.addColorStop(1, 'rgba(7,10,24,0.35)');
    context.fillStyle = rim;
    context.fillRect(site.x - site.radius, site.y - site.radius, site.radius * 2, site.radius * 2);
    context.restore();

    if (site.ringed) {
      context.save();
      context.translate(site.x, site.y);
      context.rotate(-0.35);
      context.strokeStyle = 'rgba(201,167,255,0.55)';
      context.lineWidth = 7;
      context.beginPath();
      context.ellipse(0, 0, site.radius * 1.7, site.radius * 0.42, 0, 0, Math.PI * 2);
      context.stroke();
      context.strokeStyle = 'rgba(255,196,107,0.35)';
      context.lineWidth = 3;
      context.beginPath();
      context.ellipse(0, 0, site.radius * 1.45, site.radius * 0.34, 0, 0, Math.PI * 2);
      context.stroke();
      context.restore();
    }
  }

  function drawSite(site, time) {
    if (site.kind === KIND_PLANET) {
      drawPlanet(site, time);
    } else if (site.kind === KIND_FIELD) {
      context.save();
      context.strokeStyle = 'rgba(184,168,143,0.5)';
      context.setLineDash([4, 6]);
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(site.x, site.y, site.radius, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
      context.fillStyle = '#b8a88f';
      for (let rock = 0; rock < 7; rock += 1) {
        const angle = rock * 0.9 + 0.4;
        const dist = site.radius * (0.3 + ((rock * 37) % 10) / 16);
        context.beginPath();
        context.arc(site.x + Math.cos(angle) * dist, site.y + Math.sin(angle) * dist, 3 + (rock % 3), 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
    } else if (site.kind === KIND_DERELICT) {
      context.save();
      context.translate(site.x, site.y);
      context.rotate(Math.sin(time * 0.2 + site.x) * 0.05);
      context.strokeStyle = site.charted ? '#7ddc8a' : '#e8e4d8';
      context.lineWidth = 2;
      context.strokeRect(-site.radius, -8, site.radius * 2, 16);
      context.beginPath();
      context.moveTo(-site.radius, 0);
      context.lineTo(-site.radius - 12, -8);
      context.lineTo(-site.radius - 12, 8);
      context.closePath();
      context.stroke();
      context.fillStyle = 'rgba(255,196,107,0.9)';
      for (let window = 0; window < 4; window += 1) {
        context.fillRect(-site.radius + 6 + window * 11, -3, 5, 6);
      }
      context.restore();
    } else if (site.kind === KIND_ANOMALY) {
      const pulse = 0.6 + 0.4 * Math.sin(time * 2.2 + site.x);
      const glow = context.createRadialGradient(site.x, site.y, 0, site.x, site.y, site.radius * 1.6);
      glow.addColorStop(0, site.color);
      glow.addColorStop(1, 'rgba(7,10,24,0)');
      context.globalAlpha = 0.35 * pulse;
      context.fillStyle = glow;
      context.fillRect(site.x - site.radius * 1.7, site.y - site.radius * 1.7, site.radius * 3.4, site.radius * 3.4);
      context.globalAlpha = 1;
      context.save();
      context.translate(site.x, site.y);
      context.rotate(time * 0.4);
      context.strokeStyle = site.color;
      context.lineWidth = 2;
      for (let arm = 0; arm < 3; arm += 1) {
        context.rotate((Math.PI * 2) / 3);
        context.beginPath();
        context.moveTo(0, -site.radius * 0.4);
        context.lineTo(0, -site.radius);
        context.stroke();
      }
      context.restore();
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(site.x, site.y, 4 + pulse * 2, 0, Math.PI * 2);
      context.fill();
    } else if (site.kind === KIND_COMET) {
      const tail = context.createLinearGradient(site.x, site.y, site.x - 70, site.y + 30);
      tail.addColorStop(0, 'rgba(255,217,160,0.7)');
      tail.addColorStop(1, 'rgba(255,217,160,0)');
      context.fillStyle = tail;
      context.beginPath();
      context.moveTo(site.x, site.y - 6);
      context.lineTo(site.x - 70, site.y + 30);
      context.lineTo(site.x, site.y + 6);
      context.closePath();
      context.fill();
      context.fillStyle = '#ffe9c4';
      context.beginPath();
      context.arc(site.x, site.y, site.radius * 0.45, 0, Math.PI * 2);
      context.fill();
    } else if (site.kind === KIND_DEPOT) {
      context.save();
      context.translate(site.x, site.y);
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 2.5;
      context.strokeRect(-14, -14, 28, 28);
      context.beginPath();
      context.moveTo(0, -site.radius);
      context.lineTo(0, -14);
      context.moveTo(0, 14);
      context.lineTo(0, site.radius);
      context.moveTo(-site.radius, 0);
      context.lineTo(-14, 0);
      context.moveTo(14, 0);
      context.lineTo(site.radius, 0);
      context.stroke();
      context.fillStyle = PALETTE.gold;
      context.font = `bold 15px ${FONT}`;
      context.textAlign = 'center';
      context.fillText('FUEL', 0, 5);
      context.restore();
    }

    // Charted mark, scan ring and name — the same treatment on every site.
    if (site.charted) {
      context.strokeStyle = '#7ddc8a';
      context.lineWidth = 2.5;
      context.beginPath();
      context.arc(site.x, site.y, site.radius + 8, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = '#7ddc8a';
      context.font = `bold 15px ${FONT}`;
      context.textAlign = 'center';
      context.fillText('✓', site.x + site.radius + 12, site.y - site.radius - 2);
    }
    if (site.scanning || site.scanProgress > 0) {
      context.strokeStyle = PALETTE.scanRing;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(site.x, site.y, site.radius + 14, -Math.PI / 2, -Math.PI / 2 + site.scanProgress * Math.PI * 2);
      context.stroke();
      const sweep = site.scanProgress * Math.PI * 2;
      context.strokeStyle = 'rgba(125,242,226,0.5)';
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(site.x, site.y, site.radius + 22 + site.pulse * 10, -Math.PI / 2, -Math.PI / 2 + sweep);
      context.stroke();
    }
    context.font = `bold 15px ${FONT}`;
    context.textAlign = 'center';
    context.fillStyle = site.charted ? '#cfe3c8' : PALETTE.text;
    context.fillText(site.name, site.x, site.y + site.radius + 22);
    if (site.kind === KIND_DEPOT) {
      context.font = `12px ${FONT}`;
      context.fillStyle = PALETTE.muted;
      context.fillText('F — refuel', site.x, site.y + site.radius + 38);
    }
  }

  function drawHome(state, time) {
    const glow = context.createRadialGradient(HOME.x, HOME.y, 0, HOME.x, HOME.y, HOME.radius * 2.2);
    glow.addColorStop(0, 'rgba(255,196,107,0.4)');
    glow.addColorStop(1, 'rgba(7,10,24,0)');
    context.fillStyle = glow;
    context.fillRect(HOME.x - HOME.radius * 2.3, HOME.y - HOME.radius * 2.3, HOME.radius * 4.6, HOME.radius * 4.6);
    context.save();
    context.translate(HOME.x, HOME.y);
    context.rotate(time * 0.15);
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(0, 0, HOME.radius, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.arc(0, 0, HOME.radius * 0.55, 0, Math.PI * 2);
    context.stroke();
    for (let spoke = 0; spoke < 4; spoke += 1) {
      context.rotate(Math.PI / 2);
      context.beginPath();
      context.moveTo(HOME.radius * 0.55, 0);
      context.lineTo(HOME.radius, 0);
      context.stroke();
    }
    context.restore();
    context.fillStyle = PALETTE.gold;
    context.beginPath();
    context.arc(HOME.x, HOME.y, 6, 0, Math.PI * 2);
    context.fill();
    context.font = `bold 15px ${FONT}`;
    context.textAlign = 'center';
    context.fillStyle = PALETTE.text;
    context.fillText(HOME.name, HOME.x, HOME.y + HOME.radius + 22);
    context.font = `12px ${FONT}`;
    context.fillStyle = PALETTE.muted;
    context.fillText(state.charted === CHART_TOTAL ? 'F — DOCK & CLOSE THE CHART' : 'HOME', HOME.x, HOME.y + HOME.radius + 38);
  }

  function drawAsteroids(state) {
    for (const rock of state.asteroids) {
      context.save();
      context.translate(rock.x, rock.y);
      context.rotate(rock.angle);
      context.fillStyle = '#5a5348';
      context.beginPath();
      for (let crag = 0; crag < rock.crags.length; crag += 1) {
        const angle = (crag / rock.crags.length) * Math.PI * 2;
        const radius = rock.radius * rock.crags[crag];
        if (crag === 0) context.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
        else context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      context.closePath();
      context.fill();
      context.strokeStyle = 'rgba(255,196,107,0.35)';
      context.lineWidth = 1;
      context.stroke();
      context.restore();
    }
  }

  function drawShip(state, time) {
    const ship = state.ship;
    if (ship.invulnerable > 0 && Math.floor(ship.invulnerable * 10) % 2 === 0) return;
    context.save();
    context.translate(ship.x, ship.y);
    // Amber lamp glow under the ship — the one warm light in the cold sector.
    const lamp = context.createRadialGradient(0, 0, 0, 0, 0, 46);
    lamp.addColorStop(0, 'rgba(255,196,107,0.30)');
    lamp.addColorStop(1, 'rgba(255,196,107,0)');
    context.fillStyle = lamp;
    context.fillRect(-46, -46, 92, 92);
    context.rotate(ship.angle);
    if (ship.thrusting) {
      const flicker = 14 + Math.sin(time * 40) * 4;
      const flame = context.createLinearGradient(-14, 0, -14 - flicker - 12, 0);
      flame.addColorStop(0, '#ffd9a0');
      flame.addColorStop(0.5, PALETTE.thrust);
      flame.addColorStop(1, 'rgba(255,122,60,0)');
      context.fillStyle = flame;
      context.beginPath();
      context.moveTo(-12, -5);
      context.lineTo(-14 - flicker - 10, 0);
      context.lineTo(-12, 5);
      context.closePath();
      context.fill();
    }
    // The Kestrel's Lantern: a dart hull, amber cockpit, twin survey spars.
    context.fillStyle = PALETTE.shipHull;
    context.beginPath();
    context.moveTo(18, 0);
    context.lineTo(-10, -10);
    context.lineTo(-14, -4);
    context.lineTo(-14, 4);
    context.lineTo(-10, 10);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.shipTrim;
    context.beginPath();
    context.arc(6, 0, 4, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.shipTrim;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-6, -10);
    context.lineTo(-16, -16);
    context.moveTo(-6, 10);
    context.lineTo(-16, 16);
    context.stroke();
    context.restore();
  }

  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const rest = Math.floor(seconds % 60);
    return `${minutes}:${String(rest).padStart(2, '0')}`;
  }

  function objectiveLine(state) {
    if (state.won) return 'SURVEY COMPLETE — the Veyl Sector is charted.';
    if (state.lost === 'fuel') return 'ADRIFT — the tanks ran dry.';
    if (state.lost === 'hull') return 'HULL LOST — the Lantern broke apart.';
    if (state.charted === CHART_TOTAL) return 'CHART COMPLETE 12/12 — RETURN TO HEARTHGATE (F to dock)';
    const target = state.scanTarget;
    if (target && target.scanning) return `SCANNING ${target.name.toUpperCase()} — hold position…`;
    if (target) return `IN RANGE: ${target.name.toUpperCase()} — press E to scan${target.kind === 'depot' ? ' · F to refuel' : ''}`;
    return `CHART THE SECTOR — ${state.charted}/12 sites surveyed · E to scan · F to dock/refuel`;
  }

  function drawHud(state) {
    context.fillStyle = 'rgba(18,23,46,0.85)';
    context.fillRect(0, 0, FIELD.width, HUD.height);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, HUD.height, FIELD.width, 1);
    context.textBaseline = 'top';

    const fuelFraction = state.fuel / RESOURCES.fuelMax;
    text('FUEL', 16, 22, 15, state.fuel < 20 ? PALETTE.danger : PALETTE.muted, 'left', 'bold');
    bar(66, 22, 120, 16, fuelFraction, state.fuel < 20 ? PALETTE.danger : PALETTE.gold, '#2c3560');
    text(fuelLabel(Math.round(state.fuel)), 192, 21, 16, PALETTE.text, 'left', 'bold');

    const hullFraction = state.hull / RESOURCES.hullMax;
    text('HULL', 272, 22, 15, state.hull < 30 ? PALETTE.danger : PALETTE.muted, 'left', 'bold');
    bar(322, 22, 100, 16, hullFraction, state.hull < 30 ? PALETTE.danger : PALETTE.good, '#2c3560');
    text(hullLabel(Math.round(state.hull)), 428, 21, 16, PALETTE.text, 'left', 'bold');

    text(creditsLabel(state.credits), 502, 21, 16, PALETTE.text, 'left', 'bold');
    text(samplesLabel(state.samples), 602, 21, 16, PALETTE.text, 'left', 'bold');
    text(chartLabel(`${state.charted}/${CHART_TOTAL}`), 762, 21, 16, state.charted === CHART_TOTAL ? PALETTE.good : PALETTE.gold, 'left', 'bold');
    text(`T+${formatTime(state.elapsed)}`, 912, 21, 16, PALETTE.text, 'left', 'bold');
    text('KESTREL\u2019S LANTERN · CAPT. I. VOSS', 1012, 21, 13, PALETTE.muted, 'left', 'bold');

    text(objectiveLine(state), 16, HUD.height + 8, 15, state.charted === CHART_TOTAL ? PALETTE.good : PALETTE.muted, 'left');
    context.textBaseline = 'alphabetic';
  }

  function drawChartPanel(state) {
    // Two columns of six sites: the panel stays short, so the eastern sites' own
    // names stay visible on the map instead of hiding behind it.
    const rows = 6;
    const rowHeight = 20;
    const panelHeight = 30 + rows * rowHeight + 26;
    context.fillStyle = 'rgba(18,23,46,0.88)';
    context.fillRect(CHART_PANEL.x, CHART_PANEL.y, CHART_PANEL.width, panelHeight);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(CHART_PANEL.x, CHART_PANEL.y, CHART_PANEL.width, panelHeight);
    text('STAR CHART — VEYL SECTOR', CHART_PANEL.x + 12, CHART_PANEL.y + 20, 13, PALETTE.gold, 'left', 'bold');
    for (let index = 0; index < state.sites.length; index += 1) {
      const site = state.sites[index];
      const column = index < rows ? 0 : 1;
      const row = index % rows;
      const x = CHART_PANEL.x + 12 + column * 140;
      const y = CHART_PANEL.y + 40 + row * rowHeight;
      context.fillStyle = site.charted ? '#7ddc8a' : site.color;
      context.beginPath();
      context.arc(x + 5, y - 4, 4, 0, Math.PI * 2);
      context.fill();
      text(site.charted ? '✓' : '·', x + 14, y - 12, 11, site.charted ? '#7ddc8a' : PALETTE.muted, 'left');
      text(site.name, x + 26, y - 12, 11, site.charted ? '#cfe3c8' : PALETTE.text, 'left');
    }
    text(`HEARTHGATE — ${state.charted === CHART_TOTAL ? 'DOCK TO CLOSE' : 'HOME'}`, CHART_PANEL.x + 12, CHART_PANEL.y + panelHeight - 10, 12, PALETTE.muted, 'left');
  }

  function drawLogPanel(state) {
    const lines = state.log.slice(-LOG_LINES);
    const panelHeight = 26 + lines.length * LOG_PANEL.row + 8;
    context.fillStyle = 'rgba(18,23,46,0.88)';
    context.fillRect(LOG_PANEL.x, LOG_PANEL.y, LOG_PANEL.width, panelHeight);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(LOG_PANEL.x, LOG_PANEL.y, LOG_PANEL.width, panelHeight);
    text('DISCOVERY LOG — SABLE, SHIP AI', LOG_PANEL.x + 12, LOG_PANEL.y + 18, 12, PALETTE.gold, 'left', 'bold');
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      const stamp = formatTime(line.time);
      text(`[${stamp}]`, LOG_PANEL.x + 12, LOG_PANEL.y + 38 + index * LOG_PANEL.row, 12, PALETTE.muted, 'left');
      // Long discoveries are cut to the panel instead of spilling onto the map.
      const maxWidth = LOG_PANEL.width - 62 - 12;
      let shown = line.text;
      while (shown.length > 0 && context.measureText(shown).width > maxWidth) shown = shown.slice(0, -1);
      if (shown.length < line.text.length) shown = `${shown.slice(0, -1)}…`;
      text(shown, LOG_PANEL.x + 62, LOG_PANEL.y + 38 + index * LOG_PANEL.row, 12, PALETTE.text, 'left');
    }
  }

  function drawFeedback(state) {
    context.textBaseline = 'alphabetic';
    for (const item of state.feedback) {
      context.globalAlpha = Math.max(0, Math.min(1, item.life));
      text(item.text, item.x, item.y, 17, item.color, 'center', 'bold');
    }
    context.globalAlpha = 1;
  }

  function drawScanPrompt(state) {
    const target = state.scanTarget;
    if (!target || target.scanning) return;
    context.textBaseline = 'alphabetic';
    text(`E — SCAN ${target.name.toUpperCase()}`, target.x, target.y - target.radius - 34, 14, PALETTE.scanRing, 'center', 'bold');
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 640;
    const lineHeight = 30;
    const height = 150 + lines.length * lineHeight + 66;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(7,10,24,0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, width, height);
    context.strokeStyle = accent ?? PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 62, 40, PALETTE.text, 'center', 'bold');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 118 + index * lineHeight, 19, index === 0 ? PALETTE.gold : PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 30, 20, PALETTE.gold, 'center', 'bold');
  }

  /** Paint one frame: space, sites, ship, HUD and panels for the screen the game is on. */
  function draw(state, screen, best, time) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.deep);
    gradient.addColorStop(1, PALETTE.backdrop);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    drawNebulae(state, time);
    drawStars(state, time);
    drawHome(state, time);
    for (const site of state.sites) drawSite(site, time);
    drawAsteroids(state);
    if (screen !== SCREEN_TITLE) drawShip(state, time);
    drawFeedback(state);

    if (screen === SCREEN_TITLE) {
      drawPanel(
        'STARFALL SURVEY',
        [
          'Chart the unmapped Veyl Sector aboard the Kestrel\u2019s Lantern',
          'Captain Ilya Voss · ship AI Sable · 12 sites · 3 anomalies · 2 derelicts',
          'Fuel is distance: every burn spends it. Refuel at the depots.',
          'Fly with WASD / arrows · E to scan · F to dock or refuel · P to pause',
          best > 0 ? `Best chart: ${formatTime(best)}` : 'No survey on record yet — the sector is waiting.',
        ],
        'Press Space or click to launch',
      );
      return;
    }
    drawHud(state);
    drawChartPanel(state);
    drawLogPanel(state);
    drawScanPrompt(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The sector waits. The rocks do not.', 'Fuel, hull and chart are held as they were.'], 'Press P to resume', PALETTE.gold);
    } else if (screen === SCREEN_WIN) {
      drawPanel(
        'SURVEY COMPLETE',
        [
          `The Veyl Sector is charted — 12/12 sites, ${state.samples} samples, ${state.credits} credits`,
          `Time ${formatTime(state.elapsed)} · fuel ${Math.round(state.fuel)} left · hull ${Math.round(state.hull)}`,
          `${state.anomalyCount} anomalies met · ${state.derelictCount} derelicts boarded · best ${best > 0 ? formatTime(best) : '—'}`,
          'Captain Voss files the chart. Sable names the sector after her.',
        ],
        'Press Space or click to survey again',
        PALETTE.good,
      );
    } else if (screen === SCREEN_LOSE) {
      const fuelLost = state.lost === 'fuel';
      drawPanel(
        fuelLost ? 'ADRIFT' : 'HULL LOST',
        [
          fuelLost
            ? 'The tanks ran dry far from any depot. The Lantern drifts, lights dimming.'
            : 'The Lantern broke apart among the rocks. Sable got the crew log out.',
          `Charted ${state.charted}/12 sites · ${state.samples} samples · ${formatTime(state.elapsed)} flown`,
          'Fuel is distance: plan the route, and keep a depot in it.',
        ],
        'Press Space or click to try again',
        PALETTE.danger,
      );
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
