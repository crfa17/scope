// Team page content. Replace every [placeholder]. Only add photos/bios with each person's permission.
// photo: put the file in public/media/team/ and set e.g. photo: '/media/team/alex.jpg'
export type Member = { name: string; role: string; focus: string; bio: string; photo?: string };

export const team: Member[] = [
  { name: '[Member 1]', role: '[Computer vision]', focus: 'Defect detection model, training data', bio: '[One or two sentences: what they build on SCOPE and why they care about it.]' },
  { name: '[Member 2]', role: '[Embedded & edge AI]', focus: 'On-board compute, model optimisation', bio: '[One or two sentences: what they build on SCOPE and why they care about it.]' },
  { name: '[Member 3]', role: '[Aerospace & hardware]', focus: 'Airframe, payload mounting, flight testing', bio: '[One or two sentences: what they build on SCOPE and why they care about it.]' },
  { name: '[Member 4]', role: '[Networking & product]', focus: 'Prioritisation and compression, outreach', bio: '[One or two sentences: what they build on SCOPE and why they care about it.]' },
];

export const advisors = [
  { name: '[Coach name]', role: 'Official coach', org: '[School / organisation]' },
  { name: '[Mentor name]', role: 'External mentor', org: '[Organisation · area of expertise]' },
];
