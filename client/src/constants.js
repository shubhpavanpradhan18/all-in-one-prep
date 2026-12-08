// Shared labels, so every page names modules and tiers the same way.

export const MODULES = {
  aptitude: {
    name: 'Aptitude',
    blurb: 'Quantitative, logical reasoning and verbal questions.',
  },
  dsa: {
    name: 'DSA',
    blurb: 'Coding problems on arrays, strings, trees, graphs and more.',
  },
  cs_fundamentals: {
    name: 'CS Fundamentals',
    blurb: 'Operating systems, DBMS, computer networks and OOP.',
  },
}

// Companies with a researched test pattern (see the Companies page).
export const COMPANIES = ['TCS', 'Infosys', 'Accenture', 'Wipro', 'Cognizant', 'Capgemini', 'Amazon']

export const TIERS = {
  A: { name: 'Tier A', detail: 'Mass recruiters like TCS, Infosys, Wipro' },
  B: { name: 'Tier B', detail: 'Mid-tier product and IT companies' },
  C: { name: 'Tier C', detail: 'Product companies and startups' },
  D: { name: 'Tier D', detail: 'Top-tier companies like Google, Amazon' },
}

// DSA topics that have pattern drills (see server/seed/generators/dsaDrills.js).
export const DRILL_TOPICS = ['Arrays', 'Sliding Window', 'Hashing', 'Stack', 'Binary Search', 'Intervals', 'Graphs', 'Dynamic Programming']
