import type { MutantArchetype } from './ecosystemBuilder';

export type MutantElement = 'blight' | 'crimson' | 'void' | 'solar';
export type MutantAffix = 'feral' | 'plated' | 'volatile' | 'shifter' | 'twin';
export type MutantStrain = 'stalker' | 'spitter' | 'brute' | 'phantom' | 'reaver';

export interface MutantVariantSpec {
  id: number; // 0..99 (100 distinct variants)
  name: string;
  strain: MutantStrain;
  archetype: MutantArchetype; // base skeletal rig
  affix: MutantAffix;
  element: MutantElement;
  hpMult: number;
  speedMult: number;
  dmgMult: number;
  scaleMult: number;
  kbResist: number;
  accentHex: number;
  volatileBlast: boolean;
  blinkOnHit: boolean;
  enrageLowHp: boolean;
  doubleAction: boolean;
  platedArmor: boolean;
  reaverPounce: boolean;
  splitter: boolean;
  sniperSight: boolean;
  bufferAura: boolean;
  wallCharger: boolean;
  goldenApex: boolean;
}

const STRAIN_CONFIG: {
  strain: MutantStrain;
  label: string;
  archetype: MutantArchetype;
  hpMult: number;
  speedMult: number;
  dmgMult: number;
  scaleMult: number;
  reaverPounce: boolean;
}[] = [
  {
    strain: 'stalker',
    label: 'Stalker',
    archetype: 'stalker',
    hpMult: 1.0,
    speedMult: 1.04,
    dmgMult: 1.0,
    scaleMult: 1.0,
    reaverPounce: false,
  },
  {
    strain: 'spitter',
    label: 'Spitter',
    archetype: 'spitter',
    hpMult: 0.94,
    speedMult: 0.96,
    dmgMult: 0.95,
    scaleMult: 1.02,
    reaverPounce: false,
  },
  {
    strain: 'brute',
    label: 'Brute',
    archetype: 'brute',
    hpMult: 1.38,
    speedMult: 0.88,
    dmgMult: 1.25,
    scaleMult: 1.08,
    reaverPounce: false,
  },
  {
    strain: 'phantom',
    label: 'Phantom',
    archetype: 'phantom',
    hpMult: 1.06,
    speedMult: 1.12,
    dmgMult: 1.12,
    scaleMult: 1.0,
    reaverPounce: false,
  },
  {
    strain: 'reaver',
    label: 'Reaver',
    archetype: 'stalker',
    hpMult: 1.14,
    speedMult: 1.22,
    dmgMult: 1.15,
    scaleMult: 0.94,
    reaverPounce: true,
  },
];

const AFFIX_CONFIG: {
  affix: MutantAffix;
  label: string;
  hpMult: number;
  speedMult: number;
  dmgMult: number;
  kbResist: number;
  volatileBlast: boolean;
  blinkOnHit: boolean;
  enrageLowHp: boolean;
  doubleAction: boolean;
  platedArmor: boolean;
}[] = [
  {
    affix: 'feral',
    label: 'Feral',
    hpMult: 0.95,
    speedMult: 1.18,
    dmgMult: 1.08,
    kbResist: 0.1,
    volatileBlast: false,
    blinkOnHit: false,
    enrageLowHp: true,
    doubleAction: false,
    platedArmor: false,
  },
  {
    affix: 'plated',
    label: 'Plated',
    hpMult: 1.42,
    speedMult: 0.92,
    dmgMult: 1.05,
    kbResist: 0.55,
    volatileBlast: false,
    blinkOnHit: false,
    enrageLowHp: false,
    doubleAction: false,
    platedArmor: true,
  },
  {
    affix: 'volatile',
    label: 'Volatile',
    hpMult: 0.92,
    speedMult: 1.08,
    dmgMult: 1.12,
    kbResist: 0.05,
    volatileBlast: true,
    blinkOnHit: false,
    enrageLowHp: false,
    doubleAction: false,
    platedArmor: false,
  },
  {
    affix: 'shifter',
    label: 'Shifter',
    hpMult: 1.02,
    speedMult: 1.12,
    dmgMult: 1.05,
    kbResist: 0.15,
    volatileBlast: false,
    blinkOnHit: true,
    enrageLowHp: false,
    doubleAction: false,
    platedArmor: false,
  },
  {
    affix: 'twin',
    label: 'Twin-Strike',
    hpMult: 1.1,
    speedMult: 1.04,
    dmgMult: 1.14,
    kbResist: 0.2,
    volatileBlast: false,
    blinkOnHit: false,
    enrageLowHp: false,
    doubleAction: true,
    platedArmor: false,
  },
];

