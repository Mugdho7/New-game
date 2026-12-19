import * as THREE from 'three';

export interface ProceduralTextureSet {
  scaleAlbedo: THREE.CanvasTexture;
  scaleNormal: THREE.CanvasTexture;
  dragonScaleAlbedo: THREE.CanvasTexture;
  dragonScaleNormal: THREE.CanvasTexture;
  dragonWingAlbedo: THREE.CanvasTexture;
  dragonWingNormal: THREE.CanvasTexture;
  stoneAlbedo: THREE.CanvasTexture;
  stoneNormal: THREE.CanvasTexture;
  floorAlbedo: THREE.CanvasTexture;
  floorEmissive: THREE.CanvasTexture;
  floorRoughness: THREE.CanvasTexture;
  floorNormal: THREE.CanvasTexture;
  sectorFloorAlbedo: THREE.CanvasTexture;
  sectorFloorNormal: THREE.CanvasTexture;
  sectorFloorRoughness: THREE.CanvasTexture;
  sectorGrateAlbedo: THREE.CanvasTexture;
  sectorGrateEmissive: THREE.CanvasTexture;
  hazardStripeAlbedo: THREE.CanvasTexture;
  bulkheadWallAlbedo: THREE.CanvasTexture;
  bulkheadWallNormal: THREE.CanvasTexture;
  biohazardDecal: THREE.CanvasTexture;
  consoleScreenAlbedo: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  haloSprite: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Iridescent Hexagonal Biome Scale Albedo
  const scaleCanvas = document.createElement('canvas');
  scaleCanvas.width = 256;
  scaleCanvas.height = 256;
  const sctx = scaleCanvas.getContext('2d')!;
  sctx.fillStyle = '#0f172a';
  sctx.fillRect(0, 0, 256, 256);

