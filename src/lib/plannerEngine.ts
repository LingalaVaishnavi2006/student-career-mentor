import { getLocalDateISO } from "@/lib/storage";
import type {
  DailyStudyPlan,
  SkillLevel,
  StudentProfile,
  StudyTask,
  TaskCategory,
  TaskDifficulty,
} from "@/types/mentor";

export interface PlanGenerationInput {
  profile: StudentProfile;
  availableMinutes: number;
  previousCompletedTasks?: StudyTask[];
  unfinishedTasks?: StudyTask[];
  preservedCompletedTasks?: StudyTask[];
  regenerationCount?: number;
}

export interface PlanGenerationResult {
  plan: DailyStudyPlan;
  warning?: string;
}

const DEFAULT_FALLBACK_PROFILE: StudentProfile = {
  fullName: "Student",
  collegeName: "Your University",
  academicYear: "2nd Year",
  careerGoal: "Software Development Internship",
  skillLevel: "Intermediate",
  preferredLanguage: "Python",
  skillsToImprove: ["Data Structures & Algorithms", "React & Frontend UI"],
  targetTimeline: "Within 3–4 Months",
  onboardingCompleted: false,
  updatedAt: "",
};

interface FocusTopicTemplate {
  topic: string;
  conceptTitle: string;
  conceptDescription: string;
  practiceTitle: string;
  practiceDescription: string;
  projectTitle: string;
  projectDescription: string;
}

function getDifficultyForLevel(
  level: SkillLevel,
  phase: "revision" | "concept" | "practice" | "project" | "review"
): TaskDifficulty {
  if (level === "Beginner") {
    return phase === "practice" ? "Easy" : "Easy";
  }
  if (level === "Intermediate") {
    return phase === "revision" || phase === "review" ? "Easy" : "Medium";
  }
  // Advanced
  if (phase === "practice" || phase === "project") return "Hard";
  return "Medium";
}

function buildTopicCatalog(profile: StudentProfile): FocusTopicTemplate[] {
  const lang = profile.preferredLanguage;
  const goal = profile.careerGoal.toLowerCase();
  const level = profile.skillLevel;

  const catalog: FocusTopicTemplate[] = [
    {
      topic: "Data Structures & Algorithms",
      conceptTitle:
        level === "Beginner"
          ? `Arrays, Strings & Loops in ${lang}`
          : level === "Intermediate"
          ? `Sliding Window & Hash Map Patterns in ${lang}`
          : `Trees, Graphs & Dynamic Programming Optimization in ${lang}`,
      conceptDescription: `Study core mechanics, complexity bounds, and edge cases in ${lang} tailored to ${profile.skillLevel.toLowerCase()} level.`,
      practiceTitle:
        level === "Beginner"
          ? `Solve introductory ${lang} array & string drills`
          : level === "Intermediate"
          ? `Solve timed two-pointer & stack problems in ${lang}`
          : `Solve medium-hard graph & DP problems in ${lang}`,
      practiceDescription: `Write clean, tested ${lang} solutions and analyze time/space complexity before checking hints.`,
      projectTitle: `Implement a reusable ${lang} data-structure utility module`,
      projectDescription: `Build small test cases verifying boundary conditions and runtime behavior in ${lang}.`,
    },
    {
      topic: "React & Frontend UI",
      conceptTitle:
        level === "Beginner"
          ? "Semantic HTML, Flexbox & Responsive CSS"
          : "React Component State, Forms & API Fetching",
      conceptDescription:
        "Break down component hierarchy, controlled form validation, and mobile-first responsive layout rules.",
      practiceTitle: "Build an interactive filterable UI component",
      practiceDescription:
        "Implement accessible form controls, keyboard focus states, and clean empty-state handling.",
      projectTitle: "Extend your portfolio frontend feature",
      projectDescription:
        "Add responsive layout polish and client validation to an active portfolio page.",
    },
    {
      topic: "Backend & REST APIs",
      conceptTitle:
        level === "Beginner"
          ? "HTTP Methods, Status Codes & JSON Payloads"
          : "REST Endpoint Design, Validation & Auth Flows",
      conceptDescription:
        "Review request/response lifecycles, error handling conventions, and secure session patterns.",
      practiceTitle: `Trace & design REST API contracts (${lang} / Node)`,
      practiceDescription:
        "Write clear endpoint schemas, validation rules, and edge-case responses for a student project.",
      projectTitle: "Document API routes & error responses",
      projectDescription:
        "Create concise endpoint documentation and sample request payloads for your project repo.",
    },
    {
      topic: "SQL & Databases",
      conceptTitle:
        level === "Beginner"
          ? "SQL SELECT, JOINs & Primary/Foreign Keys"
          : "Schema Normalization, Indexes & Query Tuning",
      conceptDescription:
        "Understand relational table relationships and how indexes affect read vs. write performance.",
      practiceTitle: "Write multi-table SQL aggregation queries",
      practiceDescription:
        "Practice GROUP BY, HAVING, and LEFT JOIN queries on sample internship assessment prompts.",
      projectTitle: "Sketch ER schema for your capstone app",
      projectDescription:
        "Define clean tables, foreign keys, and constraints ready for Phase 3 database integration.",
    },
    {
      topic: "Technical Interviews & Resume",
      conceptTitle: "STAR Behavioral Framing & Project Storytelling",
      conceptDescription: `Align your ${profile.academicYear} coursework and projects to ${profile.careerGoal} expectations.`,
      practiceTitle: "Draft & refine 2 quantified project impact bullets",
      practiceDescription:
        "Focus on technical decisions, tradeoffs, and measurable outcomes for your internship resume.",
      projectTitle: "Update GitHub README & architecture notes",
      projectDescription:
        "Ensure setup steps, screenshots, and key technical highlights are clear for recruiters.",
    },
  ];

  // Reorder catalog based on student's selected skillsToImprove and careerGoal
  const preferredSkills = profile.skillsToImprove.map((s) => s.toLowerCase());
  return [...catalog].sort((a, b) => {
    const aMatch = preferredSkills.some(
      (skill) =>
        a.topic.toLowerCase().includes(skill) ||
        skill.includes(a.topic.toLowerCase().split(" ")[0])
    );
    const bMatch = preferredSkills.some(
      (skill) =>
        b.topic.toLowerCase().includes(skill) ||
        skill.includes(b.topic.toLowerCase().split(" ")[0])
    );

    if (aMatch !== bMatch) return aMatch ? -1 : 1;

    // Goal-based tie-breaker
    const aGoalBonus =
      (goal.includes("frontend") && a.topic.includes("Frontend")) ||
      (goal.includes("backend") && a.topic.includes("Backend")) ||
      (goal.includes("dsa") && a.topic.includes("Data Structures"))
        ? 1
        : 0;
    const bGoalBonus =
      (goal.includes("frontend") && b.topic.includes("Frontend")) ||
      (goal.includes("backend") && b.topic.includes("Backend")) ||
      (goal.includes("dsa") && b.topic.includes("Data Structures"))
        ? 1
        : 0;

    return bGoalBonus - aGoalBonus;
  });
}

