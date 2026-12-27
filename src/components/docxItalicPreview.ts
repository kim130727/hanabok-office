// BetterOffice 0.6.1 paints Korean fallback glyphs upright even for italic runs.
// Use the layout mirror for geometry only. Do not edit font files, text or OOXML.
const svg = "http://www.w3.org/2000/svg";
let nextId = 0;

export function updateDocxItalicPreview(root: HTMLElement) {
  for (const page of root.querySelectorAll<HTMLElement>(".canvas-page")) {
    const canvas = page.querySelector<HTMLCanvasElement>("canvas[data-page-index]");
    if (!canvas) continue;
    const previous = page.querySelector<SVGSVGElement>("svg[data-hb-oblique]");
    const runs = Array.from(page.querySelectorAll<HTMLElement>('.layout-run-text[style*="italic"]'))
      .filter(run => run.style.fontStyle === "italic" && /[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(run.textContent ?? ""));
    if (!runs.length) {
      if (previous) {
        canvas.style.removeProperty("filter");
        previous.remove();
      }
      continue;
    }
    if (canvas.style.filter && !previous) continue;
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) continue;
    const boxes = runs.map(run => run.getBoundingClientRect());
    const scale = boxes.reduce((height, r) => Math.max(height, r.height), 0) * 0.24;
    if (!scale) continue;
    // A neutral displacement outside the run leaves neighbouring text in place.
    const rects = boxes.map(r => {
      return `<rect x="${r.left-bounds.left}" y="${r.top-bounds.top}" width="${r.width}" height="${r.height}" fill="url(#slant)" opacity="${0.24*r.height/scale}"/>`;
    }).join("");
    const map = `<svg xmlns="${svg}" width="${bounds.width}" height="${bounds.height}">
      <linearGradient id="slant" x2="0" y2="1"><stop stop-color="#008080"/><stop offset="1" stop-color="#ff8080"/></linearGradient>
      <rect width="100%" height="100%" fill="#808080"/>${rects}</svg>`;
    const url = "data:image/svg+xml," + encodeURIComponent(map);
    if (previous?.querySelector("feImage")?.getAttribute("href") === url) continue;
    const defs = document.createElementNS(svg, "svg");
    defs.dataset.hbOblique = "";
    defs.style.cssText = "position:absolute;width:0;height:0;pointer-events:none";
    defs.setAttribute("aria-hidden", "true");
    const filter = document.createElementNS(svg, "filter");
    filter.id = "hb-docx-italic-" + ++nextId;
    filter.setAttribute("color-interpolation-filters", "sRGB");
    for (const [key, value] of Object.entries({x:"0", y:"0", width:"100%", height:"100%"})) {
      filter.setAttribute(key, value);
    }
    const image = document.createElementNS(svg, "feImage");
    image.setAttribute("href", url);
    image.setAttribute("preserveAspectRatio", "none");
    image.setAttribute("result", "map");
    const shift = document.createElementNS(svg, "feDisplacementMap");
    shift.setAttribute("in", "SourceGraphic");
    shift.setAttribute("in2", "map");
    shift.setAttribute("scale", String(scale));
    shift.setAttribute("xChannelSelector", "R");
    shift.setAttribute("yChannelSelector", "G");
    filter.append(image, shift);
    defs.append(filter);
    page.append(defs);
    canvas.style.filter = `url(#${filter.id})`;
    previous?.remove();
  }
}
