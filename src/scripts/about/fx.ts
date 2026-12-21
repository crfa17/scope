// About page animation engine.
// - Ambient: rocket, satellite, paper plane, twinkling stars, self-drawing marks, occasional underline.
// - Random events: equal chance each, never the same twice in a row, one at a time.
// - Microinteractions: launchpad rocket, dinosaur jump, sleeping cat, stars, satellite doodle.
// Everything runs through one controller so it can pause (hidden tab), stop (toggle, leaving the
// page) and respect reduced motion. Only transform and opacity are animated.
import { fx } from '../../data/about-fx';
import { scanLines } from '../../data/about';
import { art, pixels, pixelsPal, dinoFrames, robotFrames, robotPalette, catFrames, pebble, cone } from './art';

type Pt = { x: number; y: number };
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const range = (r: readonly number[] | number[]) => rand(r[0], r[1]);
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

// ---------------- Controller: pausable timers + tracked animations ----------------
class Ctl {
  token = 0;
  paused = false;
  active = 0;
  private timers = new Set<{ due: number; left: number; id: number; cb: () => void }>();
  private anims = new Set<Animation>();
  private nodes = new Set<Element>();

  live(t: number) { return t === this.token; }

  after(sec: number, cb: () => void) {
    const t = { due: performance.now() + sec * 1000, left: sec * 1000, id: 0, cb };
    const run = () => { this.timers.delete(t); cb(); };
    t.cb = run;
    if (!this.paused) t.id = window.setTimeout(run, t.left);
    this.timers.add(t);
  }
  sleep(sec: number) { return new Promise<void>((res) => this.after(sec, res)); }

  animate(el: Element, kf: Keyframe[] | PropertyIndexedKeyframes, opts: KeyframeAnimationOptions) {
    const a = el.animate(kf, opts);
    this.anims.add(a);
    if (this.paused) a.pause();
    const done = () => this.anims.delete(a);
    a.addEventListener('finish', done); a.addEventListener('cancel', done);
    return a;
  }
  async play(el: Element, kf: Keyframe[] | PropertyIndexedKeyframes, opts: KeyframeAnimationOptions) {
    try { await this.animate(el, kf, opts).finished; return true; } catch { return false; }
  }
  track<T extends Element>(el: T) { this.nodes.add(el); return el; }
  drop(el?: Element | null) { if (!el) return; this.nodes.delete(el); el.remove(); }

  pause() {
    if (this.paused) return;
    this.paused = true;
    const now = performance.now();
    this.timers.forEach((t) => { clearTimeout(t.id); t.left = Math.max(0, t.due - now); });
    this.anims.forEach((a) => a.pause());
  }
  resume() {
    if (!this.paused) return;
    this.paused = false;
    const now = performance.now();
    this.timers.forEach((t) => { t.due = now + t.left; t.id = window.setTimeout(t.cb, t.left); });
    this.anims.forEach((a) => a.play());
  }
  stop() {
    this.token++;
    this.timers.forEach((t) => clearTimeout(t.id)); this.timers.clear();
    this.anims.forEach((a) => a.cancel()); this.anims.clear();
    this.nodes.forEach((n) => n.remove()); this.nodes.clear();
    this.active = 0;
    this.paused = false;
  }
}

// ---------------- Geometry helpers ----------------
function bezier(p0: Pt, p1: Pt, p2: Pt, p3: Pt) {
  return (t: number): Pt => {
    const u = 1 - t;
    return {
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    };
  };
}
/** Keyframes that move an element along a path, turning to face its direction of travel. */
function pathFrames(f: (t: number) => Pt, n = 40, opts: { face?: boolean; w?: number; h?: number; spin?: number; extra?: (t: number) => string } = {}) {
  const { face = true, w = 0, h = 0, spin = 0, extra } = opts;
  const out: Keyframe[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = f(t), q = f(Math.min(1, t + 0.01)), r0 = f(Math.max(0, t - 0.01));
    const ang = face ? (Math.atan2(q.y - r0.y, q.x - r0.x) * 180) / Math.PI : 0;
    out.push({ offset: t, transform: `translate(${(p.x - w / 2).toFixed(1)}px, ${(p.y - h / 2).toFixed(1)}px) rotate(${(ang + spin * t).toFixed(1)}deg)${extra ? ' ' + extra(t) : ''}` });
  }
  return out;
}