interface TimeSlotSpec {
  phase: "revision" | "concept" | "practice" | "project" | "review";
  category: TaskCategory;
  minutes: number;
}

/**
 * Allocates integer task durations whose sum NEVER exceeds budgetMinutes.
 */
function allocateDurations(budgetMinutes: number): TimeSlotSpec[] {
  if (budgetMinutes <= 0) return [];

  if (budgetMinutes <= 15) {
    const rev = Math.max(5, Math.floor(budgetMinutes * 0.33));
    const prac = budgetMinutes - rev;
    return [
      { phase: "revision", category: "Revision", minutes: rev },
      ...(prac > 0
        ? [{ phase: "practice" as const, category: "Coding Practice" as const, minutes: prac }]
        : []),
    ];
  }

  if (budgetMinutes === 30) {
    return [
      { phase: "revision", category: "Revision", minutes: 5 },
      { phase: "concept", category: "Concept Learning", minutes: 10 },
      { phase: "practice", category: "Coding Practice", minutes: 15 },
    ];
  }

  if (budgetMinutes === 45) {
    return [
      { phase: "revision", category: "Revision", minutes: 5 },
      { phase: "concept", category: "Concept Learning", minutes: 15 },
      { phase: "practice", category: "Coding Practice", minutes: 20 },
      { phase: "review", category: "Mistake Review", minutes: 5 },
    ];
  }

  if (budgetMinutes === 60) {
    return [
      { phase: "revision", category: "Revision", minutes: 10 },
      { phase: "concept", category: "Concept Learning", minutes: 15 },
      { phase: "practice", category: "Coding Practice", minutes: 25 },
      { phase: "review", category: "Mistake Review", minutes: 10 },
    ];
  }

  if (budgetMinutes === 120) {
    return [
      { phase: "revision", category: "Revision", minutes: 15 },
      { phase: "concept", category: "Concept Learning", minutes: 25 },
      { phase: "practice", category: "Coding Practice", minutes: 45 },
      { phase: "project", category: "Project Build", minutes: 25 },
      { phase: "review", category: "Mistake Review", minutes: 10 },
    ];
  }

  // Custom durations (e.g. 20, 75, 90, 150, etc.)
  if (budgetMinutes < 45) {
    const rev = Math.max(5, Math.round(budgetMinutes * 0.2));
    const concept = Math.max(5, Math.round(budgetMinutes * 0.35));
    const practice = budgetMinutes - rev - concept;
    const slots: TimeSlotSpec[] = [
      { phase: "revision", category: "Revision", minutes: rev },
      { phase: "concept", category: "Concept Learning", minutes: concept },
    ];
    if (practice > 0) {
      slots.push({
        phase: "practice",
        category: "Coding Practice",
        minutes: practice,
      });
    }
    return slots;
  }

  const includeProject = budgetMinutes >= 90;
  const rev = Math.max(5, Math.round(budgetMinutes * 0.14));
  const concept = Math.max(10, Math.round(budgetMinutes * 0.22));
  const review = Math.max(5, Math.round(budgetMinutes * 0.12));
  const project = includeProject ? Math.round(budgetMinutes * 0.2) : 0;
  const practice = budgetMinutes - rev - concept - review - project;

  const slots: TimeSlotSpec[] = [
    { phase: "revision", category: "Revision", minutes: rev },
    { phase: "concept", category: "Concept Learning", minutes: concept },
    { phase: "practice", category: "Coding Practice", minutes: practice },
  ];
  if (project > 0) {
    slots.push({ phase: "project", category: "Project Build", minutes: project });
  }
  slots.push({ phase: "review", category: "Mistake Review", minutes: review });

  return slots.filter((s) => s.minutes > 0);
}

