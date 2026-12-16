/**
 * Client-side HTML5 Canvas image services:
 * 1. Styled AI artwork generator (offline-safe PNG output)
 * 2. Background removal via border-sampled flood fill + alpha matting
 * 3. Object removal via masked/targeted neighbor-pixel inpainting
 */

const hashString = (str) => {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

const createSeededRandom = (seed) => {
  let state = seed || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

const STYLE_PALETTES = {
  Realistic: ['#0f172a', '#1e3a5f', '#d97706', '#f8fafc'],
  'Ghibli style': ['#3b82f6', '#7dd3fc', '#4ade80', '#fef08a'],
  'Anime style': ['#1e1b4b', '#7c3aed', '#ec4899', '#fde047'],
  'Cartoon style': ['#0284c7', '#fbbf24', '#ef4444', '#ffffff'],
  'Fantasy style': ['#1e1b4b', '#4c1d95', '#06b6d4', '#f59e0b'],
  'Realistic style': ['#111827', '#334155', '#ea580c', '#e2e8f0'],
  '3D style': ['#0f172a', '#2563eb', '#38bdf8', '#f472b6'],
  'Portrait style': ['#1f2937', '#6d28d9', '#f43f5e', '#fde68a'],
};

const postImageApi = async (url, payload, timeoutMs = 60000) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify(payload),
    });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
};

