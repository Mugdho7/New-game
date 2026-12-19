import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DreamAudioEngine } from './audio';
import { createSeededRng, generateBiome } from './biomes';
import {
  BossEntityInstance,
  BuiltEcosystem,
  FirstPersonPigGunsRig,
  HumanoidPigRig,
  InteractiveHazardInstance,
  MicroDroneRig,
  MutantAssetCache,
  MutantHumanInstance,
  OrbitalHaloRig,
  buildEcosystem,
  createBossEntity,
  createFirstPersonPigGunsRig,
  createHumanoidPigRig,
  createMicroDroneRig,
  createMutantAssetCache,
  createMutantHuman,
  createOrbitalHaloRig,
  findSafeOrbPosition,
} from './ecosystemBuilder';
import {
  BEAM_PALETTES,
  loadMetaProgress,
  saveMetaProgress,
} from './meta';
import { pickRandomMutator } from './physicsMutators';
import { loadSettings } from './settings';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  ActiveUpgradeState,
  BeamColorId,
  BiomeConfig,
  ControlInputState,
  EffectivePhysicsState,
  FloatingDamageEvent,
  GameMode,
  GamePhase,
  GameSettings,
  HudSnapshot,
  MetaProgressState,
  PhysicsMutator,
  PhysicsTelemetrySample,
  RadarBlip,
  UpgradeDef,
  WeaponLevels,
  WeaponMode,
} from './types';
import { computeActiveSynergies, rollUpgradeDraft } from './upgrades';
import {
  MUTANT_VARIANTS,
  MutantVariantSpec,
  createGoldenApexVariant,
  pickVariantForRound,
} from './variants';

interface PlayerProjectile {
  active: boolean;
  mesh: THREE.Group;
  kind: WeaponMode;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  pierceLeft: number;
  bouncesLeft: number;
  maxBounces: number;
  bounceCount: number;
  isEcho: boolean;
  isDisco: boolean;
  lastHitId: number;
}

interface EchoShotSlot {
  active: boolean;
  delay: number;
  mode: WeaponMode;
  dirX: number;
  dirY: number;
  dirZ: number;
}

interface FloatingDamageSlot {
  active: boolean;
  id: number;
  value: number;
  isCrit: boolean;
  label: string;
  worldX: number;
  worldY: number;
  worldZ: number;
  life: number;
  maxLife: number;
  color: string;
}

interface BossProjectile {
  active: boolean;
  mesh: THREE.Mesh;
  vx: number;
  vz: number;
  life: number;
}

interface BossShockwave {
  active: boolean;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  x: number;
  z: number;
  radius: number;
  maxRadius: number;
  speed: number;
  hitPlayer: boolean;
}

interface MeteorStrike {
  active: boolean;
  x: number;
  z: number;
  timer: number;
  maxTimer: number;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  spearMesh: THREE.Mesh;
}

interface BurstEffect {
  active: boolean;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  expandSpeed: number;
}

interface ShockwaveRingFX {
  active: boolean;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  maxScale: number;
}

type CombatDropKind = 'med' | 'overdrive' | 'surge' | 'cryo' | 'shield';

interface CombatDrop {
  active: boolean;
  kind: CombatDropKind;
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  x: number;
  z: number;
  phase: number;
  life: number;
}

interface AcidPool {
  active: boolean;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  x: number;
  z: number;
  radius: number;
  life: number;
  maxLife: number;
  tickTimer: number;
}

interface DebrisShard {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  ax: number;
  ay: number;
  rx: number;
  ry: number;
  scale: number;
  life: number;
  maxLife: number;
}

interface LightningBeamFX {
  active: boolean;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  thickness: number;
}

export class SnakeEngine {
  private container: HTMLElement;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  // Calibrated 3-Point + Sky/Ground + Serpent Aura Lighting Rig
  private ambientLight: THREE.AmbientLight;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private snakeAuraLight: THREE.PointLight;
  private muzzleLight: THREE.PointLight;

  private floorOverlay: THREE.Mesh;
  private playerShadowMesh: THREE.Mesh;
  private textures: ProceduralTextureSet;
  private mutantAssets: MutantAssetCache;
  private envRT: THREE.WebGLRenderTarget;
  private resizeObserver: ResizeObserver | null = null;

  private audio = new DreamAudioEngine();

  private ecosystem: BuiltEcosystem | null = null;
  private biome: BiomeConfig = generateBiome(1);
  private rng = createSeededRng(1);
  private readonly _octRes = { hit: false, x: 0, z: 0, nx: 0, nz: 0 };

  // 3D Humanoid Pig Commando (Title Showcase) & 1st-Person Twin Laser Guns Rig (Gameplay)
  private playerGroup = new THREE.Group();
  private pigRig: HumanoidPigRig | null = null;
  private fpsRig: FirstPersonPigGunsRig | null = null;
  private playerPos = new THREE.Vector3(0, 1.45, 0);
  private velX = 0;
  private velZ = 0;
  private verticalVel = 0;
  private airDashUsed = false;
  private playerHeading = 0; // radians, 0 = -Z
  private targetHeading = 0;
  private walkPhase = 0;
  private leftRecoil = 0;
  private rightRecoil = 0;
  private leftRecoilVel = 0;
  private rightRecoilVel = 0;
  private camRecoilPitch = 0;
  private weaponSwapTimer = 0;
  private wasAirborne = false;
  private landingSpring = 0;
  private landingVel = 0;
  private sprintBlend = 0;
  private gunSwayX = 0;
  private gunSwayY = 0;
  private coilSpin = 0;
  private recoilBloom = 0;
  private muzzleFlashTimer = 0;
  private venomBarrelToggle: -1 | 1 = 1;
  private currentSpeed = 0;
  private lookPitchOffset = 0;
  private targetPitch = 0;
  private strafeRoll = 0;
  private playerInvulnTimer = 0;
  private sprintToggled = false;
  private inputSuspended = false;
  private settings: GameSettings = loadSettings();

