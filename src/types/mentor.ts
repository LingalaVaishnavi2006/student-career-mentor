export type AcademicYear = "1st Year" | "2nd Year" | "3rd Year" | "4th Year";

export type SkillLevel = "Beginner" | "Intermediate" | "Advanced";

export type PreferredLanguage =
  | "Java"
  | "Python"
  | "C"
  | "C++"
  | "JavaScript";

export type PriorityLevel = "High" | "Medium" | "Low";

export type TaskDifficulty = "Easy" | "Medium" | "Hard";

export type TaskCategory =
  | "Revision"
  | "Concept Learning"
  | "Coding Practice"
  | "Project Build"
  | "Mistake Review"
  | "Internship Prep";

export interface StudentProfile {
  id?: string;
  email?: string;
  fullName: string;
  collegeName: string;
  academicYear: AcademicYear;
  careerGoal: string;
  skillLevel: SkillLevel;
  preferredLanguage: PreferredLanguage;
  skillsToImprove: string[];
  targetTimeline: string;
  onboardingCompleted: boolean;
  updatedAt: string;
}

export interface StudyTask {
  id: string;
  planId?: string;
  title: string;
  topic: string;
  description: string;
  category: TaskCategory;
  durationMinutes: number;
  difficulty: TaskDifficulty;
  learningActivity?: string;
  practiceActivity?: string;
  resourceSuggestion?: string;
  completed: boolean;
  completedAt?: string;
  position?: number;
  sourceRule?: string;
}

export interface DailyStudyPlan {
  id?: string;
  sessionId?: string;
  dateISO: string; // YYYY-MM-DD
  title?: string;
  availableMinutes: number;
  tasks: StudyTask[];
  generatedAt: string;
  lastUpdatedAt: string;
  planSummary: string;
  aiGenerationStatus?: "generated" | "fallback" | "migrated";
  aiModel?: string;
}

export interface StudySessionLog {
  id: string;
  dateISO: string; // YYYY-MM-DD
  completedAt: string; // ISO timestamp
  title: string;
  topics: string[];
  durationMinutes: number;
  tasksCompleted: number;
  totalTasks: number;
  availableMinutes: number;
  sessionStatus?: "active" | "completed" | "archived";
  notes?: string;
}

export interface RoadmapTopic {
  id: string;
  title: string;
  completed: boolean;
  completedAt?: string;
}

export interface RoadmapStage {
  id: string;
  stageNumber: number;
  title: string;
  description: string;
  topics: RoadmapTopic[];
}

export type RoadmapStageStatus = "completed" | "current" | "upcoming";

export interface RoadmapProgressMap {
  [topicId: string]: boolean;
}

export interface LearningResource {
  id: string;
  title: string;
  provider: string;
  stageNumber: number;
  stageTitle: string;
  topic: string;
  category:
    | "DSA & Coding"
    | "Core CS"
    | "Project Build"
    | "Interview Prep"
    | "System Design";
  format: "Course" | "Article" | "Video" | "Practice Sheet";
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  duration: string;
  description: string;
  highlights: string[];
  url: string;
  bookmarked: boolean;
  recommendedFor: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizModule {
  id: string;
  title: string;
  category:
    | "DSA & Coding"
    | "Core CS"
    | "Project Build"
    | "Interview Prep"
    | "System Design";
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  estimatedMinutes: number;
  description: string;
  questions: QuizQuestion[];
}

export interface AiQuizQuestionFull {
  id: string;
  questionText: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  topic: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
}

export interface ClientQuizQuestion {
  id: string;
  questionText: string;
  options: [string, string, string, string];
  topic: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
}

export interface QuizReviewItem {
  questionId: string;
  questionText: string;
  options: [string, string, string, string];
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

export interface QuizAttemptRecord {
  id: string;
  quizTopic: string;
  programmingLanguage?: string | null;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  totalQuestions: number;
  correctAnswers: number | null;
  scorePercentage: number | null;
  attemptedAt: string | null;
  createdAt: string;
}

export interface AiRecommendationItem {
  title: string;
  reason: string;
  priority?: "High" | "Medium" | "Low";
}

export interface AiProjectSuggestion {
  title: string;
  description: string;
  skillsUsed: string[];
}

export interface AiRecommendations {
  id?: string;
  nextToLearn: AiRecommendationItem[];
  skillsToImprove: AiRecommendationItem[];
  topicsToRevise: AiRecommendationItem[];
  suitableProjects: AiProjectSuggestion[];
  careerGoalSkills: string[];
  assistantInsights: string[];
  aiModel?: string | null;
  generatedAt: string;
}

export interface CodingChallenge {
  id: string;
  title: string;
  topic: string;
  stageNumber: number;
  stageTitle: string;
  difficulty: "Easy" | "Medium" | "Hard";
  estimatedMinutes: number;
  status: "Solved" | "Attempted" | "Todo";
  companyTag: string;
  practiceNote: string;
  referenceUrl: string;
}

export interface WeeklyActivityPoint {
  dateISO: string;
  day: string;
  studyMinutes: number;
  studyHours: number;
  tasksCompleted: number;
  sessionsCount: number;
}

export interface StageAnalyticsPoint {
  stage: string;
  completedPct: number;
  completedCount: number;
  totalCount: number;
}

export interface MentorSettings {
  defaultDailyMinutes: number;
  studyReminders: boolean;
  milestoneDigest: boolean;
  streakAlerts: boolean;
  focusTimerSound: boolean;
}

export interface ProgressSummary {
  completedDailyTasks: number;
  unfinishedDailyTasks: number;
  totalDailyTasks: number;
  dailyCompletionPct: number;
  availableMinutesToday: number;
  completedMinutesToday: number;
  remainingStudyMinutesToday: number;
  totalSessionsCount: number;
  totalLearningMinutes: number;
  completedRoadmapTopics: number;
  totalRoadmapTopics: number;
  roadmapCompletionPct: number;
  quizAttemptsCount: number;
  averageQuizScore: number | null;
  weeklyActivity: WeeklyActivityPoint[];
}
