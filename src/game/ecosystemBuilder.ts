import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createSeededRng } from './biomes';
import { ProceduralTextureSet } from './textures';
import { BiomeConfig, InteractiveHazardKind } from './types';
import type {
  MutantAffix,
  MutantElement,
  MutantStrain,
  MutantVariantSpec,
} from './variants';

export interface ObstacleInstance {
  group: THREE.Group;
  x: number;
  z: number;
  radius: number;
  height: number;
  phase: number;
  hp: number;
  maxHp: number;
  destroyed: boolean;
  indestructible?: boolean;
  rotators: THREE.Object3D[];
  pulsers: THREE.Mesh[];
}

export interface FaunaInstance {
  group: THREE.Group;
  orbitRadius: number;
  orbitSpeed: number;
  orbitPhase: number;
  baseY: number;
  centerX: number;
  centerZ: number;
  wings: THREE.Object3D[];
}

export interface EssenceOrbInstance {
  group: THREE.Group;
  x: number;
  y: number;
  z: number;
  baseX: number;
  baseZ: number;
  phase: number;
  driftSpeed: number;
  coreMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
}

export interface PortalInstance {
  group: THREE.Group;
  x: number;
  z: number;
  rings: THREE.Object3D[];
  vortex: THREE.Mesh;
  active: boolean;
}

export interface FloatingIslandInstance {
  group: THREE.Group;
  baseY: number;
  phase: number;
}

export interface JumpPadInstance {
  x: number;
  z: number;
  radius: number;
  ringMesh: THREE.Mesh;
  coreMesh: THREE.Mesh;
  phase: number;
}

export interface InteractiveHazardInstance {
  id: number;
  kind: InteractiveHazardKind;
  label: string;
  x: number;
  z: number;
  radius: number;
  height: number;
  armed: boolean;
  triggerDelay: number; // >0 when unstable_plate is counting down after step-arming
  chainDelay: number; // >0 when queued for chain detonation from another hazard
  cooldown: number;
  maxCooldown: number;
  phase: number;
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
}

export interface HealPadInstance {
  x: number;
  z: number;
  radius: number;
  cooldown: number;
  maxCooldown: number;
  ringMesh: THREE.Mesh;
  coreMesh: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  phase: number;
}

export interface OrbitalHaloRig {
  group: THREE.Group;
  blades: THREE.Mesh[];
  mat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export interface MicroDroneRig {
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export interface BuiltEcosystem {
  root: THREE.Group;
  skyMesh: THREE.Mesh;
  skyStructure: THREE.Object3D | null;
  obstacles: ObstacleInstance[];
  jumpPads: JumpPadInstance[];
  healPads: HealPadInstance[];
  hazards: InteractiveHazardInstance[];
  fauna: FaunaInstance[];
  orbs: EssenceOrbInstance[];
  portal: PortalInstance;
  particles: THREE.Points;
  godRays: THREE.Mesh[];
  skyIslands: FloatingIslandInstance[];
  vatSilhouettes: THREE.Object3D[];
  vatBubbles: THREE.Points | null;
  doorBeacons: THREE.Mesh[];
  dispose: () => void;
}

export interface BossBreakablePlate {
  mesh: THREE.Mesh;
  threshold: number;
  intact: boolean;
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
}

export interface BossEntityInstance {
  group: THREE.Group;
  tier: number;
  name: string;
  title: string;
  modifierTag: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  hp: number;
  maxHp: number;
  stagger: number;
  maxStagger: number;
  staggeredLeft: number;
  poisonTicksLeft: number;
  poisonTimer: number;
  enraged: boolean;
  phase: 1 | 2 | 3;
  shieldTimer: number;
  shieldMesh: THREE.Mesh;
  sweepBeamMesh: THREE.Mesh;
  sweepBeamMat: THREE.MeshBasicMaterial;
  hitFlash: number;
  hitRecoil: number;
  attackKind: 'idle' | 'shockwave' | 'barrage' | 'meteor' | 'spiral' | 'vortex' | 'sweep' | 'charge';
  attackWindup: number;
  attackFollowThrough: number;
  sweepTimer: number;
  sweepAngle: number;
  chargeVx: number;
  chargeVz: number;
  chargeTimer: number;
  walkPhase: number;
  hipPivot: THREE.Group;
  torsoPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftElbowPivot: THREE.Group;
  rightElbowPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
  coreMesh: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  armorMat: THREE.MeshStandardMaterial;
  visorMat: THREE.MeshStandardMaterial;
  weaponHeatMat: THREE.MeshStandardMaterial;
  weakPointMat: THREE.MeshStandardMaterial;
  weaponMuzzleMesh: THREE.Mesh;
  dorsalExhausts: THREE.Mesh[];
  breakablePlates: BossBreakablePlate[];
  weakPointNodes: THREE.Mesh[];
  bossHalo: THREE.Sprite;
  auraRing: THREE.Mesh;
  dispose: () => void;
}

export interface HumanoidPigRig {
  group: THREE.Group;
  torsoPivot: THREE.Group;
  headPivot: THREE.Group;
  leftEarPivot: THREE.Group;
  rightEarPivot: THREE.Group;
  tailPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
  leftMuzzleTip: THREE.Object3D;
  rightMuzzleTip: THREE.Object3D;
  leftMuzzleFlash: THREE.Mesh;
  rightMuzzleFlash: THREE.Mesh;
  leftThrusterFlame: THREE.Mesh;
  rightThrusterFlame: THREE.Mesh;
  weaponReactiveMat: THREE.MeshStandardMaterial;
  visorGlowMat: THREE.MeshStandardMaterial;
  muzzleFlashMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export interface FirstPersonPigGunsRig {
  group: THREE.Group;
  leftGunGroup: THREE.Group;
  rightGunGroup: THREE.Group;
  leftCoil: THREE.Object3D;
  rightCoil: THREE.Object3D;
  leftMuzzleTip: THREE.Object3D;
  rightMuzzleTip: THREE.Object3D;
  leftMuzzleFlash: THREE.Group;
  rightMuzzleFlash: THREE.Group;
  weaponReactiveMat: THREE.MeshStandardMaterial;
  muzzleFlashMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export type MutantArchetype = 'stalker' | 'spitter' | 'brute' | 'phantom';

export interface MutantAssetCache {
  skinMats: Record<MutantArchetype, THREE.MeshStandardMaterial>;
  eyeMats: Record<MutantArchetype, THREE.MeshStandardMaterial>;
  elementSkinMats: Record<MutantElement, THREE.MeshStandardMaterial>;
  elementEyeMats: Record<MutantElement, THREE.MeshStandardMaterial>;
  elementHpMats: Record<MutantElement, THREE.MeshBasicMaterial>;
  hitFlashSkinMat: THREE.MeshStandardMaterial;
  hitFlashEyeMat: THREE.MeshStandardMaterial;
  poisonSkinMat: THREE.MeshStandardMaterial;
  cryoSkinMat: THREE.MeshStandardMaterial;
  shockSkinMat: THREE.MeshStandardMaterial;
  dashWindupSkinMat: THREE.MeshStandardMaterial;
  goldenSkinMat: THREE.MeshStandardMaterial;
  goldenEyeMat: THREE.MeshStandardMaterial;
  sniperLaserMat: THREE.MeshBasicMaterial;
  ragTrouserMat: THREE.MeshStandardMaterial;
  ragArmorMetalMat: THREE.MeshStandardMaterial;
  clawBoneMat: THREE.MeshStandardMaterial;
  phantomClawMat: THREE.MeshStandardMaterial;
  bioSacMat: THREE.MeshPhysicalMaterial;
  cryoIceMat: THREE.MeshStandardMaterial;
  csMat: THREE.MeshBasicMaterial;
  hpBgMat: THREE.MeshBasicMaterial;
  hpLowMat: THREE.MeshBasicMaterial;
  hpFillMats: Record<MutantArchetype, THREE.MeshBasicMaterial>;
  csGeo: THREE.PlaneGeometry;
  thighGeo: THREE.BufferGeometry;
  tatteredThighGeo: THREE.BufferGeometry;
  shinGeo: THREE.BufferGeometry;
  shinBraceGeo: THREE.BufferGeometry;
  footGeo: THREE.BufferGeometry;
  pelvisGeo: THREE.BufferGeometry;
  tatteredPelvisGeo: THREE.BufferGeometry;
  stalkerTorsoGeo: THREE.BufferGeometry;
  bruteTorsoGeo: THREE.BufferGeometry;
  spitterTorsoGeo: THREE.BufferGeometry;
  chestStrapGeo: THREE.BufferGeometry;
  chitinShoulderGeo: THREE.BufferGeometry;
  cyberChestGeo: THREE.BufferGeometry;
  cyberPauldronGeo: THREE.BufferGeometry;
  limbBraceGeo: THREE.BufferGeometry;
  cyberVisorGeo: THREE.BufferGeometry;
  finGeo: THREE.BufferGeometry;
  pustuleGeo: THREE.SphereGeometry;
  thoracicSacGeo: THREE.BufferGeometry;
  cranialSacGeo: THREE.BufferGeometry;
  headGeo: THREE.BufferGeometry;
  jawGeo: THREE.BufferGeometry;
  eyeGeo: THREE.SphereGeometry;
  hornGeo: THREE.ConeGeometry;
  upperArmGeo: THREE.BufferGeometry;
  bruteUpperArmGeo: THREE.BufferGeometry;
  foreArmClawGeo: THREE.BufferGeometry;
  bruteForeArmGeo: THREE.BufferGeometry;
  phantomForeArmGeo: THREE.BufferGeometry;
  cryoCageGeo: THREE.BufferGeometry;
  hpBgGeo: THREE.PlaneGeometry;
  hpFillGeo: THREE.PlaneGeometry;
  sniperBeamGeo: THREE.CylinderGeometry;
  allMaterials: THREE.Material[];
  dispose: () => void;
}

export interface MutantHumanInstance {
  id: number;
  variantId: number;
  variantName: string;
  strain: MutantStrain;
  affix: MutantAffix;
  element: MutantElement;
  archetype: MutantArchetype;
  volatileBlast: boolean;
  blinkOnHit: boolean;
  blinkCooldown: number;
  enrageLowHp: boolean;
  enragedActive: boolean;
  doubleAction: boolean;
  platedArmor: boolean;
  reaverPounce: boolean;
  splitter: boolean;
  sniperSight: boolean;
  bufferAura: boolean;
  wallCharger: boolean;
  goldenApex: boolean;
  isHatchling: boolean;
  sniperCharge: number;
  sniperMaxCharge: number;
  sniperLine: THREE.Mesh | null;
  stunTimer: number;
  buffedByAura: boolean;
  kbResist: number;
  cryoTimer: number;
  shockTimer: number;
  wasCryoFrozen: boolean;
  airY: number;
  airVy: number;
  group: THREE.Group;
  hipPivot: THREE.Group;
  torsoPivot: THREE.Group;
  headPivot: THREE.Group;
  jawPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftElbowPivot: THREE.Group;
  rightElbowPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
  leftAnklePivot: THREE.Group;
  rightAnklePivot: THREE.Group;
  chestSac: THREE.Mesh | null;
  cranialSac: THREE.Mesh | null;
  cryoCageMesh: THREE.Mesh;
  dorsalFins: THREE.Mesh[];
  csMesh: THREE.Mesh;
  hpBarGroup: THREE.Group;
  hpFillMesh: THREE.Mesh;
  skinMeshes: THREE.Mesh[];
  eyeMeshes: THREE.Mesh[];
  visualState: 'base' | 'hit' | 'windup' | 'poison' | 'cryo' | 'shock' | 'golden';
  isLowHpBar: boolean;
  cache: MutantAssetCache;
  baseScale: number;
  spawnTimer: number;
  staggerPitch: number;
  hitYawImpulse: number;
  hitRollImpulse: number;
  hitHeadPitch: number;
  jawOpen: number;
  facingAngle: number;
  leanRoll: number;
  spitWindup: number;
  attackAnimTimer: number;
  attackKind: number;
  attackAlternator: number;
  deathTimer: number;
  deathDirX: number;
  deathDirZ: number;
  deathSpin: number;
  x: number;
  y: number;
  z: number;
  kbX: number;
  kbZ: number;
  radius: number;
  height: number;
  headY: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  attackCooldown: number;
  attackTimer: number;
  dashTimer: number;
  dashWindup: number;
  dashVx: number;
  dashVz: number;
  walkPhase: number;
  hitFlash: number;
  poisonTicksLeft: number;
  poisonTimer: number;
  dead: boolean;
  dispose: () => void;
}

function createTaperedCurveGeo(
  pts: THREE.Vector3[],
  rStart: number,
  rEnd: number,
  tubularSegs: number,
  radialSegs: number,
  verticalSquash = 1.0
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts);
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const vertCount = (tubularSegs + 1) * (radialSegs + 1);
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const vPos = new THREE.Vector3();
  const vNorm = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);
    const r = THREE.MathUtils.lerp(rStart, rEnd, t);

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const sin = Math.sin(theta);
      const cos = -Math.cos(theta);

      vNorm.set(
        cos * N.x + sin * B.x,
        (cos * N.y + sin * B.y) / verticalSquash,
        cos * N.z + sin * B.z
      ).normalize();

      vPos.set(
        P.x + r * (cos * N.x + sin * B.x),
        P.y + r * verticalSquash * (cos * N.y + sin * B.y),
        P.z + r * (cos * N.z + sin * B.z)
      );

      const idx = i * (radialSegs + 1) + j;
      positions[idx * 3] = vPos.x;
      positions[idx * 3 + 1] = vPos.y;
      positions[idx * 3 + 2] = vPos.z;
      normals[idx * 3] = vNorm.x;
      normals[idx * 3 + 1] = vNorm.y;
      normals[idx * 3 + 2] = vNorm.z;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = t * 3.0;
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * (radialSegs + 1) + j;
      const b = (i + 1) * (radialSegs + 1) + j;
      const c = (i + 1) * (radialSegs + 1) + (j + 1);
      const d = i * (radialSegs + 1) + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

export function createHumanoidPigRig(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): HumanoidPigRig {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  // Distinct Fast PBR Material Palette (skin, tactical gunmetal armor, brushed titanium, gun chrome, emissives)
  const pigSkinMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf49ca4,
      emissive: 0x3b0f18,
      emissiveIntensity: 0.08,
      roughness: 0.58,
      metalness: 0.04,
      envMapIntensity: 0.4,
    })
  );

