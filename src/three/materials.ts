import * as THREE from 'three';

export interface SparkMaterialSet {
  skin: THREE.MeshPhysicalMaterial;
  skinShade: THREE.MeshPhysicalMaterial;
  lip: THREE.MeshPhysicalMaterial;
  mouthInner: THREE.MeshStandardMaterial;
  hair: THREE.MeshPhysicalMaterial;
  eyeWhite: THREE.MeshStandardMaterial;
  eyeIris: THREE.MeshStandardMaterial;
  eyeDark: THREE.MeshBasicMaterial;
  eyeCornea: THREE.MeshPhysicalMaterial;
  glassesFrame: THREE.MeshPhysicalMaterial;
  glassesLens: THREE.MeshPhysicalMaterial;
  glassesMetal: THREE.MeshStandardMaterial;
  shirtMint: THREE.MeshStandardMaterial;
  hoodieCream: THREE.MeshStandardMaterial;
  hoodieShadow: THREE.MeshStandardMaterial;
  hoodieTrim: THREE.MeshStandardMaterial;
  strapBlue: THREE.MeshStandardMaterial;
  packBlueDark: THREE.MeshStandardMaterial;
  packRed: THREE.MeshStandardMaterial;
  agletYellow: THREE.MeshStandardMaterial;
  jeans: THREE.MeshStandardMaterial;
  denimStitch: THREE.MeshStandardMaterial;
  notebookCover: THREE.MeshStandardMaterial;
  notebookPages: THREE.MeshStandardMaterial;
  shoeSole: THREE.MeshStandardMaterial;
  shoeUpper: THREE.MeshStandardMaterial;
  robotCeramic: THREE.MeshPhysicalMaterial;
  robotCeramicShade: THREE.MeshStandardMaterial;
  robotMetal: THREE.MeshStandardMaterial;
  robotDarkFrame: THREE.MeshStandardMaterial;
  robotVisor: THREE.MeshPhysicalMaterial;
  robotCyanGlow: THREE.MeshStandardMaterial;
  floorStone: THREE.MeshStandardMaterial;
  wallTerracotta: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  sparkGold: THREE.MeshBasicMaterial;
  sparkWarmGlow: THREE.MeshBasicMaterial;
  textures: THREE.Texture[];
  dispose: () => void;
}

function makeWovenTexture(
  baseHex: string,
  accentHex: string,
  density: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.16;
    const step = Math.max(3, Math.floor(size / density));
    for (let y = 0; y < size; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
    for (let x = 0; x < size; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeSkinTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = size;
  mapCanvas.height = size;
  const ctx = mapCanvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F2B893';
    ctx.fillRect(0, 0, size, size);

    // Subtle Pixar subsurface warmth modulation
    const warmGrad = ctx.createRadialGradient(
      size * 0.5,
      size * 0.48,
      size * 0.08,
      size * 0.5,
      size * 0.5,
      size * 0.52
    );
    warmGrad.addColorStop(0, 'rgba(255, 198, 165, 0.25)');
    warmGrad.addColorStop(0.65, 'rgba(235, 150, 114, 0.12)');
    warmGrad.addColorStop(1, 'rgba(218, 134, 98, 0.18)');
    ctx.fillStyle = warmGrad;
    ctx.fillRect(0, 0, size, size);
  }

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d');
  if (bCtx) {
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3200; i++) {
      const x = (i * 73) % 256;
      const y = (i * 137) % 256;
      const v = 118 + ((i * 29) % 20);
      bCtx.fillStyle = `rgb(${v},${v},${v})`;
      bCtx.fillRect(x, y, 2, 2);
    }
  }

  const map = new THREE.CanvasTexture(mapCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(4, 4);
  bump.anisotropy = maxAnisotropy;

  return { map, bump };
}

function makeHairTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const bc = document.createElement('canvas');
  bc.width = size;
  bc.height = size;
  const bCtx = bc.getContext('2d');

  if (ctx && bCtx) {
    ctx.fillStyle = '#382117';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#787878';
    bCtx.fillRect(0, 0, size, size);

    for (let x = 0; x < size; x += 2) {
      const tone = (x * 17) % 5;
      ctx.fillStyle =
        tone === 0 ? '#27150D' : tone === 1 ? '#4C2E20' : tone === 2 ? '#593727' : '#3C2318';
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x, 0, 1.5, size);

      const bv = 95 + ((x * 31) % 70);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, 0, 1.5, size);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 1);
  map.anisotropy = maxAnisotropy;

  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2, 1);
  bump.anisotropy = maxAnisotropy;

  return { map, bump };
}

function makeIrisTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.46;

    ctx.fillStyle = '#183C47';
    ctx.fillRect(0, 0, size, size);

    const grad = ctx.createRadialGradient(cx, cy, r * 0.18, cx, cy, r);
    grad.addColorStop(0, '#725638');
    grad.addColorStop(0.28, '#2D7E8F');
    grad.addColorStop(0.7, '#3C9CAE');
    grad.addColorStop(0.88, '#1B4B57');
    grad.addColorStop(1, '#102C34');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Fine iris radial fibers
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(136, 218, 228, 0.25)' : 'rgba(20, 58, 68, 0.3)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.24, cy + Math.sin(a) * r * 0.24);
      ctx.lineTo(cx + Math.cos(a) * r * 0.86, cy + Math.sin(a) * r * 0.86);
      ctx.stroke();
    }

    // Crisp pupil
    ctx.fillStyle = '#0D1014';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Soft bright specular catchlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.beginPath();
    ctx.arc(cx - r * 0.22, cy - r * 0.24, r * 0.14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(cx + r * 0.2, cy + r * 0.22, r * 0.065, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeFabricTextures(
  baseHex: string,
  weaveHex: string,
  stitchHex: string,
  density: number,
  maxAnisotropy: number,
  addStitches = false
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const bc = document.createElement('canvas');
  bc.width = size;
  bc.height = size;
  const bCtx = bc.getContext('2d');

  if (ctx && bCtx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    const step = Math.max(3, Math.floor(size / density));
    ctx.strokeStyle = weaveHex;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.2;
    bCtx.strokeStyle = '#9E9E9E';
    bCtx.lineWidth = 1;
    bCtx.globalAlpha = 0.35;

    for (let y = 0; y < size; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(0, y);
      bCtx.lineTo(size, y);
      bCtx.stroke();
    }
    for (let x = 0; x < size; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(x, 0);
      bCtx.lineTo(x, size);
      bCtx.stroke();
    }

    if (addStitches) {
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = stitchHex;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(10, size);
      ctx.moveTo(size - 10, 0);
      ctx.lineTo(size - 10, size);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.anisotropy = maxAnisotropy;

  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(3, 3);
  bump.anisotropy = maxAnisotropy;

  return { map, bump };
}

function makeNotebookTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#6B9190';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#8DB3AE';
    ctx.fillRect(size * 0.22, 0, size * 0.18, size);
    ctx.fillStyle = '#537675';
    ctx.fillRect(0, 0, size * 0.12, size);
    ctx.fillStyle = '#DCE5DC';
    ctx.fillRect(size * 0.44, 0, size * 0.06, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.05,
      size / 2,
      size / 2,
      size * 0.48
    );
    grad.addColorStop(0, 'rgba(38, 12, 5, 0.52)');
    grad.addColorStop(0.55, 'rgba(65, 20, 8, 0.22)');
    grad.addColorStop(1, 'rgba(217, 84, 39, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSparkMaterials(maxAnisotropy: number): SparkMaterialSet {
  const textures: THREE.Texture[] = [];

  const skinPair = makeSkinTextures(maxAnisotropy);
  const hairPair = makeHairTextures(maxAnisotropy);
  const irisTex = makeIrisTexture(maxAnisotropy);
  const mintPair = makeFabricTextures('#79CE9E', '#4F9E73', '#5AB282', 52, maxAnisotropy);
  // Subtle light lavender-offwhite fleece with crisp stitching lines
  const hoodiePair = makeFabricTextures('#EDEAF2', '#CFC8DA', '#C8C1D4', 44, maxAnisotropy, true);
  const packPair = makeFabricTextures('#2B9BE0', '#186CA6', '#67C2F5', 56, maxAnisotropy, true);
  const jeansPair = makeFabricTextures('#243967', '#142242', '#D87242', 64, maxAnisotropy, true);
  const bookTex = makeNotebookTexture(maxAnisotropy);
  const floorTex = makeWovenTexture('#FBF7EE', '#E4DAC6', 24, maxAnisotropy);
  const shadowTex = makeContactShadowTexture();

  textures.push(
    skinPair.map,
    skinPair.bump,
    hairPair.map,
    hairPair.bump,
    irisTex,
    mintPair.map,
    mintPair.bump,
    hoodiePair.map,
    hoodiePair.bump,
    packPair.map,
    packPair.bump,
    jeansPair.map,
    jeansPair.bump,
    bookTex,
    floorTex,
    shadowTex
  );

  const skin = new THREE.MeshPhysicalMaterial({
    map: skinPair.map,
    bumpMap: skinPair.bump,
    bumpScale: 0.0018,
    roughness: 0.54,
    metalness: 0.0,
    sheen: 0.45,
    sheenColor: new THREE.Color(0xffd0b5),
    sheenRoughness: 0.68,
    clearcoat: 0.04,
    clearcoatRoughness: 0.6,
  });

  const skinShade = new THREE.MeshPhysicalMaterial({
    color: 0xdc9670,
    roughness: 0.6,
    metalness: 0.0,
    sheen: 0.3,
    sheenColor: new THREE.Color(0xf6b999),
    sheenRoughness: 0.72,
  });

  const lip = new THREE.MeshPhysicalMaterial({
    color: 0xc97664,
    roughness: 0.36,
    metalness: 0.0,
    clearcoat: 0.28,
    clearcoatRoughness: 0.35,
  });

  const mouthInner = new THREE.MeshStandardMaterial({
    color: 0x4f1c1d,
    roughness: 0.78,
    metalness: 0.0,
  });

  const hair = new THREE.MeshPhysicalMaterial({
    map: hairPair.map,
    bumpMap: hairPair.bump,
    bumpScale: 0.006,
    roughness: 0.44,
    metalness: 0.04,
    sheen: 0.42,
    sheenColor: new THREE.Color(0x885842),
    sheenRoughness: 0.48,
  });

  const eyeWhite = new THREE.MeshStandardMaterial({
    color: 0xfefcf8,
    roughness: 0.16,
    metalness: 0.0,
  });

  const eyeIris = new THREE.MeshStandardMaterial({
    map: irisTex,
    roughness: 0.18,
    metalness: 0.02,
  });

  const eyeDark = new THREE.MeshBasicMaterial({ color: 0x15181d });

  const eyeCornea = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.16,
    roughness: 0.02,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    depthWrite: false,
  });

  const glassesFrame = new THREE.MeshPhysicalMaterial({
    color: 0x15171c,
    roughness: 0.24,
    metalness: 0.14,
    clearcoat: 0.65,
    clearcoatRoughness: 0.14,
  });

  const glassesLens = new THREE.MeshPhysicalMaterial({
    color: 0xe6f7ff,
    transparent: true,
    opacity: 0.11,
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 1.0,
    depthWrite: false,
  });

  const glassesMetal = new THREE.MeshStandardMaterial({
    color: 0xd9dde2,
    roughness: 0.24,
    metalness: 0.88,
  });

  const shirtMint = new THREE.MeshStandardMaterial({
    map: mintPair.map,
    bumpMap: mintPair.bump,
    bumpScale: 0.0028,
    roughness: 0.84,
    metalness: 0.0,
  });

  const hoodieCream = new THREE.MeshStandardMaterial({
    map: hoodiePair.map,
    bumpMap: hoodiePair.bump,
    bumpScale: 0.0036,
    roughness: 0.86,
    metalness: 0.02,
  });

  const hoodieShadow = new THREE.MeshStandardMaterial({
    color: 0xd3ccde,
    bumpMap: hoodiePair.bump,
    bumpScale: 0.0032,
    roughness: 0.88,
    metalness: 0.02,
  });

  const hoodieTrim = new THREE.MeshStandardMaterial({
    color: 0x1c1f24,
    roughness: 0.58,
    metalness: 0.14,
  });

  const strapBlue = new THREE.MeshStandardMaterial({
    map: packPair.map,
    bumpMap: packPair.bump,
    bumpScale: 0.004,
    roughness: 0.66,
    metalness: 0.05,
  });

  const packBlueDark = new THREE.MeshStandardMaterial({
    color: 0x1a689f,
    bumpMap: packPair.bump,
    bumpScale: 0.004,
    roughness: 0.7,
    metalness: 0.06,
  });

  const packRed = new THREE.MeshStandardMaterial({
    color: 0xe33e46,
    roughness: 0.72,
    metalness: 0.04,
  });

  const agletYellow = new THREE.MeshStandardMaterial({
    color: 0xf2be24,
    roughness: 0.32,
    metalness: 0.28,
  });

  const jeans = new THREE.MeshStandardMaterial({
    map: jeansPair.map,
    bumpMap: jeansPair.bump,
    bumpScale: 0.0045,
    roughness: 0.85,
    metalness: 0.04,
  });

  const denimStitch = new THREE.MeshStandardMaterial({
    color: 0xd66d42,
    roughness: 0.6,
    metalness: 0.02,
  });

  const notebookCover = new THREE.MeshStandardMaterial({
    map: bookTex,
    roughness: 0.7,
    metalness: 0.04,
  });

  const notebookPages = new THREE.MeshStandardMaterial({
    color: 0xf2d144,
    roughness: 0.76,
    metalness: 0.02,
  });

  const shoeSole = new THREE.MeshStandardMaterial({
    color: 0xf4efe4,
    roughness: 0.68,
    metalness: 0.02,
  });

  const shoeUpper = new THREE.MeshStandardMaterial({
    color: 0x202736,
    roughness: 0.54,
    metalness: 0.08,
  });

  // --- ROBOT & ENVIRONMENT MATERIALS (PRESERVED IDENTICALLY) ---
  const robotCeramic = new THREE.MeshPhysicalMaterial({
    color: 0xf7f1dd,
    roughness: 0.22,
    metalness: 0.08,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });

  const robotCeramicShade = new THREE.MeshStandardMaterial({
    color: 0xdad1b6,
    roughness: 0.34,
    metalness: 0.14,
  });

  const robotMetal = new THREE.MeshStandardMaterial({
    color: 0x223036,
    roughness: 0.32,
    metalness: 0.82,
  });

  const robotDarkFrame = new THREE.MeshStandardMaterial({
    color: 0x151f23,
    roughness: 0.42,
    metalness: 0.65,
  });

  const robotVisor = new THREE.MeshPhysicalMaterial({
    color: 0x0d1b1e,
    roughness: 0.06,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });

  const robotCyanGlow = new THREE.MeshStandardMaterial({
    color: 0x45ffe5,
    emissive: 0x2ef2d8,
    emissiveIntensity: 2.1,
    roughness: 0.18,
    metalness: 0.05,
  });

  const floorStone = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.78,
    metalness: 0.02,
  });

  const wallTerracotta = new THREE.MeshStandardMaterial({
    color: 0xd95427,
    roughness: 0.94,
    metalness: 0.0,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.75,
  });

  const sparkGold = new THREE.MeshBasicMaterial({
    color: 0xfff0c4,
    transparent: true,
    opacity: 0.95,
  });

  const sparkWarmGlow = new THREE.MeshBasicMaterial({
    color: 0xffbe6b,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  });

  const allMats: THREE.Material[] = [
    skin,
    skinShade,
    lip,
    mouthInner,
    hair,
    eyeWhite,
    eyeIris,
    eyeDark,
    eyeCornea,
    glassesFrame,
    glassesLens,
    glassesMetal,
    shirtMint,
    hoodieCream,
    hoodieShadow,
    hoodieTrim,
    strapBlue,
    packBlueDark,
    packRed,
    agletYellow,
    jeans,
    denimStitch,
    notebookCover,
    notebookPages,
    shoeSole,
    shoeUpper,
    robotCeramic,
    robotCeramicShade,
    robotMetal,
    robotDarkFrame,
    robotVisor,
    robotCyanGlow,
    floorStone,
    wallTerracotta,
    contactShadow,
    sparkGold,
    sparkWarmGlow,
  ];

  return {
    skin,
    skinShade,
    lip,
    mouthInner,
    hair,
    eyeWhite,
    eyeIris,
    eyeDark,
    eyeCornea,
    glassesFrame,
    glassesLens,
    glassesMetal,
    shirtMint,
    hoodieCream,
    hoodieShadow,
    hoodieTrim,
    strapBlue,
    packBlueDark,
    packRed,
    agletYellow,
    jeans,
    denimStitch,
    notebookCover,
    notebookPages,
    shoeSole,
    shoeUpper,
    robotCeramic,
    robotCeramicShade,
    robotMetal,
    robotDarkFrame,
    robotVisor,
    robotCyanGlow,
    floorStone,
    wallTerracotta,
    contactShadow,
    sparkGold,
    sparkWarmGlow,
    textures,
    dispose: () => {
      allMats.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