  const hexR = 20;
  const hexH = Math.sqrt(3) * hexR;
  for (let row = -1; row < 14; row++) {
    for (let col = -1; col < 10; col++) {
      const cx = col * hexR * 1.5;
      const cy = row * hexH + (col % 2 === 0 ? 0 : hexH * 0.5);
      const grad = sctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, hexR);
      grad.addColorStop(0, '#5eead4');
      grad.addColorStop(0.55, '#0f766e');
      grad.addColorStop(1, '#082f49');
      sctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i;
        const px = cx + Math.cos(angle) * (hexR - 1.5);
        const py = cy + Math.sin(angle) * (hexR - 1.5);
        if (i === 0) sctx.moveTo(px, py);
        else sctx.lineTo(px, py);
      }
      sctx.closePath();
      sctx.fillStyle = grad;
      sctx.fill();
      sctx.strokeStyle = 'rgba(255,255,255,0.22)';
      sctx.lineWidth = 1.2;
      sctx.stroke();
    }
  }
  const scaleAlbedo = new THREE.CanvasTexture(scaleCanvas);
  scaleAlbedo.wrapS = THREE.RepeatWrapping;
  scaleAlbedo.wrapT = THREE.RepeatWrapping;
  scaleAlbedo.colorSpace = THREE.SRGBColorSpace;
  scaleAlbedo.anisotropy = maxAnisotropy;

  // 2. Scale Normal Map (linear space)
  const scaleNormCanvas = document.createElement('canvas');
  scaleNormCanvas.width = 256;
  scaleNormCanvas.height = 256;
  const snctx = scaleNormCanvas.getContext('2d')!;
  snctx.fillStyle = 'rgb(128,128,255)';
  snctx.fillRect(0, 0, 256, 256);
  for (let row = -1; row < 14; row++) {
    for (let col = -1; col < 10; col++) {
      const cx = col * hexR * 1.5;
      const cy = row * hexH + (col % 2 === 0 ? 0 : hexH * 0.5);
      const grad = snctx.createRadialGradient(cx, cy, 1, cx, cy, hexR);
      grad.addColorStop(0, 'rgb(128,128,255)');
      grad.addColorStop(0.75, 'rgb(160,150,245)');
      grad.addColorStop(1, 'rgb(95,105,215)');
      snctx.beginPath();
      snctx.arc(cx, cy, hexR - 2, 0, Math.PI * 2);
      snctx.fillStyle = grad;
      snctx.fill();
    }
  }
  const scaleNormal = new THREE.CanvasTexture(scaleNormCanvas);
  scaleNormal.wrapS = THREE.RepeatWrapping;
  scaleNormal.wrapT = THREE.RepeatWrapping;
  scaleNormal.anisotropy = maxAnisotropy;

  // 2B. High-Definition Wyvern Obsidian & Scorched-Bronze Overlapping Scale Albedo (512x512)
  const dScaleCanvas = document.createElement('canvas');
  dScaleCanvas.width = 512;
  dScaleCanvas.height = 512;
  const dsctx = dScaleCanvas.getContext('2d')!;
  dsctx.fillStyle = '#171211';
  dsctx.fillRect(0, 0, 512, 512);

  const dScaleR = 18;
  for (let row = -1; row < 34; row++) {
    for (let col = -1; col < 30; col++) {
      const cx = col * dScaleR * 1.18 + (row % 2 === 0 ? 0 : dScaleR * 0.59);
      const cy = row * dScaleR * 0.9;
      const jitter = ((row * 17 + col * 31) % 10) * 0.03;
      const grad = dsctx.createRadialGradient(cx - 2, cy - 4, 1, cx, cy, dScaleR);
      grad.addColorStop(0, jitter > 0.14 ? '#7c5c4b' : '#5e4c43');
      grad.addColorStop(0.45, '#3b2e2a');
      grad.addColorStop(0.85, '#221a18');
      grad.addColorStop(1, '#100c0b');
      dsctx.beginPath();
      dsctx.moveTo(cx, cy - dScaleR * 0.9);
      dsctx.lineTo(cx + dScaleR * 0.72, cy - dScaleR * 0.05);
      dsctx.lineTo(cx, cy + dScaleR * 0.95);
      dsctx.lineTo(cx - dScaleR * 0.72, cy - dScaleR * 0.05);
      dsctx.closePath();
      dsctx.fillStyle = grad;
      dsctx.fill();
      // Subtle specular scale keel ridge line
      dsctx.strokeStyle = 'rgba(135, 104, 86, 0.28)';
      dsctx.lineWidth = 1.0;
      dsctx.beginPath();
      dsctx.moveTo(cx, cy - dScaleR * 0.7);
      dsctx.lineTo(cx, cy + dScaleR * 0.65);
      dsctx.stroke();
      dsctx.strokeStyle = 'rgba(8, 6, 6, 0.85)';
      dsctx.lineWidth = 1.4;
      dsctx.stroke();
    }
  }
  const dragonScaleAlbedo = new THREE.CanvasTexture(dScaleCanvas);
  dragonScaleAlbedo.wrapS = THREE.RepeatWrapping;
  dragonScaleAlbedo.wrapT = THREE.RepeatWrapping;
  dragonScaleAlbedo.repeat.set(3, 3);
  dragonScaleAlbedo.colorSpace = THREE.SRGBColorSpace;
  dragonScaleAlbedo.anisotropy = maxAnisotropy;

  // 2C. High-Def Wyvern Scale Normal Map (512x512)
  const dScaleNormCanvas = document.createElement('canvas');
  dScaleNormCanvas.width = 512;
  dScaleNormCanvas.height = 512;
  const dsnctx = dScaleNormCanvas.getContext('2d')!;
  dsnctx.fillStyle = 'rgb(128,128,255)';
  dsnctx.fillRect(0, 0, 512, 512);
  for (let row = -1; row < 34; row++) {
    for (let col = -1; col < 30; col++) {
      const cx = col * dScaleR * 1.18 + (row % 2 === 0 ? 0 : dScaleR * 0.59);
      const cy = row * dScaleR * 0.9;
      const grad = dsnctx.createRadialGradient(cx, cy - 3, 1, cx, cy, dScaleR);
      grad.addColorStop(0, 'rgb(128,158,255)');
      grad.addColorStop(0.65, 'rgb(162,156,245)');
      grad.addColorStop(1, 'rgb(82,86,195)');
      dsnctx.beginPath();
      dsnctx.arc(cx, cy, dScaleR * 0.82, 0, Math.PI * 2);
      dsnctx.fillStyle = grad;
      dsnctx.fill();
    }
  }
  const dragonScaleNormal = new THREE.CanvasTexture(dScaleNormCanvas);
  dragonScaleNormal.wrapS = THREE.RepeatWrapping;
  dragonScaleNormal.wrapT = THREE.RepeatWrapping;
  dragonScaleNormal.repeat.set(3, 3);
  dragonScaleNormal.anisotropy = maxAnisotropy;

  // 2D. High-Def Mottled Dark Umber-Bronze Leathery Wing Membrane (512x512)
  const wingCanvas = document.createElement('canvas');
  wingCanvas.width = 512;
  wingCanvas.height = 512;
  const wctx = wingCanvas.getContext('2d')!;
  const wingBaseGrad = wctx.createLinearGradient(0, 0, 512, 512);
  wingBaseGrad.addColorStop(0, '#442b22');
  wingBaseGrad.addColorStop(0.45, '#684333');
  wingBaseGrad.addColorStop(1, '#261813');
  wctx.fillStyle = wingBaseGrad;
  wctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 95; i++) {
    const x = (Math.sin(i * 29.1) * 0.5 + 0.5) * 512;
    const y = (Math.cos(i * 47.3) * 0.5 + 0.5) * 512;
    const r = 24 + (i % 5) * 18;
    const g = wctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 3 === 0 ? 'rgba(168, 92, 62, 0.36)' : 'rgba(22, 13, 10, 0.48)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    wctx.fillStyle = g;
    wctx.beginPath();
    wctx.arc(x, y, r, 0, Math.PI * 2);
    wctx.fill();
  }
  // Fine leather tension folds & crimson-umber vascular veins
  for (let v = 0; v < 28; v++) {
    const sx = (v / 27) * 512;
    wctx.strokeStyle = v % 3 === 0 ? 'rgba(148, 52, 38, 0.42)' : 'rgba(20, 12, 10, 0.58)';
    wctx.lineWidth = v % 3 === 0 ? 2.2 : 1.5;
    wctx.beginPath();
    wctx.moveTo(sx, 0);
    wctx.bezierCurveTo(
      sx + Math.sin(v * 2.1) * 44,
      170,
      sx - Math.cos(v * 1.7) * 44,
      340,
      sx + Math.sin(v * 3.1) * 28,
      512
    );
    wctx.stroke();
  }
  const dragonWingAlbedo = new THREE.CanvasTexture(wingCanvas);
  dragonWingAlbedo.wrapS = THREE.RepeatWrapping;
  dragonWingAlbedo.wrapT = THREE.RepeatWrapping;
  dragonWingAlbedo.colorSpace = THREE.SRGBColorSpace;
  dragonWingAlbedo.anisotropy = maxAnisotropy;

  const wingNormCanvas = document.createElement('canvas');
  wingNormCanvas.width = 512;
  wingNormCanvas.height = 512;
  const wnctx = wingNormCanvas.getContext('2d')!;
  wnctx.fillStyle = 'rgb(128,128,255)';
  wnctx.fillRect(0, 0, 512, 512);
  for (let v = 0; v < 28; v++) {
    const sx = (v / 27) * 512;
    wnctx.strokeStyle = 'rgb(165,146,246)';
    wnctx.lineWidth = 3.2;
    wnctx.beginPath();
    wnctx.moveTo(sx, 0);
    wnctx.bezierCurveTo(
      sx + Math.sin(v * 2.1) * 44,
      170,
      sx - Math.cos(v * 1.7) * 44,
      340,
      sx + Math.sin(v * 3.1) * 28,
      512
    );
    wnctx.stroke();
  }
  const dragonWingNormal = new THREE.CanvasTexture(wingNormCanvas);
  dragonWingNormal.wrapS = THREE.RepeatWrapping;
  dragonWingNormal.wrapT = THREE.RepeatWrapping;
  dragonWingNormal.anisotropy = maxAnisotropy;

  // 2E. Carved Basalt & Ancient Strata Stone Maps (for Monoliths, Canyon Cliffs, Sky Islands)
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 512;
  stoneCanvas.height = 512;
  const stctx = stoneCanvas.getContext('2d')!;
  stctx.fillStyle = '#2d3b4e';
  stctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 120; i++) {
    const x = (Math.sin(i * 17.7) * 0.5 + 0.5) * 512;
    const y = (Math.cos(i * 31.3) * 0.5 + 0.5) * 512;
    const r = 16 + (i % 6) * 14;
    const g = stctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(92, 114, 145, 0.28)' : 'rgba(18, 25, 36, 0.42)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    stctx.fillStyle = g;
    stctx.beginPath();
    stctx.arc(x, y, r, 0, Math.PI * 2);
    stctx.fill();
  }
  // Horizontal sedimentary rock seams + angular fractures
  for (let y = 24; y < 512; y += 44) {
    stctx.strokeStyle = 'rgba(12, 18, 28, 0.55)';
    stctx.lineWidth = 2;
    stctx.beginPath();
    stctx.moveTo(0, y);
    for (let x = 32; x <= 512; x += 32) {
      stctx.lineTo(x, y + Math.sin(x * 0.05 + y) * 5);
    }
    stctx.stroke();
    stctx.strokeStyle = 'rgba(148, 178, 214, 0.16)';
    stctx.lineWidth = 1;
    stctx.beginPath();
    stctx.moveTo(0, y + 2);
    for (let x = 32; x <= 512; x += 32) {
      stctx.lineTo(x, y + 2 + Math.sin(x * 0.05 + y) * 5);
    }
    stctx.stroke();
  }
  const stoneAlbedo = new THREE.CanvasTexture(stoneCanvas);
  stoneAlbedo.wrapS = THREE.RepeatWrapping;
  stoneAlbedo.wrapT = THREE.RepeatWrapping;
  stoneAlbedo.repeat.set(2, 3);
  stoneAlbedo.colorSpace = THREE.SRGBColorSpace;
  stoneAlbedo.anisotropy = maxAnisotropy;

  const stoneNormCanvas = document.createElement('canvas');
  stoneNormCanvas.width = 512;
  stoneNormCanvas.height = 512;
  const stnctx = stoneNormCanvas.getContext('2d')!;
  stnctx.fillStyle = 'rgb(128,128,255)';
  stnctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    const x = (Math.sin(i * 17.7) * 0.5 + 0.5) * 512;
    const y = (Math.cos(i * 31.3) * 0.5 + 0.5) * 512;
    const r = 14 + (i % 5) * 12;
    const g = stnctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgb(148,144,248)' : 'rgb(108,112,248)');
    g.addColorStop(1, 'rgb(128,128,255)');
    stnctx.fillStyle = g;
    stnctx.beginPath();
    stnctx.arc(x, y, r, 0, Math.PI * 2);
    stnctx.fill();
  }
  for (let y = 24; y < 512; y += 44) {
    stnctx.strokeStyle = 'rgb(96,90,225)';
    stnctx.lineWidth = 3;
    stnctx.beginPath();
    stnctx.moveTo(0, y);
    for (let x = 32; x <= 512; x += 32) {
      stnctx.lineTo(x, y + Math.sin(x * 0.05 + y) * 5);
    }
    stnctx.stroke();
  }
  const stoneNormal = new THREE.CanvasTexture(stoneNormCanvas);
  stoneNormal.wrapS = THREE.RepeatWrapping;
  stoneNormal.wrapT = THREE.RepeatWrapping;
  stoneNormal.repeat.set(2, 3);
  stoneNormal.anisotropy = maxAnisotropy;

  // 3A. Surreal Obsidian-Marble Floor Albedo (intricate inlaid sacred runes + dark veined marble)
  const floorAlbCanvas = document.createElement('canvas');
  floorAlbCanvas.width = 512;
  floorAlbCanvas.height = 512;
  const factx = floorAlbCanvas.getContext('2d')!;
  factx.fillStyle = '#121e2e';
  factx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 64; i++) {
    const x = (Math.sin(i * 19.31) * 0.5 + 0.5) * 512;
    const y = (Math.cos(i * 43.17) * 0.5 + 0.5) * 512;
    const r = 34 + (i % 5) * 28;
    const grad = factx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(56,189,248,0.22)' : 'rgba(245,158,11,0.16)');
    grad.addColorStop(0.55, 'rgba(26,44,68,0.18)');
    grad.addColorStop(1, 'rgba(18,30,46,0)');
    factx.fillStyle = grad;
    factx.beginPath();
    factx.arc(x, y, r, 0, Math.PI * 2);
    factx.fill();
  }
  // Primary and diagonal bevel stonework seams
  factx.strokeStyle = 'rgba(148, 210, 235, 0.28)';
  factx.lineWidth = 2;
  for (let p = 0; p < 512; p += 128) {
    factx.beginPath();
    factx.moveTo(p, 0);
    factx.lineTo(p, 512);
    factx.stroke();
    factx.beginPath();
    factx.moveTo(0, p);
    factx.lineTo(512, p);
    factx.stroke();
  }
  factx.strokeStyle = 'rgba(251, 191, 36, 0.18)';
  factx.lineWidth = 1.25;
  for (let gx = 64; gx < 512; gx += 128) {
    for (let gy = 64; gy < 512; gy += 128) {
      factx.beginPath();
      factx.arc(gx, gy, 36, 0, Math.PI * 2);
      factx.stroke();
      factx.beginPath();
      factx.arc(gx, gy, 18, 0, Math.PI * 2);
      factx.stroke();
    }
  }
  const floorAlbedo = new THREE.CanvasTexture(floorAlbCanvas);
  floorAlbedo.wrapS = THREE.RepeatWrapping;
  floorAlbedo.wrapT = THREE.RepeatWrapping;
  floorAlbedo.repeat.set(22, 22);
  floorAlbedo.colorSpace = THREE.SRGBColorSpace;
  floorAlbedo.anisotropy = maxAnisotropy;

  // 3B. Floor Emissive Map (luminous geometric seams + golden rune nodes)
  const floorEmissiveCanvas = document.createElement('canvas');
  floorEmissiveCanvas.width = 512;
  floorEmissiveCanvas.height = 512;
  const fectx = floorEmissiveCanvas.getContext('2d')!;
  fectx.fillStyle = '#000000';
  fectx.fillRect(0, 0, 512, 512);
  fectx.strokeStyle = 'rgba(110, 231, 220, 0.36)';
  fectx.lineWidth = 1.8;
  for (let p = 0; p < 512; p += 128) {
    fectx.beginPath();
    fectx.moveTo(p, 0);
    fectx.lineTo(p, 512);
    fectx.stroke();
    fectx.beginPath();
    fectx.moveTo(0, p);
    fectx.lineTo(512, p);
    fectx.stroke();
  }
  for (let gx = 64; gx < 512; gx += 128) {
    for (let gy = 64; gy < 512; gy += 128) {
      fectx.strokeStyle = 'rgba(94, 234, 212, 0.16)';
      fectx.lineWidth = 1.2;
      fectx.beginPath();
      fectx.arc(gx, gy, 36, 0, Math.PI * 2);
      fectx.stroke();
      fectx.fillStyle = 'rgba(251, 191, 36, 0.38)';
      fectx.beginPath();
      fectx.arc(gx, gy, 4.0, 0, Math.PI * 2);
      fectx.fill();
    }
  }
  const floorEmissive = new THREE.CanvasTexture(floorEmissiveCanvas);
  floorEmissive.wrapS = THREE.RepeatWrapping;
  floorEmissive.wrapT = THREE.RepeatWrapping;
  floorEmissive.repeat.set(22, 22);
  floorEmissive.colorSpace = THREE.SRGBColorSpace;
  floorEmissive.anisotropy = maxAnisotropy;

  // 3C. Surreal Wet-Obsidian Specular Puddle Roughness Map
  const floorRoughCanvas = document.createElement('canvas');
  floorRoughCanvas.width = 512;
  floorRoughCanvas.height = 512;
  const frctx = floorRoughCanvas.getContext('2d')!;
  frctx.fillStyle = '#4c4c4c'; // matte stone base
  frctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 65; i++) {
    const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * 512;
    const y = (Math.cos(i * 78.233) * 0.5 + 0.5) * 512;
    const r = 34 + (i % 5) * 28;
    const g = frctx.createRadialGradient(x, y, 2, x, y, r);
    // Dark pixels = smooth specular wet puddles; mid-grey = textured stone
    g.addColorStop(0, i % 3 === 0 ? 'rgba(20,20,20,0.85)' : 'rgba(135,135,135,0.45)');
    g.addColorStop(0.65, 'rgba(62,62,62,0.28)');
    g.addColorStop(1, 'rgba(76,76,76,0)');
    frctx.fillStyle = g;
    frctx.beginPath();
    frctx.arc(x, y, r, 0, Math.PI * 2);
    frctx.fill();
  }
  const floorRoughness = new THREE.CanvasTexture(floorRoughCanvas);
  floorRoughness.wrapS = THREE.RepeatWrapping;
  floorRoughness.wrapT = THREE.RepeatWrapping;
  floorRoughness.repeat.set(22, 22);
  floorRoughness.anisotropy = maxAnisotropy;

  // 4. Floor Normal Ripples & Carved Stone Tile Bevels
  const floorNormCanvas = document.createElement('canvas');
  floorNormCanvas.width = 512;
  floorNormCanvas.height = 512;
  const fnctx = floorNormCanvas.getContext('2d')!;
  fnctx.fillStyle = 'rgb(128,128,255)';
  fnctx.fillRect(0, 0, 512, 512);
  for (let p = 0; p < 512; p += 128) {
    fnctx.strokeStyle = 'rgb(92,128,235)';
    fnctx.lineWidth = 4;
    fnctx.beginPath();
    fnctx.moveTo(p, 0);
    fnctx.lineTo(p, 512);
    fnctx.stroke();
    fnctx.strokeStyle = 'rgb(128,92,235)';
    fnctx.beginPath();
    fnctx.moveTo(0, p);
    fnctx.lineTo(512, p);
    fnctx.stroke();
  }
  for (let i = 0; i < 45; i++) {
    const x = (i * 97) % 512;
    const y = (i * 151) % 512;
    const r = 24 + (i % 4) * 18;
    const g = fnctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgb(128,128,255)');
    g.addColorStop(0.5, 'rgb(146,136,248)');
    g.addColorStop(0.85, 'rgb(112,120,248)');
    g.addColorStop(1, 'rgb(128,128,255)');
    fnctx.fillStyle = g;
    fnctx.beginPath();
    fnctx.arc(x, y, r, 0, Math.PI * 2);
    fnctx.fill();
  }
  const floorNormal = new THREE.CanvasTexture(floorNormCanvas);
  floorNormal.wrapS = THREE.RepeatWrapping;
  floorNormal.wrapT = THREE.RepeatWrapping;
  floorNormal.repeat.set(22, 22);
  floorNormal.anisotropy = maxAnisotropy;

  // 4B. Sector 09 Industrial Dark Gunmetal Floor Plating (Albedo, Normal, Roughness)
  const sfCanvas = document.createElement('canvas');
  sfCanvas.width = 512;
  sfCanvas.height = 512;
  const sfctx = sfCanvas.getContext('2d')!;
  sfctx.fillStyle = '#1b212a';
  sfctx.fillRect(0, 0, 512, 512);
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const px = tx * 128;
      const py = ty * 128;
      const shade = ((tx + ty) % 2 === 0 ? 30 : 25) + ((tx * 7 + ty * 13) % 5);
      sfctx.fillStyle = `rgb(${shade}, ${shade + 5}, ${shade + 12})`;
      sfctx.fillRect(px + 3, py + 3, 122, 122);
      // Inner recessed plate bevel
      sfctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      sfctx.lineWidth = 1.5;
      sfctx.strokeRect(px + 8, py + 8, 112, 112);
      // Corner rivets
      sfctx.fillStyle = 'rgba(203, 213, 225, 0.25)';
      const rivets = [
        [px + 13, py + 13],
        [px + 115, py + 13],
        [px + 13, py + 115],
        [px + 115, py + 115],
      ];
      for (const [rx, ry] of rivets) {
        sfctx.beginPath();
        sfctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
        sfctx.fill();
      }
      // Subtle diagonal diamond tread micro-bars
      sfctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      sfctx.lineWidth = 2;
      for (let d = 24; d < 110; d += 22) {
        sfctx.beginPath();
        sfctx.moveTo(px + d, py + 18);
        sfctx.lineTo(px + d + 10, py + 28);
        sfctx.stroke();
      }
    }
  }
  const sectorFloorAlbedo = new THREE.CanvasTexture(sfCanvas);
  sectorFloorAlbedo.wrapS = THREE.RepeatWrapping;
  sectorFloorAlbedo.wrapT = THREE.RepeatWrapping;
  sectorFloorAlbedo.repeat.set(44, 44);
  sectorFloorAlbedo.colorSpace = THREE.SRGBColorSpace;
  sectorFloorAlbedo.anisotropy = maxAnisotropy;

  const sfNormCanvas = document.createElement('canvas');
  sfNormCanvas.width = 512;
  sfNormCanvas.height = 512;
  const sfnctx = sfNormCanvas.getContext('2d')!;
  sfnctx.fillStyle = 'rgb(128,128,255)';
  sfnctx.fillRect(0, 0, 512, 512);
  for (let p = 0; p < 512; p += 128) {
    sfnctx.strokeStyle = 'rgb(88,128,225)';
    sfnctx.lineWidth = 5;
    sfnctx.beginPath();
    sfnctx.moveTo(p, 0);
    sfnctx.lineTo(p, 512);
    sfnctx.stroke();
    sfnctx.strokeStyle = 'rgb(128,88,225)';
    sfnctx.beginPath();
    sfnctx.moveTo(0, p);
    sfnctx.lineTo(512, p);
    sfnctx.stroke();
  }
  const sectorFloorNormal = new THREE.CanvasTexture(sfNormCanvas);
  sectorFloorNormal.wrapS = THREE.RepeatWrapping;
  sectorFloorNormal.wrapT = THREE.RepeatWrapping;
  sectorFloorNormal.repeat.set(44, 44);
  sectorFloorNormal.anisotropy = maxAnisotropy;

  const sfRoughCanvas = document.createElement('canvas');
  sfRoughCanvas.width = 256;
  sfRoughCanvas.height = 256;
  const sfrctx = sfRoughCanvas.getContext('2d')!;
  sfrctx.fillStyle = '#9a9a9a';
  sfrctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 28; i++) {
    const gx = ((i * 53) % 256);
    const gy = ((i * 97) % 256);
    const gr = 18 + (i % 4) * 14;
    const g = sfrctx.createRadialGradient(gx, gy, 2, gx, gy, gr);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(42,42,42,0.85)' : 'rgba(195,195,195,0.4)');
    g.addColorStop(1, 'rgba(154,154,154,0)');
    sfrctx.fillStyle = g;
    sfrctx.beginPath();
    sfrctx.arc(gx, gy, gr, 0, Math.PI * 2);
    sfrctx.fill();
  }
  const sectorFloorRoughness = new THREE.CanvasTexture(sfRoughCanvas);
  sectorFloorRoughness.wrapS = THREE.RepeatWrapping;
  sectorFloorRoughness.wrapT = THREE.RepeatWrapping;
  sectorFloorRoughness.repeat.set(44, 44);
  sectorFloorRoughness.anisotropy = maxAnisotropy;

  // 4C. Recessed Industrial Metal Floor Grate + Sub-Floor Amber/Cyan Underglow
  const grateCanvas = document.createElement('canvas');
  grateCanvas.width = 256;
  grateCanvas.height = 256;
  const grctx = grateCanvas.getContext('2d')!;
  grctx.fillStyle = '#070c12';
  grctx.fillRect(0, 0, 256, 256);
  // Faint sub-floor glowing conduit strips beneath grate
  grctx.fillStyle = 'rgba(245, 158, 11, 0.34)';
  grctx.fillRect(36, 0, 22, 256);
  grctx.fillStyle = 'rgba(34, 211, 238, 0.32)';
  grctx.fillRect(198, 0, 22, 256);
  // Crisp steel grate bars
  grctx.fillStyle = '#26303d';
  for (let x = 0; x < 256; x += 24) {
    grctx.fillRect(x, 0, 8, 256);
  }
  for (let y = 0; y < 256; y += 32) {
    grctx.fillRect(0, y, 256, 10);
  }
  grctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  grctx.lineWidth = 1.5;
  grctx.strokeRect(2, 2, 252, 252);
  const sectorGrateAlbedo = new THREE.CanvasTexture(grateCanvas);
  sectorGrateAlbedo.wrapS = THREE.RepeatWrapping;
  sectorGrateAlbedo.wrapT = THREE.RepeatWrapping;
  sectorGrateAlbedo.repeat.set(2, 2);
  sectorGrateAlbedo.colorSpace = THREE.SRGBColorSpace;
  sectorGrateAlbedo.anisotropy = maxAnisotropy;

  const grateEmCanvas = document.createElement('canvas');
  grateEmCanvas.width = 256;
  grateEmCanvas.height = 256;
  const grectx = grateEmCanvas.getContext('2d')!;
  grectx.fillStyle = '#000000';
  grectx.fillRect(0, 0, 256, 256);
  grectx.fillStyle = 'rgba(245, 158, 11, 0.65)';
  grectx.fillRect(38, 0, 18, 256);
  grectx.fillStyle = 'rgba(34, 211, 238, 0.65)';
  grectx.fillRect(200, 0, 18, 256);
  grectx.fillStyle = '#000000';
  for (let x = 0; x < 256; x += 24) {
    grectx.fillRect(x, 0, 9, 256);
  }
  for (let y = 0; y < 256; y += 32) {
    grectx.fillRect(0, y, 256, 11);
  }
  const sectorGrateEmissive = new THREE.CanvasTexture(grateEmCanvas);
  sectorGrateEmissive.wrapS = THREE.RepeatWrapping;
  sectorGrateEmissive.wrapT = THREE.RepeatWrapping;
  sectorGrateEmissive.repeat.set(2, 2);
  sectorGrateEmissive.colorSpace = THREE.SRGBColorSpace;
  sectorGrateEmissive.anisotropy = maxAnisotropy;

  // 4D. Black-and-Yellow Diagonal Industrial Hazard Stripes
  const hazCanvas = document.createElement('canvas');
  hazCanvas.width = 256;
  hazCanvas.height = 256;
  const hzctx = hazCanvas.getContext('2d')!;
  hzctx.fillStyle = '#111827';
  hzctx.fillRect(0, 0, 256, 256);
  hzctx.fillStyle = '#eab308';
  for (let i = -256; i < 512; i += 64) {
    hzctx.beginPath();
    hzctx.moveTo(i, 0);
    hzctx.lineTo(i + 32, 0);
    hzctx.lineTo(i + 288, 256);
    hzctx.lineTo(i + 256, 256);
    hzctx.closePath();
    hzctx.fill();
  }
  hzctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let s = 0; s < 256; s += 16) {
    hzctx.fillRect(0, s, 256, 3);
  }
  const hazardStripeAlbedo = new THREE.CanvasTexture(hazCanvas);
  hazardStripeAlbedo.wrapS = THREE.RepeatWrapping;
  hazardStripeAlbedo.wrapT = THREE.RepeatWrapping;
  hazardStripeAlbedo.repeat.set(64, 1);
  hazardStripeAlbedo.colorSpace = THREE.SRGBColorSpace;
  hazardStripeAlbedo.anisotropy = maxAnisotropy;

  // 4E. Reinforced Industrial Bulkhead Wall Panels (Albedo + Normal)
  const wallCanvas = document.createElement('canvas');
  wallCanvas.width = 512;
  wallCanvas.height = 512;
  const wlctx = wallCanvas.getContext('2d')!;
  wlctx.fillStyle = '#1b2430';
  wlctx.fillRect(0, 0, 512, 512);
  for (let col = 0; col < 4; col++) {
    const bx = col * 128;
    wlctx.fillStyle = col % 2 === 0 ? '#232e3d' : '#1f2937';
    wlctx.fillRect(bx + 6, 8, 116, 496);
    wlctx.fillStyle = '#141c26';
    wlctx.fillRect(bx + 18, 40, 92, 160);
    wlctx.fillRect(bx + 18, 230, 92, 160);
    wlctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    wlctx.lineWidth = 2;
    wlctx.strokeRect(bx + 6, 8, 116, 496);
  }
  // Horizontal reinforcement girder band
  wlctx.fillStyle = '#131922';
  wlctx.fillRect(0, 412, 512, 100);
  wlctx.fillStyle = 'rgba(234, 179, 8, 0.72)';
  wlctx.fillRect(0, 410, 512, 6);
  const bulkheadWallAlbedo = new THREE.CanvasTexture(wallCanvas);
  bulkheadWallAlbedo.wrapS = THREE.RepeatWrapping;
  bulkheadWallAlbedo.wrapT = THREE.RepeatWrapping;
  bulkheadWallAlbedo.repeat.set(12, 2);
  bulkheadWallAlbedo.colorSpace = THREE.SRGBColorSpace;
  bulkheadWallAlbedo.anisotropy = maxAnisotropy;

  const wallNormCanvas = document.createElement('canvas');
  wallNormCanvas.width = 512;
  wallNormCanvas.height = 512;
  const wlnctx = wallNormCanvas.getContext('2d')!;
  wlnctx.fillStyle = 'rgb(128,128,255)';
  wlnctx.fillRect(0, 0, 512, 512);
  for (let col = 0; col < 4; col++) {
    const bx = col * 128;
    wlnctx.strokeStyle = 'rgb(96,128,230)';
    wlnctx.lineWidth = 6;
    wlnctx.strokeRect(bx + 6, 8, 116, 496);
    wlnctx.strokeStyle = 'rgb(156,156,238)';
    wlnctx.lineWidth = 3;
    wlnctx.strokeRect(bx + 18, 40, 92, 160);
    wlnctx.strokeRect(bx + 18, 230, 92, 160);
  }
  const bulkheadWallNormal = new THREE.CanvasTexture(wallNormCanvas);
  bulkheadWallNormal.wrapS = THREE.RepeatWrapping;
  bulkheadWallNormal.wrapT = THREE.RepeatWrapping;
  bulkheadWallNormal.repeat.set(12, 2);
  bulkheadWallNormal.anisotropy = maxAnisotropy;

  // 4F. Crisp Yellow Biohazard Warning Placard Decal
  const bioCanvas = document.createElement('canvas');
  bioCanvas.width = 256;
  bioCanvas.height = 256;
  const bctx = bioCanvas.getContext('2d')!;
  bctx.fillStyle = '#eab308';
  bctx.fillRect(0, 0, 256, 256);
  bctx.strokeStyle = '#0f172a';
  bctx.lineWidth = 14;
  bctx.strokeRect(10, 10, 236, 236);
  // Biohazard trefoil emblem
  bctx.strokeStyle = '#0f172a';
  bctx.lineWidth = 11;
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 - Math.PI / 2;
    bctx.beginPath();
    bctx.arc(128 + Math.cos(a) * 28, 108 + Math.sin(a) * 28, 32, 0, Math.PI * 2);
    bctx.stroke();
  }
  bctx.fillStyle = '#eab308';
  bctx.beginPath();
  bctx.arc(128, 108, 14, 0, Math.PI * 2);
  bctx.fill();
  bctx.strokeStyle = '#0f172a';
  bctx.lineWidth = 6;
  bctx.beginPath();
  bctx.arc(128, 108, 14, 0, Math.PI * 2);
  bctx.stroke();
  // Label bar
  bctx.fillStyle = '#0f172a';
  bctx.fillRect(24, 186, 208, 44);
  bctx.fillStyle = '#facc15';
  bctx.font = 'bold 26px monospace';
  bctx.textAlign = 'center';
  bctx.textBaseline = 'middle';
  bctx.fillText('SECTOR 09', 128, 209);
  const biohazardDecal = new THREE.CanvasTexture(bioCanvas);
  biohazardDecal.colorSpace = THREE.SRGBColorSpace;
  biohazardDecal.anisotropy = maxAnisotropy;

  // 4G. Server / Control Console Telemetry Monitor
  const conCanvas = document.createElement('canvas');
  conCanvas.width = 256;
  conCanvas.height = 128;
  const cctx = conCanvas.getContext('2d')!;
  cctx.fillStyle = '#06131c';
  cctx.fillRect(0, 0, 256, 128);
  cctx.strokeStyle = '#22d3ee';
  cctx.lineWidth = 3;
  cctx.strokeRect(4, 4, 248, 120);
  cctx.fillStyle = '#22d3ee';
  cctx.font = 'bold 16px monospace';
  cctx.fillText('VAT CONTAINMENT 09', 16, 28);
  cctx.fillStyle = '#ef4444';
  cctx.fillRect(16, 42, 92, 16);
  cctx.fillStyle = '#ffffff';
  cctx.font = 'bold 11px monospace';
  cctx.fillText('BREACH ALERT', 22, 54);
  cctx.strokeStyle = '#22c55e';
  cctx.lineWidth = 2;
  cctx.beginPath();
  for (let x = 16; x < 240; x += 8) {
    const wy = 92 + Math.sin(x * 0.14) * 16;
    if (x === 16) cctx.moveTo(x, wy);
    else cctx.lineTo(x, wy);
  }
  cctx.stroke();
  const consoleScreenAlbedo = new THREE.CanvasTexture(conCanvas);
  consoleScreenAlbedo.colorSpace = THREE.SRGBColorSpace;
  consoleScreenAlbedo.anisotropy = maxAnisotropy;

  // 5. Soft Radial Glow Sprite (for atmospheric spores/particles)
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 128;
  glowCanvas.height = 128;
  const gctx = glowCanvas.getContext('2d')!;
  const glowGrad = gctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  glowGrad.addColorStop(0, 'rgba(255,255,255,1)');
  glowGrad.addColorStop(0.3, 'rgba(255,255,255,0.65)');
  glowGrad.addColorStop(0.7, 'rgba(255,255,255,0.12)');
  glowGrad.addColorStop(1, 'rgba(255,255,255,0)');
  gctx.fillStyle = glowGrad;
  gctx.fillRect(0, 0, 128, 128);
  const glowSprite = new THREE.CanvasTexture(glowCanvas);
  glowSprite.colorSpace = THREE.SRGBColorSpace;

  // 5B. Additive Optical Halo Sprite (Zero-pass selective bloom effect!)
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 128;
  haloCanvas.height = 128;
  const hctx = haloCanvas.getContext('2d')!;
  const hGrad = hctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  hGrad.addColorStop(0, 'rgba(255,255,255,0.95)');
  hGrad.addColorStop(0.22, 'rgba(255,255,255,0.45)');
  hGrad.addColorStop(0.55, 'rgba(255,255,255,0.12)');
  hGrad.addColorStop(1, 'rgba(255,255,255,0)');
  hctx.fillStyle = hGrad;
  hctx.fillRect(0, 0, 128, 128);
  const haloSprite = new THREE.CanvasTexture(haloCanvas);
  haloSprite.colorSpace = THREE.SRGBColorSpace;

  // 6. Soft Contact Shadow Texture
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shctx = shadowCanvas.getContext('2d')!;
  const shGrad = shctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(0,0,0,0.78)');
  shGrad.addColorStop(0.55, 'rgba(0,0,0,0.3)');
  shGrad.addColorStop(1, 'rgba(0,0,0,0)');
  shctx.fillStyle = shGrad;
  shctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);

  return {
    scaleAlbedo,
    scaleNormal,
    dragonScaleAlbedo,
    dragonScaleNormal,
    dragonWingAlbedo,
    dragonWingNormal,
    stoneAlbedo,
    stoneNormal,
    floorAlbedo,
    floorEmissive,
    floorRoughness,
    floorNormal,
    sectorFloorAlbedo,
    sectorFloorNormal,
    sectorFloorRoughness,
    sectorGrateAlbedo,
    sectorGrateEmissive,
    hazardStripeAlbedo,
    bulkheadWallAlbedo,
    bulkheadWallNormal,
    biohazardDecal,
    consoleScreenAlbedo,
    glowSprite,
    haloSprite,
    contactShadow,
    dispose: () => {
      scaleAlbedo.dispose();
      scaleNormal.dispose();
      dragonScaleAlbedo.dispose();
      dragonScaleNormal.dispose();
      dragonWingAlbedo.dispose();
      dragonWingNormal.dispose();
      stoneAlbedo.dispose();
      stoneNormal.dispose();
      floorAlbedo.dispose();
      floorEmissive.dispose();
      floorRoughness.dispose();
      floorNormal.dispose();
      sectorFloorAlbedo.dispose();
      sectorFloorNormal.dispose();
      sectorFloorRoughness.dispose();
      sectorGrateAlbedo.dispose();
      sectorGrateEmissive.dispose();
      hazardStripeAlbedo.dispose();
      bulkheadWallAlbedo.dispose();
      bulkheadWallNormal.dispose();
      biohazardDecal.dispose();
      consoleScreenAlbedo.dispose();
      glowSprite.dispose();
      haloSprite.dispose();
      contactShadow.dispose();
    },
  };
}
