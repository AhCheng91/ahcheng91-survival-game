// EMBERFALL's tuning ledger: simulation values, composition, materials, and pigments.
export const VIEW = { width: 1280, height: 720, step: 1 / 60, maxFrame: 0.25 };
export const MAP = {
  width: 2440, height: 1800, margin: 40, seed: 1,
  beacon: { x: 1460, y: 850 }, spawn: { x: 1120, y: 1020 },
  pond: { x: 630, y: 1140, rx: 187, ry: 97 },
  trees: 108, rocks: 34, bushes: 32, tufts: 2900, flowers: 290,
  regrow: 40, gatherRadius: 92, pickupRadius: 32, treeChops: 3,
  cameraLerp: 0.12, lookAhead: 26,
};
export const SURVIVOR = {
  speed: 210, sprintSpeed: 360, acceleration: 0.12, radius: 16, scale: 1.28,
  stamina: 100, sprintDrain: 25, staminaRegen: 20,
  rollSpeed: 490, rollTime: 0.4, rollCost: 24, rollCooldown: 0.8,
  hearts: 3, biteInvulnerability: 1.3, hunger: 100, hungerDrain: 0.5,
  starving: 25, starvationPeriod: 13, berryFood: 6, cookedFood: 34,
  actionTime: 0.42, actionCooldown: 0.46, axeReach: 104, spearReach: 135,
  knockback: 88, hitImpulse: 3, walkFrame: 0.12, stride: 25,
  strikeArc: 0.35, recoilTime: 0.6, enemyHitTime: 0.4, strikePush: 24,
  nodeShake: 0.3, treeCollision: 22, wallCollision: 31, beaconCollision: 46, pondPadding: 12,
};
export const SUPPLIES = {
  initial: { wood: 3, stone: 1, berries: 5, axe: 0, spear: 0, torch: 0, meat: 0, cooked: 0, hide: 0 },
  slots: ['wood', 'stone', 'berries', 'axe', 'torch', 'meat'],
  drops: { wood: [2,3], stone: [1,2], berries: 2, meat: 1, hide: 1 },
};
export const CLOCK = {
  light: 70, dark: 50, dusk: 8, dawn: 6, nightsToWin: 4,
  beaconAcceleration: 1.4, beaconFuel: 6,
  phases: {
    day: { darkness: 0.025, wash: 'rgba(255,240,200,0.06)', ambient: 1, mood: 'The heath is waking.' },
    dusk: { darkness: 0.31, wash: 'rgba(255,140,90,0.20)', ambient: 0.66, mood: 'The hollow are listening.' },
    night: { darkness: 0.89, wash: 'rgba(18,24,58,0.62)', ambient: 0.12, mood: 'Stay where the fire can see you.' },
    dawn: { darkness: 0.12, wash: 'rgba(255,200,170,0.16)', ambient: 0.8, mood: 'One more ember. One more dawn.' },
  },
};
export const CREATURE = {
  deerCount: 5, deerSpeed: 66, fleeSpeed: 194, fleeRadius: 200,
  wolfSpeed: 84, wolfLunge: 278, wolfDamage: 1, wolfHealth: 2,
  waveBase: 2, waveGrowth: 2, attackCooldown: 1.6, lungeTime: 0.48,
  circleRadius: 220, structureDamage: 14, attackRadius: 37, retreatSpeed: 195,
  fearFactor: 0.87, spearDamage: 1, torchDamage: 1,
  deerHealth: 2, lungeRange: 190, vanishRange: 900, circleTurn: 0.3,
  circleRim: 1.01, circleDrift: 0.08, structureReach: 28,
};
export const BUILD = {
  campfire: { radius: 28, hp: 110, fuel: 100, light: 244 },
  wall: { radius: 32, hp: 155 },
  torch: { radius: 12, hp: 48, fuel: 60, light: 154 },
  beacon: { radius: 56, hp: 320, fuel: 54, light: 370 },
  placeRange: 220, beaconExclusion: 88, heldLight: 165, lanternLight: 72,
  wallExclusion: 30, clearance: 5, playerClearance: 12,
  repairRange: 160, feedRange: 134, fireInteract: 92,
  refuelThreshold: 45, refuelAmount: 28, throwDistance: 135,
};
export const FX = {
  maxParticles: 460, emberInterval: 0.09, ambientCount: 38,
  shakeDecay: 22, woodCount: 14, berryCount: 9, splinterCount: 20,
};
// Each voice is [frequency, seconds, gain, waveform, end frequency, delay].
export const AUDIO = {
  master: 0.18, wind: 0.09, windFrequency: 340, noiseSeconds: 2,
  crackleInterval: 0.4, crackleJitter: 0.6, crackleDuration: 0.06,
  crackleGain: [0.12,0.32], crackleFrequency: [1800,3200],
  floor: 0.001, attack: 0.015, tail: 0.04, noiseQ: 0.7,
  dawnNotes: [261.63,329.63,392,523.25], dawnDuration: 2.5, dawnGain: 0.16, dawnSpacing: 0.12,
  sounds: {
    chop: { noise: [0.13,0.7,1100], voices: [[170,0.12,0.55,'triangle',65]] },
    pickup: { voices: [[660,0.18,0.2,'sine',880],[990,0.22,0.13,'sine',1100,0.08]] },
    thud: { noise: [0.1,0.35,500], voices: [[120,0.2,0.65,'triangle',42]] },
    growl: { noise: [0.35,0.2,160], voices: [[69,0.45,0.35,'sawtooth',48]] },
    howl: { voices: [[190,1.4,0.22,'sine',330],[194,1.2,0.1,'triangle',337]] },
    feed: { noise: [0.8,0.4,1700], voices: [[240,0.4,0.15,'sine',520]] },
    swing: { noise: [0.09,0.2,1300] },
  },
  aliases: {eat:'pickup',craft:'pickup',hurt:'thud',build:'thud',repair:'dawn',win:'dawn'},
};
export const UI = {
  rail: { x: 431, y: 627, w: 418, h: 79 }, slot: 52, gap: 10,
  firstSlot: 459, slotsY: 639, dial: { x: 1182, y: 91, r: 43 },
  panel: { x: 52, y: 178, w: 492, h: 416, row: 47, rowsTop: 260 },
  bannerTime: 4.5, promptY: 606,
};
export const FONT = { title: "Georgia, 'Times New Roman', serif", ui: "'Trebuchet MS', Verdana, sans-serif" };

