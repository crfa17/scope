// Team page content. Only add photos with each person's permission.
// photo: put the file in public/media/team/ and set e.g. photo: '/media/team/ayush.jpg'
export type Member = { name: string; title: string; area: string; summary: string; bio: string; photo?: string };

export const team: Member[] = [
  {
    name: 'Ayush',
    title: 'Business Development Lead',
    area: 'Business & strategy',
    summary: 'Works out who needs SCOPE and how it becomes a viable product.',
    bio: "Leads market research, commercial strategy and customer validation, translating SCOPE's technical capabilities into a viable business model.",
  },
  {
    name: 'Chris Richard Francis',
    title: 'Software Lead',
    area: 'Software & systems',
    summary: 'Builds the software that ties every part of SCOPE together.',
    bio: "Develops SCOPE's software architecture, image processing pipeline and system integration, connecting the prioritization engine to the operator interface.",
  },
  {
    name: 'Ethan',
    title: 'Algorithm Lead',
    area: 'Algorithms & optimization',
    summary: 'Writes the logic that decides which data gets sent first.',
    bio: 'Designs the mathematical models and optimization algorithms that determine which inspection data is prioritized under limited transmission capacity.',
  },
  {
    name: 'Pranav',
    title: 'Design & Validation Lead',
    area: 'Engineering & validation',
    summary: 'Designs the drone and tests whether SCOPE actually works.',
    bio: "Develops the drone's CAD architecture and evaluates SCOPE's performance through dataset preparation, experimental testing and benchmarking.",
  },
];

export const advisors = [
  { name: '[Coach name]', role: 'Official coach', org: '[School / organisation]' },
  { name: '[Mentor name]', role: 'External mentor', org: '[Organisation · area of expertise]' },
];