  const snoutPinkMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe87b88,
      emissive: 0x3f0e16,
      emissiveIntensity: 0.06,
      roughness: 0.45,
      metalness: 0.04,
    })
  );

  const innerEarMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd96b7b,
      roughness: 0.68,
      metalness: 0.02,
    })
  );

  const tacticalArmorMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      map: textures.scaleAlbedo,
      roughness: 0.4,
      metalness: 0.62,
      envMapIntensity: 0.55,
    })
  );

  const titaniumTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.28,
      metalness: 0.86,
      envMapIntensity: 0.72,
    })
  );

  const combatClothMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2a3444,
      roughness: 0.84,
      metalness: 0.08,
      envMapIntensity: 0.25,
    })
  );

  const hoofBootMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.36,
      metalness: 0.45,
    })
  );

  const tuskIvoryMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.24,
      metalness: 0.08,
    })
  );

  const gunChromeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.18,
      metalness: 0.92,
      envMapIntensity: 0.8,
    })
  );

  const gunDarkMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.38,
      metalness: 0.74,
    })
  );

  const weaponReactiveMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x22d3ee,
      emissiveIntensity: 2.35,
      roughness: 0.14,
      metalness: 0.2,
    })
  );

  const visorGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x38bdf8,
      emissiveIntensity: 2.1,
      roughness: 0.12,
      metalness: 0.3,
    })
  );

  const darkVoidMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x090d16,
      roughness: 0.9,
      metalness: 0.05,
    })
  );

  const muzzleFlashMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  const thrusterMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  // 1. PELVIS, TACTICAL UTILITY BELT & CURLY SPIRAL PIG TAIL (group origin y = 0 is hip center; feet reach y = -1.43)
  const pelvisGeo = track(new THREE.CylinderGeometry(0.46, 0.42, 0.34, 16));
  const pelvisMesh = new THREE.Mesh(pelvisGeo, combatClothMat);
  pelvisMesh.position.y = 0.02;
  pelvisMesh.scale.set(1.12, 1.0, 0.84);
  pelvisMesh.castShadow = !isSoftwareGl;
  group.add(pelvisMesh);

  const beltGeo = track(new THREE.CylinderGeometry(0.51, 0.51, 0.14, 18));
  const beltMesh = new THREE.Mesh(beltGeo, tacticalArmorMat);
  beltMesh.position.y = 0.14;
  beltMesh.scale.set(1.1, 1.0, 0.84);
  group.add(beltMesh);

  const buckleGeo = track(new THREE.BoxGeometry(0.24, 0.16, 0.08));
  const buckleMesh = new THREE.Mesh(buckleGeo, titaniumTrimMat);
  buckleMesh.position.set(0, 0.14, -0.43);
  group.add(buckleMesh);

  const pouchGeo = track(new THREE.BoxGeometry(0.16, 0.22, 0.22));
  for (const side of [-1, 1] as const) {
    const pouch = new THREE.Mesh(pouchGeo, tacticalArmorMat);
    pouch.position.set(side * 0.56, 0.08, 0.04);
    pouch.rotation.z = -side * 0.12;
    group.add(pouch);
  }

  // Iconic Springy Corkscrew Curly Pink Pig Tail on Lower Back
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.08, 0.39);
  group.add(tailPivot);

  const spiralPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const ang = t * Math.PI * 2.85;
    const radius = 0.075 + Math.sin(t * Math.PI) * 0.055;
    spiralPts.push(
      new THREE.Vector3(
        Math.sin(ang) * radius,
        0.04 + t * 0.18 + Math.cos(ang) * radius * 0.72,
        t * 0.28
      )
    );
  }
  const curlyTailGeo = track(createTaperedCurveGeo(spiralPts, 0.055, 0.018, 22, 8));
  const curlyTailMesh = new THREE.Mesh(curlyTailGeo, snoutPinkMat);
  curlyTailMesh.castShadow = !isSoftwareGl;
  tailPivot.add(curlyTailMesh);

  // 2. MUSCULAR ARMORED TORSO, JET-THRUSTER PACK & REACTOR CHEST PLATE
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.18, 0);
  group.add(torsoPivot);

  const abdomenGeo = track(new THREE.CylinderGeometry(0.52, 0.44, 0.46, 16));
  const abdomenMesh = new THREE.Mesh(abdomenGeo, combatClothMat);
  abdomenMesh.position.y = 0.24;
  abdomenMesh.scale.set(1.08, 1.0, 0.8);
  abdomenMesh.castShadow = !isSoftwareGl;
  torsoPivot.add(abdomenMesh);

  const chestGeo = track(new THREE.CylinderGeometry(0.66, 0.5, 0.58, 18));
  const chestMesh = new THREE.Mesh(chestGeo, tacticalArmorMat);
  chestMesh.position.y = 0.7;
  chestMesh.scale.set(1.16, 1.0, 0.84);
  chestMesh.castShadow = !isSoftwareGl;
  chestMesh.receiveShadow = !isSoftwareGl;
  torsoPivot.add(chestMesh);

  const frontPlateGeo = track(new THREE.BoxGeometry(0.84, 0.48, 0.2));
  const frontPlate = new THREE.Mesh(frontPlateGeo, titaniumTrimMat);
  frontPlate.position.set(0, 0.72, -0.44);
  frontPlate.rotation.x = -0.1;
  frontPlate.castShadow = !isSoftwareGl;
  torsoPivot.add(frontPlate);

  const coreHousingGeo = track(new THREE.CylinderGeometry(0.18, 0.2, 0.08, 12));
  coreHousingGeo.rotateX(Math.PI / 2);
  const coreHousing = new THREE.Mesh(coreHousingGeo, gunDarkMat);
  coreHousing.position.set(0, 0.73, -0.54);
  torsoPivot.add(coreHousing);

  const chestCoreGeo = track(new THREE.CylinderGeometry(0.12, 0.12, 0.09, 12));
  chestCoreGeo.rotateX(Math.PI / 2);
  const chestCore = new THREE.Mesh(chestCoreGeo, weaponReactiveMat);
  chestCore.position.set(0, 0.73, -0.55);
  torsoPivot.add(chestCore);

  const collarGeo = track(new THREE.TorusGeometry(0.36, 0.09, 10, 20));
  collarGeo.rotateX(Math.PI / 2);
  const collarMesh = new THREE.Mesh(collarGeo, titaniumTrimMat);
  collarMesh.position.set(0, 0.99, -0.02);
  torsoPivot.add(collarMesh);

  const neckGeo = track(new THREE.CylinderGeometry(0.28, 0.34, 0.24, 14));
  const neckMesh = new THREE.Mesh(neckGeo, pigSkinMat);
  neckMesh.position.set(0, 1.04, -0.02);
  torsoPivot.add(neckMesh);

  // Compact Dorsal Thruster Pack (sci-fi commando silhouette from 3rd person behind)
  const packGeo = track(new THREE.BoxGeometry(0.68, 0.52, 0.28));
  const packMesh = new THREE.Mesh(packGeo, tacticalArmorMat);
  packMesh.position.set(0, 0.72, 0.48);
  packMesh.castShadow = !isSoftwareGl;
  torsoPivot.add(packMesh);

  const packCellGeo = track(new THREE.CylinderGeometry(0.08, 0.08, 0.38, 10));
  const packCell = new THREE.Mesh(packCellGeo, weaponReactiveMat);
  packCell.position.set(0, 0.74, 0.62);
  torsoPivot.add(packCell);

  const nozzleGeo = track(new THREE.CylinderGeometry(0.09, 0.13, 0.18, 10));
  const flameGeo = track(new THREE.ConeGeometry(0.1, 0.54, 10));
  flameGeo.rotateX(Math.PI);

  const buildThruster = (side: -1 | 1) => {
    const nozzle = new THREE.Mesh(nozzleGeo, gunChromeMat);
    nozzle.position.set(side * 0.24, 0.48, 0.52);
    nozzle.rotation.x = 0.28;
    nozzle.rotation.z = -side * 0.12;
    torsoPivot.add(nozzle);

    const flame = new THREE.Mesh(flameGeo, thrusterMat);
    flame.position.set(0, -0.3, 0);
    nozzle.add(flame);
    return flame;
  };
  const leftThrusterFlame = buildThruster(-1);
  const rightThrusterFlame = buildThruster(1);

  // 3. EXPRESSIVE HUMANOID PIG HEAD: SNOUT, NOSTRILS, CURVED IVORY TUSKS, EARS & CYBER-VISOR
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.28, -0.04);
  torsoPivot.add(headPivot);

  const craniumGeo = track(new THREE.SphereGeometry(0.42, 22, 18));
  const cranium = new THREE.Mesh(craniumGeo, pigSkinMat);
  cranium.scale.set(1.06, 0.96, 1.04);
  cranium.castShadow = !isSoftwareGl;
  headPivot.add(cranium);

  const cheekGeo = track(new THREE.SphereGeometry(0.22, 14, 12));
  for (const side of [-1, 1] as const) {
    const cheek = new THREE.Mesh(cheekGeo, pigSkinMat);
    cheek.position.set(side * 0.25, -0.1, -0.18);
    cheek.scale.set(1.05, 0.88, 1.08);
    headPivot.add(cheek);
  }

  // Broad Protruding Pig Snout + Flattened Fleshy Snout Disc + Recessed Dark Nostrils
  const snoutBridgeGeo = track(new THREE.CylinderGeometry(0.19, 0.23, 0.28, 18));
  snoutBridgeGeo.rotateX(Math.PI / 2);
  const snoutBridge = new THREE.Mesh(snoutBridgeGeo, pigSkinMat);
  snoutBridge.position.set(0, -0.06, -0.4);
  snoutBridge.scale.set(1.24, 0.86, 1.0);
  snoutBridge.castShadow = !isSoftwareGl;
  headPivot.add(snoutBridge);

  const snoutDiscGeo = track(new THREE.CylinderGeometry(0.2, 0.21, 0.08, 20));
  snoutDiscGeo.rotateX(Math.PI / 2);
  const snoutDisc = new THREE.Mesh(snoutDiscGeo, snoutPinkMat);
  snoutDisc.position.set(0, -0.055, -0.54);
  snoutDisc.scale.set(1.22, 0.84, 1.0);
  headPivot.add(snoutDisc);

  const nostrilGeo = track(new THREE.CylinderGeometry(0.044, 0.036, 0.05, 12));
  nostrilGeo.rotateX(Math.PI / 2);
  for (const side of [-1, 1] as const) {
    const nostril = new THREE.Mesh(nostrilGeo, darkVoidMat);
    nostril.position.set(side * 0.092, -0.045, -0.575);
    nostril.scale.set(0.88, 1.25, 1.0);
    headPivot.add(nostril);
  }

  // Fierce Chin & Twin Upward-Curving Ivory Boar Tusks
  const chinGeo = track(new THREE.SphereGeometry(0.21, 14, 10));
  const chin = new THREE.Mesh(chinGeo, pigSkinMat);
  chin.position.set(0, -0.22, -0.26);
  chin.scale.set(1.18, 0.65, 1.12);
  headPivot.add(chin);

  for (const side of [-1, 1] as const) {
    const tuskGeo = track(
      createTaperedCurveGeo(
        [
          new THREE.Vector3(side * 0.16, -0.19, -0.34),
          new THREE.Vector3(side * 0.25, -0.13, -0.44),
          new THREE.Vector3(side * 0.27, 0.02, -0.46),
        ],
        0.048,
        0.008,
        10,
        8
      )
    );
    const tusk = new THREE.Mesh(tuskGeo, tuskIvoryMat);
    headPivot.add(tusk);
  }

  // Tactical Cyber-Visor Strip + Glowing Visor Lens
  const visorFrameGeo = track(
    new THREE.CylinderGeometry(0.425, 0.425, 0.15, 22, 1, false, -0.9, 1.8)
  );
  const visorFrame = new THREE.Mesh(visorFrameGeo, tacticalArmorMat);
  visorFrame.position.set(0, 0.11, -0.02);
  visorFrame.rotation.y = Math.PI;
  headPivot.add(visorFrame);

  const visorLensGeo = track(
    new THREE.CylinderGeometry(0.435, 0.435, 0.1, 22, 1, false, -0.78, 1.56)
  );
  const visorLens = new THREE.Mesh(visorLensGeo, visorGlowMat);
  visorLens.position.set(0, 0.1, -0.025);
  visorLens.rotation.y = Math.PI;
  headPivot.add(visorLens);

  const crestGeo = track(new THREE.BoxGeometry(0.11, 0.12, 0.56));
  const crest = new THREE.Mesh(crestGeo, tacticalArmorMat);
  crest.position.set(0, 0.41, 0.04);
  headPivot.add(crest);

  const antennaGeo = track(new THREE.CylinderGeometry(0.012, 0.02, 0.28, 6));
  const antenna = new THREE.Mesh(antennaGeo, titaniumTrimMat);
  antenna.position.set(0.36, 0.34, 0.04);
  antenna.rotation.z = -0.18;
  headPivot.add(antenna);

  // Expressive Floppy-Tipped Triangular Pig Ears
  const createPigEar = (side: -1 | 1) => {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.31, 0.28, -0.02);
    earPivot.rotation.set(0.24, side * 0.22, -side * 0.46);

    const earOuterGeo = track(new THREE.ConeGeometry(0.16, 0.42, 6));
    const earOuter = new THREE.Mesh(earOuterGeo, pigSkinMat);
    earOuter.position.set(0, 0.18, 0);
    earOuter.scale.set(1.15, 1.0, 0.38);
    earOuter.castShadow = !isSoftwareGl;
    earPivot.add(earOuter);

    const earInnerGeo = track(new THREE.ConeGeometry(0.105, 0.3, 6));
    const earInner = new THREE.Mesh(earInnerGeo, innerEarMat);
    earInner.position.set(0, 0.16, -0.036);
    earInner.scale.set(1.05, 1.0, 0.28);
    earPivot.add(earInner);

    const earTipGeo = track(new THREE.ConeGeometry(0.065, 0.14, 6));
    const earTip = new THREE.Mesh(earTipGeo, pigSkinMat);
    earTip.position.set(0, 0.38, -0.05);
    earTip.rotation.x = -0.75;
    earTip.scale.set(1.2, 1.0, 0.45);
    earPivot.add(earTip);

    headPivot.add(earPivot);
    return earPivot;
  };
  const leftEarPivot = createPigEar(-1);
  const rightEarPivot = createPigEar(1);

  // 4. MUSCULAR ARMS GRIPPING TWIN FUTURISTIC LASER GUNS
  const pauldronGeo = track(new THREE.SphereGeometry(0.24, 14, 12));
  const bicepGeo = track(new THREE.CylinderGeometry(0.16, 0.14, 0.44, 12));
  const forearmGeo = track(new THREE.CylinderGeometry(0.15, 0.125, 0.42, 12));
  const gauntletGeo = track(new THREE.CylinderGeometry(0.145, 0.135, 0.22, 12));

  const gunBodyGeo = track(new THREE.BoxGeometry(0.16, 0.22, 0.96));
  const gunRailGeo = track(new THREE.BoxGeometry(0.18, 0.06, 1.08));
  const gunCoreStripGeo = track(new THREE.BoxGeometry(0.19, 0.055, 0.72));
  const gunBarrelGeo = track(new THREE.CylinderGeometry(0.055, 0.065, 0.44, 12));
  gunBarrelGeo.rotateX(Math.PI / 2);
  const gunShroudGeo = track(new THREE.CylinderGeometry(0.088, 0.088, 0.14, 12));
  gunShroudGeo.rotateX(Math.PI / 2);
  const gunCellGeo = track(new THREE.CylinderGeometry(0.065, 0.065, 0.24, 10));
  const gunGripGeo = track(new THREE.BoxGeometry(0.11, 0.22, 0.14));
  const muzzleGeo = track(new THREE.ConeGeometry(0.22, 0.72, 10));
  muzzleGeo.rotateX(-Math.PI / 2);

  const createArmedBranch = (side: -1 | 1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.76, 0.88, -0.02);
    torsoPivot.add(armPivot);

    const pauldron = new THREE.Mesh(pauldronGeo, titaniumTrimMat);
    pauldron.position.set(side * 0.04, 0.04, 0);
    pauldron.scale.set(1.15, 0.92, 1.12);
    pauldron.castShadow = !isSoftwareGl;
    armPivot.add(pauldron);

    const bicep = new THREE.Mesh(bicepGeo, pigSkinMat);
    bicep.position.set(side * 0.08, -0.22, -0.06);
    bicep.rotation.set(0.28, 0, -side * 0.14);
    bicep.castShadow = !isSoftwareGl;
    armPivot.add(bicep);

    const forearm = new THREE.Mesh(forearmGeo, pigSkinMat);
    forearm.position.set(side * 0.12, -0.44, -0.28);
    forearm.rotation.x = Math.PI * 0.44;
    forearm.castShadow = !isSoftwareGl;
    armPivot.add(forearm);

    const gauntlet = new THREE.Mesh(gauntletGeo, tacticalArmorMat);
    gauntlet.position.set(side * 0.12, -0.46, -0.44);
    gauntlet.rotation.x = Math.PI * 0.46;
    armPivot.add(gauntlet);

    const gunGroup = new THREE.Group();
    gunGroup.position.set(side * 0.12, -0.4, -0.64);
    armPivot.add(gunGroup);

    const gunGrip = new THREE.Mesh(gunGripGeo, gunDarkMat);
    gunGrip.position.set(0, -0.14, 0.12);
    gunGrip.rotation.x = 0.24;
    gunGroup.add(gunGrip);

    const gunBody = new THREE.Mesh(gunBodyGeo, gunDarkMat);
    gunBody.castShadow = !isSoftwareGl;
    gunGroup.add(gunBody);

    const topRail = new THREE.Mesh(gunRailGeo, gunChromeMat);
    topRail.position.set(0, 0.12, -0.06);
    gunGroup.add(topRail);

    const plasmaStrip = new THREE.Mesh(gunCoreStripGeo, weaponReactiveMat);
    plasmaStrip.position.set(0, 0.02, -0.12);
    gunGroup.add(plasmaStrip);

    const underCell = new THREE.Mesh(gunCellGeo, weaponReactiveMat);
    underCell.position.set(0, -0.16, -0.18);
    gunGroup.add(underCell);

    const barrel = new THREE.Mesh(gunBarrelGeo, gunChromeMat);
    barrel.position.set(0, 0.02, -0.66);
    gunGroup.add(barrel);

    const shroud = new THREE.Mesh(gunShroudGeo, titaniumTrimMat);
    shroud.position.set(0, 0.02, -0.84);
    gunGroup.add(shroud);

    const muzzleTip = new THREE.Object3D();
    muzzleTip.position.set(0, 0.02, -0.98);
    gunGroup.add(muzzleTip);

    const muzzleFlash = new THREE.Mesh(muzzleGeo, muzzleFlashMat);
    muzzleFlash.position.set(0, 0.02, -1.26);
    gunGroup.add(muzzleFlash);

    return { armPivot, muzzleTip, muzzleFlash };
  };

  const leftArm = createArmedBranch(-1);
  const rightArm = createArmedBranch(1);

  // 5. ARTICULATED LEGS WITH KNEE PADS & GROUNDED CLOVEN BOAR BOOTS (sole bottoms at y = -1.43)
  const thighGeo = track(new THREE.CylinderGeometry(0.22, 0.18, 0.64, 14));
  const kneePadGeo = track(new THREE.SphereGeometry(0.175, 12, 10));
  const shinGeo = track(new THREE.CylinderGeometry(0.175, 0.145, 0.54, 14));
  const bootCuffGeo = track(new THREE.CylinderGeometry(0.17, 0.18, 0.22, 14));
  const bootFootGeo = track(new THREE.BoxGeometry(0.27, 0.16, 0.44));
  const hoofToeGeo = track(new THREE.BoxGeometry(0.11, 0.13, 0.14));

  const createLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.32, -0.02, 0);
    group.add(legPivot);

    const thigh = new THREE.Mesh(thighGeo, combatClothMat);
    thigh.position.y = -0.32;
    thigh.castShadow = !isSoftwareGl;
    legPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.64, 0);
    legPivot.add(kneePivot);

    const kneePad = new THREE.Mesh(kneePadGeo, titaniumTrimMat);
    kneePad.position.set(0, 0, -0.08);
    kneePad.scale.set(0.95, 1.0, 0.85);
    kneePivot.add(kneePad);

    const shin = new THREE.Mesh(shinGeo, tacticalArmorMat);
    shin.position.y = -0.27;
    shin.castShadow = !isSoftwareGl;
    kneePivot.add(shin);

    const bootCuff = new THREE.Mesh(bootCuffGeo, hoofBootMat);
    bootCuff.position.y = -0.54;
    kneePivot.add(bootCuff);

    const bootFoot = new THREE.Mesh(bootFootGeo, hoofBootMat);
    bootFoot.position.set(0, -0.71, -0.08);
    bootFoot.castShadow = !isSoftwareGl;
    kneePivot.add(bootFoot);

    for (const toeSide of [-1, 1] as const) {
      const toe = new THREE.Mesh(hoofToeGeo, titaniumTrimMat);
      toe.position.set(toeSide * 0.068, -0.725, -0.32);
      kneePivot.add(toe);
    }

    return { legPivot, kneePivot };
  };

  const leftLeg = createLeg(-1);
  const rightLeg = createLeg(1);

  return {
    group,
    torsoPivot,
    headPivot,
    leftEarPivot,
    rightEarPivot,
    tailPivot,
    leftArmPivot: leftArm.armPivot,
    rightArmPivot: rightArm.armPivot,
    leftLegPivot: leftLeg.legPivot,
    rightLegPivot: rightLeg.legPivot,
    leftKneePivot: leftLeg.kneePivot,
    rightKneePivot: rightLeg.kneePivot,
    leftMuzzleTip: leftArm.muzzleTip,
    rightMuzzleTip: rightArm.muzzleTip,
    leftMuzzleFlash: leftArm.muzzleFlash,
    rightMuzzleFlash: rightArm.muzzleFlash,
    leftThrusterFlame,
    rightThrusterFlame,
    weaponReactiveMat,
    visorGlowMat,
    muzzleFlashMat,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

export function createFirstPersonPigGunsRig(): FirstPersonPigGunsRig {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  const pigSkinMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf49ca4,
      emissive: 0x3b0f18,
      emissiveIntensity: 0.08,
      roughness: 0.58,
      metalness: 0.04,
    })
  );

  const gauntletMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.44,
      metalness: 0.62,
    })
  );

  const gunChromeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.16,
      metalness: 0.92,
    })
  );

  const gunDarkMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.36,
      metalness: 0.78,
    })
  );

  const titaniumMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.24,
      metalness: 0.88,
    })
  );

  const weaponReactiveMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x22d3ee,
      emissiveIntensity: 2.35,
      roughness: 0.14,
      metalness: 0.2,
    })
  );

  const muzzleFlashMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  const armGeo = track(new THREE.CylinderGeometry(0.085, 0.11, 0.46, 12));
  armGeo.rotateX(Math.PI / 2);
  const gloveGeo = track(new THREE.CylinderGeometry(0.095, 0.09, 0.18, 12));
  gloveGeo.rotateX(Math.PI / 2);
  const gunBodyGeo = track(new THREE.BoxGeometry(0.115, 0.155, 0.56));
  const topRailGeo = track(new THREE.BoxGeometry(0.13, 0.036, 0.64));
  const ventFinGeo = track(new THREE.BoxGeometry(0.142, 0.04, 0.03));
  const plasmaStripGeo = track(new THREE.BoxGeometry(0.136, 0.034, 0.44));
  const underCapGeo = track(new THREE.CylinderGeometry(0.044, 0.044, 0.28, 10));
  underCapGeo.rotateX(Math.PI / 2);
  const barrelGeo = track(new THREE.CylinderGeometry(0.036, 0.044, 0.3, 12));
  barrelGeo.rotateX(Math.PI / 2);
  const coilRingGeo = track(new THREE.TorusGeometry(0.056, 0.014, 8, 18));
  const holoRingGeo = track(new THREE.TorusGeometry(0.046, 0.007, 6, 18));
  const shroudGeo = track(new THREE.CylinderGeometry(0.06, 0.06, 0.11, 12));
  shroudGeo.rotateX(Math.PI / 2);

  // Starburst muzzle flash geometry (cross fins + cone core)
  const flashConeGeo = track(new THREE.ConeGeometry(0.11, 0.46, 8));
  flashConeGeo.rotateX(-Math.PI / 2);
  const flashFinGeo = track(new THREE.PlaneGeometry(0.42, 0.18));

  const buildViewGun = (side: -1 | 1) => {
    const gunGroup = new THREE.Group();
    gunGroup.position.set(side * 0.42, -0.34, -0.56);
    gunGroup.rotation.set(0.03, side * -0.045, side * -0.06);
    group.add(gunGroup);

    const lockStatic = (obj: THREE.Object3D) => {
      obj.matrixAutoUpdate = false;
      obj.updateMatrix();
    };

    // Muscular Pig Forearm & Armored Gauntlet gripping the Laser Gun
    const arm = new THREE.Mesh(armGeo, pigSkinMat);
    arm.position.set(side * 0.06, -0.08, 0.34);
    arm.rotation.y = side * 0.22;
    arm.rotation.x = -0.14;
    lockStatic(arm);
    gunGroup.add(arm);

    const glove = new THREE.Mesh(gloveGeo, gauntletMat);
    glove.position.set(side * 0.02, -0.04, 0.14);
    lockStatic(glove);
    gunGroup.add(glove);

    const body = new THREE.Mesh(gunBodyGeo, gunDarkMat);
    body.position.set(0, 0, -0.08);
    lockStatic(body);
    gunGroup.add(body);

    const rail = new THREE.Mesh(topRailGeo, gunChromeMat);
    rail.position.set(0, 0.085, -0.12);
    lockStatic(rail);
    gunGroup.add(rail);

    // 4 Tactical Cooling Fins along upper receiver
    for (let f = 0; f < 4; f++) {
      const fin = new THREE.Mesh(ventFinGeo, titaniumMat);
      fin.position.set(0, 0.062, -0.06 - f * 0.075);
      lockStatic(fin);
      gunGroup.add(fin);
    }

    // Glowing Holographic Sight Ring
    const holoSight = new THREE.Mesh(holoRingGeo, weaponReactiveMat);
    holoSight.position.set(0, 0.145, -0.02);
    lockStatic(holoSight);
    gunGroup.add(holoSight);

    const strip = new THREE.Mesh(plasmaStripGeo, weaponReactiveMat);
    strip.position.set(0, 0.02, -0.14);
    lockStatic(strip);
    gunGroup.add(strip);

    // Under-barrel Plasma Capacitor
    const underCap = new THREE.Mesh(underCapGeo, titaniumMat);
    underCap.position.set(0, -0.085, -0.26);
    lockStatic(underCap);
    gunGroup.add(underCap);

    const barrel = new THREE.Mesh(barrelGeo, gunChromeMat);
    barrel.position.set(0, 0.015, -0.47);
    lockStatic(barrel);
    gunGroup.add(barrel);

    // Spinning Accelerator Coil around barrel
    const coilGroup = new THREE.Group();
    coilGroup.position.set(0, 0.015, -0.46);
    const coilA = new THREE.Mesh(coilRingGeo, weaponReactiveMat);
    coilA.position.z = -0.05;
    lockStatic(coilA);
    const coilB = new THREE.Mesh(coilRingGeo, gunChromeMat);
    coilB.position.z = 0.04;
    lockStatic(coilB);
    coilGroup.add(coilA, coilB);
    gunGroup.add(coilGroup);

    const shroud = new THREE.Mesh(shroudGeo, titaniumMat);
    shroud.position.set(0, 0.015, -0.59);
    lockStatic(shroud);
    gunGroup.add(shroud);

    const muzzleTip = new THREE.Object3D();
    muzzleTip.position.set(0, 0.015, -0.69);
    lockStatic(muzzleTip);
    gunGroup.add(muzzleTip);

    // Multi-fin Starburst Muzzle Flash
    const muzzleFlash = new THREE.Group();
    muzzleFlash.position.set(0, 0.015, -0.74);
    const cone = new THREE.Mesh(flashConeGeo, muzzleFlashMat);
    cone.position.z = -0.18;
    lockStatic(cone);
    const fin1 = new THREE.Mesh(flashFinGeo, muzzleFlashMat);
    lockStatic(fin1);
    const fin2 = new THREE.Mesh(flashFinGeo, muzzleFlashMat);
    fin2.rotation.z = Math.PI / 2;
    lockStatic(fin2);
    const fin3 = new THREE.Mesh(flashFinGeo, muzzleFlashMat);
    fin3.rotation.z = Math.PI / 4;
    lockStatic(fin3);
    muzzleFlash.add(cone, fin1, fin2, fin3);
    muzzleFlash.visible = false;
    gunGroup.add(muzzleFlash);

    return { gunGroup, coilGroup, muzzleTip, muzzleFlash };
  };

  const left = buildViewGun(-1);
  const right = buildViewGun(1);

  return {
    group,
    leftGunGroup: left.gunGroup,
    rightGunGroup: right.gunGroup,
    leftCoil: left.coilGroup,
    rightCoil: right.coilGroup,
    leftMuzzleTip: left.muzzleTip,
    rightMuzzleTip: right.muzzleTip,
    leftMuzzleFlash: left.muzzleFlash,
    rightMuzzleFlash: right.muzzleFlash,
    weaponReactiveMat,
    muzzleFlashMat,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

export function createOrbitalHaloRig(): OrbitalHaloRig {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };
  const mat = track(
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const bladeGeo = track(new THREE.BoxGeometry(0.14, 0.14, 1.35));
  const blades: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(bladeGeo, mat);
    m.visible = false;
    group.add(m);
    blades.push(m);
  }
  group.visible = false;
  return {
    group,
    blades,
    mat,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

export function createMicroDroneRig(): MicroDroneRig {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };
  const mat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.85,
      roughness: 0.2,
      metalness: 0.65,
    })
  );
  const coreGeo = track(new THREE.OctahedronGeometry(0.28, 0));
  const ringGeo = track(new THREE.TorusGeometry(0.42, 0.045, 8, 20));
  ringGeo.rotateX(Math.PI / 2);
  const coreMesh = new THREE.Mesh(coreGeo, mat);
  const ringMesh = new THREE.Mesh(ringGeo, mat);
  group.add(coreMesh, ringMesh);
  group.visible = false;
  return {
    group,
    coreMesh,
    ringMesh,
    mat,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized: THREE.BufferGeometry[] = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const g = p.index ? p.toNonIndexed() : p.clone();
    if (g.hasAttribute('tangent')) g.deleteAttribute('tangent');
    if (!g.hasAttribute('normal')) g.computeVertexNormals();
    if (!g.hasAttribute('uv')) {
      const count = g.getAttribute('position').count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    normalized.push(g);
    p.dispose();
  }
  const merged = mergeGeometries(normalized, false);
  for (let i = 0; i < normalized.length; i++) normalized[i].dispose();
  merged.computeBoundingSphere();
  return merged;
}