// Flat clean pigments. Transparency is explicit here; geometry contains no hidden colours.
export const P = {
  ink: '#241a12', inkSoft: '#40382c', parchment: '#f2e3c4', parchmentShade: '#d6c39a',
  parchmentLight: '#fff3d8', wood: '#4a3020', woodLight: '#725135', woodRim: '#ac8150',
  woodDark: '#322319', rope: '#c8a66b', panelShade: 'rgba(15,19,25,0.36)',
   grass: '#5f8a4b', grassLight: '#7ba85c', grassShade: '#47673c', grassDeep: '#395437',
   heath: '#91aa67', moss: '#648157', mossLight: '#8b9c63', tuft: '#507740',
  dirt: '#c9b58a', dirtLight: '#d9c89c', dirtShade: '#b6a17d', pebble: '#9c9b86',
  pond: '#355f68', pondDeep: '#264e5b', pondRim: '#bac8a3', waterLight: '#91c4bc',
  waterGlint: '#d1e4bf', reed: '#496e48', flower: '#f3de9c', flowerPink: '#d5a6a0',
  trunk: '#5a4030', barkLight: '#886044', barkDark: '#3b3026', cut: '#d8b782',
  pine: '#2f5b3c', pineLight: '#3d7049', pineDeep: '#254a31', pineRim: '#819357',
  pineTip: '#4c7b4a', forest: '#294d39', bush: '#4c7a48', bushLight: '#739252',
  berry: '#c8392f', berryLight: '#ee7d49', berryDark: '#852f2a',
  rock: '#8b8f96', rockLight: '#bcc0bd', rockShade: '#656e7b', rockDark: '#4b5661',
  teal: '#2f6f6b', tealLight: '#3f8d86', tealDark: '#214d50', tealRim: '#79b5a1',
  scarf: '#c1502e', scarfLight: '#e27b46', skin: '#e8c9a4', faceShade: '#b99778',
  boot: '#543c31', bootLight: '#8e6545', metal: '#c7d0c8', metalShade: '#7e9694',
  flame: '#ffce6a', flameOrange: '#ff9440', flameRed: '#e8542a', flameCore: '#fff3b1',
  glow: 'rgba(255,158,54,0.36)', glowSoft: 'rgba(255,157,62,0.15)', clear: 'rgba(0,0,0,0)',
  shadow: 'rgba(24,35,35,0.19)', shadowHard: 'rgba(24,29,28,0.29)',
  night: '#1b2136', nightDeep: '#111627', duskGround: '#6d6a4e', pink: '#e9aa8f',
   wolf: '#1b1f2c', wolfShade: '#111725', wolfLight: '#2b3147', wolfMane: '#c8bfa8', wolfRim: '#9fb4d8',
   eyes: '#b6ff6a', eyeGlow: 'rgba(182,255,106,0.40)', deer: '#b98b57', deerLight: '#dfbb86',
  deerShade: '#8d6749', bone: '#e0d7b7', meat: '#bd6350', hide: '#bb8c58',
  heart: '#ce6349', heartLight: '#ed9572', heartEmpty: '#554535',
  hunger: '#bb954b', hungerLight: '#dfbc6b', success: '#64804a', danger: '#b94e3e',
  redEdge: 'rgba(147,36,36,0.36)', white: '#ffffff', black: '#000000',
  titleShade: 'rgba(16,24,34,0.65)', titleVeil: 'rgba(16,24,34,0.25)',
   lightHole: 'rgba(0,0,0,1)', lightFeather: 'rgba(0,0,0,0.75)', moon: '#e1e4c9', ash: '#c9d0d2',
};

// Recipes and their costs are balanced together with regrowth and night length.
export const RECIPES = [
  { id: 'axe', name: 'Woodcutter’s axe', short: 'Axe', cost: { wood: 3, stone: 1 }, kind: 'tool', note: 'Three good swings fell a tree.' },
  { id: 'spear', name: 'Stone-tipped spear', short: 'Spear', cost: { wood: 2, stone: 2 }, kind: 'tool', note: 'Keep the hollow at arm’s length.' },
  { id: 'torch', name: 'Waxed torch', short: 'Torch', cost: { wood: 1, berries: 1 }, kind: 'tool', note: 'Berry wax. A little borrowed sun.' },
  { id: 'campfire', name: 'Campfire', short: 'Campfire', cost: { wood: 4, stone: 4 }, kind: 'build', note: 'A circle the dark cannot cross.' },
  { id: 'wall', name: 'Palisade', short: 'Palisade', cost: { wood: 3, stone: 2 }, kind: 'build', note: 'Three stakes between you and them.' },
  { id: 'beacon', name: 'Mend the beacon', short: 'Beacon', cost: { wood: 12, stone: 10 }, kind: 'repair', note: 'Bring six wood each night to feed its heart.' },
];
