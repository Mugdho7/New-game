import {
  BeamColorId,
  BossTrophyRecord,
  MetaProgressState,
  MetaUpgradeId,
} from './types';

const META_STORAGE_KEY = 'oneiria_iron_boar_meta_v1';

export interface BeamPaletteSpec {
  id: BeamColorId;
  label: string;
  primaryHex: number;
  coreHex: number;
  cssColor: string;
}

export const BEAM_PALETTES: Record<BeamColorId, BeamPaletteSpec> = {
  cyan: {
    id: 'cyan',
    label: 'Cyber Cyan',
    primaryHex: 0x22d3ee,
    coreHex: 0xffffff,
    cssColor: '#22d3ee',
  },
  crimson: {
    id: 'crimson',
    label: 'Ruby Crimson',
    primaryHex: 0xf43f5e,
    coreHex: 0xffe4e6,
    cssColor: '#f43f5e',
  },
  acid: {
    id: 'acid',
    label: 'Acid Plasma',
    primaryHex: 0x4ade80,
    coreHex: 0xecfccb,
    cssColor: '#4ade80',
  },
  violet: {
    id: 'violet',
    label: 'Void Violet',
    primaryHex: 0xc084fc,
    coreHex: 0xfaf5ff,
    cssColor: '#c084fc',
  },
  solar: {
    id: 'solar',
    label: 'Solar Gold',
    primaryHex: 0xfbbf24,
    coreHex: 0xfef9c3,
    cssColor: '#fbbf24',
  },
  prism: {
    id: 'prism',
    label: 'Disco Prism',
    primaryHex: 0x38bdf8,
    coreHex: 0xffffff,
    cssColor: '#e879f9',
  },
};

export interface MetaUpgradeSpec {
  id: MetaUpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  bonusLabel: (lv: number) => string;
}

export const META_UPGRADE_SPECS: MetaUpgradeSpec[] = [
  {
    id: 'armor_plating',
    name: 'Reinforced Boar Plating',
    description: 'Increases starting & max Armor HP by +15 per rank.',
    maxLevel: 5,
    baseCost: 45,
    costStep: 35,
    bonusLabel: (lv) => `+${lv * 15} Max Armor`,
  },
  {
    id: 'laser_caliber',
    name: 'Optic Laser Caliber',
    description: 'Boosts all weapon base damage by +8% per rank.',
    maxLevel: 5,
    baseCost: 55,
    costStep: 45,
    bonusLabel: (lv) => `+${lv * 8}% Damage`,
  },
  {
    id: 'start_shield',
    name: 'Aegis Capacitor',
    description: 'Start every round with +15 additional Overshield.',
    maxLevel: 4,
    baseCost: 50,
    costStep: 40,
    bonusLabel: (lv) => `+${lv * 15} Shield`,
  },
  {
    id: 'boar_agility',
    name: 'Thruster Hoof Servos',
    description: 'Increases movement speed & air jump control by +5% per rank.',
    maxLevel: 5,
    baseCost: 40,
    costStep: 35,
    bonusLabel: (lv) => `+${lv * 5}% Agility`,
  },
  {
    id: 'pulse_haste',
    name: 'Cooldown Overclock',
    description: 'Reduces Arc Pulse, Phase, Slide, and Snort cooldowns by 7% per rank.',
    maxLevel: 5,
    baseCost: 50,
    costStep: 40,
    bonusLabel: (lv) => `-${lv * 7}% Cooldown`,
  },
  {
    id: 'truffle_luck',
    name: 'Golden Truffle Nose',
    description: 'Boosts Truffle Coin gains and rare upgrade odds by +12% per rank.',
    maxLevel: 5,
    baseCost: 45,
    costStep: 40,
    bonusLabel: (lv) => `+${lv * 12}% Coins & Luck`,
  },
];

export function defaultMetaProgress(): MetaProgressState {
  return {
    coins: 0,
    bestScore: 0,
    bestRound: 1,
    totalKills: 0,
    totalBossKills: 0,
    totalBankKills: 0,
    totalHazardKills: 0,
    goldenKills: 0,
    upgrades: {
      armor_plating: 0,
      laser_caliber: 0,
      start_shield: 0,
      boar_agility: 0,
      truffle_luck: 0,
      pulse_haste: 0,
    },
    discoveredVariants: [],
    bossTrophies: {},
    achievements: [],
  };
}

export function loadMetaProgress(): MetaProgressState {
  try {
    const raw = window.localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return defaultMetaProgress();
    const parsed = JSON.parse(raw) as Partial<MetaProgressState>;
    const def = defaultMetaProgress();
    return {
      coins: Math.max(0, Number(parsed.coins ?? 0)),
      bestScore: Math.max(0, Number(parsed.bestScore ?? 0)),
      bestRound: Math.max(1, Number(parsed.bestRound ?? 1)),
      totalKills: Math.max(0, Number(parsed.totalKills ?? 0)),
      totalBossKills: Math.max(0, Number(parsed.totalBossKills ?? 0)),
      totalBankKills: Math.max(0, Number(parsed.totalBankKills ?? 0)),
      totalHazardKills: Math.max(0, Number(parsed.totalHazardKills ?? 0)),
      goldenKills: Math.max(0, Number(parsed.goldenKills ?? 0)),
      upgrades: {
        ...def.upgrades,
        ...(parsed.upgrades ?? {}),
      },
      discoveredVariants: Array.isArray(parsed.discoveredVariants)
        ? parsed.discoveredVariants
        : [],
      bossTrophies: (parsed.bossTrophies as Record<number, BossTrophyRecord>) ?? {},
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
    };
  } catch {
    return defaultMetaProgress();
  }
}

export function saveMetaProgress(meta: MetaProgressState): void {
  try {
    window.localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota restrictions
  }
}

export function getMetaUpgradeCost(spec: MetaUpgradeSpec, currentLv: number): number {
  return spec.baseCost + currentLv * spec.costStep;
}

export function getPlayerRankTitle(meta: MetaProgressState): string {
  const score = meta.bestRound * 10 + meta.totalBossKills * 25 + Math.floor(meta.totalKills / 15);
  if (score >= 300) return 'Omega Boar Supreme';
  if (score >= 180) return 'Prism Boss Slayer';
  if (score >= 100) return 'Ricochet Baron';
  if (score >= 45) return 'Laser Swine Veteran';
  if (score >= 15) return 'Arena Commando';
  return 'Rookie Snout';
}

export const ACHIEVEMENT_LABELS: { id: string; name: string; desc: string }[] = [
  { id: 'first_blood', name: 'First Bacon', desc: 'Eliminate your first 10 mutant humans.' },
  { id: 'boss_slayer', name: 'Meat-Grinder Down', desc: 'Defeat your first 5th-Round Boss.' },
  { id: 'bank_master', name: 'Bank Shot Master', desc: 'Score 5 Ricochet Bank Kills.' },
  { id: 'trap_genius', name: 'Hazard Tactician', desc: 'Get 10 kills using arena hazards.' },
  { id: 'golden_hunter', name: 'Golden Snout', desc: 'Catch and eliminate a Golden Apex mutant.' },
  { id: 'untouchable', name: 'Untouchable Boar', desc: 'Defeat any Boss without taking damage.' },
];
