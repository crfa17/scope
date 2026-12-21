// About page content. Everything here is safe to edit.
// Photos: put files in public/media/team/ or public/media/scrapbook/ and set the path, e.g. '/media/team/ayush.jpg'.
// Only add photos and personal details with each person's permission.
// Leave a field as '' (or undefined) to show a placeholder instead.

export type Doodle = 'chart' | 'code' | 'graph' | 'caliper';

export type AboutMember = {
  name: string;           // alphabetical order is kept by the page
  short: string;          // used by the scanning drone
  role: string;
  department: string;     // shown in the scan panel
  works: string;          // what they do on SCOPE (factual)
  intro: string;          // a short personal introduction, in their own words
  funFact: string;
  photo?: string;
  candid?: string;        // alternate photo shown on hover or tap
  links?: { label: string; href: string }[];
  doodle: Doodle;
};

export const members: AboutMember[] = [
  {
    name: 'Ayush', short: 'AYUSH', role: 'Business Development Lead', department: 'BUSINESS',
    works: 'Works out who needs SCOPE and how it becomes a viable product.',
    intro: '', funFact: '', doodle: 'chart',
  },
  {
    name: 'Chris Richard Francis', short: 'CHRIS', role: 'Software Lead', department: 'SOFTWARE',
    works: 'Builds the software that ties every part of SCOPE together.',
    intro: '', funFact: '', doodle: 'code',
  },
  {
    name: 'Ethan', short: 'ETHAN', role: 'Algorithm Lead', department: 'ALGORITHMS',
    works: 'Writes the logic that decides which data gets sent first.',
    intro: '', funFact: '', doodle: 'graph',
  },
  {
    name: 'Pranav', short: 'PRANAV', role: 'Design & Validation Lead', department: 'ENGINEERING',
    works: 'Designs the drone and tests whether SCOPE actually works.',
    intro: '', funFact: '', doodle: 'caliper',
  },
];

// Jokes for the scanning drone. These are jokes, not facts. One set is picked at random per scan.
export const scanLines: Record<string, string[][]> = {
  AYUSH: [
    ['Market size: Calculating...', 'Budget: Under investigation'],
    ['Pitch deck: Version 14', 'Elevator pitch: Still going'],
    ['Spreadsheets open: 9', 'Assumptions: Optimistic'],
  ],
  CHRIS: [
    ['Website redesigns: Too many', 'Sleep schedule: Unverified'],
    ['Open browser tabs: 47', 'Bug status: It works on my machine'],
    ['Commits today: Several', 'Commit messages: "fix"'],
  ],
  ETHAN: [
    ['Optimization: In progress', 'Complexity: Increasing'],
    ['Big O: Under review', 'Whiteboard space: Exhausted'],
    ['Edge cases: Found more', 'Coffee to equation ratio: Rising'],
  ],
  PRANAV: [
    ['CAD files: Numerous', 'Final version: final_final_v3'],
    ['Tolerances: Tight', 'Propellers: Counted twice'],
    ['Renders queued: 3', 'Fillet radius: Debated'],
  ],
};

export const hero = {
  label: 'About us',
  heading: 'Four students. One slightly ambitious idea.',
  description:
    "We're four Grade 11 students from Dubai exploring how machines can make smarter decisions about the information they send.",
  photo: '' as string,   // landscape group photo
};

export const origin = {
  heading: 'So, how did we get here?',
  body: [
    'Somehow, what started as a conversation about sending data back from deep space ended with us designing a system for inspection drones.',
    'We originally explored how spacecraft could decide which scientific observations to transmit back to Earth when communication capacity was limited. As we continued researching, we realised that similar challenges existed much closer to home.',
    'Remote infrastructure inspections provided an opportunity to explore the same underlying problem in a more accessible environment.',
    'A few pivots later, SCOPE was born.',
  ],
  steps: [
    { icon: 'spacecraft', label: 'Spacecraft data' },
    { icon: 'notes', label: 'Brainstorming' },
    { icon: 'priority', label: 'Data prioritization' },
    { icon: 'drone', label: 'Inspection drones' },
  ],
};

// Scrapbook. Real items first; the rest are placeholders until material is added.
// size: 's' | 'm' | 'l' | 'w' (wide). date: leave '' if unknown.
export type ScrapItem = { title: string; caption: string; date: string; src?: string; size: 's' | 'm' | 'l' | 'w'; kind: 'photo' | 'note' };
export const scrapbook: ScrapItem[] = [
  { title: 'Early logo concept', caption: 'The optic version, since retired.', date: '', src: '/about/early-logo-optic.png', size: 'm', kind: 'photo' },
  { title: 'Logo exploration', caption: 'Topographic version of the wordmark', date: '', src: '/brand/scope-black-on-white-topo.webp', size: 'w', kind: 'photo' },
  { title: 'Original brainstorming notes', caption: 'Where the space idea started', date: '', size: 's', kind: 'note' },
  { title: 'Whiteboard session', caption: 'Photo to add', date: '', size: 'l', kind: 'photo' },
  { title: 'Rejected designs', caption: 'Photo to add', date: '', size: 'm', kind: 'photo' },
  { title: 'CAD iterations', caption: 'Render to add', date: '', size: 'w', kind: 'photo' },
  { title: 'Team meeting', caption: 'Photo to add', date: '', size: 'm', kind: 'photo' },
  { title: 'Early software prototype', caption: 'Screenshot to add', date: '', size: 'w', kind: 'photo' },
  { title: 'Failed experiment', caption: 'Photo to add', date: '', size: 's', kind: 'photo' },
  { title: 'Development milestone', caption: 'Photo to add', date: '', size: 'm', kind: 'photo' },
  { title: 'Candid', caption: 'Photo to add', date: '', size: 'l', kind: 'photo' },
];

export const closing = {
  heading: "We're still figuring things out.",
  body: "SCOPE is an ongoing student-led project. We're learning, experimenting and occasionally rebuilding things we thought we'd finished. We're excited to see where it takes us.",
};
