// Original monochrome artwork for the About page. Ink #111 on paper #F5F4F0.
// Line art is hand-tuned SVG; pixel sprites are drawn from text grids ('X' = ink).
// Shared by the page (static doodles, rendered at build time) and the animation engine.

const INK = '#111111';
const PAPER = '#F5F4F0';
const S = `stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"`;

// ---------------- Pixel sprites ----------------
/** Turn a text grid into an SVG. Horizontal runs merge into single rects. */
/** Like pixels(), but each character maps to a colour in `pal` ('.' is empty). */
export function pixelsPal(rows: string[], pal: Record<string, string>, cell = 3): string {
  const h = rows.length, w = Math.max(...rows.map((r) => r.length));
  let rects = '';
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      if (c !== '.' && pal[c]) {
        let run = 1;
        while (row[x + run] === c) run++;
        rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${pal[c]}"/>`;
        x += run;
      } else x++;
    }
  });
  return `<svg viewBox="0 0 ${w} ${h}" width="${w * cell}" height="${h * cell}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

export function pixels(rows: string[], cell = 3, extra = ''): string {
  const h = rows.length, w = Math.max(...rows.map((r) => r.length));
  let rects = '';
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (row[x] === 'X') {
        let run = 1;
        while (row[x + run] === 'X') run++;
        rects += `<rect x="${x}" y="${y}" width="${run}" height="1"/>`;
        x += run;
      } else x++;
    }
  });
  return `<svg viewBox="0 0 ${w} ${h}" width="${w * cell}" height="${h * cell}" shape-rendering="crispEdges" fill="${INK}" aria-hidden="true" ${extra}>${rects}</svg>`;
}

// Pixel T-rex traced from the team's reference image. Faces right.
// Two running frames, plus a scared pair (wide eye, open mouth, sweat drop).
export const dinoFrames = {
  a: [
    '........................XXXXXX.......',
    '.......................XXXXXXXXXXXX..',
    '......................XXXXX.XXXXXXXX.',
    '......................XXXXXXXXXXXXXX.',
    '......................XXXXXXXXXXXXXX.',
    '......................XXXXXXXXXXXXXX.',
    '......................XXXXXXXXXXXXX..',
    '......................XXXXXXXXXXXXX..',
    '.....................XXXXXXXXXXXXX...',
    '..................XXXXXXXXXX.........',
    '................XXXXXXXXXXX..........',
    '..............XXXXXXXXXXXXX..........',
    '.............XXXXXXXXXXXXXX..........',
    '............XXXXXXXXXXXXXXXXXX.......',
    '...........XXXXXXXXXXXXXXXX.XX.......',
    '..........XXXXXXXXXXXXXXXXXX.........',
    '.........XXXXXXXXXXXXXXXX..X.........',
    'XXX....XXXXXXXXXXXXXXXXXX............',
    '..XXXXXXXXXXXXXXXXXXXXXX.............',
    '...XXXXXXXXXXXXXXXXXXXX..............',
    '....XXXXXXXXXXXXXXXXXXX..............',
    '......XXXXXXXXXXXXXXXXX..............',
    '..............XXXX.XXXX..............',
    '..............XXX..XXX...............',
    '.............XXX..XXX................',
    '.............XXX...XX................',
    '.............XXX...XXX...............',
    '..............XXXX.XXXXX.............',
  ],
  b: [
    '........................XXXXXX.......',
    '.......................XXXXXXXXXXXX..',
    '......................XXXXX.XXXXXXXX.',
    '......................XXXXXXXXXXXXXX.',
    '......................XXXXXXXXXXXXXX.',
    '......................XXXXXXXXXXXXXX.',
    '......................XXXXXXXXXXXXX..',
    '......................XXXXXXXXXXXXX..',
    '.....................XXXXXXXXXXXXX...',
    '..................XXXXXXXXXX.........',
    '................XXXXXXXXXXX..........',
    '..............XXXXXXXXXXXXX..........',
    '.............XXXXXXXXXXXXXX..........',
    '............XXXXXXXXXXXXXXXXXX.......',
    '...........XXXXXXXXXXXXXXXX.XX.......',
    '..........XXXXXXXXXXXXXXXXXX.........',
    '.........XXXXXXXXXXXXXXXX..X.........',
    'XXX....XXXXXXXXXXXXXXXXXX............',
    '..XXXXXXXXXXXXXXXXXXXXXX.............',
    '...XXXXXXXXXXXXXXXXXXXX..............',
    '....XXXXXXXXXXXXXXXXXXX..............',
    '......XXXXXXXXXXXXXXXXX..............',
    '..............XXXXXXXX...............',
    '...............XXXXXX................',
    '..............XXX..XXX...............',
    '.............XXX....XXX..............',
    '...........XXXX......XX..............',
    '....................XXXXX............',
  ],
  scaredA: [
    '........................XXXXXX.......',
    '...................X...XXX...XXXXXX..',
    '..................XX..XXXX.X.XXXXXXX.',
    '..................XX..XXXX...XXXXXXX.',
    '......................XXXXXXXXXXXXXX.',
    '......................XXXXXXXXXXXXXX.',
    '......................XXXXXXX........',
    '......................XXXXXXXXXXXXX..',
    '.....................XXXXXXXXXXXXX...',
    '..................XXXXXXXXXX.........',
    '................XXXXXXXXXXX..........',
    '..............XXXXXXXXXXXXX..........',
    '.............XXXXXXXXXXXXXX..........',
    '............XXXXXXXXXXXXXXXXXX.......',
    '...........XXXXXXXXXXXXXXXX.XX.......',
    '..........XXXXXXXXXXXXXXXXXX.........',
    '.........XXXXXXXXXXXXXXXX..X.........',
    'XXX....XXXXXXXXXXXXXXXXXX............',
    '..XXXXXXXXXXXXXXXXXXXXXX.............',
    '...XXXXXXXXXXXXXXXXXXXX..............',
    '....XXXXXXXXXXXXXXXXXXX..............',
    '......XXXXXXXXXXXXXXXXX..............',
    '..............XXXX.XXXX..............',
    '..............XXX..XXX...............',
    '.............XXX..XXX................',
    '.............XXX...XX................',
    '.............XXX...XXX...............',
    '..............XXXX.XXXXX.............',
  ],
  scaredB: [
    '........................XXXXXX.......',
    '...................X...XXX...XXXXXX..',
    '..................XX..XXXX.X.XXXXXXX.',
    '..................XX..XXXX...XXXXXXX.',
    '......................XXXXXXXXXXXXXX.',
    '......................XXXXXXXXXXXXXX.',
    '......................XXXXXXX........',
    '......................XXXXXXXXXXXXX..',
    '.....................XXXXXXXXXXXXX...',
    '..................XXXXXXXXXX.........',
    '................XXXXXXXXXXX..........',
    '..............XXXXXXXXXXXXX..........',
    '.............XXXXXXXXXXXXXX..........',
    '............XXXXXXXXXXXXXXXXXX.......',
    '...........XXXXXXXXXXXXXXXX.XX.......',
    '..........XXXXXXXXXXXXXXXXXX.........',
    '.........XXXXXXXXXXXXXXXX..X.........',
    'XXX....XXXXXXXXXXXXXXXXXX............',
    '..XXXXXXXXXXXXXXXXXXXXXX.............',
    '...XXXXXXXXXXXXXXXXXXXX..............',
    '....XXXXXXXXXXXXXXXXXXX..............',
    '......XXXXXXXXXXXXXXXXX..............',
    '..............XXXXXXXX...............',
    '...............XXXXXX................',
    '..............XXX..XXX...............',
    '.............XXX....XXX..............',
    '...........XXXX......XX..............',
    '....................XXXXX............',
  ],
};

// Pixel TV robot traced from the team's reference image, in its own colours.
export const robotPalette: Record<string, string> = {
  a: '#222034', b: '#696a6a', c: '#847e87', d: '#879da9', e: '#9badb7', f: '#595652', g: '#323c39',
};
export const robotFrames = {
  runA: [
    '.aaa........',
    '....a.......',
    '.aaaaaaaaaa.',
    'abbcccccccca',
    'abbcddddddca',
    'abbceaeeadca',
    'abbceeaaedca',
    'abbceeeeedca',
    'abbcccccccca',
    '.affffffffa.',
    '..afcbgbga..',
    '..afcgbgba..',
    '..afccccca..',
    '..afaaaaca..',
    '..afa..aaa..',
    '...a........',
  ],
  runB: [
    '.aaa........',
    '....a.......',
    '.aaaaaaaaaa.',
    'abbcccccccca',
    'abbcddddddca',
    'abbceaeeadca',
    'abbceeaaedca',
    'abbceeeeedca',
    'abbcccccccca',
    '.affffffffa.',
    '..afcbgbga..',
    '..afcgbgba..',
    '..afccccca..',
    '..afaaaaca..',
    '..aaa..aca..',
    '........a...',
  ],
  panicA: [
    'a.aaa.a.....',
    '....a.......',
    '.aaaaaaaaaa.',
    'abbcccccccca',
    'abbcdaddadca',
    'abbceaeeadca',
    'abbceeaaedca',
    'abbceeaaedca',
    'abbcccccccca',
    '.affffffffa.',
    '..afcbgbga..',
    '..afcgbgba..',
    '..afccccca..',
    '..afaaaaca..',
    '..afa..aaa..',
    '...a........',
  ],
  panicB: [
    'a.aaa.a.....',
    '....a.......',
    '.aaaaaaaaaa.',
    'abbcccccccca',
    'abbcdaddadca',
    'abbceaeeadca',
    'abbceeaaedca',
    'abbceeaaedca',
    'abbcccccccca',
    '.affffffffa.',
    '..afcbgbga..',
    '..afcgbgba..',
    '..afccccca..',
    '..afaaaaca..',
    '..aaa..aca..',
    '........a...',
  ],
};

export const pebble = ['.XXX.', 'XXXXX'];
export const cone = ['..X..', '.XXX.', '.X.X.', 'XXXXX'];

// Pixel cat: walk (two frames), sit, sleep. Faces left.
export const catFrames = {
  walkA: [
    'X..X............',
    'XXXX..........X.',
    'X.XX.........X..',
    'XXXX.........X..',
    '.XXXXXXXXXXXXX..',
    '.XXXXXXXXXXXX...',
    '.XXXXXXXXXXXX...',
    '.X..X.....X..X..',
  ],
  walkB: [
    'X..X............',
    'XXXX..........X.',
    'X.XX.........X..',
    'XXXX.........X..',
    '.XXXXXXXXXXXXX..',
    '.XXXXXXXXXXXX...',
    '.XXXXXXXXXXXX...',
    '..X..X...X..X...',
  ],
  sit: [
    'X..X.......',
    'XXXX.......',
    'X.XX.......',
    'XXXX.......',
    '.XXXX......',
    '.XXXXX.....',
    '.XXXXX...X.',
    '.XXXXXX.X..',
    '.XXXXXXXX..',
  ],
  stretch: [
    '............X.',
    'X..X.......X..',
    'XXXX......X...',
    'X.XXXXXXXXX...',
    'XXXXXXXXXXX...',
    '.XX....XXXX...',
    'XX......X.X...',
  ],
  sleep: [
    'X..X...........',
    'XXXX...........',
    'XXXX.XXXXXXX...',
    '.XXXXXXXXXXXXX.',
    'XXXXXXXXXXXXXXX',
    '.XXXXXXXXXXXXX.',
  ],
};

// ---------------- Line art ----------------
export const art: Record<string, string> = {
  rocket: `<svg viewBox="0 0 76 30" aria-hidden="true">
    <g class="flame"><path d="M16 15 L1 9 L6 15 L1 21 Z" fill="${INK}"/><path d="M16 15 L8 12 L10 15 L8 18 Z" fill="${PAPER}"/></g>
    <path d="M18 9 L11 2 H21 L29 9 Z" fill="${PAPER}" ${S}/>
    <path d="M18 21 L11 28 H21 L29 21 Z" fill="${PAPER}" ${S}/>
    <path d="M16 8 H46 C56 8 65 11 72 15 C65 19 56 22 46 22 H16 Z" fill="${PAPER}" ${S}/>
    <path d="M50 8.6 C59 9.6 66 12 72 15 C66 18 59 20.4 50 21.4 Z" fill="${INK}"/>
    <circle cx="38" cy="15" r="3.6" fill="${PAPER}" ${S}/><circle cx="38" cy="15" r="1.2" fill="${INK}"/>
    <path d="M24 11 V19 M28 11 V19" ${S} stroke-width="1"/>
  </svg>`,

  satellite: `<svg viewBox="0 0 72 44" aria-hidden="true">
    <g class="sig" fill="none" ${S} stroke-width="1.2"><path d="M50 6 a8 8 0 0 1 8 8"/><path d="M50 1 a13 13 0 0 1 13 13"/></g>
    <rect x="2" y="16" width="20" height="12" fill="${PAPER}" ${S}/><path d="M9 16 V28 M15 16 V28 M2 22 H22" ${S} stroke-width="0.9"/>
    <rect x="50" y="16" width="20" height="12" fill="${PAPER}" ${S}/><path d="M57 16 V28 M63 16 V28 M50 22 H70" ${S} stroke-width="0.9"/>
    <path d="M22 22 H28 M44 22 H50" ${S}/>
    <rect x="28" y="14" width="16" height="16" rx="2" fill="${PAPER}" ${S}/>
    <path d="M33 14 L36 8 L39 14" fill="${PAPER}" ${S}/><circle cx="36" cy="7" r="1.6" fill="${INK}"/>
    <path d="M31 19 H41 M31 23 H38" ${S} stroke-width="0.9"/>
  </svg>`,

  plane: `<svg viewBox="0 0 44 26" aria-hidden="true">
    <path d="M2 13 L42 2 L17 15 Z" fill="${PAPER}" ${S}/>
    <path d="M17 15 L42 2 L24 24 Z" fill="${PAPER}" ${S}/>
    <path d="M17 15 L19 21 L24 24" fill="none" ${S} stroke-width="1.1"/>
  </svg>`,

  star: `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1 C10.8 7 13 9.2 19 10 C13 10.8 10.8 13 10 19 C9.2 13 7 10.8 1 10 C7 9.2 9.2 7 10 1 Z" fill="${INK}"/></svg>`,

  ufo: `<svg viewBox="0 0 70 70" aria-hidden="true">
    <path class="beam" d="M24 24 L6 70 H64 L46 24 Z" fill="${INK}" opacity="0.08"/>
    <path d="M24 14 C24 6 46 6 46 14" fill="${PAPER}" ${S}/>
    <ellipse cx="35" cy="18" rx="30" ry="7" fill="${PAPER}" ${S}/>
    <ellipse cx="35" cy="16" rx="14" ry="2.6" fill="none" ${S} stroke-width="1"/>
    <g fill="${INK}"><circle cx="16" cy="19" r="1.5"/><circle cx="27" cy="21.5" r="1.5"/><circle cx="43" cy="21.5" r="1.5"/><circle cx="54" cy="19" r="1.5"/></g>
    <path d="M29 9 L31 7" ${S} stroke-width="1"/>
  </svg>`,

  drone: `<svg viewBox="0 0 64 30" aria-hidden="true">
    <g class="rotors" fill="none" ${S} stroke-width="1.2">
      <ellipse class="rotor" cx="10" cy="6" rx="9" ry="1.8"/><ellipse class="rotor" cx="54" cy="6" rx="9" ry="1.8"/>
    </g>
    <path d="M10 6 V11 M54 6 V11" ${S}/>
    <path d="M10 11 H54" ${S}/>
    <rect x="22" y="9" width="20" height="9" rx="3" fill="${PAPER}" ${S}/>
    <path d="M28 18 L29 22 H35 L36 18" fill="${PAPER}" ${S}/>
    <circle cx="32" cy="22.5" r="2.4" fill="${INK}"/>
    <path d="M14 11 L12 16 M50 11 L52 16" ${S}/>
  </svg>`,

  robot: `<svg viewBox="0 0 36 52" aria-hidden="true">
    <path d="M18 2 V8" ${S}/><circle cx="18" cy="2.5" r="2" fill="${INK}"/>
    <rect x="7" y="8" width="22" height="15" rx="3" fill="${PAPER}" ${S}/>
    <circle class="eye" cx="14" cy="15" r="2" fill="${INK}"/><circle class="eye" cx="22" cy="15" r="2" fill="${INK}"/>
    <rect x="9" y="25" width="18" height="15" rx="2" fill="${PAPER}" ${S}/>
    <path d="M13 30 H23 M13 34 H19" ${S} stroke-width="1"/>
    <path class="arm-l" d="M9 28 L4 35" ${S}/><path class="arm-r" d="M27 28 L32 35" ${S}/>
    <path class="leg-l" d="M14 40 V49 H11" fill="none" ${S}/><path class="leg-r" d="M22 40 V49 H25" fill="none" ${S}/>
  </svg>`,

  duck: `<svg viewBox="0 0 44 36" aria-hidden="true">
    <path d="M8 22 C8 30 16 33 25 33 C35 33 40 28 40 21 C40 17 37 16 34 18 C31 20 29 20 28 18 C30 15 31 12 30 9 C28 3 18 2 15 8 C13 12 15 15 16 17 C11 16 8 18 8 22 Z" fill="${PAPER}" ${S}/>
    <path d="M15 9 C11 9 7 10 5 12 C8 13 12 13 15 12" fill="${INK}"/>
    <circle cx="21" cy="9" r="1.6" fill="${INK}"/>
    <path d="M18 24 C22 27 28 27 32 23" fill="none" ${S} stroke-width="1.2"/>
  </svg>`,

  astronaut: `<svg viewBox="0 0 48 56" aria-hidden="true">
    <rect x="12" y="22" width="24" height="22" rx="6" fill="${PAPER}" ${S}/>
    <rect x="8" y="24" width="6" height="16" rx="2" fill="${PAPER}" ${S}/>
    <path d="M12 28 L4 34 M36 28 L44 22" ${S} stroke-width="5"/>
    <path d="M12 28 L4 34 M36 28 L44 22" stroke="${PAPER}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M18 44 L16 53 M30 44 L33 52" ${S} stroke-width="5"/>
    <path d="M18 44 L16 53 M30 44 L33 52" stroke="${PAPER}" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="24" cy="15" r="12" fill="${PAPER}" ${S}/>
    <path d="M16 13 C16 8 32 8 32 13 C32 19 16 19 16 13 Z" fill="${INK}"/>
    <path d="M27 11 L29 12" stroke="${PAPER}" stroke-width="1.4" stroke-linecap="round"/>
    <rect x="19" y="30" width="10" height="6" rx="1" fill="none" ${S} stroke-width="1"/>
  </svg>`,

  meteor: `<svg viewBox="0 0 80 24" aria-hidden="true">
    <path d="M2 10 L60 9 M10 15 L60 14 M22 4 L60 7" ${S} stroke-width="1" stroke-dasharray="6 5"/>
    <path d="M62 4 C70 2 78 7 77 13 C76 20 68 22 62 19 C57 17 55 7 62 4 Z" fill="${PAPER}" ${S}/>
    <circle cx="67" cy="10" r="2" fill="none" ${S} stroke-width="1"/><circle cx="71" cy="15" r="1.3" fill="${INK}"/>
  </svg>`,

  eyes: `<svg viewBox="0 0 40 20" aria-hidden="true">
    <ellipse cx="10" cy="10" rx="8" ry="9" fill="#fff" ${S}/><ellipse cx="30" cy="10" rx="8" ry="9" fill="#fff" ${S}/>
    <circle class="pupil" cx="10" cy="11" r="3.4" fill="${INK}"/><circle class="pupil" cx="30" cy="11" r="3.4" fill="${INK}"/>
  </svg>`,

  screw: `<svg viewBox="0 0 12 26" aria-hidden="true">
    <rect x="1" y="1" width="10" height="5" rx="1.5" fill="${PAPER}" ${S}/><path d="M6 1.5 V5.5" ${S} stroke-width="1.2"/>
    <path d="M4 6 V20 L6 25 L8 20 V6" fill="${PAPER}" ${S}/>
    <path d="M4 9 L8 11 M4 13 L8 15 M4 17 L8 19" ${S} stroke-width="1"/>
  </svg>`,

  cursor: `<svg viewBox="0 0 24 34" aria-hidden="true">
    <path d="M3 2 L3 22 L8 17 L12 26 L15 24.5 L11 15.5 L18 15.5 Z" fill="#fff" ${S}/>
    <path class="leg-l" d="M9 26 L7 32" ${S}/><path class="leg-r" d="M13 25 L15 31" ${S}/>
  </svg>`,

  // Small origin-story icons
  spacecraft: `<svg viewBox="0 0 56 40" aria-hidden="true">
    <rect x="22" y="12" width="12" height="16" rx="2" fill="${PAPER}" ${S}/>
    <path d="M22 20 H12 M34 20 H44" ${S}/>
    <rect x="2" y="15" width="10" height="10" fill="${PAPER}" ${S}/><rect x="44" y="15" width="10" height="10" fill="${PAPER}" ${S}/>
    <path d="M7 15 V25 M49 15 V25" ${S} stroke-width="0.9"/>
    <path d="M24 12 C24 5 32 5 32 12" fill="${PAPER}" ${S}/><path d="M28 6 V2" ${S}/>
    <path d="M28 28 V33 M25 36 L28 33 L31 36" ${S} stroke-width="1.2"/>
  </svg>`,
  notes: `<svg viewBox="0 0 56 40" aria-hidden="true">
    <path d="M10 4 H40 L46 10 V36 H10 Z" fill="${PAPER}" ${S}/><path d="M40 4 V10 H46" fill="none" ${S}/>
    <path d="M16 14 H38 M16 20 H34 M16 26 H28" ${S} stroke-width="1.1"/>
    <path d="M32 28 C36 24 42 26 40 31 C38 35 31 34 32 28" fill="none" ${S} stroke-width="1.2"/>
  </svg>`,
  priority: `<svg viewBox="0 0 56 40" aria-hidden="true">
    <rect x="8" y="6" width="40" height="7" rx="2" fill="${INK}"/>
    <rect x="8" y="17" width="28" height="7" rx="2" fill="${PAPER}" ${S}/>
    <rect x="8" y="28" width="16" height="7" rx="2" fill="${PAPER}" ${S} stroke-dasharray="3 2.5"/>
  </svg>`,

  // Team doodles
  chart: `<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M4 36 H44" ${S}/><rect x="8" y="24" width="7" height="12" fill="${PAPER}" ${S}/><rect x="20" y="16" width="7" height="20" fill="${PAPER}" ${S}/><rect x="32" y="8" width="7" height="28" fill="${INK}"/><path d="M6 20 C14 16 22 10 40 4 M34 3 L40 4 L37 9" fill="none" ${S} stroke-width="1.3"/></svg>`,
  code: `<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M14 10 L4 20 L14 30 M34 10 L44 20 L34 30 M28 6 L20 34" fill="none" ${S} stroke-width="2"/></svg>`,
  graph: `<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M8 30 L22 8 L40 14 L30 34 Z M22 8 L30 34" fill="none" ${S} stroke-width="1.2"/><g fill="${PAPER}" ${S}><circle cx="8" cy="30" r="4"/><circle cx="22" cy="8" r="4"/><circle cx="40" cy="14" r="4"/></g><circle cx="30" cy="34" r="4" fill="${INK}"/></svg>`,
  caliper: `<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M4 8 H44 V14 H4 Z" fill="${PAPER}" ${S}/><path d="M8 8 V4 M14 8 V6 M20 8 V4 M26 8 V6 M32 8 V4 M38 8 V6" ${S} stroke-width="1"/><path d="M6 14 V34 L12 28 V14 M30 14 V30 L36 34 V14" fill="${PAPER}" ${S}/></svg>`,

  // Hand-drawn marks
  arrow: `<svg viewBox="0 0 90 50" aria-hidden="true" fill="none"><path class="draw" pathLength="1" d="M4 8 C26 4 52 10 66 30 C70 36 72 40 74 44" ${S} stroke-width="1.8"/><path class="draw" pathLength="1" d="M64 38 L74 45 L78 33" ${S} stroke-width="1.8"/></svg>`,
  underline: `<svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true" fill="none"><path class="draw" pathLength="1" d="M3 9 C40 4 90 3 120 6 C150 9 175 7 197 4" ${S} stroke-width="2.2"/></svg>`,
  circle: `<svg viewBox="0 0 120 60" preserveAspectRatio="none" aria-hidden="true" fill="none"><path class="draw" pathLength="1" d="M70 5 C30 2 4 14 6 30 C8 48 50 57 84 53 C110 50 118 36 114 22 C110 10 90 4 60 6" ${S} stroke-width="1.8"/></svg>`,
};

/** Gear outline, generated so tooth count and size stay consistent. */
export function gear(teeth = 10, r = 14, depth = 3.2): string {
  const pts: string[] = [];
  const n = teeth * 4;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = i % 4 < 2 ? r : r - depth;
    pts.push(`${(20 + Math.cos(a) * rr).toFixed(2)},${(20 + Math.sin(a) * rr).toFixed(2)}`);
  }
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><polygon points="${pts.join(' ')}" fill="${PAPER}" ${S} stroke-width="1.3"/><circle cx="20" cy="20" r="${(r * 0.35).toFixed(1)}" fill="none" ${S} stroke-width="1.3"/></svg>`;
}
