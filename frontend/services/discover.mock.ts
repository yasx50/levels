import type { DiscoverProject, DiscoverSkill } from '@/types/discover';

export const mockDiscoverSkills: DiscoverSkill[] = [
  {
    id: 'react-development',
    name: 'React Development',
    category: 'Software Engineering',
    peopleCount: 248,
    description: 'Build polished, scalable interfaces across web and mobile.',
    highlight: '1,420 evidence items',
  },
  {
    id: 'machine-learning',
    name: 'Machine Learning',
    category: 'Artificial Intelligence',
    peopleCount: 184,
    description: 'Design models that turn data into useful decisions.',
    highlight: '96 active projects',
  },
  {
    id: 'ui-ux-design',
    name: 'UI/UX Design',
    category: 'Design',
    peopleCount: 312,
    description: 'Shape intuitive experiences grounded in user evidence.',
    highlight: '2,300 evidence items',
  },
  {
    id: 'data-analytics',
    name: 'Data Analytics',
    category: 'Data',
    peopleCount: 203,
    description: 'Find meaningful patterns and communicate clear results.',
    highlight: '154 active projects',
  },
  {
    id: 'backend-development',
    name: 'Backend Development',
    category: 'Software Engineering',
    peopleCount: 267,
    description: 'Create reliable APIs and durable product foundations.',
    highlight: '1,860 evidence items',
  },
];

export const mockDiscoverProjects: DiscoverProject[] = [
  {
    id: 'evidence-atlas',
    title: 'Evidence Atlas',
    description: 'A collaborative map that connects professional evidence to meaningful outcomes.',
    category: 'Research',
    technologies: ['React', 'TypeScript', 'PostgreSQL'],
    contributorCount: 8,
  },
  {
    id: 'skill-signal',
    title: 'Skill Signal',
    description: 'An adaptive platform for recognizing verified, evolving professional skills.',
    category: 'Product',
    technologies: ['React Native', 'Machine Learning', 'Expo'],
    contributorCount: 6,
  },
  {
    id: 'metric-lens',
    title: 'Metric Lens',
    description: 'A practical analytics workspace for turning team metrics into decisions.',
    category: 'Analytics',
    technologies: ['Python', 'SQL', 'Data Visualization'],
    contributorCount: 5,
  },
];