function createMutantProceduralTextures(): {
  skinAlbedo: THREE.CanvasTexture;
  skinVeinEmissive: THREE.CanvasTexture;
  armorAlbedo: THREE.CanvasTexture;
  armorRoughness: THREE.CanvasTexture;
} {
  // 1. Wet mottled organic flesh albedo + crimson/toxic vascular veins
  const sCan = document.createElement('canvas');
  sCan.width = 256;
  sCan.height = 256;
  const sctx = sCan.getContext('2d')!;
  sctx.fillStyle = '#c8c8c0';
  sctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 110; i++) {
    const x = ((i * 73) % 256);
    const y = ((i * 139) % 256);
    const r = 10 + (i % 5) * 8;
    const g = sctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, i % 3 === 0 ? 'rgba(130, 55, 62, 0.36)' : 'rgba(65, 78, 60, 0.34)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = g;
    sctx.beginPath();
    sctx.arc(x, y, r, 0, Math.PI * 2);
    sctx.fill();
  }
  for (let s = 0; s < 36; s++) {
    const x = (s * 43) % 256;
    const y = (s * 97) % 256;
    sctx.strokeStyle = s % 2 === 0 ? 'rgba(95, 24, 34, 0.45)' : 'rgba(42, 48, 40, 0.35)';
    sctx.lineWidth = 1.6;
    sctx.beginPath();
    sctx.moveTo(x, y);
    sctx.quadraticCurveTo(x + 14, y - 10, x + 28, y + 8);
    sctx.stroke();
  }
  const skinAlbedo = new THREE.CanvasTexture(sCan);
  skinAlbedo.wrapS = THREE.RepeatWrapping;
  skinAlbedo.wrapT = THREE.RepeatWrapping;
  skinAlbedo.colorSpace = THREE.SRGBColorSpace;

  // 2. Bio-luminescent vein emissive mask
  const vCan = document.createElement('canvas');
  vCan.width = 256;
  vCan.height = 256;
  const vctx = vCan.getContext('2d')!;
  vctx.fillStyle = '#121212';
  vctx.fillRect(0, 0, 256, 256);
  for (let v = 0; v < 22; v++) {
    const sx = (v * 31) % 256;
    const sy = (v * 59) % 256;
    vctx.strokeStyle = v % 3 === 0 ? '#ffffff' : '#b8b8b8';
    vctx.lineWidth = v % 3 === 0 ? 2.4 : 1.4;
    vctx.beginPath();
    vctx.moveTo(sx, sy);
    vctx.bezierCurveTo(sx + 26, sy - 22, sx - 18, sy + 42, sx + 48, sy + 68);
    vctx.stroke();
    vctx.lineWidth = 1.0;
    vctx.beginPath();
    vctx.moveTo(sx + 16, sy + 14);
    vctx.lineTo(sx + 38, sy + 4);
    vctx.stroke();
  }
  const skinVeinEmissive = new THREE.CanvasTexture(vCan);
  skinVeinEmissive.wrapS = THREE.RepeatWrapping;
  skinVeinEmissive.wrapT = THREE.RepeatWrapping;
  skinVeinEmissive.colorSpace = THREE.SRGBColorSpace;

  // 3. Scratched Gunmetal Armor Albedo + Roughness contrast
  const aCan = document.createElement('canvas');
  aCan.width = 256;
  aCan.height = 256;
  const actx = aCan.getContext('2d')!;
  actx.fillStyle = '#262f3b';
  actx.fillRect(0, 0, 256, 256);

  const rCan = document.createElement('canvas');
  rCan.width = 256;
  rCan.height = 256;
  const rctx = rCan.getContext('2d')!;
  rctx.fillStyle = '#7c7c7c';
  rctx.fillRect(0, 0, 256, 256);

  // Panel seams + rivets
  for (let y = 0; y < 256; y += 64) {
    actx.strokeStyle = '#0f141c';
    actx.lineWidth = 3;
    actx.strokeRect(2, y + 2, 252, 60);
    rctx.strokeStyle = '#d4d4d4';
    rctx.lineWidth = 3;
    rctx.strokeRect(2, y + 2, 252, 60);
    for (let x = 16; x < 256; x += 48) {
      actx.fillStyle = '#64748b';
      actx.beginPath();
      actx.arc(x, y + 10, 3, 0, Math.PI * 2);
      actx.fill();
      rctx.fillStyle = '#383838';
      rctx.beginPath();
      rctx.arc(x, y + 10, 3, 0, Math.PI * 2);
      rctx.fill();
    }
  }
  // Scratches
  for (let k = 0; k < 48; k++) {
    const x1 = (k * 67) % 256;
    const y1 = (k * 113) % 256;
    const dx = 18 + (k % 4) * 9;
    const dy = (k % 2 === 0 ? 1 : -1) * (8 + (k % 3) * 6);
    actx.strokeStyle = k % 3 === 0 ? 'rgba(203, 213, 225, 0.52)' : 'rgba(148, 163, 184, 0.35)';
    actx.lineWidth = 1.2;
    actx.beginPath();
    actx.moveTo(x1, y1);
    actx.lineTo(x1 + dx, y1 + dy);
    actx.stroke();

    rctx.strokeStyle = '#262626';
    rctx.lineWidth = 1.6;
    rctx.beginPath();
    rctx.moveTo(x1, y1);
    rctx.lineTo(x1 + dx, y1 + dy);
    rctx.stroke();
  }
  const armorAlbedo = new THREE.CanvasTexture(aCan);
  armorAlbedo.wrapS = THREE.RepeatWrapping;
  armorAlbedo.wrapT = THREE.RepeatWrapping;
  armorAlbedo.colorSpace = THREE.SRGBColorSpace;

  const armorRoughness = new THREE.CanvasTexture(rCan);
  armorRoughness.wrapS = THREE.RepeatWrapping;
  armorRoughness.wrapT = THREE.RepeatWrapping;

  return { skinAlbedo, skinVeinEmissive, armorAlbedo, armorRoughness };
}

function createLatheLimb(
  radii: [number, number][],
  radialSegments = 10
): THREE.BufferGeometry {
  const pts = radii.map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, radialSegments);
}

function createBeveledPlateGeo(
  points: [number, number][],
  depth: number,
  bevelThickness = 0.035,
  bevelSize = 0.035
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
    steps: 1,
  });
  geo.center();
  return geo;
}

