// BetterOffice 0.6.1 paints Korean fallback glyphs upright even for italic runs.
// Never apply a CSS/SVG filter to the page canvas itself — doing so forces the
// whole page through a low-resolution filter buffer and blurs upright text too.
// Instead, keep the source page canvas untouched at full native DPR and render
// only Korean italic runs onto a supersampled 2D overlay canvas with skewX.
const OBLIQUE_SKEW = -0.21; // ~12deg synthetic oblique
const KOREAN_RE = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;

let sampleCanvas: HTMLCanvasElement | null = null;
let sampleCtx: CanvasRenderingContext2D | null = null;

function getSampleContext(): CanvasRenderingContext2D | null {
  if (typeof document === "undefined") return null;
  if (!sampleCtx) {
    sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = 1;
    sampleCanvas.height = 1;
    sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
  }
  return sampleCtx;
}

function sampleRunBackground(
  src: HTMLCanvasElement,
  x: number,
  y: number,
  w: number,
  h: number,
  scaleX: number,
  scaleY: number,
  pageBg: string,
): string {
  const sctx = getSampleContext();
  if (!sctx) return pageBg;

  const maxX = Math.max(0, src.width - 1);
  const maxY = Math.max(0, src.height - 1);
  const points: [number, number][] = [
    [Math.min(maxX, Math.max(0, Math.floor(x * scaleX))), Math.min(maxY, Math.max(0, Math.floor(y * scaleY)))],
    [Math.min(maxX, Math.max(0, Math.floor((x + w - 1) * scaleX))), Math.min(maxY, Math.max(0, Math.floor(y * scaleY)))],
    [Math.min(maxX, Math.max(0, Math.floor(x * scaleX))), Math.min(maxY, Math.max(0, Math.floor((y + h - 1) * scaleY)))],
    [Math.min(maxX, Math.max(0, Math.floor((x + w - 1) * scaleX))), Math.min(maxY, Math.max(0, Math.floor((y + h - 1) * scaleY)))],
  ];

  let brightestLum = -1;
  let brightestRgb = pageBg;

  for (const [pxX, pxY] of points) {
    sctx.clearRect(0, 0, 1, 1);
    sctx.drawImage(src, pxX, pxY, 1, 1, 0, 0, 1, 1);
    const data = sctx.getImageData(0, 0, 1, 1).data;
    // BetterOffice page canvas background is transparent; page container supplies white.
    if (data[3] < 32) return pageBg;
    const lum = data[0] * 0.299 + data[1] * 0.587 + data[2] * 0.114;
    if (lum > brightestLum) {
      brightestLum = lum;
      brightestRgb = `rgb(${data[0]},${data[1]},${data[2]})`;
    }
  }

  return brightestRgb;
}

export function updateDocxItalicPreview(root: HTMLElement) {
  for (const page of root.querySelectorAll<HTMLElement>(".canvas-page")) {
    const canvas = page.querySelector<HTMLCanvasElement>("canvas[data-page-index]");
    if (!canvas) continue;

    // Clean up any legacy SVG filter left from earlier builds.
    const legacySvg = page.querySelector<SVGSVGElement>("svg[data-hb-oblique]");
    if (legacySvg) {
      canvas.style.removeProperty("filter");
      legacySvg.remove();
    }

    const existingOverlay = page.querySelector<HTMLCanvasElement>("canvas[data-hb-oblique]");
    const runs = Array.from(page.querySelectorAll<HTMLElement>('.layout-run-text[style*="italic"]'))
      .filter(run => run.style.fontStyle === "italic" && KOREAN_RE.test(run.textContent ?? ""));

    if (!runs.length) {
      existingOverlay?.remove();
      continue;
    }

    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height || !canvas.width || !canvas.height) {
      existingOverlay?.remove();
      continue;
    }

    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const outScale = Math.max(dpr, 2);
    const targetW = Math.max(1, Math.round(bounds.width * outScale));
    const targetH = Math.max(1, Math.round(bounds.height * outScale));

    const overlay = existingOverlay ?? document.createElement("canvas");
    if (!existingOverlay) {
      overlay.dataset.hbOblique = "";
      overlay.setAttribute("aria-hidden", "true");
      overlay.style.position = "absolute";
      overlay.style.left = "0";
      overlay.style.top = "0";
      overlay.style.pointerEvents = "none";
      canvas.after(overlay);
    }

    if (overlay.width !== targetW || overlay.height !== targetH) {
      overlay.width = targetW;
      overlay.height = targetH;
    }
    overlay.style.width = `${bounds.width}px`;
    overlay.style.height = `${bounds.height}px`;

    const ctx = overlay.getContext("2d");
    if (!ctx) continue;

    ctx.clearRect(0, 0, overlay.width, overlay.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const scaleX = canvas.width / bounds.width;
    const scaleY = canvas.height / bounds.height;
    const computedBg = getComputedStyle(page).backgroundColor;
    const pageBg = computedBg && computedBg !== "rgba(0, 0, 0, 0)" && computedBg !== "transparent"
      ? computedBg
      : "#ffffff";

    let drawnCount = 0;
    for (const run of runs) {
      const r = run.getBoundingClientRect();
      const x = r.left - bounds.left;
      const y = r.top - bounds.top;
      const w = r.width;
      const h = r.height;
      if (w <= 0 || h <= 0) continue;

      const bg = sampleRunBackground(canvas, x, y, w, h, scaleX, scaleY, pageBg);
      const padX = Math.ceil(h * Math.abs(OBLIQUE_SKEW)) + 2;

      const srcYCss = Math.max(0, y - 1);
      const srcHCss = Math.min(bounds.height - srcYCss, h + 2);
      const srcX = Math.max(0, x * scaleX);
      const srcY = Math.max(0, srcYCss * scaleY);
      const srcW = Math.min(canvas.width - srcX, w * scaleX);
      const srcH = Math.min(canvas.height - srcY, srcHCss * scaleY);
      if (srcW <= 0 || srcH <= 0) continue;

      ctx.save();
      ctx.scale(outScale, outScale);

      // Cover the upright Korean glyphs on the untouched source canvas.
      ctx.fillStyle = bg;
      ctx.fillRect(x, srcYCss, w, srcHCss);

      // Clip to the run's horizontal slant envelope so neighboring runs stay crisp.
      ctx.beginPath();
      ctx.rect(x - padX, Math.max(0, y - 2), w + padX * 2, h + 4);
      ctx.clip();

      // Skew around the text baseline (~72% from top of the run box).
      const pivotY = y + h * 0.72;
      ctx.translate(0, pivotY);
      ctx.transform(1, 0, OBLIQUE_SKEW, 1, 0, 0);
      ctx.translate(0, -pivotY);

      ctx.drawImage(canvas, srcX, srcY, srcW, srcH, x, srcYCss, w, srcHCss);
      ctx.restore();
      drawnCount++;
    }

    if (!drawnCount) {
      overlay.remove();
    }
  }
}
