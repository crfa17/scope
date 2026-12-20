// SCOPE Liquid Glass runtime.
// 1. Refraction (Chromium + fine pointer only): for each [data-glass-refract] element, build a
//    displacement map for its exact size (rounded-rect SDF, squircle falloff, inward normals),
//    put it in a shared <svg> as a filter, and point the element's backdrop-filter at it.
//    One filter per distinct size; maps are rebuilt only when an element's size changes.
// 2. Directional light (fine pointer, motion allowed): the cursor is the light source. Each
//    visible .glass element gets the light direction, distance and local sheen position.
// Everything else (Safari, Firefox, touch, reduced motion) uses the CSS fallbacks in glass.css.

const SVG_NS = 'http://www.w3.org/2000/svg';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(pointer: fine)').matches;
const isChromium = !!(navigator as any).userAgentData?.brands?.some((b: { brand: string }) => b.brand === 'Chromium');
const canRefract = isChromium && finePointer && !matchMedia('(prefers-reduced-transparency: reduce)').matches;

// ---------------- Refraction ----------------
const REFRACT_SCALE = -22;   // negative = magnifying lens, as in the skill; kept subtle

function smoothstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Displacement map as a PNG data URI. R = x shift, G = y shift, 128 = none. */
function buildMap(w: number, h: number, r: number): string {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const bezel = Math.max(6, Math.min(r, h / 2, 16));
  const hx = w / 2 - r, hy = h / 2 - r;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const cx = x + 0.5 - w / 2, cy = y + 0.5 - h / 2;
      const qx = Math.abs(cx) - hx, qy = Math.abs(cy) - hy;
      // Rounded-rect SDF and its outward normal
      let dist: number, nx: number, ny: number;
      if (qx > 0 && qy > 0) {
        const l = Math.hypot(qx, qy);
        dist = l - r; nx = (qx / l) * Math.sign(cx); ny = (qy / l) * Math.sign(cy);
      } else if (qx > qy) {
        dist = qx - r; nx = Math.sign(cx); ny = 0;
      } else {
        dist = qy - r; nx = 0; ny = Math.sign(cy);
      }
      let R = 128, G = 128;
      if (dist <= 0 && dist > -bezel) {
        // Squircle-like profile: strongest at the rim, flat in the middle
        const t = smoothstep(-bezel, 0, dist);
        const mag = t * t;
        R = Math.round(128 - nx * mag * 127);   // inward
        G = Math.round(128 - ny * mag * 127);
      }
      const i = (y * w + x) * 4;
      d[i] = R; d[i + 1] = G; d[i + 2] = 128; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}

let defs: SVGDefsElement | null = null;
const filters = new Map<string, string>();

function filterFor(w: number, h: number, r: number): string {
  const key = `${w}x${h}x${r}`;
  const existing = filters.get(key);
  if (existing) return existing;
  if (!defs) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    defs = document.createElementNS(SVG_NS, 'defs');
    svg.appendChild(defs);
    document.body.appendChild(svg);
  }
  const id = `lg-${key}`;
  const f = document.createElementNS(SVG_NS, 'filter');
  f.id = id;
  f.setAttribute('color-interpolation-filters', 'sRGB');
  f.setAttribute('x', '0%'); f.setAttribute('y', '0%'); f.setAttribute('width', '100%'); f.setAttribute('height', '100%');
  const im = document.createElementNS(SVG_NS, 'feImage');
  im.setAttribute('x', '0'); im.setAttribute('y', '0');
  im.setAttribute('width', String(w)); im.setAttribute('height', String(h));
  im.setAttribute('preserveAspectRatio', 'none');
  im.setAttribute('href', buildMap(w, h, r));
  im.setAttribute('result', 'map');
  const dm = document.createElementNS(SVG_NS, 'feDisplacementMap');
  dm.setAttribute('in', 'SourceGraphic'); dm.setAttribute('in2', 'map');
  dm.setAttribute('scale', String(REFRACT_SCALE));
  dm.setAttribute('xChannelSelector', 'R'); dm.setAttribute('yChannelSelector', 'G');
  f.append(im, dm);
  defs.appendChild(f);
  const url = `url(#${id})`;
  filters.set(key, url);
  return url;
}

function applyRefraction(el: HTMLElement) {
  const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
  if (w < 8 || h < 8) return;
  const br = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
  const r = Math.round(Math.min(br, w / 2, h / 2));
  el.style.setProperty('--lg-url', filterFor(w, h, r));
  el.dataset.lgReady = '';
}

if (canRefract) {
  document.documentElement.classList.add('lg-refract');
  const targets = document.querySelectorAll<HTMLElement>('[data-glass-refract]');
  const ro = new ResizeObserver((entries) => entries.forEach((e) => applyRefraction(e.target as HTMLElement)));
  targets.forEach((el) => ro.observe(el));
}

// ---------------- Directional light ----------------
if (finePointer && !reducedMotion) {
  const all = Array.from(document.querySelectorAll<HTMLElement>('.glass'));
  const visible = new Set<HTMLElement>();
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) visible.add(e.target as HTMLElement); else visible.delete(e.target as HTMLElement);
  }));
  all.forEach((el) => io.observe(el));

  let px = -1, py = -1, queued = false;
  const update = () => {
    queued = false;
    // Read all rects first, then write, to avoid layout thrash.
    const items = Array.from(visible, (el) => [el, el.getBoundingClientRect()] as const);
    for (const [el, rc] of items) {
      const cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2;
      const dx = px - cx, dy = py - cy;
      const angle = (Math.atan2(dx, -dy) * 180) / Math.PI;        // CSS gradient angle toward the light
      const k = Math.max(0, 1 - Math.hypot(dx, dy) / 700);        // nearer cursor = brighter rim
      const s = el.style;
      s.setProperty('--lg-a', `${angle.toFixed(1)}deg`);
      s.setProperty('--lg-k', k.toFixed(3));
      s.setProperty('--lg-x', `${(px - rc.left).toFixed(0)}px`);
      s.setProperty('--lg-y', `${(py - rc.top).toFixed(0)}px`);
    }
  };
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    px = e.clientX; py = e.clientY;
    if (!queued) { queued = true; requestAnimationFrame(update); }
  }, { passive: true });
  window.addEventListener('scroll', () => {
    if (px >= 0 && !queued) { queued = true; requestAnimationFrame(update); }
  }, { passive: true });
}
