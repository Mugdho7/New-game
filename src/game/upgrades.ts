import {
  ActiveUpgradeState,
  SynergyTag,
  UpgradeDef,
  UpgradeRarity,
} from './types';

export const UPGRADE_POOL: UpgradeDef[] = [
  {
    id: 'ricochet_prisms',
    name: 'Ricochet Prisms',
    rarity: 'rare',
    tag: 'ricochet',
    description:
      'Lasers and scatter pellets bounce off arena walls & cover (+2 bounces, +28% damage per bounce).',
    maxStacks: 3,
  },
  {
    id: 'thermal_overdrive',
    name: 'Thermal Overdrive',
    rarity: 'rare',
    tag: 'heat',
    description:
      'Continuous fire builds Beam Heat up to +55% burn damage; dashing vents heat in a blast.',
    maxStacks: 3,
  },
  {
    id: 'orbital_halo',
    name: 'Orbital Halo Lasers',
    rarity: 'epic',
    tag: 'crowd',
    description:
      'Deploys spinning laser blades orbiting your pig that slice and stagger nearby mutants.',
    maxStacks: 3,
  },
  {
    id: 'micro_drone',
    name: 'Micro-Turret Drone',
    rarity: 'epic',
    tag: 'drone',
    description:
      'Summons a hovering companion drone that automatically zaps nearby threats with arc bolts.',
    maxStacks: 3,
  },
  {
    id: 'vampiric_siphon',
    name: 'Vampiric Siphon',
    rarity: 'rare',
    tag: 'siphon',
    description:
      'Every kill siphons +6 Armor and +5 Overshield directly into your tactical suit.',
    maxStacks: 3,
  },
  {
    id: 'laser_echo',
    name: 'Laser Echo Ghost',
    rarity: 'epic',
    tag: 'overdrive',
    description:
      'Fires a delayed ghost echo shot 0.25s after your volley at +45% power per stack.',
    maxStacks: 2,
  },
  {
    id: 'execution_beam',
    name: 'Execution Beam',
    rarity: 'common',
    tag: 'overdrive',
    description:
      'Deals +65% bonus damage to mutants below 35% HP and triggers instant plasma vaporize.',
    maxStacks: 3,
  },
  {
    id: 'split_fan',
    name: 'Split-Shot Fan',
    rarity: 'rare',
    tag: 'crowd',
    description:
      'Adds extra diverging side bolts to Laser and Railgun volleys for rapid crowd clearing.',
    maxStacks: 2,
  },
  {
    id: 'sonic_boom',
    name: 'Sonic Boom Kills',
    rarity: 'common',
    tag: 'crowd',
    description:
      'Enemy kills detonate a kinetic ring that slams adjacent mutants into walls for extra damage.',
    maxStacks: 3,
  },
  {
    id: 'static_charge',
    name: 'Static Charge Boots',
    rarity: 'common',
    tag: 'ricochet',
    description:
      'Sprinting & sliding builds 0-100% static charge discharged as chain-lightning on your next hit.',
    maxStacks: 3,
  },
  {
    id: 'chain_arc_laser',
    name: 'Chain-Lightning Arc',
    rarity: 'rare',
    tag: 'drone',
    description:
      'Every 3rd hit leaps 3D arc lightning to up to 3 nearby mutants and refreshes Shock.',
    maxStacks: 3,
  },
  {
    id: 'blind_spot_crit',
    name: 'Critical Eye-Shot',
    rarity: 'common',
    tag: 'overdrive',
    description:
      'Raises critical headshot multiplier by +0.55x and adds +12% weapon fire-rate.',
    maxStacks: 3,
  },
  {
    id: 'repulsor_blast',
    name: 'Repulsor & Wall Slam',
    rarity: 'common',
    tag: 'crowd',
    description:
      'Boosts knockback +60% and doubles wall-impact crunch damage when slamming mutants.',
    maxStacks: 3,
  },
  {
    id: 'cryo_crack',
    name: 'Sub-Zero Cryo Crack',
    rarity: 'rare',
    tag: 'heat',
    description:
      'Infuses rounds with frost bursts and deals +80% shatter damage to chilled targets.',
    maxStacks: 3,
  },
  {
    id: 'boss_buster',
    name: 'Titan Boss-Buster',
    rarity: 'rare',
    tag: 'overdrive',
    description:
      'Deals +32% bonus damage to Biome Bosses & Elites and builds Boss Stagger 45% faster.',
    maxStacks: 3,
  },
  {
    id: 'second_wind',
    name: 'Second Wind Protocol',
    rarity: 'mythic',
    tag: 'siphon',
    description:
      'Once per run, blocks lethal damage, restores 55% Armor & Shield, and blasts all nearby foes.',
    maxStacks: 1,
  },
  {
    id: 'mega_snout',
    name: 'Mega-Snout Bacon Beam',
    rarity: 'mythic',
    tag: 'overdrive',
    description:
      'Permanent +25% fire rate, +30% beam width & pierce, and +2s longer Overdrive frenzy.',
    maxStacks: 2,
  },
  {
    id: 'pulse_battery',
    name: 'Overclocked Capacitor',
    rarity: 'common',
    tag: 'drone',
    description:
      'Cuts Arc Pulse, Phase Shift, Slide, and Tactical Snort cooldowns by 22% per stack.',
    maxStacks: 3,
  },
  {
    id: 'armor_forged',
    name: 'Titanium Boar Plate',
    rarity: 'common',
    tag: 'siphon',
    description:
      'Increases Max Armor by +25, grants +25 Shield immediately, and trims incoming damage by 10%.',
    maxStacks: 3,
  },
  {
    id: 'gravity_well',
    name: 'Singularity Core',
    rarity: 'epic',
    tag: 'ricochet',
    description:
      'Arc Pulse and Venom bursts pull nearby mutants inward before detonating into clusters.',
    maxStacks: 2,
  },
  {
    id: 'truffle_greed',
    name: 'Golden Truffle Magnet',
    rarity: 'common',
    tag: 'siphon',
    description:
      'Doubles Truffle Coin drops, boosts pickup magnet range, and increases Golden Apex spawns.',
    maxStacks: 3,
  },
  {
    id: 'disco_prism',
    name: 'Disco Kaleidoscope',
    rarity: 'mythic',
    tag: 'ricochet',
    description:
      'Hits refract into multi-color bouncing prism shards that seek nearby mutants and hazards.',
    maxStacks: 1,
  },
];