// ---------------- Engine ----------------
export function startFx() {
  const sky = document.querySelector<HTMLElement>('[data-fx-sky]');
  const doc = document.querySelector<HTMLElement>('[data-fx-doc]');
  const paper = document.querySelector<HTMLElement>('.paper');
  const toggle = document.querySelector<HTMLButtonElement>('[data-fx-toggle]');
  if (!sky || !doc || !paper || !toggle) return;

  const ctl = new Ctl();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mobile = () => innerWidth <= fx.mobile.breakpoint;
  const scale = () => (mobile() ? 0.75 : 1);
  const every = (r: number[]) => range(r) * (mobile() ? fx.mobile.intervalMultiplier : 1);
  const allowed = (name: string) => !(mobile() && fx.mobile.disabled.includes(name));
  const maxActive = () => (mobile() ? fx.maxSimultaneous.mobile : fx.maxSimultaneous.desktop);
  const canSpawn = () => ctl.active < maxActive();
  const W = () => innerWidth, H = () => innerHeight;

  const el = (layer: HTMLElement, cls: string, html = '', w = 0) => {
    const d = ctl.track(document.createElement('div'));
    d.className = `fx ${cls}`;
    if (html) d.innerHTML = html;
    if (w) d.style.width = `${w}px`;
    layer.appendChild(d);
    return d;
  };
  /** Rect of an element in the doc layer's coordinates */
  const inDoc = (e: Element) => {
    const r = e.getBoundingClientRect(), d = doc.getBoundingClientRect();
    return { x: r.left - d.left, y: r.top - d.top, w: r.width, h: r.height };
  };
  const visible = (e: Element, margin = 40) => {
    const r = e.getBoundingClientRect();
    return r.bottom > 80 + margin && r.top < H() - margin && r.right > 0 && r.left < W();
  };
  const visibleOf = <T extends Element>(sel: string, margin = 40) => Array.from(document.querySelectorAll<T>(sel)).filter((e) => visible(e, margin));

  // Keep the sky inside the paper area (it must not fly over the dark footer)
  const clipSky = () => {
    const b = paper.getBoundingClientRect().bottom;
    sky.style.clipPath = b < H() ? `inset(0 0 ${Math.max(0, H() - b)}px 0)` : '';
  };
  addEventListener('scroll', () => requestAnimationFrame(clipSky), { passive: true });
  addEventListener('resize', clipSky);
  clipSky();

  // ================= Ambient =================
  async function rocket(t: number) {
    if (!canSpawn()) return;
    ctl.active++;
    const w = 66 * scale();
    const r = el(sky, 'fx-rocket', art.rocket, w);
    const ltr = Math.random() < 0.5, diag = Math.random() < 0.5;
    const y0 = rand(0.12, 0.8) * H(), y1 = diag ? y0 + rand(-0.45, 0.45) * H() : y0 + rand(-40, 40);
    const p0 = { x: ltr ? -w : W() + w, y: y0 }, p3 = { x: ltr ? W() + w : -w, y: y1 };
    const curved = Math.random() < fx.ambient.rocket.curvedChance;
    const bend = curved ? rand(-0.35, 0.35) * H() : 0;
    const f = bezier(p0, { x: p0.x + (p3.x - p0.x) * 0.33, y: p0.y + bend }, { x: p0.x + (p3.x - p0.x) * 0.66, y: p3.y + bend }, p3);
    const dur = range(fx.ambient.rocket.duration) * 1000;
    // exhaust puffs dropped along the path
    for (let i = 1; i <= 7; i++) {
      const p = f(i / 9);
      const puff = el(sky, 'fx-puff');
      puff.style.transform = `translate(${p.x}px, ${p.y}px)`;
      ctl.animate(puff, [{ opacity: 0, transform: `translate(${p.x}px, ${p.y}px) scale(0.4)` }, { opacity: 0.5, offset: 0.1 }, { opacity: 0, transform: `translate(${p.x}px, ${p.y}px) scale(1.6)` }],
        { duration: 900, delay: (dur * i) / 9, fill: 'both', easing: 'ease-out' }).finished.then(() => ctl.drop(puff), () => {});
    }
    await ctl.play(r, pathFrames(f, 30, { w, h: w * 0.4 }), { duration: dur, easing: 'cubic-bezier(.6,0,.85,.55)', fill: 'both' });
    ctl.drop(r); ctl.active--;
  }
  function rocketLoop(t: number, first = true) {
    ctl.after(first ? range(fx.ambient.rocket.firstAfter) : every(fx.ambient.rocket.every), async () => {
      if (!ctl.live(t)) return;
      await rocket(t);
      if (ctl.live(t)) rocketLoop(t, false);
    });
  }

  async function satelliteLoop(t: number) {
    if (!allowed('satellite')) return;
    const w = 58;
    const s = el(sky, 'fx-sat', art.satellite, w);
    s.style.opacity = '0.4';
    const sig = s.querySelector('.sig');
    const pulse = () => {
      if (!ctl.live(t)) return;
      if (sig) ctl.animate(sig, [{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: 1400, easing: 'ease-in-out' });
      ctl.after(range(fx.ambient.satellite.pulseEvery), pulse);
    };
    pulse();
    let ltr = true;
    while (ctl.live(t)) {
      const y = rand(0.1, 0.45) * H();
      const p0 = { x: ltr ? -w * 1.5 : W() + w * 1.5, y }, p3 = { x: ltr ? W() + w * 1.5 : -w * 1.5, y: y + rand(-80, 80) };
      const f = bezier(p0, { x: (p0.x * 2 + p3.x) / 3, y: y - 60 }, { x: (p0.x + p3.x * 2) / 3, y: y + 60 }, p3);
      const ok = await ctl.play(s, pathFrames(f, 24, { face: false, w, h: w * 0.6, spin: rand(-40, 40) }), { duration: range(fx.ambient.satellite.crossing) * 1000, easing: 'linear', fill: 'both' });
      if (!ok || !ctl.live(t)) return;
      await ctl.sleep(range(fx.ambient.satellite.restAfter));
      ltr = !ltr;
    }
  }

  async function plane(t: number) {
    if (!allowed('plane') || !canSpawn()) return;
    ctl.active++;
    const w = 40;
    const p = el(sky, 'fx-plane', art.plane, w);
    const ltr = Math.random() < 0.5;
    const y0 = rand(0.2, 0.7) * H();
    const p0 = { x: ltr ? -60 : W() + 60, y: y0 }, p3 = { x: ltr ? W() + 60 : -60, y: y0 + rand(-0.2, 0.2) * H() };
    const base = bezier(p0, { x: W() * (ltr ? 0.3 : 0.7), y: y0 - rand(80, 180) }, { x: W() * (ltr ? 0.65 : 0.35), y: y0 + rand(60, 160) }, p3);
    const loop = Math.random() < fx.ambient.plane.loopChance;
    const R = 46;
    const f = (u: number): Pt => {
      if (!loop) return base(u);
      // a small loop in the middle of the flight
      if (u < 0.42) return base(u / 0.84);
      if (u > 0.58) return base((u - 0.16) / 0.84);
      const c = base(0.5), a = ((u - 0.42) / 0.16) * Math.PI * 2;
      const dir = ltr ? 1 : -1;
      return { x: c.x + Math.sin(a) * R * dir, y: c.y - (1 - Math.cos(a)) * R };
    };
    const dur = range(fx.ambient.plane.duration) * 1000;
    // dashed trail that fades
    for (let i = 1; i < 46; i++) {
      const u = i / 46, a = f(u), b = f(u + 0.008);
      const dash = el(sky, 'fx-dash');
      const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      dash.style.transform = `translate(${a.x}px, ${a.y}px) rotate(${ang}deg)`;
      dash.style.opacity = '0';
      ctl.animate(dash, [{ opacity: 0.4 }, { opacity: 0 }], { duration: 2600, delay: dur * u, fill: 'both', easing: 'ease-in' })
        .finished.then(() => ctl.drop(dash), () => {});
    }
    await ctl.play(p, pathFrames(f, 60, { w, h: 24 }), { duration: dur, easing: 'ease-in-out', fill: 'both' });
    ctl.drop(p); ctl.active--;
  }
  function planeLoop(t: number, first = true) {
    ctl.after(first ? range(fx.ambient.plane.firstAfter) : every(fx.ambient.plane.every), async () => {
      if (!ctl.live(t)) return;
      await plane(t);
      if (ctl.live(t)) planeLoop(t, false);
    });
  }

  // Occasional re-drawn underline on the hero heading
  function underlineLoop(t: number) {
    ctl.after(rand(22, 34), () => {
      if (!ctl.live(t)) return;
      const u = document.querySelector('.mark-line');
      if (u && visible(u, 0)) { u.classList.remove('drawn'); requestAnimationFrame(() => requestAnimationFrame(() => u.classList.add('drawn'))); }
      underlineLoop(t);
    });
  }

  // ================= Random events =================
  type Ev = { name: string; ready: () => boolean; run: (t: number) => Promise<void> };

  const dinoSvg = (rows: string[]) => pixels(rows, 1.5);
  const robotSvg = (rows: string[]) => pixelsPal(rows, robotPalette, 2.6);
  const events: Ev[] = [
    {
      name: 'dino',
      ready: () => { const g = document.querySelector('[data-fx-ground]'); return !!g && visible(g, 10); },
      run: async (t) => {
        const g = inDoc(document.querySelector('[data-fx-ground]')!);
        const run = el(doc, 'fx-dino');
        run.innerHTML = `<div class="jumper"><span class="f fa">${dinoSvg(dinoFrames.a)}</span><span class="f fb">${dinoSvg(dinoFrames.b)}</span></div>`;
        run.style.pointerEvents = 'auto';
        const jumper = run.querySelector('.jumper')!;
        const dw = 56, dh = 42, groundY = g.y + g.h - dh - 1;
        const obs: number[] = [];
        const n = 3;
        for (let i = 0; i < n; i++) {
          const x = g.w * (0.22 + i * 0.25 + rand(-0.05, 0.05));
          obs.push(x);
          const o = el(doc, 'fx-obst', pixels(Math.random() < 0.5 ? pebble : cone, 3));
          const oh = Number(o.querySelector('svg')!.getAttribute('height'));
          o.style.transform = `translate(${x}px, ${g.y + g.h - oh - 1}px)`;
          ctl.animate(o, [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.92 }, { opacity: 0 }], { duration: 8200, fill: 'both' })
            .finished.then(() => ctl.drop(o), () => {});
        }
        const dur = 7800;
        const x0 = -60, x1 = g.w + 60;
        // jump over each obstacle
        const kf: Keyframe[] = [{ offset: 0, transform: 'translateY(0)' }];
        obs.forEach((x) => {
          const c = (x + 8 - x0) / (x1 - x0) - 0.012;
          kf.push({ offset: c - 0.035, transform: 'translateY(0)', easing: 'cubic-bezier(.2,.7,.4,1)' }, { offset: c, transform: 'translateY(-34px)', easing: 'cubic-bezier(.6,0,.8,.3)' }, { offset: c + 0.035, transform: 'translateY(0)' });
        });
        kf.push({ offset: 1, transform: 'translateY(0)' });
        ctl.animate(jumper, kf, { duration: dur, fill: 'both' });
        run.addEventListener('click', () => ctl.animate(jumper, [{ transform: 'translateY(0)' }, { transform: 'translateY(-26px)', offset: 0.45 }, { transform: 'translateY(0)' }], { duration: 480, easing: 'ease-out', composite: 'add' }));
        await ctl.play(run, [{ transform: `translate(${x0}px, ${groundY}px)` }, { transform: `translate(${x1}px, ${groundY}px)` }], { duration: dur, easing: 'linear', fill: 'both' });
        ctl.drop(run);
      },
    },
    {
      name: 'ufo',
      ready: () => visibleOf('[data-scan-target]', 60).length > 0,
      run: async (t) => {
        const target = pick(visibleOf<HTMLElement>('[data-scan-target]', 60));
        const pol = target.closest('.polaroid') as HTMLElement;
        const r = inDoc(target);
        const w = 74;
        const u = el(doc, 'fx-ufo', art.ufo, w);
        const beam = u.querySelector('.beam')!;
        ctl.animate(beam, [{ opacity: 0 }], { duration: 1, fill: 'forwards' });
        const hx = r.x + r.w / 2 - w / 2, hy = r.y - w * 0.55;
        const from = { x: Math.random() < 0.5 ? -100 : doc.clientWidth + 100, y: r.y - 260 };
        await ctl.play(u, [{ transform: `translate(${from.x}px, ${from.y}px) rotate(-8deg)` }, { transform: `translate(${hx}px, ${hy}px) rotate(0deg)` }], { duration: 1600, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' });
        if (!ctl.live(t)) return;
        await ctl.play(beam, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, fill: 'both' });
        const base = getComputedStyle(pol).transform;
        const b = base === 'none' ? '' : base;
        await ctl.play(pol, [{ transform: `${b}` }, { transform: `${b} translateY(-12px) rotate(1.5deg)`, offset: 0.55 }, { transform: `${b} translateY(-9px) rotate(-1deg)`, offset: 0.8 }, { transform: `${b} translateY(-11px) rotate(1deg)` }], { duration: 1500, easing: 'ease-in-out', fill: 'both' });
        await ctl.play(pol, [{ transform: `${b} translateY(-11px) rotate(1deg)` }, { transform: `${b}` }], { duration: 260, easing: 'cubic-bezier(.6,0,.9,.4)', fill: 'none' });
        if (!ctl.live(t)) return;
        await ctl.play(beam, [{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'both' });
        // gives up: a little shrug, then leaves
        await ctl.play(u, [{ transform: `translate(${hx}px, ${hy}px)` }, { transform: `translate(${hx}px, ${hy}px) rotate(-6deg)`, offset: 0.33 }, { transform: `translate(${hx}px, ${hy}px) rotate(6deg)`, offset: 0.66 }, { transform: `translate(${hx}px, ${hy}px)` }], { duration: 600, fill: 'both' });
        await ctl.play(u, [{ transform: `translate(${hx}px, ${hy}px)` }, { transform: `translate(${hx + rand(-200, 200)}px, ${hy - 600}px) rotate(10deg)` }], { duration: 900, easing: 'cubic-bezier(.6,0,.9,.5)', fill: 'both' });
        ctl.drop(u);
      },
    },
    {
      name: 'drone',
      ready: () => visibleOf('[data-scan-target]', 60).length > 0,
      run: (t) => scan(t),
    },
    {
      name: 'inspect',
      ready: () => visibleOf('.o-icon', 20).length >= 2,
      run: (t) => inspect(t),
    },
    {
      name: 'cat',
      ready: () => visibleOf('[data-fx-perch]', 30).length > 0,
      run: async (t) => {
        const h = pick(visibleOf<HTMLElement>('[data-fx-perch]', 30));
        const range_ = document.createRange(); range_.selectNodeContents(h);
        const tr = range_.getBoundingClientRect();
        const d = doc.getBoundingClientRect();
        const top = tr.top - d.top, left = tr.left - d.left, right = Math.min(tr.right, h.getBoundingClientRect().right) - d.left;
        const c = el(doc, 'fx-cat');
        const sp = (rows: string[]) => pixels(rows, 3);
        c.innerHTML = `<span class="f wa">${sp(catFrames.walkA)}</span><span class="f wb">${sp(catFrames.walkB)}</span>`;
        c.classList.add('walking');
        c.style.pointerEvents = 'auto';
        const ch = 24;
        const y = top - ch + 2;
        const sitX = left + (right - left) * rand(0.35, 0.7);
        await ctl.play(c, [{ transform: `translate(${right + 30}px, ${y}px)`, opacity: 0 }, { opacity: 1, offset: 0.1 }, { transform: `translate(${sitX}px, ${y}px)`, opacity: 1 }], { duration: 3600, easing: 'linear', fill: 'both' });
        if (!ctl.live(t)) return;
        const set = (rows: string[], cls: string) => { c.className = `fx fx-cat ${cls}`; c.innerHTML = sp(rows); };
        const place = (dy = 0) => (c.style.transform = `translate(${sitX}px, ${y + dy}px)`);
        set(catFrames.sit, 'sit'); place(-3);
        await ctl.sleep(1.2);
        set(catFrames.stretch, 'stretch'); place(3);
        await ctl.sleep(1.1);
        set(catFrames.sleep, 'sleeping'); place(6);
        const z = el(doc, 'fx-z');
        z.textContent = 'z z z';
        z.style.transform = `translate(${sitX + 34}px, ${y - 16}px)`;
        const zA = ctl.animate(z, [{ opacity: 0, transform: `translate(${sitX + 34}px, ${y - 6}px)` }, { opacity: 0.8, offset: 0.4 }, { opacity: 0, transform: `translate(${sitX + 44}px, ${y - 26}px)` }], { duration: 2400, iterations: 5 });
        let woke = false;
        const wake = () => { woke = true; };
        c.addEventListener('click', wake, { once: true });
        for (let i = 0; i < 24 && !woke && ctl.live(t); i++) await ctl.sleep(0.5);
        zA.cancel(); ctl.drop(z);
        if (!ctl.live(t)) return;
        if (woke) {
          set(catFrames.sit, 'sit'); place(-3);
          await ctl.play(c, [{ transform: `translate(${sitX}px, ${y - 3}px)` }, { transform: `translate(${sitX}px, ${y - 18}px)`, offset: 0.4 }, { transform: `translate(${sitX}px, ${y - 3}px)` }], { duration: 420, easing: 'ease-out' });
          c.className = 'fx fx-cat walking'; c.innerHTML = `<span class="f wa">${sp(catFrames.walkA)}</span><span class="f wb">${sp(catFrames.walkB)}</span>`;
          await ctl.play(c, [{ transform: `translate(${sitX}px, ${y}px)`, opacity: 1 }, { opacity: 1, offset: 0.8 }, { transform: `translate(${left - 60}px, ${y}px)`, opacity: 0 }], { duration: 1800, easing: 'linear', fill: 'both' });
        } else {
          await ctl.play(c, [{ opacity: 1 }, { opacity: 0 }], { duration: 900, fill: 'both' });
        }
        ctl.drop(c);
      },
    },
    {
      // Along a dashed section line: usually the T-rex chases the robot, now and then the robot chases a scared T-rex
      name: 'chase',
      ready: () => ledges().length > 0,
      run: async (t) => {
        const ly = pick(ledges());
        const robotChases = Math.random() < 0.3;
        const ltr = Math.random() < 0.5;
        const W_ = doc.clientWidth;
        const rw = 31, rh = 42;
        const dw = 56, dh = 42;
        const frames = robotChases ? [dinoFrames.scaredA, dinoFrames.scaredB] : [dinoFrames.a, dinoFrames.b];
        const dino = el(doc, 'fx-dino');
        dino.innerHTML = `<div class="flip"><div class="jumper"><span class="f fa">${dinoSvg(frames[0])}</span><span class="f fb">${dinoSvg(frames[1])}</span></div></div>`;
        const rf = robotChases ? [robotFrames.runA, robotFrames.runB] : [robotFrames.panicA, robotFrames.panicB];
        const robot = el(doc, 'fx-pxrobot', `<div class="flip"><div class="jumper"><span class="f fa">${robotSvg(rf[0])}</span><span class="f fb">${robotSvg(rf[1])}</span></div></div>`);
        // both sprites face right; mirror them when running left
        if (!ltr) [dino, robot].forEach((n) => (n.querySelector<HTMLElement>('.flip')!.style.transform = 'scaleX(-1)'));
        const gap = 78; // distance between the two
        const leader = robotChases ? dino : robot, chaser = robotChases ? robot : dino;
        const lw = robotChases ? dw : rw, cw = robotChases ? rw : dw;
        const yOf = (n: HTMLElement) => ly - (n === dino ? dh : rh) + 1;
        const span = W_ + 2 * (gap + 120);
        const x0 = ltr ? -lw - 20 : W_ + 20, dir = ltr ? 1 : -1;
        const dur = rand(4200, 5200);
        const run = (n: HTMLElement, start: number) => ctl.play(n, [
          { transform: `translate(${start}px, ${yOf(n)}px)` },
          { transform: `translate(${start + dir * span}px, ${yOf(n)}px)` },
        ], { duration: dur, easing: 'linear', fill: 'both' });
        // little hops so the running reads at a glance
        ctl.animate(dino.querySelector('.jumper')!, [{ transform: 'translateY(0)' }, { transform: 'translateY(-4px)' }, { transform: 'translateY(0)' }], { duration: 220, iterations: Infinity, easing: 'ease-in-out' });
        ctl.animate(robot.querySelector('.jumper')!, [{ transform: 'translateY(0)' }, { transform: 'translateY(-3px)' }, { transform: 'translateY(0)' }], { duration: 180, iterations: Infinity, easing: 'ease-in-out' });
        await Promise.all([run(leader, x0), run(chaser, x0 - dir * (gap + (cw + lw) / 2))]);
        ctl.drop(dino); ctl.drop(robot);
      },
    },
    {
      name: 'duck',
      ready: () => visibleOf('.sitem', 40).length > 0,
      run: async (t) => {
        const item = pick(visibleOf<HTMLElement>('.sitem', 40));
        const r = inDoc(item.querySelector('.sbtn')!);
        const w = 40;
        const d = el(doc, 'fx-duck', art.duck, w);
        const x = r.x + r.w - 14, y = r.y + r.h - w * 0.82 + 6;
        const at = (dy: number, s = 1) => `translate(${x}px, ${y + dy}px) scale(${s})`;
        await ctl.play(d, [{ transform: at(10, 0.6), opacity: 0 }, { transform: at(0), opacity: 1 }], { duration: 300, easing: 'ease-out', fill: 'both' });
        await ctl.play(d, [{ transform: at(0) }, { transform: at(-9), offset: 0.3 }, { transform: at(0), offset: 0.55 }, { transform: at(-4), offset: 0.75 }, { transform: at(0) }], { duration: 1300, iterations: 3, fill: 'both' });
        await ctl.sleep(1.5);
        await ctl.play(d, [{ transform: at(0), opacity: 1 }, { transform: at(8, 0.7), opacity: 0 }], { duration: 300, fill: 'both' });
        ctl.drop(d);
      },
    },
    {
      name: 'astronaut',
      ready: () => true,
      run: async (t) => {
        const w = 42 * scale();
        const a = el(sky, 'fx-astro', art.astronaut, w);
        a.style.opacity = '0.55';
        const ltr = Math.random() < 0.5, y = rand(0.2, 0.7) * H();
        const p0 = { x: ltr ? -80 : W() + 80, y }, p3 = { x: ltr ? W() + 80 : -80, y: y + rand(-120, 120) };
        const f = bezier(p0, { x: W() * 0.35, y: y - 80 }, { x: W() * 0.65, y: y + 80 }, p3);
        await ctl.play(a, pathFrames(f, 30, { face: false, w, h: w * 1.15, spin: (ltr ? 1 : -1) * 400 }), { duration: rand(16, 22) * 1000, easing: 'linear', fill: 'both' });
        ctl.drop(a);
      },
    },
    {
      name: 'meteor',
      ready: () => true,
      run: async (t) => {
        const w = 90 * scale();
        const m = el(sky, 'fx-meteor', art.meteor, w);
        const ltr = Math.random() < 0.5;
        const p0 = { x: ltr ? -w : W() + w, y: rand(0.05, 0.3) * H() };
        const end = { x: W() * rand(0.45, 0.75), y: p0.y + rand(0.25, 0.45) * H() };
        const f = (u: number) => ({ x: p0.x + (end.x - p0.x) * u, y: p0.y + (end.y - p0.y) * u });
        await ctl.play(m, pathFrames(f, 2, { w, h: w * 0.3 }), { duration: 1100, easing: 'cubic-bezier(.3,0,.9,.6)', fill: 'both' });
        ctl.drop(m);
        if (!ctl.live(t)) return;
        // breaks into particles
        await Promise.all(Array.from({ length: 9 }, () => {
          const p = el(sky, 'fx-bit');
          const a = rand(0, Math.PI * 2), dist = rand(20, 70);
          return ctl.play(p, [{ transform: `translate(${end.x}px, ${end.y}px) scale(1)`, opacity: 1 }, { transform: `translate(${end.x + Math.cos(a) * dist}px, ${end.y + Math.sin(a) * dist + 20}px) scale(0.2)`, opacity: 0 }], { duration: rand(500, 900), easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'both' }).then(() => ctl.drop(p));
        }));
      },
    },
    {
      name: 'eyes',
      ready: () => fine && visibleOf('.tcard .polaroid', 80).length > 0,
      run: async (t) => {
        const card = pick(visibleOf<HTMLElement>('.tcard .polaroid', 80)).closest('.tcard') as HTMLElement;
        const e = ctl.track(document.createElement('div'));
        e.className = 'fx-eyes';
        e.innerHTML = art.eyes;
        e.style.left = `${rand(25, 60)}%`;
        card.insertBefore(e, card.firstChild);
        const pupils = Array.from(e.querySelectorAll<SVGCircleElement>('.pupil'));
        const look = (ev: PointerEvent) => {
          const r = e.getBoundingClientRect();
          const dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height / 2);
          const m = Math.hypot(dx, dy) || 1;
          pupils.forEach((p) => p.setAttribute('transform', `translate(${((dx / m) * 3).toFixed(1)} ${((dy / m) * 3).toFixed(1)})`));
        };
        addEventListener('pointermove', look, { passive: true });
        await ctl.play(e, [{ transform: 'translateY(26px)' }, { transform: 'translateY(0)' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' });
        await ctl.sleep(4.5);
        await ctl.play(e, [{ transform: 'translateY(0)' }, { transform: 'translateY(26px)' }], { duration: 450, easing: 'ease-in', fill: 'both' });
        removeEventListener('pointermove', look);
        ctl.drop(e);
      },
    },
    {
      name: 'screw',
      ready: () => { const h = document.querySelector('[data-fx-hardware]'); return !!h && visible(h, 60); },
      run: async (t) => {
        const r = inDoc(document.querySelector('[data-fx-hardware]')!);
        const w = 10;
        const s = el(doc, 'fx-screw', art.screw, w);
        const x = r.x + r.w * 0.4, y0 = r.y + r.h * 0.6, floor = y0 + 110;
        const at = (dx: number, y: number, rot: number) => `translate(${x + dx}px, ${y}px) rotate(${rot}deg)`;
        await ctl.play(s, [{ transform: at(0, y0, 0), opacity: 0 }, { opacity: 1, offset: 0.05 }, { transform: at(0, floor, 30), opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.5,0,1,.6)', fill: 'both' });
        await ctl.play(s, [{ transform: at(0, floor, 30) }, { transform: at(8, floor - 26, 120), offset: 0.5, easing: 'ease-in' }, { transform: at(16, floor, 210) }], { duration: 420, easing: 'ease-out', fill: 'both' });
        await ctl.play(s, [{ transform: at(16, floor, 210) }, { transform: at(22, floor - 8, 260), offset: 0.5, easing: 'ease-in' }, { transform: at(28, floor, 290) }], { duration: 240, easing: 'ease-out', fill: 'both' });
        await ctl.play(s, [{ transform: `${at(28, floor, 290)} rotate(0deg)`, opacity: 1 }, { opacity: 1, offset: 0.75 }, { transform: `${at(190, floor, 290)} rotate(720deg)`, opacity: 0 }], { duration: 1800, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'both' });
        ctl.drop(s);
      },
    },
    {
      name: 'confusedSatellite',
      ready: () => true,
      run: async (t) => {
        const w = 52 * scale();
        const s = el(sky, 'fx-sat2', art.satellite, w);
        s.style.opacity = '0.6';
        const ltr = Math.random() < 0.5, y = rand(0.12, 0.5) * H();
        const p0 = { x: ltr ? -w : W() + w, y }, mid = { x: W() * rand(0.4, 0.6), y: y + rand(-30, 30) }, p3 = { x: ltr ? W() + w : -w, y: y + rand(-50, 50) };
        const at = (p: Pt, rot: number) => `translate(${p.x - w / 2}px, ${p.y - w * 0.3}px) rotate(${rot}deg)`;
        await ctl.play(s, [{ transform: at(p0, 0) }, { transform: at(mid, 8) }], { duration: 3800, easing: 'ease-out', fill: 'both' });
        await ctl.play(s, [{ transform: at(mid, 8) }, { transform: at({ x: mid.x + 6, y: mid.y - 4 }, 250), offset: 0.35 }, { transform: at({ x: mid.x - 4, y: mid.y + 4 }, 470), offset: 0.7 }, { transform: at(mid, 720) }], { duration: 1700, easing: 'ease-in-out', fill: 'both' });
        await ctl.play(s, [{ transform: at(mid, 720) }, { transform: at(mid, 714), offset: 0.3 }, { transform: at(p3, 720) }], { duration: 4200, easing: 'ease-in', fill: 'both' });
        ctl.drop(s);
      },
    },
    {
      name: 'cursor',
      ready: () => fine && visibleOf('.d-star', 60).length > 0,
      run: async (t) => {
        const star = pick(visibleOf<HTMLElement>('.d-star', 60));
        const r = inDoc(star);
        const w = 18;
        const c = el(doc, 'fx-cursor walking', art.cursor, w);
        const tx = r.x + r.w * 0.5 - 3, ty = r.y + r.h * 0.5 - 2;
        const fromLeft = r.x > doc.clientWidth / 2;
        const sx = fromLeft ? tx - 220 : tx + 220;
        await ctl.play(c, [{ transform: `translate(${sx}px, ${ty + 40}px)`, opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translate(${tx}px, ${ty}px)`, opacity: 1 }], { duration: 1800, easing: 'ease-in-out', fill: 'both' });
        c.classList.remove('walking');
        await ctl.sleep(0.4);
        await ctl.play(c, [{ transform: `translate(${tx}px, ${ty}px) scale(1)` }, { transform: `translate(${tx}px, ${ty}px) scale(0.82)`, offset: 0.5 }, { transform: `translate(${tx}px, ${ty}px) scale(1)` }], { duration: 220, fill: 'both' });
        sparkle(star);
        await ctl.play(c, [{ transform: `translate(${tx}px, ${ty}px)` }, { transform: `translate(${tx}px, ${ty - 22}px)`, offset: 0.5 }, { transform: `translate(${tx}px, ${ty}px)` }], { duration: 300, easing: 'ease-out', fill: 'both' });
        c.classList.add('walking', 'fast');
        const ex = fromLeft ? doc.clientWidth + 40 : -40;
        await ctl.play(c, [{ transform: `translate(${tx}px, ${ty}px) scaleX(${fromLeft ? 1 : -1})` }, { transform: `translate(${ex}px, ${ty + rand(-60, 60)}px) scaleX(${fromLeft ? 1 : -1})` }], { duration: 900, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'both' });
        ctl.drop(c);
      },
    },
  ];

  /** y positions (doc layer) of visible dashed lines the characters can run along */
  function ledges() {
    const d = doc.getBoundingClientRect();
    const ys = Array.from(document.querySelectorAll<HTMLElement>('[data-fx-ledge]'))
      .filter((s) => getComputedStyle(s).borderTopStyle !== 'none')
      .map((s) => s.getBoundingClientRect().top);
    const g = document.querySelector('[data-fx-ground]');
    if (g) ys.push(g.getBoundingClientRect().bottom);
    return ys.filter((y) => y > 140 && y < H() - 30).map((y) => y - d.top);
  }


  // The drone visits each origin icon in turn: frames it, sweeps a scan over it and tags it
  async function inspect(t: number) {
    const icons = visibleOf<HTMLElement>('.o-icon', 20);
    const w = 56;
    const dr = el(doc, 'fx-drone', art.drone, w);
    const dh = dr.offsetHeight || w * 0.47;
    const hover = (r: { x: number; y: number; w: number }) => ({ x: r.x + r.w / 2 - w / 2, y: r.y - dh - 16 });
    const at = (p: Pt, rot = 0) => `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${rot}deg)`;
    const firstStop = hover(inDoc(icons[0]));
    const fromLeft = Math.random() < 0.5;
    let cur: Pt = { x: fromLeft ? -90 : doc.clientWidth + 90, y: firstStop.y - 180 };
    const fly = async (to: Pt, dur: number) => {
      const tilt = Math.max(-12, Math.min(12, (to.x - cur.x) / 12)) || (to.y > cur.y ? 4 : -4);
      await ctl.play(dr, [
        { transform: at(cur) },
        { transform: at({ x: (cur.x + to.x) / 2, y: (cur.y + to.y) / 2 }, tilt), offset: 0.5 },
        { transform: at(to) },
      ], { duration: dur, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'both' });
      cur = to;
    };
    await fly(firstStop, 1500);
    for (let i = 0; i < icons.length; i++) {
      if (!ctl.live(t)) return;
      const icon = icons[i];
      const r = inDoc(icon);
      if (i > 0) await fly(hover(r), 950);
      if (!ctl.live(t)) return;
      const bob = ctl.animate(dr, [{ transform: at(cur) }, { transform: at({ x: cur.x, y: cur.y - 3 }) }, { transform: at(cur) }], { duration: 900, iterations: Infinity, easing: 'ease-in-out' });

      // light cone from the drone down over the icon
      const coneTop = cur.y + dh - 2;
      const cone = el(doc, 'fx-cone');
      cone.style.width = `${r.w + 16}px`; cone.style.height = `${r.y + r.h + 6 - coneTop}px`;
      cone.style.transform = `translate(${r.x - 8}px, ${coneTop}px)`;
      // corner brackets that lock on, with a sweeping scan line
      const frame = el(doc, 'fx-frame', '<i></i><i></i><i></i><i></i><span class="scanline"></span>');
      frame.style.width = `${r.w + 16}px`; frame.style.height = `${r.h + 16}px`;
      const fp = `translate(${r.x - 8}px, ${r.y - 8}px)`;
      // readout above the step's label
      const step = icon.closest('.o-step');
      const isSelf = !!icon.querySelector('.rotor');
      const label = (step?.textContent ?? '').trim().toUpperCase();
      const tag = el(doc, 'fx-tag', `<span class="dot"></span><span class="txt">SCANNING</span>`);
      tag.style.transform = `translate(${r.x + r.w + 18}px, ${r.y - 18}px)`;

      ctl.animate(cone, [{ opacity: 0 }, { opacity: 1 }], { duration: 250, fill: 'both' });
      ctl.animate(frame, [{ transform: `${fp} scale(1.35)`, opacity: 0 }, { transform: `${fp} scale(0.96)`, opacity: 1, offset: 0.7 }, { transform: `${fp} scale(1)`, opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' });
      ctl.animate(tag, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'both' });
      ctl.animate(frame.querySelector('.scanline')!, [{ transform: 'translateY(0)' }, { transform: `translateY(${r.h + 14}px)` }], { duration: 650, iterations: 2, direction: 'alternate', easing: 'ease-in-out', delay: 300 });
      if (isSelf) icon.classList.add('fx-spin-rotors');
      await ctl.sleep(1.65);
      if (!ctl.live(t)) { icon.classList.remove('fx-spin-rotors'); return; }
      tag.classList.add('ok');
      tag.querySelector('.txt')!.textContent = isSelf ? "THAT'S ME" : `${label}: OK`;
      await ctl.sleep(0.9);
      icon.classList.remove('fx-spin-rotors');
      await Promise.all([cone, frame, tag].map((n) => ctl.play(n, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'both' })));
      [cone, frame, tag].forEach((n) => ctl.drop(n));
      bob.cancel();
    }
    if (!ctl.live(t)) return;
    await fly({ x: cur.x + (fromLeft ? 1 : -1) * 520, y: cur.y - 340 }, 1100);
    ctl.drop(dr);
  }

  async function scan(t: number) {
    const target = pick(visibleOf<HTMLElement>('[data-scan-target]', 60));
    const card = target.closest<HTMLElement>('.tcard')!;
    const who = card.dataset.member || 'UNKNOWN';
    const lines = pick(scanLines[who] ?? [['Status: Unknown']]);
    const dept = card.querySelector('.trole')?.textContent?.split(' ')[0]?.toUpperCase() ?? '';
    const r = inDoc(target);
    const w = 64;
    const dr = el(doc, 'fx-drone', art.drone, w);
    const hx = r.x + r.w / 2 - w / 2, hy = r.y - 40;
    const from = { x: Math.random() < 0.5 ? -90 : doc.clientWidth + 90, y: hy - 200 };
    await ctl.play(dr, [{ transform: `translate(${from.x}px, ${from.y}px) rotate(${from.x < 0 ? 12 : -12}deg)` }, { transform: `translate(${hx}px, ${hy}px) rotate(0deg)` }], { duration: fx.scan.hover * 1000, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' });
    if (!ctl.live(t)) return;
    const bob = ctl.animate(dr, [{ transform: `translate(${hx}px, ${hy}px)` }, { transform: `translate(${hx}px, ${hy - 4}px)` }, { transform: `translate(${hx}px, ${hy}px)` }], { duration: 1200, iterations: Infinity, easing: 'ease-in-out' });
    // scanning beam
    const beam = el(doc, 'fx-beam');
    beam.style.width = `${r.w}px`; beam.style.height = `${r.h}px`;
    beam.style.transform = `translate(${r.x}px, ${r.y}px)`;
    beam.innerHTML = '<span class="scanline"></span>';
    ctl.animate(beam, [{ opacity: 0 }, { opacity: 1 }], { duration: 250, fill: 'both' });
    ctl.animate(beam.firstElementChild!, [{ transform: 'translateY(0)' }, { transform: `translateY(${r.h - 2}px)` }], { duration: 1100, iterations: 2, direction: 'alternate', easing: 'ease-in-out' });
    await ctl.sleep(fx.scan.beam);
    if (!ctl.live(t)) return;
    // terminal panel
    const panel = el(doc, 'fx-panel');
    panel.style.transform = `translate(${r.x + 10}px, ${r.y + r.h * 0.46}px)`;
    panel.style.width = `${Math.max(180, r.w - 20)}px`;
    const all = [`SUBJECT: ${who}`, `DEPARTMENT: ${deptFor(who, dept)}`, ...lines, 'SCAN COMPLETE'];
    panel.innerHTML = all.map((l, i) => `<span class="pl${i === all.length - 1 ? ' done' : ''}">${l.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`).join('');
    const spans = Array.from(panel.children) as HTMLElement[];
    spans.forEach((s) => (s.style.opacity = '0'));
    ctl.animate(panel, [{ opacity: 0, transform: `translate(${r.x + 10}px, ${r.y + r.h * 0.46 + 6}px)` }, { opacity: 1, transform: `translate(${r.x + 10}px, ${r.y + r.h * 0.46}px)` }], { duration: 200, fill: 'both' });
    for (const s of spans) {
      if (!ctl.live(t)) return;
      ctl.animate(s, [{ opacity: 0 }, { opacity: 1 }], { duration: 120, fill: 'both' });
      await ctl.sleep(0.42);
    }
    await ctl.sleep(fx.scan.panel);
    if (!ctl.live(t)) return;
    await Promise.all([
      ctl.play(panel, [{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'both' }),
      ctl.play(beam, [{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'both' }),
    ]);
    ctl.drop(panel); ctl.drop(beam);
    bob.cancel();
    await ctl.play(dr, [{ transform: `translate(${hx}px, ${hy}px)` }, { transform: `translate(${hx + (Math.random() < 0.5 ? -1 : 1) * 500}px, ${hy - 300}px) rotate(14deg)` }], { duration: 1000, easing: 'cubic-bezier(.6,0,.9,.5)', fill: 'both' });
    ctl.drop(dr);
  }
  const deptFor = (who: string, fallback: string) => ({ AYUSH: 'BUSINESS', CHRIS: 'SOFTWARE', ETHAN: 'ALGORITHMS', PRANAV: 'ENGINEERING' } as Record<string, string>)[who] ?? fallback;

  let last = '';
  function randomLoop(t: number, first = true) {
    ctl.after(first ? range(fx.random.firstAfter) : every(fx.random.every), async () => {
      if (!ctl.live(t)) return;
      const names = fx.random.events as readonly string[];
      const choices = events.filter((e) => names.includes(e.name) && allowed(e.name) && e.name !== last && e.ready());
      if (!choices.length || !canSpawn()) { ctl.after(4, () => ctl.live(t) && randomLoop(t, false)); return; }
      const ev = pick(choices);
      last = ev.name;
      ctl.active++;
      try { await ev.run(t); } catch { /* an interrupted event is fine */ }
      if (ctl.live(t)) ctl.active--;
      if (ctl.live(t)) randomLoop(t, false);
    });
  }

  // ================= Always-on page behaviour =================
  // Handwriting, arrows and links draw themselves once visible
  const drawIO = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('drawn'); drawIO.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('[data-draw], .o-link').forEach((n) => drawIO.observe(n));

  // Stars twinkle at their own pace; clicking makes them sparkle
  const sparkle = (s: Element) => { s.classList.remove('sparkle'); void (s as HTMLElement).offsetWidth; s.classList.add('sparkle'); };
  document.querySelectorAll<HTMLElement>('.d-star').forEach((s) => {
    s.style.setProperty('--tw', `${range(fx.ambient.stars.twinkleEvery).toFixed(2)}s`);
    s.querySelector('svg')?.style.setProperty('animation-delay', `-${rand(0, 5).toFixed(2)}s`);
    s.addEventListener('click', () => sparkle(s));
  });

  // Launchpad rocket: ignition, liftoff with an exhaust trail, then a gentle landing back on the pad
  const pad = document.querySelector<HTMLElement>('[data-launch]');
  const launchBox = pad?.closest<HTMLElement>('.launch');
  let flying = false;
  pad?.addEventListener('click', async () => {
    if (!pad || !launchBox || flying) return;
    const flame = pad.querySelector('.flame');
    if (reduced) { flame?.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: 900 }); return; }
    flying = true;
    const R = 'rotate(-90deg)'; // the artwork points right; rotated it points up, so translateX moves it upward
    const puff = (x: number, y: number, dx: number, dy: number, size: number, dur: number, delay = 0) => {
      const p = document.createElement('span');
      p.className = 'lpuff';
      p.style.left = `${x}px`; p.style.top = `${y}px`; p.style.width = p.style.height = `${size}px`;
      launchBox.appendChild(p);
      p.animate([
        { transform: 'translate(-50%, -50%) scale(0.3)', opacity: 0 },
        { opacity: 0.95, offset: 0.12 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1)`, opacity: 0 },
      ], { duration: dur, delay, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' }).finished.then(() => p.remove(), () => p.remove());
    };
    const lw = launchBox.clientWidth, ground = launchBox.clientHeight - 6;

    // 1. ignition: flame on, rumble, smoke rolling out along the ground
    pad.classList.add('firing');
    for (let i = 0; i < 12; i++) { const side = i % 2 ? 1 : -1; puff(lw / 2 + side * 6, ground - 4, side * rand(26, 80), -rand(0, 16), rand(14, 26), rand(1100, 1700), i * 55); }
    const shake: Keyframe[] = [];
    for (let i = 0; i <= 10; i++) shake.push({ transform: `${R} translate(${i % 2 ? 1 : -1}px, ${(i % 3 - 1) * 1.4}px)` });
    shake.push({ transform: R });
    await pad.animate(shake, { duration: 650, easing: 'linear' }).finished;

    // 2. liftoff: slow off the pad, then accelerating out of the top of the window
    const D = pad.getBoundingClientRect().top + 260;
    const trail = window.setInterval(() => {
      const r = pad.getBoundingClientRect(), l = launchBox.getBoundingClientRect();
      if (r.bottom < -40) return;
      puff(r.left + r.width / 2 - l.left + rand(-3, 3), r.bottom - l.top + 2, rand(-10, 10), rand(14, 34), rand(9, 17), 1300);
    }, 55);
    const lift = pad.animate([
      { transform: `${R} translateX(0)`, easing: 'cubic-bezier(.4,0,.8,.6)' },
      { transform: `${R} translateX(14px)`, offset: 0.22, easing: 'cubic-bezier(.5,0,1,.6)' },
      { transform: `${R} translateX(${D}px)` },
    ], { duration: 2100, fill: 'forwards' });
    await lift.finished;
    clearInterval(trail);
    await new Promise((r) => setTimeout(r, 1400));

    // 3. comes back down on its flame and settles on the pad
    await pad.animate([
      { transform: `${R} translateX(160px)`, opacity: 0, easing: 'cubic-bezier(.15,.6,.3,1)' },
      { opacity: 1, offset: 0.2 },
      { transform: `${R} translateX(0)`, opacity: 1 },
    ], { duration: 1500, fill: 'none' }).finished.finally(() => lift.cancel());
    for (let i = 0; i < 6; i++) { const side = i % 2 ? 1 : -1; puff(lw / 2 + side * 6, ground - 4, side * rand(18, 46), -rand(0, 10), rand(10, 18), 900, i * 40); }
    pad.classList.remove('firing');
    flying = false;
  });

  // ================= Start / stop / toggle =================
  const stored = localStorage.getItem(fx.storageKey);
  let on = stored === null ? !reduced : stored === 'on';

  function start() {
    ctl.stop();
    const t = ctl.token;
    document.documentElement.classList.remove('fx-off');
    if (fx.ambient.rocket.enabled) rocketLoop(t);
    if (fx.ambient.satellite.enabled) satelliteLoop(t);
    if (fx.ambient.plane.enabled && allowed('plane')) planeLoop(t);
    underlineLoop(t);
    if (fx.random.enabled) randomLoop(t);
    if (document.hidden) ctl.pause();
  }
  function stop() {
    ctl.stop();
    document.documentElement.classList.add('fx-off');
  }
  function render() {
    toggle!.setAttribute('aria-pressed', String(on));
    toggle!.querySelector('[data-fx-label]')!.textContent = on ? 'Animations on' : 'Animations off';
  }
  toggle.addEventListener('click', () => {
    on = !on;
    localStorage.setItem(fx.storageKey, on ? 'on' : 'off');
    render();
    on ? start() : stop();
  });

  document.addEventListener('visibilitychange', () => (document.hidden ? ctl.pause() : ctl.resume()));
  addEventListener('pagehide', () => ctl.stop());
  addEventListener('pageshow', (e) => { if ((e as PageTransitionEvent).persisted && on) start(); });

  render();
  on ? start() : stop();

  // For testing from the console during development only
  if (import.meta.env.DEV) (window as any).__scopeFx = { ctl, run: (name: string) => { const e = events.find((x) => x.name === name); if (e && e.ready()) { ctl.active++; return e.run(ctl.token).finally(() => ctl.active--); } return Promise.resolve(); }, events: events.map((e) => e.name) };
}
