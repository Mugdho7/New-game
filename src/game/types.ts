export type GamePhase = 'title' | 'playing' | 'draft' | 'paused' | 'gameover';

export type GameMode = 'classic' | 'boss_rush' | 'chaos_ricochet';

export type WeaponMode = 'laser' | 'venom' | 'scatter' | 'rail';

export type BeamColorId =
  | 'cyan'
  | 'crimson'
  | 'acid'
  | 'violet'
  | 'solar'
  | 'prism';

export type UpgradeRarity = 'common' | 'rare' | 'epic' | 'mythic';

export type SynergyTag =
  | 'ricochet'
  | 'heat'
  | 'crowd'
  | 'siphon'
  | 'overdrive'
  | 'drone';

export interface UpgradeDef {
  id: string;
  name: string;
  rarity: UpgradeRarity;
  tag: SynergyTag;
  description: string;
  maxStacks: number;
}

export interface ActiveUpgradeState {
  id: string;
  stacks: number;
}

export type BiomeArchetype =
  | 'mycelial_cathedral'
  | 'chronos_clockwork'
  | 'astral_kelp_abyss'
  | 'crystalline_observatory';

export interface BiomeConfig {
  level: number;
  seed: number;
  name: string;
  subtitle: string;
  archetype: BiomeArchetype;
  skyTopHex: number;
  horizonHex: number;
  fogHex: number;
  fogDensity: number;
  keyLightHex: number;
  keyLightIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  accentHex: number;
  secondaryHex: number;
  floorTintHex: number;
  orbsRequired: number;
  arenaRadius: number;
  bloomStrength: number;
}

export type MutatorId =
  | 'lunar_buoyancy'
  | 'chronos_overdrive'
  | 'zenith_inversion'
  | 'attractor_singularity'
  | 'oneiric_drift'
  | 'viscous_dilation';

export interface PhysicsMutator {
  id: MutatorId;
  name: string;
  summary: string;
  accentColor: string;
  speedMult: number;
  turnMult: number;
  gravity: number;
  jumpImpulse: number;
  lateralDrift: number;
  magnetRadius: number;
  ecosystemTimeScale: number;
  cameraRollOffset: number;
  fovOffset: number;
  invertedVertical: boolean;
}

export type InteractiveHazardKind =
  | 'shock_node'
  | 'unstable_plate'
  | 'cryo_vent'
  | 'plasma_pod';

export type WeaponLevels = Record<WeaponMode, number>;

export interface RadarBlip {
  dx: number;
  dz: number;
  kind:
    | 'orb'
    | 'hazard'
    | 'portal'
    | 'boss'
    | 'enemy'
    | 'brute'
    | 'phantom'
    | 'golden'
    | 'pickup'
    | 'jumppad'
    | 'healpad'
    | 'shock_node'
    | 'unstable_plate'
    | 'cryo_vent'
    | 'plasma_pod';
  radius?: number;
}

export interface BossSnapshot {
  tier: number;
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  stagger: number;
  maxStagger: number;
  staggeredLeft: number;
  enraged: boolean;
  phase: 1 | 2 | 3;
  shielded: boolean;
  poisonTicksLeft: number;
  modifierTag: string;
}

export interface EffectivePhysicsState {
  gravity: number;
  speedMult: number;
  turnMult: number;
  ecosystemTimeScale: number;
  lateralDrift: number;
  magnetRadius: number;
}

export interface PhysicsTelemetrySample {
  t: number;
  mutatorId: MutatorId;
  mutatorName: string;
  accentColor: string;
  gravity: number;
  speedMult: number;
  ecosystemTimeScale: number;
  lateralDrift: number;
  magnetRadius: number;
  isShift?: boolean;
}

export interface FloatingDamageEvent {
  id: number;
  value: number;
  isCrit: boolean;
  label?: string;
  screenX: number; // 0..100%
  screenY: number; // 0..100%
  color: string;
}