const RARITY_WEIGHT: Record<UpgradeRarity, number> = {
  common: 44,
  rare: 32,
  epic: 17,
  mythic: 7,
};

export function rollUpgradeDraft(
  active: ActiveUpgradeState[],
  rng: () => number,
  bonusRarityLuck = 0
): UpgradeDef[] {
  const stackMap = new Map<string, number>();
  for (const a of active) {
    stackMap.set(a.id, a.stacks);
  }

  const eligible = UPGRADE_POOL.filter(
    (u) => (stackMap.get(u.id) ?? 0) < u.maxStacks
  );
  if (eligible.length <= 3) return eligible;

  const picked: UpgradeDef[] = [];
  const pool = [...eligible];

  for (let slot = 0; slot < 3 && pool.length > 0; slot++) {
    let totalWeight = 0;
    const weights = pool.map((u) => {
      let w = RARITY_WEIGHT[u.rarity];
      if (u.rarity === 'epic' || u.rarity === 'mythic' || u.rarity === 'rare') {
        w *= 1 + bonusRarityLuck;
      }
      totalWeight += w;
      return w;
    });

    let r = rng() * totalWeight;
    let chosenIdx = 0;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        chosenIdx = i;
        break;
      }
    }
    picked.push(pool[chosenIdx]);
    pool.splice(chosenIdx, 1);
  }

  return picked;
}

export function computeActiveSynergies(
  active: ActiveUpgradeState[]
): { labels: string[]; counts: Record<SynergyTag, number> } {
  const counts: Record<SynergyTag, number> = {
    ricochet: 0,
    heat: 0,
    crowd: 0,
    siphon: 0,
    overdrive: 0,
    drone: 0,
  };
  for (const item of active) {
    const def = UPGRADE_POOL.find((u) => u.id === item.id);
    if (def) {
      counts[def.tag] += item.stacks;
    }
  }
  const labels: string[] = [];
  if (counts.ricochet >= 2) labels.push('Prism Pinball (+20% Bounce DMG)');
  if (counts.heat >= 2) labels.push('Solar Meltdown (+25% Burn & Chill)');
  if (counts.crowd >= 2) labels.push('Crowd Shredder (+25% AoE Radius)');
  if (counts.siphon >= 2) labels.push('Blood Reactor (+5 Armor/Kill)');
  if (counts.overdrive >= 2) labels.push('God-Pig Surge (+20% Crit & Rate)');
  if (counts.drone >= 2) labels.push('Tesla Network (+1 Drone Arc Jump)');
  return { labels, counts };
}
