// STARFALL SURVEY — every tuning number, colour and named place in one file.
// The sector is a fixed 1280x720 logical map; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 13,
  accel: 300,
  drag: 0.55,
  maxSpeed: 430,
  /** Fuel burned per second at full thrust. A long burn across the sector is a real decision. */
  thrustBurn: 2.4,
  /** Fuel a finished survey costs. */
  scanBurn: 1,
  turnRate: 5.2,
};

export const RESOURCES = {
  fuelMax: 100,
  hullMax: 100,
  creditsStart: 80,
  samplesStart: 0,
  /** Credits per unit of fuel at a depot. */
  refuelRate: 2,
  /** Seconds a scan channel takes while the ship stays in range. */
  scanSeconds: 2.6,
};

export const ASTEROID = {
  count: 18,
  minRadius: 7,
  maxRadius: 19,
  minSpeed: 6,
  maxSpeed: 22,
  /** Hull lost on a rock strike, before the brief invulnerability window. */
  hitDamage: 10,
  invulnerable: 1.2,
};

/** How far from a site's centre the ship may sit and still hold a scan channel. */
export const SCAN_MARGIN = 78;

/** Hearthgate Station: home. Not one of the 12 charted sites — the chart closes by docking here. */
export const HOME = {
  id: 'hearthgate',
  name: 'Hearthgate Station',
  kind: 'home',
  x: 110,
  y: 590,
  radius: 34,
  color: '#ffc46b',
  flavor: 'Home beacon. Captain Voss grew up in its ring-gardens; Sable was first booted here.',
};

// The 12 charted sites of the Veyl Sector. Kinds: planet, field, derelict, anomaly, comet, depot.
// `reward` is the samples a finished survey brings in; depots refuel instead of paying samples.
export const SITES = [
  {
    id: 'threnody', name: 'Threnody', kind: 'planet', x: 930, y: 130, radius: 40,
    color: '#9fd8ff', reward: 62,
    flavor: 'Frozen ocean world. The ice sings when the wind finds the cracks.',
  },
  {
    id: 'emberfall', name: 'Emberfall', kind: 'planet', x: 1090, y: 470, radius: 36,
    color: '#ff7a3c', reward: 58,
    flavor: 'A world still cooling. Rivers of glass run under black basalt.',
  },
  {
    id: 'veyl-prime', name: 'Veyl Prime', kind: 'planet', x: 640, y: 120, radius: 52,
    color: '#c9a7ff', reward: 74, ringed: true,
    flavor: 'The sector\u2019s anchor. Its rings hold the bones of a dead moon.',
  },
  {
    id: 'mirell', name: 'Mirell', kind: 'planet', x: 280, y: 170, radius: 30,
    color: '#7ddc8a', reward: 66,
    flavor: 'Tide-locked jungle moon. Something in the canopy answers the scan.',
  },
  {
    id: 'karst-hollow', name: 'Karst Hollow', kind: 'field', x: 830, y: 320, radius: 44,
    color: '#b8a88f', reward: 54,
    flavor: 'A shattered world, still falling apart. Rich veins in the dark.',
  },
  {
    id: 'pale-choir', name: 'The Pale Choir', kind: 'derelict', x: 170, y: 360, radius: 26,
    color: '#e8e4d8', reward: 88,
    flavor: 'Colony ship SS Canticle, silent 41 years. Her choir logs are still warm.',
  },
  {
    id: 'meridians-wake', name: 'Meridian\u2019s Wake', kind: 'derelict', x: 1130, y: 300, radius: 24,
    color: '#d8c9a8', reward: 82,
    flavor: 'Freighter SS Meridian, torn open. Her manifest lists cargo that was never hers.',
  },
  {
    id: 'whispering-rift', name: 'The Whispering Rift', kind: 'anomaly', x: 540, y: 540, radius: 30,
    color: '#ff5df2', reward: 96,
    flavor: 'A tear that hums in a dead language. Sable refuses to translate it.',
  },
  {
    id: 'glass-gardens', name: 'Glass Gardens', kind: 'anomaly', x: 760, y: 640, radius: 32,
    color: '#7df2e2', reward: 92,
    flavor: 'Crystal fields that grow toward the ship. They are listening.',
  },
  {
    id: 'ashen-choir', name: 'Ashen Choir', kind: 'comet', x: 430, y: 80, radius: 22,
    color: '#ffd9a0', reward: 70,
    flavor: 'A comet with a frozen signal inside it. It has been calling for a century.',
  },
  {
    id: 'lantern-depot', name: 'Lantern Depot', kind: 'depot', x: 660, y: 380, radius: 26,
    color: '#ffc46b', reward: 0,
    flavor: 'Fuel depot run by old Maren Okafor. She charges fair and tells better stories.',
  },
  {
    id: 'wayfarer-depot', name: 'Wayfarer Depot', kind: 'depot', x: 940, y: 560, radius: 26,
    color: '#ffc46b', reward: 0,
    flavor: 'Fuel depot at the far edge. Keeper Joss Venn leaves the light on for strays.',
  },
];

/** How many charted sites close the star chart and open the return leg. */
export const CHART_TOTAL = SITES.length;

/** Anomaly outcomes when a rift, garden or comet survey completes. Weights sum to 1. */
export const ANOMALY_TABLE = [
  { kind: 'cache', weight: 0.35, text: 'ANOMALY CACHE — sealed canisters, +40 samples' },
  { kind: 'fuel', weight: 0.3, text: 'FUEL SURGE — the rift vents propellant, +25 fuel' },
  { kind: 'flare', weight: 0.2, text: 'SOLAR FLARE — shielding holds, hull -12' },
  { kind: 'echo', weight: 0.15, text: 'SIGNAL ECHO — Sable sells the recording, +45 credits' },
];

export const PALETTE = {
  backdrop: '#070a18',
  deep: '#0b1030',
  nebulaViolet: '#3b2a6e',
  nebulaTeal: '#123f4a',
  nebulaRose: '#4a1e3f',
  star: '#e8ecff',
  shipHull: '#d8dee9',
  shipTrim: '#ffc46b',
  thrust: '#ff9a3c',
  scanRing: '#7df2e2',
  panel: '#12172e',
  panelEdge: '#2c3560',
  text: '#eef1f5',
  muted: '#9aa3c0',
  gold: '#ffc46b',
  danger: '#ff5d5d',
  good: '#7ddc8a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best chart time is kept between visits (this browser only). */
export const BEST_KEY = 'starfall-survey.best-seconds';