export interface HudSnapshot {
  mode: GameMode;
  score: number;
  coinsEarned: number;
  totalCoins: number;
  armorHp: number;
  maxArmorHp: number;
  shieldHp: number;
  maxShieldHp: number;
  level: number;
  round: number;
  enemiesAlive: number;
  enemiesTotal: number;
  mutantsEliminated: number;
  isBossLevel: boolean;
  biomeName: string;
  biomeSubtitle: string;
  waveEventName: string;
  orbsCollected: number;
  orbsRequired: number;
  portalActive: boolean;
  boss: BossSnapshot | null;
  mutator: PhysicsMutator;
  mutatorTimeLeft: number;
  effectivePhysics: EffectivePhysicsState;
  physicsHistory: PhysicsTelemetrySample[];
  stamina: number;
  beamHeat: number;
  staticCharge: number;
  phaseCooldown: number;
  phaseActive: boolean;
  phaseDurationLeft: number;
  altFireCooldown: number;
  altFireMaxCooldown: number;
  slideCooldown: number;
  snortCooldown: number;
  weaponMode: WeaponMode;
  weaponCooldown: number;
  weaponLevels: WeaponLevels;
  speedKmh: number;
  isAirborne: boolean;
  airDashReady: boolean;
  playerX: number;
  playerZ: number;
  playerHeading: number;
  arenaRadius: number;
  radarBlips: RadarBlip[];
  combo: number;
  comboTimer: number;
  hitmarkerActive: boolean;
  critHitActive: boolean;
  killHitActive: boolean;
  overdriveLeft: number;
  cryoLeft: number;
  damageFlash: number;
  damageDirAngle: number;
  recoilBloom: number;
  roundClearPending: boolean;
  targetVariantName: string;
  targetHpPct: number;
  targetKind: 'enemy' | 'hazard' | '';
  calloutLabel: string;
  calloutColor: string;
  hazardKills: number;
  hazardTriggers: number;
  bankKills: number;
  levelsUntilBoss: number;
  physicsShiftsSurvived: number;
  peakCombo: number;
  bossesDefeated: number;
  activeUpgrades: ActiveUpgradeState[];
  activeSynergies: string[];
  draftChoices: UpgradeDef[];
  draftRerollCost: number;
  floatingNumbers: FloatingDamageEvent[];
  crashReason: string;
  defeatTip: string;
}

export interface ControlInputState {
  joyX: number;
  joyY: number;
  boost: boolean;
  coilBrake: boolean;
  leapQueued: boolean;
  phaseQueued: boolean;
  altFireQueued: boolean;
  slamQueued: boolean;
  snortQueued: boolean;
  shootHeld: boolean;
  shootQueued: boolean;
  weaponMode: WeaponMode;
  lookDeltaX: number;
  lookDeltaY: number;
}

export type ControlAction =
  | 'moveForward'
  | 'moveBackward'
  | 'moveLeft'
  | 'moveRight'
  | 'sprint'
  | 'jump'
  | 'phase'
  | 'fire'
  | 'swapWeapon';

export type KeyBindings = Record<ControlAction, string>;

export type SprintMode = 'hold' | 'toggle';
export type TouchControlsMode = 'auto' | 'always' | 'hidden';

export interface GameSettings {
  sensitivity: number;
  verticalSensRatio: number;
  touchSensitivity: number;
  invertY: boolean;
  lookSmoothing: number;
  fov: number;
  pointerLock: boolean;
  sprintMode: SprintMode;
  touchControls: TouchControlsMode;
  screenShake: number;
  aimAssist: boolean;
  showDamageNumbers: boolean;
  crtFilter: boolean;
  beamColor: BeamColorId;
  keyBindings: KeyBindings;
}

export type MetaUpgradeId =
  | 'armor_plating'
  | 'laser_caliber'
  | 'start_shield'
  | 'boar_agility'
  | 'truffle_luck'
  | 'pulse_haste';

export interface BossTrophyRecord {
  tier: number;
  name: string;
  kills: number;
  fastestSec: number | null;
  noHitClears: number;
}

export interface MetaProgressState {
  coins: number;
  bestScore: number;
  bestRound: number;
  totalKills: number;
  totalBossKills: number;
  totalBankKills: number;
  totalHazardKills: number;
  goldenKills: number;
  upgrades: Record<MetaUpgradeId, number>;
  discoveredVariants: number[];
  bossTrophies: Record<number, BossTrophyRecord>;
  achievements: string[];
}
