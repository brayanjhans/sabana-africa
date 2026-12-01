/**
 * Pure deterministic math utilities mirrored by the Savarra WebGL slat renderer
 * and scroll choreography, decoupled for unit testing with node:test.
 */

export function createSeededRng(initialSeed: number): () => number {
  let seed = initialSeed % 2147483647;
  if (seed <= 0) seed += 2147483646;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

export interface SlatLevelParams {
  r: number;
  g: number;
  b: number;
  alpha: number;
  gamma: number;
  blackPoint: number;
  whitePoint: number;
  threshold: number;
  minSquareWidth: number;
  maxSquareWidth: number;
  fade?: number;
  lcY?: number;
}

export interface SlatPixelEval {
  brightness: number;
  barWidth: number;
  paintBgOnly: boolean;
}

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x < edge0 ? 0 : 1;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function evaluateSlatBar(p: SlatLevelParams): SlatPixelEval {
  const applyGamma = (c: number) => (p.gamma !== 1 ? Math.pow(Math.max(0, c), p.gamma) : c);
  let r = applyGamma(p.r);
  let g = applyGamma(p.g);
  let b = applyGamma(p.b);

  const denom = p.whitePoint - p.blackPoint;
  let br: number;
  if ((p.blackPoint >= 255 && p.whitePoint >= 255) || Math.abs(denom) < 1e-5) {
    br = 1;
  } else {
    r = clamp01((r * 255 - p.blackPoint) / denom);
    g = clamp01((g * 255 - p.blackPoint) / denom);
    b = clamp01((b * 255 - p.blackPoint) / denom);
    br = ((r + g + b) / 3) * p.alpha;
  }

  if (p.fade && p.fade > 0 && p.lcY !== undefined) {
    const k = 1 - smoothstep(0, p.fade, p.lcY);
    br = br + (1 - br) * k;
  }

  if (br > p.threshold / 255) {
    return { brightness: br, barWidth: 0, paintBgOnly: true };
  }

  const barWidth = (1 - br) * (p.maxSquareWidth - p.minSquareWidth) + p.minSquareWidth;
  return { brightness: br, barWidth, paintBgOnly: barWidth <= 0 };
}

export interface DesignRectPercent {
  x: string;
  y: string;
  width: string;
  height: string;
  wNum: number;
  xNum: number;
}

/**
 * Converts a [dx, dy, dw, dh] rectangle in 1440x900 design units into viewport percentages
 * aligned to the centered `--u: min(100vw/1440, 100vh/900)` stage.
 */
export function designRectToViewportPercent(
  rect: [number, number, number, number],
  viewportWidth: number,
  viewportHeight: number
): DesignRectPercent {
  const [dx, dy, dw, dh] = rect;
  const u = Math.min(viewportWidth / 1440, viewportHeight / 900);
  const ox = (viewportWidth - 1440 * u) / 2;
  const oy = (viewportHeight - 900 * u) / 2;
  const xNum = ((ox + dx * u) / viewportWidth) * 100;
  const yNum = ((oy + dy * u) / viewportHeight) * 100;
  const wNum = ((dw * u) / viewportWidth) * 100;
  const hNum = ((dh * u) / viewportHeight) * 100;
  return {
    x: `${xNum}%`,
    y: `${yNum}%`,
    width: `${wNum}%`,
    height: `${hNum}%`,
    wNum,
    xNum,
  };
}

export interface CardSeedOffset {
  xPercent: number;
  yPercent: number;
  rotation: number;
}

export function computeWhyCardOffsets(count: number, seed = 3): CardSeedOffset[] {
  const rand = createSeededRng(seed);
  const out: CardSeedOffset[] = [];
  for (let i = 0; i < count; i++) {
    const sx = rand() < 0.5 ? -1 : 1;
    const rx = (10 * rand() + 20) * sx;
    const sy = rand() < 0.5 ? -1 : 1;
    const ry = 5 * sy;
    const sr = rand() < 0.5 ? -1 : 1;
    const rrot = (5 * rand() + 5) * sr;
    out.push({
      xPercent: rx,
      yPercent: ry + 75 + (i % 2 === 0 ? 15 : -15),
      rotation: rrot,
    });
  }
  return out;
}

export function computeBandStripWave(colIndex: number, totalCols: number, randVal: number): number {
  const lift = 0.5 + 0.3 * Math.sin((colIndex / totalCols) * 2.2 * Math.PI + 1.3) + randVal * 0.12;
  return Math.max(0.05, Math.min(0.95, 0.6 - lift * 0.4));
}

export function computePosterCrop(naturalWidth: number, naturalHeight: number) {
  return {
    sx: 0,
    sy: (naturalHeight * 40) / 2048,
    sw: naturalWidth,
    sh: (naturalHeight * 1152) / 2048,
  };
}
