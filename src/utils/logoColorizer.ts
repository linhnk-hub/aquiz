const LOGO_CACHE = new Map<string, string>();
let baseImagePromise: Promise<HTMLImageElement> | null = null;

function parseCssColorToRgb(color: string): [number, number, number] | null {
  const trimmed = color.trim();
  if (!trimmed) return null;

  const hexMatch = trimmed.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hexMatch) {
    let hex = hexMatch[1];
    if (hex.length === 3) {
      hex = hex
        .split('')
        .map((c) => c + c)
        .join('');
    }
    return [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16),
    ];
  }

  const rgbMatch = trimmed.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    return [
      Math.min(255, Math.max(0, Number(rgbMatch[1]))),
      Math.min(255, Math.max(0, Number(rgbMatch[2]))),
      Math.min(255, Math.max(0, Number(rgbMatch[3]))),
    ];
  }

  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#000000';
      ctx.fillStyle = trimmed;
      const normalized = ctx.fillStyle;
      if (normalized !== trimmed) {
        return parseCssColorToRgb(normalized);
      }
    }
  }

  return null;
}

function loadBaseLogo(src: string): Promise<HTMLImageElement> {
  if (baseImagePromise) return baseImagePromise;
  baseImagePromise = new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => {
      baseImagePromise = null;
      reject(err);
    };
    img.src = src;
  });
  return baseImagePromise;
}

/**
 * Recolors only the crimson pigment portions of /aquiz_logo.png ("Quiz", underline,
 * and ribbon shadow) to the target skin color while preserving the metallic
 * white/silver "A" ribbon and anti-aliased edges.
 */
export async function getThemedLogoUrl(baseSrc: string, targetColor: string): Promise<string> {
  const rgb = parseCssColorToRgb(targetColor);
  if (!rgb) return baseSrc;

  const [tr, tg, tb] = rgb;
  const cacheKey = `${baseSrc}|${tr},${tg},${tb}`;
  const cached = LOGO_CACHE.get(cacheKey);
  if (cached) return cached;

  const img = await loadBaseLogo(baseSrc);
  const naturalW = img.naturalWidth || 2134;
  const naturalH = img.naturalHeight || 724;
  const targetH = Math.min(naturalH, 160);
  const targetW = Math.max(1, Math.round((naturalW / naturalH) * targetH));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return baseSrc;

  ctx.drawImage(img, 0, 0, targetW, targetH);
  const imageData = ctx.getImageData(0, 0, targetW, targetH);
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 0) continue;

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const bgMix = Math.min(g, b);
    const redExcess = r - bgMix;
    if (redExcess <= 12 || redExcess < r * 0.1) continue;

    const coverage = Math.min(1, Math.max(redExcess / 140, redExcess / Math.max(1, r * 0.72)));

    if (coverage >= 0.98) {
      data[i] = tr;
      data[i + 1] = tg;
      data[i + 2] = tb;
    } else {
      const inv = 1 - coverage;
      const neutralEst = Math.min(255, Math.max(0, Math.round((bgMix - 29 * coverage) / inv)));
      data[i] = Math.round(neutralEst * inv + tr * coverage);
      data[i + 1] = Math.round(neutralEst * inv + tg * coverage);
      data[i + 2] = Math.round(neutralEst * inv + tb * coverage);
    }
  }

  ctx.putImageData(imageData, 0, 0);
  const resultUrl = canvas.toDataURL('image/png');
  LOGO_CACHE.set(cacheKey, resultUrl);
  return resultUrl;
}