export function createMutantAssetCache(
  contactShadowTex: THREE.Texture
): MutantAssetCache {
  const disposables: { dispose: () => void }[] = [];
  const allMaterials: THREE.Material[] = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };
  const trackMat = <T extends THREE.Material>(mat: T): T => {
    disposables.push(mat);
    allMaterials.push(mat);
    return mat;
  };

  const procTex = createMutantProceduralTextures();
  track(procTex.skinAlbedo);
  track(procTex.skinVeinEmissive);
  track(procTex.armorAlbedo);
  track(procTex.armorRoughness);

  const applyMutantFresnelRim = (
    mat: THREE.MeshStandardMaterial,
    rimHex: number,
    rimStrength: number
  ): THREE.MeshStandardMaterial => {
    const rimColor = new THREE.Color(rimHex);
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uRimColor = { value: rimColor };
      shader.uniforms.uRimStrength = { value: rimStrength };
      shader.fragmentShader =
        `uniform vec3 uRimColor;\nuniform float uRimStrength;\n` +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          vec3 mRimN = normalize(vNormal);
          vec3 mRimV = normalize(vViewPosition);
          float mRimF = pow(1.0 - clamp(abs(dot(mRimN, mRimV)), 0.0, 1.0), 2.35);
          totalEmissiveRadiance += uRimColor * (mRimF * uRimStrength);`
        );
    };
    mat.customProgramCacheKey = () => 'mutant_fresnel_v2';
    return mat;
  };

  const makeSkin = (
    hex: number,
    veinHex: number,
    rimHex: number,
    rimStrength = 0.72,
    roughness = 0.44
  ) =>
    applyMutantFresnelRim(
      trackMat(
        new THREE.MeshStandardMaterial({
          color: hex,
          map: procTex.skinAlbedo,
          emissive: veinHex,
          emissiveMap: procTex.skinVeinEmissive,
          emissiveIntensity: 0.65,
          roughness,
          metalness: 0.06,
        })
      ),
      rimHex,
      rimStrength
    );
  const makeEye = (hex: number) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: hex,
        emissiveIntensity: 2.7,
        roughness: 0.14,
      })
    );
  const makeHpMat = (hex: number) =>
    trackMat(
      new THREE.MeshBasicMaterial({
        color: hex,
        side: THREE.DoubleSide,
      })
    );

  const skinMats: Record<MutantArchetype, THREE.MeshStandardMaterial> = {
    stalker: makeSkin(0xa6a89b, 0x991b1b, 0xa3e635, 0.76, 0.42),
    spitter: makeSkin(0x557e65, 0x4ade80, 0x22c55e, 0.78, 0.36),
    brute: makeSkin(0x616e5e, 0xbe123c, 0xfb7185, 0.82, 0.52),
    phantom: makeSkin(0x543c70, 0xd946ef, 0xe879f9, 0.88, 0.4),
  };
  const eyeMats: Record<MutantArchetype, THREE.MeshStandardMaterial> = {
    stalker: makeEye(0xa3e635),
    spitter: makeEye(0x22c55e),
    brute: makeEye(0xfb7185),
    phantom: makeEye(0xe879f9),
  };
  const hpFillMats: Record<MutantArchetype, THREE.MeshBasicMaterial> = {
    stalker: makeHpMat(0xa3e635),
    spitter: makeHpMat(0x22c55e),
    brute: makeHpMat(0xfb7185),
    phantom: makeHpMat(0xe879f9),
  };

  const elementSkinMats: Record<MutantElement, THREE.MeshStandardMaterial> = {
    blight: makeSkin(0x889982, 0x65a30d, 0xa3e635, 0.78, 0.42),
    crimson: makeSkin(0x8c565c, 0xe11d48, 0xf43f5e, 0.84, 0.44),
    void: makeSkin(0x634d85, 0xa855f7, 0xc084fc, 0.88, 0.38),
    solar: makeSkin(0x947952, 0xf59e0b, 0xfbbf24, 0.82, 0.44),
  };
  const elementEyeMats: Record<MutantElement, THREE.MeshStandardMaterial> = {
    blight: makeEye(0xa3e635),
    crimson: makeEye(0xf43f5e),
    void: makeEye(0xc084fc),
    solar: makeEye(0xfbbf24),
  };
  const elementHpMats: Record<MutantElement, THREE.MeshBasicMaterial> = {
    blight: makeHpMat(0xa3e635),
    crimson: makeHpMat(0xf43f5e),
    void: makeHpMat(0xc084fc),
    solar: makeHpMat(0xfbbf24),
  };

  const hitFlashSkinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.95,
      roughness: 0.35,
    })
  );
  const hitFlashEyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 3.4,
    })
  );
  const poisonSkinMat = applyMutantFresnelRim(
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x4ade80,
        map: procTex.skinAlbedo,
        emissive: 0x22c55e,
        emissiveMap: procTex.skinVeinEmissive,
        emissiveIntensity: 1.05,
        roughness: 0.38,
      })
    ),
    0x86efac,
    0.88
  );
  const cryoSkinMat = applyMutantFresnelRim(
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x93c5fd,
        map: procTex.skinAlbedo,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.65,
        roughness: 0.2,
        metalness: 0.28,
      })
    ),
    0xe0f2fe,
    0.96
  );
  const shockSkinMat = applyMutantFresnelRim(
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        map: procTex.skinAlbedo,
        emissive: 0x38bdf8,
        emissiveMap: procTex.skinVeinEmissive,
        emissiveIntensity: 1.25,
        roughness: 0.28,
        metalness: 0.35,
      })
    ),
    0xfef08a,
    0.98
  );
  const dashWindupSkinMat = applyMutantFresnelRim(
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        map: procTex.skinAlbedo,
        emissive: 0xe879f9,
        emissiveMap: procTex.skinVeinEmissive,
        emissiveIntensity: 1.15,
        roughness: 0.38,
      })
    ),
    0xf5d0fe,
    0.98
  );
  const goldenSkinMat = applyMutantFresnelRim(
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.9,
        roughness: 0.18,
        metalness: 0.84,
      })
    ),
    0xfef9c3,
    1.08
  );
  const goldenEyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfacc15,
      emissiveIntensity: 3.2,
      roughness: 0.1,
    })
  );
  const sniperLaserMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  // Tattered dark trousers vs Scratched Gunmetal Armor (high roughness contrast)
  const ragTrouserMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1c1f28,
      roughness: 0.92,
      metalness: 0.04,
    })
  );
  const ragArmorMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      map: procTex.armorAlbedo,
      roughnessMap: procTex.armorRoughness,
      roughness: 0.3,
      metalness: 0.85,
    })
  );
  const clawBoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd6cfc2,
      roughness: 0.34,
      metalness: 0.14,
    })
  );
  const phantomClawMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf5d0fe,
      emissive: 0xc026d3,
      emissiveIntensity: 0.75,
      roughness: 0.2,
      metalness: 0.65,
    })
  );
  const bioSacMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x4ade80,
      emissive: 0x22c55e,
      emissiveIntensity: 0.85,
      roughness: 0.14,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: 0.88,
    })
  );
  const cryoIceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
      roughness: 0.12,
      metalness: 0.18,
      transparent: true,
      opacity: 0.74,
      flatShading: true,
      depthWrite: false,
    })
  );
  const csMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    })
  );
  const hpBgMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x090d16,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const hpLowMat = makeHpMat(0xf43f5e);

  // --- Sculpted Multi-Part Geometries (Zero BoxGeometry!) ---
  const csGeo = track(new THREE.PlaneGeometry(2.6, 2.6));
  csGeo.rotateX(-Math.PI / 2);

  // Sculpted anatomical thigh + tattered trouser cuff
  const thighGeo = track(
    createLatheLimb(
      [
        [0.11, -0.31],
        [0.155, -0.14],
        [0.185, 0.06],
        [0.165, 0.24],
        [0.13, 0.31],
      ],
      10
    )
  );
  const tatteredThighParts: THREE.BufferGeometry[] = [thighGeo.clone()];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    const shred = new THREE.ConeGeometry(0.065, 0.24, 4);
    shred.rotateX(Math.PI);
    shred.rotateZ((i % 2 === 0 ? 1 : -1) * 0.18);
    shred.translate(Math.cos(a) * 0.13, -0.24, Math.sin(a) * 0.13);
    tatteredThighParts.push(shred);
  }
  const tatteredThighGeo = track(mergeParts(tatteredThighParts));

  // Anatomical calf + Achilles taper
  const shinGeo = track(
    createLatheLimb(
      [
        [0.075, -0.29],
        [0.09, -0.14],
        [0.145, 0.08],
        [0.12, 0.22],
        [0.105, 0.29],
      ],
      10
    )
  );
  const shinBraceGeo = track(
    mergeParts([
      (() => {
        const g = createBeveledPlateGeo(
          [
            [-0.08, -0.22],
            [0.08, -0.22],
            [0.1, 0.2],
            [-0.1, 0.2],
          ],
          0.07,
          0.02,
          0.02
        );
        g.translate(0, 0.02, -0.09);
        return g;
      })(),
      (() => {
        const ring = new THREE.TorusGeometry(0.125, 0.024, 6, 12);
        ring.rotateX(Math.PI / 2);
        ring.translate(0, 0.16, 0);
        return ring;
      })(),
      (() => {
        const ring = new THREE.TorusGeometry(0.098, 0.02, 6, 12);
        ring.rotateX(Math.PI / 2);
        ring.translate(0, -0.16, 0);
        return ring;
      })(),
    ])
  );

  // Sculpted foot arch + heel + 3 splayed toe talons
  const footGeo = track(
    mergeParts([
      (() => {
        const arch = new THREE.SphereGeometry(0.11, 8, 6);
        arch.scale(0.95, 0.55, 1.55);
        arch.translate(0, 0, -0.05);
        return arch;
      })(),
      ...([-0.065, 0, 0.065].map((tx) => {
        const toe = new THREE.ConeGeometry(0.026, 0.16, 5);
        toe.rotateX(-Math.PI * 0.52);
        toe.translate(tx, -0.02, -0.22);
        return toe;
      })),
    ])
  );

  // Pelvis + tattered loincloth strips
  const pelvisGeo = track(
    mergeParts([
      createLatheLimb(
        [
          [0.24, -0.16],
          [0.36, -0.02],
          [0.35, 0.12],
          [0.27, 0.17],
        ],
        12
      ),
      (() => {
        const belt = new THREE.TorusGeometry(0.35, 0.045, 6, 14);
        belt.rotateX(Math.PI / 2);
        belt.scale(1.06, 0.82, 1);
        belt.translate(0, 0.09, 0);
        return belt;
      })(),
    ])
  );
  const tatteredPelvisParts: THREE.BufferGeometry[] = [pelvisGeo.clone()];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const flap = new THREE.ConeGeometry(0.12, 0.36, 4);
    flap.rotateX(Math.PI);
    flap.scale(1.2, 1, 0.32);
    flap.rotateY(-ang + Math.PI / 2);
    flap.translate(Math.cos(ang) * 0.32, -0.18, Math.sin(ang) * 0.25);
    tatteredPelvisParts.push(flap);
  }
  const tatteredPelvisGeo = track(mergeParts(tatteredPelvisParts));

  // Stalker / Shifter gaunt torso with exposed sculpted ribs & vertebrae
  const stalkerTorsoParts: THREE.BufferGeometry[] = [
    (() => {
      const core = createLatheLimb(
        [
          [0.24, 0.0],
          [0.21, 0.18],
          [0.36, 0.54],
          [0.39, 0.74],
          [0.2, 0.86],
        ],
        12
      );
      core.scale(1.12, 1, 0.76);
      return core;
    })(),
  ];
  for (let r = 0; r < 4; r++) {
    const ry = 0.25 + r * 0.125;
    const rw = 0.27 + r * 0.032;
    const rib = new THREE.TorusGeometry(rw, 0.026, 6, 14, Math.PI * 1.45);
    rib.rotateX(Math.PI / 2 + 0.15);
    rib.rotateZ(-Math.PI * 0.225);
    rib.scale(1.16, 0.8, 1);
    rib.translate(0, ry, -0.02);
    stalkerTorsoParts.push(rib);
  }
  for (let sp = 0; sp < 5; sp++) {
    const vert = new THREE.ConeGeometry(0.048, 0.14, 5);
    vert.rotateX(Math.PI * 0.45);
    vert.translate(0, 0.18 + sp * 0.14, 0.26);
    stalkerTorsoParts.push(vert);
  }
  const stalkerTorsoGeo = track(mergeParts(stalkerTorsoParts));

  // Brute heavy muscular juggernaut torso
  const bruteTorsoParts: THREE.BufferGeometry[] = [
    (() => {
      const bulk = createLatheLimb(
        [
          [0.32, 0.0],
          [0.38, 0.22],
          [0.54, 0.56],
          [0.52, 0.76],
          [0.28, 0.92],
        ],
        14
      );
      bulk.scale(1.18, 1, 0.84);
      return bulk;
    })(),
  ];
  for (const side of [-1, 1]) {
    const pec = new THREE.SphereGeometry(0.24, 10, 8);
    pec.scale(1.15, 0.85, 0.75);
    pec.translate(side * 0.22, 0.62, -0.26);
    bruteTorsoParts.push(pec);
  }
  for (let sp = 0; sp < 4; sp++) {
    const ridge = new THREE.ConeGeometry(0.075, 0.24, 5);
    ridge.rotateX(Math.PI * 0.42);
    ridge.translate(0, 0.28 + sp * 0.16, 0.38);
    bruteTorsoParts.push(ridge);
  }
  const bruteTorsoGeo = track(mergeParts(bruteTorsoParts));

  // Spitter hunched swollen torso
  const spitterTorsoParts: THREE.BufferGeometry[] = [
    (() => {
      const body = createLatheLimb(
        [
          [0.26, 0.0],
          [0.31, 0.2],
          [0.43, 0.52],
          [0.38, 0.74],
          [0.21, 0.88],
        ],
        12
      );
      body.scale(1.06, 1, 0.92);
      return body;
    })(),
  ];
  for (let r = 0; r < 3; r++) {
    const rib = new THREE.TorusGeometry(0.32 + r * 0.03, 0.025, 6, 12, Math.PI * 1.25);
    rib.rotateX(Math.PI / 2 + 0.1);
    rib.rotateZ(-Math.PI * 0.125);
    rib.translate(0, 0.28 + r * 0.14, -0.05);
    spitterTorsoParts.push(rib);
  }
  const spitterTorsoGeo = track(mergeParts(spitterTorsoParts));

  // Diagonal scarred leather/webbing chest harness (extruded, zero boxes)
  const chestStrapGeo = track(
    (() => {
      const belt = new THREE.TorusGeometry(0.41, 0.042, 6, 16);
      belt.scale(1.12, 0.78, 1);
      belt.rotateY(Math.PI / 2);
      belt.rotateZ(0.36);
      belt.translate(0, 0.48, 0);
      return belt;
    })()
  );

  // Brute jagged bone/chitin shoulder growth
  const chitinShoulderGeo = track(
    mergeParts([
      (() => {
        const base = new THREE.SphereGeometry(0.3, 8, 6);
        base.scale(1.15, 0.72, 1.18);
        return base;
      })(),
      (() => {
        const sp1 = new THREE.ConeGeometry(0.11, 0.46, 5);
        sp1.rotateZ(-0.48);
        sp1.translate(0.14, 0.24, 0.02);
        return sp1;
      })(),
      (() => {
        const sp2 = new THREE.ConeGeometry(0.08, 0.36, 5);
        sp2.rotateZ(-0.82);
        sp2.rotateY(0.35);
        sp2.translate(0.24, 0.14, -0.1);
        return sp2;
      })(),
      (() => {
        const sp3 = new THREE.ConeGeometry(0.085, 0.34, 5);
        sp3.rotateX(0.42);
        sp3.rotateZ(-0.35);
        sp3.translate(0.08, 0.18, 0.18);
        return sp3;
      })(),
    ])
  );

  // Armored/Cyber Mutant beveled gunmetal chest cuirass + bolts + collar
  const cyberChestGeo = track(
    mergeParts([
      (() => {
        const front = createBeveledPlateGeo(
          [
            [-0.28, -0.24],
            [0.28, -0.24],
            [0.39, 0.06],
            [0.32, 0.28],
            [0.14, 0.22],
            [-0.14, 0.22],
            [-0.32, 0.28],
            [-0.39, 0.06],
          ],
          0.12,
          0.03,
          0.03
        );
        front.translate(0, 0.54, -0.28);
        return front;
      })(),
      (() => {
        const back = createBeveledPlateGeo(
          [
            [-0.26, -0.22],
            [0.26, -0.22],
            [0.34, 0.24],
            [-0.34, 0.24],
          ],
          0.1,
          0.025,
          0.025
        );
        back.translate(0, 0.55, 0.26);
        return back;
      })(),
      (() => {
        const collar = new THREE.TorusGeometry(0.26, 0.045, 6, 12, Math.PI * 1.3);
        collar.rotateX(Math.PI / 2 - 0.2);
        collar.rotateZ(-Math.PI * 0.15);
        collar.translate(0, 0.84, 0.02);
        return collar;
      })(),
      ...([-1, 1].flatMap((sx) =>
        [0.42, 0.68].map((ry) => {
          const rivet = new THREE.CylinderGeometry(0.03, 0.03, 0.04, 6);
          rivet.rotateX(Math.PI / 2);
          rivet.translate(sx * 0.24, ry, -0.36);
          return rivet;
        })
      )),
    ])
  );

  // Beveled cyber shoulder pauldron
  const cyberPauldronGeo = track(
    mergeParts([
      (() => {
        const shell = new THREE.SphereGeometry(0.27, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.58);
        shell.scale(1.18, 0.92, 1.18);
        shell.rotateZ(-0.28);
        return shell;
      })(),
      (() => {
        const crest = createBeveledPlateGeo(
          [
            [-0.04, -0.14],
            [0.04, -0.14],
            [0.12, 0.16],
            [-0.12, 0.16],
          ],
          0.32,
          0.02,
          0.02
        );
        crest.rotateY(Math.PI / 2);
        crest.rotateZ(-0.22);
        crest.translate(0.06, 0.16, 0);
        return crest;
      })(),
    ])
  );

  // Metallic forearm/wrist brace
  const limbBraceGeo = track(
    mergeParts([
      (() => {
        const cuff = new THREE.CylinderGeometry(0.115, 0.1, 0.26, 8);
        return cuff;
      })(),
      (() => {
        const guard = createBeveledPlateGeo(
          [
            [-0.06, -0.14],
            [0.06, -0.14],
            [0.08, 0.14],
            [-0.08, 0.14],
          ],
          0.05,
          0.015,
          0.015
        );
        guard.translate(0, 0, -0.11);
        return guard;
      })(),
    ])
  );

  // Cybernetic ocular visor implant
  const cyberVisorGeo = track(
    mergeParts([
      (() => {
        const band = new THREE.TorusGeometry(0.25, 0.025, 6, 14, Math.PI * 1.15);
        band.rotateX(Math.PI / 2);
        band.rotateZ(Math.PI * 0.92);
        band.translate(0, 0.045, -0.02);
        return band;
      })(),
      (() => {
        const lensHousing = new THREE.CylinderGeometry(0.075, 0.085, 0.1, 8);
        lensHousing.rotateX(Math.PI / 2);
        lensHousing.translate(0.11, 0.04, -0.25);
        return lensHousing;
      })(),
    ])
  );

  const finGeo = track(
    createBeveledPlateGeo(
      [
        [0, 0],
        [0.14, 0.1],
        [0.04, 0.68],
        [-0.04, 0.42],
      ],
      0.04,
      0.015,
      0.015
    )
  );
  const pustuleGeo = track(new THREE.SphereGeometry(0.11, 8, 8));
  const thoracicSacGeo = track(
    mergeParts([
      (() => {
        const main = new THREE.SphereGeometry(0.22, 10, 8);
        main.scale(1.15, 0.95, 0.85);
        return main;
      })(),
      (() => {
        const lLobe = new THREE.SphereGeometry(0.14, 8, 6);
        lLobe.translate(-0.16, -0.08, 0.04);
        return lLobe;
      })(),
      (() => {
        const rLobe = new THREE.SphereGeometry(0.14, 8, 6);
        rLobe.translate(0.16, -0.06, 0.04);
        return rLobe;
      })(),
    ])
  );
  const cranialSacGeo = track(
    mergeParts([
      (() => {
        const top = new THREE.SphereGeometry(0.16, 8, 8);
        top.scale(1.1, 0.85, 1.25);
        return top;
      })(),
      (() => {
        const side = new THREE.SphereGeometry(0.11, 8, 6);
        side.translate(0.14, -0.04, 0.08);
        return side;
      })(),
    ])
  );

  // Detailed anatomical cranium (brow ridge + cheekbones + nasal bridge)
  const headGeo = track(
    mergeParts([
      (() => {
        const skull = new THREE.SphereGeometry(0.25, 12, 10);
        skull.scale(0.88, 1.08, 1.04);
        return skull;
      })(),
      (() => {
        const brow = createBeveledPlateGeo(
          [
            [-0.18, -0.04],
            [0.18, -0.04],
            [0.14, 0.05],
            [-0.14, 0.05],
          ],
          0.08,
          0.02,
          0.02
        );
        brow.translate(0, 0.11, -0.21);
        return brow;
      })(),
      ...([-1, 1].map((side) => {
        const cheek = new THREE.SphereGeometry(0.085, 7, 6);
        cheek.scale(0.95, 0.72, 1.15);
        cheek.translate(side * 0.14, -0.04, -0.18);
        return cheek;
      })),
    ])
  );

  // Hinged mandible jaw + 6 sharp fangs
  const jawParts: THREE.BufferGeometry[] = [
    (() => {
      const arch = new THREE.TorusGeometry(0.145, 0.045, 6, 10, Math.PI);
      arch.rotateX(Math.PI / 2);
      arch.rotateZ(Math.PI);
      arch.scale(0.95, 1, 1.28);
      return arch;
    })(),
  ];
  for (let t = 0; t < 5; t++) {
    const a = (t / 4 - 0.5) * 1.4;
    const fang = new THREE.ConeGeometry(0.018, 0.08, 4);
    fang.translate(Math.sin(a) * 0.12, 0.055, -Math.cos(a) * 0.15);
    jawParts.push(fang);
  }
  const jawGeo = track(mergeParts(jawParts));

  const eyeGeo = track(new THREE.SphereGeometry(0.052, 8, 8));
  const hornGeo = track(new THREE.ConeGeometry(0.058, 0.34, 6));

  // Sculpted upper arms + clawed forearms (merged palm + 3 curved talons)
  const upperArmGeo = track(
    createLatheLimb(
      [
        [0.085, -0.26],
        [0.115, -0.04],
        [0.125, 0.14],
        [0.095, 0.26],
      ],
      10
    )
  );
  const bruteUpperArmGeo = track(
    createLatheLimb(
      [
        [0.13, -0.28],
        [0.185, -0.02],
        [0.21, 0.15],
        [0.15, 0.28],
      ],
      10
    )
  );

  const buildForeArmWithClaws = (
    thick: number,
    clawLen: number,
    clawSpread: number,
    bladeMode = false
  ) => {
    const parts: THREE.BufferGeometry[] = [
      (() => {
        const fa = createLatheLimb(
          [
            [thick * 0.72, -0.26],
            [thick * 1.05, -0.02],
            [thick * 0.96, 0.18],
            [thick * 0.78, 0.26],
          ],
          10
        );
        fa.rotateX(0.74);
        fa.translate(0, -0.14, -0.17);
        return fa;
      })(),
      (() => {
        const palm = new THREE.SphereGeometry(thick * 0.92, 8, 6);
        palm.scale(1.1, 0.75, 1.35);
        palm.translate(0, -0.27, -0.34);
        return palm;
      })(),
    ];
    const count = bladeMode ? 2 : 3;
    for (let c = 0; c < count; c++) {
      const off = (c - (count - 1) / 2) * clawSpread;
      const talon = new THREE.ConeGeometry(bladeMode ? 0.042 : 0.032 * (thick / 0.1), clawLen, 5);
      talon.rotateX(-Math.PI * 0.46);
      talon.scale(bladeMode ? 0.55 : 1, 1, 1.2);
      talon.translate(off, -0.31, -0.36 - clawLen * 0.42);
      parts.push(talon);
    }
    return mergeParts(parts);
  };

  const foreArmClawGeo = track(buildForeArmWithClaws(0.1, 0.28, 0.055, false));
  const bruteForeArmGeo = track(buildForeArmWithClaws(0.155, 0.32, 0.085, false));
  const phantomForeArmGeo = track(buildForeArmWithClaws(0.105, 0.56, 0.075, true));

  // Cryo Ice Crystal Cage (merged cluster of jagged crystals encasing frozen mutants)
  const cryoParts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const h = 0.6 + (i % 4) * 0.45;
    const shard = new THREE.ConeGeometry(0.14 + (i % 3) * 0.05, 0.75 + (i % 2) * 0.4, 5);
    shard.rotateZ((i % 2 === 0 ? 1 : -1) * (0.45 + (i % 3) * 0.18));
    shard.rotateY(a);
    shard.translate(Math.cos(a) * 0.42, h, Math.sin(a) * 0.34);
    cryoParts.push(shard);
  }
  const crownCrystal = new THREE.OctahedronGeometry(0.42, 0);
  crownCrystal.scale(1.1, 1.4, 1.1);
  crownCrystal.translate(0, 1.88, -0.05);
  cryoParts.push(crownCrystal);
  const cryoCageGeo = track(mergeParts(cryoParts));

  const hpBgGeo = track(new THREE.PlaneGeometry(1.36, 0.16));
  const hpFillGeo = track(new THREE.PlaneGeometry(1.26, 0.09));
  const sniperBeamGeo = track(new THREE.CylinderGeometry(0.04, 0.04, 1, 6));
  sniperBeamGeo.rotateX(Math.PI / 2);
  sniperBeamGeo.translate(0, 0, 0.5);

  return {
    skinMats,
    eyeMats,
    elementSkinMats,
    elementEyeMats,
    elementHpMats,
    hitFlashSkinMat,
    hitFlashEyeMat,
    poisonSkinMat,
    cryoSkinMat,
    shockSkinMat,
    dashWindupSkinMat,
    goldenSkinMat,
    goldenEyeMat,
    sniperLaserMat,
    ragTrouserMat,
    ragArmorMetalMat,
    clawBoneMat,
    phantomClawMat,
    bioSacMat,
    cryoIceMat,
    csMat,
    hpBgMat,
    hpLowMat,
    hpFillMats,
    csGeo,
    thighGeo,
    tatteredThighGeo,
    shinGeo,
    shinBraceGeo,
    footGeo,
    pelvisGeo,
    tatteredPelvisGeo,
    stalkerTorsoGeo,
    bruteTorsoGeo,
    spitterTorsoGeo,
    chestStrapGeo,
    chitinShoulderGeo,
    cyberChestGeo,
    cyberPauldronGeo,
    limbBraceGeo,
    cyberVisorGeo,
    finGeo,
    pustuleGeo,
    thoracicSacGeo,
    cranialSacGeo,
    headGeo,
    jawGeo,
    eyeGeo,
    hornGeo,
    upperArmGeo,
    bruteUpperArmGeo,
    foreArmClawGeo,
    bruteForeArmGeo,
    phantomForeArmGeo,
    cryoCageGeo,
    hpBgGeo,
    hpFillGeo,
    sniperBeamGeo,
    allMaterials,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

export function createMutantHuman(
  id: number,
  variant: MutantVariantSpec,
  round: number,
  spawnX: number,
  spawnZ: number,
  isSoftwareGl: boolean,
  cache: MutantAssetCache
): MutantHumanInstance {
  const archetype = variant.archetype;
  const isCyberOrPlated = archetype === 'phantom' || variant.platedArmor;
  const isTatteredFeral = archetype === 'stalker' || archetype === 'spitter';
  const group = new THREE.Group();
  const lockStatic = (obj: THREE.Object3D) => {
    obj.matrixAutoUpdate = false;
    obj.updateMatrix();
  };

  const baseArchScale =
    archetype === 'brute'
      ? 1.35
      : archetype === 'spitter'
      ? 1.06
      : archetype === 'phantom'
      ? 1.08
      : 1.0;
  const scale = baseArchScale * variant.scaleMult;
  group.scale.setScalar(scale);
  group.position.set(spawnX, 0, spawnZ);

  const skinMat = variant.goldenApex
    ? cache.goldenSkinMat
    : cache.elementSkinMats[variant.element];
  const eyeMat = variant.goldenApex
    ? cache.goldenEyeMat
    : cache.elementEyeMats[variant.element];
  const legClothOrSkinMat = isTatteredFeral ? cache.ragTrouserMat : skinMat;
  const armorMat = cache.ragArmorMetalMat;
  const clawMat =
    archetype === 'phantom' || variant.strain === 'reaver'
      ? cache.phantomClawMat
      : cache.clawBoneMat;

  const skinMeshes: THREE.Mesh[] = [];
  const eyeMeshes: THREE.Mesh[] = [];

  // Grounded Contact Shadow Decal
  const csMesh = new THREE.Mesh(cache.csGeo, cache.csMat);
  csMesh.position.y = 0.03;
  group.add(csMesh);

  // Translucent Cryo Crystal Cage Overlay (hidden until frozen)
  const cryoCageMesh = new THREE.Mesh(cache.cryoCageGeo, cache.cryoIceMat);
  cryoCageMesh.visible = false;
  group.add(cryoCageMesh);

  // Articulated Hip Root
  const hipPivot = new THREE.Group();
  hipPivot.position.set(0, 1.24, 0);
  group.add(hipPivot);

  // Legs with sculpted thighs/calves, tattered trousers or metallic braces, and clawed feet
  const createLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * (archetype === 'brute' ? 0.28 : 0.23), 0, 0);
    hipPivot.add(legPivot);

    const thigh = new THREE.Mesh(
      isTatteredFeral ? cache.tatteredThighGeo : cache.thighGeo,
      legClothOrSkinMat
    );
    thigh.position.y = -0.3;
    if (!isTatteredFeral) skinMeshes.push(thigh);
    lockStatic(thigh);
    legPivot.add(thigh);

    if (isCyberOrPlated) {
      const thighBrace = new THREE.Mesh(cache.limbBraceGeo, armorMat);
      thighBrace.position.y = -0.28;
      thighBrace.scale.set(1.2, 0.9, 1.2);
      lockStatic(thighBrace);
      legPivot.add(thighBrace);
    }

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.6, 0);
    legPivot.add(kneePivot);

    const shin = new THREE.Mesh(cache.shinGeo, skinMat);
    shin.position.y = -0.28;
    lockStatic(shin);
    skinMeshes.push(shin);
    kneePivot.add(shin);

    if (isCyberOrPlated || archetype === 'brute') {
      const shinBrace = new THREE.Mesh(cache.shinBraceGeo, armorMat);
      shinBrace.position.y = -0.26;
      lockStatic(shinBrace);
      kneePivot.add(shinBrace);
    }

    const anklePivot = new THREE.Group();
    anklePivot.position.set(0, -0.56, 0);
    kneePivot.add(anklePivot);

    const foot = new THREE.Mesh(cache.footGeo, isCyberOrPlated ? armorMat : skinMat);
    foot.position.set(0, -0.02, -0.02);
    if (!isCyberOrPlated) skinMeshes.push(foot);
    lockStatic(foot);
    anklePivot.add(foot);

    return { legPivot, kneePivot, anklePivot };
  };

  const leftLeg = createLeg(-1);
  const rightLeg = createLeg(1);

  // Pelvis with tattered trousers or armored belt
  const pelvis = new THREE.Mesh(
    isTatteredFeral ? cache.tatteredPelvisGeo : cache.pelvisGeo,
    isTatteredFeral ? cache.ragTrouserMat : armorMat
  );
  pelvis.position.y = 0.02;
  lockStatic(pelvis);
  hipPivot.add(pelvis);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.14, 0);
  torsoPivot.rotation.x =
    archetype === 'brute' ? -0.22 : archetype === 'phantom' ? -0.26 : -0.18;
  hipPivot.add(torsoPivot);

  const torsoGeo =
    archetype === 'brute'
      ? cache.bruteTorsoGeo
      : archetype === 'spitter'
      ? cache.spitterTorsoGeo
      : cache.stalkerTorsoGeo;
  const torso = new THREE.Mesh(torsoGeo, skinMat);
  torso.castShadow = !isSoftwareGl;
  lockStatic(torso);
  skinMeshes.push(torso);
  torsoPivot.add(torso);

  if (!isCyberOrPlated) {
    const strap = new THREE.Mesh(cache.chestStrapGeo, cache.ragTrouserMat);
    lockStatic(strap);
    torsoPivot.add(strap);
  }

  // Brute/Tank Bone & Chitin Shoulder Growths
  if (archetype === 'brute') {
    for (const side of [-1, 1] as const) {
      const chitin = new THREE.Mesh(cache.chitinShoulderGeo, cache.clawBoneMat);
      chitin.position.set(side * 0.56, 0.78, 0);
      if (side < 0) chitin.scale.x = -1;
      lockStatic(chitin);
      torsoPivot.add(chitin);
    }
  }

  // Armored / Cyber Mutant: Bolted Gunmetal Chest Plate & Pauldrons
  if (isCyberOrPlated) {
    const cuirass = new THREE.Mesh(cache.cyberChestGeo, armorMat);
    lockStatic(cuirass);
    torsoPivot.add(cuirass);

    for (const side of [-1, 1] as const) {
      const pauldron = new THREE.Mesh(cache.cyberPauldronGeo, armorMat);
      pauldron.position.set(side * 0.54, 0.78, 0);
      if (side < 0) pauldron.scale.x = -1;
      lockStatic(pauldron);
      torsoPivot.add(pauldron);
    }
  }

  const dorsalFins: THREE.Mesh[] = [];
  if (archetype === 'phantom' || variant.doubleAction || variant.strain === 'reaver') {
    for (const side of [-1, 1] as const) {
      const fin = new THREE.Mesh(cache.finGeo, eyeMat);
      fin.position.set(side * 0.28, 0.76, 0.24);
      fin.rotation.set(-0.52, 0, -side * 0.34);
      eyeMeshes.push(fin);
      dorsalFins.push(fin);
      torsoPivot.add(fin);
    }
  }

  // Glowing Mutagenic Spine Pustules + Spitter Swollen Thoracic Bio-Sac
  const pustuleCount = variant.volatileBlast ? 6 : 4;
  for (let i = 0; i < pustuleCount; i++) {
    const pustule = new THREE.Mesh(cache.pustuleGeo, eyeMat);
    pustule.position.set(
      (i % 2 === 0 ? 1 : -1) * 0.14,
      0.24 + (i % 4) * 0.16,
      i >= 4 ? -0.3 : 0.29
    );
    pustule.scale.setScalar((variant.volatileBlast ? 1.15 : 0.78) + (i % 2) * 0.32);
    lockStatic(pustule);
    eyeMeshes.push(pustule);
    torsoPivot.add(pustule);
  }
  let chestSac: THREE.Mesh | null = null;
  if (archetype === 'spitter' || variant.volatileBlast) {
    chestSac = new THREE.Mesh(
      cache.thoracicSacGeo,
      archetype === 'spitter' ? cache.bioSacMat : eyeMat
    );
    chestSac.position.set(0, 0.54, -0.32);
    if (archetype !== 'spitter') eyeMeshes.push(chestSac);
    torsoPivot.add(chestSac);
  }

  // Detailed Mutant Cranium + Articulated Fang Jaw + Cyber Eye Implant / Cranial Bio-Sac
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.96, -0.08);
  headPivot.rotation.z = archetype === 'stalker' ? 0.12 : -0.08;
  torsoPivot.add(headPivot);

  const head = new THREE.Mesh(cache.headGeo, skinMat);
  lockStatic(head);
  skinMeshes.push(head);
  headPivot.add(head);

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.14, -0.02);
  headPivot.add(jawPivot);

  const jaw = new THREE.Mesh(cache.jawGeo, skinMat);
  jaw.position.set(0, -0.05, -0.04);
  jaw.rotation.x = 0.18;
  lockStatic(jaw);
  skinMeshes.push(jaw);
  jawPivot.add(jaw);

  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(cache.eyeGeo, eyeMat);
    eye.position.set(side * 0.11, 0.04, -0.24);
    lockStatic(eye);
    eyeMeshes.push(eye);
    headPivot.add(eye);
  }

  if (isCyberOrPlated) {
    const visor = new THREE.Mesh(cache.cyberVisorGeo, armorMat);
    lockStatic(visor);
    headPivot.add(visor);
  }

  let cranialSac: THREE.Mesh | null = null;
  if (archetype === 'spitter') {
    cranialSac = new THREE.Mesh(cache.cranialSacGeo, cache.bioSacMat);
    cranialSac.position.set(0.04, 0.19, 0.08);
    headPivot.add(cranialSac);
  }

  if (archetype === 'brute' || archetype === 'phantom' || variant.blinkOnHit || variant.enrageLowHp) {
    for (const side of [-1, 1] as const) {
      const horn = new THREE.Mesh(cache.hornGeo, clawMat);
      horn.position.set(side * 0.19, 0.24, -0.04);
      horn.rotation.set(0.35, 0, -side * 0.48);
      lockStatic(horn);
      headPivot.add(horn);
    }
  }

  // Sculpted Mutant Arms with anatomical musculature, metallic braces, & curved claws
  const isBruteBody = archetype === 'brute';
  const isBladeBody = archetype === 'phantom' || variant.strain === 'reaver';
  const selectedUpperGeo = isBruteBody ? cache.bruteUpperArmGeo : cache.upperArmGeo;
  const selectedForeGeo = isBruteBody
    ? cache.bruteForeArmGeo
    : isBladeBody
    ? cache.phantomForeArmGeo
    : cache.foreArmClawGeo;

  const createMutantArm = (side: -1 | 1, mutatedBig: boolean) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * (isBruteBody ? 0.64 : 0.54), 0.74, 0);
    if (mutatedBig && !isBruteBody) armPivot.scale.set(1.18, 1.12, 1.18);
    torsoPivot.add(armPivot);

    const upper = new THREE.Mesh(selectedUpperGeo, skinMat);
    upper.position.y = -0.24;
    lockStatic(upper);
    skinMeshes.push(upper);
    armPivot.add(upper);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.48, 0);
    armPivot.add(elbowPivot);

    const fore = new THREE.Mesh(
      selectedForeGeo,
      isBladeBody ? clawMat : skinMat
    );
    lockStatic(fore);
    if (!isBladeBody) skinMeshes.push(fore);
    elbowPivot.add(fore);

    if (isCyberOrPlated) {
      const brace = new THREE.Mesh(cache.limbBraceGeo, armorMat);
      brace.position.set(0, -0.14, -0.16);
      brace.rotation.x = 0.74;
      lockStatic(brace);
      elbowPivot.add(brace);
    }

    return { armPivot, elbowPivot };
  };

  const leftArm = createMutantArm(
    -1,
    archetype === 'brute' || archetype === 'phantom' || variant.doubleAction
  );
  const rightArm = createMutantArm(1, true);

  // Floating 3D Overhead Health Bar (hidden until damaged)
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.set(0, 2.95, 0);
  hpBarGroup.visible = false;
  group.add(hpBarGroup);

  const hpBgMesh = new THREE.Mesh(cache.hpBgGeo, cache.hpBgMat);
  lockStatic(hpBgMesh);
  hpBarGroup.add(hpBgMesh);

  const hpFillMesh = new THREE.Mesh(cache.hpFillGeo, cache.elementHpMats[variant.element]);
  hpFillMesh.position.z = 0.01;
  hpBarGroup.add(hpFillMesh);

  // Round-scaled + Variant-multiplied HP, speed, damage, attack rate
  const roundIdx = Math.max(0, round - 1);
  const baseHp =
    archetype === 'brute'
      ? 112 + roundIdx * 40
      : archetype === 'phantom'
      ? 68 + roundIdx * 24
      : archetype === 'spitter'
      ? 54 + roundIdx * 18
      : 46 + roundIdx * 16;
  const maxHp = Math.round(baseHp * variant.hpMult);
  const baseSpeed =
    (archetype === 'brute'
      ? 7.2
      : archetype === 'phantom'
      ? 11.4
      : archetype === 'spitter'
      ? 7.8
      : 10.2) + Math.min(8.5, roundIdx * 0.72);
  const speed = baseSpeed * variant.speedMult;
  const baseDmg = archetype === 'brute' ? 26 : archetype === 'phantom' ? 22 : 17;
  const damage = Math.round(baseDmg * variant.dmgMult);
  const attackCooldown = Math.max(0.85, (2.4 - roundIdx * 0.13) / (variant.doubleAction ? 1.15 : 1));

  let sniperLine: THREE.Mesh | null = null;
  if (variant.sniperSight) {
    sniperLine = new THREE.Mesh(cache.sniperBeamGeo, cache.sniperLaserMat);
    sniperLine.position.set(0, 1.9, 0);
    sniperLine.visible = false;
    group.add(sniperLine);
  }

  return {
    id,
    variantId: variant.id,
    variantName: variant.name,
    strain: variant.strain,
    affix: variant.affix,
    element: variant.element,
    archetype,
    volatileBlast: variant.volatileBlast,
    blinkOnHit: variant.blinkOnHit,
    blinkCooldown: 0,
    enrageLowHp: variant.enrageLowHp,
    enragedActive: false,
    doubleAction: variant.doubleAction,
    platedArmor: variant.platedArmor,
    reaverPounce: variant.reaverPounce,
    splitter: variant.splitter,
    sniperSight: variant.sniperSight,
    bufferAura: variant.bufferAura,
    wallCharger: variant.wallCharger,
    goldenApex: variant.goldenApex,
    isHatchling: false,
    sniperCharge: 0,
    sniperMaxCharge: 1.35,
    sniperLine,
    stunTimer: 0,
    buffedByAura: false,
    kbResist: variant.kbResist,
    cryoTimer: 0,
    shockTimer: 0,
    wasCryoFrozen: false,
    airY: 0,
    airVy: 0,
    group,
    hipPivot,
    torsoPivot,
    headPivot,
    jawPivot,
    leftArmPivot: leftArm.armPivot,
    rightArmPivot: rightArm.armPivot,
    leftElbowPivot: leftArm.elbowPivot,
    rightElbowPivot: rightArm.elbowPivot,
    leftLegPivot: leftLeg.legPivot,
    rightLegPivot: rightLeg.legPivot,
    leftKneePivot: leftLeg.kneePivot,
    rightKneePivot: rightLeg.kneePivot,
    leftAnklePivot: leftLeg.anklePivot,
    rightAnklePivot: rightLeg.anklePivot,
    chestSac,
    cranialSac,
    cryoCageMesh,
    dorsalFins,
    csMesh,
    hpBarGroup,
    hpFillMesh,
    skinMeshes,
    eyeMeshes,
    visualState: variant.goldenApex ? 'golden' : 'base',
    isLowHpBar: false,
    cache,
    baseScale: scale,
    spawnTimer: 0.48,
    staggerPitch: 0,
    hitYawImpulse: 0,
    hitRollImpulse: 0,
    hitHeadPitch: 0,
    jawOpen: 0,
    facingAngle: 0,
    leanRoll: 0,
    spitWindup: 0,
    attackAnimTimer: 0,
    attackKind: 0,
    attackAlternator: 1,
    deathTimer: 0,
    deathDirX: 0,
    deathDirZ: 1,
    deathSpin: 0,
    x: spawnX,
    y: 0,
    z: spawnZ,
    kbX: 0,
    kbZ: 0,
    radius: (archetype === 'brute' ? 1.18 : 0.86) * variant.scaleMult,
    height: 2.6 * scale,
    headY: 1.98 * scale,
    hp: maxHp,
    maxHp,
    speed,
    damage,
    attackCooldown,
    attackTimer: 0.7 + Math.random() * 1.1,
    dashTimer: 1.6 + Math.random() * 1.4,
    dashWindup: 0,
    dashVx: 0,
    dashVz: 0,
    walkPhase: Math.random() * Math.PI * 2,
    hitFlash: 0,
    poisonTicksLeft: 0,
    poisonTimer: 0,
    dead: false,
    dispose: () => {},
  };
}

export function createBossEntity(
  bossTier: number,
  biome: BiomeConfig,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): BossEntityInstance {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  const bossTitles = [
    { name: 'THE MEAT-GRINDER', title: 'Industrial Bio-Behemoth', modifierTag: 'CLEAVER BARRAGE', accent: 0xf43f5e },
    { name: 'THE VOLT-MUTANT', title: 'Overcharged Prism Warden', modifierTag: 'ARC SWEEP', accent: 0x38bdf8 },
    { name: 'THE CRYO-COLOSSUS', title: 'Glacial Hive Matron', modifierTag: 'FROST NOVA', accent: 0x7dd3fc },
    { name: 'THE PLAGUE LORD', title: 'Corrosive Blitz Tyrant', modifierTag: 'TOXIC MIASMA', accent: 0x4ade80 },
    { name: 'THE APEX PIG-HUNTER', title: 'Omega Amalgam Nemesis', modifierTag: 'OMEGA ANNIHILATION', accent: 0xf97316 },
  ];
  const info = bossTitles[(bossTier - 1) % bossTitles.length];
  const maxHp = 1150 + (bossTier - 1) * 620;
  const maxStagger = 185 + (bossTier - 1) * 60;

  const bossScale = Math.min(1.12, 1.0 + (bossTier - 1) * 0.03);
  const bodyRoot = new THREE.Group();
  bodyRoot.scale.setScalar(bossScale);
  group.add(bodyRoot);

  const procTex = createMutantProceduralTextures();
  track(procTex.skinAlbedo);
  track(procTex.skinVeinEmissive);
  track(procTex.armorAlbedo);
  track(procTex.armorRoughness);

  const skinMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x5c4f4d,
      map: procTex.skinAlbedo,
      emissive: 0xe11d48,
      emissiveMap: procTex.skinVeinEmissive,
      emissiveIntensity: 0.72,
      roughness: 0.44,
      metalness: 0.08,
    })
  );
  const armorMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b4758,
      map: procTex.armorAlbedo,
      roughnessMap: procTex.armorRoughness,
      emissive: biome.accentHex,
      emissiveIntensity: 0.08,
      roughness: 0.28,
      metalness: 0.86,
    })
  );
  const darkMetalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e2530,
      map: procTex.armorAlbedo,
      roughness: 0.42,
      metalness: 0.78,
    })
  );
  const goldTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x78350f,
      emissiveIntensity: 0.25,
      roughness: 0.24,
      metalness: 0.9,
    })
  );
  const coreMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffedd5,
      emissive: 0xf97316,
      emissiveIntensity: 2.6,
      roughness: 0.14,
      metalness: 0.12,
    })
  );
  const weakPointMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf43f5e,
      emissiveIntensity: 2.4,
      roughness: 0.15,
    })
  );
  const visorMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xff1e42,
      emissiveIntensity: 3.2,
      roughness: 0.1,
    })
  );
  const weaponHeatMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfdba74,
      emissive: 0xea580c,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    })
  );
  const shieldMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.38,
      wireframe: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const sweepBeamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.84,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  // Grounded Contact Shadow & Danger Zone Floor Ring
  const csGeo = track(new THREE.PlaneGeometry(9.6, 9.6));
  csGeo.rotateX(-Math.PI / 2);
  const csMat = track(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    })
  );
  const csMesh = new THREE.Mesh(csGeo, csMat);
  csMesh.position.y = 0.04;
  bodyRoot.add(csMesh);

  const auraGeo = track(new THREE.RingGeometry(4.4, 5.0, 48));
  auraGeo.rotateX(-Math.PI / 2);
  const auraMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    })
  );
  const auraRing = new THREE.Mesh(auraGeo, auraMat);
  auraRing.position.y = 0.06;
  group.add(auraRing);

  // Phase Shield Cage + Halo Sprite + Sweep Laser Beam
  const shieldGeo = track(new THREE.IcosahedronGeometry(5.6, 1));
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
  shieldMesh.position.y = 4.5;
  shieldMesh.visible = false;
  group.add(shieldMesh);

  const bossHaloMat = track(
    new THREE.SpriteMaterial({
      map: textures.haloSprite,
      color: 0xf97316,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const bossHalo = new THREE.Sprite(bossHaloMat);
  bossHalo.position.y = 4.8;
  bossHalo.scale.set(11, 11, 1);
  group.add(bossHalo);

  const sweepBeamGeo = track(new THREE.CylinderGeometry(0.36, 0.36, 115, 10));
  sweepBeamGeo.rotateX(Math.PI / 2);
  sweepBeamGeo.translate(0, 0, 57.5);
  const sweepBeamMesh = new THREE.Mesh(sweepBeamGeo, sweepBeamMat);
  sweepBeamMesh.position.y = 2.2;
  sweepBeamMesh.visible = false;
  group.add(sweepBeamMesh);

  // --- Articulated Boss Lower Body (Legs grounded flush at y = 0) ---
  const hipPivot = new THREE.Group();
  hipPivot.position.set(0, 3.05, 0);
  bodyRoot.add(hipPivot);

  const pelvisGeo = track(
    mergeParts([
      createLatheLimb(
        [
          [0.65, -0.35],
          [1.05, 0.0],
          [0.95, 0.38],
        ],
        12
      ),
      (() => {
        const groinPlate = createBeveledPlateGeo(
          [
            [-0.45, -0.45],
            [0.45, -0.45],
            [0.6, 0.25],
            [-0.6, 0.25],
          ],
          0.3,
          0.05,
          0.05
        );
        groinPlate.translate(0, -0.08, 0.72);
        return groinPlate;
      })(),
      (() => {
        const belt = new THREE.TorusGeometry(1.02, 0.14, 8, 16);
        belt.rotateX(Math.PI / 2);
        belt.scale(1.08, 0.82, 1);
        belt.translate(0, 0.24, 0);
        return belt;
      })(),
    ])
  );
  const pelvisMesh = new THREE.Mesh(pelvisGeo, armorMat);
  pelvisMesh.castShadow = !isSoftwareGl;
  hipPivot.add(pelvisMesh);

  const bossThighGeo = track(
    createLatheLimb(
      [
        [0.34, -0.75],
        [0.48, -0.15],
        [0.54, 0.35],
        [0.4, 0.75],
      ],
      10
    )
  );
  const bossThighArmorGeo = track(
    mergeParts([
      (() => {
        const cuisse = createBeveledPlateGeo(
          [
            [-0.36, -0.58],
            [0.36, -0.58],
            [0.44, 0.52],
            [-0.44, 0.52],
          ],
          0.24,
          0.04,
          0.04
        );
        cuisse.translate(0, 0, 0.28);
        return cuisse;
      })(),
      (() => {
        const rod = new THREE.CylinderGeometry(0.08, 0.08, 1.15, 8);
        rod.translate(0, 0, -0.34);
        return rod;
      })(),
    ])
  );
  const bossShinGeo = track(
    createLatheLimb(
      [
        [0.24, -0.68],
        [0.32, -0.2],
        [0.42, 0.28],
        [0.34, 0.68],
      ],
      10
    )
  );
  const bossBootGeo = track(
    mergeParts([
      (() => {
        const greave = createBeveledPlateGeo(
          [
            [-0.34, -0.55],
            [0.34, -0.55],
            [0.42, 0.55],
            [-0.42, 0.55],
          ],
          0.26,
          0.04,
          0.04
        );
        greave.translate(0, 0.66, 0.22);
        return greave;
      })(),
      (() => {
        const stomp = createBeveledPlateGeo(
          [
            [-0.42, -0.45],
            [0.42, -0.45],
            [0.36, 0.55],
            [-0.36, 0.55],
          ],
          0.32,
          0.05,
          0.05
        );
        stomp.rotateX(Math.PI / 2);
        stomp.translate(0, 0.14, 0.22);
        return stomp;
      })(),
      ...([-0.24, 0, 0.24].map((tx) => {
        const claw = new THREE.ConeGeometry(0.075, 0.38, 5);
        claw.rotateX(Math.PI * 0.46);
        claw.translate(tx, 0.12, 0.82);
        return claw;
      })),
    ])
  );

  const buildBossLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.88, -0.05, 0);
    hipPivot.add(legPivot);

    const thighSkin = new THREE.Mesh(bossThighGeo, skinMat);
    thighSkin.position.y = -0.72;
    thighSkin.castShadow = !isSoftwareGl;
    legPivot.add(thighSkin);

    const thighArmor = new THREE.Mesh(bossThighArmorGeo, armorMat);
    thighArmor.position.y = -0.72;
    legPivot.add(thighArmor);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -1.48, 0);
    legPivot.add(kneePivot);

    const shinSkin = new THREE.Mesh(bossShinGeo, skinMat);
    shinSkin.position.y = -0.68;
    shinSkin.castShadow = !isSoftwareGl;
    kneePivot.add(shinSkin);

    const greaveBoot = new THREE.Mesh(bossBootGeo, darkMetalMat);
    greaveBoot.position.y = -1.48;
    greaveBoot.castShadow = !isSoftwareGl;
    kneePivot.add(greaveBoot);

    return { legPivot, kneePivot };
  };

  const leftLeg = buildBossLeg(-1);
  const rightLeg = buildBossLeg(1);

  // --- Articulated Boss Upper Torso + Exposed Bio-Core + Dorsal Reactors ---
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.36, 0);
  hipPivot.add(torsoPivot);

  const bossTorsoFleshGeo = track(
    mergeParts([
      (() => {
        const chest = createLatheLimb(
          [
            [0.85, 0.0],
            [0.98, 0.55],
            [1.48, 1.55],
            [1.42, 2.25],
            [0.72, 2.65],
          ],
          14
        );
        chest.scale(1.25, 1, 0.85);
        return chest;
      })(),
      ...([-1, 1].map((s) => {
        const trap = new THREE.SphereGeometry(0.68, 10, 8);
        trap.scale(1.25, 0.85, 0.95);
        trap.translate(s * 0.78, 2.18, 0.04);
        return trap;
      })),
    ])
  );
  const torsoFlesh = new THREE.Mesh(bossTorsoFleshGeo, skinMat);
  torsoFlesh.castShadow = !isSoftwareGl;
  torsoPivot.add(torsoFlesh);

  // Heavy Beveled Gunmetal Chest Cuirass Framing the Bio-Core
  const bossCuirassGeo = track(
    mergeParts([
      ...([-1, 1].map((s) => {
        const sidePlate = createBeveledPlateGeo(
          [
            [0, -0.75],
            [0.82, -0.65],
            [0.96, 0.38],
            [0.58, 0.78],
            [0.08, 0.42],
          ],
          0.32,
          0.05,
          0.05
        );
        sidePlate.translate(s * 0.84, 1.38, 0.86);
        if (s < 0) sidePlate.scale(-1, 1, 1);
        return sidePlate;
      })),
      (() => {
        const collar = createBeveledPlateGeo(
          [
            [-0.95, -0.22],
            [0.95, -0.22],
            [1.18, 0.28],
            [-1.18, 0.28],
          ],
          0.45,
          0.06,
          0.06
        );
        collar.translate(0, 2.24, 0.32);
        return collar;
      })(),
      (() => {
        const backPack = createBeveledPlateGeo(
          [
            [-0.92, -0.85],
            [0.92, -0.85],
            [1.12, 0.78],
            [-1.12, 0.78],
          ],
          0.52,
          0.07,
          0.07
        );
        backPack.translate(0, 1.48, -0.92);
        return backPack;
      })(),
    ])
  );
  const cuirassMesh = new THREE.Mesh(bossCuirassGeo, armorMat);
  cuirassMesh.castShadow = !isSoftwareGl;
  torsoPivot.add(cuirassMesh);

  // Exposed Pulsing Red-Orange Bio-Core Reactor + Glowing Power Conduits
  const coreGeo = track(new THREE.IcosahedronGeometry(0.66, 2));
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.position.set(0, 1.42, 0.96);
  torsoPivot.add(coreMesh);

  const coreRingGeo = track(new THREE.TorusGeometry(0.76, 0.11, 8, 20));
  const coreRing = new THREE.Mesh(coreRingGeo, darkMetalMat);
  coreRing.position.set(0, 1.42, 0.92);
  torsoPivot.add(coreRing);

  // Power cables feeding reactor + dorsal exhaust vents
  const conduitCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.62, 1.35, 0.95),
    new THREE.Vector3(-1.35, 1.65, 0.35),
    new THREE.Vector3(-0.95, 1.95, -0.92),
  ]);
  const conduitCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.62, 1.35, 0.95),
    new THREE.Vector3(1.38, 1.65, 0.35),
    new THREE.Vector3(1.02, 1.95, -0.92),
  ]);
  torsoPivot.add(new THREE.Mesh(track(new THREE.TubeGeometry(conduitCurveL, 12, 0.08, 6, false)), weaponHeatMat));
  torsoPivot.add(new THREE.Mesh(track(new THREE.TubeGeometry(conduitCurveR, 12, 0.08, 6, false)), weaponHeatMat));

  const dorsalExhausts: THREE.Mesh[] = [];
  const exhaustGeo = track(new THREE.CylinderGeometry(0.16, 0.24, 0.78, 8));
  for (const s of [-1, 1] as const) {
    const stack = new THREE.Mesh(exhaustGeo, darkMetalMat);
    stack.position.set(s * 0.62, 2.48, -0.98);
    stack.rotation.set(-0.28, 0, -s * 0.18);
    torsoPivot.add(stack);

    const glowTip = new THREE.Mesh(track(new THREE.SphereGeometry(0.15, 8, 6)), weaponHeatMat);
    glowTip.position.set(s * 0.68, 2.84, -1.08);
    torsoPivot.add(glowTip);
    dorsalExhausts.push(glowTip);
  }

  // --- Cybernetic Helmet / Visor + Scarred Jaw ---
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 2.65, 0.35);
  torsoPivot.add(headPivot);

  const bossHeadGeo = track(
    mergeParts([
      (() => {
        const cranium = new THREE.SphereGeometry(0.52, 12, 10);
        cranium.scale(0.95, 1.05, 1.12);
        return cranium;
      })(),
      (() => {
        const jaw = createBeveledPlateGeo(
          [
            [-0.3, -0.18],
            [0.3, -0.18],
            [0.38, 0.12],
            [-0.38, 0.12],
          ],
          0.42,
          0.04,
          0.04
        );
        jaw.translate(0, -0.26, 0.18);
        return jaw;
      })(),
    ])
  );
  headPivot.add(new THREE.Mesh(bossHeadGeo, skinMat));

  const helmetGeo = track(
    mergeParts([
      (() => {
        const dome = createBeveledPlateGeo(
          [
            [-0.48, -0.15],
            [0.48, -0.15],
            [0.54, 0.35],
            [0.24, 0.56],
            [-0.24, 0.56],
            [-0.54, 0.35],
          ],
          0.86,
          0.06,
          0.06
        );
        dome.translate(0, 0.16, 0.04);
        return dome;
      })(),
      ...([-1, 1].map((s) => {
        const horn = new THREE.ConeGeometry(0.12, 0.72, 6);
        horn.rotateX(0.32);
        horn.rotateZ(-s * 0.42);
        horn.translate(s * 0.46, 0.56, -0.05);
        return horn;
      })),
    ])
  );
  const helmetMesh = new THREE.Mesh(helmetGeo, armorMat);
  helmetMesh.castShadow = !isSoftwareGl;
  headPivot.add(helmetMesh);

  // Glowing Red Optic Visor Slits
  const visorSlitGeo = track(
    mergeParts(
      [-1, 1].map((s) => {
        const slit = createBeveledPlateGeo(
          [
            [-0.16, -0.04],
            [0.16, -0.01],
            [0.14, 0.06],
            [-0.14, 0.04],
          ],
          0.06,
          0.01,
          0.01
        );
        slit.rotateZ(s * -0.16);
        slit.translate(s * 0.21, 0.08, 0.51);
        return slit;
      })
    )
  );
  headPivot.add(new THREE.Mesh(visorSlitGeo, visorMat));

  // --- Left Heavy Mutated Clawed Arm + Asymmetric Scarred Pauldron ---
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-1.72, 2.02, 0.05);
  torsoPivot.add(leftArmPivot);

  const leftPauldronGeo = track(
    mergeParts([
      (() => {
        const dome = new THREE.SphereGeometry(0.76, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
        dome.scale(1.15, 0.88, 1.2);
        dome.rotateZ(0.34);
        return dome;
      })(),
      (() => {
        const sp1 = new THREE.ConeGeometry(0.15, 0.78, 5);
        sp1.rotateZ(0.55);
        sp1.translate(-0.42, 0.48, 0.08);
        return sp1;
      })(),
      (() => {
        const sp2 = new THREE.ConeGeometry(0.12, 0.62, 5);
        sp2.rotateZ(0.85);
        sp2.translate(-0.62, 0.28, -0.18);
        return sp2;
      })(),
    ])
  );
  const leftPauldron = new THREE.Mesh(leftPauldronGeo, armorMat);
  leftPauldron.position.set(-0.08, 0.14, 0);
  leftPauldron.castShadow = !isSoftwareGl;
  leftArmPivot.add(leftPauldron);

  const bossUpperArmGeo = track(
    createLatheLimb(
      [
        [0.28, -0.58],
        [0.42, -0.05],
        [0.46, 0.28],
        [0.34, 0.58],
      ],
      10
    )
  );
  const lUpper = new THREE.Mesh(bossUpperArmGeo, skinMat);
  lUpper.position.y = -0.56;
  leftArmPivot.add(lUpper);

  const leftElbowPivot = new THREE.Group();
  leftElbowPivot.position.set(0, -1.14, 0);
  leftArmPivot.add(leftElbowPivot);

  const leftClawForeGeo = track(
    mergeParts([
      (() => {
        const fa = createLatheLimb(
          [
            [0.26, -0.58],
            [0.4, -0.05],
            [0.36, 0.36],
            [0.28, 0.58],
          ],
          10
        );
        fa.rotateX(-0.45);
        fa.translate(0, -0.45, 0.25);
        return fa;
      })(),
      (() => {
        const brace = createBeveledPlateGeo(
          [
            [-0.32, -0.42],
            [0.32, -0.42],
            [0.38, 0.42],
            [-0.38, 0.42],
          ],
          0.18,
          0.03,
          0.03
        );
        brace.rotateX(-0.45);
        brace.translate(0, -0.45, 0.48);
        return brace;
      })(),
      ...([-0.22, -0.07, 0.07, 0.22].map((cx) => {
        const talon = new THREE.ConeGeometry(0.065, 0.72, 5);
        talon.rotateX(Math.PI * 0.42);
        talon.translate(cx, -0.96, 0.74);
        return talon;
      })),
    ])
  );
  const lFore = new THREE.Mesh(leftClawForeGeo, darkMetalMat);
  lFore.castShadow = !isSoftwareGl;
  leftElbowPivot.add(lFore);

  // --- Right Arm: Asymmetric Heavy Pauldron + Signature Industrial Plasma/Laser Gauntlet ---
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(1.78, 2.02, 0.05);
  torsoPivot.add(rightArmPivot);

  const rightPauldronGeo = track(
    mergeParts([
      (() => {
        const block = createBeveledPlateGeo(
          [
            [-0.65, -0.45],
            [0.65, -0.45],
            [0.82, 0.35],
            [-0.55, 0.48],
          ],
          0.95,
          0.07,
          0.07
        );
        block.rotateZ(-0.18);
        return block;
      })(),
      (() => {
        const crest = new THREE.CylinderGeometry(0.18, 0.24, 0.7, 8);
        crest.rotateX(Math.PI / 2);
        crest.translate(0.18, 0.48, 0);
        return crest;
      })(),
    ])
  );
  const rightPauldron = new THREE.Mesh(rightPauldronGeo, armorMat);
  rightPauldron.position.set(0.12, 0.16, 0);
  rightPauldron.castShadow = !isSoftwareGl;
  rightArmPivot.add(rightPauldron);

  const rUpper = new THREE.Mesh(bossUpperArmGeo, skinMat);
  rUpper.position.y = -0.56;
  rightArmPivot.add(rUpper);

  const rightElbowPivot = new THREE.Group();
  rightElbowPivot.position.set(0, -1.14, 0);
  rightArmPivot.add(rightElbowPivot);

  const gauntletGeo = track(
    mergeParts([
      (() => {
        const housing = createBeveledPlateGeo(
          [
            [-0.44, -0.42],
            [0.44, -0.42],
            [0.52, 0.44],
            [-0.52, 0.44],
          ],
          1.75,
          0.06,
          0.06
        );
        housing.translate(0, -0.18, 0.72);
        return housing;
      })(),
      (() => {
        const barrel = new THREE.CylinderGeometry(0.24, 0.3, 1.35, 10);
        barrel.rotateX(Math.PI / 2);
        barrel.translate(0, -0.18, 1.52);
        return barrel;
      })(),
      (() => {
        const shroud = new THREE.TorusGeometry(0.32, 0.075, 8, 14);
        shroud.translate(0, -0.18, 2.08);
        return shroud;
      })(),
    ])
  );
  const gauntletMesh = new THREE.Mesh(gauntletGeo, darkMetalMat);
  gauntletMesh.castShadow = !isSoftwareGl;
  rightElbowPivot.add(gauntletMesh);

  // Glowing Orange-Red Thermal Vents + Plasma Coils + Muzzle Heat Core
  const ventsGeo = track(
    mergeParts([
      ...[0.38, 0.72, 1.06].map((vz) => {
        const vent = new THREE.CylinderGeometry(0.065, 0.065, 0.96, 6);
        vent.rotateZ(Math.PI / 2);
        vent.translate(0, 0.08, vz);
        return vent;
      }),
      (() => {
        const coil = new THREE.CylinderGeometry(0.14, 0.14, 1.1, 8);
        coil.rotateX(Math.PI / 2);
        coil.translate(0, -0.46, 0.95);
        return coil;
      })(),
    ])
  );
  rightElbowPivot.add(new THREE.Mesh(ventsGeo, weaponHeatMat));

  const weaponMuzzleMesh = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.28, 10, 8)),
    weaponHeatMat
  );
  weaponMuzzleMesh.position.set(0, -0.18, 2.2);
  rightElbowPivot.add(weaponMuzzleMesh);

  // Flexible cable linking right shoulder pack to plasma gauntlet
  const armCable = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 0.1, -0.35),
    new THREE.Vector3(0.65, -0.65, -0.25),
    new THREE.Vector3(0.28, -1.18, 0.25),
  ]);
  rightArmPivot.add(
    new THREE.Mesh(track(new THREE.TubeGeometry(armCable, 10, 0.075, 6, false)), goldTrimMat)
  );

  // --- Interactive Breakable Armor Plates & Weak-Point Bio-Nodes ---
  const weakPointNodes: THREE.Mesh[] = [];
  const breakablePlates: BossBreakablePlate[] = [];

  const wpGeo = track(new THREE.OctahedronGeometry(0.34, 1));
  const chestPlateGeo = track(
    createBeveledPlateGeo(
      [
        [-0.78, -0.58],
        [0.78, -0.58],
        [0.92, 0.42],
        [0, 0.68],
        [-0.92, 0.42],
      ],
      0.24,
      0.05,
      0.05
    )
  );
  const shoulderCapGeo = track(
    createBeveledPlateGeo(
      [
        [-0.52, -0.38],
        [0.52, -0.38],
        [0.64, 0.34],
        [-0.64, 0.34],
      ],
      0.22,
      0.04,
      0.04
    )
  );

  // Node 0 & Plate 0: Left Shoulder (breaks at 33% stagger)
  const lWeakNode = new THREE.Mesh(wpGeo, weakPointMat);
  lWeakNode.position.set(-0.22, 0.42, 0.35);
  leftArmPivot.add(lWeakNode);
  weakPointNodes.push(lWeakNode);

  const lBreakPlate = new THREE.Mesh(shoulderCapGeo, goldTrimMat);
  lBreakPlate.position.set(-0.28, 0.46, 0.46);
  lBreakPlate.rotation.set(-0.25, -0.35, 0.3);
  leftArmPivot.add(lBreakPlate);
  breakablePlates.push({
    mesh: lBreakPlate,
    threshold: 0.33,
    intact: true,
    basePos: lBreakPlate.position.clone(),
    baseRot: lBreakPlate.rotation.clone(),
  });

  // Node 1 & Plate 1: Right Shoulder (breaks at 66% stagger)
  const rWeakNode = new THREE.Mesh(wpGeo, weakPointMat);
  rWeakNode.position.set(0.24, 0.42, 0.38);
  rightArmPivot.add(rWeakNode);
  weakPointNodes.push(rWeakNode);

  const rBreakPlate = new THREE.Mesh(shoulderCapGeo, goldTrimMat);
  rBreakPlate.position.set(0.28, 0.46, 0.5);
  rBreakPlate.rotation.set(-0.25, 0.35, -0.22);
  rightArmPivot.add(rBreakPlate);
  breakablePlates.push({
    mesh: rBreakPlate,
    threshold: 0.66,
    intact: true,
    basePos: rBreakPlate.position.clone(),
    baseRot: rBreakPlate.rotation.clone(),
  });

  // Node 2 & Plate 2: Chest Bio-Core Cage (breaks at 96% / full Stagger)
  const chestWeakNode = new THREE.Mesh(wpGeo, weakPointMat);
  chestWeakNode.position.set(0, 1.42, 1.24);
  chestWeakNode.scale.setScalar(1.25);
  torsoPivot.add(chestWeakNode);
  weakPointNodes.push(chestWeakNode);

  const chestBreakPlate = new THREE.Mesh(chestPlateGeo, goldTrimMat);
  chestBreakPlate.position.set(0, 1.42, 1.38);
  torsoPivot.add(chestBreakPlate);
  breakablePlates.push({
    mesh: chestBreakPlate,
    threshold: 0.96,
    intact: true,
    basePos: chestBreakPlate.position.clone(),
    baseRot: chestBreakPlate.rotation.clone(),
  });

  return {
    group,
    tier: bossTier,
    name: info.name,
    title: info.title,
    modifierTag: info.modifierTag,
    x: 0,
    y: 0,
    z: -52,
    radius: 4.3,
    hp: maxHp,
    maxHp,
    stagger: 0,
    maxStagger,
    staggeredLeft: 0,
    poisonTicksLeft: 0,
    poisonTimer: 0,
    enraged: false,
    phase: 1,
    shieldTimer: 0,
    shieldMesh,
    sweepBeamMesh,
    sweepBeamMat,
    hitFlash: 0,
    hitRecoil: 0,
    attackKind: 'idle',
    attackWindup: 0,
    attackFollowThrough: 0,
    sweepTimer: 0,
    sweepAngle: 0,
    chargeVx: 0,
    chargeVz: 0,
    chargeTimer: 0,
    walkPhase: 0,
    hipPivot,
    torsoPivot,
    headPivot,
    leftArmPivot,
    rightArmPivot,
    leftElbowPivot,
    rightElbowPivot,
    leftLegPivot: leftLeg.legPivot,
    rightLegPivot: rightLeg.legPivot,
    leftKneePivot: leftLeg.kneePivot,
    rightKneePivot: rightLeg.kneePivot,
    coreMesh,
    coreMat,
    skinMat,
    armorMat,
    visorMat,
    weaponHeatMat,
    weakPointMat,
    weaponMuzzleMesh,
    dorsalExhausts,
    breakablePlates,
    weakPointNodes,
    bossHalo,
    auraRing,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

export function buildEcosystem(
  biome: BiomeConfig,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
  isBossArena = false
): BuiltEcosystem {
  const rng = createSeededRng(biome.seed);
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  // Enclosed Sector 09 Mega-Containment Chamber (~280x280 units, 20x floor area)
  const apothem = biome.arenaRadius; // 140
  const wallHeight = 42.0;
  const octCircumR = apothem / Math.cos(Math.PI / 8); // ~151.53
  const octWallWidth = 2 * apothem * Math.tan(Math.PI / 8); // ~115.98

  // Lightweight sealed sky cap for interface compatibility (hidden inside enclosed chamber)
  const skyGeo = track(new THREE.BoxGeometry(2, 2, 2));
  const skyMat = track(
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `void main() { gl_FragColor = vec4(0.04, 0.08, 0.11, 1.0); }`,
    })
  );
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.visible = false;
  root.add(skyMesh);

  // Shared Industrial PBR Materials (Dark Charcoal/Gunmetal for maximum mutant & VFX contrast)
  const gunmetalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x222a35,
      map: textures.sectorFloorAlbedo,
      normalMap: textures.sectorFloorNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: textures.sectorFloorRoughness,
      roughness: 0.62,
      metalness: 0.48,
      envMapIntensity: 0.55,
    })
  );
  const steelFrameMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2b3544,
      roughness: 0.42,
      metalness: 0.78,
      envMapIntensity: 0.6,
    })
  );
  const darkIronMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x161c24,
      roughness: 0.55,
      metalness: 0.68,
    })
  );
  const bulkheadMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x26303d,
      map: textures.bulkheadWallAlbedo,
      normalMap: textures.bulkheadWallNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughness: 0.58,
      metalness: 0.42,
    })
  );
  const hazardMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.hazardStripeAlbedo,
      roughness: 0.52,
      metalness: 0.22,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const cyanEmissiveMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: biome.accentHex,
      emissiveIntensity: 1.85,
      roughness: 0.2,
      metalness: 0.2,
    })
  );
  const amberEmissiveMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.65,
      roughness: 0.22,
      metalness: 0.2,
    })
  );
  const redEmergencyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfca5a5,
      emissive: 0xef4444,
      emissiveIntensity: 2.35,
      roughness: 0.18,
      metalness: 0.15,
    })
  );
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.58,
    })
  );
  const shadowPlaneGeo = track(new THREE.PlaneGeometry(1, 1));
  shadowPlaneGeo.rotateX(-Math.PI / 2);

  // =========================================================================
  // 1. 3-ZONE HIGH-CONTRAST INDUSTRIAL FLOOR (280x280 MEGA-CHAMBER)
  // =========================================================================
  // Zone 3 Base: Outer Perimeter Octagonal Deck (dark gunmetal charcoal)
  const outerDeckGeo = track(new THREE.CylinderGeometry(octCircumR + 2.5, octCircumR + 2.5, 0.3, 8));
  outerDeckGeo.rotateY(Math.PI / 8);
  const outerDeck = new THREE.Mesh(outerDeckGeo, gunmetalMat);
  outerDeck.position.y = -0.15;
  outerDeck.receiveShadow = !isSoftwareGl;
  outerDeck.matrixAutoUpdate = false;
  outerDeck.updateMatrix();
  root.add(outerDeck);

  // Zone 3 Border: Black-and-Yellow Diagonal Hazard Stripe Perimeter Trim
  const hazardBorderGeo = track(new THREE.RingGeometry(octCircumR - 7.5, octCircumR - 0.3, 8));
  hazardBorderGeo.rotateX(-Math.PI / 2);
  hazardBorderGeo.rotateY(Math.PI / 8);
  const hazardBorder = new THREE.Mesh(hazardBorderGeo, hazardMat);
  hazardBorder.position.y = 0.018;
  hazardBorder.receiveShadow = !isSoftwareGl;
  hazardBorder.matrixAutoUpdate = false;
  hazardBorder.updateMatrix();
  root.add(hazardBorder);

  // Zone 2: Mid-Ring Industrial Sector Rings & 24 Recessed Metal Floor Grates
  const midRingTrimGeo = track(new THREE.RingGeometry(82.0, 83.4, 64));
  midRingTrimGeo.rotateX(-Math.PI / 2);
  const midRingTrim = new THREE.Mesh(midRingTrimGeo, steelFrameMat);
  midRingTrim.position.y = 0.016;
  midRingTrim.matrixAutoUpdate = false;
  midRingTrim.updateMatrix();
  root.add(midRingTrim);

  const innerSectorTrimGeo = track(new THREE.RingGeometry(53.5, 54.4, 64));
  innerSectorTrimGeo.rotateX(-Math.PI / 2);
  const innerSectorTrim = new THREE.Mesh(innerSectorTrimGeo, steelFrameMat);
  innerSectorTrim.position.y = 0.016;
  innerSectorTrim.matrixAutoUpdate = false;
  innerSectorTrim.updateMatrix();
  root.add(innerSectorTrim);

  const grateMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.sectorGrateAlbedo,
      emissive: 0xffffff,
      emissiveMap: textures.sectorGrateEmissive,
      emissiveIntensity: 0.72,
      roughness: 0.45,
      metalness: 0.65,
    })
  );
  const grateGeo = track(new THREE.BoxGeometry(6.8, 0.04, 6.8));
  const grateFrameGeo = track(new THREE.BoxGeometry(7.4, 0.03, 7.4));
  const grateInst = new THREE.InstancedMesh(grateGeo, grateMat, 24);
  const grateFrameInst = new THREE.InstancedMesh(grateFrameGeo, darkIronMat, 24);
  const _dummy = new THREE.Object3D();
  let gi = 0;
  for (let g = 0; g < 8; g++) {
    const ang = (g / 8) * Math.PI * 2 + Math.PI / 8;
    const gr = 44.0;
    _dummy.position.set(Math.cos(ang) * gr, 0.02, Math.sin(ang) * gr);
    _dummy.rotation.set(0, -ang, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    grateInst.setMatrixAt(gi, _dummy.matrix);
    _dummy.position.y = 0.012;
    _dummy.updateMatrix();
    grateFrameInst.setMatrixAt(gi, _dummy.matrix);
    gi++;
  }
  for (let g = 0; g < 16; g++) {
    const ang = (g / 16) * Math.PI * 2 + Math.PI / 16;
    const gr = 74.0;
    _dummy.position.set(Math.cos(ang) * gr, 0.02, Math.sin(ang) * gr);
    _dummy.rotation.set(0, -ang, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    grateInst.setMatrixAt(gi, _dummy.matrix);
    _dummy.position.y = 0.012;
    _dummy.updateMatrix();
    grateFrameInst.setMatrixAt(gi, _dummy.matrix);
    gi++;
  }
  grateInst.instanceMatrix.needsUpdate = true;
  grateFrameInst.instanceMatrix.needsUpdate = true;
  grateInst.computeBoundingSphere();
  grateFrameInst.computeBoundingSphere();
  root.add(grateFrameInst, grateInst);

  // Zone 1: Central Circular Containment Platform + Glowing Cyan Energy Ring
  const centerPlatformGeo = track(new THREE.CylinderGeometry(28.0, 28.8, 0.08, 64));
  const centerPlatform = new THREE.Mesh(centerPlatformGeo, gunmetalMat);
  centerPlatform.position.y = 0.005;
  centerPlatform.receiveShadow = !isSoftwareGl;
  centerPlatform.matrixAutoUpdate = false;
  centerPlatform.updateMatrix();
  root.add(centerPlatform);

  const centerEnergyRingGeo = track(new THREE.RingGeometry(27.2, 28.3, 64));
  centerEnergyRingGeo.rotateX(-Math.PI / 2);
  const centerEnergyRingMat = track(
    new THREE.MeshBasicMaterial({
      color: biome.accentHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const centerEnergyRing = new THREE.Mesh(centerEnergyRingGeo, centerEnergyRingMat);
  centerEnergyRing.position.y = 0.046;
  centerEnergyRing.matrixAutoUpdate = false;
  centerEnergyRing.updateMatrix();
  root.add(centerEnergyRing);

  const innerCrossRingGeo = track(new THREE.RingGeometry(11.4, 12.1, 48));
  innerCrossRingGeo.rotateX(-Math.PI / 2);
  const innerCrossRing = new THREE.Mesh(innerCrossRingGeo, steelFrameMat);
  innerCrossRing.position.y = 0.042;
  innerCrossRing.matrixAutoUpdate = false;
  innerCrossRing.updateMatrix();
  root.add(innerCrossRing);

  // =========================================================================
  // 2. ENCLOSED BULKHEAD WALLS, SEALED CEILING & STEEL I-BEAM TRUSSES
  // =========================================================================
  const wallGeo = track(new THREE.BoxGeometry(octWallWidth + 3.0, wallHeight, 3.2));
  const dadoGeo = track(new THREE.BoxGeometry(octWallWidth + 2.4, 4.2, 3.8));
  const wallInst = new THREE.InstancedMesh(wallGeo, bulkheadMat, 8);
  const dadoInst = new THREE.InstancedMesh(dadoGeo, darkIronMat, 8);
  for (let w = 0; w < 8; w++) {
    const a = (w / 8) * Math.PI * 2;
    const dist = apothem + 1.6;
    _dummy.position.set(Math.cos(a) * dist, wallHeight * 0.5, Math.sin(a) * dist);
    _dummy.rotation.set(0, -a + Math.PI / 2, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    wallInst.setMatrixAt(w, _dummy.matrix);

    _dummy.position.set(Math.cos(a) * (apothem + 1.4), 2.1, Math.sin(a) * (apothem + 1.4));
    _dummy.updateMatrix();
    dadoInst.setMatrixAt(w, _dummy.matrix);
  }
  wallInst.instanceMatrix.needsUpdate = true;
  dadoInst.instanceMatrix.needsUpdate = true;
  wallInst.computeBoundingSphere();
  dadoInst.computeBoundingSphere();
  root.add(wallInst, dadoInst);

  // Structural Vertical Wall Buttresses (48 instanced ribs around chamber perimeter)
  const buttressGeo = track(new THREE.BoxGeometry(2.4, wallHeight, 2.8));
  const buttressInst = new THREE.InstancedMesh(buttressGeo, steelFrameMat, 48);
  for (let b = 0; b < 48; b++) {
    const faceIdx = Math.floor(b / 6);
    const localIdx = b % 6;
    const a = (faceIdx / 8) * Math.PI * 2;
    const nx = Math.cos(a);
    const nz = Math.sin(a);
    const tx = -nz;
    const tz = nx;
    const offset = (localIdx - 2.5) * 19.2;
    _dummy.position.set(
      nx * (apothem - 0.2) + tx * offset,
      wallHeight * 0.5,
      nz * (apothem - 0.2) + tz * offset
    );
    _dummy.rotation.set(0, -a + Math.PI / 2, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    buttressInst.setMatrixAt(b, _dummy.matrix);
  }
  buttressInst.instanceMatrix.needsUpdate = true;
  buttressInst.computeBoundingSphere();
  root.add(buttressInst);

  // Sealed Overhead Steel Ceiling Deck + 22 Steel I-Beam Grid + 4 Ventilation Ducts
  const ceilingDeckGeo = track(new THREE.CylinderGeometry(octCircumR + 4.5, octCircumR + 4.5, 1.4, 8));
  ceilingDeckGeo.rotateY(Math.PI / 8);
  const ceilingDeck = new THREE.Mesh(ceilingDeckGeo, darkIronMat);
  ceilingDeck.position.y = wallHeight + 0.5;
  ceilingDeck.matrixAutoUpdate = false;
  ceilingDeck.updateMatrix();
  root.add(ceilingDeck);

  const iBeamSpan = apothem * 2.08;
  const beamGeo = track(new THREE.BoxGeometry(iBeamSpan, 2.2, 1.8));
  const beamInst = new THREE.InstancedMesh(beamGeo, steelFrameMat, 22);
  let bi = 0;
  for (let i = -5; i <= 5; i++) {
    _dummy.position.set(0, wallHeight - 1.1, i * 24.0);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    beamInst.setMatrixAt(bi++, _dummy.matrix);
  }
  for (let i = -5; i <= 5; i++) {
    _dummy.position.set(i * 24.0, wallHeight - 1.5, 0);
    _dummy.rotation.set(0, Math.PI / 2, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    beamInst.setMatrixAt(bi++, _dummy.matrix);
  }
  beamInst.instanceMatrix.needsUpdate = true;
  beamInst.computeBoundingSphere();
  root.add(beamInst);

  // Overhead Ventilation Ducts
  const ductGeo = track(new THREE.BoxGeometry(5.2, 3.4, 240));
  [-78, -36, 36, 78].forEach((dx) => {
    const duct = new THREE.Mesh(ductGeo, steelFrameMat);
    duct.position.set(dx, wallHeight - 3.6, 0);
    duct.matrixAutoUpdate = false;
    duct.updateMatrix();
    root.add(duct);
  });

  // 9 Hanging Overhead Spotlight Fixtures + Volumetric Spotlight Cones (godRays)
  const godRays: THREE.Mesh[] = [];
  const fixtureGeo = track(new THREE.CylinderGeometry(2.2, 3.0, 2.0, 12));
  const lensGeo = track(new THREE.CylinderGeometry(2.5, 2.5, 0.25, 16));
  const lensMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
    })
  );
  const rayGeo = track(new THREE.ConeGeometry(21.0, 39.5, 18, 1, true));
  const rayMat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(0xcffafe) },
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float fresnel = pow(abs(dot(vNormal, viewDir)), 1.9);
          float verticalFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.1, vUv.y);
          float shimmer = 0.88 + 0.12 * sin(uTime * 0.9 + vUv.x * 8.0);
          float alpha = fresnel * verticalFade * 0.052 * shimmer;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    })
  );

  const spotCoords: [number, number][] = [
    [0, 0],
    [46, 0],
    [-46, 0],
    [0, 46],
    [0, -46],
    [76, 76],
    [-76, 76],
    [76, -76],
    [-76, -76],
  ];
  for (let s = 0; s < spotCoords.length; s++) {
    const [sx, sz] = spotCoords[s];
    const fixture = new THREE.Mesh(fixtureGeo, darkIronMat);
    fixture.position.set(sx, wallHeight - 2.4, sz);
    fixture.matrixAutoUpdate = false;
    fixture.updateMatrix();
    const lens = new THREE.Mesh(lensGeo, lensMat);
    lens.position.set(sx, wallHeight - 3.4, sz);
    lens.matrixAutoUpdate = false;
    lens.updateMatrix();
    const cone = new THREE.Mesh(rayGeo, rayMat);
    cone.position.set(sx, wallHeight - 22.8, sz);
    root.add(fixture, lens, cone);
    godRays.push(cone);
  }

  // =========================================================================
  // 3. 4 MASSIVE HEAVY SEALED STEEL BLAST DOORS (N/S/E/W)
  // =========================================================================
  const doorBeacons: THREE.Mesh[] = [];
  const doorFrameGeo = track(new THREE.BoxGeometry(22.0, 19.0, 2.6));
  const doorLeafGeo = track(new THREE.BoxGeometry(9.4, 16.8, 1.4));
  const doorStripGeo = track(new THREE.BoxGeometry(0.65, 16.4, 0.6));
  const doorHeaderStripGeo = track(new THREE.BoxGeometry(20.0, 0.85, 0.7));
  const beaconDomeGeo = track(new THREE.SphereGeometry(0.95, 10, 8));
  const beaconHaloMat = track(
    new THREE.SpriteMaterial({
      map: textures.haloSprite,
      color: 0xef4444,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  for (let d = 0; d < 4; d++) {
    const ang = (d / 4) * Math.PI * 2;
    const doorGrp = new THREE.Group();
    doorGrp.position.set(Math.cos(ang) * (apothem - 0.3), 0, Math.sin(ang) * (apothem - 0.3));
    doorGrp.rotation.y = -ang + Math.PI / 2;

    const frame = new THREE.Mesh(doorFrameGeo, darkIronMat);
    frame.position.y = 9.5;
    const leftLeaf = new THREE.Mesh(doorLeafGeo, steelFrameMat);
    leftLeaf.position.set(-4.85, 8.4, 0.3);
    const rightLeaf = new THREE.Mesh(doorLeafGeo, steelFrameMat);
    rightLeaf.position.set(4.85, 8.4, 0.3);

    const leftStrip = new THREE.Mesh(doorStripGeo, redEmergencyMat);
    leftStrip.position.set(-10.0, 8.4, 1.15);
    const rightStrip = new THREE.Mesh(doorStripGeo, redEmergencyMat);
    rightStrip.position.set(10.0, 8.4, 1.15);
    const topStrip = new THREE.Mesh(doorHeaderStripGeo, amberEmissiveMat);
    topStrip.position.set(0, 17.6, 1.15);

    const beacon = new THREE.Mesh(beaconDomeGeo, redEmergencyMat);
    beacon.position.set(0, 20.1, 1.3);
    const bHalo = new THREE.Sprite(beaconHaloMat);
    bHalo.position.set(0, 20.1, 1.5);
    bHalo.scale.set(10.5, 10.5, 1);

    doorGrp.add(frame, leftLeaf, rightLeaf, leftStrip, rightStrip, topStrip, beacon, bHalo);
    root.add(doorGrp);
    doorBeacons.push(beacon);
  }

  // 2 Crimson Emergency PointLights (N & S doors) for floor reflection
  const doorRedLightN = new THREE.PointLight(0xef4444, 2.6, 75, 1.4);
  doorRedLightN.position.set(0, 16.0, -(apothem - 9.0));
  const doorRedLightS = new THREE.PointLight(0xef4444, 2.6, 75, 1.4);
  doorRedLightS.position.set(0, 16.0, apothem - 9.0);
  root.add(doorRedLightN, doorRedLightS);

  // =========================================================================
  // 4. 24 PERIMETER BIO-CONTAINMENT GLASS VATS + SUSPENDED MUTANTS + BUBBLES
  // =========================================================================
  const vatSilhouettes: THREE.Object3D[] = [];
  const vatBaseGeo = track(new THREE.CylinderGeometry(3.0, 3.4, 2.0, 16));
  const vatCapGeo = track(new THREE.CylinderGeometry(3.3, 3.0, 1.8, 16));
  const vatLiquidGeo = track(new THREE.CylinderGeometry(2.3, 2.3, 13.0, 16));
  const vatGlassGeo = track(new THREE.CylinderGeometry(2.6, 2.6, 13.4, 18, 1, true));
  const vatStrutGeo = track(new THREE.BoxGeometry(0.28, 13.8, 0.28));
  const silTorsoGeo = track(new THREE.CapsuleGeometry(0.85, 2.0, 4, 8));
  const silHeadGeo = track(new THREE.SphereGeometry(0.68, 10, 8));
  const silLimbGeo = track(new THREE.CylinderGeometry(0.26, 0.2, 2.2, 6));

  const vatGreenMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  const vatVioletMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  const vatGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcffafe,
      roughness: 0.08,
      metalness: 0.12,
      transparent: true,
      opacity: isSoftwareGl ? 0.34 : 0.24,
      depthWrite: false,
    })
  );
  const silMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x090f14,
      emissive: 0x051412,
      emissiveIntensity: 0.35,
      roughness: 0.7,
    })
  );

  // 24 Vats: 3 massive bio-tanks flanking each of the 4 diagonal walls + 2 per cardinal wall
  const vatAngles: number[] = [];
  for (let diag = 0; diag < 4; diag++) {
    const baseA = diag * (Math.PI / 2) + Math.PI / 4;
    vatAngles.push(baseA - 0.18, baseA, baseA + 0.18);
  }
  for (let card = 0; card < 4; card++) {
    const baseA = card * (Math.PI / 2);
    vatAngles.push(baseA - 0.2, baseA + 0.2);
  }

  const vatBubbleCount = 360;
  const vbPos = new Float32Array(vatBubbleCount * 3);
  let vbIdx = 0;

  for (let v = 0; v < vatAngles.length; v++) {
    const a = vatAngles[v];
    const vr = apothem - 5.2;
    const vx = Math.cos(a) * vr;
    const vz = Math.sin(a) * vr;
    const isGreen = v % 2 === 0;

    const vg = new THREE.Group();
    vg.position.set(vx, 0, vz);

    const base = new THREE.Mesh(vatBaseGeo, steelFrameMat);
    base.position.y = 1.0;
    const cap = new THREE.Mesh(vatCapGeo, steelFrameMat);
    cap.position.y = 16.1;

    for (let st = 0; st < 4; st++) {
      const sa = (st / 4) * Math.PI * 2 + Math.PI * 0.25;
      const strut = new THREE.Mesh(vatStrutGeo, darkIronMat);
      strut.position.set(Math.cos(sa) * 2.76, 8.6, Math.sin(sa) * 2.76);
      vg.add(strut);
    }

    // Suspended Mutant Silhouette inside the Vat
    const silGrp = new THREE.Group();
    silGrp.position.y = 8.4;
    silGrp.rotation.y = -a + Math.PI / 2;
    const torso = new THREE.Mesh(silTorsoGeo, silMat);
    const head = new THREE.Mesh(silHeadGeo, silMat);
    head.position.y = 2.05;
    const armL = new THREE.Mesh(silLimbGeo, silMat);
    armL.position.set(-1.18, 0.5, 0.24);
    armL.rotation.z = 0.45;
    const armR = new THREE.Mesh(silLimbGeo, silMat);
    armR.position.set(1.18, 0.5, 0.24);
    armR.rotation.z = -0.45;
    const legL = new THREE.Mesh(silLimbGeo, silMat);
    legL.position.set(-0.5, -2.05, 0);
    legL.rotation.x = 0.15;
    const legR = new THREE.Mesh(silLimbGeo, silMat);
    legR.position.set(0.5, -2.05, 0);
    legR.rotation.x = -0.18;
    silGrp.add(torso, head, armL, armR, legL, legR);
    vg.add(silGrp);
    vatSilhouettes.push(silGrp);

    const liq = new THREE.Mesh(vatLiquidGeo, isGreen ? vatGreenMat : vatVioletMat);
    liq.position.y = 8.6;
    liq.renderOrder = 1;
    const glass = new THREE.Mesh(vatGlassGeo, vatGlassMat);
    glass.position.y = 8.6;
    glass.renderOrder = 2;

    vg.add(base, cap, liq, glass);
    root.add(vg);

    for (let b = 0; b < 18 && vbIdx < vatBubbleCount; b++) {
      const ba = rng() * Math.PI * 2;
      const br = rng() * 1.75;
      vbPos[vbIdx * 3] = vx + Math.cos(ba) * br;
      vbPos[vbIdx * 3 + 1] = 2.4 + rng() * 12.4;
      vbPos[vbIdx * 3 + 2] = vz + Math.sin(ba) * br;
      vbIdx++;
    }
  }

  const vbGeo = track(new THREE.BufferGeometry());
  vbGeo.setAttribute('position', new THREE.BufferAttribute(vbPos, 3));
  const vbMat = track(
    new THREE.PointsMaterial({
      size: 0.52,
      color: 0xa7f3d0,
      map: textures.glowSprite,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const vatBubbles = new THREE.Points(vbGeo, vbMat);
  root.add(vatBubbles);

  // 2 Bio-Vat Reflection PointLights (1 green, 1 violet) for floor reflections
  const vatLightG = new THREE.PointLight(0x22c55e, 3.0, 85, 1.4);
  vatLightG.position.set(88, 9.0, 88);
  const vatLightV = new THREE.PointLight(0xa855f7, 3.0, 85, 1.4);
  vatLightV.position.set(-88, 9.0, -88);
  root.add(vatLightG, vatLightV);

  // =========================================================================
  // 5. INDUSTRIAL MACHINERY: PIPING, CABLES, CONSOLES & BIOHAZARD DECALS
  // =========================================================================
  const pipeGeo = track(new THREE.CylinderGeometry(0.55, 0.55, 92, 8));
  pipeGeo.rotateZ(Math.PI / 2);
  const pipeInst = new THREE.InstancedMesh(pipeGeo, steelFrameMat, 24);
  for (let p = 0; p < 24; p++) {
    const faceIdx = Math.floor(p / 3);
    const tier = p % 3;
    const a = (faceIdx / 8) * Math.PI * 2;
    _dummy.position.set(
      Math.cos(a) * (apothem - 0.8),
      tier === 0 ? 22.0 : tier === 1 ? 26.5 : 31.0,
      Math.sin(a) * (apothem - 0.8)
    );
    _dummy.rotation.set(0, -a + Math.PI / 2, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    pipeInst.setMatrixAt(p, _dummy.matrix);
  }
  pipeInst.instanceMatrix.needsUpdate = true;
  pipeInst.computeBoundingSphere();
  root.add(pipeInst);

  // Yellow Biohazard Warning Decals along lower bulkhead walls (16 decals, 2 per wall)
  const decalMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.biohazardDecal,
      roughness: 0.45,
      metalness: 0.1,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const decalGeo = track(new THREE.PlaneGeometry(4.4, 4.4));
  for (let d = 0; d < 16; d++) {
    const face = Math.floor(d / 2);
    const side = d % 2 === 0 ? 1 : -1;
    const a = (face / 8) * Math.PI * 2;
    const nx = Math.cos(a);
    const nz = Math.sin(a);
    const tx = -nz;
    const tz = nx;
    const decal = new THREE.Mesh(decalGeo, decalMat);
    decal.position.set(
      nx * (apothem - 0.35) + tx * (side * 28.0),
      6.4,
      nz * (apothem - 0.35) + tz * (side * 28.0)
    );
    decal.rotation.y = -a - Math.PI / 2;
    decal.matrixAutoUpdate = false;
    decal.updateMatrix();
    root.add(decal);
  }

  // 8 Server / Control Consoles + Severed Hanging Cables flanking the blast doors
  const consoleMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.consoleScreenAlbedo,
      emissive: 0xffffff,
      emissiveMap: textures.consoleScreenAlbedo,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    })
  );
  const consoleBodyGeo = track(new THREE.BoxGeometry(3.4, 2.6, 1.5));
  const consoleScreenGeo = track(new THREE.PlaneGeometry(2.7, 1.35));
  const cableMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.7,
      metalness: 0.25,
    })
  );
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 26.0, 0),
    new THREE.Vector3(0.9, 19.2, 1.2),
    new THREE.Vector3(-0.7, 13.0, 0.9),
    new THREE.Vector3(0.35, 7.6, 1.5),
  ]);
  const cableGeo = track(new THREE.TubeGeometry(cableCurve, 12, 0.18, 6, false));

  for (let c = 0; c < 8; c++) {
    const a = (c / 8) * Math.PI * 2;
    const nx = Math.cos(a);
    const nz = Math.sin(a);
    const tx = -nz;
    const tz = nx;

    const conGrp = new THREE.Group();
    conGrp.position.set(
      nx * (apothem - 2.6) + tx * 15.5,
      0,
      nz * (apothem - 2.6) + tz * 15.5
    );
    conGrp.rotation.y = -a - Math.PI / 2;

    const body = new THREE.Mesh(consoleBodyGeo, steelFrameMat);
    body.position.y = 1.3;
    const screen = new THREE.Mesh(consoleScreenGeo, consoleMat);
    screen.position.set(0, 2.05, 0.78);
    screen.rotation.x = -0.32;
    conGrp.add(body, screen);
    root.add(conGrp);

    const cable = new THREE.Mesh(cableGeo, cableMat);
    cable.position.set(
      nx * (apothem - 1.6) - tx * 15.0,
      0,
      nz * (apothem - 1.6) - tz * 15.0
    );
    cable.rotation.y = -a - Math.PI / 2;
    root.add(cable);
  }

  // =========================================================================
  // 6. MULTI-RING TACTICAL COVER: 12 CONTAINMENT PILLARS + 16 WAIST-HIGH CRATES
  // =========================================================================
  const obstacles: ObstacleInstance[] = [];

  // 12 Indestructible Octagonal Containment Pillars (4 inner r=42, 8 outer r=88)
  const pillarBaseGeo = track(new THREE.CylinderGeometry(3.9, 4.3, 2.2, 8));
  pillarBaseGeo.translate(0, 1.1, 0);
  const pillarCoreGeo = track(new THREE.CylinderGeometry(2.9, 3.2, wallHeight - 2.2, 8));
  pillarCoreGeo.translate(0, (wallHeight - 2.2) * 0.5 + 2.2, 0);
  const pillarHazardBandGeo = track(new THREE.CylinderGeometry(4.05, 4.05, 0.75, 8));
  pillarHazardBandGeo.translate(0, 2.35, 0);
  const pillarCollarGeo = track(new THREE.TorusGeometry(3.45, 0.22, 8, 8));
  pillarCollarGeo.rotateX(Math.PI / 2);

  const pillarDefs: [number, number, number][] = [];
  for (let p = 0; p < 4; p++) {
    const ang = p * (Math.PI / 2) + Math.PI / 4;
    pillarDefs.push([Math.cos(ang) * 42, Math.sin(ang) * 42, 3.7]);
  }
  for (let p = 0; p < 8; p++) {
    const ang = (p / 8) * Math.PI * 2 + Math.PI / 8;
    pillarDefs.push([Math.cos(ang) * 88, Math.sin(ang) * 88, 3.9]);
  }

  for (let p = 0; p < pillarDefs.length; p++) {
    const [px, pz, pRadius] = pillarDefs[p];
    const group = new THREE.Group();
    group.position.set(px, 0, pz);

    const contact = new THREE.Mesh(shadowPlaneGeo, shadowMat);
    contact.position.y = 0.025;
    contact.scale.setScalar(11.0);

    const base = new THREE.Mesh(pillarBaseGeo, darkIronMat);
    base.castShadow = !isSoftwareGl;
    base.receiveShadow = !isSoftwareGl;
    const core = new THREE.Mesh(pillarCoreGeo, bulkheadMat);
    core.castShadow = !isSoftwareGl;
    core.receiveShadow = !isSoftwareGl;
    const hazardBand = new THREE.Mesh(pillarHazardBandGeo, hazardMat);

    const collarLow = new THREE.Mesh(pillarCollarGeo, cyanEmissiveMat);
    collarLow.position.y = 6.2;
    const collarMid = new THREE.Mesh(pillarCollarGeo, steelFrameMat);
    collarMid.position.y = 18.0;
    const collarHigh = new THREE.Mesh(pillarCollarGeo, cyanEmissiveMat);
    collarHigh.position.y = 31.5;

    group.add(contact, base, core, hazardBand, collarLow, collarMid, collarHigh);
    for (let ci = 0; ci < group.children.length; ci++) {
      group.children[ci].matrixAutoUpdate = false;
      group.children[ci].updateMatrix();
    }
    root.add(group);

    obstacles.push({
      group,
      x: px,
      z: pz,
      radius: pRadius,
      height: wallHeight,
      phase: p * 1.2,
      hp: 9999,
      maxHp: 9999,
      destroyed: false,
      indestructible: true,
      rotators: [],
      pulsers: [],
    });
  }

  // 16 Waist-High Tactical Crate / Barrier Clusters (8 at r=64, 8 at r=110 — Slide past or Jump over!)
  const crateMainGeo = track(new THREE.BoxGeometry(3.2, 1.3, 2.4));
  const crateTopRibGeo = track(new THREE.BoxGeometry(2.7, 0.16, 1.9));
  const crateBumperGeo = track(new THREE.BoxGeometry(3.35, 0.3, 2.55));
  const crateSideMiniGeo = track(new THREE.BoxGeometry(1.3, 0.92, 1.3));
  const crateStripGeo = track(new THREE.BoxGeometry(0.22, 0.6, 2.45));

  for (let c = 0; c < 16; c++) {
    const isOuter = c >= 8;
    const ringIdx = c % 8;
    const ang = (ringIdx / 8) * Math.PI * 2 + (isOuter ? 0.14 : Math.PI / 8 + 0.12);
    const cr = isOuter ? 110 : 64;
    const cx = Math.cos(ang) * cr;
    const cz = Math.sin(ang) * cr;

    const group = new THREE.Group();
    group.position.set(cx, 0, cz);
    group.rotation.y = -ang + Math.PI * 0.15;

    const contact = new THREE.Mesh(shadowPlaneGeo, shadowMat);
    contact.position.y = 0.025;
    contact.scale.setScalar(5.4);

    const mainBox = new THREE.Mesh(crateMainGeo, steelFrameMat);
    mainBox.position.y = 0.65;
    mainBox.castShadow = !isSoftwareGl;
    mainBox.receiveShadow = !isSoftwareGl;

    const bumper = new THREE.Mesh(crateBumperGeo, hazardMat);
    bumper.position.y = 0.19;

    const topRib = new THREE.Mesh(crateTopRibGeo, darkIronMat);
    topRib.position.y = 1.33;

    const sideMini = new THREE.Mesh(crateSideMiniGeo, bulkheadMat);
    sideMini.position.set(1.85, 0.46, 0.25);
    sideMini.rotation.y = 0.3;

    const strip = new THREE.Mesh(crateStripGeo, amberEmissiveMat);
    strip.position.set(-1.55, 0.74, 0);

    group.add(contact, mainBox, bumper, topRib, sideMini, strip);
    for (let ci = 0; ci < group.children.length; ci++) {
      group.children[ci].matrixAutoUpdate = false;
      group.children[ci].updateMatrix();
    }
    root.add(group);

    obstacles.push({
      group,
      x: cx,
      z: cz,
      radius: 1.9,
      height: 1.38,
      phase: c * 0.9,
      hp: 9999,
      maxHp: 9999,
      destroyed: false,
      indestructible: true,
      rotators: [],
      pulsers: [],
    });
  }

  // =========================================================================
  // 7. 12 JUMP PADS, 6 BIO-HEAL PADS, 24 INTERACTIVE HAZARDS, ORBS & PORTAL
  // =========================================================================
  const jumpPads: JumpPadInstance[] = [];
  const jpBaseGeo = track(new THREE.CylinderGeometry(2.5, 3.0, 0.32, 16));
  const jpRingGeo = track(new THREE.TorusGeometry(2.25, 0.14, 8, 28));
  jpRingGeo.rotateX(Math.PI / 2);
  const jpCoreGeo = track(new THREE.OctahedronGeometry(0.65, 0));
  const jpBeamGeo = track(new THREE.CylinderGeometry(0.95, 1.9, 10.5, 14, 1, true));
  const jpMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.76,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const jpBeamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  for (let jp = 0; jp < 12; jp++) {
    const isOuter = jp >= 4;
    const a = isOuter ? ((jp - 4) / 8) * Math.PI * 2 : (jp / 4) * Math.PI * 2;
    const dist = isOuter ? 96.0 : 34.0;
    const jx = Math.cos(a) * dist;
    const jz = Math.sin(a) * dist;

    const jpGroup = new THREE.Group();
    jpGroup.position.set(jx, 0, jz);
    const padBase = new THREE.Mesh(jpBaseGeo, darkIronMat);
    padBase.position.y = 0.16;
    const ringMesh = new THREE.Mesh(jpRingGeo, jpMat);
    ringMesh.position.y = 0.4;
    const coreMesh = new THREE.Mesh(jpCoreGeo, cyanEmissiveMat);
    coreMesh.position.y = 1.05;
    const beamMesh = new THREE.Mesh(jpBeamGeo, jpBeamMat);
    beamMesh.position.y = 4.2;
    jpGroup.add(padBase, ringMesh, coreMesh, beamMesh);
    root.add(jpGroup);

    jumpPads.push({
      x: jx,
      z: jz,
      radius: 2.45,
      ringMesh,
      coreMesh,
      phase: jp * 1.5,
    });
  }

  // 6 Emerald Bio-Heal Pads (2 inner-mid r=52, 4 outer r=104)
  const healPads: HealPadInstance[] = [];
  const hpRingMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const healDefs: [number, number][] = [
    [Math.PI * 0.625, 52.0],
    [Math.PI * 1.625, 52.0],
    [Math.PI * 0.125, 104.0],
    [Math.PI * 0.625, 104.0],
    [Math.PI * 1.125, 104.0],
    [Math.PI * 1.625, 104.0],
  ];
  for (let hpIdx = 0; hpIdx < healDefs.length; hpIdx++) {
    const [a, dist] = healDefs[hpIdx];
    const hx = Math.cos(a) * dist;
    const hz = Math.sin(a) * dist;

    const coreMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x6ee7b7,
        emissive: 0x10b981,
        emissiveIntensity: 1.85,
        roughness: 0.2,
      })
    );
    const hpGroup = new THREE.Group();
    hpGroup.position.set(hx, 0, hz);
    const padBase = new THREE.Mesh(jpBaseGeo, darkIronMat);
    padBase.position.y = 0.16;
    const ringMesh = new THREE.Mesh(jpRingGeo, hpRingMat);
    ringMesh.position.y = 0.4;
    const coreMesh = new THREE.Mesh(jpCoreGeo, coreMat);
    coreMesh.position.y = 1.15;
    hpGroup.add(padBase, ringMesh, coreMesh);
    root.add(hpGroup);
    healPads.push({
      x: hx,
      z: hz,
      radius: 2.85,
      cooldown: 0,
      maxCooldown: 12.0,
      ringMesh,
      coreMesh,
      coreMat,
      phase: hpIdx * 1.05,
    });
  }

  // 24 Interactive Environmental Hazards distributed across the 280x280 mega-arena
  const hazards: InteractiveHazardInstance[] = [];
  const hazardCount = isBossArena ? 18 : 24;

  const shockPedestalGeo = track(new THREE.CylinderGeometry(1.1, 1.35, 0.68, 8));
  shockPedestalGeo.translate(0, 0.34, 0);
  const shockColumnGeo = track(new THREE.CylinderGeometry(0.4, 0.52, 2.2, 10));
  shockColumnGeo.translate(0, 1.75, 0);
  const shockCoilRingGeo = track(new THREE.TorusGeometry(0.7, 0.1, 8, 20));
  shockCoilRingGeo.rotateX(Math.PI / 2);
  const shockCoreGeo = track(new THREE.OctahedronGeometry(0.62, 1));
  const shockProngGeo = track(new THREE.ConeGeometry(0.14, 0.9, 5));
  const shockArenaRingGeo = track(new THREE.RingGeometry(1.4, 1.75, 24));
  shockArenaRingGeo.rotateX(-Math.PI / 2);

  const plateRimGeo = track(new THREE.CylinderGeometry(2.8, 3.05, 0.16, 8));
  plateRimGeo.translate(0, 0.08, 0);
  const platePadGeo = track(new THREE.CylinderGeometry(2.25, 2.35, 0.2, 8));
  platePadGeo.translate(0, 0.12, 0);
  const platePinGeo = track(new THREE.BoxGeometry(0.36, 0.26, 0.36));
  platePinGeo.translate(0, 0.13, 0);
  const plateRingGeo = track(new THREE.RingGeometry(2.55, 2.9, 8));
  plateRingGeo.rotateX(-Math.PI / 2);

  const cryoBaseGeo = track(new THREE.CylinderGeometry(1.1, 1.4, 0.62, 12));
  cryoBaseGeo.translate(0, 0.31, 0);
  const cryoTankGeo = track(new THREE.CylinderGeometry(0.65, 0.76, 1.7, 12));
  cryoTankGeo.translate(0, 1.48, 0);
  const cryoCoreGeo = track(new THREE.ConeGeometry(0.54, 1.25, 6));
  const cryoRingGeo = track(new THREE.RingGeometry(1.4, 1.75, 24));
  cryoRingGeo.rotateX(-Math.PI / 2);

  const podTripodLegGeo = track(new THREE.BoxGeometry(0.22, 0.85, 0.32));
  const podCoreGeo = track(new THREE.IcosahedronGeometry(0.78, 1));
  const podBandGeo = track(new THREE.TorusGeometry(0.84, 0.09, 8, 20));
  podBandGeo.rotateX(Math.PI / 2);
  const podRingGeo = track(new THREE.RingGeometry(1.25, 1.6, 20));
  podRingGeo.rotateX(-Math.PI / 2);

  const hazardWeights: InteractiveHazardKind[] = [
    'shock_node',
    'unstable_plate',
    'cryo_vent',
    'plasma_pod',
  ];

  for (let h = 0; h < hazardCount; h++) {
    const kind = hazardWeights[h % hazardWeights.length];
    let hx = 0;
    let hz = 0;
    let found = false;
    for (let attempt = 0; attempt < 36; attempt++) {
      const ang = (h / hazardCount) * Math.PI * 2 + (rng() - 0.5) * 0.45;
      const band = h % 3;
      const dist =
        band === 0
          ? 20 + rng() * 24
          : band === 1
          ? 48 + rng() * 32
          : 82 + rng() * 38;
      hx = Math.cos(ang) * dist;
      hz = Math.sin(ang) * dist;

      const hitObs = obstacles.some((o) => Math.hypot(o.x - hx, o.z - hz) < o.radius + 4.5);
      const hitJp = jumpPads.some((jp) => Math.hypot(jp.x - hx, jp.z - hz) < 5.5);
      const hitHp = healPads.some((hp) => Math.hypot(hp.x - hx, hp.z - hz) < 5.5);
      const hitHaz = hazards.some((hzItem) => Math.hypot(hzItem.x - hx, hzItem.z - hz) < 12.0);
      if (!hitObs && !hitJp && !hitHp && !hitHaz) {
        found = true;
        break;
      }
    }
    if (!found) continue;

    const group = new THREE.Group();
    group.position.set(hx, 0, hz);

    const contact = new THREE.Mesh(shadowPlaneGeo, shadowMat);
    contact.position.y = 0.025;
    contact.scale.setScalar(kind === 'unstable_plate' ? 5.8 : 3.4);
    group.add(contact);

    let coreMesh!: THREE.Mesh;
    let coreMat!: THREE.MeshStandardMaterial;
    let ringMesh!: THREE.Mesh;
    let ringMat!: THREE.MeshBasicMaterial;
    let radius = 1.55;
    let height = 3.6;
    let maxCooldown = 13.0;
    let label = 'HAZARD';

    if (kind === 'shock_node') {
      label = 'SHOCK NODE';
      radius = 1.55;
      height = 4.0;
      maxCooldown = 13.5;

      coreMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x67e8f9,
          emissive: 0x06b6d4,
          emissiveIntensity: 2.1,
          roughness: 0.16,
          metalness: 0.25,
        })
      );
      ringMat = track(
        new THREE.MeshBasicMaterial({
          color: 0x22d3ee,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );

      const pedestal = new THREE.Mesh(shockPedestalGeo, darkIronMat);
      pedestal.castShadow = !isSoftwareGl;
      const column = new THREE.Mesh(shockColumnGeo, steelFrameMat);
      column.castShadow = !isSoftwareGl;
      group.add(pedestal, column);

      for (let r = 0; r < 3; r++) {
        const coil = new THREE.Mesh(shockCoilRingGeo, r === 1 ? amberEmissiveMat : coreMat);
        coil.position.y = 1.05 + r * 0.62;
        group.add(coil);
      }
      for (let p = 0; p < 3; p++) {
        const pa = (p / 3) * Math.PI * 2;
        const prong = new THREE.Mesh(shockProngGeo, steelFrameMat);
        prong.position.set(Math.cos(pa) * 0.74, 3.15, Math.sin(pa) * 0.74);
        prong.rotation.z = -Math.cos(pa) * 0.35;
        prong.rotation.x = Math.sin(pa) * 0.35;
        group.add(prong);
      }

      coreMesh = new THREE.Mesh(shockCoreGeo, coreMat);
      coreMesh.position.y = 3.35;
      ringMesh = new THREE.Mesh(shockArenaRingGeo, ringMat);
      ringMesh.position.y = 0.045;
      group.add(coreMesh, ringMesh);
    } else if (kind === 'unstable_plate') {
      label = 'UNSTABLE PLATE';
      radius = 2.75;
      height = 1.8;
      maxCooldown = 12.0;

      coreMat = track(
        new THREE.MeshStandardMaterial({
          color: 0xfb923c,
          emissive: 0xf97316,
          emissiveIntensity: 1.55,
          roughness: 0.32,
          metalness: 0.22,
        })
      );
      ringMat = track(
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.68,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );

      const rim = new THREE.Mesh(plateRimGeo, darkIronMat);
      group.add(rim);
      for (let c = 0; c < 4; c++) {
        const ca = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
        const pin = new THREE.Mesh(platePinGeo, hazardMat);
        pin.position.set(Math.cos(ca) * 2.45, 0, Math.sin(ca) * 2.45);
        group.add(pin);
      }
      coreMesh = new THREE.Mesh(platePadGeo, coreMat);
      ringMesh = new THREE.Mesh(plateRingGeo, ringMat);
      ringMesh.position.y = 0.04;
      group.add(coreMesh, ringMesh);
    } else if (kind === 'cryo_vent') {
      label = 'CRYO VENT';
      radius = 1.55;
      height = 3.6;
      maxCooldown = 14.0;

      coreMat = track(
        new THREE.MeshStandardMaterial({
          color: 0xbae6fd,
          emissive: 0x38bdf8,
          emissiveIntensity: 1.85,
          roughness: 0.14,
          metalness: 0.2,
        })
      );
      ringMat = track(
        new THREE.MeshBasicMaterial({
          color: 0x7dd3fc,
          transparent: true,
          opacity: 0.7,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );

      const base = new THREE.Mesh(cryoBaseGeo, darkIronMat);
      const tank = new THREE.Mesh(cryoTankGeo, steelFrameMat);
      const gauge = new THREE.Mesh(shockCoilRingGeo, cyanEmissiveMat);
      gauge.position.y = 1.65;
      group.add(base, tank, gauge);

      coreMesh = new THREE.Mesh(cryoCoreGeo, coreMat);
      coreMesh.position.y = 2.85;
      ringMesh = new THREE.Mesh(cryoRingGeo, ringMat);
      ringMesh.position.y = 0.045;
      group.add(coreMesh, ringMesh);
    } else {
      label = 'PLASMA POD';
      radius = 1.45;
      height = 3.2;
      maxCooldown = 14.5;

      coreMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x4ade80,
          emissive: 0x22c55e,
          emissiveIntensity: 1.95,
          roughness: 0.22,
          metalness: 0.2,
        })
      );
      ringMat = track(
        new THREE.MeshBasicMaterial({
          color: 0xa3e635,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );

      for (let l = 0; l < 3; l++) {
        const la = (l / 3) * Math.PI * 2;
        const leg = new THREE.Mesh(podTripodLegGeo, darkIronMat);
        leg.position.set(Math.cos(la) * 0.68, 0.46, Math.sin(la) * 0.68);
        leg.rotation.y = -la;
        leg.rotation.z = 0.32;
        group.add(leg);
      }
      const band = new THREE.Mesh(podBandGeo, steelFrameMat);
      band.position.y = 1.48;
      group.add(band);

      coreMesh = new THREE.Mesh(podCoreGeo, coreMat);
      coreMesh.position.y = 1.48;
      ringMesh = new THREE.Mesh(podRingGeo, ringMat);
      ringMesh.position.y = 0.045;
      group.add(coreMesh, ringMesh);
    }

    for (let ci = 0; ci < group.children.length; ci++) {
      const child = group.children[ci];
      if (child !== coreMesh && child !== ringMesh) {
        child.matrixAutoUpdate = false;
        child.updateMatrix();
      }
    }

    root.add(group);
    hazards.push({
      id: h + 1,
      kind,
      label,
      x: hx,
      z: hz,
      radius,
      height,
      armed: true,
      triggerDelay: 0,
      chainDelay: 0,
      cooldown: 0,
      maxCooldown,
      phase: rng() * Math.PI * 2,
      group,
      coreMesh,
      coreMat,
      ringMesh,
      ringMat,
    });
  }

  // Essence Orbs (Energy Cells)
  const orbs: EssenceOrbInstance[] = [];
  const orbCoreGeo = track(new THREE.OctahedronGeometry(0.75, 0));
  const orbShellGeo = track(new THREE.IcosahedronGeometry(1.1, 1));
  const orbRingGeo = track(new THREE.TorusGeometry(1.45, 0.07, 8, 24));
  const orbCoreMat = track(
    new THREE.MeshStandardMaterial({
      color: biome.secondaryHex,
      emissive: biome.secondaryHex,
      emissiveIntensity: 1.25,
      roughness: 0.2,
      metalness: 0.15,
    })
  );
  const orbShellMat = track(
    new THREE.MeshStandardMaterial({
      color: biome.accentHex,
      emissive: biome.accentHex,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.12,
      transparent: true,
      opacity: 0.45,
    })
  );
  const orbHaloMat = track(
    new THREE.SpriteMaterial({
      map: textures.haloSprite,
      color: biome.secondaryHex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );

  const initialOrbCount = Math.max(12, biome.orbsRequired + 4);
  for (let i = 0; i < initialOrbCount; i++) {
    const pos = findSafeOrbPosition(biome, obstacles, rng, 18);
    const og = new THREE.Group();
    const y = 1.65 + rng() * 0.6;
    og.position.set(pos.x, y, pos.z);

    const coreMesh = new THREE.Mesh(orbCoreGeo, orbCoreMat);
    const shellMesh = new THREE.Mesh(orbShellGeo, orbShellMat);
    const ringMesh = new THREE.Mesh(orbRingGeo, amberEmissiveMat);
    ringMesh.rotation.x = Math.PI / 3;

    const haloSprite = new THREE.Sprite(orbHaloMat);
    haloSprite.scale.set(4.4, 4.4, 1);

    const contact = new THREE.Mesh(shadowPlaneGeo, shadowMat);
    contact.position.y = -y + 0.03;
    contact.scale.setScalar(2.4);

    og.add(coreMesh, shellMesh, ringMesh, haloSprite, contact);
    root.add(og);

    orbs.push({
      group: og,
      x: pos.x,
      y,
      z: pos.z,
      baseX: pos.x,
      baseZ: pos.z,
      phase: rng() * Math.PI * 2,
      driftSpeed: 0.35 + rng() * 0.35,
      coreMesh,
      ringMesh,
    });
  }

  // Dimensional Extraction Portal
  const portalGroup = new THREE.Group();
  const portalPos = findSafeOrbPosition(biome, obstacles, rng, 34);
  portalGroup.position.set(portalPos.x, 0, portalPos.z);
  portalGroup.visible = false;

  const portalRings: THREE.Object3D[] = [];
  const pRing1Geo = track(new THREE.TorusGeometry(3.8, 0.2, 12, 36));
  const pRing2Geo = track(new THREE.TorusGeometry(3.0, 0.14, 10, 32));
  const pRing3Geo = track(new THREE.TorusGeometry(2.2, 0.1, 10, 28));
  const pRing1 = new THREE.Mesh(pRing1Geo, amberEmissiveMat);
  pRing1.position.y = 4.2;
  const pRing2 = new THREE.Mesh(pRing2Geo, cyanEmissiveMat);
  pRing2.position.y = 4.2;
  const pRing3 = new THREE.Mesh(pRing3Geo, steelFrameMat);
  pRing3.position.y = 4.2;
  portalRings.push(pRing1, pRing2, pRing3);

  const vortexGeo = track(new THREE.CircleGeometry(2.25, 32));
  const vortexMat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: {
        uAccent: { value: new THREE.Color(biome.accentHex) },
        uSecondary: { value: new THREE.Color(biome.secondaryHex) },
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uAccent;
        uniform vec3 uSecondary;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float r = length(vUv);
          float a = atan(vUv.y, vUv.x);
          float swirl = sin(a * 5.0 - r * 9.0 + uTime * 4.2) * 0.5 + 0.5;
          float core = 1.0 - smoothstep(0.0, 0.85, r);
          float rim = smoothstep(0.68, 0.96, r) * (1.0 - smoothstep(0.96, 1.0, r));
          vec3 col = mix(uAccent, uSecondary, swirl * 0.65 + core * 0.35);
          col += vec3(0.95, 0.98, 1.0) * (pow(core, 2.5) * 0.65 + rim * 0.8);
          float alpha = (1.0 - smoothstep(0.88, 1.0, r)) * (0.72 + swirl * 0.25);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    })
  );
  const vortex = new THREE.Mesh(vortexGeo, vortexMat);
  vortex.position.y = 4.2;

  const portalHaloMat = track(
    new THREE.SpriteMaterial({
      map: textures.haloSprite,
      color: biome.accentHex,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const portalHalo = new THREE.Sprite(portalHaloMat);
  portalHalo.position.y = 4.2;
  portalHalo.scale.set(11, 11, 1);

  portalGroup.add(pRing1, pRing2, pRing3, vortex, portalHalo);
  root.add(portalGroup);

  // Subtle Floating Industrial Dust & Bio-Aerosol Motes across the 280x280 chamber
  const pCount = 480;
  const pPositions = new Float32Array(pCount * 3);
  const pColors = new Float32Array(pCount * 3);
  const cAcc = new THREE.Color(biome.accentHex);
  const cSec = new THREE.Color(biome.secondaryHex);
  for (let i = 0; i < pCount; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * (apothem - 6.0);
    pPositions[i * 3] = Math.cos(a) * r;
    pPositions[i * 3 + 1] = 2.0 + rng() * (wallHeight - 6.0);
    pPositions[i * 3 + 2] = Math.sin(a) * r;

    const pick = i % 2 === 0 ? cAcc : cSec;
    pColors[i * 3] = pick.r;
    pColors[i * 3 + 1] = pick.g;
    pColors[i * 3 + 2] = pick.b;
  }
  const pGeo = track(new THREE.BufferGeometry());
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
  const pMat = track(
    new THREE.PointsMaterial({
      size: 0.55,
      map: textures.glowSprite,
      vertexColors: true,
      transparent: true,
      opacity: 0.54,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const particles = new THREE.Points(pGeo, pMat);
  root.add(particles);

  return {
    root,
    skyMesh,
    skyStructure: null,
    obstacles,
    jumpPads,
    healPads,
    hazards,
    fauna: [],
    orbs,
    portal: {
      group: portalGroup,
      x: portalPos.x,
      z: portalPos.z,
      rings: portalRings,
      vortex,
      active: false,
    },
    particles,
    godRays,
    skyIslands: [],
    vatSilhouettes,
    vatBubbles,
    doorBeacons,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}

export function findSafeOrbPosition(
  biome: BiomeConfig,
  obstacles: ObstacleInstance[],
  rng: () => number,
  minOriginDist = 18
): { x: number; z: number } {
  const maxR = Math.max(minOriginDist + 10, biome.arenaRadius - 10.0);
  for (let attempt = 0; attempt < 36; attempt++) {
    const ang = rng() * Math.PI * 2;
    const r = minOriginDist + rng() * (maxR - minOriginDist);
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    const hit = obstacles.some((o) => Math.hypot(o.x - x, o.z - z) < o.radius + 3.2);
    if (!hit) return { x, z };
  }
  return { x: 22, z: 22 };
}
