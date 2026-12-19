import * as THREE from 'three';
import { BiomeArchetype, BiomeConfig } from './types';

export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ARCHETYPES: BiomeArchetype[] = [
  'mycelial_cathedral',
  'chronos_clockwork',
  'astral_kelp_abyss',
  'crystalline_observatory',
];

const ADJECTIVES = [
  'Sector 09',
  'Sector 09A',
  'Sector 09B',
  'Sector 09C',
];

const NOUNS: Record<BiomeArchetype, string[]> = {
  mycelial_cathedral: [
    'Bio-Containment Lab',
    'Sub-Level Vat Wing',
  ],
  chronos_clockwork: [
    'Cyber-Slaughterhouse',
    'Abattoir Processing Bay',
  ],
  astral_kelp_abyss: [
    'Cryo-Autopsy Chamber',
    'Coolant Stasis Wing',
  ],
  crystalline_observatory: [
    'Omega Vat Core',
    'High-Voltage Containment',
  ],
};

interface PalettePreset {
  skyTop: number;
  horizon: number;
  fog: number;
  keyLight: number;
  hemiSky: number;
  hemiGround: number;
  accent: number;
  secondary: number;
  floorTint: number;
  subtitle: string;
}

const BASE_PALETTES: Record<BiomeArchetype, PalettePreset> = {
  mycelial_cathedral: {
    skyTop: 0x0b1620,
    horizon: 0x10222d,
    fog: 0x0d1b24,
    keyLight: 0xe0f2fe,
    hemiSky: 0x7aa2c4,
    hemiGround: 0x16202a,
    accent: 0x22d3ee,
    secondary: 0x22c55e,
    floorTint: 0x1e252e,
    subtitle: 'Bio-Containment Lab · Mutagen Vats & Blast Gates',
  },
  chronos_clockwork: {
    skyTop: 0x0d151d,
    horizon: 0x16232e,
    fog: 0x101c24,
    keyLight: 0xeef6ff,
    hemiSky: 0x7d9cb8,
    hemiGround: 0x171e26,
    accent: 0x38bdf8,
    secondary: 0xf59e0b,
    floorTint: 0x20262f,
    subtitle: 'Cyber-Slaughterhouse · Sub-Floor Conduits & Cover',
  },
  astral_kelp_abyss: {
    skyTop: 0x091622,
    horizon: 0x112736,
    fog: 0x0c1d29,
    keyLight: 0xdbeafe,
    hemiSky: 0x6ea0c8,
    hemiGround: 0x141f2b,
    accent: 0x06b6d4,
    secondary: 0xa855f7,
    floorTint: 0x1b232e,
    subtitle: 'Cryo-Autopsy Wing · Stasis Pods & Coolant Grates',
  },
  crystalline_observatory: {
    skyTop: 0x0c1522,
    horizon: 0x152436,
    fog: 0x0f1b28,
    keyLight: 0xe0f2fe,
    hemiSky: 0x82a6c9,
    hemiGround: 0x181f2a,
    accent: 0x22d3ee,
    secondary: 0xa855f7,
    floorTint: 0x1e2430,
    subtitle: 'Omega Containment Core · Reinforced Reactor Deck',
  },
};

function shiftHexColor(hex: number, hueDelta: number, satDelta = 0): number {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  hsl.h = (hsl.h + hueDelta + 1) % 1;
  hsl.s = THREE.MathUtils.clamp(hsl.s + satDelta, 0.12, 0.92);
  c.setHSL(hsl.h, hsl.s, hsl.l);
  return c.getHex();
}

export function generateBiome(level: number): BiomeConfig {
  const seed = level * 7919 + 424242;
  const rng = createSeededRng(seed);
  const archetype = ARCHETYPES[(level - 1) % ARCHETYPES.length];
  const base = BASE_PALETTES[archetype];

  const cycle = Math.floor((level - 1) / ARCHETYPES.length);
  const hueShift = cycle === 0 ? 0 : (rng() - 0.5) * 0.14;

  const adj = ADJECTIVES[(level - 1) % ADJECTIVES.length];
  const nounList = NOUNS[archetype];
  const noun = nounList[Math.floor(rng() * nounList.length)];

  // Enclosed Sector 09 Mega-Containment Chamber (~280x280 units, 20x floor area)
  const arenaRadius = 140;
  const orbsRequired = Math.min(7 + Math.floor((level - 1) * 0.8), 12);

  return {
    level,
    seed,
    name: `${adj}: ${noun}`,
    subtitle: base.subtitle,
    archetype,
    skyTopHex: base.skyTop,
    horizonHex: base.horizon,
    fogHex: base.fog,
    fogDensity: 0.0024,
    keyLightHex: base.keyLight,
    keyLightIntensity: 2.15,
    hemiSkyHex: base.hemiSky,
    hemiGroundHex: base.hemiGround,
    accentHex: shiftHexColor(base.accent, hueShift),
    secondaryHex: shiftHexColor(base.secondary, hueShift),
    floorTintHex: base.floorTint,
    orbsRequired,
    arenaRadius,
    bloomStrength: 0.34,
  };
}
