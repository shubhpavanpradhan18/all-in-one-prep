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
  code_reading: {
    name: 'Code Reading',
    blurb: 'Read code instead of writing it: predict the output, find and fix bugs, judge complexity and work out what a function does.',
  },
  business: {
    name: 'Business Skills',
    blurb: 'Business, marketing and finance basics, business maths, data tables, Excel formulas, workplace emails and judgement.',
  },
  system_design: {
    name: 'System Design',
    blurb: 'Scaling, caching, databases, queues and reliability, plus estimation, SOLID, design patterns and class design.',
  },
}

// Languages the code reading snippets are shown in.
export const CODE_LANGUAGES = ['Python', 'Java', 'C++', 'JavaScript']

// Companies with a researched test pattern (see the Companies page).
export const COMPANIES = ['TCS', 'Infosys', 'Accenture', 'Wipro', 'Cognizant', 'Capgemini', 'Amazon']

export const TIERS = {
  A: { name: 'Tier A', detail: 'Mass recruiters like TCS, Infosys, Wipro' },
  B: { name: 'Tier B', detail: 'Mid-tier product and IT companies' },
  C: { name: 'Tier C', detail: 'Product companies and startups' },
  D: { name: 'Tier D', detail: 'Top-tier companies like Google, Amazon' },
}

// Code reading questions use the tier letter as a difficulty level instead
// of a company group, so they get their own names.
export const DIFFICULTY = {
  A: { name: 'Easy', detail: 'Short snippets and one idea at a time' },
  B: { name: 'Medium', detail: 'Several steps to trace or a common trap' },
  C: { name: 'Hard', detail: 'Subtle bugs, recursion and tricky loops' },
  D: { name: 'Very hard', detail: 'Interview-level traps and classic algorithms' },
}
export const tiersFor = (module) => (module === 'code_reading' ? DIFFICULTY : TIERS)

// DSA topics that have pattern drills (see server/seed/generators/dsaDrills.js).
export const DRILL_TOPICS = ['Arrays', 'Strings', 'Two Pointers', 'Sliding Window', 'Hashing', 'Stack', 'Binary Search', 'Intervals', 'Trees', 'Graphs', 'Greedy', 'Dynamic Programming']

// Starter code for the code runner. Each one reads all of standard input,
// which is how every problem gives its data. Java must use class Main.
export const STARTER_CODE = {
  python: `import sys

def main():
    data = sys.stdin.read().split('\\n')
    # Your code here. Print only the answer.

main()
`,
  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    // Your code here. Print only the answer.
    return 0;
}
`,
  java: `import java.util.*;
import java.io.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in));
        // Your code here. Print only the answer.
    }
}
`,
  c: `#include <stdio.h>

int main(void) {
    // Your code here. Print only the answer.
    return 0;
}
`,
  javascript: `const lines = require('fs').readFileSync(0, 'utf8').trim().split('\\n');

// Your code here. Print only the answer.
`,
}
