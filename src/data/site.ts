// Site-wide details.
export const site = {
  name: 'SCOPE',
  tagline: 'Intelligence beyond bandwidth.',
  description:
    'SCOPE is a data prioritization engine for drones and remote platforms that collect more information than they can transmit.',
  email: 'scopeai-uae@gmail.com',
  location: '', // e.g. 'Dubai, UAE'. Leave empty to hide.
  competition: 'Conrad Challenge',
  socials: [
    { label: 'YouTube', href: 'https://www.youtube.com/@scope_aero' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/company/scopeai-uae' },
  ] as { label: string; href: string }[],
};

export const nav = [
  { href: '/technology/', label: 'Technology' },
  { href: '/platforms/', label: 'Platforms' },
  { href: '/progress/', label: 'Progress' },
  { href: '/about/', label: 'About' },
  { href: '/collaborate/', label: 'Collaborate' },
];