export function generateRuleBasedStudyPlan(
  input: PlanGenerationInput
): PlanGenerationResult {
  const profile = input.profile ?? DEFAULT_FALLBACK_PROFILE;
  const availableMinutes = Math.max(5, Math.round(input.availableMinutes));
  const preservedCompleted = input.preservedCompletedTasks ?? [];
  const previousCompleted = input.previousCompletedTasks ?? [];
  const unfinished = input.unfinishedTasks ?? [];
  const rotation = input.regenerationCount ?? 0;

  const preservedMinutes = preservedCompleted.reduce(
    (sum, t) => sum + t.durationMinutes,
    0
  );

  if (preservedMinutes >= availableMinutes) {
    return {
      plan: {
        dateISO: getLocalDateISO(),
        availableMinutes,
        tasks: preservedCompleted,
        generatedAt: new Date().toISOString(),
        lastUpdatedAt: new Date().toISOString(),
        planSummary: `Preserved ${preservedCompleted.length} completed task(s) (${preservedMinutes} min).`,
      },
      warning:
        preservedMinutes > availableMinutes
          ? `Your ${preservedCompleted.length} completed task(s) already total ${preservedMinutes} min, which exceeds ${availableMinutes} min. No additional tasks were added.`
          : "All available study time is already filled by your completed tasks today.",
    };
  }

  const remainingBudget = availableMinutes - preservedMinutes;
  const slots = allocateDurations(remainingBudget);
  const catalog = buildTopicCatalog(profile);

  // Rotate primary focus template when regenerating or when prior tasks completed same topic
  const recentlyCompletedTitles = new Set(
    [...previousCompleted, ...preservedCompleted].map((t) =>
      t.title.toLowerCase()
    )
  );

  const primaryIndex = rotation % catalog.length;
  const primaryTemplate = catalog[primaryIndex];
  const secondaryTemplate = catalog[(primaryIndex + 1) % catalog.length];

  // Optional carry-over of 1 unfinished task if it fits neatly in the concept/practice slot
  const carryOverCandidate = unfinished.find(
    (t) => !t.completed && t.durationMinutes <= remainingBudget
  );

  const nowTag = Date.now();
  const generatedTasks: StudyTask[] = [];
  let usedCarryOver = false;

  slots.forEach((slot, idx) => {
    const id = `task-${nowTag}-${idx}`;

    if (
      slot.phase === "revision" &&
      previousCompleted.length > 0
    ) {
      const recentTopic =
        previousCompleted[0]?.topic || primaryTemplate.topic;
      generatedTasks.push({
        id,
        title: `Revise previous concepts: ${recentTopic}`,
        topic: recentTopic,
        description: `Recall key rules, formulas, and edge cases from your recent ${recentTopic} work before starting new material.`,
        category: "Revision",
        durationMinutes: slot.minutes,
        difficulty: getDifficultyForLevel(profile.skillLevel, "revision"),
        completed: false,
        sourceRule: "Prior-session spaced revision rule",
      });
      return;
    }

    if (slot.phase === "revision") {
      generatedTasks.push({
        id,
        title: `Revise core ${profile.preferredLanguage} fundamentals`,
        topic: primaryTemplate.topic,
        description: `Warm up with syntax, data structures, and common pitfalls in ${profile.preferredLanguage} for ${profile.careerGoal}.`,
        category: "Revision",
        durationMinutes: slot.minutes,
        difficulty: getDifficultyForLevel(profile.skillLevel, "revision"),
        completed: false,
        sourceRule: "Language warm-up rule",
      });
      return;
    }

    if (slot.phase === "concept") {
      const template =
        recentlyCompletedTitles.has(primaryTemplate.conceptTitle.toLowerCase())
          ? secondaryTemplate
          : primaryTemplate;
      generatedTasks.push({
        id,
        title: `Learn: ${template.conceptTitle}`,
        topic: template.topic,
        description: template.conceptDescription,
        category: "Concept Learning",
        durationMinutes: slot.minutes,
        difficulty: getDifficultyForLevel(profile.skillLevel, "concept"),
        completed: false,
        sourceRule: `Matched to ${profile.skillLevel} level & focus skills`,
      });
      return;
    }

    if (slot.phase === "practice") {
      if (
        carryOverCandidate &&
        !usedCarryOver &&
        carryOverCandidate.durationMinutes <= slot.minutes
      ) {
        usedCarryOver = true;
        generatedTasks.push({
          id,
          title: `Resume unfinished: ${carryOverCandidate.title}`,
          topic: carryOverCandidate.topic,
          description: carryOverCandidate.description,
          category: carryOverCandidate.category,
          durationMinutes: slot.minutes,
          difficulty: carryOverCandidate.difficulty,
          completed: false,
          sourceRule: "Unfinished task carry-over rule",
        });
        return;
      }

      generatedTasks.push({
        id,
        title: primaryTemplate.practiceTitle,
        topic: primaryTemplate.topic,
        description: primaryTemplate.practiceDescription,
        category: "Coding Practice",
        durationMinutes: slot.minutes,
        difficulty: getDifficultyForLevel(profile.skillLevel, "practice"),
        completed: false,
        sourceRule: `${profile.preferredLanguage} active coding rule`,
      });
      return;
    }

    if (slot.phase === "project") {
      generatedTasks.push({
        id,
        title: secondaryTemplate.projectTitle,
        topic: secondaryTemplate.topic,
        description: secondaryTemplate.projectDescription,
        category: "Project Build",
        durationMinutes: slot.minutes,
        difficulty: getDifficultyForLevel(profile.skillLevel, "project"),
        completed: false,
        sourceRule: `${profile.careerGoal} portfolio rule`,
      });
      return;
    }

    // Mistake review phase
    generatedTasks.push({
      id,
      title: `Review mistakes & log key takeaways`,
      topic: primaryTemplate.topic,
      description: `Document bugs, edge cases, and time-complexity improvements from today's ${profile.preferredLanguage} session.`,
      category: "Mistake Review",
      durationMinutes: slot.minutes,
      difficulty: getDifficultyForLevel(profile.skillLevel, "review"),
      completed: false,
      sourceRule: "Reflection & retention rule",
    });
  });

  // Final defensive clamp guaranteeing total duration <= availableMinutes
  const finalTasks: StudyTask[] = [...preservedCompleted];
  let runningTotal = preservedMinutes;

  for (const task of generatedTasks) {
    if (runningTotal + task.durationMinutes <= availableMinutes) {
      finalTasks.push(task);
      runningTotal += task.durationMinutes;
    } else {
      const leftover = availableMinutes - runningTotal;
      if (leftover >= 5) {
        finalTasks.push({ ...task, durationMinutes: leftover });
        runningTotal += leftover;
      }
      break;
    }
  }

  const focusSummary =
    profile.skillsToImprove.length > 0
      ? profile.skillsToImprove.slice(0, 2).join(" & ")
      : primaryTemplate.topic;

  return {
    plan: {
      dateISO: getLocalDateISO(),
      availableMinutes,
      tasks: finalTasks,
      generatedAt: new Date().toISOString(),
      lastUpdatedAt: new Date().toISOString(),
      planSummary: `Rule-based ${availableMinutes}-min plan tailored for ${profile.careerGoal} (${profile.skillLevel}, ${profile.preferredLanguage}) focusing on ${focusSummary}.`,
    },
  };
}