export const generateStyledImage = async ({ prompt, style }) => {
  const serverResult = await postImageApi('/api/ai/generate-image', { prompt, style });
  if (serverResult?.dataUrl) {
    return {
      dataUrl: serverResult.dataUrl,
      provider: serverResult.provider || 'openai',
    };
  }

  await new Promise((r) => setTimeout(r, 450));

  const size = 768;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const rand = createSeededRandom(hashString(`${prompt}::${style}`));
  const palette = STYLE_PALETTES[style] || STYLE_PALETTES.Realistic;

  // Sky / backdrop gradient
  const bgGrad = ctx.createLinearGradient(0, 0, size * 0.4, size);
  bgGrad.addColorStop(0, palette[0]);
  bgGrad.addColorStop(0.55, palette[1]);
  bgGrad.addColorStop(1, palette[2]);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  // Glowing sun/moon/orb
  const orbX = size * (0.25 + rand() * 0.5);
  const orbY = size * (0.2 + rand() * 0.25);
  const orbR = 70 + rand() * 55;
  const orbGlow = ctx.createRadialGradient(orbX, orbY, orbR * 0.1, orbX, orbY, orbR * 2.4);
  orbGlow.addColorStop(0, palette[3]);
  orbGlow.addColorStop(0.45, `${palette[2]}99`);
  orbGlow.addColorStop(1, 'transparent');
  ctx.fillStyle = orbGlow;
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbR * 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette[3];
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbR * 0.65, 0, Math.PI * 2);
  ctx.fill();

  // Layered atmospheric hills / waves
  for (let layer = 0; layer < 4; layer++) {
    const baseY = size * (0.52 + layer * 0.11);
    ctx.beginPath();
    ctx.moveTo(0, size);
    ctx.lineTo(0, baseY);
    for (let x = 0; x <= size; x += 24) {
      const wave =
        Math.sin(x * (0.006 + layer * 0.002) + rand() * 0.6 + layer) * (28 + rand() * 18);
      ctx.lineTo(x, baseY + wave);
    }
    ctx.lineTo(size, size);
    ctx.closePath();
    ctx.fillStyle = `rgba(15, 23, 42, ${0.18 + layer * 0.16})`;
    ctx.fill();
  }

  // Style-specific accents
  if (style === '3D style' || style === 'Fantasy style') {
    for (let i = 0; i < 14; i++) {
      const cx = rand() * size;
      const cy = rand() * size * 0.8;
      const r = 10 + rand() * 36;
      const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
      g.addColorStop(0, '#ffffffcc');
      g.addColorStop(0.5, `${palette[2]}aa`);
      g.addColorStop(1, `${palette[0]}88`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Soft bokeh / stars
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.15 + rand() * 0.55})`;
      ctx.beginPath();
      ctx.arc(rand() * size, rand() * size * 0.72, 1.5 + rand() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle bottom caption bar showing prompt & style
  ctx.fillStyle = 'rgba(15, 23, 42, 0.68)';
  ctx.fillRect(0, size - 78, size, 78);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 18px sans-serif';
  const snippet = prompt.length > 56 ? `${prompt.slice(0, 53)}...` : prompt;
  ctx.fillText(snippet, 24, size - 44);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '14px sans-serif';
  ctx.fillText(`Style: ${style} • Quick.AI Canvas Studio`, 24, size - 20);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    provider: 'local',
  };
};

export const loadImageFile = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });

const drawScaledImage = (img, maxDim = 960) => {
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, width, height);
  return { canvas, ctx, width, height };
};

export const removeBackgroundFromImage = async (file, tolerance = 42) => {
  const img = await loadImageFile(file);
  const { canvas, ctx, width, height } = drawScaledImage(img);

  const serverResult = await postImageApi('/api/ai/remove-background', {
    imageBase64: canvas.toDataURL('image/png'),
  });
  if (serverResult?.dataUrl) {
    return {
      dataUrl: serverResult.dataUrl,
      width,
      height,
      provider: serverResult.provider || 'openai',
    };
  }

  const imageData = ctx.getImageData(0, 0, width, height);
  const { data } = imageData;

  // Sample border pixels to find dominant background color
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;

  const samplePixel = (x, y) => {
    const idx = (y * width + x) * 4;
    sumR += data[idx];
    sumG += data[idx + 1];
    sumB += data[idx + 2];
    count += 1;
  };

  for (let x = 0; x < width; x += 2) {
    samplePixel(x, 0);
    samplePixel(x, height - 1);
  }
  for (let y = 0; y < height; y += 2) {
    samplePixel(0, y);
    samplePixel(width - 1, y);
  }

  const bgR = sumR / count;
  const bgG = sumG / count;
  const bgB = sumB / count;

  const totalPixels = width * height;
  const visited = new Uint8Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  let head = 0;
  let tail = 0;

  const maxDist = tolerance * 1.75;
  const featherDist = maxDist * 1.3;

  const colorDistance = (idx) => {
    const dr = data[idx] - bgR;
    const dg = data[idx + 1] - bgG;
    const db = data[idx + 2] - bgB;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  const enqueue = (x, y) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const p = y * width + x;
    if (visited[p]) return;
    const dist = colorDistance(p * 4);
    if (dist <= featherDist) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  // Seed flood fill from all four edges
  for (let x = 0; x < width; x++) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const idx = p * 4;
    const dist = colorDistance(idx);

    if (dist <= maxDist) {
      data[idx + 3] = 0;
    } else {
      const alphaFactor = (dist - maxDist) / Math.max(1, featherDist - maxDist);
      data[idx + 3] = Math.round(data[idx + 3] * Math.min(1, Math.max(0, alphaFactor)));
    }

    const x = p % width;
    const y = (p - x) / width;
    enqueue(x + 1, y);
    enqueue(x - 1, y);
    enqueue(x, y + 1);
    enqueue(x, y - 1);
  }

  ctx.putImageData(imageData, 0, 0);
  return {
    dataUrl: canvas.toDataURL('image/png'),
    width,
    height,
    provider: 'local',
  };
};

const loadDataUrlImage = (dataUrl) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });

const tryOpenAiObjectRemoval = async (img, maskCanvas, objectDescription) => {
  const squareSize = 512;
  const scale = Math.min(squareSize / img.width, squareSize / img.height);
  const drawW = Math.max(1, Math.round(img.width * scale));
  const drawH = Math.max(1, Math.round(img.height * scale));
  const offsetX = Math.floor((squareSize - drawW) / 2);
  const offsetY = Math.floor((squareSize - drawH) / 2);

  const imgSq = document.createElement('canvas');
  imgSq.width = squareSize;
  imgSq.height = squareSize;
  const iCtx = imgSq.getContext('2d');
  iCtx.fillStyle = '#000000';
  iCtx.fillRect(0, 0, squareSize, squareSize);
  iCtx.drawImage(img, offsetX, offsetY, drawW, drawH);

  // OpenAI edit masks keep opaque pixels and edit transparent (alpha = 0) pixels
  const maskSq = document.createElement('canvas');
  maskSq.width = squareSize;
  maskSq.height = squareSize;
  const mCtx = maskSq.getContext('2d');
  mCtx.fillStyle = '#ffffff';
  mCtx.fillRect(0, 0, squareSize, squareSize);
  mCtx.globalCompositeOperation = 'destination-out';
  if (maskCanvas) {
    mCtx.drawImage(maskCanvas, offsetX, offsetY, drawW, drawH);
  } else {
    mCtx.beginPath();
    mCtx.ellipse(
      squareSize / 2,
      squareSize / 2,
      drawW * 0.14,
      drawH * 0.14,
      0,
      0,
      Math.PI * 2
    );
    mCtx.fill();
  }

  const serverResult = await postImageApi('/api/ai/remove-object', {
    imageBase64: imgSq.toDataURL('image/png'),
    maskBase64: maskSq.toDataURL('image/png'),
    objectDescription,
  });
  if (!serverResult?.dataUrl) return null;

  const editedImg = await loadDataUrlImage(serverResult.dataUrl);
  const out = document.createElement('canvas');
  out.width = drawW;
  out.height = drawH;
  out.getContext('2d').drawImage(editedImg, offsetX, offsetY, drawW, drawH, 0, 0, drawW, drawH);
  return {
    dataUrl: out.toDataURL('image/png'),
    width: drawW,
    height: drawH,
    provider: serverResult.provider || 'openai',
  };
};

export const removeObjectFromImage = async (file, maskCanvas, objectDescription = '') => {
  const img = await loadImageFile(file);

  const openAiResult = await tryOpenAiObjectRemoval(img, maskCanvas, objectDescription);
  if (openAiResult) {
    return openAiResult;
  }

  const { canvas, ctx, width, height } = drawScaledImage(img);
  const imageData = ctx.getImageData(0, 0, width, height);
  const { data } = imageData;

  const mask = new Uint8Array(width * height);
  let hasMask = false;

  if (maskCanvas) {
    const scaledMask = document.createElement('canvas');
    scaledMask.width = width;
    scaledMask.height = height;
    const mCtx = scaledMask.getContext('2d', { willReadFrequently: true });
    mCtx.drawImage(maskCanvas, 0, 0, width, height);
    const maskData = mCtx.getImageData(0, 0, width, height).data;

    for (let i = 0; i < width * height; i++) {
      if (maskData[i * 4 + 3] > 20) {
        mask[i] = 1;
        hasMask = true;
      }
    }
  }

  // Fallback target patch in center-foreground if the user didn't paint a mask
  if (!hasMask) {
    const cx = Math.round(width * 0.5);
    const cy = Math.round(height * 0.5);
    const rx = Math.max(12, Math.round(width * 0.12));
    const ry = Math.max(12, Math.round(height * 0.12));
    for (let y = cy - ry; y <= cy + ry; y++) {
      for (let x = cx - rx; x <= cx + rx; x++) {
        if (x >= 0 && x < width && y >= 0 && y < height) {
          const norm = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
          if (norm <= 1) mask[y * width + x] = 1;
        }
      }
    }
  }

  // Multi-pass inward neighbor diffusion inpainting
  const filled = new Uint8Array(mask); // 1 = needs fill, 0 = known pixel
  const offsets = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];

  let remaining = 1;
  let guard = 0;
  while (remaining > 0 && guard < 250) {
    remaining = 0;
    const newlyFilled = [];

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const p = y * width + x;
        if (filled[p] === 0) continue;

        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let weightSum = 0;

        for (const [dx, dy] of offsets) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          const np = ny * width + nx;
          if (filled[np] === 0) {
            const w = dx === 0 || dy === 0 ? 1 : 0.7;
            const nIdx = np * 4;
            sumR += data[nIdx] * w;
            sumG += data[nIdx + 1] * w;
            sumB += data[nIdx + 2] * w;
            weightSum += w;
          }
        }

        if (weightSum > 0) {
          const idx = p * 4;
          data[idx] = Math.round(sumR / weightSum);
          data[idx + 1] = Math.round(sumG / weightSum);
          data[idx + 2] = Math.round(sumB / weightSum);
          newlyFilled.push(p);
        } else {
          remaining++;
        }
      }
    }

    for (const p of newlyFilled) {
      filled[p] = 0;
    }
    if (newlyFilled.length === 0) break;
    guard++;
  }

  // Smooth the inpainted boundary for cleaner blending
  const copy = new Uint8ClampedArray(data);
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const p = y * width + x;
        if (mask[p] === 0) continue;
        let r = 0;
        let g = 0;
        let b = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nIdx = ((y + dy) * width + (x + dx)) * 4;
            r += copy[nIdx];
            g += copy[nIdx + 1];
            b += copy[nIdx + 2];
          }
        }
        const idx = p * 4;
        data[idx] = Math.round(r / 9);
        data[idx + 1] = Math.round(g / 9);
        data[idx + 2] = Math.round(b / 9);
      }
    }
    copy.set(data);
  }

  ctx.putImageData(imageData, 0, 0);
  return {
    dataUrl: canvas.toDataURL('image/png'),
    width,
    height,
    usedBrushMask: hasMask,
    provider: 'local',
  };
};
