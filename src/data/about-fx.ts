// Central settings for the About page animations. Times in seconds.
// The page reads this file at build time and passes it to the animation engine.

export const fx = {
  storageKey: 'scope-about-animations',   // remembers the on/off toggle

  // Permanent ambient animations (run independently of the random events)
  ambient: {
    rocket:    { enabled: true, every: [20, 45], firstAfter: [4, 9],  duration: [0.8, 1.8], curvedChance: 0.35 },
    satellite: { enabled: false, crossing: [70, 110], restAfter: [8, 20], pulseEvery: [6, 12] },
    plane:     { enabled: true, every: [30, 55], firstAfter: [14, 24], duration: [5, 8], loopChance: 0.35 },
    stars:     { twinkleEvery: [2, 6] },
  },

  // Randomized playful events. Every event has the same chance. No event repeats twice in a row.
  random: {
    enabled: true,
    firstAfter: [5, 12],
    every: [20, 40],
    events: [
      'dino', 'ufo', 'drone', 'cat', 'chase', 'duck',
      'astronaut', 'meteor', 'eyes', 'screw', 'cursor', 'inspect'] as const,
  },

  // Never more than this many moving characters at once
  maxSimultaneous: { desktop: 3, mobile: 2 },

  // Smaller screens: slower schedules and fewer kinds of events
  mobile: {
    breakpoint: 760,
    intervalMultiplier: 1.5,
    disabled: ['eyes', 'cursor', 'satellite', 'plane'] as string[],
  },

  scan: { hover: 1.1, beam: 2.2, panel: 3.2 },
};

export type FxConfig = typeof fx;