  // Pre-Allocated Zero-GC Object Pools for Combat & VFX
  private laserPool: PlayerProjectile[] = [];
  private venomPool: PlayerProjectile[] = [];
  private scatterPool: PlayerProjectile[] = [];
  private railPool: PlayerProjectile[] = [];
  private bossOrbPool: BossProjectile[] = [];
  private mutantBioPool: BossProjectile[] = [];
  private bossShockwavePool: BossShockwave[] = [];
  private meteorPool: MeteorStrike[] = [];
  private burstPool: BurstEffect[] = [];
  private ringWavePool: ShockwaveRingFX[] = [];
  private lightningPool: LightningBeamFX[] = [];
  private dropPool: CombatDrop[] = [];
  private acidPool: AcidPool[] = [];
  private debrisSlots: DebrisShard[] = [];
  private debrisInstancedMesh!: THREE.InstancedMesh;
  private debrisMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.35,
    metalness: 0.4,
  });
  private mutants: MutantHumanInstance[] = [];
  private weaponCooldown = 0;
  private altFireCooldown = 0;
  private readonly altFireMaxCooldown = 4.5;
  private slideCooldown = 0;
  private slideTimer = 0;
  private groundSlamPending = false;
  private slamStartY = 1.45;
  private weaponXp: WeaponLevels = { laser: 0, venom: 0, scatter: 0, rail: 0 };
  private weaponLevels: WeaponLevels = { laser: 1, venom: 1, scatter: 1, rail: 1 };
  private hazardKills = 0;
  private hazardTriggers = 0;
  private calloutLabel = '';
  private calloutColor = '#38bdf8';
  private calloutTimer = 0;
  private overdriveTimer = 0;
  private cryoTimer = 0;
  private rapidKillCount = 0;
  private rapidKillTimer = 0;
  private targetVariantName = '';
  private targetHpPct = 0;
  private targetKind: 'enemy' | 'hazard' | '' = '';
  private combo = 1;
  private comboTimer = 0;
  private hitmarkerTimer = 0;
  private critHitTimer = 0;
  private killHitTimer = 0;
  private damageFlashTimer = 0;
  private damageDirAngle = 0;
  private shakeAmount = 0;

  // Roguelike Upgrades, Companions, Meta & New Combat Mechanics
  private gameMode: GameMode = 'classic';
  private meta: MetaProgressState = loadMetaProgress();
  private orbitalRig!: OrbitalHaloRig;
  private droneRig!: MicroDroneRig;
  private activeUpgrades = new Map<string, number>();
  private activeUpgradeList: ActiveUpgradeState[] = [];
  private activeSynergies: string[] = [];
  private draftChoices: UpgradeDef[] = [];
  private draftRerollCost = 30;
  private coinsEarned = 0;
  private bankKills = 0;
  private waveEventName = '';
  private beamHeat = 0;
  private staticCharge = 0;
  private snortCooldown = 0;
  private hitstopTimer = 0;
  private bossFightElapsed = 0;
  private bossDamagedThisFight = false;
  private secondWindUsed = false;
  private droneTimer = 0;
  private orbitalHitTimer = 0;
  private shotHitCounter = 0;
  private prismHue = 0;
  private nextFloatingId = 1;
  private defeatTip = '';
  private echoQueue: EchoShotSlot[] = [];
  private floatingPool: FloatingDamageSlot[] = [];
  private readonly _projVec3 = new THREE.Vector3();

  // Shared projectile/FX geometries & materials
  private readonly laserGeo = new THREE.CylinderGeometry(0.11, 0.11, 3.4, 8);
  private readonly laserMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  private readonly laserCoreGeo = new THREE.CylinderGeometry(0.042, 0.042, 3.2, 8);
  private readonly laserCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  private readonly scatterGeo = new THREE.CylinderGeometry(0.14, 0.06, 2.2, 8);
  private readonly scatterMat = new THREE.MeshBasicMaterial({
    color: 0xfb923c,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  private readonly railGeo = new THREE.CylinderGeometry(0.14, 0.14, 9.5, 8);
  private readonly railMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  private readonly venomGeo = new THREE.SphereGeometry(0.42, 12, 8);
  private readonly venomMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x22c55e,
    emissiveIntensity: 2.1,
    roughness: 0.18,
  });
  private readonly venomRingGeo = new THREE.TorusGeometry(0.6, 0.06, 6, 16);
  private readonly bossOrbGeo = new THREE.SphereGeometry(0.65, 12, 8);
  private readonly bossOrbMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xf43f5e,
    emissiveIntensity: 1.25,
    roughness: 0.22,
  });
  private readonly mutantBioGeo = new THREE.SphereGeometry(0.32, 10, 8);
  private readonly mutantBioMat = new THREE.MeshStandardMaterial({
    color: 0xa3e635,
    emissive: 0x65a30d,
    emissiveIntensity: 1.65,
    roughness: 0.2,
  });
  private readonly meteorRingGeo = new THREE.RingGeometry(3.2, 3.85, 28);
  private readonly meteorSpearGeo = new THREE.ConeGeometry(0.85, 6.5, 8);
  private readonly meteorSpearMat = new THREE.MeshBasicMaterial({
    color: 0xfb7185,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  private readonly acidGeo = new THREE.CircleGeometry(3.5, 22);
  private readonly debrisGeo = new THREE.TetrahedronGeometry(0.42, 0);
  private readonly burstGeo = new THREE.SphereGeometry(0.45, 10, 8);
  private readonly ringWaveGeo = new THREE.RingGeometry(0.55, 0.95, 24);
  private readonly shockwaveGeo = new THREE.TorusGeometry(1, 0.24, 8, 32);
  private readonly lightningGeo = new THREE.CylinderGeometry(0.11, 0.11, 1, 6);
  private readonly dropCoreGeo = new THREE.OctahedronGeometry(0.56, 0);
  private readonly dropRingGeo = new THREE.TorusGeometry(0.84, 0.06, 8, 20);
  private readonly dropMedMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.8,
    roughness: 0.18,
  });
  private readonly dropOverdriveMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.0,
    roughness: 0.16,
  });
  private readonly dropSurgeMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.9,
    roughness: 0.18,
  });
  private readonly dropCryoMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 2.1,
    roughness: 0.16,
  });
  private readonly dropShieldMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0xa855f7,
    emissiveIntensity: 2.0,
    roughness: 0.16,
  });

  // Round & Boss State
  private round = 1;
  private enemiesTotalInRound = 0;
  private mutantsEliminated = 0;
  private roundTransitionTimer = 0;
  private nextMutantId = 1;
  private isBossLevel = false;
  private boss: BossEntityInstance | null = null;
  private bossAttackTimer = 2.0;
  private bossOrbitAngle = 0;
  private bossSpiralAngle = 0;
  private bossAttackCounter = 0;
  private bossSummonTimer = 8.5;
  private bossDoubleTapTimer = 0;
  private bossesDefeated = 0;

  // Game state
  private phase: GamePhase = 'title';
  private score = 0;
  private armorHp = 100;
  private maxArmorHp = 100;
  private shieldHp = 0;
  private maxShieldHp = 60;
  private peakCombo = 1;
  private orbsCollected = 0;
  private stamina = 100;
  private phaseActive = false;
  private phaseDurationLeft = 0;
  private phaseCooldown = 0;
  private mutator: PhysicsMutator = pickRandomMutator();
  private mutatorTimeLeft = 60.0;
  private physicsShiftsSurvived = 0;
  private effectivePhysics: EffectivePhysicsState = {
    gravity: 24,
    speedMult: 1,
    turnMult: 1,
    ecosystemTimeScale: 1,
    lateralDrift: 0,
    magnetRadius: 6.0,
  };
  private physicsHistory: PhysicsTelemetrySample[] = [];
  private crashReason = '';

  // Inputs
  public input: ControlInputState = {
    joyX: 0,
    joyY: 0,
    boost: false,
    coilBrake: false,
    leapQueued: false,
    phaseQueued: false,
    altFireQueued: false,
    slamQueued: false,
    snortQueued: false,
    shootHeld: false,
    shootQueued: false,
    weaponMode: 'laser',
    lookDeltaX: 0,
    lookDeltaY: 0,
  };
  private keys = new Set<string>();

  // Loop & callbacks
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private hudTimer = 0;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onPhaseChange: (phase: GamePhase, snapshot: HudSnapshot) => void;
  private onEventBanner: (title: string, detail: string, accent: string) => void;

  // Scratch helpers (Zero GC)
  private readonly _vec3A = new THREE.Vector3();
  private readonly _vec3B = new THREE.Vector3();
  private readonly _lookTarget = new THREE.Vector3();
  private readonly _fogColor = new THREE.Color();
  private readonly _scratchColor = new THREE.Color();
  private readonly _debrisDummy = new THREE.Object3D();

  constructor(
    container: HTMLElement,
    callbacks: {
      onHudUpdate: (snapshot: HudSnapshot) => void;
      onPhaseChange: (phase: GamePhase, snapshot: HudSnapshot) => void;
      onEventBanner: (title: string, detail: string, accent: string) => void;
    }
  ) {
    this.container = container;
    this.onHudUpdate = callbacks.onHudUpdate;
    this.onPhaseChange = callbacks.onPhaseChange;
    this.onEventBanner = callbacks.onEventBanner;

    this.laserGeo.rotateX(Math.PI / 2);
    this.laserCoreGeo.rotateX(Math.PI / 2);
    this.scatterGeo.rotateX(Math.PI / 2);
    this.railGeo.rotateX(Math.PI / 2);
    this.meteorRingGeo.rotateX(-Math.PI / 2);
    this.meteorSpearGeo.rotateX(Math.PI);
    this.acidGeo.rotateX(-Math.PI / 2);
    this.ringWaveGeo.rotateX(-Math.PI / 2);
    this.shockwaveGeo.rotateX(Math.PI / 2);
    this.lightningGeo.rotateX(Math.PI / 2);
    this.lightningGeo.translate(0, 0, 0.5);

    // 1. Detect software WebGL cleanly
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    // 2. Configure WebGLRenderer
    const initW = container.clientWidth || window.innerWidth || 1280;
    const initH = container.clientHeight || window.innerHeight || 720;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    // Cap at 1.35x for ultra-smooth locked 90+ FPS fillrate on Retina/4K displays
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.35)
    );
    this.renderer.setSize(initW, initH);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // 3. Scene, Camera & Subtle PMREM IBL Environment
    this.scene = new THREE.Scene();
    this.scene.environmentIntensity = 0.36;
    this.scene.fog = new THREE.FogExp2(this.biome.fogHex, this.biome.fogDensity);
    this.scene.background = new THREE.Color(this.biome.fogHex);
    this.camera = new THREE.PerspectiveCamera(
      72,
      initW / Math.max(1, initH),
      0.08,
      750
    );
    this.scene.add(this.camera);

    this.fpsRig = createFirstPersonPigGunsRig();
    this.fpsRig.group.visible = false;
    this.camera.add(this.fpsRig.group);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmremGenerator.dispose();

    // 4. Procedural Textures & Shared Mutant Cache
    this.textures = createProceduralTextures(
      Math.min(4, this.renderer.capabilities.getMaxAnisotropy())
    );
    this.mutantAssets = createMutantAssetCache(this.textures.contactShadow);

    // 5. Sector 09 Enclosed Containment Lighting Rig (cool steel-blue ambient + overhead spots, 1024px shadow map)
    this.ambientLight = new THREE.AmbientLight(0x9db8d4, 0.58);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0x7aa2c4, 0x16202a, 0.9);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xe0f2fe, 2.0);
    this.keyLight.position.set(24, 68, 18);
    this.scene.add(this.keyLight.target);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.near = 4;
      this.keyLight.shadow.camera.far = 180;
      const d = 54;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.03;
    }
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    this.fillLight.position.set(-70, 38, -56);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight(0xf59e0b, 0.4);
    this.rimLight.position.set(0, 40, -90);
    this.scene.add(this.rimLight);

    this.snakeAuraLight = new THREE.PointLight(0x2dd4bf, 0.95, 20, 1.8);
    this.snakeAuraLight.position.set(0, 3.2, 0);
    this.scene.add(this.snakeAuraLight);

    this.muzzleLight = new THREE.PointLight(0x67e8f9, 0, 18, 2.0);
    this.scene.add(this.muzzleLight);

    // 6. Legacy Floor Overlay placeholder (Sector 09 builds its own 3-zone octagonal floor)
    const floorGeo = new THREE.CircleGeometry(1, 8);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x1e252e });
    this.floorOverlay = new THREE.Mesh(floorGeo, floorMat);
    this.floorOverlay.visible = false;
    this.floorOverlay.matrixAutoUpdate = false;
    this.floorOverlay.updateMatrix();
    this.scene.add(this.floorOverlay);

    // Grounded Contact Shadow Decal tracking the Humanoid Pig Commando
    const shadowGeo = new THREE.PlaneGeometry(3.2, 3.2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadow,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.playerShadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.playerShadowMesh.rotation.order = 'YXZ';
    this.playerShadowMesh.rotation.set(-Math.PI / 2, 0, 0);
    this.playerShadowMesh.position.set(0, 0.032, 0);
    this.scene.add(this.playerShadowMesh);

    // 7. Player Container, Companion Rigs & Pre-Allocated Object Pools
    this.scene.add(this.playerGroup);
    this.orbitalRig = createOrbitalHaloRig();
    this.scene.add(this.orbitalRig.group);
    this.droneRig = createMicroDroneRig();
    this.scene.add(this.droneRig.group);
    this.initCombatPools();

    // 8. Load initial Level 1 ecosystem & Humanoid Pig showcase
    this.loadLevel(1, false, false);
    this.rebuildPlayerMeshes(true);
    this.applyBeamColorVisuals(this.settings.beamColor);
    this.seedTitleShowcasePose();

    if (!this.isSoftwareGl) {
      this.warmAllShaders();
    }

    // 9. Event listeners
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(container);
    }
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.addEventListener(
      'webglcontextlost',
      this.handleContextLost
    );

    this.clock.start();
    this.tick();
  }

  private initCombatPools(): void {
    // 48 Twin Laser Bolts
    for (let i = 0; i < 48; i++) {
      const g = new THREE.Group();
      const outer = new THREE.Mesh(this.laserGeo, this.laserMat);
      const inner = new THREE.Mesh(this.laserCoreGeo, this.laserCoreMat);
      outer.matrixAutoUpdate = false;
      outer.updateMatrix();
      inner.matrixAutoUpdate = false;
      inner.updateMatrix();
      g.add(outer, inner);
      g.visible = false;
      this.scene.add(g);
      this.laserPool.push({
        active: false,
        mesh: g,
        kind: 'laser',
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        pierceLeft: 0,
        bouncesLeft: 0,
        maxBounces: 0,
        bounceCount: 0,
        isEcho: false,
        isDisco: false,
        lastHitId: -1,
      });
    }

    // 24 Ringed Venom Shells
    for (let i = 0; i < 24; i++) {
      const g = new THREE.Group();
      const core = new THREE.Mesh(this.venomGeo, this.venomMat);
      const ring = new THREE.Mesh(this.venomRingGeo, this.laserCoreMat);
      core.matrixAutoUpdate = false;
      core.updateMatrix();
      ring.matrixAutoUpdate = false;
      ring.updateMatrix();
      g.add(core, ring);
      g.visible = false;
      this.scene.add(g);
      this.venomPool.push({
        active: false,
        mesh: g,
        kind: 'venom',
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        pierceLeft: 0,
        bouncesLeft: 0,
        maxBounces: 0,
        bounceCount: 0,
        isEcho: false,
        isDisco: false,
        lastHitId: -1,
      });
    }

    // 32 Scatter Plasma Pellets
    for (let i = 0; i < 32; i++) {
      const g = new THREE.Group();
      const pellet = new THREE.Mesh(this.scatterGeo, this.scatterMat);
      pellet.matrixAutoUpdate = false;
      pellet.updateMatrix();
      g.add(pellet);
      g.visible = false;
      this.scene.add(g);
      this.scatterPool.push({
        active: false,
        mesh: g,
        kind: 'scatter',
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        pierceLeft: 0,
        bouncesLeft: 0,
        maxBounces: 0,
        bounceCount: 0,
        isEcho: false,
        isDisco: false,
        lastHitId: -1,
      });
    }

    // 10 Hyper-Velocity Railgun Lances
    for (let i = 0; i < 10; i++) {
      const g = new THREE.Group();
      const outer = new THREE.Mesh(this.railGeo, this.railMat);
      const core = new THREE.Mesh(this.laserCoreGeo, this.laserCoreMat);
      core.scale.set(1.2, 1.2, 2.8);
      outer.matrixAutoUpdate = false;
      outer.updateMatrix();
      core.matrixAutoUpdate = false;
      core.updateMatrix();
      g.add(outer, core);
      g.visible = false;
      this.scene.add(g);
      this.railPool.push({
        active: false,
        mesh: g,
        kind: 'rail',
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        pierceLeft: 0,
        bouncesLeft: 0,
        maxBounces: 0,
        bounceCount: 0,
        isEcho: false,
        isDisco: false,
        lastHitId: -1,
      });
    }

    // 72 Boss Orbs (Supports dense P2/P3 bullet-hell curtains & vortex bursts)
    for (let i = 0; i < 72; i++) {
      const m = new THREE.Mesh(this.bossOrbGeo, this.bossOrbMat);
      m.visible = false;
      this.scene.add(m);
      this.bossOrbPool.push({ active: false, mesh: m, vx: 0, vz: 0, life: 0 });
    }

    // 44 Mutant Bio-Bolts
    for (let i = 0; i < 44; i++) {
      const m = new THREE.Mesh(this.mutantBioGeo, this.mutantBioMat);
      m.visible = false;
      this.scene.add(m);
      this.mutantBioPool.push({ active: false, mesh: m, vx: 0, vz: 0, life: 0 });
    }

    // 10 Boss Shockwaves
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.9,
      });
      const m = new THREE.Mesh(this.shockwaveGeo, mat);
      m.visible = false;
      this.scene.add(m);
      this.bossShockwavePool.push({
        active: false,
        mesh: m,
        mat,
        x: 0,
        z: 0,
        radius: 0,
        maxRadius: 58,
        speed: 20,
        hitPlayer: false,
      });
    }

    // 16 Orbital Meteor Strikes (Boss P1-P3 telegraphed floor attacks)
    for (let i = 0; i < 16; i++) {
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ringMesh = new THREE.Mesh(this.meteorRingGeo, ringMat);
      ringMesh.visible = false;
      const spearMesh = new THREE.Mesh(this.meteorSpearGeo, this.meteorSpearMat);
      spearMesh.visible = false;
      this.scene.add(ringMesh, spearMesh);
      this.meteorPool.push({
        active: false,
        x: 0,
        z: 0,
        timer: 0,
        maxTimer: 1.15,
        ringMesh,
        ringMat,
        spearMesh,
      });
    }

    // 40 Burst Spheres
    for (let i = 0; i < 40; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      });
      const m = new THREE.Mesh(this.burstGeo, mat);
      m.visible = false;
      this.scene.add(m);
      this.burstPool.push({
        active: false,
        mesh: m,
        mat,
        life: 0,
        maxLife: 0.4,
        expandSpeed: 10,
      });
    }

    // 28 Expanding Shockwave Rings
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const m = new THREE.Mesh(this.ringWaveGeo, mat);
      m.visible = false;
      this.scene.add(m);
      this.ringWavePool.push({
        active: false,
        mesh: m,
        mat,
        life: 0,
        maxLife: 0.3,
        maxScale: 4,
      });
    }

    // 18 Pooled 3D Arc Lightning Beams
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const m = new THREE.Mesh(this.lightningGeo, mat);
      m.visible = false;
      this.scene.add(m);
      this.lightningPool.push({
        active: false,
        mesh: m,
        mat,
        life: 0,
        maxLife: 0.22,
        thickness: 1,
      });
    }

    // 10 Acid Pools
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      });
      const m = new THREE.Mesh(this.acidGeo, mat);
      m.visible = false;
      this.scene.add(m);
      this.acidPool.push({
        active: false,
        mesh: m,
        mat,
        x: 0,
        z: 0,
        radius: 3.5,
        life: 0,
        maxLife: 3.4,
        tickTimer: 0,
      });
    }

    // 10 Combat Drops
    for (let i = 0; i < 10; i++) {
      const dg = new THREE.Group();
      const core = new THREE.Mesh(this.dropCoreGeo, this.dropMedMat);
      const ring = new THREE.Mesh(this.dropRingGeo, this.dropMedMat);
      ring.rotation.x = Math.PI / 3;
      core.matrixAutoUpdate = false;
      core.updateMatrix();
      dg.add(core, ring);
      dg.visible = false;
      this.scene.add(dg);
      this.dropPool.push({
        active: false,
        kind: 'med',
        group: dg,
        coreMesh: core,
        ringMesh: ring,
        x: 0,
        z: 0,
        phase: 0,
        life: 0,
      });
    }

    // 64 Instanced Debris Shards in 1 single draw call
    this.debrisInstancedMesh = new THREE.InstancedMesh(
      this.debrisGeo,
      this.debrisMat,
      64
    );
    this.debrisInstancedMesh.frustumCulled = false;
    this._debrisDummy.scale.setScalar(0);
    this._debrisDummy.updateMatrix();
    this._scratchColor.setHex(0xa3e635);
    for (let i = 0; i < 64; i++) {
      this.debrisInstancedMesh.setMatrixAt(i, this._debrisDummy.matrix);
      this.debrisInstancedMesh.setColorAt(i, this._scratchColor);
      this.debrisSlots.push({
        active: false,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        ax: 0,
        ay: 0,
        rx: 0,
        ry: 0,
        scale: 0,
        life: 0,
        maxLife: 1,
      });
    }
    this.debrisInstancedMesh.instanceMatrix.needsUpdate = true;
    if (this.debrisInstancedMesh.instanceColor) {
      this.debrisInstancedMesh.instanceColor.needsUpdate = true;
    }
    this.debrisInstancedMesh.visible = false;
    this.scene.add(this.debrisInstancedMesh);

    // 8 Echo Ghost Queue Slots + 10 Pooled Floating Damage Numbers
    for (let i = 0; i < 8; i++) {
      this.echoQueue.push({
        active: false,
        delay: 0,
        mode: 'laser',
        dirX: 0,
        dirY: 0,
        dirZ: -1,
      });
    }
    for (let i = 0; i < 10; i++) {
      this.floatingPool.push({
        active: false,
        id: 0,
        value: 0,
        isCrit: false,
        label: '',
        worldX: 0,
        worldY: 0,
        worldZ: 0,
        life: 0,
        maxLife: 0.72,
        color: '#ffffff',
      });
    }
  }

  private warmAllShaders(): void {
    // Temporarily reveal 1 instance of every pooled entity & all 4 mutant archetypes so every GPU shader compiles up-front
    const toggled: THREE.Object3D[] = [];
    const show = (obj: THREE.Object3D) => {
      if (!obj.visible) {
        obj.visible = true;
        toggled.push(obj);
      }
    };
    show(this.laserPool[0].mesh);
    show(this.venomPool[0].mesh);
    show(this.scatterPool[0].mesh);
    show(this.railPool[0].mesh);
    show(this.bossOrbPool[0].mesh);
    show(this.mutantBioPool[0].mesh);
    show(this.bossShockwavePool[0].mesh);
    show(this.meteorPool[0].ringMesh);
    show(this.meteorPool[0].spearMesh);
    show(this.burstPool[0].mesh);
    show(this.ringWavePool[0].mesh);
    show(this.lightningPool[0].mesh);
    show(this.acidPool[0].mesh);
    show(this.dropPool[0].group);
    show(this.debrisInstancedMesh);
    show(this.orbitalRig.group);
    show(this.orbitalRig.blades[0]);
    show(this.droneRig.group);
    if (this.fpsRig) {
      show(this.fpsRig.group);
      show(this.fpsRig.leftMuzzleFlash);
    }

    const warmMutants: MutantHumanInstance[] = [];
    // Warm representative variants spanning all elements, strains & affixes
    const sampleIndices = [0, 21, 46, 75];
    for (const idx of sampleIndices) {
      const m = createMutantHuman(
        -1,
        MUTANT_VARIANTS[idx % MUTANT_VARIANTS.length],
        1,
        0,
        -20,
        this.isSoftwareGl,
        this.mutantAssets
      );
      m.hpBarGroup.visible = true;
      this.scene.add(m.group);
      warmMutants.push(m);
    }
    // Also force-compile hit/poison/cryo/windup/golden materials via the warm mutant meshes
    warmMutants[0].skinMeshes[0].material = this.mutantAssets.hitFlashSkinMat;
    warmMutants[0].eyeMeshes[0].material = this.mutantAssets.hitFlashEyeMat;
    warmMutants[1].skinMeshes[0].material = this.mutantAssets.poisonSkinMat;
    warmMutants[2].skinMeshes[0].material = this.mutantAssets.dashWindupSkinMat;
    warmMutants[3].skinMeshes[0].material = this.mutantAssets.cryoSkinMat;
    warmMutants[3].cryoCageMesh.visible = true;
    warmMutants[3].hpFillMesh.material = this.mutantAssets.hpLowMat;
    warmMutants[2].eyeMeshes[0].material = this.mutantAssets.goldenEyeMat;

    this.renderer.compile(this.scene, this.camera);

    for (const m of warmMutants) {
      this.scene.remove(m.group);
    }
    for (const obj of toggled) {
      obj.visible = false;
    }
  }

  private getStack(id: string): number {
    return this.activeUpgrades.get(id) ?? 0;
  }

  private hasSynergy(prefix: string): boolean {
    return this.activeSynergies.some((s) => s.startsWith(prefix));
  }

  private getCooldownScale(): number {
    const metaMult = Math.max(0.5, 1 - this.meta.upgrades.pulse_haste * 0.07);
    const perkMult = Math.pow(0.78, this.getStack('pulse_battery'));
    const eventMult = this.waveEventName === 'Overclocked' ? 0.75 : 1.0;
    return metaMult * perkMult * eventMult;
  }

  private applyBeamColorVisuals(colorId: BeamColorId): void {
    const palette = BEAM_PALETTES[colorId] ?? BEAM_PALETTES.cyan;
    this.laserMat.color.setHex(palette.primaryHex);
    this.laserCoreMat.color.setHex(palette.coreHex);
    this.orbitalRig.mat.color.setHex(palette.primaryHex);
    this.droneRig.mat.emissive.setHex(palette.primaryHex);
  }

  public getMetaProgress(): MetaProgressState {
    return this.meta;
  }

  public setMetaProgress(next: MetaProgressState): void {
    this.meta = next;
    saveMetaProgress(next);
    this.onHudUpdate(this.buildSnapshot());
  }

  public setGameMode(mode: GameMode): void {
    this.gameMode = mode;
    this.onHudUpdate(this.buildSnapshot());
  }

  public triggerSnort(): void {
    this.input.snortQueued = true;
  }

  public pickUpgrade(id: string): void {
    if (this.phase !== 'draft') return;
    const prev = this.getStack(id);
    this.activeUpgrades.set(id, prev + 1);
    this.applyUpgradeImmediate(id);
    this.syncActiveUpgradeLists();
    this.audio.playDraftPick();
    this.advanceToNextRound();
  }

  public rerollDraft(): void {
    if (this.phase !== 'draft') return;
    if (this.meta.coins < this.draftRerollCost) return;
    this.meta.coins -= this.draftRerollCost;
    this.draftRerollCost += 15;
    saveMetaProgress(this.meta);
    const luck =
      this.meta.upgrades.truffle_luck * 0.12 + this.getStack('truffle_greed') * 0.15;
    this.draftChoices = rollUpgradeDraft(this.activeUpgradeList, () => Math.random(), luck);
    this.audio.playDraftPick();
    this.onHudUpdate(this.buildSnapshot());
  }

  public skipDraft(): void {
    if (this.phase !== 'draft') return;
    this.awardCoins(25);
    this.audio.playDraftPick();
    this.advanceToNextRound();
  }

  private syncActiveUpgradeLists(): void {
    const list: ActiveUpgradeState[] = [];
    this.activeUpgrades.forEach((stacks, id) => {
      if (stacks > 0) list.push({ id, stacks });
    });
    this.activeUpgradeList = list;
    this.activeSynergies = computeActiveSynergies(list).labels;
  }

  private applyUpgradeImmediate(id: string): void {
    if (id === 'armor_forged') {
      this.maxArmorHp += 25;
      this.armorHp = Math.min(this.maxArmorHp, this.armorHp + 25);
      this.shieldHp = Math.min(this.maxShieldHp, this.shieldHp + 25);
    } else if (id === 'orbital_halo') {
      this.orbitalRig.group.visible = true;
      const bladeCount = Math.min(3, this.getStack('orbital_halo'));
      for (let i = 0; i < this.orbitalRig.blades.length; i++) {
        this.orbitalRig.blades[i].visible = i < bladeCount;
      }
    } else if (id === 'micro_drone') {
      this.droneRig.group.visible = true;
    }
  }

  private advanceToNextRound(): void {
    const step = this.gameMode === 'boss_rush' ? 5 : 1;
    const nextRound = this.round + step;
    const nextIsBoss = this.gameMode === 'boss_rush' || nextRound % 5 === 0;
    this.loadLevel(nextRound, true, nextIsBoss);
    this.phase = 'playing';
    this.audio.playRoundStart();
    if (!nextIsBoss && this.ecosystem) {
      for (const obs of this.ecosystem.obstacles) {
        const dx = this.playerPos.x - obs.x;
        const dz = this.playerPos.z - obs.z;
        const d = Math.hypot(dx, dz);
        const minD = obs.radius + 1.4;
        if (d < minD) {
          const ang = d > 0.01 ? Math.atan2(dz, dx) : 0;
          this.playerPos.x = obs.x + Math.cos(ang) * minD;
          this.playerPos.z = obs.z + Math.sin(ang) * minD;
        }
      }
    }
    this.onPhaseChange('playing', this.buildSnapshot());
  }

  public startNewRun(mode?: GameMode): void {
    this.audio.init();
    if (mode) {
      this.gameMode = mode;
    }
    this.meta = loadMetaProgress();
    this.score = 0;
    this.coinsEarned = 0;
    this.bankKills = 0;
    this.maxArmorHp = 100 + this.meta.upgrades.armor_plating * 15;
    this.maxShieldHp = 60 + this.meta.upgrades.start_shield * 15;
    this.armorHp = this.maxArmorHp;
    this.shieldHp = 25 + this.meta.upgrades.start_shield * 15;
    this.peakCombo = 1;
    this.stamina = 100;
    this.airDashUsed = false;
    this.phaseActive = false;
    this.phaseDurationLeft = 0;
    this.phaseCooldown = 0;
    this.physicsShiftsSurvived = 0;
    this.bossesDefeated = 0;
    this.round = this.gameMode === 'boss_rush' ? 5 : 1;
    this.mutantsEliminated = 0;
    this.roundTransitionTimer = 0;
    this.playerInvulnTimer = 0;
    this.weaponCooldown = 0;
    this.altFireCooldown = 0;
    this.slideCooldown = 0;
    this.slideTimer = 0;
    this.snortCooldown = 0;
    this.beamHeat = 0;
    this.staticCharge = 0;
    this.hitstopTimer = 0;
    this.secondWindUsed = false;
    this.droneTimer = 0;
    this.orbitalHitTimer = 0;
    this.shotHitCounter = 0;
    this.draftChoices = [];
    this.draftRerollCost = 30;
    this.activeUpgrades.clear();
    this.activeUpgradeList = [];
    this.activeSynergies = [];
    if (this.gameMode === 'chaos_ricochet') {
      this.activeUpgrades.set('ricochet_prisms', 2);
      this.syncActiveUpgradeLists();
    }
    this.orbitalRig.group.visible = false;
    for (const bl of this.orbitalRig.blades) bl.visible = false;
    this.droneRig.group.visible = false;

    this.groundSlamPending = false;
    this.slamStartY = 1.45;
    this.weaponXp = { laser: 0, venom: 0, scatter: 0, rail: 0 };
    this.weaponLevels = { laser: 1, venom: 1, scatter: 1, rail: 1 };
    this.hazardKills = 0;
    this.hazardTriggers = 0;
    this.calloutLabel = '';
    this.calloutColor = '#38bdf8';
    this.calloutTimer = 0;
    this.overdriveTimer = 0;
    this.cryoTimer = 0;
    this.rapidKillCount = 0;
    this.rapidKillTimer = 0;
    this.targetVariantName = '';
    this.targetHpPct = 0;
    this.targetKind = '';
    this.combo = 1;
    this.comboTimer = 0;
    this.hitmarkerTimer = 0;
    this.critHitTimer = 0;
    this.killHitTimer = 0;
    this.damageFlashTimer = 0;
    this.recoilBloom = 0;
    this.leftRecoil = 0;
    this.rightRecoil = 0;
    this.leftRecoilVel = 0;
    this.rightRecoilVel = 0;
    this.camRecoilPitch = 0;
    this.weaponSwapTimer = 0;
    this.wasAirborne = false;
    this.landingSpring = 0;
    this.landingVel = 0;
    this.sprintBlend = 0;
    this.gunSwayX = 0;
    this.gunSwayY = 0;
    this.shakeAmount = 0;
    this.crashReason = '';
    this.defeatTip = '';
    this.effectivePhysics = {
      gravity: 24,
      speedMult: 1,
      turnMult: 1,
      ecosystemTimeScale: 1,
      lateralDrift: 0,
      magnetRadius: 6.0,
    };
    this.physicsHistory = [];
    for (const eq of this.echoQueue) eq.active = false;
    for (const fl of this.floatingPool) fl.active = false;

    // Switch from 3rd-person title showcase to 1st-person FPS gun viewmodel
    this.playerGroup.visible = false;
    this.playerShadowMesh.visible = false;
    if (this.fpsRig) {
      this.fpsRig.group.visible = true;
    }

    const startBoss = this.gameMode === 'boss_rush';
    this.loadLevel(this.round, true, startBoss);
    this.phase = 'playing';
    this.onPhaseChange('playing', this.buildSnapshot());
  }

  public updateSettings(next: GameSettings): void {
    this.settings = {
      ...next,
      keyBindings: { ...next.keyBindings },
    };
    if (next.sprintMode === 'hold') {
      this.sprintToggled = false;
    }
    this.applyBeamColorVisuals(next.beamColor);
  }

  public setInputSuspended(suspended: boolean): void {
    this.inputSuspended = suspended;
    if (suspended) {
      this.keys.clear();
      this.input.shootHeld = false;
      this.input.boost = false;
    }
  }

  public setPaused(paused: boolean): void {
    if (this.phase === 'title' || this.phase === 'gameover' || this.phase === 'draft') {
      return;
    }
    this.phase = paused ? 'paused' : 'playing';
    if (paused) {
      this.keys.clear();
      this.input.shootHeld = false;
      this.input.boost = false;
      this.sprintToggled = false;
    }
    this.onPhaseChange(this.phase, this.buildSnapshot());
  }

  public toggleMute(): boolean {
    this.audio.init();
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    return next;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public triggerLeap(): void {
    this.input.leapQueued = true;
  }

  public triggerPhase(): void {
    this.input.phaseQueued = true;
  }

  public triggerAltFire(): void {
    this.input.altFireQueued = true;
  }

  public triggerSlam(): void {
    this.input.slamQueued = true;
  }

  public setWeaponMode(mode: WeaponMode): void {
    if (this.input.weaponMode !== mode) {
      this.input.weaponMode = mode;
      this.weaponSwapTimer = 0.28;
      this.audio.playWeaponSwap(mode);
    }
    this.onHudUpdate(this.buildSnapshot());
  }

  public toggleWeaponMode(): WeaponMode {
    const order: WeaponMode[] = ['laser', 'venom', 'scatter', 'rail'];
    const curIdx = order.indexOf(this.input.weaponMode);
    const next = order[(curIdx + 1) % order.length];
    this.setWeaponMode(next);
    return next;
  }

  private clearDynamicCombatEntities(): void {
    for (const p of this.laserPool) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const p of this.venomPool) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const p of this.scatterPool) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const p of this.railPool) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const bp of this.bossOrbPool) {
      bp.active = false;
      bp.mesh.visible = false;
    }
    for (const mp of this.mutantBioPool) {
      mp.active = false;
      mp.mesh.visible = false;
    }
    for (const sw of this.bossShockwavePool) {
      sw.active = false;
      sw.mesh.visible = false;
    }
    for (const mt of this.meteorPool) {
      mt.active = false;
      mt.ringMesh.visible = false;
      mt.spearMesh.visible = false;
    }
    for (const b of this.burstPool) {
      b.active = false;
      b.mesh.visible = false;
    }
    for (const sr of this.ringWavePool) {
      sr.active = false;
      sr.mesh.visible = false;
    }
    for (const lb of this.lightningPool) {
      lb.active = false;
      lb.mesh.visible = false;
    }
    for (const drop of this.dropPool) {
      drop.active = false;
      drop.group.visible = false;
    }
    for (const ap of this.acidPool) {
      ap.active = false;
      ap.mesh.visible = false;
    }
    for (let i = 0; i < this.debrisSlots.length; i++) {
      this.debrisSlots[i].active = false;
    }
    if (this.debrisInstancedMesh) {
      this.debrisInstancedMesh.visible = false;
    }
    for (const m of this.mutants) {
      this.scene.remove(m.group);
    }
    this.mutants = [];
    if (this.boss) {
      this.scene.remove(this.boss.group);
      this.boss.dispose();
      this.boss = null;
    }
  }

  private spawnMutantAt(
    variant: MutantVariantSpec,
    round: number,
    sx: number,
    sz: number,
    delayIdx = 0,
    isHatchling = false
  ): void {
    const mutant = createMutantHuman(
      this.nextMutantId++,
      variant,
      round,
      sx,
      sz,
      this.isSoftwareGl,
      this.mutantAssets
    );
    if (isHatchling) {
      mutant.isHatchling = true;
      mutant.splitter = false;
      mutant.baseScale *= 0.62;
      mutant.radius *= 0.72;
      mutant.height *= 0.66;
      mutant.headY *= 0.66;
      mutant.hp *= 0.42;
      mutant.maxHp = mutant.hp;
      mutant.speed *= 1.25;
      mutant.damage = Math.max(4, Math.round(mutant.damage * 0.6));
    }
    const spawnFacing = Math.atan2(sx - this.playerPos.x, sz - this.playerPos.z);
    mutant.facingAngle = spawnFacing;
    mutant.spawnTimer = 0.48 + (delayIdx % 5) * 0.05;
    mutant.group.scale.setScalar(0.05);
    mutant.group.position.set(sx, -0.35, sz);
    mutant.group.rotation.y = spawnFacing;
    this.scene.add(mutant.group);
    this.mutants.push(mutant);
  }

  private resolveOctagonBounds(x: number, z: number, limit: number): boolean {
    let cx = x;
    let cz = z;
    let hit = false;
    let bestPen = 0;
    let bnx = 0;
    let bnz = 0;

    if (Math.abs(cx) > limit) {
      const pen = Math.abs(cx) - limit;
      const s = cx >= 0 ? 1 : -1;
      cx = s * limit;
      hit = true;
      if (pen > bestPen) {
        bestPen = pen;
        bnx = s;
        bnz = 0;
      }
    }
    if (Math.abs(cz) > limit) {
      const pen = Math.abs(cz) - limit;
      const s = cz >= 0 ? 1 : -1;
      cz = s * limit;
      hit = true;
      if (pen > bestPen) {
        bestPen = pen;
        bnx = 0;
        bnz = s;
      }
    }
    const d1 = (cx + cz) * Math.SQRT1_2;
    if (Math.abs(d1) > limit) {
      const pen = Math.abs(d1) - limit;
      const s = d1 >= 0 ? 1 : -1;
      cx -= s * pen * Math.SQRT1_2;
      cz -= s * pen * Math.SQRT1_2;
      hit = true;
      if (pen > bestPen) {
        bestPen = pen;
        bnx = s * Math.SQRT1_2;
        bnz = s * Math.SQRT1_2;
      }
    }
    const d2 = (cx - cz) * Math.SQRT1_2;
    if (Math.abs(d2) > limit) {
      const pen = Math.abs(d2) - limit;
      const s = d2 >= 0 ? 1 : -1;
      cx -= s * pen * Math.SQRT1_2;
      cz += s * pen * Math.SQRT1_2;
      hit = true;
      if (pen > bestPen) {
        bestPen = pen;
        bnx = s * Math.SQRT1_2;
        bnz = -s * Math.SQRT1_2;
      }
    }

    cx = THREE.MathUtils.clamp(cx, -limit, limit);
    cz = THREE.MathUtils.clamp(cz, -limit, limit);
    this._octRes.hit = hit;
    this._octRes.x = cx;
    this._octRes.z = cz;
    this._octRes.nx = bnx;
    this._octRes.nz = bnz;
    return hit;
  }

  private spawnMutantWave(round: number): void {
    if (!this.ecosystem) return;
    const baseTotal = this.gameMode === 'boss_rush' ? 4 : Math.min(28, 5 + (round - 1) * 2);
    const total = this.waveEventName === 'Swarm Frenzy' ? baseTotal + 5 : baseTotal;
    this.enemiesTotalInRound = total;
    const wallLimit = this.biome.arenaRadius - 5.5;
    const goldenChance =
      0.045 +
      this.meta.upgrades.truffle_luck * 0.015 +
      this.getStack('truffle_greed') * 0.03;

    const doorCoords: readonly [number, number, number, number][] = [
      [this.biome.arenaRadius - 6.0, 0, -1, 0],
      [-(this.biome.arenaRadius - 6.0), 0, 1, 0],
      [0, this.biome.arenaRadius - 6.0, 0, -1],
      [0, -(this.biome.arenaRadius - 6.0), 0, 1],
    ];

    for (let i = 0; i < total; i++) {
      let variant = pickVariantForRound(round, this.rng);
      if (i > 0 && round >= 2 && this.rng() < goldenChance) {
        variant = createGoldenApexVariant(variant);
      }

      let sx = 0;
      let sz = 0;
      let found = false;

      for (let attempt = 0; attempt < 34; attempt++) {
        let cx = 0;
        let cz = 0;
        // ~35% advance from outer blast-door corridors (45..105 units); ~65% flank around player (22..72 units)
        if (attempt < 14 && this.rng() < 0.35) {
          const dIdx = (i + attempt) % 4;
          const [dx, dz, inX, inZ] = doorCoords[dIdx];
          const lateral = (this.rng() - 0.5) * 34;
          const inward = 28 + this.rng() * 60;
          cx = dx + inX * inward + (inZ !== 0 ? lateral : 0);
          cz = dz + inZ * inward + (inX !== 0 ? lateral : 0);
        } else {
          const ang = this.rng() * Math.PI * 2;
          const ringDist = 22 + this.rng() * 50;
          cx = this.playerPos.x + Math.cos(ang) * ringDist;
          cz = this.playerPos.z + Math.sin(ang) * ringDist;
        }

        if (this.resolveOctagonBounds(cx, cz, wallLimit)) continue;
        if (Math.hypot(cx - this.playerPos.x, cz - this.playerPos.z) < 15.0) continue;

        let blocked = false;
        for (const obs of this.ecosystem.obstacles) {
          if (Math.hypot(cx - obs.x, cz - obs.z) < obs.radius + 2.8) {
            blocked = true;
            break;
          }
        }
        if (!blocked) {
          sx = cx;
          sz = cz;
          found = true;
          break;
        }
      }

      if (!found) {
        const fallbackAng = (i / Math.max(1, total)) * Math.PI * 2 + 0.35;
        sx = this.playerPos.x + Math.cos(fallbackAng) * 36;
        sz = this.playerPos.z + Math.sin(fallbackAng) * 36;
        this.resolveOctagonBounds(sx, sz, wallLimit);
        sx = this._octRes.x;
        sz = this._octRes.z;
      }

      this.spawnMutantAt(variant, round, sx, sz, i);
    }
  }

  private loadLevel(level: number, resetPlayer: boolean, bossEncounter: boolean): void {
    this.clearDynamicCombatEntities();
    if (this.ecosystem) {
      this.scene.remove(this.ecosystem.root);
      this.ecosystem.dispose();
      this.ecosystem = null;
    }

    this.isBossLevel = bossEncounter;
    this.round = level;
    this.biome = generateBiome(level);
    this.rng = createSeededRng(this.biome.seed + (bossEncounter ? 777 : 99));
    this.orbsCollected = 0;

    // Roll Wave Event (Chaos Ricochet forces Ricochet Surge on non-boss rounds)
    if (bossEncounter) {
      this.waveEventName = '';
      this.bossFightElapsed = 0;
      this.bossDamagedThisFight = false;
    } else if (this.gameMode === 'chaos_ricochet') {
      this.waveEventName = 'Ricochet Surge';
    } else if (level >= 2 && this.rng() < 0.5) {
      const events = ['Swarm Frenzy', 'Ricochet Surge', 'Low Gravity', 'Overclocked'];
      this.waveEventName = events[Math.floor(this.rng() * events.length)];
    } else {
      this.waveEventName = '';
    }
    this.effectivePhysics.gravity = this.waveEventName === 'Low Gravity' ? 14.5 : 24;

    // Update atmosphere & lighting in-place (zero allocations)
    this._fogColor.setHex(this.biome.fogHex);
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.setHex(this.biome.fogHex);
    fog.density = this.biome.fogDensity;
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.setHex(this.biome.fogHex);
    } else {
      this.scene.background = this._fogColor.clone();
    }

    this.keyLight.color.setHex(this.biome.keyLightHex);
    this.keyLight.intensity = 2.0;
    this.hemiLight.color.setHex(this.biome.hemiSkyHex);
    this.hemiLight.groundColor.setHex(this.biome.hemiGroundHex);
    this.snakeAuraLight.color.setHex(this.biome.accentHex);

    this.ecosystem = buildEcosystem(
      this.biome,
      this.textures,
      this.isSoftwareGl,
      bossEncounter
    );
    this.scene.add(this.ecosystem.root);
    this.audio.setBiomeHarmonic(level);

    if (bossEncounter) {
      const tier = Math.max(1, Math.round(level / 5));
      this.boss = createBossEntity(tier, this.biome, this.textures, this.isSoftwareGl);
      this.bossOrbitAngle = 0;
      this.bossAttackTimer = 1.35;
      this.bossSummonTimer = 8.5;
      this.bossDoubleTapTimer = 0;
      this.boss.group.position.set(this.boss.x, 0, this.boss.z);
      this.scene.add(this.boss.group);
      this.audio.playBossRoar();
    }

    if (resetPlayer) {
      const spawnZ = bossEncounter ? 48 : 0;
      this.playerPos.set(0, 1.45, spawnZ);
      this.velX = 0;
      this.velZ = 0;
      this.verticalVel = 0;
      this.playerHeading = 0;
      this.targetHeading = 0;
      this.walkPhase = 0;
      this.leftRecoil = 0;
      this.rightRecoil = 0;
      this.muzzleFlashTimer = 0;
      this.lookPitchOffset = 0;
      this.targetPitch = 0;
      this.strafeRoll = 0;
      this.currentSpeed = 0;
      this.sprintToggled = false;
      this.rebuildPlayerMeshes(false);
    }

    // Spawn Mutant Human wave for gameplay rounds (skip on initial title mount before run starts)
    if (resetPlayer || this.phase === 'playing') {
      this.spawnMutantWave(level);
    }

    if (!this.isSoftwareGl && resetPlayer) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private seedTitleShowcasePose(): void {
    // Heroic dual-wielding Humanoid Pig Commando standing ready next to the title card
    this.playerGroup.visible = true;
    this.playerShadowMesh.visible = true;
    if (this.fpsRig) this.fpsRig.group.visible = false;

    this.playerPos.set(1.35, 1.45, 0.4);
    this.playerHeading = 0.48;

    if (this.pigRig) {
      this.pigRig.group.position.copy(this.playerPos);
      this.pigRig.group.rotation.set(0, this.playerHeading, 0);
      this.pigRig.torsoPivot.position.y = 0.18;
      this.pigRig.torsoPivot.rotation.set(-0.06, -0.08, 0);
      this.pigRig.headPivot.rotation.set(0.04, 0.14, 0);
      this.pigRig.leftArmPivot.rotation.set(0.26, -0.06, 0.04);
      this.pigRig.rightArmPivot.rotation.set(0.34, 0.08, -0.04);
      this.pigRig.leftLegPivot.rotation.set(-0.14, 0, -0.06);
      this.pigRig.rightLegPivot.rotation.set(0.18, 0, 0.06);
      this.pigRig.leftKneePivot.rotation.x = 0.12;
      this.pigRig.rightKneePivot.rotation.x = 0.08;
      this.pigRig.leftMuzzleFlash.visible = false;
      this.pigRig.rightMuzzleFlash.visible = false;
    }

    this.playerShadowMesh.position.set(this.playerPos.x, 0.032, this.playerPos.z);
    this.playerShadowMesh.rotation.set(-Math.PI / 2, this.playerHeading, 0);
    this.playerShadowMesh.scale.setScalar(1.0);
    (this.playerShadowMesh.material as THREE.MeshBasicMaterial).opacity = 0.72;
  }

  private rebuildPlayerMeshes(forceRebuild = false): void {
    if (forceRebuild && this.pigRig) {
      this.playerGroup.remove(this.pigRig.group);
      this.pigRig.dispose();
      this.pigRig = null;
    }

    if (!this.pigRig) {
      this.pigRig = createHumanoidPigRig(this.textures, this.isSoftwareGl);
      this.playerGroup.add(this.pigRig.group);
    }
  }

  private syncPlayerTransform(pitchTilt: number): void {
    if (this.pigRig) {
      this.pigRig.group.position.copy(this.playerPos);
      this.pigRig.group.rotation.order = 'YXZ';
      this.pigRig.group.rotation.set(pitchTilt, this.playerHeading, 0);
      this.pigRig.group.updateMatrixWorld(true);
    }

    const alt = Math.max(0, this.playerPos.y - 1.45);
    const shadowScale = THREE.MathUtils.clamp(1.0 - alt * 0.065, 0.38, 1.05);
    this.playerShadowMesh.position.set(this.playerPos.x, 0.032, this.playerPos.z);
    this.playerShadowMesh.rotation.set(-Math.PI / 2, this.playerHeading, 0);
    this.playerShadowMesh.scale.setScalar(shadowScale);
    (this.playerShadowMesh.material as THREE.MeshBasicMaterial).opacity =
      0.72 * THREE.MathUtils.clamp(1.0 - alt * 0.085, 0.22, 1.0);
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth || 1280;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight || 720);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.inputSuspended) return;
    const code = e.code;
    const kb = this.settings.keyBindings;
    this.keys.add(code);

    if (code === kb.jump && this.phase === 'playing') {
      e.preventDefault();
      this.input.leapQueued = true;
    } else if (code === kb.phase && this.phase === 'playing') {
      this.input.phaseQueued = true;
    } else if (code === 'KeyR' && this.phase === 'playing') {
      this.input.altFireQueued = true;
    } else if (code === 'KeyV' && this.phase === 'playing') {
      this.input.snortQueued = true;
    } else if ((code === 'KeyC' || code === 'ControlLeft' || code === 'ControlRight') && this.phase === 'playing') {
      this.input.slamQueued = true;
    } else if ((code === kb.fire || code === 'KeyJ') && this.phase === 'playing') {
      this.input.shootQueued = true;
    } else if (code === 'Digit1' && (this.phase === 'playing' || this.phase === 'paused')) {
      this.setWeaponMode('laser');
    } else if (code === 'Digit2' && (this.phase === 'playing' || this.phase === 'paused')) {
      this.setWeaponMode('venom');
    } else if (code === 'Digit3' && (this.phase === 'playing' || this.phase === 'paused')) {
      this.setWeaponMode('scatter');
    } else if (code === 'Digit4' && (this.phase === 'playing' || this.phase === 'paused')) {
      this.setWeaponMode('rail');
    } else if (code === kb.swapWeapon && (this.phase === 'playing' || this.phase === 'paused')) {
      this.toggleWeaponMode();
    } else if (
      !e.repeat &&
      this.phase === 'playing' &&
      this.settings.sprintMode === 'toggle' &&
      (code === kb.sprint || (kb.sprint === 'ShiftLeft' && code === 'ShiftRight'))
    ) {
      this.sprintToggled = !this.sprintToggled;
    } else if (code === 'Escape') {
      if (this.phase === 'playing') this.setPaused(true);
      else if (this.phase === 'paused') this.setPaused(false);
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  };

  private tick = (): void => {
    if (this.disposed) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.033);
    const elapsed = this.clock.elapsedTime;

    if (this.phase === 'title') {
      this.playerGroup.visible = true;
      this.playerShadowMesh.visible = true;
      if (this.fpsRig) this.fpsRig.group.visible = false;

      this.animateEcosystem(dt, elapsed);
      if (this.pigRig) {
        const breath = Math.sin(elapsed * 2.3);
        const sway = Math.sin(elapsed * 1.15);
        const aimSweep = Math.sin(elapsed * 0.85);
        this.pigRig.torsoPivot.position.y = 0.18 + breath * 0.032;
        this.pigRig.torsoPivot.rotation.set(-0.06 + breath * 0.025, -0.08 + sway * 0.075, sway * 0.02);
        this.pigRig.headPivot.rotation.set(0.04 - breath * 0.02, 0.14 + aimSweep * 0.18, sway * 0.03);
        this.pigRig.leftArmPivot.rotation.set(0.26 + breath * 0.045 + aimSweep * 0.08, -0.06 + aimSweep * 0.05, 0.04);
        this.pigRig.rightArmPivot.rotation.set(0.34 - breath * 0.045 - aimSweep * 0.08, 0.08 + aimSweep * 0.05, -0.04);
        this.pigRig.leftKneePivot.rotation.x = 0.12 + breath * 0.03;
        this.pigRig.rightKneePivot.rotation.x = 0.08 - breath * 0.03;
        this.pigRig.leftEarPivot.rotation.x = 0.24 + Math.sin(elapsed * 3.8) * 0.12;
        this.pigRig.rightEarPivot.rotation.x = 0.24 + Math.sin(elapsed * 3.8 + 0.8) * 0.12;
        this.pigRig.tailPivot.rotation.y = Math.sin(elapsed * 5.2) * 0.34;
        this.pigRig.tailPivot.rotation.x = Math.cos(elapsed * 3.6) * 0.14;
        const idleThrust = 0.72 + Math.sin(elapsed * 16) * 0.22;
        this.pigRig.leftThrusterFlame.scale.set(0.75, idleThrust, 0.75);
        this.pigRig.rightThrusterFlame.scale.set(0.75, idleThrust, 0.75);
      }
      const angle = elapsed * 0.28 - 0.92;
      this.camera.rotation.order = 'XYZ';
      this.camera.position.set(
        1.35 + Math.cos(angle) * 6.8,
        2.55 + Math.sin(elapsed * 0.45) * 0.28,
        0.4 + Math.sin(angle) * 6.8
      );
      this._lookTarget.set(0.85, 1.85, 0.1);
      this.camera.lookAt(this._lookTarget);
      if (Math.abs(this.camera.fov - 52) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 52, 4, dt);
        this.camera.updateProjectionMatrix();
      }
    } else if (this.phase === 'playing') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      } else {
        this.updateGameplay(dt, elapsed);
      }
    }

    this.renderScene();

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private renderScene(): void {
    this.renderer.render(this.scene, this.camera);
  }

  private animateEcosystem(dt: number, elapsed: number): void {
    if (!this.ecosystem) return;
    const timeScale =
      this.phase === 'playing' ? this.effectivePhysics.ecosystemTimeScale : 1.0;
    const ecoDt = dt * timeScale;
    const t = elapsed;

    const skyMat = this.ecosystem.skyMesh.material as THREE.ShaderMaterial;
    if (skyMat.uniforms?.uTime) {
      skyMat.uniforms.uTime.value = t;
    }

    if (this.ecosystem.godRays.length > 0) {
      const rayMat = this.ecosystem.godRays[0].material as THREE.ShaderMaterial;
      if (rayMat.uniforms?.uTime) {
        rayMat.uniforms.uTime.value = t;
      }
    }

    for (let i = 0; i < this.ecosystem.vatSilhouettes.length; i++) {
      const sil = this.ecosystem.vatSilhouettes[i];
      sil.position.y = 8.4 + Math.sin(t * 1.15 + i * 1.7) * 0.42;
      sil.rotation.z = Math.sin(t * 0.72 + i) * 0.06;
    }

    if (this.ecosystem.vatBubbles) {
      const posAttr = this.ecosystem.vatBubbles.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0, idx = 1; i < posAttr.count; i++, idx += 3) {
        arr[idx] += ecoDt * (2.0 + (i % 5) * 0.42);
        if (arr[idx] > 14.8) {
          arr[idx] = 2.4;
        }
      }
      posAttr.needsUpdate = true;
    }

    for (let i = 0; i < this.ecosystem.doorBeacons.length; i++) {
      const pulse = 0.85 + Math.sin(t * 4.8 + i * 1.57) * 0.28;
      this.ecosystem.doorBeacons[i].scale.setScalar(pulse);
    }

    for (const obs of this.ecosystem.obstacles) {
      if (obs.destroyed) continue;
      for (let r = 0; r < obs.rotators.length; r++) {
        const obj = obs.rotators[r];
        obj.rotation.y += ecoDt * (r % 2 === 0 ? 0.6 : -0.8);
        obj.rotation.x += ecoDt * 0.25;
      }
      for (let p = 0; p < obs.pulsers.length; p++) {
        const pulse = 1 + Math.sin(t * 2.4 + obs.phase + p) * 0.12;
        obs.pulsers[p].scale.setScalar(pulse);
      }
    }

    for (const f of this.ecosystem.fauna) {
      f.orbitPhase += ecoDt * f.orbitSpeed;
      const nx = f.centerX + Math.cos(f.orbitPhase) * f.orbitRadius;
      const nz = f.centerZ + Math.sin(f.orbitPhase) * f.orbitRadius;
      const ny = f.baseY + Math.sin(t * 1.1 + f.orbitPhase * 2) * 1.6;
      f.group.position.set(nx, ny, nz);

      const tangentX = -Math.sin(f.orbitPhase) * f.orbitSpeed;
      const tangentZ = Math.cos(f.orbitPhase) * f.orbitSpeed;
      f.group.rotation.y = Math.atan2(tangentX, tangentZ);
      f.group.rotation.z = -f.orbitSpeed * 0.45;

      for (let w = 0; w < f.wings.length; w++) {
        const flap = Math.sin(t * 4.2 + f.orbitPhase) * 0.28;
        f.wings[w].rotation.z = w === 0 ? flap : -flap;
      }
    }

    for (const orb of this.ecosystem.orbs) {
      orb.phase += ecoDt * orb.driftSpeed;
      const targetX = orb.baseX + Math.cos(orb.phase) * 2.2;
      const targetZ = orb.baseZ + Math.sin(orb.phase * 1.3) * 2.2;

      if (this.phase === 'playing') {
        const dx = this.playerPos.x - orb.x;
        const dz = this.playerPos.z - orb.z;
        const dist = Math.hypot(dx, dz);
        const magR =
          this.effectivePhysics.magnetRadius + this.getStack('truffle_greed') * 3.5;
        if (dist < magR && dist > 0.2) {
          const pullStrength =
            (1 - dist / magR) *
            (this.mutator.id === 'attractor_singularity' ? 22 : 9);
          orb.x += (dx / dist) * pullStrength * dt;
          orb.z += (dz / dist) * pullStrength * dt;
        } else {
          orb.x = THREE.MathUtils.damp(orb.x, targetX, 2.5, dt);
          orb.z = THREE.MathUtils.damp(orb.z, targetZ, 2.5, dt);
        }
      } else {
        orb.x = targetX;
        orb.z = targetZ;
      }

      const bobY = orb.y + Math.sin(t * 2.5 + orb.phase) * 0.32;
      orb.group.position.set(orb.x, bobY, orb.z);
      orb.coreMesh.rotation.y += dt * 1.8;
      orb.coreMesh.rotation.x += dt * 1.1;
      orb.ringMesh.rotation.z += dt * 2.4;
    }

    if (this.ecosystem.portal.active) {
      const p = this.ecosystem.portal;
      p.rings[0].rotation.z += dt * 0.8;
      p.rings[1].rotation.y += dt * 1.2;
      p.rings[2].rotation.x += dt * 1.6;
      const pulse = 1 + Math.sin(t * 4) * 0.06;
      p.vortex.scale.setScalar(pulse);
      const vortexMat = p.vortex.material as THREE.ShaderMaterial;
      if (vortexMat.uniforms?.uTime) {
        vortexMat.uniforms.uTime.value = t;
      }
    }

    for (const isl of this.ecosystem.skyIslands) {
      isl.group.position.y = isl.baseY + Math.sin(t * 0.52 + isl.phase) * 1.4;
      isl.group.rotation.y += ecoDt * 0.035;
    }

    if (this.ecosystem.skyStructure) {
      this.ecosystem.skyStructure.rotation.y += ecoDt * 0.022;
    }

    for (const jp of this.ecosystem.jumpPads) {
      jp.ringMesh.scale.setScalar(1 + Math.sin(t * 5.2 + jp.phase) * 0.08);
      jp.coreMesh.rotation.y += dt * 3.4;
      jp.coreMesh.position.y = 1.15 + Math.sin(t * 4.5 + jp.phase) * 0.25;
    }

    for (const hp of this.ecosystem.healPads) {
      if (hp.cooldown > 0) {
        hp.cooldown = Math.max(0, hp.cooldown - dt);
        hp.coreMat.emissiveIntensity = 0.2;
        hp.coreMesh.scale.setScalar(0.45);
      } else {
        hp.coreMat.emissiveIntensity = 1.8 + Math.sin(t * 4 + hp.phase) * 0.35;
        hp.coreMesh.scale.setScalar(1 + Math.sin(t * 4 + hp.phase) * 0.08);
        hp.coreMesh.rotation.y += dt * 2.2;
      }
    }

    this.ecosystem.particles.rotation.y += ecoDt * 0.025;
  }

  private registerComboHit(baseScore: number, triggerHitmarker = true): void {
    this.combo = this.comboTimer > 0 ? Math.min(8, this.combo + 1) : 1;
    this.peakCombo = Math.max(this.peakCombo, this.combo);
    this.comboTimer = 4.8;
    if (triggerHitmarker) {
      this.hitmarkerTimer = 0.18;
    }
    this.score += Math.round(baseScore * this.combo);
  }

  private spawnBurst(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    maxLife = 0.38,
    expandSpeed = 14
  ): void {
    let slot: BurstEffect | null = null;
    for (let i = 0; i < this.burstPool.length; i++) {
      if (!this.burstPool[i].active) {
        slot = this.burstPool[i];
        break;
      }
    }
    if (!slot) slot = this.burstPool[0];
    slot.active = true;
    slot.life = maxLife;
    slot.maxLife = maxLife;
    slot.expandSpeed = expandSpeed;
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = 0.78;
    slot.mesh.position.set(x, y, z);
    slot.mesh.scale.setScalar(1);
    slot.mesh.visible = true;
  }

  private spawnShockwaveRing(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    maxScale = 4.6,
    maxLife = 0.32
  ): void {
    let slot: ShockwaveRingFX | null = null;
    for (let i = 0; i < this.ringWavePool.length; i++) {
      if (!this.ringWavePool[i].active) {
        slot = this.ringWavePool[i];
        break;
      }
    }
    if (!slot) slot = this.ringWavePool[0];
    slot.active = true;
    slot.life = maxLife;
    slot.maxLife = maxLife;
    slot.maxScale = maxScale;
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = 0.9;
    slot.mesh.position.set(x, y, z);
    slot.mesh.scale.setScalar(0.6);
    slot.mesh.visible = true;
  }

  private spawnLightningArc(
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    colorHex = 0x38bdf8,
    thickness = 1.4,
    maxLife = 0.24
  ): void {
    const dist = Math.hypot(x2 - x1, y2 - y1, z2 - z1);
    if (dist < 0.1) return;
    const slot = this.acquirePoolSlot(this.lightningPool);
    slot.active = true;
    slot.life = maxLife;
    slot.maxLife = maxLife;
    slot.thickness = thickness;
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = 0.95;
    slot.mesh.position.set(x1, y1, z1);
    slot.mesh.lookAt(x2, y2, z2);
    slot.mesh.scale.set(thickness, thickness, dist);
    slot.mesh.visible = true;
  }

  private pushCallout(label: string, color: string, duration = 1.65): void {
    this.calloutLabel = label;
    this.calloutColor = color;
    this.calloutTimer = duration;
  }

  private grantWeaponXp(mode: WeaponMode, xp: number): void {
    const curLv = this.weaponLevels[mode];
    if (curLv >= 5) return;
    this.weaponXp[mode] += xp;
    const threshold = curLv * 140;
    if (this.weaponXp[mode] >= threshold) {
      this.weaponXp[mode] -= threshold;
      const nextLv = curLv + 1;
      this.weaponLevels[mode] = nextLv;
      this.audio.playRankUp();
      this.pushCallout(`${mode.toUpperCase()} RANK ${nextLv}!`, '#fde047', 2.0);
      this.spawnShockwaveRing(this.playerPos.x, 0.3, this.playerPos.z, 0xfde047, 5.5, 0.35);
    }
  }

  private triggerHazard(h: InteractiveHazardInstance, isChain = false): void {
    if (!h.armed) return;
    h.armed = false;
    h.triggerDelay = 0;
    h.chainDelay = 0;
    h.cooldown = h.maxCooldown;
    this.hazardTriggers += 1;
    this.hitmarkerTimer = 0.22;
    this.registerComboHit(85 * this.round, true);

    if (h.kind === 'shock_node') {
      this.audio.playElectricArc();
      this.spawnBurst(h.x, 3.3, h.z, 0x22d3ee, 0.45, 22);
      this.spawnShockwaveRing(h.x, 0.25, h.z, 0x22d3ee, 15.5, 0.42);
      this.shakeAmount = Math.max(this.shakeAmount, 0.3);
      this.pushCallout(isChain ? 'CHAIN ARC OVERLOAD!' : 'ARC PYLON OVERLOAD!', '#22d3ee', 1.8);

      let arcCount = 0;
      for (let i = 0; i < this.mutants.length && arcCount < 6; i++) {
        const m = this.mutants[i];
        if (m.dead) continue;
        const d = Math.hypot(m.x - h.x, m.z - h.z);
        if (d < 18.5) {
          arcCount += 1;
          m.shockTimer = 4.6;
          this.spawnLightningArc(h.x, 3.4, h.z, m.x, m.y + 1.4, m.z, 0x22d3ee, 1.5, 0.28);
          this.spawnShockwaveRing(m.x, 0.3, m.z, 0x22d3ee, 3.6, 0.25);
          const nx = d > 0.01 ? (m.x - h.x) / d : 1;
          const nz = d > 0.01 ? (m.z - h.z) / d : 0;
          this.damageMutant(m, 64 + this.round * 14, false, false, nx * 10, nz * 10, 2.0, true, 'shock');
        }
      }
      if (this.boss && this.boss.hp > 0) {
        const dBoss = Math.hypot(this.boss.x - h.x, this.boss.z - h.z);
        if (dBoss < 23) {
          this.spawnLightningArc(h.x, 3.4, h.z, this.boss.x, 5.0, this.boss.z, 0x22d3ee, 2.0, 0.34);
          this.boss.shieldTimer = Math.max(0, this.boss.shieldTimer - 2.4);
          const bDmg = 95 + this.boss.tier * 28;
          this.boss.hp = Math.max(0, this.boss.hp - bDmg);
          this.boss.hitFlash = 0.2;
          if (this.boss.hp <= 0) this.handleBossDefeated();
        }
      }
    } else if (h.kind === 'unstable_plate') {
      this.audio.playPlateRupture();
      this.spawnBurst(h.x, 1.4, h.z, 0xf97316, 0.48, 24);
      this.spawnShockwaveRing(h.x, 0.22, h.z, 0xfb923c, 9.2, 0.4);
      this.spawnDebrisBurst(h.x, 1.1, h.z, 0xf97316);
      this.shakeAmount = Math.max(this.shakeAmount, 0.36);
      this.pushCallout(isChain ? 'CHAIN PLATE ERUPTION!' : 'PLATE ERUPTION!', '#fb923c', 1.8);

      for (let i = 0; i < this.mutants.length; i++) {
        const m = this.mutants[i];
        if (m.dead) continue;
        const dx = m.x - h.x;
        const dz = m.z - h.z;
        const d = Math.hypot(dx, dz);
        if (d < 8.4) {
          const nx = d > 0.01 ? dx / d : 1;
          const nz = d > 0.01 ? dz / d : 0;
          m.airVy = Math.max(m.airVy, 15.5 + Math.random() * 4);
          m.airY = Math.max(m.airY, 0.15);
          this.damageMutant(m, 68 + this.round * 15, false, false, nx * 13, nz * 13, 2.0, true);
        }
      }
      if (this.boss && this.boss.hp > 0 && Math.hypot(this.boss.x - h.x, this.boss.z - h.z) < 10.5) {
        this.boss.hp = Math.max(0, this.boss.hp - (90 + this.boss.tier * 25));
        this.boss.hitFlash = 0.2;
        if (this.boss.hp <= 0) this.handleBossDefeated();
      }
      const pd = Math.hypot(this.playerPos.x - h.x, this.playerPos.z - h.z);
      if (pd < 4.2 && this.playerPos.y < 3.0) {
        this.verticalVel = Math.max(this.verticalVel, 18.5);
        this.airDashUsed = false;
      }
    } else if (h.kind === 'cryo_vent') {
      this.audio.playCryoVent();
      this.spawnBurst(h.x, 2.2, h.z, 0x7dd3fc, 0.5, 24);
      this.spawnShockwaveRing(h.x, 0.22, h.z, 0x7dd3fc, 11.5, 0.45);
      this.shakeAmount = Math.max(this.shakeAmount, 0.24);
      this.pushCallout(isChain ? 'CHAIN CRYO NOVA!' : 'CRYO VENT RUPTURE!', '#7dd3fc', 1.8);

      for (let i = 0; i < this.mutants.length; i++) {
        const m = this.mutants[i];
        if (m.dead) continue;
        const dx = m.x - h.x;
        const dz = m.z - h.z;
        const d = Math.hypot(dx, dz);
        if (d < 10.8) {
          m.cryoTimer = 5.4;
          const nx = d > 0.01 ? dx / d : 1;
          const nz = d > 0.01 ? dz / d : 0;
          this.damageMutant(m, 34 + this.round * 9, false, false, nx * 6, nz * 6, 2.0, true, 'cryo');
        }
      }
      // Freeze enemy projectiles inside blast radius
      for (const mp of this.mutantBioPool) {
        if (mp.active && Math.hypot(mp.mesh.position.x - h.x, mp.mesh.position.z - h.z) < 10.8) {
          mp.active = false;
          mp.mesh.visible = false;
        }
      }
      for (const bp of this.bossOrbPool) {
        if (bp.active && Math.hypot(bp.mesh.position.x - h.x, bp.mesh.position.z - h.z) < 10.8) {
          bp.active = false;
          bp.mesh.visible = false;
        }
      }
      if (this.boss && this.boss.hp > 0 && Math.hypot(this.boss.x - h.x, this.boss.z - h.z) < 12.5) {
        this.boss.hp = Math.max(0, this.boss.hp - (65 + this.boss.tier * 20));
        this.boss.hitFlash = 0.2;
        if (this.boss.hp <= 0) this.handleBossDefeated();
      }
    } else {
      // plasma_pod
      this.audio.playExplosionBlast();
      this.spawnBurst(h.x, 1.6, h.z, 0x4ade80, 0.5, 25);
      this.spawnShockwaveRing(h.x, 0.22, h.z, 0xa3e635, 10.0, 0.42);
      this.spawnDebrisBurst(h.x, 1.5, h.z, 0x4ade80);
      this.spawnAcidPool(h.x, h.z);
      this.shakeAmount = Math.max(this.shakeAmount, 0.42);
      this.pushCallout(isChain ? 'CHAIN REACTION!' : 'PLASMA DETONATION!', '#4ade80', 1.8);

      for (let i = 0; i < this.mutants.length; i++) {
        const m = this.mutants[i];
        if (m.dead) continue;
        const dx = m.x - h.x;
        const dz = m.z - h.z;
        const d = Math.hypot(dx, dz);
        if (d < 9.4) {
          const nx = d > 0.01 ? dx / d : 1;
          const nz = d > 0.01 ? dz / d : 0;
          m.airVy = Math.max(m.airVy, 10.5);
          m.airY = Math.max(m.airY, 0.15);
          this.damageMutant(m, 76 + this.round * 16, true, false, nx * 15, nz * 15, 2.0, true, 'venom');
        }
      }
      if (this.boss && this.boss.hp > 0 && Math.hypot(this.boss.x - h.x, this.boss.z - h.z) < 11.5) {
        this.boss.hp = Math.max(0, this.boss.hp - (105 + this.boss.tier * 28));
        this.boss.poisonTicksLeft = 5;
        this.boss.poisonTimer = 0.85;
        this.boss.hitFlash = 0.2;
        if (this.boss.hp <= 0) this.handleBossDefeated();
      }
    }

    // Chain-Reaction Detonation on nearby armed Shock Nodes or Plasma Pods (or Plates)
    if (this.ecosystem && (h.kind === 'plasma_pod' || h.kind === 'shock_node')) {
      const chainRange = h.kind === 'shock_node' ? 12.5 : 11.5;
      for (let hi = 0; hi < this.ecosystem.hazards.length; hi++) {
        const other = this.ecosystem.hazards[hi];
        if (!other.armed || other.id === h.id || other.chainDelay > 0) continue;
        if (Math.hypot(other.x - h.x, other.z - h.z) < chainRange) {
          other.chainDelay = 0.16;
          this.spawnLightningArc(h.x, 2.0, h.z, other.x, 2.0, other.z, 0xfde047, 1.3, 0.22);
        }
      }
    }
  }

  private executeAltFirePulse(): void {
    this.altFireCooldown = this.altFireMaxCooldown * this.getCooldownScale();
    this.audio.playAltFirePulse();
    this.shakeAmount = Math.max(this.shakeAmount, 0.26 * this.settings.screenShake);
    this.leftRecoil = Math.min(1.4, this.leftRecoil + 1.15);
    this.rightRecoil = Math.min(1.4, this.rightRecoil + 1.15);
    this.recoilBloom = 1.0;

    if (this.getStack('gravity_well') > 0) {
      const pullCenterX = this.playerPos.x + -Math.sin(this.playerHeading) * 10;
      const pullCenterZ = this.playerPos.z + -Math.cos(this.playerHeading) * 10;
      this.spawnShockwaveRing(pullCenterX, 0.4, pullCenterZ, 0xc084fc, 11, 0.36);
      for (let i = 0; i < this.mutants.length; i++) {
        const m = this.mutants[i];
        if (m.dead) continue;
        const dx = pullCenterX - m.x;
        const dz = pullCenterZ - m.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.4 && d < 16) {
          m.kbX += (dx / d) * 24;
          m.kbZ += (dz / d) * 24;
        }
      }
    }

    this._lookTarget.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
    const fwdX = this._lookTarget.x;
    const fwdY = this._lookTarget.y;
    const fwdZ = this._lookTarget.z;

    const beamEndX = this.playerPos.x + fwdX * 22;
    const beamEndY = Math.max(0.5, this.playerPos.y + 1.1 + fwdY * 22);
    const beamEndZ = this.playerPos.z + fwdZ * 22;
    this.spawnLightningArc(
      this.playerPos.x,
      this.playerPos.y + 1.0,
      this.playerPos.z,
      beamEndX,
      beamEndY,
      beamEndZ,
      0x38bdf8,
      2.2,
      0.26
    );
    this.spawnShockwaveRing(
      this.playerPos.x + fwdX * 4,
      0.35,
      this.playerPos.z + fwdZ * 4,
      0x38bdf8,
      7.5,
      0.3
    );

    // Hit mutants in forward 22m tactical cone
    for (let i = 0; i < this.mutants.length; i++) {
      const m = this.mutants[i];
      if (m.dead) continue;
      const dx = m.x - this.playerPos.x;
      const dz = m.z - this.playerPos.z;
      const d = Math.hypot(dx, dz);
      if (d < 22 && d > 0.2) {
        const dot = (dx * fwdX + dz * fwdZ) / Math.max(0.01, Math.hypot(fwdX, fwdZ) * d);
        if (dot > 0.62) {
          m.shockTimer = 3.2;
          this.spawnLightningArc(this.playerPos.x, this.playerPos.y + 1.0, this.playerPos.z, m.x, m.y + 1.4, m.z, 0x38bdf8, 1.4, 0.24);
          this.damageMutant(m, 40 + this.round * 9, false, false, (dx / d) * 18, (dz / d) * 18, 2.0, false, 'shock');
        }
      }
    }

    // Vaporize incoming projectiles in forward cone
    for (const mp of this.mutantBioPool) {
      if (!mp.active) continue;
      const dx = mp.mesh.position.x - this.playerPos.x;
      const dz = mp.mesh.position.z - this.playerPos.z;
      const d = Math.hypot(dx, dz);
      if (d < 18 && (dx * fwdX + dz * fwdZ) / Math.max(0.01, d) > 0.5) {
        mp.active = false;
        mp.mesh.visible = false;
      }
    }
    for (const bp of this.bossOrbPool) {
      if (!bp.active) continue;
      const dx = bp.mesh.position.x - this.playerPos.x;
      const dz = bp.mesh.position.z - this.playerPos.z;
      const d = Math.hypot(dx, dz);
      if (d < 18 && (dx * fwdX + dz * fwdZ) / Math.max(0.01, d) > 0.5) {
        bp.active = false;
        bp.mesh.visible = false;
      }
    }

    // Remote-detonate armed hazards in forward 26m cone
    if (this.ecosystem) {
      for (let hi = 0; hi < this.ecosystem.hazards.length; hi++) {
        const h = this.ecosystem.hazards[hi];
        if (!h.armed) continue;
        const dx = h.x - this.playerPos.x;
        const dz = h.z - this.playerPos.z;
        const d = Math.hypot(dx, dz);
        if (d < 26 && (dx * fwdX + dz * fwdZ) / Math.max(0.01, Math.hypot(fwdX, fwdZ) * d) > 0.65) {
          this.triggerHazard(h, false);
        }
      }
    }

    if (this.boss && this.boss.hp > 0) {
      const dx = this.boss.x - this.playerPos.x;
      const dz = this.boss.z - this.playerPos.z;
      const d = Math.hypot(dx, dz);
      if (d < 26 && (dx * fwdX + dz * fwdZ) / Math.max(0.01, Math.hypot(fwdX, fwdZ) * d) > 0.65) {
        this.boss.shieldTimer = Math.max(0, this.boss.shieldTimer - 1.5);
        this.boss.hp = Math.max(0, this.boss.hp - (48 + this.boss.tier * 12));
        this.boss.hitFlash = 0.16;
        if (this.boss.hp <= 0) this.handleBossDefeated();
      }
    }
  }

  private executeGroundSlam(dropHeight: number): void {
    const slamRadius = 9.8;
    const powerScale = Math.min(1.65, 1.0 + dropHeight * 0.08);
    this.audio.playGroundSlam();
    this.shakeAmount = Math.max(this.shakeAmount, 0.45);
    this.spawnShockwaveRing(this.playerPos.x, 0.24, this.playerPos.z, 0xfbbf24, slamRadius, 0.38);
    this.spawnBurst(this.playerPos.x, 0.6, this.playerPos.z, 0xf59e0b, 0.36, 18);
    this.pushCallout('GROUND SLAM!', '#fbbf24', 1.4);

    for (let i = 0; i < this.mutants.length; i++) {
      const m = this.mutants[i];
      if (m.dead) continue;
      const dx = m.x - this.playerPos.x;
      const dz = m.z - this.playerPos.z;
      const d = Math.hypot(dx, dz);
      if (d < slamRadius) {
        const nx = d > 0.01 ? dx / d : 1;
        const nz = d > 0.01 ? dz / d : 0;
        m.airVy = Math.max(m.airVy, 13.5 * powerScale);
        m.airY = Math.max(m.airY, 0.15);
        this.damageMutant(
          m,
          Math.round((48 + this.round * 11) * powerScale),
          false,
          false,
          nx * 16,
          nz * 16,
          2.0,
          false,
          'slam'
        );
      }
    }
    if (this.ecosystem) {
      for (let hi = 0; hi < this.ecosystem.hazards.length; hi++) {
        const h = this.ecosystem.hazards[hi];
        if (h.armed && Math.hypot(h.x - this.playerPos.x, h.z - this.playerPos.z) < slamRadius) {
          this.triggerHazard(h, false);
        }
      }
    }
    if (this.boss && this.boss.hp > 0 && Math.hypot(this.boss.x - this.playerPos.x, this.boss.z - this.playerPos.z) < slamRadius + this.boss.radius) {
      this.boss.hp = Math.max(0, this.boss.hp - 62 * powerScale);
      this.boss.hitFlash = 0.18;
      if (this.boss.hp <= 0) this.handleBossDefeated();
    }
  }

  private spawnCombatDrop(x: number, z: number, forcedKind?: CombatDropKind): void {
    let slot: CombatDrop | null = null;
    for (let i = 0; i < this.dropPool.length; i++) {
      if (!this.dropPool[i].active) {
        slot = this.dropPool[i];
        break;
      }
    }
    if (!slot) return;

    const roll = Math.random();
    const kind: CombatDropKind =
      forcedKind ??
      (roll < 0.34
        ? 'med'
        : roll < 0.56
        ? 'overdrive'
        : roll < 0.72
        ? 'surge'
        : roll < 0.86
        ? 'shield'
        : 'cryo');
    const mat =
      kind === 'med'
        ? this.dropMedMat
        : kind === 'overdrive'
        ? this.dropOverdriveMat
        : kind === 'surge'
        ? this.dropSurgeMat
        : kind === 'cryo'
        ? this.dropCryoMat
        : this.dropShieldMat;

    slot.active = true;
    slot.kind = kind;
    slot.x = x;
    slot.z = z;
    slot.phase = Math.random() * Math.PI * 2;
    slot.life = 16;
    slot.coreMesh.material = mat;
    slot.ringMesh.material = mat;
    slot.group.position.set(x, 1.35, z);
    slot.group.visible = true;
  }

  private spawnAcidPool(x: number, z: number): void {
    let slot: AcidPool | null = null;
    let oldest = this.acidPool[0];
    for (let i = 0; i < this.acidPool.length; i++) {
      const candidate = this.acidPool[i];
      if (!candidate.active) {
        slot = candidate;
        break;
      }
      if (candidate.life < oldest.life) {
        oldest = candidate;
      }
    }
    if (!slot) slot = oldest;

    slot.active = true;
    slot.x = x;
    slot.z = z;
    slot.radius = 3.5;
    slot.life = 3.4;
    slot.maxLife = 3.4;
    slot.tickTimer = 0.25;
    slot.mat.opacity = 0.45;
    slot.mesh.position.set(x, 0.05, z);
    slot.mesh.scale.setScalar(1);
    slot.mesh.visible = true;
  }

  private spawnDebrisBurst(x: number, y: number, z: number, colorHex: number): void {
    let spawned = false;
    for (let i = 0; i < 8; i++) {
      let slotIdx = -1;
      let oldestIdx = 0;
      for (let s = 0; s < this.debrisSlots.length; s++) {
        if (!this.debrisSlots[s].active) {
          slotIdx = s;
          break;
        }
        if (this.debrisSlots[s].life < this.debrisSlots[oldestIdx].life) {
          oldestIdx = s;
        }
      }
      if (slotIdx === -1) slotIdx = oldestIdx;

      const ds = this.debrisSlots[slotIdx];
      const ang = Math.random() * Math.PI * 2;
      const spd = 7 + Math.random() * 12;
      ds.active = true;
      ds.x = x + (Math.random() - 0.5) * 1.4;
      ds.y = y + Math.random() * 1.4;
      ds.z = z + (Math.random() - 0.5) * 1.4;
      ds.vx = Math.cos(ang) * spd;
      ds.vy = 6.5 + Math.random() * 8.5;
      ds.vz = Math.sin(ang) * spd;
      ds.ax = Math.random() * Math.PI * 2;
      ds.ay = Math.random() * Math.PI * 2;
      ds.rx = (Math.random() - 0.5) * 12;
      ds.ry = (Math.random() - 0.5) * 12;
      ds.scale = 0.65 + Math.random() * 0.9;
      ds.life = 0.95;
      ds.maxLife = 0.95;

      this._scratchColor.setHex(i % 2 === 0 ? colorHex : this.biome.secondaryHex);
      this.debrisInstancedMesh.setColorAt(slotIdx, this._scratchColor);
      spawned = true;
    }

    if (spawned) {
      if (this.debrisInstancedMesh.instanceColor) {
        this.debrisInstancedMesh.instanceColor.needsUpdate = true;
      }
      this.debrisInstancedMesh.visible = true;
    }
  }

  private acquirePoolSlot<T extends { active: boolean; life: number }>(pool: T[]): T {
    let oldest = pool[0];
    for (let i = 0; i < pool.length; i++) {
      const item = pool[i];
      if (!item.active) return item;
      if (item.life < oldest.life) oldest = item;
    }
    return oldest;
  }

  private awardCoins(baseAmount: number): void {
    const mult =
      1 +
      this.meta.upgrades.truffle_luck * 0.12 +
      this.getStack('truffle_greed') * 1.0;
    const gained = Math.max(1, Math.round(baseAmount * mult));
    this.coinsEarned += gained;
    this.meta.coins += gained;
    saveMetaProgress(this.meta);
  }

  private unlockAchievement(id: string): void {
    if (!this.meta.achievements.includes(id)) {
      this.meta.achievements.push(id);
      saveMetaProgress(this.meta);
      this.pushCallout('ACHIEVEMENT UNLOCKED!', '#fde047', 2.0);
    }
  }

  private pushFloatingDamage(
    wx: number,
    wy: number,
    wz: number,
    val: number,
    isCrit: boolean,
    label = '',
    color = '#f8fafc'
  ): void {
    if (!this.settings.showDamageNumbers) return;
    let slot: FloatingDamageSlot | null = null;
    let oldest = this.floatingPool[0];
    for (let i = 0; i < this.floatingPool.length; i++) {
      const f = this.floatingPool[i];
      if (!f.active) {
        slot = f;
        break;
      }
      if (f.life < oldest.life) oldest = f;
    }
    if (!slot) slot = oldest;
    slot.active = true;
    slot.id = this.nextFloatingId++;
    slot.value = Math.round(val);
    slot.isCrit = isCrit;
    slot.label = label;
    slot.worldX = wx + (Math.random() - 0.5) * 0.45;
    slot.worldY = wy + 0.25;
    slot.worldZ = wz + (Math.random() - 0.5) * 0.45;
    slot.life = 0.72;
    slot.maxLife = 0.72;
    slot.color = isCrit ? '#fbbf24' : color;
  }

  private spawnDiscoShards(x: number, y: number, z: number, excludeId: number): void {
    const targets: { dx: number; dy: number; dz: number; d: number }[] = [];
    for (let i = 0; i < this.mutants.length; i++) {
      const m = this.mutants[i];
      if (m.dead || m.id === excludeId) continue;
      const dx = m.x - x;
      const dy = m.y + 1.2 - y;
      const dz = m.z - z;
      const d = Math.hypot(dx, dy, dz);
      if (d < 22) targets.push({ dx, dy, dz, d });
    }
    targets.sort((a, b) => a.d - b.d);
    for (let k = 0; k < 2; k++) {
      let vx: number;
      let vy: number;
      let vz: number;
      if (targets[k]) {
        const t = targets[k];
        vx = (t.dx / t.d) * 78;
        vy = (t.dy / t.d) * 78;
        vz = (t.dz / t.d) * 78;
      } else {
        const ang = Math.random() * Math.PI * 2;
        vx = Math.cos(ang) * 74;
        vy = 2;
        vz = Math.sin(ang) * 74;
      }
      this.spawnProjBolt('scatter', x, y, z, vx, vy, vz, 0.55, 0, 2, false, true);
    }
  }

  private executeTacticalSnort(): void {
    this.snortCooldown = 4.5 * this.getCooldownScale();
    this.beamHeat = Math.max(0, this.beamHeat - 35);
    this.audio.playSnort();
    this.shakeAmount = Math.max(this.shakeAmount, 0.28 * this.settings.screenShake);
    this.spawnShockwaveRing(this.playerPos.x, 0.35, this.playerPos.z, 0xfbbf24, 8.8, 0.32);
    this.spawnBurst(this.playerPos.x, 1.2, this.playerPos.z, 0xfb923c, 0.34, 18);
    this.pushCallout('TACTICAL SNORT!', '#fbbf24', 1.25);

    const snortRange = 8.8 * (this.hasSynergy('Crowd Shredder') ? 1.25 : 1.0);
    for (let i = 0; i < this.mutants.length; i++) {
      const m = this.mutants[i];
      if (m.dead) continue;
      const dx = m.x - this.playerPos.x;
      const dz = m.z - this.playerPos.z;
      const d = Math.hypot(dx, dz);
      if (d < snortRange) {
        const nx = d > 0.01 ? dx / d : 1;
        const nz = d > 0.01 ? dz / d : 0;
        m.stunTimer = Math.max(m.stunTimer, 1.1);
        this.damageMutant(m, 18 + this.round * 4, false, false, nx * 20, nz * 20, 2.0, false, 'slam');
      }
    }
    for (const mp of this.mutantBioPool) {
      if (mp.active && Math.hypot(mp.mesh.position.x - this.playerPos.x, mp.mesh.position.z - this.playerPos.z) < 9.5) {
        mp.active = false;
        mp.mesh.visible = false;
      }
    }
    for (const bp of this.bossOrbPool) {
      if (bp.active && Math.hypot(bp.mesh.position.x - this.playerPos.x, bp.mesh.position.z - this.playerPos.z) < 9.5) {
        bp.active = false;
        bp.mesh.visible = false;
      }
    }
    this.registerComboHit(35, false);
  }

  private updateOrbitalAndDrone(dt: number, elapsed: number): void {
    const haloStacks = this.getStack('orbital_halo');
    if (haloStacks > 0) {
      this.orbitalRig.group.visible = true;
      this.orbitalRig.group.position.set(this.playerPos.x, this.playerPos.y + 0.1, this.playerPos.z);
      this.orbitalRig.group.rotation.y += dt * (4.2 + haloStacks * 1.1);
      const activeBlades = Math.min(3, haloStacks);
      for (let i = 0; i < this.orbitalRig.blades.length; i++) {
        const bl = this.orbitalRig.blades[i];
        if (i < activeBlades) {
          bl.visible = true;
          const a = (i / activeBlades) * Math.PI * 2;
          bl.position.set(Math.cos(a) * 3.2, 0, Math.sin(a) * 3.2);
          bl.rotation.y = -a;
        } else {
          bl.visible = false;
        }
      }
      this.orbitalHitTimer -= dt;
      if (this.orbitalHitTimer <= 0) {
        this.orbitalHitTimer = 0.24;
        const sliceR = 3.6 * (this.hasSynergy('Crowd Shredder') ? 1.25 : 1.0);
        for (let mi = 0; mi < this.mutants.length; mi++) {
          const m = this.mutants[mi];
          if (m.dead) continue;
          const dx = m.x - this.playerPos.x;
          const dz = m.z - this.playerPos.z;
          const d = Math.hypot(dx, dz);
          if (d < sliceR) {
            const nx = d > 0.01 ? dx / d : 1;
            const nz = d > 0.01 ? dz / d : 0;
            this.damageMutant(m, 16 * haloStacks, false, false, nx * 8, nz * 8);
            this.spawnBurst(m.x, 1.3, m.z, 0x38bdf8, 0.2, 8);
          }
        }
      }
    }

    const droneStacks = this.getStack('micro_drone');
    if (droneStacks > 0) {
      this.droneRig.group.visible = true;
      const leftX = -Math.cos(this.playerHeading) * 1.15;
      const leftZ = Math.sin(this.playerHeading) * 1.15;
      this.droneRig.group.position.set(
        this.playerPos.x + leftX,
        this.playerPos.y + 1.25 + Math.sin(elapsed * 4.5) * 0.14,
        this.playerPos.z + leftZ
      );
      this.droneRig.coreMesh.rotation.y += dt * 3.4;
      this.droneRig.ringMesh.rotation.z -= dt * 4.2;
      this.droneTimer -= dt;
      if (this.droneTimer <= 0) {
        this.droneTimer = Math.max(0.32, 0.9 - droneStacks * 0.16);
        let best: MutantHumanInstance | null = null;
        let bestD = 26;
        for (let mi = 0; mi < this.mutants.length; mi++) {
          const m = this.mutants[mi];
          if (m.dead) continue;
          const d = Math.hypot(m.x - this.playerPos.x, m.z - this.playerPos.z);
          if (d < bestD) {
            bestD = d;
            best = m;
          }
        }
        const dp = this.droneRig.group.position;
        if (best) {
          this.spawnLightningArc(dp.x, dp.y, dp.z, best.x, best.y + 1.3, best.z, 0x38bdf8, 1.1, 0.18);
          this.damageMutant(best, 18 * droneStacks, false, false, 0, 0, 2.0, false, 'shock');
          if (this.hasSynergy('Tesla Network')) {
            for (let oi = 0; oi < this.mutants.length; oi++) {
              const oth = this.mutants[oi];
              if (!oth.dead && oth.id !== best.id && Math.hypot(oth.x - best.x, oth.z - best.z) < 10) {
                this.spawnLightningArc(best.x, best.y + 1.3, best.z, oth.x, oth.y + 1.3, oth.z, 0x38bdf8, 0.9, 0.16);
                this.damageMutant(oth, 14 * droneStacks, false, false, 0, 0, 2.0, false, 'shock');
                break;
              }
            }
          }
        } else if (this.boss && this.boss.hp > 0) {
          this.spawnLightningArc(dp.x, dp.y, dp.z, this.boss.x, 4.5, this.boss.z, 0x38bdf8, 1.3, 0.2);
          this.boss.hp = Math.max(0, this.boss.hp - 18 * droneStacks);
          this.boss.hitFlash = 0.08;
          if (this.boss.hp <= 0) this.handleBossDefeated();
        }
      }
    }
  }

  private queueEchoShot(mode: WeaponMode, dirX: number, dirY: number, dirZ: number): void {
    for (let i = 0; i < this.echoQueue.length; i++) {
      if (!this.echoQueue[i].active) {
        const s = this.echoQueue[i];
        s.active = true;
        s.delay = 0.24;
        s.mode = mode;
        s.dirX = dirX;
        s.dirY = dirY;
        s.dirZ = dirZ;
        return;
      }
    }
  }

  private updateEchoQueue(dt: number): void {
    for (let i = 0; i < this.echoQueue.length; i++) {
      const s = this.echoQueue[i];
      if (!s.active) continue;
      s.delay -= dt;
      if (s.delay <= 0) {
        s.active = false;
        const speed = s.mode === 'rail' ? 220 : s.mode === 'scatter' ? 98 : s.mode === 'venom' ? 70 : 112;
        const bounces = this.getStack('ricochet_prisms') * 2 + (this.waveEventName === 'Ricochet Surge' ? 2 : 0);
        this.spawnProjBolt(
          s.mode,
          this.camera.position.x,
          this.camera.position.y - 0.18,
          this.camera.position.z,
          s.dirX * speed,
          s.dirY * speed,
          s.dirZ * speed,
          s.mode === 'scatter' ? 0.85 : s.mode === 'rail' ? 1.5 : 1.9,
          s.mode === 'rail' ? 2 : 0,
          s.mode === 'laser' || s.mode === 'scatter' ? bounces : 0,
          true,
          false
        );
      }
    }
  }

  private applySubtleAimAssist(dir: THREE.Vector3): void {
    if (!this.settings.aimAssist) return;
    let bestDot = 0.982;
    let tx = 0;
    let ty = 0;
    let tz = 0;
    let found = false;
    for (let i = 0; i < this.mutants.length; i++) {
      const m = this.mutants[i];
      if (m.dead) continue;
      const dx = m.x - this.camera.position.x;
      const dy = m.headY - 0.2 - this.camera.position.y;
      const dz = m.z - this.camera.position.z;
      const d = Math.hypot(dx, dy, dz);
      if (d < 1 || d > 95) continue;
      const dot = (dx * dir.x + dy * dir.y + dz * dir.z) / d;
      if (dot > bestDot) {
        bestDot = dot;
        tx = dx / d;
        ty = dy / d;
        tz = dz / d;
        found = true;
      }
    }
    if (!found && this.boss && this.boss.hp > 0) {
      const dx = this.boss.x - this.camera.position.x;
      const dy = 5.0 - this.camera.position.y;
      const dz = this.boss.z - this.camera.position.z;
      const d = Math.hypot(dx, dy, dz);
      if (d > 1) {
        const dot = (dx * dir.x + dy * dir.y + dz * dir.z) / d;
        if (dot > bestDot) {
          tx = dx / d;
          ty = dy / d;
          tz = dz / d;
          found = true;
        }
      }
    }
    if (found) {
      dir.set(
        THREE.MathUtils.lerp(dir.x, tx, 0.38),
        THREE.MathUtils.lerp(dir.y, ty, 0.38),
        THREE.MathUtils.lerp(dir.z, tz, 0.38)
      ).normalize();
    }
  }

  private spawnProjBolt(
    kind: WeaponMode,
    ox: number,
    oy: number,
    oz: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    pierce: number,
    bounces: number,
    isEcho: boolean,
    isDisco: boolean
  ): void {
    const pool =
      kind === 'laser'
        ? this.laserPool
        : kind === 'venom'
        ? this.venomPool
        : kind === 'scatter'
        ? this.scatterPool
        : this.railPool;
    const slot = this.acquirePoolSlot(pool);
    slot.active = true;
    slot.kind = kind;
    slot.vx = vx;
    slot.vy = vy;
    slot.vz = vz;
    slot.life = life;
    slot.pierceLeft = pierce;
    slot.bouncesLeft = bounces;
    slot.maxBounces = bounces;
    slot.bounceCount = 0;
    slot.isEcho = isEcho;
    slot.isDisco = isDisco;
    slot.lastHitId = -1;
    slot.mesh.position.set(ox, oy, oz);
    if (kind !== 'venom') {
      slot.mesh.lookAt(ox + vx, oy + vy, oz + vz);
    }
    const widthBonus = 1 + this.getStack('mega_snout') * 0.3;
    slot.mesh.scale.set(
      isDisco ? 0.6 : kind === 'laser' || kind === 'rail' ? widthBonus : 1,
      isDisco ? 0.6 : kind === 'laser' || kind === 'rail' ? widthBonus : 1,
      1
    );
    slot.mesh.visible = true;
  }

  private fireWeapon(): void {
    const mode = this.input.weaponMode;
    const isOverdrive = this.overdriveTimer > 0;
    const lv = this.weaponLevels[mode];
    const levelRateMult = 1 / (1 + (lv - 1) * 0.07);
    const perkRateBoost =
      1 +
      this.getStack('blind_spot_crit') * 0.12 +
      this.getStack('mega_snout') * 0.25 +
      (this.hasSynergy('God-Pig Surge') ? 0.2 : 0) +
      (this.waveEventName === 'Overclocked' ? 0.22 : 0);
    const rateMult = ((isOverdrive ? 0.58 : 1.0) * levelRateMult) / perkRateBoost;
    const baseCd =
      mode === 'laser'
        ? 0.145
        : mode === 'venom'
        ? 0.31
        : mode === 'scatter'
        ? 0.42
        : 0.55;
    this.weaponCooldown = baseCd * rateMult;

    if (mode === 'laser' || mode === 'rail') {
      this.beamHeat = Math.min(100, this.beamHeat + (mode === 'rail' ? 14 : 7));
    }

    this.camera.updateMatrixWorld(true);
    this._lookTarget.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
    this.applySubtleAimAssist(this._lookTarget);
    const aimPointX = this.camera.position.x + this._lookTarget.x * 95;
    const aimPointY = this.camera.position.y + this._lookTarget.y * 95;
    const aimPointZ = this.camera.position.z + this._lookTarget.z * 95;

    if (this.fpsRig) {
      this.fpsRig.group.updateMatrixWorld(true);
      this.fpsRig.leftMuzzleTip.getWorldPosition(this._vec3A);
      this.fpsRig.rightMuzzleTip.getWorldPosition(this._vec3B);
    } else {
      this._vec3A.copy(this.camera.position);
      this._vec3B.copy(this.camera.position);
    }

    const bounces =
      this.getStack('ricochet_prisms') * 2 +
      (this.waveEventName === 'Ricochet Surge' ? 2 : 0);
    const extraPierce = this.getStack('mega_snout');
    const splitStacks = this.getStack('split_fan');
    const rightX = Math.cos(this.playerHeading);
    const rightZ = -Math.sin(this.playerHeading);

    if (mode === 'laser') {
      const speed = isOverdrive ? 124 : 108;
      for (let barrel = 0; barrel < 2; barrel++) {
        const pos = barrel === 0 ? this._vec3A : this._vec3B;
        const dx = aimPointX - pos.x;
        const dy = aimPointY - pos.y;
        const dz = aimPointZ - pos.z;
        const len = Math.max(0.01, Math.hypot(dx, dy, dz));
        const fx = dx / len;
        const fy = dy / len;
        const fz = dz / len;
        this.spawnProjBolt(
          'laser',
          pos.x,
          pos.y,
          pos.z,
          fx * speed,
          fy * speed,
          fz * speed,
          2.0,
          (isOverdrive ? 1 : 0) + extraPierce,
          bounces,
          false,
          false
        );
        if (splitStacks > 0 && barrel === 0) {
          for (let s = 1; s <= splitStacks; s++) {
            const ang = s * 0.085;
            this.spawnProjBolt('laser', pos.x, pos.y, pos.z, (fx + rightX * ang) * speed, fy * speed, (fz + rightZ * ang) * speed, 1.7, extraPierce, bounces, false, false);
            this.spawnProjBolt('laser', pos.x, pos.y, pos.z, (fx - rightX * ang) * speed, fy * speed, (fz - rightZ * ang) * speed, 1.7, extraPierce, bounces, false, false);
          }
        }
      }
      if (this.getStack('laser_echo') > 0) {
        this.queueEchoShot('laser', this._lookTarget.x, this._lookTarget.y, this._lookTarget.z);
      }
      this.leftRecoil = Math.min(1.25, this.leftRecoil + 0.85);
      this.rightRecoil = Math.min(1.25, this.rightRecoil + 0.85);
      this.leftRecoilVel = 6.2;
      this.rightRecoilVel = 6.2;
      this.camRecoilPitch = Math.min(0.055, this.camRecoilPitch + 0.016);
      this.recoilBloom = Math.min(1, this.recoilBloom + 0.48);
      this.muzzleFlashTimer = 0.085;
      if (this.fpsRig) {
        const pal = BEAM_PALETTES[this.settings.beamColor] ?? BEAM_PALETTES.cyan;
        this.fpsRig.muzzleFlashMat.color.setHex(isOverdrive ? 0xfde047 : pal.primaryHex);
        this.fpsRig.leftMuzzleFlash.visible = true;
        this.fpsRig.rightMuzzleFlash.visible = true;
        this.fpsRig.leftMuzzleFlash.rotation.z = Math.random() * Math.PI;
        this.fpsRig.rightMuzzleFlash.rotation.z = Math.random() * Math.PI;
      }
      this.muzzleLight.color.setHex(isOverdrive ? 0xfbbf24 : this.laserMat.color.getHex());
      this.muzzleLight.intensity = 4.6;
      this.shakeAmount = Math.max(this.shakeAmount, 0.085 * this.settings.screenShake);
      this.audio.playLaser(isOverdrive);
    } else if (mode === 'venom') {
      const speed = isOverdrive ? 76 : 66;
      const useLeft = this.venomBarrelToggle < 0;
      this.venomBarrelToggle = useLeft ? 1 : -1;
      const origin = useLeft ? this._vec3A : this._vec3B;
      const dx = aimPointX - origin.x;
      const dy = aimPointY - origin.y;
      const dz = aimPointZ - origin.z;
      const len = Math.max(0.01, Math.hypot(dx, dy, dz));
      this.spawnProjBolt('venom', origin.x, origin.y, origin.z, (dx / len) * speed, (dy / len) * speed, (dz / len) * speed, 2.1, 0, 0, false, false);
      if (this.getStack('laser_echo') > 0) {
        this.queueEchoShot('venom', this._lookTarget.x, this._lookTarget.y, this._lookTarget.z);
      }

      if (useLeft) {
        this.leftRecoil = Math.min(1.35, this.leftRecoil + 1.05);
        this.leftRecoilVel = 7.4;
      } else {
        this.rightRecoil = Math.min(1.35, this.rightRecoil + 1.05);
        this.rightRecoilVel = 7.4;
      }
      this.camRecoilPitch = Math.min(0.075, this.camRecoilPitch + 0.026);
      this.recoilBloom = Math.min(1, this.recoilBloom + 0.65);
      this.muzzleFlashTimer = 0.095;
      if (this.fpsRig) {
        this.fpsRig.muzzleFlashMat.color.setHex(0x4ade80);
        this.fpsRig.leftMuzzleFlash.visible = useLeft;
        this.fpsRig.rightMuzzleFlash.visible = !useLeft;
        this.fpsRig.leftMuzzleFlash.rotation.z = Math.random() * Math.PI;
        this.fpsRig.rightMuzzleFlash.rotation.z = Math.random() * Math.PI;
      }
      this.muzzleLight.color.setHex(0x4ade80);
      this.muzzleLight.intensity = 5.0;
      this.shakeAmount = Math.max(this.shakeAmount, 0.135 * this.settings.screenShake);
      this.audio.playVenom();
    } else if (mode === 'scatter') {
      const speed = isOverdrive ? 112 : 96;
      const useLeft = this.venomBarrelToggle < 0;
      this.venomBarrelToggle = useLeft ? 1 : -1;
      const origin = useLeft ? this._vec3A : this._vec3B;
      const baseDx = aimPointX - origin.x;
      const baseDy = aimPointY - origin.y;
      const baseDz = aimPointZ - origin.z;
      const baseLen = Math.max(0.01, Math.hypot(baseDx, baseDy, baseDz));
      const fwdX = baseDx / baseLen;
      const fwdY = baseDy / baseLen;
      const fwdZ = baseDz / baseLen;

      for (let p = 0; p < 5; p++) {
        const yawSpread = (p - 2) * 0.055 + (Math.random() - 0.5) * 0.018;
        const pitchSpread = (Math.random() - 0.5) * 0.04;
        const sx = fwdX + rightX * yawSpread;
        const sy = fwdY + pitchSpread;
        const sz = fwdZ + rightZ * yawSpread;
        const sLen = Math.max(0.01, Math.hypot(sx, sy, sz));
        this.spawnProjBolt('scatter', origin.x, origin.y, origin.z, (sx / sLen) * speed, (sy / sLen) * speed, (sz / sLen) * speed, 0.9, extraPierce, bounces, false, false);
      }

      this.leftRecoil = Math.min(1.4, this.leftRecoil + (useLeft ? 1.2 : 0.45));
      this.rightRecoil = Math.min(1.4, this.rightRecoil + (useLeft ? 0.45 : 1.2));
      this.leftRecoilVel = 8.4;
      this.rightRecoilVel = 8.4;
      this.camRecoilPitch = Math.min(0.09, this.camRecoilPitch + 0.036);
      this.recoilBloom = Math.min(1, this.recoilBloom + 0.85);
      this.muzzleFlashTimer = 0.1;
      if (this.fpsRig) {
        this.fpsRig.muzzleFlashMat.color.setHex(0xfb923c);
        this.fpsRig.leftMuzzleFlash.visible = useLeft;
        this.fpsRig.rightMuzzleFlash.visible = !useLeft;
        this.fpsRig.leftMuzzleFlash.rotation.z = Math.random() * Math.PI;
        this.fpsRig.rightMuzzleFlash.rotation.z = Math.random() * Math.PI;
      }
      this.muzzleLight.color.setHex(0xfb923c);
      this.muzzleLight.intensity = 5.6;
      this.shakeAmount = Math.max(this.shakeAmount, 0.22 * this.settings.screenShake);
      this.audio.playScatterShot();
    } else {
      const speed = isOverdrive ? 245 : 220;
      const useLeft = this.venomBarrelToggle < 0;
      this.venomBarrelToggle = useLeft ? 1 : -1;
      const origin = useLeft ? this._vec3A : this._vec3B;
      const dx = aimPointX - origin.x;
      const dy = aimPointY - origin.y;
      const dz = aimPointZ - origin.z;
      const len = Math.max(0.01, Math.hypot(dx, dy, dz));
      const fx = dx / len;
      const fy = dy / len;
      const fz = dz / len;
      this.spawnProjBolt('rail', origin.x, origin.y, origin.z, fx * speed, fy * speed, fz * speed, 1.5, (isOverdrive ? 4 : 3) + extraPierce, bounces > 0 ? 1 : 0, false, false);
      if (splitStacks > 0) {
        this.spawnProjBolt('rail', origin.x, origin.y, origin.z, (fx + rightX * 0.07) * speed, fy * speed, (fz + rightZ * 0.07) * speed, 1.35, 2 + extraPierce, 0, false, false);
        this.spawnProjBolt('rail', origin.x, origin.y, origin.z, (fx - rightX * 0.07) * speed, fy * speed, (fz - rightZ * 0.07) * speed, 1.35, 2 + extraPierce, 0, false, false);
      }
      if (this.getStack('laser_echo') > 0) {
        this.queueEchoShot('rail', this._lookTarget.x, this._lookTarget.y, this._lookTarget.z);
      }

      this.leftRecoil = Math.min(1.45, this.leftRecoil + 1.25);
      this.rightRecoil = Math.min(1.45, this.rightRecoil + 1.25);
      this.leftRecoilVel = 9.0;
      this.rightRecoilVel = 9.0;
      this.camRecoilPitch = Math.min(0.095, this.camRecoilPitch + 0.042);
      this.recoilBloom = Math.min(1, this.recoilBloom + 0.9);
      this.muzzleFlashTimer = 0.11;
      if (this.fpsRig) {
        this.fpsRig.muzzleFlashMat.color.setHex(0xfacc15);
        this.fpsRig.leftMuzzleFlash.visible = true;
        this.fpsRig.rightMuzzleFlash.visible = true;
        this.fpsRig.leftMuzzleFlash.rotation.z = Math.random() * Math.PI;
        this.fpsRig.rightMuzzleFlash.rotation.z = Math.random() * Math.PI;
      }
      this.muzzleLight.color.setHex(0xfacc15);
      this.muzzleLight.intensity = 6.2;
      this.shakeAmount = Math.max(this.shakeAmount, 0.25 * this.settings.screenShake);
      this.audio.playRailShot();
    }
  }

  private damageMutant(
    m: MutantHumanInstance,
    amount: number,
    isVenom: boolean,
    isCrit = false,
    knockbackX = 0,
    knockbackZ = 0,
    critMultiplier = 2.0,
    fromHazard = false,
    sourceKind: 'normal' | 'venom' | 'shock' | 'cryo' | 'slam' | 'scatter' = 'normal',
    isBankShot = false,
    fromProc = false
  ): void {
    if (m.dead) return;
    let comboBonus = 1.0;
    if (m.shockTimer > 0 && (sourceKind === 'normal' || sourceKind === 'scatter')) {
      comboBonus = 1.45;
      for (let ai = 0; ai < this.mutants.length; ai++) {
        const cand = this.mutants[ai];
        if (!cand.dead && cand.id !== m.id && Math.hypot(cand.x - m.x, cand.z - m.z) < 9.5) {
          cand.hp -= 24;
          cand.hitFlash = 0.12;
          this.spawnLightningArc(m.x, m.y + 1.3, m.z, cand.x, cand.y + 1.3, cand.z, 0x38bdf8, 1.1, 0.18);
          break;
        }
      }
    }
    if (m.cryoTimer > 0 && (sourceKind === 'scatter' || sourceKind === 'slam')) {
      comboBonus = Math.max(comboBonus, 1.75);
      m.cryoTimer = 0;
      m.wasCryoFrozen = false;
      m.cryoCageMesh.visible = false;
      this.spawnShockwaveRing(m.x, 0.35, m.z, 0x7dd3fc, 4.5, 0.28);
      this.spawnBurst(m.x, 1.5, m.z, 0xbae6fd, 0.48, 20);
      this.spawnDebrisBurst(m.x, 1.4, m.z, 0x7dd3fc);
      if (!fromHazard) this.pushCallout('CRYO SHATTER!', '#7dd3fc', 1.2);
    }

    const heatStacks = this.getStack('thermal_overdrive');
    const heatMult =
      heatStacks > 0
        ? 1 +
          (this.beamHeat / 100) *
            (0.55 * heatStacks) *
            (this.hasSynergy('Solar Meltdown') ? 1.25 : 1.0)
        : 1.0;
    if (heatStacks > 0 && this.beamHeat >= 45 && !fromProc) {
      m.poisonTicksLeft = Math.max(m.poisonTicksLeft, 2);
      m.poisonTimer = 0.75;
    }

    const cryoStacks = this.getStack('cryo_crack');
    let cryoBonus = 1.0;
    if (cryoStacks > 0 && !fromProc) {
      if (m.cryoTimer > 0) {
        cryoBonus = 1 + 0.8 * cryoStacks * (this.hasSynergy('Solar Meltdown') ? 1.25 : 1.0);
      }
      m.cryoTimer = Math.max(m.cryoTimer, 2.2 * cryoStacks);
    }

    const execStacks = this.getStack('execution_beam');
    const isExec = execStacks > 0 && m.hp / m.maxHp <= 0.35;
    const execMult = isExec ? 1 + 0.65 * execStacks : 1.0;

    const metaCaliberMult = 1 + this.meta.upgrades.laser_caliber * 0.08;
    const critPerkBonus =
      this.getStack('blind_spot_crit') * 0.55 +
      (this.hasSynergy('God-Pig Surge') ? 0.2 : 0);
    const effCritMult = critMultiplier + critPerkBonus;

    let dmgScale =
      (this.overdriveTimer > 0 ? 1.25 : 1.0) *
      comboBonus *
      heatMult *
      cryoBonus *
      execMult *
      metaCaliberMult;

    if (!fromProc && this.getStack('static_charge') > 0 && this.staticCharge >= 35) {
      const dischargeDmg = (this.staticCharge / 100) * (36 * this.getStack('static_charge'));
      this.staticCharge = 0;
      dmgScale *= 1.25;
      this.audio.playElectricArc();
      for (let ai = 0; ai < this.mutants.length; ai++) {
        const cand = this.mutants[ai];
        if (!cand.dead && cand.id !== m.id && Math.hypot(cand.x - m.x, cand.z - m.z) < 11) {
          this.spawnLightningArc(m.x, m.y + 1.4, m.z, cand.x, cand.y + 1.4, cand.z, 0x38bdf8, 1.3, 0.22);
          this.damageMutant(cand, dischargeDmg, false, false, 0, 0, 2.0, false, 'shock', false, true);
          break;
        }
      }
    }

    const finalDmg = amount * (isCrit ? effCritMult : 1.0) * dmgScale;
    m.hp -= finalDmg;
    m.hitFlash = 0.14;
    m.staggerPitch = Math.min(0.66, m.staggerPitch + (isCrit ? 0.44 : 0.22));
    m.hitHeadPitch = Math.min(0.75, m.hitHeadPitch + (isCrit ? 0.65 : 0.25));
    m.jawOpen = Math.max(m.jawOpen, isCrit ? 0.72 : 0.4);

    this.pushFloatingDamage(
      m.x,
      m.headY + 0.3,
      m.z,
      finalDmg,
      isCrit || isBankShot,
      isBankShot ? 'BANK' : isExec ? 'EXEC' : '',
      isBankShot ? '#f472b6' : sourceKind === 'shock' ? '#38bdf8' : sourceKind === 'venom' ? '#4ade80' : '#f8fafc'
    );

    if (!fromHazard && !fromProc) {
      this.grantWeaponXp(this.input.weaponMode, isCrit ? 22 : 12);
      this.shotHitCounter += 1;
      const chainStacks = this.getStack('chain_arc_laser');
      if (chainStacks > 0 && this.shotHitCounter % 3 === 0) {
        let jumps = 0;
        for (let ai = 0; ai < this.mutants.length && jumps < 3; ai++) {
          const cand = this.mutants[ai];
          if (!cand.dead && cand.id !== m.id && Math.hypot(cand.x - m.x, cand.z - m.z) < 12) {
            cand.shockTimer = 3.2;
            this.spawnLightningArc(m.x, m.y + 1.4, m.z, cand.x, cand.y + 1.4, cand.z, 0x38bdf8, 1.15, 0.2);
            this.damageMutant(cand, 18 * chainStacks, false, false, 0, 0, 2.0, false, 'shock', false, true);
            jumps += 1;
          }
        }
      }
      if (this.getStack('disco_prism') > 0 && sourceKind !== 'scatter') {
        this.spawnDiscoShards(m.x, m.y + 1.3, m.z, m.id);
      }
    }

    if (!isVenom && m.poisonTicksLeft > 0 && !fromProc) {
      m.poisonTicksLeft = 0;
      this.spawnShockwaveRing(m.x, 0.4, m.z, 0xfb923c, 5.2, 0.34);
      this.spawnBurst(m.x, 1.4, m.z, 0xfb923c, 0.36, 16);
      this.audio.playExplosionBlast();
      for (let oi = 0; oi < this.mutants.length; oi++) {
        const other = this.mutants[oi];
        if (other.dead || other.id === m.id) continue;
        if (Math.hypot(other.x - m.x, other.z - m.z) < 4.8) {
          other.hp -= 26;
          other.hitFlash = 0.14;
        }
      }
    }

    const repulsorBoost = 1 + this.getStack('repulsor_blast') * 0.6;
    const kbFactor = (1 - m.kbResist) * repulsorBoost;
    const kbMag = Math.hypot(knockbackX, knockbackZ);
    if (kbMag > 0.05) {
      const kx = knockbackX / kbMag;
      const kz = knockbackZ / kbMag;
      const rightX = Math.cos(m.facingAngle);
      const rightZ = -Math.sin(m.facingAngle);
      const lateralImpact = kx * rightX + kz * rightZ;
      m.hitYawImpulse = THREE.MathUtils.clamp(
        m.hitYawImpulse + lateralImpact * (isCrit ? 0.55 : 0.34) * (1 - m.kbResist),
        -0.75,
        0.75
      );
      m.hitRollImpulse = THREE.MathUtils.clamp(
        m.hitRollImpulse - lateralImpact * 0.32 * (1 - m.kbResist),
        -0.45,
        0.45
      );
    }

    m.kbX += knockbackX * kbFactor;
    m.kbZ += knockbackZ * kbFactor;
    if (isVenom) {
      m.poisonTicksLeft = 4;
      m.poisonTimer = 0.75;
    }

    if (m.enrageLowHp && !m.enragedActive && m.hp > 0 && m.hp <= m.maxHp * 0.5) {
      m.enragedActive = true;
      m.speed *= 1.32;
      this.spawnShockwaveRing(m.x, 0.3, m.z, 0xfb7185, 3.6, 0.28);
    }

    if (m.blinkOnHit && m.blinkCooldown <= 0 && m.hp > 0) {
      m.blinkCooldown = 2.6;
      this.spawnShockwaveRing(m.x, 0.8, m.z, 0xe879f9, 3.0, 0.25);
      const sideSign = Math.random() < 0.5 ? -1 : 1;
      const toPx = this.playerPos.x - m.x;
      const toPz = this.playerPos.z - m.z;
      const dLen = Math.max(0.01, Math.hypot(toPx, toPz));
      m.x += (-toPz / dLen) * sideSign * 5.5;
      m.z += (toPx / dLen) * sideSign * 5.5;
      if (this.resolveOctagonBounds(m.x, m.z, this.biome.arenaRadius - 2.5)) {
        m.x = this._octRes.x;
        m.z = this._octRes.z;
      }
      this.spawnShockwaveRing(m.x, 0.8, m.z, 0xe879f9, 3.2, 0.25);
    }

    const hpRatio = THREE.MathUtils.clamp(m.hp / m.maxHp, 0, 1);
    m.hpBarGroup.visible = true;
    m.hpFillMesh.scale.x = Math.max(0.02, hpRatio);
    m.hpFillMesh.position.x = -(1 - hpRatio) * 0.63;
    if (hpRatio < 0.35 && !m.isLowHpBar) {
      m.isLowHpBar = true;
      m.hpFillMesh.material = m.cache.hpLowMat;
    }

    if (isCrit) {
      this.critHitTimer = 0.24;
      this.armorHp = Math.min(this.maxArmorHp, this.armorHp + 3);
      this.audio.playHeadshot();
      this.audio.playHitConfirm(true);
      this.spawnShockwaveRing(m.x, m.headY, m.z, 0xfbbf24, 2.6, 0.22);
    } else {
      this.audio.playHitConfirm(false);
    }

    this.registerComboHit((isCrit ? 45 : 25) * this.round, true);

    if (m.hp <= 0) {
      m.dead = true;
      m.hpBarGroup.visible = false;
      m.deathTimer = 0.62;
      if (m.sniperLine) m.sniperLine.visible = false;
      m.cryoCageMesh.visible = false;
      if (m.cryoTimer > 0 || m.wasCryoFrozen) {
        m.cryoTimer = 0;
        m.wasCryoFrozen = false;
        this.spawnBurst(m.x, 1.5, m.z, 0xbae6fd, 0.48, 18);
        this.spawnDebrisBurst(m.x, 1.4, m.z, 0x7dd3fc);
      }
      if (kbMag > 0.05) {
        m.deathDirX = knockbackX / kbMag;
        m.deathDirZ = knockbackZ / kbMag;
      } else {
        const dx = m.x - this.playerPos.x;
        const dz = m.z - this.playerPos.z;
        const d = Math.max(0.01, Math.hypot(dx, dz));
        m.deathDirX = dx / d;
        m.deathDirZ = dz / d;
      }
      m.deathSpin = (m.hitYawImpulse >= 0 ? 1 : -1) * (2.6 + Math.random() * 2.2);

      this.mutantsEliminated += 1;
      this.meta.totalKills += 1;
      if (!this.meta.discoveredVariants.includes(m.variantId)) {
        this.meta.discoveredVariants.push(m.variantId);
      }
      if (isBankShot) {
        this.bankKills += 1;
        this.meta.totalBankKills += 1;
        this.awardCoins(6);
        this.pushCallout('BANK SHOT KILL!', '#f472b6', 1.45);
        if (this.meta.totalBankKills >= 5) this.unlockAchievement('bank_master');
      }
      if (fromHazard) {
        this.hazardKills += 1;
        this.meta.totalHazardKills += 1;
        if (this.meta.totalHazardKills >= 10) this.unlockAchievement('trap_genius');
      } else {
        this.grantWeaponXp(this.input.weaponMode, 36);
      }
      if (this.meta.totalKills >= 10) this.unlockAchievement('first_blood');

      if (m.goldenApex) {
        this.meta.goldenKills += 1;
        this.awardCoins(32);
        this.audio.playGoldenDrop();
        this.pushCallout('GOLDEN APEX +32 COINS!', '#fde047', 1.85);
        this.unlockAchievement('golden_hunter');
      } else if (!m.isHatchling) {
        this.awardCoins(m.archetype === 'brute' ? 5 : 3);
      }

      const vampStacks = this.getStack('vampiric_siphon');
      const bloodSyn = this.hasSynergy('Blood Reactor') ? 5 : 0;
      if (vampStacks > 0 || bloodSyn > 0) {
        this.armorHp = Math.min(this.maxArmorHp, this.armorHp + vampStacks * 6 + bloodSyn);
        this.shieldHp = Math.min(this.maxShieldHp, this.shieldHp + vampStacks * 5);
      }

      const sonicStacks = this.getStack('sonic_boom');
      if (sonicStacks > 0 && !fromProc) {
        const sonicR = 6.2 * (this.hasSynergy('Crowd Shredder') ? 1.25 : 1.0);
        this.spawnShockwaveRing(m.x, 0.3, m.z, 0x38bdf8, sonicR, 0.34);
        for (let oi = 0; oi < this.mutants.length; oi++) {
          const other = this.mutants[oi];
          if (other.dead || other.id === m.id) continue;
          const bdx = other.x - m.x;
          const bdz = other.z - m.z;
          const bd = Math.hypot(bdx, bdz);
          if (bd < sonicR) {
            const nx = bd > 0.01 ? bdx / bd : 1;
            const nz = bd > 0.01 ? bdz / bd : 0;
            this.damageMutant(other, 20 * sonicStacks, false, false, nx * 16, nz * 16, 2.0, false, 'slam', false, true);
          }
        }
      }

      if (m.splitter && !m.isHatchling && this.mutants.length < 38) {
        const spec = MUTANT_VARIANTS[m.variantId % MUTANT_VARIANTS.length];
        this.spawnMutantAt(spec, this.round, m.x + 1.4, m.z + 1.0, 0, true);
        this.spawnMutantAt(spec, this.round, m.x - 1.4, m.z - 1.0, 1, true);
        this.pushCallout('SPLITTER HATCHED!', '#a3e635', 1.2);
      }

      this.killHitTimer = 0.28;
      this.registerComboHit(160 * this.round, true);
      this.stamina = Math.min(100, this.stamina + 12);
      this.armorHp = Math.min(this.maxArmorHp, this.armorHp + 4);
      if (this.overdriveTimer > 0) {
        this.overdriveTimer = Math.min(7.5 + this.getStack('mega_snout') * 2, this.overdriveTimer + 0.35);
      }

      this.rapidKillCount += 1;
      this.rapidKillTimer = 3.6;
      if (this.rapidKillCount === 2) {
        this.pushCallout('DOUBLE KILL', '#38bdf8', 1.25);
      } else if (this.rapidKillCount === 3) {
        this.pushCallout('TRIPLE KILL', '#a3e635', 1.35);
      } else if (this.rapidKillCount === 4) {
        this.pushCallout('MEGA KILL!', '#fb923c', 1.45);
      } else if (this.rapidKillCount >= 5) {
        this.rapidKillCount = 0;
        this.overdriveTimer = Math.max(this.overdriveTimer, 5.5 + this.getStack('mega_snout') * 2);
        this.audio.playPowerup();
        this.pushCallout('GODLIKE · OVERDRIVE!', '#fbbf24', 1.9);
        this.spawnShockwaveRing(this.playerPos.x, 0.3, this.playerPos.z, 0xfbbf24, 7.0, 0.36);
      }

      this.audio.playMutantKill();
      const killColor = m.goldenApex
        ? 0xfbbf24
        : m.element === 'crimson'
        ? 0xfb7185
        : m.element === 'void'
        ? 0xe879f9
        : m.element === 'solar'
        ? 0xfbbf24
        : 0xa3e635;
      this.spawnBurst(m.x, 1.5, m.z, killColor, 0.45, 16);
      this.spawnShockwaveRing(m.x, 0.14, m.z, killColor, 5.2, 0.36);
      this.spawnDebrisBurst(m.x, 1.4, m.z, killColor);

      if (m.volatileBlast) {
        this.audio.playExplosionBlast();
        this.spawnShockwaveRing(m.x, 0.35, m.z, 0xfb7185, 6.2, 0.4);
        this.spawnBurst(m.x, 1.4, m.z, 0xfb7185, 0.5, 22);
        for (let oi = 0; oi < this.mutants.length; oi++) {
          const other = this.mutants[oi];
          if (other.dead || other.id === m.id) continue;
          const bdx = other.x - m.x;
          const bdz = other.z - m.z;
          const bd = Math.hypot(bdx, bdz);
          if (bd < 5.6) {
            const nx = bd > 0.01 ? bdx / bd : 1;
            const nz = bd > 0.01 ? bdz / bd : 0;
            this.damageMutant(other, 32, false, false, nx * 12, nz * 12, 2.0, false, 'normal', false, true);
          }
        }
        const dp = Math.hypot(this.playerPos.x - m.x, this.playerPos.z - m.z);
        if (dp < 4.2 && !this.phaseActive && this.playerInvulnTimer <= 0 && this.playerPos.y < 3.5) {
          this.damagePlayerArmor('Blasted by Volatile Mutant', 12, m.x, m.z);
        }
      }

      if (Math.random() < (m.archetype === 'brute' ? 0.68 : 0.36)) {
        this.spawnCombatDrop(m.x, m.z);
      }
    }
  }

  private updatePlayerProjectilePool(pool: PlayerProjectile[], dt: number): void {
    const bounceGain = this.hasSynergy('Prism Pinball') ? 0.48 : 0.28;
    const echoBonus = this.getStack('laser_echo') * 0.45;
    const bossBusterMult = 1 + this.getStack('boss_buster') * 0.32;
    const staggerMult = 1 + this.getStack('boss_buster') * 0.45;

    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      if (!p.active) continue;

      p.life -= dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      if (p.kind === 'venom') {
        p.mesh.rotation.y += dt * 9;
        p.mesh.rotation.x += dt * 6;
      }

      const hitGround = p.mesh.position.y < 0.2;
      const hitCeiling = p.mesh.position.y > 40.8;
      let consumed = p.life <= 0 || hitGround || hitCeiling;

      // Ricochet Prisms or Wall Impact against Octagonal Sector 09 Bulkheads
      if (!consumed && this.resolveOctagonBounds(p.mesh.position.x, p.mesh.position.z, this.biome.arenaRadius - 1.4)) {
        const nx = this._octRes.nx;
        const nz = this._octRes.nz;
        p.mesh.position.x = this._octRes.x;
        p.mesh.position.z = this._octRes.z;
        if (p.bouncesLeft > 0) {
          const dot = p.vx * nx + p.vz * nz;
          if (dot > 0) {
            p.vx -= 2 * dot * nx;
            p.vz -= 2 * dot * nz;
            p.mesh.position.x = this._octRes.x - nx * 0.2;
            p.mesh.position.z = this._octRes.z - nz * 0.2;
            p.bouncesLeft -= 1;
            p.bounceCount += 1;
            p.lastHitId = -1;
            p.life = Math.max(p.life, 0.65);
            p.mesh.lookAt(
              p.mesh.position.x + p.vx,
              p.mesh.position.y + p.vy,
              p.mesh.position.z + p.vz
            );
            this.audio.playRicochet(p.bounceCount);
            this.spawnShockwaveRing(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, 0x38bdf8, 2.2, 0.18);
          }
        } else {
          consumed = true;
          this.spawnBurst(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, this.laserMat.color.getHex(), 0.24, 6);
        }
      }

      const echoMult = p.isEcho ? 1 + echoBonus : 1.0;
      const bankMult = 1 + p.bounceCount * bounceGain;
      const isBank = p.bounceCount > 0;

      // Hit Mutant Human Enemies
      if (!consumed) {
        const hitPad =
          p.kind === 'venom'
            ? 0.98
            : p.kind === 'rail'
            ? 0.82
            : p.kind === 'scatter'
            ? 0.72
            : 0.68;
        const pHorizLen = Math.max(0.01, Math.hypot(p.vx, p.vz));
        const kbScale =
          p.kind === 'venom'
            ? 9.5
            : p.kind === 'scatter'
            ? 11.5
            : p.kind === 'rail'
            ? 9.0
            : 4.6;
        const kbDirX = (p.vx / pHorizLen) * kbScale;
        const kbDirZ = (p.vz / pHorizLen) * kbScale;

        for (let mi = 0; mi < this.mutants.length; mi++) {
          const m = this.mutants[mi];
          if (m.dead || m.id === p.lastHitId) continue;
          const dx = p.mesh.position.x - m.x;
          const dz = p.mesh.position.z - m.z;
          const distXZ = Math.hypot(dx, dz);
          if (
            distXZ < m.radius + hitPad &&
            p.mesh.position.y >= 0 &&
            p.mesh.position.y <= m.height + 0.55
          ) {
            p.lastHitId = m.id;
            if (p.pierceLeft > 0) {
              p.pierceLeft -= 1;
            } else {
              consumed = true;
            }
            const isCrit = p.mesh.position.y >= m.headY;
            const masteryMult = 1 + (this.weaponLevels[p.kind] - 1) * 0.12;
            const baseDmg =
              (p.kind === 'laser'
                ? 24
                : p.kind === 'venom'
                ? 46
                : p.kind === 'scatter'
                ? p.isDisco
                  ? 14
                  : 18
                : 52) *
              masteryMult *
              echoMult *
              bankMult;
            const critMult = p.kind === 'rail' ? 3.0 : 2.0;
            this.damageMutant(
              m,
              baseDmg,
              p.kind === 'venom',
              isCrit,
              kbDirX,
              kbDirZ,
              critMult,
              false,
              p.kind === 'scatter' ? 'scatter' : p.kind === 'venom' ? 'venom' : 'normal',
              isBank,
              p.isDisco
            );
            const fxColor = isCrit
              ? 0xfbbf24
              : p.kind === 'laser'
              ? this.laserMat.color.getHex()
              : p.kind === 'venom'
              ? 0x4ade80
              : p.kind === 'scatter'
              ? 0xfb923c
              : 0xfacc15;
            this.spawnBurst(
              p.mesh.position.x,
              p.mesh.position.y,
              p.mesh.position.z,
              fxColor,
              0.28,
              isCrit ? 14 : 10
            );

            if (p.kind === 'rail') {
              let bestArc: MutantHumanInstance | null = null;
              let bestDist = 12;
              for (let ai = 0; ai < this.mutants.length; ai++) {
                const cand = this.mutants[ai];
                if (cand.dead || cand.id === m.id) continue;
                const ad = Math.hypot(cand.x - m.x, cand.z - m.z);
                if (ad < bestDist) {
                  bestDist = ad;
                  bestArc = cand;
                }
              }
              if (bestArc) {
                this.spawnLightningArc(m.x, m.y + 1.5, m.z, bestArc.x, bestArc.y + 1.5, bestArc.z, 0xfacc15, 1.4, 0.22);
                this.damageMutant(bestArc, 28 * masteryMult, false, false, kbDirX * 0.4, kbDirZ * 0.4, 2.0, false, 'shock', false, true);
                this.spawnShockwaveRing(bestArc.x, 1.4, bestArc.z, 0xfacc15, 3.0, 0.22);
                this.spawnBurst(bestArc.x, 1.5, bestArc.z, 0xfacc15, 0.25, 10);
              }
            }

            if (p.kind === 'venom') {
              this.spawnAcidPool(m.x, m.z);
              this.spawnShockwaveRing(m.x, 0.22, m.z, 0x4ade80, 4.4, 0.28);
              const pullSingularity = this.getStack('gravity_well') > 0;
              for (let oi = 0; oi < this.mutants.length; oi++) {
                const other = this.mutants[oi];
                if (other.dead || other.id === m.id) continue;
                const sd = Math.hypot(other.x - m.x, other.z - m.z);
                if (sd < 5.4) {
                  if (pullSingularity && sd > 0.2) {
                    other.kbX += ((m.x - other.x) / sd) * 16;
                    other.kbZ += ((m.z - other.z) / sd) * 16;
                  }
                  this.damageMutant(other, 22, true, false, kbDirX * 0.4, kbDirZ * 0.4, 2.0, false, 'venom', false, true);
                }
              }
            }
            break;
          }
        }
      }

      // Hit Boss & Mutant Projectiles
      if (!consumed) {
        const splashR =
          p.kind === 'venom'
            ? 4.4
            : p.kind === 'rail'
            ? 2.8
            : p.kind === 'scatter'
            ? 2.2
            : 1.85;
        for (let bi = 0; bi < this.bossOrbPool.length; bi++) {
          const bp = this.bossOrbPool[bi];
          if (!bp.active) continue;
          const d = Math.hypot(
            p.mesh.position.x - bp.mesh.position.x,
            p.mesh.position.z - bp.mesh.position.z
          );
          if (d < splashR && Math.abs(p.mesh.position.y - bp.mesh.position.y) < 2.2) {
            bp.active = false;
            bp.mesh.visible = false;
            this.registerComboHit(30, true);
            this.spawnBurst(bp.mesh.position.x, bp.mesh.position.y, bp.mesh.position.z, 0xfbbf24, 0.28, 8);
            if (p.kind === 'laser' || p.kind === 'scatter') {
              consumed = true;
              break;
            }
          }
        }
      }

      if (!consumed) {
        const splashR =
          p.kind === 'venom'
            ? 3.8
            : p.kind === 'rail'
            ? 2.4
            : p.kind === 'scatter'
            ? 1.9
            : 1.5;
        for (let mi = 0; mi < this.mutantBioPool.length; mi++) {
          const mp = this.mutantBioPool[mi];
          if (!mp.active) continue;
          const d = Math.hypot(
            p.mesh.position.x - mp.mesh.position.x,
            p.mesh.position.z - mp.mesh.position.z
          );
          if (d < splashR && Math.abs(p.mesh.position.y - mp.mesh.position.y) < 1.9) {
            mp.active = false;
            mp.mesh.visible = false;
            this.registerComboHit(20, true);
            this.spawnBurst(mp.mesh.position.x, mp.mesh.position.y, mp.mesh.position.z, 0xa3e635, 0.24, 7);
            if (p.kind === 'laser' || p.kind === 'scatter') {
              consumed = true;
              break;
            }
          }
        }
      }

      // Hit Boss Entity (3-Phase Transitions + Shield Mitigation + Boss Stagger)
      if (!consumed && this.boss && this.boss.hp > 0) {
        const dBoss = Math.hypot(
          p.mesh.position.x - this.boss.x,
          p.mesh.position.z - this.boss.z
        );
        if (dBoss < this.boss.radius + 1.4 && p.mesh.position.y < 10.5) {
          consumed = true;
          const isBossCrit = Math.abs(p.mesh.position.y - 5.2) < 1.9;
          const baseDmg =
            (p.kind === 'laser'
              ? 16
              : p.kind === 'venom'
              ? 28
              : p.kind === 'scatter'
              ? 13
              : 44) *
            echoMult *
            bankMult *
            bossBusterMult *
            (1 + this.meta.upgrades.laser_caliber * 0.08);
          const critMult = isBossCrit ? (p.kind === 'rail' ? 2.0 : 1.65) : 1.0;
          const shieldMult = this.boss.shieldTimer > 0 ? 0.25 : 1.0;
          const staggerMultBonus = this.boss.staggeredLeft > 0 ? 1.5 : 1.0;
          const dmg =
            baseDmg *
            critMult *
            shieldMult *
            staggerMultBonus *
            (this.overdriveTimer > 0 ? 1.25 : 1.0);
          this.boss.hp = Math.max(0, this.boss.hp - dmg);
          this.boss.hitFlash = 0.16;
          this.boss.hitRecoil = Math.min(0.45, this.boss.hitRecoil + (isBossCrit ? 0.34 : 0.18));

          if (this.boss.staggeredLeft <= 0 && this.boss.hp > 0) {
            this.boss.stagger += (isBossCrit ? 18 : 8) * staggerMult;
            const stagFrac = this.boss.stagger / this.boss.maxStagger;
            for (let pi = 0; pi < this.boss.breakablePlates.length; pi++) {
              const plate = this.boss.breakablePlates[pi];
              if (plate.intact && stagFrac >= plate.threshold) {
                plate.intact = false;
                plate.mesh.visible = false;
                plate.mesh.getWorldPosition(this._vec3A);
                this.spawnBurst(this._vec3A.x, this._vec3A.y, this._vec3A.z, 0xfbbf24, 0.55, 22);
                this.spawnDebrisBurst(this._vec3A.x, this._vec3A.y, this._vec3A.z, 0xf59e0b);
                this.audio.playRicochet(2);
                this.pushCallout('ARMOR PLATE SHATTERED!', '#fb923c', 1.3);
              }
            }
            if (this.boss.stagger >= this.boss.maxStagger) {
              this.boss.stagger = 0;
              this.boss.staggeredLeft = 3.2;
              this.boss.attackWindup = 0;
              this.boss.sweepTimer = 0;
              this.boss.sweepBeamMesh.visible = false;
              for (let pi = 0; pi < this.boss.breakablePlates.length; pi++) {
                const plate = this.boss.breakablePlates[pi];
                if (plate.intact) {
                  plate.intact = false;
                  plate.mesh.visible = false;
                  plate.mesh.getWorldPosition(this._vec3A);
                  this.spawnBurst(this._vec3A.x, this._vec3A.y, this._vec3A.z, 0xfbbf24, 0.55, 22);
                  this.spawnDebrisBurst(this._vec3A.x, this._vec3A.y, this._vec3A.z, 0xf59e0b);
                }
              }
              this.boss.weakPointMat.emissive.setHex(0xfde047);
              this.boss.weakPointMat.emissiveIntensity = 3.8;
              this.hitstopTimer = 0.045;
              this.audio.playBossStagger();
              this.pushCallout('BOSS STAGGERED · 1.5x DMG!', '#fde047', 2.0);
              this.spawnShockwaveRing(this.boss.x, 3.0, this.boss.z, 0xfde047, 13, 0.45);
            }
          }

          this.pushFloatingDamage(
            p.mesh.position.x,
            p.mesh.position.y + 0.4,
            p.mesh.position.z,
            dmg,
            isBossCrit || this.boss.staggeredLeft > 0,
            this.boss.staggeredLeft > 0 ? 'STAGGER' : ''
          );

          if (isBossCrit) {
            this.critHitTimer = 0.22;
            this.audio.playHeadshot();
          } else {
            this.audio.playBossHit();
          }
          this.registerComboHit(isBossCrit ? 35 : 20, true);
          this.shakeAmount = Math.max(this.shakeAmount, 0.18 * this.settings.screenShake);
          if (p.kind === 'venom') {
            this.boss.poisonTicksLeft = 5;
            this.boss.poisonTimer = 0.9;
            this.spawnAcidPool(this.boss.x, this.boss.z);
          }
          const hitColor =
            this.boss.shieldTimer > 0
              ? 0xc084fc
              : isBossCrit
              ? 0xfbbf24
              : this.laserMat.color.getHex();
          this.spawnBurst(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, hitColor, 0.34, 12);

          const hpFrac = this.boss.hp / this.boss.maxHp;
          if (this.boss.hp > 0 && this.boss.phase < 2 && hpFrac <= 0.68) {
            this.boss.phase = 2;
            this.boss.shieldTimer = 5.5;
            this.boss.shieldMesh.visible = true;
            this.bossAttackTimer = 0.6;
            this.audio.playBossPhaseShift();
            this.pushCallout('PHASE 2 · BOSS OVERCLOCKED!', '#c084fc', 1.8);
            this.spawnShockwaveRing(this.boss.x, 2.0, this.boss.z, 0xc084fc, 14, 0.52);
            for (let s = 0; s < 4; s++) {
              const ang = (s / 4) * Math.PI * 2 + Math.random() * 0.6;
              this.resolveOctagonBounds(
                this.boss.x + Math.cos(ang) * 16.0,
                this.boss.z + Math.sin(ang) * 16.0,
                this.biome.arenaRadius - 6.0
              );
              const variant = pickVariantForRound(this.round + 3, this.rng);
              this.spawnMutantAt(variant, this.round + 2, this._octRes.x, this._octRes.z, s);
            }
          } else if (this.boss.hp > 0 && this.boss.phase < 3 && hpFrac <= 0.35) {
            this.boss.phase = 3;
            this.boss.enraged = true;
            this.boss.shieldTimer = 6.5;
            this.boss.shieldMesh.visible = true;
            this.bossAttackTimer = 0.45;
            this.bossSummonTimer = 7.5;
            this.audio.playBossPhaseShift();
            this.audio.playBossRoar();
            this.pushCallout('PHASE 3 · OMEGA ENRAGE!', '#f43f5e', 2.2);
            this.spawnShockwaveRing(this.boss.x, 2.0, this.boss.z, 0xf43f5e, 16, 0.58);
            for (let s = 0; s < 6; s++) {
              const ang = (s / 6) * Math.PI * 2 + Math.random() * 0.6;
              this.resolveOctagonBounds(
                this.boss.x + Math.cos(ang) * 16.0,
                this.boss.z + Math.sin(ang) * 16.0,
                this.biome.arenaRadius - 6.0
              );
              const variant = pickVariantForRound(this.round + 5, this.rng);
              this.spawnMutantAt(variant, this.round + 3, this._octRes.x, this._octRes.z, s);
            }
          }

          if (this.boss.hp <= 0) {
            this.handleBossDefeated();
          }
        }
      }

      // Hit Interactive Environmental Hazards (Shoot to detonate!)
      if (!consumed && this.ecosystem) {
        for (let hi = 0; hi < this.ecosystem.hazards.length; hi++) {
          const haz = this.ecosystem.hazards[hi];
          if (!haz.armed) continue;
          const dHaz = Math.hypot(
            p.mesh.position.x - haz.x,
            p.mesh.position.z - haz.z
          );
          if (dHaz < haz.radius + 0.95 && p.mesh.position.y <= haz.height + 0.8) {
            consumed = true;
            this.triggerHazard(haz, false);
            break;
          }
        }
      }

      // Hit / Ricochet off Destructible Biome Obstacles
      if (!consumed && this.ecosystem) {
        for (let oi = 0; oi < this.ecosystem.obstacles.length; oi++) {
          const obs = this.ecosystem.obstacles[oi];
          if (obs.destroyed) continue;
          const dx = p.mesh.position.x - obs.x;
          const dz = p.mesh.position.z - obs.z;
          const dObs = Math.hypot(dx, dz);
          if (dObs < obs.radius + 0.9 && p.mesh.position.y < obs.height) {
            if (p.bouncesLeft > 0) {
              const nx = dObs > 0.001 ? dx / dObs : 1;
              const nz = dObs > 0.001 ? dz / dObs : 0;
              const dot = p.vx * nx + p.vz * nz;
              if (dot < 0) {
                p.vx -= 2 * dot * nx;
                p.vz -= 2 * dot * nz;
                p.mesh.position.x = obs.x + nx * (obs.radius + 1.1);
                p.mesh.position.z = obs.z + nz * (obs.radius + 1.1);
                p.bouncesLeft -= 1;
                p.bounceCount += 1;
                p.lastHitId = -1;
                p.mesh.lookAt(
                  p.mesh.position.x + p.vx,
                  p.mesh.position.y + p.vy,
                  p.mesh.position.z + p.vz
                );
                this.audio.playRicochet(p.bounceCount);
              }
            } else {
              consumed = true;
            }
            if (!obs.indestructible) {
              obs.hp -= p.kind === 'venom' || p.kind === 'rail' ? 2 : 1;
            }
            this.hitmarkerTimer = 0.16;
            this.spawnBurst(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, this.laserMat.color.getHex(), 0.3, 9);
            if (p.kind === 'venom') {
              this.spawnAcidPool(p.mesh.position.x, p.mesh.position.z);
            }
            if (!obs.indestructible && obs.hp <= 0) {
              obs.destroyed = true;
              obs.group.visible = false;
              this.registerComboHit(50 * this.round, true);
              this.stamina = Math.min(100, this.stamina + 18);
              this.shakeAmount = Math.max(this.shakeAmount, 0.38 * this.settings.screenShake);
              this.audio.playShatter();
              this.audio.playExplosionBlast();
              this.spawnBurst(obs.x, 2.2, obs.z, this.biome.secondaryHex, 0.52, 20);
              this.spawnShockwaveRing(obs.x, 0.2, obs.z, this.biome.accentHex, 7.8, 0.4);
              this.spawnDebrisBurst(obs.x, 2.0, obs.z, this.biome.accentHex);
              for (let mi = 0; mi < this.mutants.length; mi++) {
                const m = this.mutants[mi];
                if (m.dead) continue;
                const bdx = m.x - obs.x;
                const bdz = m.z - obs.z;
                const bd = Math.hypot(bdx, bdz);
                if (bd < 7.8) {
                  const nx = bd > 0.01 ? bdx / bd : 1;
                  const nz = bd > 0.01 ? bdz / bd : 0;
                  this.damageMutant(m, 34 + this.round * 8, false, false, nx * 14, nz * 14, 2.0, false, 'slam', false, true);
                }
              }
            }
            break;
          }
        }
      }

      if (hitGround && p.kind === 'venom') {
        this.spawnAcidPool(p.mesh.position.x, p.mesh.position.z);
        this.spawnShockwaveRing(p.mesh.position.x, 0.14, p.mesh.position.z, 0x4ade80, 4.0, 0.28);
      }

      if (consumed) {
        p.active = false;
        p.mesh.visible = false;
      }
    }
  }

  private updateCombatAndBoss(dt: number, elapsed: number): void {
    if (this.weaponCooldown > 0) {
      this.weaponCooldown = Math.max(0, this.weaponCooldown - dt);
    }
    if (this.altFireCooldown > 0) {
      this.altFireCooldown = Math.max(0, this.altFireCooldown - dt);
    }
    if (this.slideCooldown > 0) {
      this.slideCooldown = Math.max(0, this.slideCooldown - dt);
    }
    if (this.slideTimer > 0) {
      this.slideTimer = Math.max(0, this.slideTimer - dt);
    }
    if (this.snortCooldown > 0) {
      this.snortCooldown = Math.max(0, this.snortCooldown - dt);
    }
    if (this.calloutTimer > 0) {
      this.calloutTimer = Math.max(0, this.calloutTimer - dt);
      if (this.calloutTimer <= 0) {
        this.calloutLabel = '';
      }
    }
    if (this.overdriveTimer > 0) {
      this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
    }
    if (this.cryoTimer > 0) {
      this.cryoTimer = Math.max(0, this.cryoTimer - dt);
    }
    if (this.rapidKillTimer > 0) {
      this.rapidKillTimer = Math.max(0, this.rapidKillTimer - dt);
      if (this.rapidKillTimer <= 0) {
        this.rapidKillCount = 0;
      }
    }
    if (this.recoilBloom > 0) {
      this.recoilBloom = Math.max(0, this.recoilBloom - dt * 4.2);
    }
    for (let i = 0; i < this.floatingPool.length; i++) {
      const f = this.floatingPool[i];
      if (!f.active) continue;
      f.life -= dt;
      f.worldY += dt * 1.45;
      if (f.life <= 0) f.active = false;
    }

    if (this.settings.beamColor === 'prism') {
      this.prismHue = (this.prismHue + dt * 0.45) % 1;
      this.laserMat.color.setHSL(this.prismHue, 0.95, 0.6);
      this.orbitalRig.mat.color.copy(this.laserMat.color);
    }

    if (this.getStack('static_charge') > 0 && this.currentSpeed > 15.5) {
      this.staticCharge = Math.min(100, this.staticCharge + dt * 42);
    }

    if (this.input.snortQueued) {
      this.input.snortQueued = false;
      if (this.snortCooldown <= 0) {
        this.executeTacticalSnort();
      }
    }

    if (this.input.altFireQueued) {
      this.input.altFireQueued = false;
      if (this.altFireCooldown <= 0) {
        this.executeAltFirePulse();
      }
    }
    const wantsFire =
      this.input.shootHeld ||
      this.input.shootQueued ||
      this.keys.has(this.settings.keyBindings.fire) ||
      this.keys.has('KeyJ');
    this.input.shootQueued = false;
    if (wantsFire && this.weaponCooldown <= 0) {
      this.fireWeapon();
    } else if (!wantsFire && this.beamHeat > 0) {
      this.beamHeat = Math.max(0, this.beamHeat - dt * 28);
    }

    this.updateOrbitalAndDrone(dt, elapsed);
    this.updateEchoQueue(dt);

    // Update Interactive Environmental Hazards (Cooldown recharge, step-arming telegraph, chain fuse & animation)
    if (this.ecosystem) {
      for (let hi = 0; hi < this.ecosystem.hazards.length; hi++) {
        const haz = this.ecosystem.hazards[hi];
        if (!haz.armed) {
          haz.cooldown -= dt;
          const rechargePct = 1 - Math.max(0, haz.cooldown / haz.maxCooldown);
          haz.coreMat.emissiveIntensity = 0.15 + rechargePct * 0.45;
          haz.ringMat.opacity = 0.12 + rechargePct * 0.25;
          haz.coreMesh.scale.setScalar(0.55 + rechargePct * 0.45);
          if (haz.cooldown <= 0) {
            haz.armed = true;
            haz.cooldown = 0;
            haz.coreMesh.scale.setScalar(1);
            haz.coreMat.emissiveIntensity = 1.9;
            haz.ringMat.opacity = 0.7;
            this.spawnShockwaveRing(haz.x, 0.2, haz.z, 0xffffff, 3.2, 0.28);
          }
          continue;
        }

        // Chain detonation fuse
        if (haz.chainDelay > 0) {
          haz.chainDelay -= dt;
          if (haz.chainDelay <= 0) {
            this.triggerHazard(haz, true);
            continue;
          }
        }

        // Unstable Plate step-arming telegraph & eruption
        if (haz.kind === 'unstable_plate') {
          if (haz.triggerDelay > 0) {
            haz.triggerDelay -= dt;
            const flash = 0.5 + 0.5 * Math.sin(elapsed * 42);
            haz.coreMat.emissiveIntensity = 2.4 + flash * 2.2;
            haz.ringMat.opacity = 0.65 + flash * 0.35;
            if (haz.triggerDelay <= 0) {
              this.triggerHazard(haz, false);
              continue;
            }
          } else {
            let stepped =
              Math.hypot(this.playerPos.x - haz.x, this.playerPos.z - haz.z) < haz.radius - 0.35 &&
              this.playerPos.y <= 1.8;
            if (!stepped) {
              for (let mi = 0; mi < this.mutants.length; mi++) {
                const m = this.mutants[mi];
                if (!m.dead && m.airY <= 0.1 && Math.hypot(m.x - haz.x, m.z - haz.z) < haz.radius) {
                  stepped = true;
                  break;
                }
              }
            }
            if (stepped) {
              haz.triggerDelay = 0.38;
              this.audio.playPlateArmWarn();
              this.spawnShockwaveRing(haz.x, 0.16, haz.z, 0xfbbf24, 4.2, 0.25);
            } else {
              haz.coreMat.emissiveIntensity = 1.45 + Math.sin(elapsed * 3.8 + haz.phase) * 0.35;
              haz.ringMat.opacity = 0.55 + Math.sin(elapsed * 3.8 + haz.phase) * 0.15;
            }
          }
        } else {
          // Animated hovering cores for Shock Node, Cryo Vent & Plasma Pod
          haz.coreMesh.rotation.y += dt * (haz.kind === 'shock_node' ? 2.4 : 1.4);
          if (haz.kind === 'shock_node') {
            haz.coreMesh.position.y = 3.55 + Math.sin(elapsed * 3.6 + haz.phase) * 0.14;
            haz.coreMat.emissiveIntensity = 1.85 + Math.sin(elapsed * 8 + haz.phase) * 0.45;
          } else if (haz.kind === 'cryo_vent') {
            haz.coreMesh.position.y = 2.95 + Math.sin(elapsed * 2.8 + haz.phase) * 0.1;
          } else {
            const pScale = 1 + Math.sin(elapsed * 4.5 + haz.phase) * 0.08;
            haz.coreMesh.scale.setScalar(pScale);
          }
          haz.ringMesh.scale.setScalar(1 + Math.sin(elapsed * 4 + haz.phase) * 0.07);
        }
      }
    }

    // Update pooled bursts
    for (let i = 0; i < this.burstPool.length; i++) {
      const b = this.burstPool[i];
      if (!b.active) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.active = false;
        b.mesh.visible = false;
      } else {
        const s = 1 + (1 - b.life / b.maxLife) * b.expandSpeed * 0.4;
        b.mesh.scale.setScalar(s);
        b.mat.opacity = (b.life / b.maxLife) * 0.78;
      }
    }

    // Update pooled expanding shockwave rings
    for (let i = 0; i < this.ringWavePool.length; i++) {
      const sr = this.ringWavePool[i];
      if (!sr.active) continue;
      sr.life -= dt;
      if (sr.life <= 0) {
        sr.active = false;
        sr.mesh.visible = false;
      } else {
        const t = 1 - sr.life / sr.maxLife;
        const s = 0.6 + t * sr.maxScale;
        sr.mesh.scale.setScalar(s);
        sr.mat.opacity = (1 - t) * 0.85;
      }
    }

    // Update pooled 3D Arc Lightning Beams
    for (let i = 0; i < this.lightningPool.length; i++) {
      const lb = this.lightningPool[i];
      if (!lb.active) continue;
      lb.life -= dt;
      if (lb.life <= 0) {
        lb.active = false;
        lb.mesh.visible = false;
      } else {
        const frac = lb.life / lb.maxLife;
        lb.mat.opacity = frac * 0.95;
        const t = lb.thickness * (0.4 + frac * 0.6);
        lb.mesh.scale.x = t;
        lb.mesh.scale.y = t;
      }
    }

    // Update pooled Combat Drops (magnetize + collect)
    for (let i = 0; i < this.dropPool.length; i++) {
      const drop = this.dropPool[i];
      if (!drop.active) continue;
      drop.life -= dt;
      drop.phase += dt * 3.2;
      if (drop.life <= 0) {
        drop.active = false;
        drop.group.visible = false;
        continue;
      }
      const dx = this.playerPos.x - drop.x;
      const dz = this.playerPos.z - drop.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 10.5 && dist > 0.1) {
        const pull = (1 - dist / 10.5) * 18;
        drop.x += (dx / dist) * pull * dt;
        drop.z += (dz / dist) * pull * dt;
      }
      drop.group.position.set(drop.x, 1.35 + Math.sin(drop.phase) * 0.25, drop.z);
      drop.group.rotation.y += dt * 2.6;
      drop.ringMesh.rotation.z += dt * 3.4;

      if (dist < 2.2) {
        if (drop.kind === 'med') {
          this.armorHp = Math.min(this.maxArmorHp, this.armorHp + 24);
          this.spawnShockwaveRing(drop.x, 0.2, drop.z, 0x34d399, 4.2, 0.3);
          this.audio.playPowerup();
        } else if (drop.kind === 'overdrive') {
          this.overdriveTimer = 6.5;
          this.spawnShockwaveRing(drop.x, 0.2, drop.z, 0xfbbf24, 4.6, 0.34);
          this.audio.playPowerup();
        } else if (drop.kind === 'shield') {
          this.shieldHp = Math.min(this.maxShieldHp, this.shieldHp + 35);
          this.spawnShockwaveRing(drop.x, 0.2, drop.z, 0xc084fc, 4.8, 0.34);
          this.audio.playPowerup();
        } else if (drop.kind === 'cryo') {
          this.cryoTimer = 5.0;
          for (let mi = 0; mi < this.mutants.length; mi++) {
            if (!this.mutants[mi].dead) {
              this.mutants[mi].cryoTimer = 5.0;
            }
          }
          this.spawnShockwaveRing(drop.x, 0.25, drop.z, 0x7dd3fc, 9.5, 0.42);
          this.audio.playCryoFreeze();
        } else {
          this.stamina = 100;
          this.phaseCooldown = Math.max(0, this.phaseCooldown - 3.5);
          this.spawnShockwaveRing(drop.x, 0.2, drop.z, 0x38bdf8, 4.2, 0.3);
          this.audio.playPowerup();
        }
        this.score += 120 * this.round;
        drop.active = false;
        drop.group.visible = false;
      }
    }

    // Update Instanced 3D Debris Shards (single GPU draw call)
    let anyDebrisUpdated = false;
    let anyDebrisActive = false;
    for (let i = 0; i < this.debrisSlots.length; i++) {
      const ds = this.debrisSlots[i];
      if (!ds.active) continue;
      ds.life -= dt;
      anyDebrisUpdated = true;
      if (ds.life <= 0) {
        ds.active = false;
        this._debrisDummy.position.set(0, -20, 0);
        this._debrisDummy.scale.setScalar(0);
        this._debrisDummy.updateMatrix();
        this.debrisInstancedMesh.setMatrixAt(i, this._debrisDummy.matrix);
      } else {
        anyDebrisActive = true;
        ds.vy -= 26 * dt;
        ds.x += ds.vx * dt;
        ds.y += ds.vy * dt;
        ds.z += ds.vz * dt;
        if (ds.y < 0.25) {
          ds.y = 0.25;
          ds.vy = Math.abs(ds.vy) * 0.45;
          ds.vx *= 0.72;
          ds.vz *= 0.72;
        }
        ds.ax += ds.rx * dt;
        ds.ay += ds.ry * dt;
        const fadeScale = Math.min(1, (ds.life / ds.maxLife) * 1.6);
        this._debrisDummy.position.set(ds.x, ds.y, ds.z);
        this._debrisDummy.rotation.set(ds.ax, ds.ay, 0);
        this._debrisDummy.scale.setScalar(ds.scale * fadeScale);
        this._debrisDummy.updateMatrix();
        this.debrisInstancedMesh.setMatrixAt(i, this._debrisDummy.matrix);
      }
    }
    if (anyDebrisUpdated) {
      this.debrisInstancedMesh.instanceMatrix.needsUpdate = true;
    }
    this.debrisInstancedMesh.visible = anyDebrisActive;

    // Update Venom Corrosive Acid Pools against Mutants & Boss
    for (let i = 0; i < this.acidPool.length; i++) {
      const ap = this.acidPool[i];
      if (!ap.active) continue;
      ap.life -= dt;
      ap.tickTimer -= dt;
      if (ap.life <= 0) {
        ap.active = false;
        ap.mesh.visible = false;
        continue;
      }
      const pulse = 0.94 + Math.sin(elapsed * 9 + i) * 0.08;
      ap.mesh.scale.setScalar(pulse);
      ap.mat.opacity = (ap.life / ap.maxLife) * 0.46;

      if (ap.tickTimer <= 0) {
        ap.tickTimer = 0.5;
        for (let mi = 0; mi < this.mutants.length; mi++) {
          const m = this.mutants[mi];
          if (m.dead) continue;
          if (Math.hypot(ap.x - m.x, ap.z - m.z) < ap.radius + m.radius) {
            this.damageMutant(m, 15, false);
            this.spawnBurst(m.x, 1.0, m.z, 0x4ade80, 0.22, 7);
          }
        }
        if (this.boss && this.boss.hp > 0) {
          const dBoss = Math.hypot(ap.x - this.boss.x, ap.z - this.boss.z);
          if (dBoss < ap.radius + this.boss.radius) {
            this.boss.hp = Math.max(0, this.boss.hp - 9);
            this.boss.hitFlash = 0.09;
            this.registerComboHit(15, true);
            this.spawnBurst(this.boss.x, 1.5, this.boss.z, 0x4ade80, 0.24, 8);
            if (this.boss.hp <= 0) {
              this.handleBossDefeated();
              return;
            }
          }
        }
      }
    }

    // Update Pooled Player Projectiles
    this.updatePlayerProjectilePool(this.laserPool, dt);
    this.updatePlayerProjectilePool(this.venomPool, dt);
    this.updatePlayerProjectilePool(this.scatterPool, dt);
    this.updatePlayerProjectilePool(this.railPool, dt);

    // Update Mutant Human AI, Variant Traits, Multi-Joint Kinematics, Death Collapse & Attacks
    let aliveMutants = 0;
    for (let i = 0; i < this.mutants.length; i++) {
      const m = this.mutants[i];
      if (m.dead) {
        m.cryoCageMesh.visible = false;
        // Visceral procedural death collapse & dissolve animation
        if (m.deathTimer > 0) {
          m.deathTimer = Math.max(0, m.deathTimer - dt);
          const dProg = 1 - m.deathTimer / 0.62;
          const fallPhase = Math.min(1, dProg / 0.58);
          const fallEase = 1 - (1 - fallPhase) * (1 - fallPhase);
          const sinkPhase = Math.max(0, (dProg - 0.62) / 0.38);

          const slideSpeed = (1 - fallPhase) * 9.5;
          m.x += m.deathDirX * slideSpeed * dt;
          m.z += m.deathDirZ * slideSpeed * dt;
          m.group.position.set(m.x, -sinkPhase * 0.45, m.z);
          m.group.rotation.y = m.facingAngle + fallEase * m.deathSpin * 0.35;

          const shrink = m.baseScale * (1 - sinkPhase * 0.96);
          m.group.scale.setScalar(Math.max(0.02, shrink));
          m.csMesh.scale.setScalar(Math.max(0.05, 1 - sinkPhase));

          // Hips fall backward to the floor, knees buckle, arms fling out, jaw drops open
          m.hipPivot.position.y = THREE.MathUtils.lerp(1.24, 0.28, fallEase);
          m.hipPivot.rotation.set(
            fallEase * (Math.PI * 0.48),
            0,
            fallEase * (m.deathSpin > 0 ? 0.28 : -0.28)
          );
          m.leftLegPivot.rotation.x = fallEase * 0.85;
          m.rightLegPivot.rotation.x = fallEase * 0.45;
          m.leftKneePivot.rotation.x = -fallEase * 1.45;
          m.rightKneePivot.rotation.x = -fallEase * 1.15;
          m.torsoPivot.rotation.set(fallEase * 0.35, 0, 0);
          m.headPivot.rotation.set(fallEase * 0.55, 0, fallEase * 0.22);
          m.jawPivot.rotation.x = -fallEase * 0.82;
          m.leftArmPivot.rotation.set(-fallEase * 1.1, 0, -fallEase * 1.15);
          m.rightArmPivot.rotation.set(-fallEase * 0.9, 0, fallEase * 1.15);
          m.leftElbowPivot.rotation.x = fallEase * 0.3;
          m.rightElbowPivot.rotation.x = fallEase * 0.3;

          if (m.deathTimer <= 0) {
            this.scene.remove(m.group);
          }
        }
        continue;
      }
      aliveMutants += 1;

      if (m.blinkCooldown > 0) m.blinkCooldown = Math.max(0, m.blinkCooldown - dt);
      if (m.cryoTimer > 0) m.cryoTimer = Math.max(0, m.cryoTimer - dt);
      if (m.shockTimer > 0) m.shockTimer = Math.max(0, m.shockTimer - dt);
      if (m.stunTimer > 0) m.stunTimer = Math.max(0, m.stunTimer - dt);
      m.buffedByAura = false;
      const cryoScale = m.stunTimer > 0 ? 0.05 : m.cryoTimer > 0 ? 0.32 : m.shockTimer > 0 ? 0.55 : 1.0;

      if (m.bufferAura && m.stunTimer <= 0) {
        for (let bi = 0; bi < this.mutants.length; bi++) {
          const ally = this.mutants[bi];
          if (!ally.dead && ally.id !== m.id && Math.hypot(ally.x - m.x, ally.z - m.z) < 9.5) {
            ally.buffedByAura = true;
          }
        }
      }

      // Vertical airborne launch physics (from Unstable Plates, Plasma Pods & Ground-Slams)
      if (m.airY > 0 || m.airVy > 0) {
        m.airVy -= 36 * dt;
        m.airY += m.airVy * dt;
        if (m.airY <= 0) {
          m.airY = 0;
          if (m.airVy < -10) {
            this.spawnShockwaveRing(m.x, 0.18, m.z, 0xfb923c, 2.2, 0.2);
          }
          m.airVy = 0;
        }
      }

      if (m.poisonTicksLeft > 0) {
        m.poisonTimer -= dt;
        if (m.poisonTimer <= 0) {
          m.poisonTimer = 0.85;
          m.poisonTicksLeft -= 1;
          this.damageMutant(m, 10, false, false, 0, 0, 2.0, false, 'normal', false, true);
          if (m.dead) continue;
        }
      }

      const toPlayerX = this.playerPos.x - m.x;
      const toPlayerZ = this.playerPos.z - m.z;
      const dist = Math.max(0.01, Math.hypot(toPlayerX, toPlayerZ));
      const dirX = toPlayerX / dist;
      const dirZ = toPlayerZ / dist;

      m.attackTimer = Math.max(0, m.attackTimer - dt * cryoScale);

      let moveDirX = dirX;
      let moveDirZ = dirZ;
      let moveMult = cryoScale * (m.buffedByAura ? 1.2 : 1.0);
      let strafeLean = 0;

      if (m.sniperSight && m.stunTimer <= 0) {
        if (dist > 14 && dist < 85 && m.attackTimer <= 0) {
          m.sniperCharge += dt * cryoScale;
          moveMult *= 0.12;
          if (m.sniperLine) {
            m.sniperLine.visible = true;
            m.sniperLine.position.set(0, 1.85, -dist * 0.5);
            m.sniperLine.scale.set(1, dist, 1);
          }
          if (m.sniperCharge >= m.sniperMaxCharge) {
            m.sniperCharge = 0;
            m.attackTimer = m.attackCooldown * 1.4;
            if (m.sniperLine) m.sniperLine.visible = false;
            const orb = this.acquirePoolSlot(this.mutantBioPool);
            orb.active = true;
            orb.vx = dirX * 48;
            orb.vz = dirZ * 48;
            orb.life = 2.6;
            orb.mesh.position.set(m.x + dirX * 0.6, 1.9, m.z + dirZ * 0.6);
            orb.mesh.visible = true;
          }
        } else if (m.sniperLine) {
          m.sniperLine.visible = false;
          m.sniperCharge = 0;
        }
      }

      if (m.archetype === 'spitter') {
        if (dist < 13) {
          moveDirX = -dirX;
          moveDirZ = -dirZ;
          moveMult *= 0.72;
        } else if (dist < 22) {
          const strafeSign = m.id % 2 === 0 ? 1 : -1;
          moveDirX = -dirZ * strafeSign;
          moveDirZ = dirX * strafeSign;
          moveMult *= 0.68;
          strafeLean = strafeSign * 0.14;
        }

        if (m.spitWindup > 0) {
          moveMult *= 0.12;
          m.spitWindup -= dt * cryoScale;
          if (m.spitWindup <= 0) {
            m.spitWindup = 0;
            m.attackAnimTimer = 0.36;
            m.attackKind = 4;
            m.jawOpen = 0.95;
            const projSpeed = Math.min(44, 22 + this.round * 1.6);
            const shots = m.doubleAction ? [-0.14, 0.14] : [0];
            for (let si = 0; si < shots.length; si++) {
              const sAng = shots[si];
              const cosA = Math.cos(sAng);
              const sinA = Math.sin(sAng);
              const svx = dirX * cosA - dirZ * sinA;
              const svz = dirX * sinA + dirZ * cosA;
              const orb = this.acquirePoolSlot(this.mutantBioPool);
              orb.active = true;
              orb.vx = svx * projSpeed;
              orb.vz = svz * projSpeed;
              orb.life = 3.4;
              orb.mesh.position.set(m.x + svx * 0.55, 2.05, m.z + svz * 0.55);
              orb.mesh.visible = true;
            }
          }
        } else if (dist < 75 && m.attackTimer <= 0 && !m.sniperSight) {
          m.attackTimer = m.attackCooldown;
          m.spitWindup = 0.28;
        }
      } else if (m.archetype === 'phantom' || m.reaverPounce || m.wallCharger) {
        if (m.dashWindup > 0) {
          m.dashWindup -= dt * cryoScale;
          moveMult *= 0.08;
          if (m.dashWindup <= 0) {
            m.dashTimer = m.wallCharger ? 3.4 : m.reaverPounce ? 3.2 : 2.6;
            const dashSpd = m.wallCharger ? 31 : m.reaverPounce ? 25 : 29;
            m.dashVx = dirX * dashSpd;
            m.dashVz = dirZ * dashSpd;
            m.attackAnimTimer = 0.42;
            m.attackKind = 5;
            m.jawOpen = 0.78;
            this.spawnShockwaveRing(
              m.x,
              0.35,
              m.z,
              m.wallCharger ? 0xf43f5e : m.reaverPounce ? 0xfb923c : 0xe879f9,
              3.6,
              0.24
            );
          }
        } else {
          m.dashTimer -= dt * cryoScale;
          if (m.dashTimer <= 0 && dist > 6.5 && dist < 24 && m.stunTimer <= 0) {
            m.dashWindup = 0.42;
            m.jawOpen = 0.55;
            this.spawnShockwaveRing(
              m.x,
              0.25,
              m.z,
              m.wallCharger ? 0xf43f5e : m.reaverPounce ? 0xfb923c : 0xe879f9,
              2.5,
              0.25
            );
          } else {
            const weave = m.wallCharger ? 0 : Math.sin(elapsed * 3.5 + m.id) * 0.55;
            moveDirX = dirX - dirZ * weave;
            moveDirZ = dirZ + dirX * weave;
            const wLen = Math.max(0.01, Math.hypot(moveDirX, moveDirZ));
            moveDirX /= wLen;
            moveDirZ /= wLen;
            strafeLean = -weave * 0.16;
          }
        }

        if (dist < 2.35 && m.attackTimer <= 0 && m.stunTimer <= 0) {
          m.attackTimer = m.attackCooldown;
          m.attackAnimTimer = 0.38;
          m.attackKind = 5;
          m.jawOpen = 0.85;
          if (!this.phaseActive && this.playerInvulnTimer <= 0 && this.playerPos.y < 3.6) {
            this.damagePlayerArmor(`Sliced by ${m.variantName}`, m.damage, m.x, m.z);
          }
        }
      } else {
        const meleeReach = m.archetype === 'brute' ? 2.75 : 2.3;
        if (dist < meleeReach) {
          moveMult *= 0.15;
          if (m.attackTimer <= 0 && m.stunTimer <= 0) {
            m.attackTimer = m.attackCooldown;
            m.attackAnimTimer = m.archetype === 'brute' ? 0.46 : 0.36;
            if (m.archetype === 'brute') {
              m.attackKind = 3;
              m.jawOpen = 0.9;
              this.spawnShockwaveRing(m.x, 0.15, m.z, 0xfb7185, 3.6, 0.26);
            } else {
              m.attackAlternator = -m.attackAlternator;
              m.attackKind = m.attackAlternator > 0 ? 1 : 2;
              m.jawOpen = 0.72;
            }
            if (!this.phaseActive && this.playerInvulnTimer <= 0 && this.playerPos.y < 3.6) {
              this.damagePlayerArmor(
                `${m.archetype === 'brute' ? 'Crushed' : 'Slashed'} by ${m.variantName}`,
                m.damage,
                m.x,
                m.z
              );
            }
          }
        }
      }

      // Apply movement + dash velocity + damped knockback impulse
      m.x += (moveDirX * m.speed * moveMult + m.dashVx + m.kbX) * dt;
      m.z += (moveDirZ * m.speed * moveMult + m.dashVz + m.kbZ) * dt;
      const kbSpeed = Math.hypot(m.kbX, m.kbZ);
      const dashSpeedSq = Math.hypot(m.dashVx, m.dashVz);
      m.kbX = THREE.MathUtils.damp(m.kbX, 0, 9.5, dt);
      m.kbZ = THREE.MathUtils.damp(m.kbZ, 0, 9.5, dt);
      m.dashVx = THREE.MathUtils.damp(m.dashVx, 0, 5.2, dt);
      m.dashVz = THREE.MathUtils.damp(m.dashVz, 0, 5.2, dt);

      // Keep mutants separated from obstacles + Wall-Slam Physics
      const wallSlamBonus = 1 + this.getStack('repulsor_blast') * 1.0;
      if (this.ecosystem) {
        for (let oi = 0; oi < this.ecosystem.obstacles.length; oi++) {
          const obs = this.ecosystem.obstacles[oi];
          if (obs.destroyed) continue;
          const odx = m.x - obs.x;
          const odz = m.z - obs.z;
          const od = Math.hypot(odx, odz);
          const minD = obs.radius + m.radius + 0.2;
          if (od > 0.001 && od < minD) {
            m.x = obs.x + (odx / od) * minD;
            m.z = obs.z + (odz / od) * minD;
            if (kbSpeed > 9 && m.stunTimer <= 0) {
              m.stunTimer = 1.25;
              m.kbX = 0;
              m.kbZ = 0;
              this.spawnShockwaveRing(m.x, 1.2, m.z, 0xfb923c, 3.2, 0.24);
              this.damageMutant(m, 26 * wallSlamBonus, false, false, 0, 0, 2.0, false, 'slam', false, true);
              if (m.dead) break;
            } else if (m.wallCharger && dashSpeedSq > 14 && m.stunTimer <= 0) {
              m.stunTimer = 1.6;
              m.dashVx = 0;
              m.dashVz = 0;
              this.spawnShockwaveRing(m.x, 1.0, m.z, 0xfde047, 3.5, 0.25);
            }
          }
        }
      }
      if (m.dead) continue;

      for (let j = i + 1; j < this.mutants.length; j++) {
        const other = this.mutants[j];
        if (other.dead) continue;
        const sdx = m.x - other.x;
        const sdz = m.z - other.z;
        const sd = Math.hypot(sdx, sdz);
        const minSep = m.radius + other.radius + 0.4;
        if (sd > 0.001 && sd < minSep) {
          const push = (minSep - sd) * 0.5;
          m.x += (sdx / sd) * push;
          m.z += (sdz / sd) * push;
          other.x -= (sdx / sd) * push;
          other.z -= (sdz / sd) * push;
        }
      }

      // Keep mutants physically separated from the Boss colossus body
      if (this.boss && this.boss.hp > 0) {
        const bdx = m.x - this.boss.x;
        const bdz = m.z - this.boss.z;
        const bd = Math.hypot(bdx, bdz);
        const minBossSep = this.boss.radius + m.radius + 0.35;
        if (bd > 0.001 && bd < minBossSep) {
          m.x = this.boss.x + (bdx / bd) * minBossSep;
          m.z = this.boss.z + (bdz / bd) * minBossSep;
        }
      }

      // Clamp mutant inside Sector 09 octagonal walls + Perimeter Wall-Slam
      if (this.resolveOctagonBounds(m.x, m.z, this.biome.arenaRadius - 2.2)) {
        m.x = this._octRes.x;
        m.z = this._octRes.z;
        if (kbSpeed > 9 && m.stunTimer <= 0) {
          m.stunTimer = 1.25;
          m.kbX = 0;
          m.kbZ = 0;
          this.spawnShockwaveRing(m.x, 1.2, m.z, 0xfb923c, 3.2, 0.24);
          this.damageMutant(m, 26 * wallSlamBonus, false, false, 0, 0, 2.0, false, 'slam', false, true);
          if (m.dead) continue;
        }
      }

      // Smooth yaw tracking & turn banking
      const targetAngle = Math.atan2(-dirX, -dirZ);
      let angleDiff = targetAngle - m.facingAngle;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      m.facingAngle += angleDiff * Math.min(1, dt * 12);
      m.leanRoll = THREE.MathUtils.damp(
        m.leanRoll,
        THREE.MathUtils.clamp(angleDiff * 0.32 + strafeLean, -0.28, 0.28),
        10,
        dt
      );

      // Multi-joint Procedural Mutant Kinematics
      let spawnJaw = 0;
      if (m.spawnTimer > 0) {
        m.spawnTimer = Math.max(0, m.spawnTimer - dt);
        const prog = 1 - m.spawnTimer / 0.48;
        const clamped = THREE.MathUtils.clamp(prog, 0, 1);
        const popScale =
          m.baseScale *
          (clamped < 0.82
            ? (clamped / 0.82) * 1.09
            : 1.09 - ((clamped - 0.82) / 0.18) * 0.09);
        m.group.scale.setScalar(Math.max(0.05, popScale));
        m.y = (1 - clamped) * -0.52;
        m.csMesh.scale.setScalar(clamped);
        spawnJaw = Math.sin(clamped * Math.PI) * 0.7;
      } else {
        m.group.scale.setScalar(m.baseScale);
        m.y = 0;
        m.csMesh.scale.setScalar(1);
      }

      // Decay directional hit reactions
      m.staggerPitch = THREE.MathUtils.damp(m.staggerPitch, 0, 11, dt);
      m.hitYawImpulse = THREE.MathUtils.damp(m.hitYawImpulse, 0, 11, dt);
      m.hitRollImpulse = THREE.MathUtils.damp(m.hitRollImpulse, 0, 11, dt);
      m.hitHeadPitch = THREE.MathUtils.damp(m.hitHeadPitch, 0, 12, dt);
      m.jawOpen = THREE.MathUtils.damp(m.jawOpen, 0, 7.5, dt);

      const isBrute = m.archetype === 'brute';
      const isPhantom = m.archetype === 'phantom';
      const isSpitter = m.archetype === 'spitter';
      const isStalker = m.archetype === 'stalker';

      if (m.attackAnimTimer > 0) {
        m.attackAnimTimer = Math.max(0, m.attackAnimTimer - dt);
        if (m.attackAnimTimer === 0) m.attackKind = 0;
      }
      const maxAttackDur = isBrute ? 0.46 : isPhantom ? 0.38 : 0.36;
      const atkNorm =
        m.attackAnimTimer > 0 ? 1 - m.attackAnimTimer / maxAttackDur : 0;
      const atkBell = m.attackAnimTimer > 0 ? Math.sin(atkNorm * Math.PI) : 0;

      // Stride cadence tailored per archetype
      const cadence = isBrute ? 0.72 : isPhantom ? 1.15 : isStalker ? 1.08 : 0.88;
      m.walkPhase += dt * m.speed * cadence * Math.max(0.28, moveMult);
      const s = Math.sin(m.walkPhase);
      const c = Math.cos(m.walkPhase);
      const doubleBounce = -Math.cos(m.walkPhase * 2);

      // Phantom coiled crouch vs dash lean vs Spitter spit windup
      const windupCrouch = m.dashWindup > 0 ? 1 - m.dashWindup / 0.42 : 0;
      const spitWindupFactor =
        m.spitWindup > 0 ? Math.sin((1 - m.spitWindup / 0.28) * Math.PI) : 0;
      const dashSpeed = Math.hypot(m.dashVx, m.dashVz);
      const dashLean = Math.min(0.46, dashSpeed * 0.016);

      // 1. Hip Root: vertical weight transfer, pelvis sway, and counter-twist
      const bounceAmp = isBrute ? 0.1 : isPhantom ? 0.05 : 0.075;
      const crouchDrop = windupCrouch * 0.44 + (isBrute && m.attackKind === 3 ? atkBell * 0.18 : 0);
      m.hipPivot.position.y = 1.24 + doubleBounce * bounceAmp * moveMult - crouchDrop;
      m.hipPivot.rotation.set(
        -dashLean * 0.35 - windupCrouch * 0.18,
        -s * 0.14 * moveMult,
        s * (isBrute ? 0.15 : 0.09) * moveMult + m.leanRoll * 0.55
      );

      // 2. Articulated Leg -> Knee (bends backward <= 0) -> Ankle cycle
      const strideAmp = (isBrute ? 0.68 : isPhantom ? 0.92 : 0.82) * Math.min(1, moveMult + 0.2);
      const leftHipAngle = s * strideAmp + windupCrouch * 0.72 - dashLean * 0.45;
      const rightHipAngle = -s * strideAmp + windupCrouch * 0.72 - dashLean * 0.45;
      m.leftLegPivot.rotation.set(leftHipAngle, 0, isBrute ? -0.07 : 0);
      m.rightLegPivot.rotation.set(rightHipAngle, 0, isBrute ? 0.07 : 0);

      // Knee bends BACKWARD (negative X) during swing lift and crouch
      const leftSwingFlex = Math.max(0, c) * 1.05 + Math.max(0, s) * 0.35;
      const rightSwingFlex = Math.max(0, -c) * 1.05 + Math.max(0, -s) * 0.35;
      m.leftKneePivot.rotation.x = -(0.14 + leftSwingFlex * moveMult + windupCrouch * 1.25);
      m.rightKneePivot.rotation.x = -(0.14 + rightSwingFlex * moveMult + windupCrouch * 1.25);

      // Ankle toe-off & heel strike
      m.leftAnklePivot.rotation.x = -leftHipAngle * 0.35 - Math.max(0, -s) * 0.28 + windupCrouch * 0.45;
      m.rightAnklePivot.rotation.x = -rightHipAngle * 0.35 - Math.max(0, s) * 0.28 + windupCrouch * 0.45;

      // 3. Torso Spine Twist, Breath, Attack Arch & Directional Hit Reaction
      const baseHunch = isBrute ? -0.25 : isPhantom ? -0.34 : isSpitter ? -0.22 : -0.26;
      const breath = Math.sin(elapsed * 4.2 + m.id) * 0.03;
      let atkTorsoPitch = 0;
      let atkTorsoYaw = 0;
      if (m.attackKind === 1) {
        atkTorsoYaw = THREE.MathUtils.lerp(-0.42, 0.52, atkNorm) * atkBell;
        atkTorsoPitch = -atkBell * 0.25;
      } else if (m.attackKind === 2) {
        atkTorsoYaw = THREE.MathUtils.lerp(0.42, -0.52, atkNorm) * atkBell;
        atkTorsoPitch = -atkBell * 0.25;
      } else if (m.attackKind === 3) {
        // Brute overhead arch then slam crunch
        atkTorsoPitch = atkNorm < 0.38 ? (atkNorm / 0.38) * 0.38 : -Math.sin(((atkNorm - 0.38) / 0.62) * Math.PI) * 0.48;
      } else if (m.attackKind === 4) {
        // Spitter spit snap forward
        atkTorsoPitch = -atkBell * 0.42;
      } else if (m.attackKind === 5) {
        atkTorsoPitch = -atkBell * 0.34;
      }
      const spitBackArch = spitWindupFactor * 0.4;

      const stunDroop = m.stunTimer > 0 ? -0.34 : 0;
      const stunSway = m.stunTimer > 0 ? Math.sin(elapsed * 10 + m.id) * 0.16 : 0;

      m.torsoPivot.rotation.set(
        baseHunch + breath - dashLean + m.staggerPitch + atkTorsoPitch + spitBackArch - windupCrouch * 0.24 + stunDroop,
        s * 0.24 * moveMult + m.hitYawImpulse + atkTorsoYaw + stunSway * 0.5,
        -s * 0.05 * moveMult + m.hitRollImpulse + m.leanRoll * 0.45 + stunSway
      );

      // 4. Head Stabilization + Feral Snarl/Twitch + Articulated Jaw
      const stalkerTwitch = isStalker
        ? Math.sin(elapsed * 18 + m.id * 3) * Math.max(0, Math.sin(elapsed * 2.5 + m.id)) * 0.22
        : 0;
      m.headPivot.rotation.set(
        -baseHunch * 0.6 + m.hitHeadPitch + spitBackArch * 0.7 - atkBell * (m.attackKind === 4 ? 0.3 : 0) + Math.sin(elapsed * 4.5 + m.id) * 0.05 + stunDroop * 0.85,
        -s * 0.14 * moveMult - m.hitYawImpulse * 0.65 + stalkerTwitch + stunSway,
        (isStalker ? 0.14 : -0.07) - m.hitRollImpulse * 0.5 + stalkerTwitch * 0.45 - stunSway * 0.7
      );

      const chompIdle = isStalker || isPhantom
        ? 0.14 + Math.max(0, Math.sin(elapsed * 7 + m.id)) * 0.22
        : 0.08 + Math.sin(elapsed * 3.5 + m.id) * 0.06;
      const totalJawOpen = Math.min(
        1.05,
        chompIdle + m.jawOpen + spawnJaw + spitWindupFactor * 0.45 + windupCrouch * 0.4
      );
      m.jawPivot.rotation.x = -totalJawOpen;

      // 5. Shoulders & Elbows with Phase Lag + Archetype Attack Arcs
      const armPhaseLag = Math.sin(m.walkPhase - 0.5) * moveMult;
      const lArmSwing = -armPhaseLag * (isBrute ? 0.42 : 0.68);
      const rArmSwing = armPhaseLag * (isBrute ? 0.42 : 0.68);

      let lArmX = 0.28 + lArmSwing + (m.stunTimer > 0 ? -0.45 : 0);
      let rArmX = 0.34 + rArmSwing + (m.stunTimer > 0 ? -0.45 : 0);
      let lArmZ = (isBrute ? -0.22 : -0.1) + (m.stunTimer > 0 ? -0.25 : 0);
      let rArmZ = (isBrute ? 0.22 : 0.1) + (m.stunTimer > 0 ? 0.25 : 0);
      let lArmY = 0;
      let rArmY = 0;
      let lElbowX = 0.35 + Math.max(0, lArmSwing) * 0.45;
      let rElbowX = 0.38 + Math.max(0, rArmSwing) * 0.45;

      if (windupCrouch > 0) {
        // Phantom draws twin scythe arms back while crouching
        lArmX = THREE.MathUtils.lerp(lArmX, -1.25, windupCrouch);
        rArmX = THREE.MathUtils.lerp(rArmX, -1.25, windupCrouch);
        lArmZ = THREE.MathUtils.lerp(lArmZ, -0.48, windupCrouch);
        rArmZ = THREE.MathUtils.lerp(rArmZ, 0.48, windupCrouch);
        lElbowX = 0.95;
        rElbowX = 0.95;
      } else if (spitWindupFactor > 0) {
        // Spitter pulls shoulders back as chest swells
        lArmX -= spitWindupFactor * 0.75;
        rArmX -= spitWindupFactor * 0.75;
        lArmZ -= spitWindupFactor * 0.35;
        rArmZ += spitWindupFactor * 0.35;
      }

      if (m.attackKind === 1) {
        // Left Claw Ferocious Diagonal Slash
        const sweep = THREE.MathUtils.lerp(-1.2, 1.55, atkNorm);
        lArmX += sweep * atkBell;
        lArmY += THREE.MathUtils.lerp(-0.5, 0.65, atkNorm) * atkBell;
        lArmZ -= atkBell * 0.28;
        lElbowX += (1 - atkNorm) * 0.7 * atkBell;
      } else if (m.attackKind === 2) {
        // Right Claw Ferocious Diagonal Slash
        const sweep = THREE.MathUtils.lerp(-1.2, 1.55, atkNorm);
        rArmX += sweep * atkBell;
        rArmY += THREE.MathUtils.lerp(0.5, -0.65, atkNorm) * atkBell;
        rArmZ += atkBell * 0.28;
        rElbowX += (1 - atkNorm) * 0.7 * atkBell;
      } else if (m.attackKind === 3) {
        // Brute Two-Handed Overhead Ground Smash
        const smashArc =
          atkNorm < 0.38
            ? THREE.MathUtils.lerp(0, 2.35, atkNorm / 0.38)
            : THREE.MathUtils.lerp(2.35, -0.45, (atkNorm - 0.38) / 0.62);
        lArmX += smashArc;
        rArmX += smashArc;
        lArmZ -= 0.16 * atkBell;
        rArmZ += 0.16 * atkBell;
        lElbowX += 0.45 * atkBell;
        rElbowX += 0.45 * atkBell;
      } else if (m.attackKind === 4) {
        // Spitter forward heave / arm splay
        lArmX += atkBell * 0.65;
        rArmX += atkBell * 0.65;
        lArmZ -= atkBell * 0.42;
        rArmZ += atkBell * 0.42;
      } else if (m.attackKind === 5) {
        // Phantom Dual Mantis Cross-Slash
        const cross = THREE.MathUtils.lerp(-0.85, 1.45, atkNorm) * atkBell;
        lArmX += cross;
        rArmX += cross;
        lArmY += THREE.MathUtils.lerp(-0.4, 0.7, atkNorm) * atkBell;
        rArmY += THREE.MathUtils.lerp(0.4, -0.7, atkNorm) * atkBell;
        lArmZ -= atkBell * 0.35;
        rArmZ += atkBell * 0.35;
      }

      if (dashLean > 0.08) {
        lArmX -= dashLean * 1.4;
        rArmX -= dashLean * 1.4;
      }

      m.leftArmPivot.rotation.set(lArmX, lArmY, lArmZ);
      m.rightArmPivot.rotation.set(rArmX, rArmY, rArmZ);
      m.leftElbowPivot.rotation.x = lElbowX;
      m.rightElbowPivot.rotation.x = rElbowX;

      // 6. Living Chest Sac, Cranial Sac & Phantom Dorsal Fin Pulse
      if (m.chestSac) {
        const pulse = 1 + Math.sin(elapsed * 6.5 + m.id) * 0.14 + spitWindupFactor * 0.65;
        m.chestSac.scale.set(1.35 * pulse, 1.15 * pulse, 0.95 * (1 + spitWindupFactor * 0.8));
      }
      if (m.cranialSac) {
        const cp = 1 + Math.sin(elapsed * 7.2 + m.id) * 0.12 + spitWindupFactor * 0.48;
        m.cranialSac.scale.setScalar(cp);
      }
      if (m.dorsalFins.length > 0) {
        const finPulse = 1 + windupCrouch * 0.55 + Math.sin(elapsed * 8 + m.id) * 0.1;
        for (let fi = 0; fi < m.dorsalFins.length; fi++) {
          const fin = m.dorsalFins[fi];
          const sideSign = fi === 0 ? -1 : 1;
          fin.scale.set(finPulse, finPulse, finPulse);
          fin.rotation.z = -sideSign * (0.35 + windupCrouch * 0.38);
        }
      }

      if (m.cryoTimer > 0) {
        m.cryoCageMesh.visible = true;
        const cryoPulse = 1 + Math.sin(elapsed * 8 + m.id) * 0.03;
        m.cryoCageMesh.scale.setScalar(cryoPulse);
        m.wasCryoFrozen = true;
      } else {
        m.cryoCageMesh.visible = false;
        m.wasCryoFrozen = false;
      }

      let desiredState: 'base' | 'hit' | 'windup' | 'poison' | 'cryo' | 'shock' | 'golden' =
        m.goldenApex ? 'golden' : 'base';
      if (m.hitFlash > 0) {
        m.hitFlash = Math.max(0, m.hitFlash - dt);
        desiredState = 'hit';
      } else if (m.cryoTimer > 0) {
        desiredState = 'cryo';
      } else if (m.shockTimer > 0) {
        desiredState = 'shock';
      } else if (m.dashWindup > 0 || m.spitWindup > 0 || m.sniperCharge > 0) {
        desiredState = 'windup';
      } else if (m.poisonTicksLeft > 0) {
        desiredState = 'poison';
      }

      if (m.visualState !== desiredState) {
        m.visualState = desiredState;
        const nextSkinMat =
          desiredState === 'hit'
            ? m.cache.hitFlashSkinMat
            : desiredState === 'golden'
            ? m.cache.goldenSkinMat
            : desiredState === 'cryo'
            ? m.cache.cryoSkinMat
            : desiredState === 'shock'
            ? m.cache.shockSkinMat
            : desiredState === 'windup'
            ? m.cache.dashWindupSkinMat
            : desiredState === 'poison'
            ? m.cache.poisonSkinMat
            : m.cache.elementSkinMats[m.element];
        for (let sm = 0; sm < m.skinMeshes.length; sm++) {
          m.skinMeshes[sm].material = nextSkinMat;
        }
        const nextEyeMat =
          desiredState === 'hit'
            ? m.cache.hitFlashEyeMat
            : desiredState === 'golden'
            ? m.cache.goldenEyeMat
            : m.cache.elementEyeMats[m.element];
        for (let em = 0; em < m.eyeMeshes.length; em++) {
          m.eyeMeshes[em].material = nextEyeMat;
        }
      }

      m.group.position.set(m.x, m.y + m.airY, m.z);
      m.group.rotation.y = m.facingAngle;
      if (m.hpBarGroup.visible) {
        m.hpBarGroup.lookAt(this.camera.position);
      }
    }

    // Update Pooled Mutant Ranged Bio-Bolts (with tumble spin & organic throb)
    for (let i = 0; i < this.mutantBioPool.length; i++) {
      const mp = this.mutantBioPool[i];
      if (!mp.active) continue;
      mp.life -= dt;
      mp.mesh.position.x += mp.vx * dt;
      mp.mesh.position.z += mp.vz * dt;
      mp.mesh.rotation.y += dt * 11;
      mp.mesh.rotation.x += dt * 7;
      mp.mesh.scale.setScalar(1 + Math.sin(elapsed * 18 + i) * 0.16);
      const dPlayer = Math.hypot(
        mp.mesh.position.x - this.playerPos.x,
        mp.mesh.position.z - this.playerPos.z
      );
      if (dPlayer < 1.15 && Math.abs(this.playerPos.y - 1.45) < 1.8) {
        const hitX = mp.mesh.position.x;
        const hitZ = mp.mesh.position.z;
        mp.active = false;
        mp.mesh.visible = false;
        if (!this.phaseActive && this.playerInvulnTimer <= 0) {
          this.damagePlayerArmor('Hit by Mutant Spitter Acid', 14, hitX, hitZ);
        }
        continue;
      }
      if (mp.life <= 0) {
        mp.active = false;
        mp.mesh.visible = false;
      }
    }

    // Update Boss AI, Stagger Window, 3-Phase Shield, Sweeping Laser Beam & Projectiles
    if (this.boss && this.boss.hp > 0) {
      const b = this.boss;
      this.bossFightElapsed += dt;

      if (b.staggeredLeft > 0) {
        b.staggeredLeft = Math.max(0, b.staggeredLeft - dt);
        b.hitRecoil = THREE.MathUtils.damp(b.hitRecoil, 0, 12, dt);
        b.sweepBeamMesh.visible = false;
        b.sweepTimer = 0;
        b.chargeTimer = 0;
        b.chargeVx = 0;
        b.chargeVz = 0;
        this.bossDoubleTapTimer = 0;

        b.group.position.set(b.x, 0, b.z);
        b.group.rotation.z = 0;
        b.hipPivot.position.y = 2.05;
        b.hipPivot.rotation.set(0.12, 0, Math.sin(elapsed * 9) * 0.04);
        b.leftLegPivot.rotation.set(-0.85, 0, -0.1);
        b.leftKneePivot.rotation.x = 1.45;
        b.rightLegPivot.rotation.set(-0.48, 0, 0.1);
        b.rightKneePivot.rotation.x = 1.15;
        b.torsoPivot.rotation.set(0.45, Math.sin(elapsed * 4) * 0.1, Math.sin(elapsed * 9) * 0.06);
        b.headPivot.rotation.set(0.52, Math.sin(elapsed * 6) * 0.18, 0);
        b.leftArmPivot.rotation.set(-0.32, 0, -0.34);
        b.leftElbowPivot.rotation.x = -0.35;
        b.rightArmPivot.rotation.set(-0.22, 0, 0.34);
        b.rightElbowPivot.rotation.x = -0.25;

        const stagFlash = 2.6 + Math.sin(elapsed * 24) * 0.9;
        b.coreMat.emissive.setHex(0xfde047);
        b.coreMat.emissiveIntensity = stagFlash;
        b.weakPointMat.emissive.setHex(0xfde047);
        b.weakPointMat.emissiveIntensity = stagFlash + 0.6;
        b.visorMat.emissiveIntensity = 0.8 + Math.sin(elapsed * 18) * 0.5;
        b.weaponHeatMat.emissiveIntensity = 0.9;
        b.skinMat.emissiveIntensity = 0.45;
        b.armorMat.emissiveIntensity = 0.06;
        b.weaponMuzzleMesh.scale.setScalar(1);
        for (let wi = 0; wi < b.weakPointNodes.length; wi++) {
          b.weakPointNodes[wi].scale.setScalar(1.2 + Math.sin(elapsed * 20 + wi) * 0.18);
        }

        if (b.staggeredLeft <= 0) {
          for (let pi = 0; pi < b.breakablePlates.length; pi++) {
            const plate = b.breakablePlates[pi];
            plate.intact = true;
            plate.mesh.visible = true;
            plate.mesh.position.copy(plate.basePos);
            plate.mesh.rotation.copy(plate.baseRot);
          }
          // Counter-burst on stagger recovery so player cannot hug safely forever
          this.bossAttackTimer = 0.65;
          this.spawnShockwaveRing(b.x, 0.5, b.z, 0xf97316, 11, 0.38);
        }
      } else {
        if (b.shieldTimer > 0) {
          b.shieldTimer = Math.max(0, b.shieldTimer - dt);
          b.shieldMesh.visible = b.shieldTimer > 0;
          b.shieldMesh.rotation.y += dt * 1.6;
          b.shieldMesh.rotation.x += dt * 0.9;
        } else if (b.shieldMesh.visible) {
          b.shieldMesh.visible = false;
        }

        // Phase 2 & 3 Periodic Elite Reinforcements
        if (b.phase >= 2) {
          this.bossSummonTimer -= dt;
          if (this.bossSummonTimer <= 0) {
            this.bossSummonTimer = b.phase === 3 ? 7.5 : 10.5;
            if (aliveMutants < 6) {
              const summonCount = b.phase === 3 ? 2 : 1;
              for (let si = 0; si < summonCount; si++) {
                const ang = Math.random() * Math.PI * 2;
                this.resolveOctagonBounds(
                  b.x + Math.cos(ang) * 18.0,
                  b.z + Math.sin(ang) * 18.0,
                  this.biome.arenaRadius - 6.0
                );
                const variant = pickVariantForRound(this.round + b.phase + 2, this.rng);
                this.spawnMutantAt(variant, this.round + b.phase, this._octRes.x, this._octRes.z, si);
              }
              this.pushCallout('BOSS SUMMONED ELITES!', '#fb7185', 1.25);
            }
          }
        }

        // Aggressive Predator Pursuit + Bull-Rush Lunge Charge Motion
        this.bossOrbitAngle += dt * (b.phase === 3 ? 1.4 : b.phase === 2 ? 1.15 : 0.9);
        const prevBx = b.x;
        const toPx = this.playerPos.x - b.x;
        const toPz = this.playerPos.z - b.z;
        const pDist = Math.max(0.01, Math.hypot(toPx, toPz));
        const pDirX = toPx / pDist;
        const pDirZ = toPz / pDist;

        if (b.chargeTimer > 0) {
          b.chargeTimer -= dt;
          b.x += b.chargeVx * dt;
          b.z += b.chargeVz * dt;
          if (Math.random() < 0.45) {
            this.spawnBurst(b.x, 1.2, b.z, 0xf97316, 0.35, 6);
          }
          if (b.chargeTimer <= 0) {
            b.chargeTimer = 0;
            b.chargeVx = 0;
            b.chargeVz = 0;
            b.attackFollowThrough = 0.32;
            this.spawnShockwaveRing(b.x, 0.4, b.z, 0xf43f5e, 9.5, 0.36);
            this.shakeAmount = Math.max(this.shakeAmount, 0.32 * this.settings.screenShake);
          }
        } else {
          const chaseSpeed =
            (b.enraged ? 18.5 : b.phase === 2 ? 14.5 : 11.2) *
            (b.attackWindup > 0 || b.sweepTimer > 0 ? 0.32 : 1.0);
          const strafeSign = Math.sin(this.bossOrbitAngle * 0.85) * 0.48;
          const moveApproach = pDist > 9.0 ? 1.0 : -0.25;
          const mvX = pDirX * moveApproach - pDirZ * strafeSign;
          const mvZ = pDirZ * moveApproach + pDirX * strafeSign;
          const mvLen = Math.max(0.01, Math.hypot(mvX, mvZ));
          b.x += (mvX / mvLen) * chaseSpeed * dt;
          b.z += (mvZ / mvLen) * chaseSpeed * dt;
        }

        // Boss vs Obstacles & Sector 09 Bulkhead Walls Collision
        if (this.ecosystem) {
          for (let oi = 0; oi < this.ecosystem.obstacles.length; oi++) {
            const obs = this.ecosystem.obstacles[oi];
            if (obs.destroyed || obs.height < 2.2) continue;
            const odx = b.x - obs.x;
            const odz = b.z - obs.z;
            const od = Math.hypot(odx, odz);
            const minObsD = obs.radius + b.radius + 0.35;
            if (od > 0.001 && od < minObsD) {
              b.x = obs.x + (odx / od) * minObsD;
              b.z = obs.z + (odz / od) * minObsD;
              if (b.chargeTimer > 0) {
                b.chargeTimer = 0;
                b.chargeVx = 0;
                b.chargeVz = 0;
                b.attackFollowThrough = 0.35;
                this.spawnShockwaveRing(b.x, 0.5, b.z, 0xfbbf24, 12, 0.42);
                this.spawnBurst(b.x, 3.0, b.z, 0xfbbf24, 0.5, 16);
                this.shakeAmount = Math.max(this.shakeAmount, 0.45 * this.settings.screenShake);
              }
            }
          }
        }
        if (this.resolveOctagonBounds(b.x, b.z, this.biome.arenaRadius - b.radius - 1.5)) {
          b.x = this._octRes.x;
          b.z = this._octRes.z;
          if (b.chargeTimer > 0) {
            b.chargeTimer = 0;
            b.chargeVx = 0;
            b.chargeVz = 0;
            b.attackFollowThrough = 0.35;
            this.spawnShockwaveRing(b.x, 0.5, b.z, 0xfbbf24, 12, 0.42);
            this.shakeAmount = Math.max(this.shakeAmount, 0.45 * this.settings.screenShake);
          }
        }

        b.hitRecoil = THREE.MathUtils.damp(b.hitRecoil, 0, 12, dt);
        if (b.attackFollowThrough > 0) {
          b.attackFollowThrough = Math.max(0, b.attackFollowThrough - dt);
        }

        // Phase 2/3 Staggered Double-Tap Follow-up Volley
        if (this.bossDoubleTapTimer > 0) {
          this.bossDoubleTapTimer -= dt;
          if (this.bossDoubleTapTimer <= 0) {
            this.bossDoubleTapTimer = 0;
            b.group.updateMatrixWorld(true);
            b.weaponMuzzleMesh.getWorldPosition(this._vec3A);
            const leadX = this.playerPos.x + this.velX * 0.35 - b.x;
            const leadZ = this.playerPos.z + this.velZ * 0.35 - b.z;
            const baseAng = Math.atan2(leadX, leadZ);
            const count = b.phase === 3 ? 7 : 5;
            const speed = b.phase === 3 ? 41 : 35;
            for (let k = 0; k < count; k++) {
              const spread = (k - (count - 1) / 2) * 0.16;
              const ang = baseAng + spread;
              const orb = this.acquirePoolSlot(this.bossOrbPool);
              orb.active = true;
              orb.vx = Math.sin(ang) * speed;
              orb.vz = Math.cos(ang) * speed;
              orb.life = 6.5;
              orb.mesh.position.set(this._vec3A.x, 2.0, this._vec3A.z);
              orb.mesh.visible = true;
            }
          }
        }

        let telegraphLift = 0;
        let chargeBoost = 1;
        let coreSwell = 1;
        let heatPct = b.chargeTimer > 0 ? 1.0 : 0;
        let armPose: 'march' | 'aim' | 'slam_raise' | 'slam_hit' | 'sweep' | 'vortex' =
          b.chargeTimer > 0 ? 'slam_hit' : 'march';
        let windupProg = 0;

        if (b.attackWindup > 0) {
          b.attackWindup -= dt;
          if (b.attackKind === 'shockwave') {
            const p = THREE.MathUtils.clamp(1 - b.attackWindup / 0.45, 0, 1);
            windupProg = p;
            heatPct = p * 0.95;
            armPose = 'slam_raise';
            telegraphLift = Math.sin(p * Math.PI * 0.5) * 0.95;
            chargeBoost = 1 + p * 3.5;
            coreSwell = 1 + p * 0.36;
            if (b.attackWindup <= 0) {
              b.attackWindup = 0;
              b.attackFollowThrough = 0.32;
              const ringCount = b.phase >= 2 ? 3 : 2;
              for (let ri = 0; ri < ringCount; ri++) {
                let sw: BossShockwave | null = null;
                for (let si = 0; si < this.bossShockwavePool.length; si++) {
                  if (!this.bossShockwavePool[si].active) {
                    sw = this.bossShockwavePool[si];
                    break;
                  }
                }
                if (!sw) sw = this.bossShockwavePool[0];
                sw.active = true;
                sw.x = b.x;
                sw.z = b.z;
                sw.radius = 3.5 + ri * 3.4;
                sw.maxRadius = 125;
                sw.speed = (b.enraged ? 38 : 31) + ri * 6.0;
                sw.hitPlayer = false;
                sw.mat.color.setHex(b.enraged ? 0xfb7185 : ri === 1 ? 0xc084fc : 0xfbbf24);
                sw.mat.opacity = 0.92;
                sw.mesh.position.set(b.x, 0.55, b.z);
                sw.mesh.scale.set(sw.radius, 1, sw.radius);
                sw.mesh.visible = true;
              }
              this.shakeAmount = Math.max(this.shakeAmount, 0.38 * this.settings.screenShake);
            }
          } else if (b.attackKind === 'charge') {
            const p = THREE.MathUtils.clamp(1 - b.attackWindup / 0.52, 0, 1);
            windupProg = p;
            heatPct = 0.4 + p * 0.6;
            armPose = 'slam_raise';
            telegraphLift = -p * 0.35;
            chargeBoost = 1 + p * 4.0;
            coreSwell = 1 + p * 0.35;
            if (b.attackWindup <= 0) {
              b.attackWindup = 0;
              b.chargeTimer = 0.68;
              const predX = this.playerPos.x + this.velX * 0.28 - b.x;
              const predZ = this.playerPos.z + this.velZ * 0.28 - b.z;
              const cLen = Math.max(0.01, Math.hypot(predX, predZ));
              const cSpd = b.enraged ? 54 : b.phase === 2 ? 49 : 44;
              b.chargeVx = (predX / cLen) * cSpd;
              b.chargeVz = (predZ / cLen) * cSpd;
              this.audio.playBossRoar();
              this.spawnShockwaveRing(b.x, 0.5, b.z, 0xf43f5e, 8.5, 0.3);
            }
          } else if (b.attackKind === 'barrage') {
            const p = THREE.MathUtils.clamp(1 - b.attackWindup / 0.32, 0, 1);
            windupProg = p;
            heatPct = p;
            armPose = 'aim';
            chargeBoost = 1 + p * 2.4;
            coreSwell = 1 + p * 0.25;
            if (b.attackWindup <= 0) {
              b.attackWindup = 0;
              b.attackFollowThrough = 0.26;
              b.group.updateMatrixWorld(true);
              b.weaponMuzzleMesh.getWorldPosition(this._vec3A);
              this.spawnBurst(this._vec3A.x, this._vec3A.y, this._vec3A.z, 0xf97316, 0.4, 12);
              const leadX = this.playerPos.x + this.velX * 0.28 - b.x;
              const leadZ = this.playerPos.z + this.velZ * 0.28 - b.z;
              const baseAng = Math.atan2(leadX, leadZ);
              const count = b.phase === 3 ? 9 : b.phase === 2 ? 7 : 5;
              const speed = b.phase === 3 ? 42 : b.phase === 2 ? 36 : 31;
              for (let k = 0; k < count; k++) {
                const spread = (k - (count - 1) / 2) * 0.16;
                const ang = baseAng + spread;
                const orb = this.acquirePoolSlot(this.bossOrbPool);
                orb.active = true;
                orb.vx = Math.sin(ang) * speed;
                orb.vz = Math.cos(ang) * speed;
                orb.life = 6.5;
                orb.mesh.position.set(this._vec3A.x, 2.0, this._vec3A.z);
                orb.mesh.visible = true;
              }
              if (b.phase >= 2) {
                this.bossDoubleTapTimer = 0.26;
              }
            }
          } else if (b.attackKind === 'spiral') {
            const p = THREE.MathUtils.clamp(1 - b.attackWindup / 0.36, 0, 1);
            windupProg = p;
            heatPct = p;
            armPose = 'aim';
            chargeBoost = 1 + p * 4.0;
            coreSwell = 1 + p * 0.3;
            if (b.attackWindup <= 0) {
              b.attackWindup = 0;
              b.attackFollowThrough = 0.28;
              b.group.updateMatrixWorld(true);
              b.weaponMuzzleMesh.getWorldPosition(this._vec3A);
              this.spawnBurst(this._vec3A.x, this._vec3A.y, this._vec3A.z, 0xf43f5e, 0.4, 12);
              this.bossSpiralAngle += 0.38;
              const ways = b.phase === 3 ? 18 : b.phase === 2 ? 14 : 10;
              const speed = b.phase === 3 ? 35 : b.phase === 2 ? 30 : 26;
              for (let k = 0; k < ways; k++) {
                const ang = this.bossSpiralAngle + (k / ways) * Math.PI * 2;
                const orb = this.acquirePoolSlot(this.bossOrbPool);
                orb.active = true;
                orb.vx = Math.sin(ang) * speed;
                orb.vz = Math.cos(ang) * speed;
                orb.life = 6.5;
                orb.mesh.position.set(b.x, 1.8, b.z);
                orb.mesh.visible = true;
              }
            }
          } else if (b.attackKind === 'meteor') {
            const p = THREE.MathUtils.clamp(1 - b.attackWindup / 0.42, 0, 1);
            windupProg = p;
            heatPct = p * 0.9;
            armPose = 'slam_raise';
            telegraphLift = Math.sin(p * Math.PI) * 0.75;
            chargeBoost = 1 + p * 2.8;
            if (b.attackWindup <= 0) {
              b.attackWindup = 0;
              b.attackFollowThrough = 0.28;
              const mCount = b.phase === 3 ? 11 : b.phase === 2 ? 8 : 5;
              this.audio.playMeteorWarning();
              for (let mi = 0; mi < mCount; mi++) {
                let mt: MeteorStrike | null = null;
                for (let s = 0; s < this.meteorPool.length; s++) {
                  if (!this.meteorPool[s].active) {
                    mt = this.meteorPool[s];
                    break;
                  }
                }
                if (!mt) continue;
                const ang = (mi / mCount) * Math.PI * 2 + Math.random() * 0.45;
                const rOff = mi === 0 ? 1.2 : mi < 3 ? 4.5 + Math.random() * 4.5 : 8 + Math.random() * 14;
                const leadScale = mi % 2 === 0 ? 0.55 : 0.15;
                let mx = this.playerPos.x + this.velX * leadScale + Math.cos(ang) * rOff;
                let mz = this.playerPos.z + this.velZ * leadScale + Math.sin(ang) * rOff;
                if (this.resolveOctagonBounds(mx, mz, this.biome.arenaRadius - 5.0)) {
                  mx = this._octRes.x;
                  mz = this._octRes.z;
                }
                mt.active = true;
                mt.x = mx;
                mt.z = mz;
                mt.maxTimer = 0.95;
                mt.timer = 0.95;
                mt.ringMat.opacity = 0.88;
                mt.ringMesh.position.set(mx, 0.14, mz);
                mt.ringMesh.rotation.x = -Math.PI / 2;
                mt.ringMesh.scale.setScalar(1.3);
                mt.ringMesh.visible = true;
                mt.spearMesh.position.set(mx, 38.0, mz);
                mt.spearMesh.rotation.x = Math.PI;
                mt.spearMesh.visible = true;
              }
            }
          } else if (b.attackKind === 'sweep') {
            const p = THREE.MathUtils.clamp(1 - b.attackWindup / 0.48, 0, 1);
            windupProg = p;
            heatPct = 0.45 + p * 0.55;
            armPose = 'sweep';
            chargeBoost = 1 + p * 3.2;
            coreSwell = 1 + p * 0.34;
            b.sweepAngle = -1.05;
            b.sweepBeamMesh.visible = true;
            b.sweepBeamMat.opacity = 0.24 + p * 0.28;
            b.sweepBeamMesh.rotation.y = b.sweepAngle;
            if (b.attackWindup <= 0) {
              b.attackWindup = 0;
              b.sweepTimer = b.enraged ? 1.15 : 1.25;
              b.sweepBeamMat.opacity = 0.94;
              this.audio.playMeteorWarning();
              if (b.phase >= 2) {
                for (let mi = 0; mi < 3; mi++) {
                  let mt: MeteorStrike | null = null;
                  for (let s = 0; s < this.meteorPool.length; s++) {
                    if (!this.meteorPool[s].active) {
                      mt = this.meteorPool[s];
                      break;
                    }
                  }
                  if (!mt) continue;
                  const ang = (mi / 3) * Math.PI * 2 + Math.random() * 0.6;
                  let mx = this.playerPos.x + Math.cos(ang) * (3 + Math.random() * 6);
                  let mz = this.playerPos.z + Math.sin(ang) * (3 + Math.random() * 6);
                  if (this.resolveOctagonBounds(mx, mz, this.biome.arenaRadius - 5.0)) {
                    mx = this._octRes.x;
                    mz = this._octRes.z;
                  }
                  mt.active = true;
                  mt.x = mx;
                  mt.z = mz;
                  mt.maxTimer = 1.05;
                  mt.timer = 1.05;
                  mt.ringMat.opacity = 0.85;
                  mt.ringMesh.position.set(mx, 0.14, mz);
                  mt.ringMesh.rotation.x = -Math.PI / 2;
                  mt.ringMesh.scale.setScalar(1.25);
                  mt.ringMesh.visible = true;
                  mt.spearMesh.position.set(mx, 38.0, mz);
                  mt.spearMesh.rotation.x = Math.PI;
                  mt.spearMesh.visible = true;
                }
              }
            }
          } else if (b.attackKind === 'vortex') {
            const p = THREE.MathUtils.clamp(1 - b.attackWindup / 0.62, 0, 1);
            windupProg = p;
            heatPct = p;
            armPose = 'vortex';
            chargeBoost = 1 + p * 4.5;
            coreSwell = 1 + p * 0.44;
            const pdx = b.x - this.playerPos.x;
            const pdz = b.z - this.playerPos.z;
            const pd = Math.max(1, Math.hypot(pdx, pdz));
            if (!this.phaseActive && pd > 6) {
              this.playerPos.x += (pdx / pd) * 14.0 * dt;
              this.playerPos.z += (pdz / pd) * 14.0 * dt;
            }
            if (b.attackWindup <= 0) {
              b.attackWindup = 0;
              b.attackFollowThrough = 0.35;
              let sw: BossShockwave | null = null;
              for (let si = 0; si < this.bossShockwavePool.length; si++) {
                if (!this.bossShockwavePool[si].active) {
                  sw = this.bossShockwavePool[si];
                  break;
                }
              }
              if (!sw) sw = this.bossShockwavePool[0];
              sw.active = true;
              sw.x = b.x;
              sw.z = b.z;
              sw.radius = 3.2;
              sw.maxRadius = 125;
              sw.speed = 36;
              sw.hitPlayer = false;
              sw.mat.color.setHex(0xc084fc);
              sw.mat.opacity = 0.94;
              sw.mesh.position.set(b.x, 0.55, b.z);
              sw.mesh.scale.set(3.2, 1, 3.2);
              sw.mesh.visible = true;
              const burstWays = b.phase === 3 ? 12 : 8;
              for (let k = 0; k < burstWays; k++) {
                const ang = (k / burstWays) * Math.PI * 2;
                const orb = this.acquirePoolSlot(this.bossOrbPool);
                orb.active = true;
                orb.vx = Math.sin(ang) * 32;
                orb.vz = Math.cos(ang) * 32;
                orb.life = 6.0;
                orb.mesh.position.set(b.x, 1.8, b.z);
                orb.mesh.visible = true;
              }
              this.shakeAmount = Math.max(this.shakeAmount, 0.44 * this.settings.screenShake);
            }
          }
        }

        if (b.sweepTimer > 0) {
          b.sweepTimer -= dt;
          b.sweepAngle += dt * (b.enraged ? 2.05 : 1.72);
          heatPct = 1.0;
          armPose = 'sweep';
          b.sweepBeamMesh.visible = true;
          b.sweepBeamMesh.rotation.y = b.sweepAngle;
          const worldYaw = b.group.rotation.y + b.sweepAngle;
          const bfx = Math.sin(worldYaw);
          const bfz = Math.cos(worldYaw);
          const relX = this.playerPos.x - b.x;
          const relZ = this.playerPos.z - b.z;
          const proj = relX * bfx + relZ * bfz;
          if (proj > 2 && proj < 115 && !this.phaseActive && this.playerInvulnTimer <= 0 && this.playerPos.y < 3.8) {
            const perp = Math.abs(relX * bfz - relZ * bfx);
            if (perp < 1.55) {
              this.damagePlayerArmor(`Vaporized by ${b.name} Sweep Beam`, 28, b.x, b.z);
            }
          }
          if (b.sweepTimer <= 0) {
            b.sweepTimer = 0;
            b.sweepBeamMesh.visible = false;
          }
        }

        if (b.attackFollowThrough > 0 && b.attackKind === 'shockwave') {
          armPose = 'slam_hit';
          heatPct = Math.max(heatPct, b.attackFollowThrough / 0.35);
        } else if (b.attackFollowThrough > 0 && (b.attackKind === 'barrage' || b.attackKind === 'spiral')) {
          armPose = 'aim';
          heatPct = Math.max(heatPct, (b.attackFollowThrough / 0.32) * 0.7);
        }

        const slamDip =
          b.attackKind === 'shockwave' && b.attackFollowThrough > 0
            ? Math.sin((b.attackFollowThrough / 0.35) * Math.PI) * 0.55
            : 0;

        b.walkPhase += dt * (b.chargeTimer > 0 ? 9.5 : b.enraged ? 5.6 : 4.2);
        const ws = Math.sin(b.walkPhase);
        const wc = Math.cos(b.walkPhase);

        b.group.position.set(
          b.x + (Math.random() - 0.5) * b.hitRecoil * 0.32,
          0,
          b.z + (Math.random() - 0.5) * b.hitRecoil * 0.32
        );
        if (b.sweepTimer <= 0 && b.chargeTimer <= 0) {
          b.group.rotation.y = Math.atan2(this.playerPos.x - b.x, this.playerPos.z - b.z);
        } else if (b.chargeTimer > 0) {
          b.group.rotation.y = Math.atan2(b.chargeVx, b.chargeVz);
        }
        b.group.rotation.z = THREE.MathUtils.clamp((b.x - prevBx) * 0.25, -0.14, 0.14);

        // Articulated Juggernaut Stride & Spine Counter-Twist (front = +Z)
        b.hipPivot.position.y = 3.05 + Math.abs(wc) * 0.14 + telegraphLift * 0.45 - slamDip;
        b.hipPivot.rotation.set(-b.hitRecoil * 0.12, ws * 0.1, wc * 0.05);
        b.leftLegPivot.rotation.set(-ws * 0.44, 0, -0.08);
        b.rightLegPivot.rotation.set(ws * 0.44, 0, 0.08);
        b.leftKneePivot.rotation.x = Math.max(0.08, wc * 0.58 + 0.24);
        b.rightKneePivot.rotation.x = Math.max(0.08, -wc * 0.58 + 0.24);

        const breath = Math.sin(elapsed * (b.enraged ? 5.2 : 3.4)) * 0.035;
        let torsoPitch = 0.08 + breath - b.hitRecoil * 0.3;
        let torsoYaw = -ws * 0.14;
        if (armPose === 'slam_raise') {
          torsoPitch -= windupProg * 0.26;
        } else if (armPose === 'slam_hit') {
          torsoPitch += 0.36;
        } else if (armPose === 'sweep') {
          torsoYaw += b.sweepAngle * 0.55;
        } else if (armPose === 'vortex') {
          torsoPitch -= 0.18 * windupProg;
        }
        b.torsoPivot.rotation.set(torsoPitch, torsoYaw, -wc * 0.04);
        b.headPivot.rotation.set(-torsoPitch * 0.5 + b.hitRecoil * 0.2, -torsoYaw * 0.4, 0);

        // Left Clawed Arm & Right Plasma/Laser Gauntlet Poses
        let lArmX = ws * 0.38 - 0.16;
        let lArmZ = -0.18;
        let lElbowX = -0.35 - Math.max(0, -ws) * 0.25;
        let rArmX = -ws * 0.34 - 0.28;
        let rArmY = 0;
        let rArmZ = 0.18;
        let rElbowX = -0.18;

        if (armPose === 'aim') {
          rArmX = -0.68 - b.hitRecoil * 0.2;
          rArmZ = 0.08;
          rElbowX = 0.25;
          lArmX = -0.25;
          lArmZ = -0.28;
          lElbowX = -0.55;
        } else if (armPose === 'slam_raise') {
          const raise = THREE.MathUtils.lerp(-0.2, -2.15, windupProg);
          lArmX = raise;
          rArmX = raise;
          lArmZ = -0.3;
          rArmZ = 0.3;
          lElbowX = -0.45;
          rElbowX = -0.35;
        } else if (armPose === 'slam_hit') {
          lArmX = 0.28;
          rArmX = 0.28;
          lElbowX = -0.15;
          rElbowX = -0.15;
        } else if (armPose === 'sweep') {
          rArmX = -0.48;
          rArmY = b.sweepAngle * 0.48;
          rArmZ = 0.12;
          rElbowX = 0.15;
          lArmX = -0.35;
          lArmZ = -0.32;
        } else if (armPose === 'vortex') {
          lArmX = -1.1;
          rArmX = -1.1;
          lArmZ = -0.55;
          rArmZ = 0.55;
          lElbowX = -0.45;
          rElbowX = -0.35;
        }

        b.leftArmPivot.rotation.set(lArmX, 0, lArmZ);
        b.leftElbowPivot.rotation.x = lElbowX;
        b.rightArmPivot.rotation.set(rArmX, rArmY, rArmZ);
        b.rightElbowPivot.rotation.x = rElbowX;

        // Bio-Core Pulse, Dorsal Exhausts, Muzzle Heat & Weak-Point Crack Jitter
        const beat = 1 + Math.sin(elapsed * (b.enraged ? 8.5 : 4.5)) * 0.08 - b.hitRecoil * 0.28;
        b.coreMesh.scale.setScalar(Math.max(0.65, beat * coreSwell));
        b.coreMesh.rotation.y += dt * 1.4 * chargeBoost;
        b.coreMesh.rotation.x += dt * 0.85 * chargeBoost;
        const haloScale = 11 * coreSwell + Math.sin(elapsed * 6) * 1.1;
        b.bossHalo.scale.set(haloScale, haloScale, 1);

        b.auraRing.rotation.z += dt * (b.enraged ? 2.6 : 1.2) * chargeBoost;
        b.auraRing.scale.setScalar(1 + Math.sin(elapsed * 4.2) * 0.07 + telegraphLift * 0.08);

        b.weaponMuzzleMesh.scale.setScalar(1 + heatPct * 0.9 + Math.sin(elapsed * 22) * heatPct * 0.15);
        b.weaponHeatMat.emissiveIntensity = 1.6 + heatPct * 3.8;
        for (let di = 0; di < b.dorsalExhausts.length; di++) {
          b.dorsalExhausts[di].scale.setScalar(1 + heatPct * 0.6 + Math.sin(elapsed * 16 + di) * 0.15);
        }

        const stagFrac = b.stagger / b.maxStagger;
        for (let wi = 0; wi < b.weakPointNodes.length; wi++) {
          b.weakPointNodes[wi].scale.setScalar(1 + Math.sin(elapsed * 9 + wi * 1.2) * 0.14 + heatPct * 0.2);
          b.weakPointNodes[wi].rotation.y += dt * 2.2;
        }
        for (let pi = 0; pi < b.breakablePlates.length; pi++) {
          const plate = b.breakablePlates[pi];
          if (!plate.intact) continue;
          const nearBreak = THREE.MathUtils.clamp((stagFrac - plate.threshold * 0.65) / (plate.threshold * 0.35), 0, 1);
          if (nearBreak > 0.05) {
            const vib = nearBreak * 0.045;
            plate.mesh.position.set(
              plate.basePos.x + Math.sin(elapsed * 38 + pi) * vib,
              plate.basePos.y + Math.cos(elapsed * 42 + pi) * vib,
              plate.basePos.z
            );
            plate.mesh.rotation.z = plate.baseRot.z + Math.sin(elapsed * 28 + pi) * nearBreak * 0.1;
          }
        }

        if (b.poisonTicksLeft > 0) {
          b.poisonTimer -= dt;
          if (b.poisonTimer <= 0) {
            b.poisonTimer = 0.9;
            b.poisonTicksLeft -= 1;
            b.hp = Math.max(0, b.hp - 8);
            this.spawnBurst(b.x, 4.8, b.z, 0x4ade80, 0.35, 10);
            if (b.hp <= 0) {
              this.handleBossDefeated();
              return;
            }
          }
        }

        if (b.hitFlash > 0) {
          b.hitFlash = Math.max(0, b.hitFlash - dt);
          b.coreMat.emissive.setHex(0xffffff);
          b.coreMat.emissiveIntensity = 3.2;
          b.skinMat.emissiveIntensity = 2.0;
          b.armorMat.emissiveIntensity = 0.55;
        } else if (b.attackWindup > 0) {
          b.coreMat.emissive.setHex(
            b.attackKind === 'shockwave'
              ? 0xfbbf24
              : b.attackKind === 'vortex'
              ? 0xc084fc
              : 0xfb7185
          );
          b.coreMat.emissiveIntensity = 3.0 + Math.sin(elapsed * 22) * 0.6;
          b.skinMat.emissiveIntensity = 0.85;
          b.armorMat.emissiveIntensity = 0.1;
        } else if (b.poisonTicksLeft > 0) {
          b.coreMat.emissive.setHex(0x22c55e);
          b.coreMat.emissiveIntensity = 2.4;
          b.skinMat.emissiveIntensity = 0.95;
          b.armorMat.emissiveIntensity = 0.12;
        } else {
          b.coreMat.emissive.setHex(b.enraged ? 0xff2a55 : 0xf43f5e);
          b.coreMat.emissiveIntensity = 2.1 + Math.sin(elapsed * 5) * 0.35;
          b.skinMat.emissiveIntensity = b.enraged ? 1.05 : 0.72;
          b.armorMat.emissiveIntensity = 0.08;
        }
        b.weakPointMat.emissive.setHex(b.enraged ? 0xfbbf24 : 0xf43f5e);
        b.weakPointMat.emissiveIntensity = 2.2 + Math.sin(elapsed * 10) * 0.4;
        b.visorMat.emissiveIntensity = 3.0 + heatPct * 1.4;

        if (b.attackWindup <= 0 && b.sweepTimer <= 0 && b.chargeTimer <= 0) {
          this.bossAttackTimer -= dt;
          if (this.bossAttackTimer <= 0) {
            this.bossAttackTimer = b.phase === 3 ? 0.92 : b.phase === 2 ? 1.25 : 1.7;
            this.bossAttackCounter += 1;
            const idx = this.bossAttackCounter % (b.phase === 1 ? 5 : 7);
            if (idx === 0) {
              b.attackKind = 'barrage';
              b.attackWindup = 0.32;
            } else if (idx === 1) {
              b.attackKind = 'charge';
              b.attackWindup = 0.52;
              this.spawnShockwaveRing(b.x, 0.35, b.z, 0xf43f5e, 7.2, 0.38);
            } else if (idx === 2) {
              b.attackKind = 'shockwave';
              b.attackWindup = 0.45;
              this.spawnShockwaveRing(b.x, 0.3, b.z, 0xfbbf24, 6.2, 0.38);
            } else if (idx === 3) {
              b.attackKind = 'meteor';
              b.attackWindup = 0.42;
            } else if (idx === 4) {
              b.attackKind = 'sweep';
              b.attackWindup = 0.48;
            } else if (idx === 5) {
              b.attackKind = 'spiral';
              b.attackWindup = 0.36;
            } else {
              b.attackKind = 'vortex';
              b.attackWindup = 0.62;
              this.spawnShockwaveRing(b.x, 0.4, b.z, 0xc084fc, 8.5, 0.45);
            }
          }
        }
      }
    }

    // Update Orbital Meteor Strikes
    for (let i = 0; i < this.meteorPool.length; i++) {
      const mt = this.meteorPool[i];
      if (!mt.active) continue;
      mt.timer -= dt;
      const t = THREE.MathUtils.clamp(1 - mt.timer / mt.maxTimer, 0, 1);
      mt.ringMesh.scale.setScalar(1.3 - t * 0.45);
      mt.ringMat.opacity = 0.45 + t * 0.5;
      mt.spearMesh.position.y = THREE.MathUtils.lerp(38.0, 2.2, t * t);
      mt.spearMesh.rotation.y += dt * 8;
      if (mt.timer <= 0) {
        mt.active = false;
        mt.ringMesh.visible = false;
        mt.spearMesh.visible = false;
        this.audio.playMeteorImpact();
        this.spawnBurst(mt.x, 1.4, mt.z, 0xf43f5e, 0.48, 18);
        this.spawnShockwaveRing(mt.x, 0.25, mt.z, 0xfb7185, 5.6, 0.36);
        this.shakeAmount = Math.max(this.shakeAmount, 0.3);
        const dp = Math.hypot(this.playerPos.x - mt.x, this.playerPos.z - mt.z);
        if (dp < 4.2 && this.playerPos.y < 3.6 && !this.phaseActive && this.playerInvulnTimer <= 0) {
          this.damagePlayerArmor('Obliterated by Orbital Meteor', 28, mt.x, mt.z);
        }
      }
    }

    // Update Pooled Boss Projectiles & Shockwaves (with spin & plasma throb)
    for (let i = 0; i < this.bossOrbPool.length; i++) {
      const bp = this.bossOrbPool[i];
      if (!bp.active) continue;
      bp.life -= dt;
      bp.mesh.position.x += bp.vx * dt;
      bp.mesh.position.z += bp.vz * dt;
      bp.mesh.rotation.y += dt * 8.5;
      bp.mesh.rotation.z += dt * 6.5;
      bp.mesh.scale.setScalar(1 + Math.sin(elapsed * 16 + i) * 0.14);
      const dPlayer = Math.hypot(
        bp.mesh.position.x - this.playerPos.x,
        bp.mesh.position.z - this.playerPos.z
      );
      if (dPlayer < 1.4 && Math.abs(this.playerPos.y - 1.45) < 1.9) {
        const hitX = bp.mesh.position.x;
        const hitZ = bp.mesh.position.z;
        bp.active = false;
        bp.mesh.visible = false;
        if (!this.phaseActive && this.playerInvulnTimer <= 0) {
          this.damagePlayerArmor('Struck by Boss Plasma Barrage', 25, hitX, hitZ);
        }
        continue;
      }
      if (bp.life <= 0) {
        bp.active = false;
        bp.mesh.visible = false;
      }
    }

    for (let i = 0; i < this.bossShockwavePool.length; i++) {
      const sw = this.bossShockwavePool[i];
      if (!sw.active) continue;
      sw.radius += sw.speed * dt;
      sw.mesh.scale.set(sw.radius, 1, sw.radius);
      sw.mat.opacity = Math.max(0, 1 - sw.radius / sw.maxRadius);
      if (!sw.hitPlayer && !this.phaseActive && this.playerInvulnTimer <= 0) {
        const dPlayer = Math.hypot(
          this.playerPos.x - sw.x,
          this.playerPos.z - sw.z
        );
        if (Math.abs(dPlayer - sw.radius) < 1.45 && this.playerPos.y < 2.25) {
          sw.hitPlayer = true;
          this.damagePlayerArmor('Crushed by Boss Shockwave', 28, sw.x, sw.z);
        }
      }
      if (sw.radius >= sw.maxRadius) {
        sw.active = false;
        sw.mesh.visible = false;
      }
    }

    // Round Clear & Between-Wave Upgrade Draft Trigger
    const bossAlive = Boolean(this.boss && this.boss.hp > 0);
    if (aliveMutants === 0 && !bossAlive) {
      if (this.roundTransitionTimer <= 0) {
        this.roundTransitionTimer = 1.15;
        this.armorHp = Math.min(this.maxArmorHp, this.armorHp + 15);
        this.stamina = Math.min(100, this.stamina + 40);
        this.score += 350 * this.round;
        this.awardCoins(15 + this.round * 4);
        this.audio.playPortalTransition();
      } else {
        this.roundTransitionTimer -= dt;
        if (this.roundTransitionTimer <= 0) {
          this.roundTransitionTimer = 0;
          const luck =
            this.meta.upgrades.truffle_luck * 0.12 +
            this.getStack('truffle_greed') * 0.15;
          this.draftRerollCost = 30;
          this.draftChoices = rollUpgradeDraft(
            this.activeUpgradeList,
            () => Math.random(),
            luck
          );
          if (this.draftChoices.length > 0) {
            this.phase = 'draft';
            this.keys.clear();
            this.input.shootHeld = false;
            if (document.pointerLockElement === this.renderer.domElement) {
              document.exitPointerLock();
            }
            this.onPhaseChange('draft', this.buildSnapshot());
          } else {
            this.advanceToNextRound();
          }
        }
      }
    }
  }

  private damagePlayerArmor(
    reason: string,
    amount = 18,
    sourceX?: number,
    sourceZ?: number
  ): void {
    this.playerInvulnTimer = 0.85;
    if (this.boss && this.boss.hp > 0) {
      this.bossDamagedThisFight = true;
    }
    const armorMitigation = Math.max(0.7, 1 - this.getStack('armor_forged') * 0.1);
    let remaining = Math.max(1, Math.round(amount * armorMitigation));
    if (this.shieldHp > 0) {
      const absorbed = Math.min(this.shieldHp, remaining);
      this.shieldHp -= absorbed;
      remaining -= absorbed;
      if (this.shieldHp <= 0) {
        this.audio.playShieldBreak();
        this.spawnShockwaveRing(this.playerPos.x, 1.3, this.playerPos.z, 0xc084fc, 4.2, 0.28);
      }
    }
    this.armorHp = Math.max(0, this.armorHp - remaining);
    this.shakeAmount = 0.65 * this.settings.screenShake;
    this.damageFlashTimer = 0.42;
    if (sourceX !== undefined && sourceZ !== undefined) {
      const dx = sourceX - this.playerPos.x;
      const dz = sourceZ - this.playerPos.z;
      const worldAngle = Math.atan2(dx, -dz);
      this.damageDirAngle = worldAngle + this.playerHeading;
    } else {
      this.damageDirAngle = 0;
    }
    this.combo = 1;
    this.comboTimer = 0;
    this.audio.playPlayerHurt();

    if (this.armorHp <= 0) {
      if (this.getStack('second_wind') > 0 && !this.secondWindUsed) {
        this.secondWindUsed = true;
        this.playerInvulnTimer = 2.4;
        this.armorHp = Math.round(this.maxArmorHp * 0.55);
        this.shieldHp = Math.round(this.maxShieldHp * 0.55);
        this.audio.playSecondWind();
        this.pushCallout('SECOND WIND PROTOCOL!', '#fde047', 2.2);
        this.spawnShockwaveRing(this.playerPos.x, 0.5, this.playerPos.z, 0xfde047, 14, 0.45);
        for (let i = 0; i < this.mutants.length; i++) {
          const m = this.mutants[i];
          if (m.dead) continue;
          const dx = m.x - this.playerPos.x;
          const dz = m.z - this.playerPos.z;
          const d = Math.hypot(dx, dz);
          if (d < 14) {
            const nx = d > 0.01 ? dx / d : 1;
            const nz = d > 0.01 ? dz / d : 0;
            this.damageMutant(m, 45, false, false, nx * 24, nz * 24, 2.0, false, 'slam', false, true);
          }
        }
        return;
      }
      this.triggerGameOver(reason);
    }
  }

  private handleBossDefeated(): void {
    if (!this.boss) return;
    const tier = this.boss.tier;
    const bName = this.boss.name;
    this.hitstopTimer = 0.055;
    this.shakeAmount = 0.95 * this.settings.screenShake;
    this.spawnBurst(this.boss.x, 5.0, this.boss.z, 0xfbbf24, 0.85, 36);
    this.spawnBurst(this.boss.x, 5.0, this.boss.z, 0x2dd4bf, 0.7, 28);
    this.spawnDebrisBurst(this.boss.x, 4.5, this.boss.z, 0xfbbf24);
    this.scene.remove(this.boss.group);
    this.boss.dispose();
    this.boss = null;

    for (const bp of this.bossOrbPool) {
      bp.active = false;
      bp.mesh.visible = false;
    }
    for (const sw of this.bossShockwavePool) {
      sw.active = false;
      sw.mesh.visible = false;
    }
    for (const mt of this.meteorPool) {
      mt.active = false;
      mt.ringMesh.visible = false;
      mt.spearMesh.visible = false;
    }

    this.bossesDefeated += 1;
    this.score += 2500 * tier;
    this.awardCoins(80 * tier);
    this.meta.totalBossKills += 1;
    const prevTrophy = this.meta.bossTrophies[tier];
    const clearSec = Math.round(this.bossFightElapsed * 10) / 10;
    this.meta.bossTrophies[tier] = {
      tier,
      name: bName,
      kills: (prevTrophy?.kills ?? 0) + 1,
      fastestSec:
        prevTrophy?.fastestSec !== null && prevTrophy?.fastestSec !== undefined
          ? Math.min(prevTrophy.fastestSec, clearSec)
          : clearSec,
      noHitClears: (prevTrophy?.noHitClears ?? 0) + (this.bossDamagedThisFight ? 0 : 1),
    };
    this.unlockAchievement('boss_slayer');
    if (!this.bossDamagedThisFight) {
      this.unlockAchievement('untouchable');
    }
    saveMetaProgress(this.meta);
    this.audio.playBossDefeat();
  }

  private updateGameplay(dt: number, elapsed: number): void {
    if (this.playerInvulnTimer > 0) {
      this.playerInvulnTimer = Math.max(0, this.playerInvulnTimer - dt);
    }
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer <= 0) {
        this.combo = 1;
      }
    }
    if (this.hitmarkerTimer > 0) {
      this.hitmarkerTimer = Math.max(0, this.hitmarkerTimer - dt);
    }
    if (this.critHitTimer > 0) {
      this.critHitTimer = Math.max(0, this.critHitTimer - dt);
    }
    if (this.killHitTimer > 0) {
      this.killHitTimer = Math.max(0, this.killHitTimer - dt);
    }
    if (this.damageFlashTimer > 0) {
      this.damageFlashTimer = Math.max(0, this.damageFlashTimer - dt);
    }
    if (this.shakeAmount > 0) {
      this.shakeAmount = Math.max(0, this.shakeAmount - dt * 3.0);
    }

    // 1. Calibrated 1st-Person Screen Look (Spike-filtered, Invert-Y & Look Smoothing aware)
    const rawDeltaX = THREE.MathUtils.clamp(this.input.lookDeltaX, -140, 140);
    const rawDeltaY = THREE.MathUtils.clamp(this.input.lookDeltaY, -140, 140);
    this.input.lookDeltaX = 0;
    this.input.lookDeltaY = 0;

    // Weapon Inertia Sway from look velocity
    this.gunSwayX = THREE.MathUtils.damp(
      this.gunSwayX,
      THREE.MathUtils.clamp(-rawDeltaX * 0.0014, -0.042, 0.042),
      12,
      dt
    );
    this.gunSwayY = THREE.MathUtils.damp(
      this.gunSwayY,
      THREE.MathUtils.clamp(rawDeltaY * 0.0014, -0.035, 0.035),
      12,
      dt
    );

    if (Math.abs(rawDeltaX) > 0.0001) {
      const yawSens = 0.00185 * this.settings.sensitivity;
      this.targetHeading -= rawDeltaX * yawSens;
    }
    if (Math.abs(rawDeltaY) > 0.0001) {
      const invertSign = this.settings.invertY ? -1 : 1;
      const pitchSens =
        0.00185 *
        this.settings.sensitivity *
        this.settings.verticalSensRatio *
        invertSign;
      this.targetPitch = THREE.MathUtils.clamp(
        this.targetPitch - rawDeltaY * pitchSens,
        -1.22,
        1.22
      );
    }

    if (this.settings.lookSmoothing <= 0.02) {
      this.playerHeading = this.targetHeading;
      this.lookPitchOffset = this.targetPitch;
    } else {
      const smoothRate = THREE.MathUtils.lerp(62, 14, this.settings.lookSmoothing);
      this.playerHeading = THREE.MathUtils.damp(
        this.playerHeading,
        this.targetHeading,
        smoothRate,
        dt
      );
      this.lookPitchOffset = THREE.MathUtils.damp(
        this.lookPitchOffset,
        this.targetPitch,
        smoothRate,
        dt
      );
    }

    // 2. Manual FPS Movement with Customizable Keybindings (Auto-Run OFF)
    const kb = this.settings.keyBindings;
    let moveForward = 0;
    if (this.keys.has(kb.moveForward) || this.keys.has('ArrowUp')) moveForward += 1;
    if (this.keys.has(kb.moveBackward) || this.keys.has('ArrowDown')) moveForward -= 1;

    let moveStrafe = 0;
    if (this.keys.has(kb.moveLeft) || this.keys.has('ArrowLeft')) moveStrafe -= 1;
    if (this.keys.has(kb.moveRight) || this.keys.has('ArrowRight')) moveStrafe += 1;

    moveForward = THREE.MathUtils.clamp(moveForward - this.input.joyY, -1, 1);
    moveStrafe = THREE.MathUtils.clamp(moveStrafe + this.input.joyX, -1, 1);

    const inputMag = Math.hypot(moveForward, moveStrafe);
    if (inputMag > 1) {
      moveForward /= inputMag;
      moveStrafe /= inputMag;
    }

    const isMoving = inputMag > 0.06;
    if (!isMoving) {
      this.sprintToggled = false;
    }
    const sprintKeyHeld =
      this.keys.has(kb.sprint) ||
      (kb.sprint === 'ShiftLeft' && this.keys.has('ShiftRight'));
    const wantsSprint =
      this.input.boost ||
      (this.settings.sprintMode === 'toggle' ? this.sprintToggled : sprintKeyHeld);
    const isSprinting = isMoving && wantsSprint && this.stamina > 2;

    if (isSprinting) {
      this.stamina = Math.max(0, this.stamina - dt * 28);
    } else {
      this.stamina = Math.min(100, this.stamina + dt * 20);
    }

    // Phase Shift Ability
    if (this.phaseCooldown > 0) {
      this.phaseCooldown = Math.max(0, this.phaseCooldown - dt);
    }
    if (this.phaseActive) {
      this.phaseDurationLeft -= dt;
      if (this.phaseDurationLeft <= 0) {
        this.phaseActive = false;
        this.phaseDurationLeft = 0;
      }
    }
    if (this.input.phaseQueued) {
      this.input.phaseQueued = false;
      if (!this.phaseActive && this.phaseCooldown <= 0) {
        this.phaseActive = true;
        this.phaseDurationLeft = 2.6;
        this.phaseCooldown = 8.0 * this.getCooldownScale();
        this.audio.playPhase();
        this.spawnShockwaveRing(this.playerPos.x, 0.25, this.playerPos.z, 0x22d3ee, 7.5, 0.34);
        this.spawnBurst(this.playerPos.x, 1.3, this.playerPos.z, 0x22d3ee, 0.26, 18);
        if (this.beamHeat > 0) {
          this.ventHeatOnDash(this.playerPos.x, this.playerPos.z);
        }
        // Phase shockwave pushes nearby mutants back cleanly
        for (let mi = 0; mi < this.mutants.length; mi++) {
          const m = this.mutants[mi];
          if (m.dead) continue;
          const pdx = m.x - this.playerPos.x;
          const pdz = m.z - this.playerPos.z;
          const pd = Math.hypot(pdx, pdz);
          if (pd < 7.5) {
            const nx = pd > 0.01 ? pdx / pd : 1;
            const nz = pd > 0.01 ? pdz / pd : 0;
            m.kbX += nx * 16;
            m.kbZ += nz * 16;
            m.staggerPitch = 0.5;
          }
        }
      }
    }

    // Jump, Thruster Air-Dash, Ground-Slam / Slide-Dash & Ground Landing Impact Spring
    const agilityMult = 1 + this.meta.upgrades.boar_agility * 0.05;
    const baseHeight = 1.45;
    if (this.input.leapQueued) {
      this.input.leapQueued = false;
      if (this.playerPos.y <= baseHeight + 0.15) {
        this.verticalVel = 14.5 * Math.min(1.22, agilityMult);
        this.landingVel = 2.8;
        this.audio.playLeap();
      } else if (!this.airDashUsed) {
        this.airDashUsed = true;
        this.verticalVel = Math.max(this.verticalVel, 0) + 13.5;
        const dashFwdX = -Math.sin(this.playerHeading);
        const dashFwdZ = -Math.cos(this.playerHeading);
        this.velX += dashFwdX * 16 * agilityMult;
        this.velZ += dashFwdZ * 16 * agilityMult;
        this.audio.playAirBoost();
        if (this.beamHeat > 0) {
          this.ventHeatOnDash(this.playerPos.x, this.playerPos.z);
        }
        this.spawnShockwaveRing(
          this.playerPos.x,
          this.playerPos.y - 0.6,
          this.playerPos.z,
          0x38bdf8,
          4.2,
          0.26
        );
      }
    }

    if (this.input.slamQueued) {
      this.input.slamQueued = false;
      if (this.playerPos.y > baseHeight + 0.55) {
        if (!this.groundSlamPending) {
          this.groundSlamPending = true;
          this.slamStartY = this.playerPos.y;
          this.verticalVel = Math.min(this.verticalVel, -36);
          this.audio.playAirBoost();
        }
      } else if (this.slideCooldown <= 0) {
        this.slideCooldown = 1.05 * this.getCooldownScale();
        this.slideTimer = 0.28;
        const fwdX = -Math.sin(this.playerHeading);
        const fwdZ = -Math.cos(this.playerHeading);
        const rgtX = Math.cos(this.playerHeading);
        const rgtZ = -Math.sin(this.playerHeading);
        const sx = isMoving ? fwdX * moveForward + rgtX * moveStrafe : fwdX;
        const sz = isMoving ? fwdZ * moveForward + rgtZ * moveStrafe : fwdZ;
        const sLen = Math.max(0.01, Math.hypot(sx, sz));
        this.velX = (sx / sLen) * 34 * agilityMult;
        this.velZ = (sz / sLen) * 34 * agilityMult;
        this.landingVel = -2.2;
        this.audio.playAirBoost();
        if (this.beamHeat > 0) {
          this.ventHeatOnDash(this.playerPos.x, this.playerPos.z);
        }
        this.spawnShockwaveRing(this.playerPos.x, 0.25, this.playerPos.z, 0x2dd4bf, 4.0, 0.25);
      }
    }

    const preLandVel = this.verticalVel;
    this.verticalVel -= this.effectivePhysics.gravity * dt;
    this.playerPos.y += this.verticalVel * dt;
    if (this.playerPos.y <= baseHeight) {
      this.playerPos.y = baseHeight;
      this.airDashUsed = false;
      if (this.groundSlamPending) {
        this.groundSlamPending = false;
        this.executeGroundSlam(Math.max(1.5, this.slamStartY - baseHeight));
        this.landingVel = -3.4;
      } else if (this.wasAirborne && preLandVel < -4.5) {
        const impact = Math.min(1.6, Math.abs(preLandVel) / 14);
        this.landingVel = -impact * 2.1;
        this.shakeAmount = Math.max(this.shakeAmount, impact * 0.12);
        this.audio.playLandThud(impact);
      }
      this.verticalVel = 0;
    } else if (this.playerPos.y > 36.0) {
      this.playerPos.y = 36.0;
      this.verticalVel = Math.min(this.verticalVel, 0);
    }

    // Second-order Landing Spring Update
    const landForce = -170 * this.landingSpring - 16 * this.landingVel;
    this.landingVel += landForce * dt;
    this.landingSpring = THREE.MathUtils.clamp(
      this.landingSpring + this.landingVel * dt,
      -0.38,
      0.18
    );

    const forwardX = -Math.sin(this.playerHeading);
    const forwardZ = -Math.cos(this.playerHeading);
    const rightX = Math.cos(this.playerHeading);
    const rightZ = -Math.sin(this.playerHeading);

    const phaseMult = this.phaseActive ? 1.35 : 1.0;
    const maxMoveSpeed = (isSprinting ? 23.5 : 15.0) * phaseMult * agilityMult;
    const targetVx = (forwardX * moveForward + rightX * moveStrafe) * maxMoveSpeed;
    const targetVz = (forwardZ * moveForward + rightZ * moveStrafe) * maxMoveSpeed;
    const accelDamp = isMoving ? 14.0 : 12.5;
    this.velX = THREE.MathUtils.damp(this.velX, targetVx, accelDamp, dt);
    this.velZ = THREE.MathUtils.damp(this.velZ, targetVz, accelDamp, dt);
    if (!isMoving && Math.hypot(this.velX, this.velZ) < 0.08) {
      this.velX = 0;
      this.velZ = 0;
    }

    this.playerPos.x += this.velX * dt;
    this.playerPos.z += this.velZ * dt;
    this.currentSpeed = Math.hypot(this.velX, this.velZ);

    // 3. 1st-Person Camera Placement, Landing Dip, Recoil Kick & Dynamic Strafe Roll
    const airborne = this.playerPos.y > baseHeight + 0.12;
    this.wasAirborne = airborne;
    this.sprintBlend = THREE.MathUtils.damp(this.sprintBlend, isSprinting ? 1 : 0, 10, dt);
    this.camRecoilPitch = THREE.MathUtils.damp(this.camRecoilPitch, 0, 18, dt);

    if (!airborne && this.currentSpeed > 0.6) {
      this.walkPhase += dt * this.currentSpeed * 0.78;
    }
    const bobScale = !airborne ? Math.min(1, this.currentSpeed / 15) : 0;
    const bobY = Math.sin(this.walkPhase * 2) * 0.062 * bobScale;
    const bobX = Math.cos(this.walkPhase) * 0.036 * bobScale;
    this.strafeRoll = THREE.MathUtils.damp(
      this.strafeRoll,
      -moveStrafe * 0.03,
      10,
      dt
    );

    const shakeScale = this.settings.screenShake;
    const shakeX =
      this.shakeAmount > 0.004 && shakeScale > 0.01
        ? (Math.random() - 0.5) * this.shakeAmount * 0.055 * shakeScale
        : 0;
    const shakeY =
      this.shakeAmount > 0.004 && shakeScale > 0.01
        ? (Math.random() - 0.5) * this.shakeAmount * 0.055 * shakeScale
        : 0;

    this.camera.position.set(
      this.playerPos.x,
      this.playerPos.y + 1.25 + bobY + this.landingSpring * 0.55,
      this.playerPos.z
    );
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(
      this.lookPitchOffset + this.camRecoilPitch + shakeX,
      this.playerHeading + shakeY,
      this.strafeRoll
    );
    this.camera.updateMatrixWorld();

    const targetFov =
      this.settings.fov +
      (isSprinting ? 6 : 0) +
      (this.phaseActive ? 7 : 0) +
      (this.overdriveTimer > 0 ? 3 : 0);
    const nextFov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
    if (Math.abs(nextFov - this.camera.fov) > 0.02) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }

    // 4. Spring-Damper 1st-Person Twin Laser Guns Rig (Walk Figure-8, Swap Flip, Landing Dip, Kickback Spring, Spinning Coils)
    if (this.fpsRig) {
      const kRec = 240;
      const dRec = 20;
      this.leftRecoilVel += (-kRec * this.leftRecoil - dRec * this.leftRecoilVel) * dt;
      this.rightRecoilVel += (-kRec * this.rightRecoil - dRec * this.rightRecoilVel) * dt;
      this.leftRecoil = Math.max(-0.08, this.leftRecoil + this.leftRecoilVel * dt);
      this.rightRecoil = Math.max(-0.08, this.rightRecoil + this.rightRecoilVel * dt);

      if (this.weaponSwapTimer > 0) {
        this.weaponSwapTimer = Math.max(0, this.weaponSwapTimer - dt);
      }
      const swapCurve =
        this.weaponSwapTimer > 0
          ? Math.sin((this.weaponSwapTimer / 0.28) * Math.PI)
          : 0;
      const swapDip = -swapCurve * 0.26;
      const swapPitch = -swapCurve * 0.85;
      const swapRoll = swapCurve * 0.42;

      const isOverdrive = this.overdriveTimer > 0;
      const sprintCant = this.sprintBlend * 0.11;
      const idleBreathY = Math.sin(elapsed * 2.1) * 0.008;
      const idleBreathX = Math.cos(elapsed * 1.4) * 0.005;
      const landDip = this.landingSpring * 0.16;

      this.fpsRig.leftGunGroup.position.set(
        -0.42 + bobX * 0.6 + idleBreathX + this.gunSwayX,
        -0.34 + bobY * 0.5 + idleBreathY + landDip + swapDip + this.gunSwayY - this.sprintBlend * 0.03,
        -0.56 + this.leftRecoil * 0.11
      );
      this.fpsRig.leftGunGroup.rotation.set(
        0.03 + this.leftRecoil * 0.22 + swapPitch - landDip * 0.4,
        0.045 + this.gunSwayX * 0.55 - this.sprintBlend * 0.08,
        0.06 + sprintCant + swapRoll
      );

      this.fpsRig.rightGunGroup.position.set(
        0.42 + bobX * 0.6 - idleBreathX + this.gunSwayX,
        -0.34 + bobY * 0.5 + idleBreathY + landDip + swapDip + this.gunSwayY - this.sprintBlend * 0.03,
        -0.56 + this.rightRecoil * 0.11
      );
      this.fpsRig.rightGunGroup.rotation.set(
        0.03 + this.rightRecoil * 0.22 + swapPitch - landDip * 0.4,
        -0.045 + this.gunSwayX * 0.55 + this.sprintBlend * 0.08,
        -0.06 - sprintCant - swapRoll
      );

      // Spin accelerator coils faster when firing or in Overdrive
      this.coilSpin += dt * (isOverdrive ? 22 : this.weaponCooldown > 0.02 ? 14 : 3.2);
      this.fpsRig.leftCoil.rotation.z = this.coilSpin;
      this.fpsRig.rightCoil.rotation.z = -this.coilSpin;

      if (this.muzzleFlashTimer > 0) {
        this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
        const flashPct = this.muzzleFlashTimer / 0.095;
        this.fpsRig.muzzleFlashMat.opacity = flashPct * 0.94;
        this.fpsRig.leftMuzzleFlash.scale.setScalar(0.85 + flashPct * 0.55);
        this.fpsRig.rightMuzzleFlash.scale.setScalar(0.85 + flashPct * 0.55);
      } else {
        this.fpsRig.leftMuzzleFlash.visible = false;
        this.fpsRig.rightMuzzleFlash.visible = false;
        this.fpsRig.muzzleFlashMat.opacity = 0;
      }

      const wColor = isOverdrive
        ? 0xfbbf24
        : this.input.weaponMode === 'laser'
        ? 0x22d3ee
        : this.input.weaponMode === 'venom'
        ? 0x4ade80
        : this.input.weaponMode === 'scatter'
        ? 0xfb923c
        : 0xfacc15;
      const firing = this.weaponCooldown > 0.04;
      this.fpsRig.weaponReactiveMat.emissive.setHex(wColor);
      this.fpsRig.weaponReactiveMat.emissiveIntensity = isOverdrive
        ? 3.8
        : firing
        ? 3.4
        : 2.1;
    }

    // Decay Muzzle Flash PointLight & position ahead of player
    if (this.muzzleLight.intensity > 0.01) {
      this.muzzleLight.intensity = THREE.MathUtils.damp(this.muzzleLight.intensity, 0, 26, dt);
    } else {
      this.muzzleLight.intensity = 0;
    }
    this.muzzleLight.position.set(
      this.playerPos.x + forwardX * 2.1,
      this.playerPos.y + 1.15,
      this.playerPos.z + forwardZ * 2.1
    );

    // Update Shadow-Tracking Key Light (tracks player across the 280x280 Sector 09 floor) & Player Aura Light
    this.keyLight.position.set(
      this.playerPos.x + 24,
      68,
      this.playerPos.z + 18
    );
    this.keyLight.target.position.set(
      this.playerPos.x,
      0,
      this.playerPos.z
    );
    this.keyLight.target.updateMatrixWorld();
    this.snakeAuraLight.position.set(
      this.playerPos.x + forwardX * 1.4,
      this.playerPos.y + 1.2,
      this.playerPos.z + forwardZ * 1.4
    );
    this.snakeAuraLight.intensity =
      this.playerInvulnTimer > 0 && Math.floor(elapsed * 16) % 2 === 0 ? 1.8 : 0.85;

    // 5. Update Combat, Mutant Waves, Boss, Ecosystem & Smooth Collisions
    this.updateCombatAndBoss(dt, elapsed);
    this.animateEcosystem(dt, elapsed);
    this.checkCollisions();

    // 6. Throttled HUD Telemetry Push (~11Hz) so React reconciles stay minimal
    this.hudTimer += dt;
    if (this.hudTimer >= 0.09) {
      this.hudTimer = 0;
      this.onHudUpdate(this.buildSnapshot());
    }
  }

  private checkCollisions(): void {
    if (!this.ecosystem) return;

    // A. Essence Orb Pickup (+Armor, +Stamina, +Score)
    for (let i = 0; i < this.ecosystem.orbs.length; i++) {
      const orb = this.ecosystem.orbs[i];
      const distXZ = Math.hypot(
        this.playerPos.x - orb.x,
        this.playerPos.z - orb.z
      );
      const distY = Math.abs(this.playerPos.y - orb.y);
      if (distXZ < 2.6 && distY < 3.4) {
        this.registerComboHit(100 * this.round, false);
        this.orbsCollected += 1;
        this.armorHp = Math.min(this.maxArmorHp, this.armorHp + 15);
        this.stamina = Math.min(100, this.stamina + 30);
        this.audio.playOrbEat(this.orbsCollected);

        const nextPos = findSafeOrbPosition(
          this.biome,
          this.ecosystem.obstacles,
          this.rng
        );
        orb.baseX = nextPos.x;
        orb.baseZ = nextPos.z;
        orb.x = nextPos.x;
        orb.z = nextPos.z;
        orb.group.position.set(orb.x, orb.y, orb.z);
      }
    }

    // B. Enclosed Sector 09 Octagonal Bulkhead Containment
    if (this.resolveOctagonBounds(this.playerPos.x, this.playerPos.z, this.biome.arenaRadius - 1.8)) {
      this.playerPos.x = this._octRes.x;
      this.playerPos.z = this._octRes.z;
    }

    // C. Smooth Obstacle Slide (Supports jumping over waist-high crates & sliding past pillars)
    const playerFeetY = this.playerPos.y - 1.45;
    for (const obs of this.ecosystem.obstacles) {
      if (obs.destroyed) continue;
      if (playerFeetY >= obs.height - 0.15) continue;
      const dx = this.playerPos.x - obs.x;
      const dz = this.playerPos.z - obs.z;
      const d = Math.hypot(dx, dz);
      const minD = obs.radius + 0.9;
      if (d < minD) {
        const nx = d > 0.001 ? dx / d : 1;
        const nz = d > 0.001 ? dz / d : 0;
        this.playerPos.x = obs.x + nx * minD;
        this.playerPos.z = obs.z + nz * minD;
      }
    }

    // C2. Kinetic Jump-Pad Geysers
    for (let j = 0; j < this.ecosystem.jumpPads.length; j++) {
      const jp = this.ecosystem.jumpPads[j];
      const jd = Math.hypot(this.playerPos.x - jp.x, this.playerPos.z - jp.z);
      if (jd < jp.radius + 0.65 && this.playerPos.y <= 3.0 && this.verticalVel <= 2.5) {
        this.verticalVel = 30.0;
        this.airDashUsed = false;
        this.audio.playJumpPad();
        this.spawnShockwaveRing(jp.x, 0.4, jp.z, 0x38bdf8, 6.2, 0.36);
      }
    }

    // C3. Emerald Bio-Heal Pads
    for (let h = 0; h < this.ecosystem.healPads.length; h++) {
      const hp = this.ecosystem.healPads[h];
      if (hp.cooldown > 0) continue;
      const hd = Math.hypot(this.playerPos.x - hp.x, this.playerPos.z - hp.z);
      if (hd < hp.radius + 0.7 && this.playerPos.y <= 3.2) {
        this.armorHp = Math.min(this.maxArmorHp, this.armorHp + 28);
        this.shieldHp = Math.min(this.maxShieldHp, this.shieldHp + 20);
        this.beamHeat = 0;
        hp.cooldown = hp.maxCooldown;
        this.audio.playPowerup();
        this.spawnShockwaveRing(hp.x, 0.35, hp.z, 0x34d399, 5.2, 0.34);
        this.pushCallout('BIO-PAD HEAL +28', '#34d399', 1.4);
      }
    }

    if (this.phaseActive) return;

    // D. Solid Boss Body Collision (separates player from boss + impact damage)
    if (this.boss && this.boss.hp > 0 && playerFeetY < 8.5) {
      const dx = this.playerPos.x - this.boss.x;
      const dz = this.playerPos.z - this.boss.z;
      const dBoss = Math.hypot(dx, dz);
      const minBossDist = this.boss.radius + 0.92;
      if (dBoss < minBossDist) {
        const nx = dBoss > 0.001 ? dx / dBoss : 1;
        const nz = dBoss > 0.001 ? dz / dBoss : 0;
        this.playerPos.x = this.boss.x + nx * (minBossDist + 0.04);
        this.playerPos.z = this.boss.z + nz * (minBossDist + 0.04);
        const vn = this.velX * nx + this.velZ * nz;
        if (vn < 0) {
          this.velX -= nx * vn;
          this.velZ -= nz * vn;
        }
        const pushImpulse = this.boss.chargeTimer > 0 ? 28 : 18;
        this.velX += nx * pushImpulse;
        this.velZ += nz * pushImpulse;
        if (this.playerInvulnTimer <= 0) {
          const hitDmg = this.boss.chargeTimer > 0 ? 36 : 28;
          const reason =
            this.boss.chargeTimer > 0
              ? `Crushed by ${this.boss.name} Bull-Rush`
              : `Collided with ${this.boss.name}`;
          this.damagePlayerArmor(reason, hitDmg, this.boss.x, this.boss.z);
        }
      }
    }

    // E. Solid Mutant Human Enemy Collisions (blocking, mass-weighted separation, slide bash & dash impact)
    for (let i = 0; i < this.mutants.length; i++) {
      const m = this.mutants[i];
      if (m.dead || playerFeetY >= m.height - 0.15) continue;
      const dx = this.playerPos.x - m.x;
      const dz = this.playerPos.z - m.z;
      const d = Math.hypot(dx, dz);
      const minD = m.radius + 0.74;
      if (d < minD) {
        const nx = d > 0.001 ? dx / d : 1;
        const nz = d > 0.001 ? dz / d : 0;
        const pen = minD - d;
        const playerShare = m.archetype === 'brute' ? 0.85 : m.isHatchling ? 0.45 : 0.65;
        const mutantShare = 1 - playerShare;

        this.playerPos.x += nx * pen * playerShare;
        this.playerPos.z += nz * pen * playerShare;
        m.x -= nx * pen * mutantShare;
        m.z -= nz * pen * mutantShare;

        if (this.resolveOctagonBounds(m.x, m.z, this.biome.arenaRadius - 2.2)) {
          m.x = this._octRes.x;
          m.z = this._octRes.z;
        }

        const vn = this.velX * nx + this.velZ * nz;
        if (vn < 0) {
          this.velX -= nx * vn;
          this.velZ -= nz * vn;
        }

        if (this.slideTimer > 0) {
          m.kbX -= nx * 18;
          m.kbZ -= nz * 18;
          m.staggerPitch = 0.45;
        }

        const mDashSpd = Math.hypot(m.dashVx, m.dashVz);
        if (mDashSpd > 10) {
          m.dashVx = 0;
          m.dashVz = 0;
          this.velX += nx * 15;
          this.velZ += nz * 15;
          this.spawnShockwaveRing(m.x, 1.0, m.z, 0xfb7185, 2.8, 0.22);
          if (this.playerInvulnTimer <= 0) {
            this.damagePlayerArmor(`Rammed by ${m.variantName}`, m.damage, m.x, m.z);
          }
        } else if (this.playerInvulnTimer <= 0 && m.stunTimer <= 0 && m.attackTimer <= 0.25 && this.slideTimer <= 0) {
          m.attackTimer = m.attackCooldown * 0.85;
          this.velX += nx * 9;
          this.velZ += nz * 9;
          this.damagePlayerArmor(
            `Blocked & struck by ${m.variantName}`,
            Math.max(8, Math.round(m.damage * 0.75)),
            m.x,
            m.z
          );
        }
      }
    }

    // Re-clamp player against walls & obstacles after enemy collision resolution
    if (this.resolveOctagonBounds(this.playerPos.x, this.playerPos.z, this.biome.arenaRadius - 1.8)) {
      this.playerPos.x = this._octRes.x;
      this.playerPos.z = this._octRes.z;
    }
    for (const obs of this.ecosystem.obstacles) {
      if (obs.destroyed || playerFeetY >= obs.height - 0.15) continue;
      const dx = this.playerPos.x - obs.x;
      const dz = this.playerPos.z - obs.z;
      const d = Math.hypot(dx, dz);
      const minD = obs.radius + 0.9;
      if (d < minD) {
        const nx = d > 0.001 ? dx / d : 1;
        const nz = d > 0.001 ? dz / d : 0;
        this.playerPos.x = obs.x + nx * minD;
        this.playerPos.z = obs.z + nz * minD;
      }
    }
  }

  private ventHeatOnDash(px: number, pz: number): void {
    const heatBefore = this.beamHeat;
    this.beamHeat = Math.max(0, this.beamHeat - 55);
    if (this.getStack('thermal_overdrive') > 0 && heatBefore >= 25) {
      this.spawnShockwaveRing(px, 0.4, pz, 0xfb923c, 7.2, 0.32);
      this.spawnBurst(px, 1.2, pz, 0xf97316, 0.32, 16);
      const ventDmg = Math.round(heatBefore * 0.75 * this.getStack('thermal_overdrive'));
      for (let i = 0; i < this.mutants.length; i++) {
        const m = this.mutants[i];
        if (m.dead) continue;
        if (Math.hypot(m.x - px, m.z - pz) < 7.2) {
          this.damageMutant(m, ventDmg, false, true, 0, 0, 1.5, false, 'normal', false, true);
        }
      }
      this.pushCallout('COOLANT VENT BLAST', '#fb923c', 1.2);
    }
  }

  private triggerGameOver(reason: string): void {
    this.crashReason = reason;
    const lower = reason.toLowerCase();
    if (lower.includes('sweep')) {
      this.defeatTip =
        'Tip: Jump over sweeping boss lasers or trigger Phase Shift [E] to pass cleanly through.';
    } else if (lower.includes('sniper') || lower.includes('spit') || lower.includes('barrage')) {
      this.defeatTip =
        'Tip: Strafe behind arena pillars and bounce Ricochet Prisms off walls to hit snipers safely.';
    } else if (this.isBossLevel) {
      this.defeatTip =
        'Tip: Sustained headshots fill the Boss Stagger gauge for a 3.2s 1.5x damage window.';
    } else {
      this.defeatTip =
        'Tip: Shoot pulsing arena hazards to wipe mutant packs and keep emerald Bio-Pads in rotation.';
    }
    this.meta.bestScore = Math.max(this.meta.bestScore, this.score);
    this.meta.bestRound = Math.max(this.meta.bestRound, this.round);
    saveMetaProgress(this.meta);

    this.phase = 'gameover';
    this.audio.playCrash();
    this.onPhaseChange('gameover', this.buildSnapshot());
  }

  private buildSnapshot(): HudSnapshot {
    const blips: RadarBlip[] = [];
    let enemiesAlive = 0;

    // Zero-GC Target Variant & Hazard Scanner along camera forward ray
    this._lookTarget.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
    let bestTargetName = '';
    let bestTargetHpPct = 0;
    let bestTargetKind: 'enemy' | 'hazard' | '' = '';
    let bestDot = 0.94;

    for (const m of this.mutants) {
      if (m.dead) continue;
      enemiesAlive += 1;
      blips.push({
        dx: m.x - this.playerPos.x,
        dz: m.z - this.playerPos.z,
        kind: m.goldenApex
          ? 'golden'
          : m.archetype === 'brute'
          ? 'brute'
          : m.archetype === 'phantom'
          ? 'phantom'
          : 'enemy',
      });
      const dx = m.x - this.camera.position.x;
      const dy = m.headY - 0.35 - this.camera.position.y;
      const dz = m.z - this.camera.position.z;
      const d = Math.hypot(dx, dy, dz);
      if (d > 0.5 && d < 65) {
        const dot =
          (dx * this._lookTarget.x +
            dy * this._lookTarget.y +
            dz * this._lookTarget.z) /
          d;
        if (dot > bestDot) {
          bestDot = dot;
          bestTargetName = m.variantName;
          bestTargetHpPct = Math.max(0, Math.min(1, m.hp / m.maxHp));
          bestTargetKind = 'enemy';
        }
      }
    }

    if (this.ecosystem) {
      for (const haz of this.ecosystem.hazards) {
        if (!haz.armed) continue;
        blips.push({
          dx: haz.x - this.playerPos.x,
          dz: haz.z - this.playerPos.z,
          kind: haz.kind,
        });
        const dx = haz.x - this.camera.position.x;
        const dy = haz.height * 0.55 - this.camera.position.y;
        const dz = haz.z - this.camera.position.z;
        const d = Math.hypot(dx, dy, dz);
        if (d > 0.5 && d < 65) {
          const dot =
            (dx * this._lookTarget.x +
              dy * this._lookTarget.y +
              dz * this._lookTarget.z) /
            d;
          if (dot > bestDot) {
            bestDot = dot;
            bestTargetName = haz.label;
            bestTargetHpPct = 1;
            bestTargetKind = 'hazard';
          }
        }
      }
    }

    this.targetVariantName = bestTargetName;
    this.targetHpPct = bestTargetHpPct;
    this.targetKind = bestTargetKind;

    for (const drop of this.dropPool) {
      if (!drop.active) continue;
      blips.push({
        dx: drop.x - this.playerPos.x,
        dz: drop.z - this.playerPos.z,
        kind: 'pickup',
      });
    }

    if (this.ecosystem) {
      for (const orb of this.ecosystem.orbs) {
        blips.push({
          dx: orb.x - this.playerPos.x,
          dz: orb.z - this.playerPos.z,
          kind: 'orb',
        });
      }
      for (const jp of this.ecosystem.jumpPads) {
        blips.push({
          dx: jp.x - this.playerPos.x,
          dz: jp.z - this.playerPos.z,
          kind: 'jumppad',
        });
      }
      for (const hp of this.ecosystem.healPads) {
        if (hp.cooldown <= 0) {
          blips.push({
            dx: hp.x - this.playerPos.x,
            dz: hp.z - this.playerPos.z,
            kind: 'healpad',
          });
        }
      }
      for (const obs of this.ecosystem.obstacles) {
        if (obs.destroyed) continue;
        blips.push({
          dx: obs.x - this.playerPos.x,
          dz: obs.z - this.playerPos.z,
          kind: 'hazard',
          radius: obs.radius,
        });
      }
      if (this.boss && this.boss.hp > 0) {
        blips.push({
          dx: this.boss.x - this.playerPos.x,
          dz: this.boss.z - this.playerPos.z,
          kind: 'boss',
          radius: this.boss.radius,
        });
      }
      if (this.ecosystem.portal.active) {
        blips.push({
          dx: this.ecosystem.portal.x - this.playerPos.x,
          dz: this.ecosystem.portal.z - this.playerPos.z,
          kind: 'portal',
        });
      }
    }

    const floatingNumbers: FloatingDamageEvent[] = [];
    if (this.settings.showDamageNumbers && this.phase === 'playing') {
      for (let i = 0; i < this.floatingPool.length; i++) {
        const f = this.floatingPool[i];
        if (!f.active) continue;
        this._projVec3.set(f.worldX, f.worldY, f.worldZ).project(this.camera);
        if (this._projVec3.z >= 1) continue;
        const sx = (this._projVec3.x * 0.5 + 0.5) * 100;
        const sy = (-this._projVec3.y * 0.5 + 0.5) * 100;
        if (sx < -6 || sx > 106 || sy < -6 || sy > 106) continue;
        floatingNumbers.push({
          id: f.id,
          value: f.value,
          isCrit: f.isCrit,
          label: f.label || undefined,
          screenX: sx,
          screenY: sy,
          color: f.color,
        });
      }
    }

    const levelsUntilBoss = this.isBossLevel
      ? 0
      : this.round % 5 === 0
      ? 0
      : 5 - (this.round % 5);

    return {
      mode: this.gameMode,
      score: this.score,
      coinsEarned: this.coinsEarned,
      totalCoins: this.meta.coins,
      armorHp: this.armorHp,
      maxArmorHp: this.maxArmorHp,
      shieldHp: this.shieldHp,
      maxShieldHp: this.maxShieldHp,
      round: this.round,
      enemiesAlive,
      enemiesTotal: this.enemiesTotalInRound,
      mutantsEliminated: this.mutantsEliminated,
      level: this.biome.level,
      isBossLevel: this.isBossLevel,
      biomeName: this.biome.name,
      biomeSubtitle: this.biome.subtitle,
      waveEventName: this.waveEventName,
      orbsCollected: this.orbsCollected,
      orbsRequired: this.biome.orbsRequired,
      portalActive: Boolean(this.ecosystem?.portal.active),
      boss:
        this.boss && this.boss.hp > 0
          ? {
              tier: this.boss.tier,
              name: this.boss.name,
              title: this.boss.title,
              hp: this.boss.hp,
              maxHp: this.boss.maxHp,
              stagger: this.boss.stagger,
              maxStagger: this.boss.maxStagger,
              staggeredLeft: this.boss.staggeredLeft,
              enraged: this.boss.enraged,
              phase: this.boss.phase,
              shielded: this.boss.shieldTimer > 0,
              poisonTicksLeft: this.boss.poisonTicksLeft,
              modifierTag: this.boss.modifierTag,
            }
          : null,
      mutator: this.mutator,
      mutatorTimeLeft: Math.max(0, this.mutatorTimeLeft),
      effectivePhysics: { ...this.effectivePhysics },
      physicsHistory: this.physicsHistory,
      stamina: this.stamina,
      beamHeat: this.beamHeat,
      staticCharge: this.staticCharge,
      phaseCooldown: this.phaseCooldown,
      phaseActive: this.phaseActive,
      phaseDurationLeft: this.phaseDurationLeft,
      altFireCooldown: this.altFireCooldown,
      altFireMaxCooldown: this.altFireMaxCooldown,
      slideCooldown: this.slideCooldown,
      snortCooldown: this.snortCooldown,
      weaponMode: this.input.weaponMode,
      weaponCooldown: this.weaponCooldown,
      weaponLevels: { ...this.weaponLevels },
      speedKmh: Math.round(this.currentSpeed * 3.6),
      isAirborne: this.playerPos.y > 1.75,
      airDashReady: !this.airDashUsed,
      cryoLeft: this.cryoTimer,
      targetVariantName: this.targetVariantName,
      targetHpPct: this.targetHpPct,
      targetKind: this.targetKind,
      calloutLabel: this.calloutLabel,
      calloutColor: this.calloutColor,
      hazardKills: this.hazardKills,
      hazardTriggers: this.hazardTriggers,
      bankKills: this.bankKills,
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
      playerHeading: this.playerHeading,
      arenaRadius: this.biome.arenaRadius,
      radarBlips: blips,
      combo: this.combo,
      comboTimer: this.comboTimer,
      hitmarkerActive: this.hitmarkerTimer > 0,
      critHitActive: this.critHitTimer > 0,
      killHitActive: this.killHitTimer > 0,
      overdriveLeft: this.overdriveTimer,
      damageFlash: THREE.MathUtils.clamp(this.damageFlashTimer / 0.42, 0, 1),
      damageDirAngle: this.damageDirAngle,
      recoilBloom: this.recoilBloom,
      roundClearPending: this.roundTransitionTimer > 0,
      levelsUntilBoss,
      physicsShiftsSurvived: this.physicsShiftsSurvived,
      peakCombo: this.peakCombo,
      bossesDefeated: this.bossesDefeated,
      activeUpgrades: this.activeUpgradeList,
      activeSynergies: this.activeSynergies,
      draftChoices: this.draftChoices,
      draftRerollCost: this.draftRerollCost,
      floatingNumbers,
      crashReason: this.crashReason,
      defeatTip: this.defeatTip,
    };
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.handleContextLost
    );

    this.clearDynamicCombatEntities();
    for (const b of this.burstPool) b.mat.dispose();
    for (const sr of this.ringWavePool) sr.mat.dispose();
    for (const lb of this.lightningPool) lb.mat.dispose();
    for (const ap of this.acidPool) ap.mat.dispose();
    for (const sw of this.bossShockwavePool) sw.mat.dispose();
    for (const mt of this.meteorPool) mt.ringMat.dispose();
    this.lightningGeo.dispose();
    this.debrisMat.dispose();
    this.debrisInstancedMesh.dispose();
    this.mutantAssets.dispose();
    this.pigRig?.dispose();
    this.fpsRig?.dispose();
    this.orbitalRig?.dispose();
    this.droneRig?.dispose();
    if (this.ecosystem) {
      this.ecosystem.dispose();
    }
    this.laserGeo.dispose();
    this.laserMat.dispose();
    this.laserCoreGeo.dispose();
    this.laserCoreMat.dispose();
    this.scatterGeo.dispose();
    this.scatterMat.dispose();
    this.railGeo.dispose();
    this.railMat.dispose();
    this.venomGeo.dispose();
    this.venomMat.dispose();
    this.venomRingGeo.dispose();
    this.bossOrbGeo.dispose();
    this.bossOrbMat.dispose();
    this.mutantBioGeo.dispose();
    this.mutantBioMat.dispose();
    this.meteorRingGeo.dispose();
    this.meteorSpearGeo.dispose();
    this.meteorSpearMat.dispose();
    this.acidGeo.dispose();
    this.debrisGeo.dispose();
    this.burstGeo.dispose();
    this.ringWaveGeo.dispose();
    this.shockwaveGeo.dispose();
    this.dropCoreGeo.dispose();
    this.dropRingGeo.dispose();
    this.dropMedMat.dispose();
    this.dropOverdriveMat.dispose();
    this.dropSurgeMat.dispose();
    this.dropCryoMat.dispose();
    this.dropShieldMat.dispose();
    this.floorOverlay.geometry.dispose();
    (this.floorOverlay.material as THREE.Material).dispose();
    this.playerShadowMesh.geometry.dispose();
    (this.playerShadowMesh.material as THREE.Material).dispose();
    this.textures.dispose();
    this.envRT.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
