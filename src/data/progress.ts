// Progress journal. Keep it honest: only publish results you measured, and nothing confidential.
// state: 'done' | 'active' | 'next'
export type Entry = { date: string; title: string; body: string; state: 'done' | 'active' | 'next' };

export const timeline: Entry[] = [
  { date: '[Month YYYY]', state: 'done', title: 'Problem defined', body: 'Interviewed [who] about inspection workflows and confirmed that limited connectivity at remote sites is a real bottleneck.' },
  { date: '[Month YYYY]', state: 'done', title: 'Concept and architecture', body: 'Settled on on-board detection plus coverage-aware prioritisation, rather than streaming everything to the cloud.' },
  { date: '[Month YYYY]', state: 'active', title: 'Computer vision prototype', body: 'Training a first defect-detection model on [dataset] and measuring accuracy on held-out images.' },
  { date: '[Month YYYY]', state: 'next', title: 'Edge deployment', body: 'Run the model on [board] and measure frames per second and power draw.' },
  { date: '[Month YYYY]', state: 'next', title: 'Bench test with a simulated link', body: 'Throttle bandwidth and compare SCOPE against sending frames in order.' },
  { date: '[Month YYYY]', state: 'next', title: 'Flight test', body: 'Fly the payload over a test pipe section with [partner].' },
];

// Results table. Leave value as 'Pending' until you have a real, repeatable measurement.
export const findings = [
  { metric: 'Defect detection (precision / recall)', value: 'Pending', note: 'Held-out test set, [n] images' },
  { metric: 'On-board inference speed', value: 'Pending', note: 'Frames per second on [board]' },
  { metric: 'Data sent vs. in-order baseline', value: 'Pending', note: 'Same flight, throttled link' },
  { metric: 'Time until all defects received', value: 'Pending', note: 'Same flight, throttled link' },
];

export const challenges = [
  { problem: '[Few public images of corroded industrial pipe]', solution: '[How you handled it, e.g. augmentation, partner data, synthetic images]' },
  { problem: '[Model too slow for the on-board computer]', solution: '[What you changed, e.g. smaller architecture, quantisation, lower input resolution]' },
  { problem: '[Deciding when two frames show the same pipe section]', solution: '[Your approach, e.g. position + image similarity]' },
];

// Photos / CAD renders. Put files in public/media/progress/ and add entries here.
export const media: { src: string; alt: string; caption: string }[] = [
  // { src: '/media/progress/prototype-v1.jpg', alt: 'First payload prototype on the bench', caption: 'Payload v1 · [Month YYYY]' },
];

// Paste a YouTube/Vimeo embed URL when the innovation video is ready.
export const videoEmbed = '';
