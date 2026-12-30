import type {
  DailyStudyPlan,
  MentorSettings,
  RoadmapProgressMap,
  StudentProfile,
  StudySessionLog,
} from "@/types/mentor";

/**
 * Local Storage Data Access Layer (Phase 2)
 * Designed with clean repository-style functions so Phase 3 can replace
 * browser localStorage reads/writes with Supabase queries cleanly.
 */

const STORAGE_KEYS = {
  profile: "scm_student_profile_v2",
  dailyPlan: "scm_daily_study_plan_v2",
  roadmapProgress: "scm_roadmap_progress_v2",
  studyHistory: "scm_study_history_v2",
  settings: "scm_settings_v2",
  bookmarkedResources: "scm_bookmarked_resources_v2",
  challengeStatuses: "scm_challenge_statuses_v2",
  quizBestScores: "scm_quiz_best_scores_v2",
} as const;

export const DEFAULT_SETTINGS: MentorSettings = {
  defaultDailyMinutes: 60,
  studyReminders: true,
  milestoneDigest: true,
  streakAlerts: false,
  focusTimerSound: true,
};

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function safeReadJSON<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJSON<T>(key: string, value: T): boolean {
  if (!isBrowser()) return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function getLocalDateISO(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// 1. Student Profile
export function saveStudentProfile(profile: StudentProfile): StudentProfile {
  const normalized: StudentProfile = {
    ...profile,
    updatedAt: new Date().toISOString(),
  };
  safeWriteJSON(STORAGE_KEYS.profile, normalized);
  return normalized;
}

export function getStudentProfile(): StudentProfile | null {
  return safeReadJSON<StudentProfile | null>(STORAGE_KEYS.profile, null);
}

// 2. Daily Study Plan
export function saveDailyStudyPlan(plan: DailyStudyPlan): DailyStudyPlan {
  const normalized: DailyStudyPlan = {
    ...plan,
    lastUpdatedAt: new Date().toISOString(),
  };
  safeWriteJSON(STORAGE_KEYS.dailyPlan, normalized);
  return normalized;
}

export function getDailyStudyPlan(): DailyStudyPlan | null {
  return safeReadJSON<DailyStudyPlan | null>(STORAGE_KEYS.dailyPlan, null);
}

export function clearDailyStudyPlan(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEYS.dailyPlan);
  } catch {
    // ignore storage errors
  }
}

export function updateTaskCompletion(
  taskId: string,
  completed: boolean
): DailyStudyPlan | null {
  const current = getDailyStudyPlan();
  if (!current) return null;

  const updated: DailyStudyPlan = {
    ...current,
    lastUpdatedAt: new Date().toISOString(),
    tasks: current.tasks.map((task) =>
      task.id === taskId
        ? {
            ...task,
            completed,
            completedAt: completed ? new Date().toISOString() : undefined,
          }
        : task
    ),
  };

  return saveDailyStudyPlan(updated);
}

// 3. Career Roadmap Progress
export function saveRoadmapProgress(
  progress: RoadmapProgressMap
): RoadmapProgressMap {
  safeWriteJSON(STORAGE_KEYS.roadmapProgress, progress);
  return progress;
}

export function getRoadmapProgress(): RoadmapProgressMap {
  return safeReadJSON<RoadmapProgressMap>(STORAGE_KEYS.roadmapProgress, {});
}

export function toggleRoadmapTopicProgress(
  topicId: string
): RoadmapProgressMap {
  const current = getRoadmapProgress();
  const next: RoadmapProgressMap = {
    ...current,
    [topicId]: !current[topicId],
  };
  return saveRoadmapProgress(next);
}

// 4. Study Session History
export function getStudyHistory(): StudySessionLog[] {
  return safeReadJSON<StudySessionLog[]>(STORAGE_KEYS.studyHistory, []);
}

export function saveStudySession(session: StudySessionLog): StudySessionLog[] {
  const existing = getStudyHistory();
  const updated = [session, ...existing];
  safeWriteJSON(STORAGE_KEYS.studyHistory, updated);
  return updated;
}

// 5. Settings & Supplemental Interactive State
export function getMentorSettings(): MentorSettings {
  return safeReadJSON<MentorSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
}

export function saveMentorSettings(settings: MentorSettings): MentorSettings {
  safeWriteJSON(STORAGE_KEYS.settings, settings);
  return settings;
}

export function getBookmarkedResourceIds(): string[] | null {
  return safeReadJSON<string[] | null>(STORAGE_KEYS.bookmarkedResources, null);
}

export function saveBookmarkedResourceIds(ids: string[]): void {
  safeWriteJSON(STORAGE_KEYS.bookmarkedResources, ids);
}

export function getChallengeStatuses(): Record<string, "Solved" | "Attempted" | "Todo"> {
  return safeReadJSON<Record<string, "Solved" | "Attempted" | "Todo">>(
    STORAGE_KEYS.challengeStatuses,
    {}
  );
}

export function saveChallengeStatuses(
  statuses: Record<string, "Solved" | "Attempted" | "Todo">
): void {
  safeWriteJSON(STORAGE_KEYS.challengeStatuses, statuses);
}

export function getQuizBestScores(): Record<string, number> {
  return safeReadJSON<Record<string, number>>(STORAGE_KEYS.quizBestScores, {});
}

export function saveQuizBestScore(quizId: string, pct: number): Record<string, number> {
  const current = getQuizBestScores();
  const next = {
    ...current,
    [quizId]: Math.max(current[quizId] ?? 0, pct),
  };
  safeWriteJSON(STORAGE_KEYS.quizBestScores, next);
  return next;
}

export function clearAllMentorData(): void {
  if (!isBrowser()) return;
  Object.values(STORAGE_KEYS).forEach((key) => {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore storage errors
    }
  });
}
