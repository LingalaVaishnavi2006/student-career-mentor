import type { RoadmapStage } from "@/types/mentor";

export const SOFTWARE_INTERNSHIP_ROADMAP: RoadmapStage[] = [
  {
    id: "stage-1",
    stageNumber: 1,
    title: "Programming Fundamentals",
    description:
      "Build fluent syntax, control flow, and core problem-solving mechanics in your primary language.",
    topics: [
      { id: "s1-variables", title: "Variables and data types", completed: false },
      { id: "s1-conditions", title: "Conditions and loops", completed: false },
      { id: "s1-functions", title: "Functions", completed: false },
      { id: "s1-arrays", title: "Arrays", completed: false },
      { id: "s1-strings", title: "Strings", completed: false },
    ],
  },
  {
    id: "stage-2",
    stageNumber: 2,
    title: "Data Structures and Algorithms",
    description:
      "Master foundational data structures and algorithmic patterns tested in internship coding rounds.",
    topics: [
      { id: "s2-search-sort", title: "Searching and sorting", completed: false },
      { id: "s2-linked-lists", title: "Linked lists", completed: false },
      { id: "s2-stacks-queues", title: "Stacks and queues", completed: false },
      { id: "s2-trees", title: "Trees", completed: false },
      { id: "s2-graphs", title: "Graphs", completed: false },
      { id: "s2-patterns", title: "Problem-solving patterns", completed: false },
    ],
  },
  {
    id: "stage-3",
    stageNumber: 3,
    title: "Web Development Fundamentals",
    description:
      "Understand semantic markup, modern layout styling, browser JavaScript, and mobile responsiveness.",
    topics: [
      { id: "s3-html", title: "HTML", completed: false },
      { id: "s3-css", title: "CSS", completed: false },
      { id: "s3-javascript", title: "JavaScript", completed: false },
      { id: "s3-responsive", title: "Responsive design", completed: false },
    ],
  },
  {
    id: "stage-4",
    stageNumber: 4,
    title: "Frontend Development",
    description:
      "Create interactive, stateful user interfaces with reusable React components and API connections.",
    topics: [
      { id: "s4-react", title: "React", completed: false },
      { id: "s4-components", title: "Components", completed: false },
      { id: "s4-state-props", title: "State and props", completed: false },
      { id: "s4-forms", title: "Forms", completed: false },
      { id: "s4-api", title: "API integration", completed: false },
    ],
  },
  {
    id: "stage-5",
    stageNumber: 5,
    title: "Backend Development",
    description:
      "Design secure server endpoints, business logic, and authentication flows.",
    topics: [
      { id: "s5-server", title: "Server-side programming", completed: false },
      { id: "s5-auth", title: "Authentication", completed: false },
      { id: "s5-rest", title: "REST APIs", completed: false },
    ],
  },
  {
    id: "stage-6",
    stageNumber: 6,
    title: "Databases and Development Tools",
    description:
      "Model relational data with SQL and collaborate cleanly using Git version control.",
    topics: [
      { id: "s6-sql", title: "SQL", completed: false },
      { id: "s6-db-design", title: "Database design", completed: false },
      { id: "s6-git", title: "Git and GitHub", completed: false },
    ],
  },
  {
    id: "stage-7",
    stageNumber: 7,
    title: "Portfolio Projects",
    description:
      "Turn technical skills into deployed, tested, and well-documented portfolio applications.",
    topics: [
      { id: "s7-build", title: "Build practical projects", completed: false },
      { id: "s7-test", title: "Test applications", completed: false },
      { id: "s7-deploy", title: "Deploy projects", completed: false },
      { id: "s7-document", title: "Document projects", completed: false },
    ],
  },
  {
    id: "stage-8",
    stageNumber: 8,
    title: "Internship Preparation",
    description:
      "Prepare for online assessments, resume screening, and technical interviews.",
    topics: [
      { id: "s8-aptitude", title: "Aptitude", completed: false },
      { id: "s8-coding-oa", title: "Coding assessments", completed: false },
      { id: "s8-resume", title: "Resume preparation", completed: false },
      { id: "s8-interviews", title: "Technical interviews", completed: false },
    ],
  },
];

export const CAREER_GOAL_OPTIONS = [
  "Software Development Internship",
  "Full-Stack Web Developer",
  "Frontend Engineering Intern",
  "Backend Engineering Intern",
  "Data Structures & Placement Prep",
  "Data & AI Engineering Intern",
] as const;

export const SKILL_IMPROVEMENT_OPTIONS = [
  "Data Structures & Algorithms",
  "Problem Solving & Logic",
  "React & Frontend UI",
  "JavaScript / TypeScript",
  "Backend & REST APIs",
  "SQL & Databases",
  "Git & GitHub",
  "System Design Basics",
  "Technical Interviews & Resume",
] as const;

export const TIMELINE_OPTIONS = [
  "Within 1–2 Months",
  "Within 3–4 Months",
  "Summer 2027 Internship",
  "Next Placement Season (6–12 Months)",
] as const;
