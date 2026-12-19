import * as THREE from 'three';

export type FaceMood = 'neutral' | 'happy' | 'unhappy' | 'picked';

const faceTextureCache = new Map<FaceMood, THREE.CanvasTexture>();
const badgeTextureCache = new Map<string, THREE.CanvasTexture>();

export function getFaceTexture(mood: FaceMood): THREE.CanvasTexture {
  const cached = faceTextureCache.get(mood);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const ink = '#2A221C';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft rosy cheeks
  const cheekAlpha = mood === 'happy' ? 0.52 : mood === 'unhappy' ? 0.16 : 0.34;
  ctx.fillStyle = `rgba(244, 126, 126, ${cheekAlpha})`;
  ctx.beginPath();
  ctx.ellipse(66, 148, 22, 13, 0, 0, Math.PI * 2);
  ctx.ellipse(190, 148, 22, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  if (mood === 'neutral') {
    // Glossy cozy dot eyes
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(88, 114, 14, 0, Math.PI * 2);
    ctx.arc(168, 114, 14, 0, Math.PI * 2);
    ctx.fill();

    // Eye highlights
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(83, 108, 4.8, 0, Math.PI * 2);
    ctx.arc(163, 108, 4.8, 0, Math.PI * 2);
    ctx.fill();

    // Gentle curious smile
    ctx.strokeStyle = ink;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(128, 138, 22, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  } else if (mood === 'happy') {
    // Joyful squinting crescent eyes ^ ^
    ctx.strokeStyle = ink;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(88, 122, 18, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(168, 122, 18, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    // Big delighted open smile
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(128, 142, 26, 0.05 * Math.PI, 0.95 * Math.PI);
    ctx.closePath();
    ctx.fill();

    // Cute warm tongue accent
    ctx.fillStyle = '#F28A8A';
    ctx.beginPath();
    ctx.ellipse(128, 160, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'picked') {
    // Wide surprised eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(86, 112, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(170, 112, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(88, 113, 8.5, 0, Math.PI * 2);
    ctx.arc(168, 113, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Cute surprised "o" mouth
    ctx.strokeStyle = ink;
    ctx.fillStyle = '#E87A7A';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(128, 156, 14, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mood === 'unhappy') {
    // Furrowed expressive eyebrows + grumpy eyes
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(88, 122, 12, 0, Math.PI * 2);
    ctx.arc(168, 122, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(66, 94);
    ctx.lineTo(106, 108);
    ctx.moveTo(190, 94);
    ctx.lineTo(150, 108);
    ctx.stroke();

    // Wavy pouty frown
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(128, 172, 22, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();

    // Tiny cartoon sweat drop
    ctx.fillStyle = '#7DC4E4';
    ctx.strokeStyle = '#3C6E85';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(212, 74);
    ctx.quadraticCurveTo(226, 96, 212, 106);
    ctx.quadraticCurveTo(198, 96, 212, 74);
    ctx.fill();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  faceTextureCache.set(mood, tex);
  return tex;
}

export function getStatusBadgeTexture(status: 'happy' | 'unhappy'): THREE.CanvasTexture {
  const cached = badgeTextureCache.get(status);
  if (cached) return cached;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Pill bubble with warm espresso outline
  ctx.fillStyle = status === 'happy' ? '#58B376' : '#E05D53';
  ctx.strokeStyle = '#2B241E';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(64, 58, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bubble pointer tail
  ctx.beginPath();
  ctx.moveTo(52, 95);
  ctx.lineTo(64, 114);
  ctx.lineTo(76, 95);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Re-fill inner circle cleanly over tail seam
  ctx.beginPath();
  ctx.arc(64, 58, 38, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#FFFDF8';
  ctx.fillStyle = '#FFFDF8';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (status === 'happy') {
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(44, 58);
    ctx.lineTo(58, 72);
    ctx.lineTo(86, 44);
    ctx.stroke();
  } else {
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(64, 36);
    ctx.lineTo(64, 62);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(64, 78, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  badgeTextureCache.set(status, tex);
  return tex;
}

export function createCheckerTexture(
  colorA: string,
  colorB: string,
  squares = 8
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cell = size / squares;

  for (let y = 0; y < squares; y++) {
    for (let x = 0; x < squares; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? colorA : colorB;
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createWoodPlankTexture(baseColor: string, lineColor: string): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 3;
  const planks = 8;
  const step = size / planks;
  for (let i = 0; i <= planks; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * step);
    ctx.lineTo(size, i * step);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createForwardArrowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  ctx.fillStyle = 'rgba(76, 166, 158, 0.25)';
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3B827B';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(64, 92);
  ctx.lineTo(64, 38);
  ctx.moveTo(42, 58);
  ctx.lineTo(64, 36);
  ctx.lineTo(86, 58);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
