// Progress journal. Keep it honest: only publish results you measured, and nothing confidential.
// state: 'done' | 'active' | 'next'. Replace [Month YYYY] with real dates.
export type Entry = { date: string; title: string; body: string; state: 'done' | 'active' | 'next' };

export const timeline: Entry[] = [
  { date: 'October 2026', state: 'done', title: 'Project started', body: 'Explored how a spacecraft could decide which scientific data to send back to Earth when it collects more than it can transmit.' },
  { date: '[Month YYYY]', state: 'done', title: 'Focus on remote infrastructure', body: 'Recognised the same constraint in drone inspection of remote infrastructure and chose it as our first application.' },
  { date: '[Month YYYY]', state: 'active', title: 'Simulated MVP of the prioritization engine', body: 'Developing the prioritization logic with transmission conditions modelled in software.' },
  { date: '[Month YYYY]', state: 'active', title: 'Drone CAD design', body: 'Designing the airframe and payload layout for SCOPE Desert, our first platform.' },
  { date: '[Month YYYY]', state: 'next', title: 'Dataset preparation and benchmarking', body: 'Assemble inspection imagery and compare SCOPE against other transmission strategies.' },
  { date: '[Month YYYY]', state: 'next', title: 'Hardware prototype', body: 'Select components and run the engine on board.' },
  { date: '[Month YYYY]', state: 'next', title: 'Field testing', body: 'Test the complete system in representative conditions.' },
];

// Results table. Leave value as 'Pending' until you have a real, repeatable measurement.
export const findings = [
  { metric: 'Potential defects received vs. baseline strategies', value: 'Pending', note: 'Same mission data, same link capacity' },
  { metric: 'Inspectable coverage reported', value: 'Pending', note: 'Share of sections verified' },
  { metric: 'Data transmitted vs. data captured', value: 'Pending', note: 'Same mission data' },
  { metric: 'Onboard processing time', value: 'Pending', note: 'Per observation, on target hardware' },
];

// Add real challenges as you meet them: what went wrong and what you did.
export const challenges: { problem: string; solution: string }[] = [
  // { problem: 'Describe the problem', solution: 'Describe what you changed' },
];

// Photos / CAD renders. Put files in public/media/progress/ and add entries here.
export const media: { src: string; alt: string; caption: string }[] = [
  // { src: '/media/progress/cad-v1.png', alt: 'First CAD render of the SCOPE Desert drone', caption: 'CAD v1 · [Month YYYY]' },
];

// Paste a YouTube embed URL (https://www.youtube.com/embed/VIDEO_ID) when the innovation video is ready.
export const videoEmbed = '';