const ELEMENT_CONFIG: {
  element: MutantElement;
  label: string;
  accentHex: number;
  hpMult: number;
  speedMult: number;
  dmgMult: number;
}[] = [
  {
    element: 'blight',
    label: 'Blight',
    accentHex: 0xa3e635,
    hpMult: 1.0,
    speedMult: 1.0,
    dmgMult: 1.0,
  },
  {
    element: 'crimson',
    label: 'Crimson',
    accentHex: 0xf43f5e,
    hpMult: 1.05,
    speedMult: 1.06,
    dmgMult: 1.18,
  },
  {
    element: 'void',
    label: 'Void',
    accentHex: 0xc084fc,
    hpMult: 1.08,
    speedMult: 1.1,
    dmgMult: 1.08,
  },
  {
    element: 'solar',
    label: 'Solar',
    accentHex: 0xfbbf24,
    hpMult: 1.12,
    speedMult: 1.04,
    dmgMult: 1.14,
  },
];

// Build exact 100-variant matrix (5 strains × 5 affixes × 4 elements)
export const MUTANT_VARIANTS: MutantVariantSpec[] = (() => {
  const list: MutantVariantSpec[] = [];
  let id = 0;
  for (const s of STRAIN_CONFIG) {
    for (const a of AFFIX_CONFIG) {
      for (const e of ELEMENT_CONFIG) {
        const isSplitter = s.strain === 'stalker' && a.affix === 'twin';
        const isSniper = s.strain === 'spitter' && (e.element === 'void' || e.element === 'solar');
        const isBuffer = s.strain === 'phantom' && a.affix === 'plated';
        const isWallCharger = s.strain === 'brute' && (a.affix === 'feral' || a.affix === 'volatile');
        list.push({
          id: id++,
          name: `${a.label} ${e.label} ${s.label}`,
          strain: s.strain,
          archetype: s.archetype,
          affix: a.affix,
          element: e.element,
          hpMult: Number((s.hpMult * a.hpMult * e.hpMult).toFixed(2)),
          speedMult: Number((s.speedMult * a.speedMult * e.speedMult).toFixed(2)),
          dmgMult: Number((s.dmgMult * a.dmgMult * e.dmgMult).toFixed(2)),
          scaleMult: s.scaleMult * (a.platedArmor ? 1.08 : s.reaverPounce ? 0.94 : 1.0),
          kbResist: a.kbResist,
          accentHex: e.accentHex,
          volatileBlast: a.volatileBlast,
          blinkOnHit: a.blinkOnHit,
          enrageLowHp: a.enrageLowHp,
          doubleAction: a.doubleAction,
          platedArmor: a.platedArmor,
          reaverPounce: s.reaverPounce,
          splitter: isSplitter,
          sniperSight: isSniper,
          bufferAura: isBuffer,
          wallCharger: isWallCharger,
          goldenApex: false,
        });
      }
    }
  }
  return list;
})();

export function createGoldenApexVariant(base: MutantVariantSpec): MutantVariantSpec {
  return {
    ...base,
    name: `Golden Apex ${base.name}`,
    hpMult: Number((base.hpMult * 1.45).toFixed(2)),
    speedMult: Number((base.speedMult * 1.28).toFixed(2)),
    dmgMult: Number((base.dmgMult * 1.2).toFixed(2)),
    scaleMult: base.scaleMult * 1.12,
    accentHex: 0xfacc15,
    goldenApex: true,
  };
}

export function getMutantVariant(variantId: number): MutantVariantSpec {
  const safeIdx = ((variantId % MUTANT_VARIANTS.length) + MUTANT_VARIANTS.length) % MUTANT_VARIANTS.length;
  return MUTANT_VARIANTS[safeIdx];
}

export function pickVariantForRound(
  round: number,
  rng: () => number
): MutantVariantSpec {
  // Progressively unlock all 100 variants while keeping early rounds fair & varied
  const allowedStrains: MutantStrain[] =
    round === 1
      ? ['stalker', 'reaver']
      : round === 2
      ? ['stalker', 'spitter', 'reaver']
      : round === 3
      ? ['stalker', 'spitter', 'brute', 'reaver']
      : ['stalker', 'spitter', 'brute', 'phantom', 'reaver'];

  const strain = allowedStrains[Math.floor(rng() * allowedStrains.length)];
  const affixMax = round === 1 ? 3 : round === 2 ? 4 : 5;
  const affix = AFFIX_CONFIG[Math.floor(rng() * affixMax)].affix;
  const elemMax = round === 1 ? 2 : round === 2 ? 3 : 4;
  const element = ELEMENT_CONFIG[Math.floor(rng() * elemMax)].element;

  const found = MUTANT_VARIANTS.find(
    (v) => v.strain === strain && v.affix === affix && v.element === element
  );
  return found ?? MUTANT_VARIANTS[Math.floor(rng() * MUTANT_VARIANTS.length)];
}
