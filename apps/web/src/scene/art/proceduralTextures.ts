import * as THREE from 'three';

/**
 * Lightweight deterministic 2D value noise for procedural textures.
 */
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function makeCanvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  repeat = 1
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

let cachedGrassTex: THREE.CanvasTexture | null | undefined;
let cachedStoneTex: THREE.CanvasTexture | null | undefined;
let cachedMarbleTex: THREE.CanvasTexture | null | undefined;

export function getGrassTexture(): THREE.CanvasTexture | null {
  if (cachedGrassTex !== undefined) return cachedGrassTex;
  cachedGrassTex = makeCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#24723d';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 1400; i++) {
        const x = hash2(i, 1) * s;
        const y = hash2(i, 2) * s;
        const r = 2 + hash2(i, 3) * 7;
        const g = 95 + Math.floor(hash2(i, 4) * 65);
        ctx.fillStyle = `rgba(34, ${g}, 52, 0.28)`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle wildflower / moss flecks
      for (let i = 0; i < 90; i++) {
        const x = hash2(i, 7) * s;
        const y = hash2(i, 8) * s;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(250, 204, 21, 0.35)' : 'rgba(134, 239, 172, 0.25)';
        ctx.fillRect(x, y, 2, 2);
      }
    },
    3
  );
  return cachedGrassTex;
}

export function getStoneTexture(): THREE.CanvasTexture | null {
  if (cachedStoneTex !== undefined) return cachedStoneTex;
  cachedStoneTex = makeCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 0, s, s);
      // Horizontal sedimentary strata & cracks
      for (let y = 0; y < s; y += 8) {
        const shade = 55 + Math.floor(hash2(y, 11) * 40);
        ctx.fillStyle = `rgba(${shade}, ${shade + 10}, ${shade + 22}, 0.35)`;
        ctx.fillRect(0, y, s, 6);
      }
      for (let i = 0; i < 550; i++) {
        const x = hash2(i, 21) * s;
        const y = hash2(i, 22) * s;
        const w = 6 + hash2(i, 23) * 22;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(15, 23, 42, 0.22)' : 'rgba(203, 213, 225, 0.14)';
        ctx.fillRect(x, y, w, 2);
      }
    },
    2
  );
  return cachedStoneTex;
}

export function getRunicMarbleTexture(): THREE.CanvasTexture | null {
  if (cachedMarbleTex !== undefined) return cachedMarbleTex;
  cachedMarbleTex = makeCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 300; i++) {
        const x = hash2(i, 31) * s;
        const y = hash2(i, 32) * s;
        ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
        ctx.fillRect(x, y, 14, 2);
      }
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 3;
      ctx.strokeRect(14, 14, s - 28, s - 28);
    },
    1
  );
  return cachedMarbleTex;
}
