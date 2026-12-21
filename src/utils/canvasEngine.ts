import { MOTO_G20_SPECS } from '../data/presets';
import { BarMetrics, ExportFormat, MatteSettings, Orientation, ResolutionPreset } from '../types';

let cachedGrainCanvas: HTMLCanvasElement | null = null;

/**
 * Generates a tileable subtle organic noise canvas to prevent gradient banding
 * and create a genuine matte paper/anodized texture on IPS LCD displays.
 */
function getGrainPatternCanvas(): HTMLCanvasElement {
  if (cachedGrainCanvas) return cachedGrainCanvas;
  const size = 180;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const img = ctx.createImageData(size, size);
  const data = img.data;
  // Simple deterministic LCG so grain texture looks consistent every render
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < data.length; i += 4) {
    const v = rand() > 0.5 ? 255 : 0;
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = Math.floor(rand() * 28);
  }
  ctx.putImageData(img, 0, 0);
  cachedGrainCanvas = canvas;
  return canvas;
}

export function getCanvasDimensions(
  orientation: Orientation,
  resolution: ResolutionPreset
): { width: number; height: number } {
  const short = resolution === 'g20-native' ? MOTO_G20_SPECS.nativeShort : MOTO_G20_SPECS.fhdShort;
  const long = resolution === 'g20-native' ? MOTO_G20_SPECS.nativeLong : MOTO_G20_SPECS.fhdLong;
  return orientation === 'portrait'
    ? { width: short, height: long }
    : { width: long, height: short };
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 38, g: 40, b: 43 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function isLightColor(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.56;
}

export function shiftHexBrightness(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(r + amount, g + amount, b + amount);
}

export function computeBarMetrics(
  canvasW: number,
  canvasH: number,
  contentRatio: number,
  zoomPercent: number
): BarMetrics {
  const safeRatio = contentRatio > 0 ? contentRatio : 16 / 9;
  const canvasRatio = canvasW / canvasH;

  let baseW = canvasW;
  let baseH = canvasH;

  if (safeRatio > canvasRatio) {
    baseW = canvasW;
    baseH = canvasW / safeRatio;
  } else {
    baseH = canvasH;
    baseW = canvasH * safeRatio;
  }

  const scale = Math.max(1, zoomPercent / 100);
  const drawW = baseW * scale;
  const drawH = baseH * scale;
  const drawX = (canvasW - drawW) / 2;
  const drawY = (canvasH - drawH) / 2;

  const barLeft = Math.max(0, Math.round(drawX));
  const barRight = Math.max(0, Math.round(canvasW - (drawX + drawW)));
  const barTop = Math.max(0, Math.round(drawY));
  const barBottom = Math.max(0, Math.round(canvasH - (drawY + drawH)));

  return {
    canvasW,
    canvasH,
    drawX,
    drawY,
    drawW,
    drawH,
    barLeft,
    barRight,
    barTop,
    barBottom,
    hasBars: barLeft > 1 || barRight > 1 || barTop > 1 || barBottom > 1,
  };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function applyMatteBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  settings: Pick<MatteSettings, 'color' | 'fillMode' | 'grain' | 'vignette' | 'blurStrength' | 'blurDim'>,
  sourceImage?: HTMLImageElement | null,
  sourceCropRatio?: number,
  forcePureBlack = false
) {
  ctx.save();

  if (forcePureBlack) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    return;
  }

  const baseHex = settings.color || '#26282B';

  if (settings.fillMode === 'gradient') {
    const light = shiftHexBrightness(baseHex, 14);
    const dark = shiftHexBrightness(baseHex, -12);
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      Math.min(width, height) * 0.12,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    grad.addColorStop(0, light);
    grad.addColorStop(1, dark);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (settings.fillMode === 'blur' && sourceImage && sourceImage.naturalWidth > 0) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, width, height);

    const coverCrop = getCenterCropRect(
      sourceImage.naturalWidth,
      sourceImage.naturalHeight,
      sourceCropRatio ?? sourceImage.naturalWidth / sourceImage.naturalHeight
    );
    const scale = Math.max(width / coverCrop.sw, height / coverCrop.sh) * 1.12;
    const dw = coverCrop.sw * scale;
    const dh = coverCrop.sh * scale;
    const dx = (width - dw) / 2;
    const dy = (height - dh) / 2;

    ctx.save();
    ctx.filter = `blur(${settings.blurStrength}px) saturate(0.62)`;
    ctx.drawImage(
      sourceImage,
      coverCrop.sx,
      coverCrop.sy,
      coverCrop.sw,
      coverCrop.sh,
      dx,
      dy,
      dw,
      dh
    );
    ctx.restore();

    const { r, g, b } = hexToRgb(baseHex);
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.max(0.15, Math.min(0.92, settings.blurDim / 100))})`;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, width, height);
  }

  // Subtle radial vignette around outer bezel edges
  if (settings.vignette > 0) {
    const vigAlpha = (settings.vignette / 100) * 0.52;
    const vig = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.25,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.68
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(0,0,0,${vigAlpha.toFixed(3)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }

  // Organic matte grain layer
  if (settings.grain > 0) {
    const tile = getGrainPatternCanvas();
    const pattern = ctx.createPattern(tile, 'repeat');
    if (pattern) {
      ctx.globalAlpha = Math.min(1, settings.grain / 32);
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }
  }

  ctx.restore();
}

export function getCenterCropRect(
  srcW: number,
  srcH: number,
  targetRatio: number
): { sx: number; sy: number; sw: number; sh: number } {
  const srcRatio = srcW / srcH;
  if (Math.abs(srcRatio - targetRatio) < 0.005) {
    return { sx: 0, sy: 0, sw: srcW, sh: srcH };
  }
  if (srcRatio > targetRatio) {
    const sw = srcH * targetRatio;
    return { sx: (srcW - sw) / 2, sy: 0, sw, sh: srcH };
  } else {
    const sh = srcW / targetRatio;
    return { sx: 0, sy: (srcH - sh) / 2, sw: srcW, sh };
  }
}

export function renderFramedComposition(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement | null,
  settings: MatteSettings,
  contentRatio: number,
  options?: {
    overrideWidth?: number;
    overrideHeight?: number;
    showDeviceGuides?: boolean;
  }
): BarMetrics {
  const dims = getCanvasDimensions(settings.orientation, settings.resolution);
  const width = options?.overrideWidth ?? dims.width;
  const height = options?.overrideHeight ?? dims.height;

  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const ctx = canvas.getContext('2d');
  const metrics = computeBarMetrics(width, height, contentRatio, settings.zoom);
  if (!ctx) return metrics;

  const comparePureBlack = Boolean(options?.showDeviceGuides && settings.compareBlack);

  applyMatteBackground(ctx, width, height, settings, image, contentRatio, comparePureBlack);

  // Draw main content inside aspect-matched frame
  if (image && image.naturalWidth > 0) {
    const crop = getCenterCropRect(image.naturalWidth, image.naturalHeight, contentRatio);
    const radius =
      settings.edgeStyle === 'rounded' && !comparePureBlack
        ? Math.min(width, height) * 0.022
        : 0;

    ctx.save();
    if (radius > 0) {
      drawRoundedRectPath(ctx, metrics.drawX, metrics.drawY, metrics.drawW, metrics.drawH, radius);
      ctx.clip();
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      image,
      crop.sx,
      crop.sy,
      crop.sw,
      crop.sh,
      metrics.drawX,
      metrics.drawY,
      metrics.drawW,
      metrics.drawH
    );
    ctx.restore();

    // Subtle hairline separator between content and matte bars
    if (settings.edgeStyle === 'hairline' && !comparePureBlack && metrics.hasBars) {
      const light = isLightColor(settings.color);
      ctx.save();
      ctx.strokeStyle = light ? 'rgba(20, 22, 24, 0.14)' : 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = Math.max(1, Math.round(Math.min(width, height) / 720));
      ctx.strokeRect(
        metrics.drawX + 0.5,
        metrics.drawY + 0.5,
        metrics.drawW - 1,
        metrics.drawH - 1
      );
      ctx.restore();
    } else if (settings.edgeStyle === 'rounded' && !comparePureBlack && metrics.hasBars) {
      const light = isLightColor(settings.color);
      ctx.save();
      drawRoundedRectPath(ctx, metrics.drawX, metrics.drawY, metrics.drawW, metrics.drawH, radius);
      ctx.strokeStyle = light ? 'rgba(20, 22, 24, 0.12)' : 'rgba(255, 255, 255, 0.09)';
      ctx.lineWidth = Math.max(1, Math.round(Math.min(width, height) / 720));
      ctx.stroke();
      ctx.restore();
    }
  }

  return metrics;
}

/**
 * Extracts a balanced, slightly desaturated matte color from the dominant edge pixels of an image.
 */
export function extractMatteColorFromImage(image: HTMLImageElement): string {
  const sampleSize = 64;
  const off = document.createElement('canvas');
  off.width = sampleSize;
  off.height = sampleSize;
  const ctx = off.getContext('2d');
  if (!ctx) return '#26282B';

  ctx.drawImage(image, 0, 0, sampleSize, sampleSize);
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;

  try {
    const data = ctx.getImageData(0, 0, sampleSize, sampleSize).data;
    // Emphasize perimeter pixels where matte borders meet the frame
    for (let y = 0; y < sampleSize; y++) {
      for (let x = 0; x < sampleSize; x++) {
        const isEdge = x < 8 || x >= sampleSize - 8 || y < 8 || y >= sampleSize - 8;
        if (!isEdge) continue;
        const idx = (y * sampleSize + x) * 4;
        rSum += data[idx];
        gSum += data[idx + 1];
        bSum += data[idx + 2];
        count++;
      }
    }
  } catch {
    return '#26282B';
  }

  if (count === 0) return '#26282B';
  let r = rSum / count;
  let g = gSum / count;
  let b = bSum / count;

  // Gently desaturate (matte feel) and avoid crushed pure black (< 30)
  const gray = 0.299 * r + 0.587 * g + 0.114 * b;
  const desat = 0.42;
  r = r * (1 - desat) + gray * desat;
  g = g * (1 - desat) + gray * desat;
  b = b * (1 - desat) + gray * desat;

  // Lift ultra-dark values so result never collapses into harsh #000000
  const floor = 34;
  const avg = (r + g + b) / 3;
  if (avg < floor) {
    const boost = floor - avg;
    r += boost;
    g += boost;
    b += boost;
  }

  return rgbToHex(r, g, b);
}

export function renderWallpaperCanvas(
  canvas: HTMLCanvasElement,
  orientation: Orientation,
  resolution: ResolutionPreset,
  settings: Pick<MatteSettings, 'color' | 'fillMode' | 'grain' | 'vignette' | 'blurStrength' | 'blurDim'>,
  cutoutRatio?: number | null
) {
  const { width, height } = getCanvasDimensions(orientation, resolution);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const safeFill = settings.fillMode === 'blur' ? 'gradient' : settings.fillMode;
  applyMatteBackground(ctx, width, height, {
    ...settings,
    fillMode: safeFill,
  });

  if (cutoutRatio && cutoutRatio > 0) {
    const m = computeBarMetrics(width, height, cutoutRatio, 100);
    ctx.save();
    ctx.clearRect(m.drawX, m.drawY, m.drawW, m.drawH);
    const light = isLightColor(settings.color);
    ctx.strokeStyle = light ? 'rgba(20,22,24,0.16)' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = Math.max(1, Math.round(Math.min(width, height) / 720));
    ctx.strokeRect(m.drawX + 0.5, m.drawY + 0.5, m.drawW - 1, m.drawH - 1);
    ctx.restore();
  }
}

export function downloadCanvas(
  canvas: HTMLCanvasElement,
  filename: string,
  format: ExportFormat = 'image/png',
  quality = 0.94
) {
  const ext = format === 'image/jpeg' ? 'jpg' : format === 'image/webp' ? 'webp' : 'png';
  const finalName = filename.endsWith(`.${ext}`) ? filename : `${filename}.${ext}`;
  const dataUrl = canvas.toDataURL(format, quality);
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = finalName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
