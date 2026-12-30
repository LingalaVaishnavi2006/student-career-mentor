"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  computeProgressSummary,
  computeStageAnalytics,
  hydrateRoadmapStages,
  type HydratedRoadmapStage,
} from "@/lib/progressStats";
import { isSupabaseConfigured } from "@/lib/env";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  clearAllMentorData,
  DEFAULT_SETTINGS,
  getBookmarkedResourceIds,
  getDailyStudyPlan,
  getRoadmapProgress,
  getStudentProfile,
  getStudyHistory,
} from "@/lib/storage";
import type {
  AiRecommendations,
  DailyStudyPlan,
  MentorSettings,
  ProgressSummary,
  QuizAttemptRecord,
  RoadmapProgressMap,
  StageAnalyticsPoint,
  StudentProfile,
  StudySessionLog,
} from "@/types/mentor";

const EMPTY_SUMMARY: ProgressSummary = {
  completedDailyTasks: 0,
  unfinishedDailyTasks: 0,
  totalDailyTasks: 0,
  dailyCompletionPct: 0,
  availableMinutesToday: 0,
  completedMinutesToday: 0,
  remainingStudyMinutesToday: 0,
  totalSessionsCount: 0,
  totalLearningMinutes: 0,
  completedRoadmapTopics: 0,
  totalRoadmapTopics: 34,
  roadmapCompletionPct: 0,
  quizAttemptsCount: 0,
  averageQuizScore: null,
  weeklyActivity: [],
};

interface MentorContextValue {
  isHydrated: boolean;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  hasLegacyLocalData: boolean;
  profile: StudentProfile | null;
  dailyPlan: DailyStudyPlan | null;
  roadmapProgress: RoadmapProgressMap;
  roadmapStages: HydratedRoadmapStage[];
  stageAnalytics: StageAnalyticsPoint[];
  studyHistory: StudySessionLog[];
  quizAttempts: QuizAttemptRecord[];
  savedResourceIds: string[];
  recommendations: AiRecommendations | null;
  settings: MentorSettings;
  summary: ProgressSummary;
  clearError: () => void;
  refreshProgress: () => Promise<void>;
  migrateLegacyLocalData: () => Promise<{ migrated: boolean; message: string }>;
  saveProfile: (nextProfile: StudentProfile) => Promise<StudentProfile>;
  generatePlan: (
    availableMinutes: number,
    preserveCompleted?: boolean
  ) => Promise<{ status?: string; warning?: string }>;
  toggleTask: (taskId: string) => Promise<void>;
  discardDailyPlan: () => Promise<void>;
  finishStudySession: (notes?: string) => Promise<boolean>;
  toggleRoadmapTopic: (topicId: string) => Promise<void>;
  generateRecommendations: () => Promise<AiRecommendations>;
  toggleResourceBookmark: (resourceId: string) => Promise<void>;
  updateSettings: (nextSettings: MentorSettings) => Promise<void>;
  resetAllData: () => Promise<void>;
}

const MentorContext = createContext<MentorContextValue | null>(null);

function detectLegacyLocalData(): boolean {
  if (typeof window === "undefined") return false;
  const p = getStudentProfile();
  const plan = getDailyStudyPlan();
  const road = getRoadmapProgress();
  const hist = getStudyHistory();
  const bm = getBookmarkedResourceIds();
  return Boolean(
    p?.onboardingCompleted ||
      (plan && plan.tasks.length > 0) ||
      Object.values(road).some(Boolean) ||
      hist.length > 0 ||
      (bm && bm.length > 0)
  );
}

export function MentorProvider({ children }: { children: ReactNode }) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasLegacyLocalData, setHasLegacyLocalData] = useState(false);

  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [dailyPlan, setDailyPlan] = useState<DailyStudyPlan | null>(null);
  const [roadmapProgress, setRoadmapProgress] = useState<RoadmapProgressMap>(
    {}
  );
  const [studyHistory, setStudyHistory] = useState<StudySessionLog[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttemptRecord[]>([]);
  const [savedResourceIds, setSavedResourceIds] = useState<string[]>([]);
  const [recommendations, setRecommendations] =
    useState<AiRecommendations | null>(null);
  const [settings, setSettings] = useState<MentorSettings>(DEFAULT_SETTINGS);

  const refreshProgress = useCallback(async () => {
    await Promise.resolve();
    if (!isSupabaseConfigured()) {
      setIsHydrated(true);
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setIsHydrated(true);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    setHasLegacyLocalData(detectLegacyLocalData());

    if (!user) {
      setProfile(null);
      setDailyPlan(null);
      setRoadmapProgress({});
      setStudyHistory([]);
      setQuizAttempts([]);
      setSavedResourceIds([]);
      setRecommendations(null);
      setSettings(DEFAULT_SETTINGS);
      setIsHydrated(true);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/progress", { cache: "no-store" });
      if (res.status === 401) {
        setIsHydrated(true);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load student data.");
      }

      setProfile(data.profile ?? null);
      setDailyPlan(data.dailyPlan ?? null);
      setRoadmapProgress(data.roadmapProgress ?? {});
      setStudyHistory(data.studyHistory ?? []);
      setQuizAttempts(data.quizAttempts ?? []);
      setSavedResourceIds(data.savedResourceIds ?? []);
      setRecommendations(data.recommendations ?? null);
      setSettings(data.settings ?? DEFAULT_SETTINGS);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load database state."
      );
    } finally {
      setIsLoading(false);
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    const timerId = setTimeout(() => {
      void refreshProgress();
    }, 0);

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return () => clearTimeout(timerId);
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (
        event === "SIGNED_IN" ||
        event === "SIGNED_OUT" ||
        event === "USER_UPDATED"
      ) {
        void refreshProgress();
      }
    });

    return () => {
      clearTimeout(timerId);
      subscription.unsubscribe();
    };
  }, [refreshProgress]);

  const migrateLegacyLocalData = useCallback(async () => {
    const payload = {
      profile: getStudentProfile(),
      roadmapProgress: getRoadmapProgress(),
      bookmarkedResources: getBookmarkedResourceIds() ?? [],
      dailyPlan: getDailyStudyPlan(),
      studyHistory: getStudyHistory(),
    };

    setIsSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/migrate-local", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Migration failed.");
      }
      // Only clear legacy local data after confirmed server migration success
      clearAllMentorData();
      setHasLegacyLocalData(false);
      await refreshProgress();
      return {
        migrated: Boolean(data.migrated),
        message:
          data.migratedSections?.length > 0
            ? `Migrated ${data.migratedSections.join(", ")} to your Supabase account.`
            : "Your Supabase account already has data; cleared duplicate local cache.",
      };
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to migrate local data.";
      setError(msg);
      return { migrated: false, message: msg };
    } finally {
      setIsSaving(false);
    }
  }, [refreshProgress]);

  const saveProfile = useCallback(async (nextProfile: StudentProfile) => {
    setIsSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextProfile),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save profile.");
      }
      setProfile(data.profile);
      return data.profile as StudentProfile;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save profile.";
      setError(msg);
      throw err;
    } finally {
      setIsSaving(false);
    }
  }, []);

  const generatePlan = useCallback(
    async (availableMinutes: number, preserveCompleted = true) => {
      setIsSaving(true);
      setError(null);
      try {
        const res = await fetch("/api/planner/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ availableMinutes, preserveCompleted }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to generate study plan.");
        }
        await refreshProgress();
        return { status: data.status, warning: data.warning };
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to generate study plan.";
        setError(msg);
        throw err;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshProgress]
  );

  const toggleTask = useCallback(
    async (taskId: string) => {
      if (!dailyPlan) return;
      const target = dailyPlan.tasks.find((t) => t.id === taskId);
      if (!target) return;

      const nextCompleted = !target.completed;
      // Optimistic update
      setDailyPlan((prev) =>
        prev
          ? {
              ...prev,
              tasks: prev.tasks.map((t) =>
                t.id === taskId ? { ...t, completed: nextCompleted } : t
              ),
            }
          : prev
      );

      try {
        const res = await fetch(`/api/tasks/${encodeURIComponent(taskId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ completed: nextCompleted }),
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to update task.");
        }
      } catch (err) {
        // Revert on error
        setDailyPlan(dailyPlan);
        setError(
          err instanceof Error ? err.message : "Failed to update task."
        );
      }
    },
    [dailyPlan]
  );

  const discardDailyPlan = useCallback(async () => {
    setIsSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/planner/today", { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to clear study plan.");
      }
      setDailyPlan(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to clear plan.");
    } finally {
      setIsSaving(false);
    }
  }, []);

  const finishStudySession = useCallback(
    async (notes?: string): Promise<boolean> => {
      setIsSaving(true);
      setError(null);
      try {
        const res = await fetch("/api/planner/complete-session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ notes }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to finish study session.");
        }
        await refreshProgress();
        return true;
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to save study session."
        );
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshProgress]
  );

  const toggleRoadmapTopic = useCallback(
    async (topicId: string) => {
      const nextVal = !roadmapProgress[topicId];
      setRoadmapProgress((prev) => ({ ...prev, [topicId]: nextVal }));

      try {
        const res = await fetch("/api/roadmap/toggle", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topicId, completed: nextVal }),
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to save roadmap progress.");
        }
      } catch (err) {
        setRoadmapProgress((prev) => ({ ...prev, [topicId]: !nextVal }));
        setError(
          err instanceof Error ? err.message : "Failed to update roadmap."
        );
      }
    },
    [roadmapProgress]
  );

  const generateRecommendations = useCallback(async () => {
    setIsSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/recommendations/generate", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || "Failed to generate AI career recommendations."
        );
      }
      setRecommendations(data.recommendations);
      return data.recommendations as AiRecommendations;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to generate AI career recommendations.";
      setError(msg);
      throw err;
    } finally {
      setIsSaving(false);
    }
  }, []);

  const toggleResourceBookmark = useCallback(
    async (resourceId: string) => {
      const exists = savedResourceIds.includes(resourceId);
      setSavedResourceIds((prev) =>
        exists ? prev.filter((id) => id !== resourceId) : [...prev, resourceId]
      );

      try {
        const res = await fetch("/api/resources/bookmark", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resourceId }),
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to update bookmark.");
        }
      } catch (err) {
        setSavedResourceIds((prev) =>
          exists
            ? [...prev, resourceId]
            : prev.filter((id) => id !== resourceId)
        );
        setError(
          err instanceof Error ? err.message : "Failed to update bookmark."
        );
      }
    },
    [savedResourceIds]
  );

  const updateSettings = useCallback(async (nextSettings: MentorSettings) => {
    setIsSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextSettings),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save settings.");
      }
      setSettings(data.settings);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save settings."
      );
      throw err;
    } finally {
      setIsSaving(false);
    }
  }, []);

  const resetAllData = useCallback(async () => {
    setIsSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/settings", { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to reset database progress.");
      }
      clearAllMentorData();
      setHasLegacyLocalData(false);
      await refreshProgress();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reset progress.");
    } finally {
      setIsSaving(false);
    }
  }, [refreshProgress]);

  const roadmapStages = useMemo(
    () => hydrateRoadmapStages(roadmapProgress),
    [roadmapProgress]
  );

  const stageAnalytics = useMemo(
    () => computeStageAnalytics(roadmapProgress),
    [roadmapProgress]
  );

  const summary = useMemo(
    () =>
      isHydrated
        ? computeProgressSummary(
            dailyPlan,
            roadmapProgress,
            studyHistory,
            quizAttempts
          )
        : EMPTY_SUMMARY,
    [isHydrated, dailyPlan, roadmapProgress, studyHistory, quizAttempts]
  );

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<MentorContextValue>(
    () => ({
      isHydrated,
      isLoading,
      isSaving,
      error,
      hasLegacyLocalData,
      profile,
      dailyPlan,
      roadmapProgress,
      roadmapStages,
      stageAnalytics,
      studyHistory,
      quizAttempts,
      savedResourceIds,
      recommendations,
      settings,
      summary,
      clearError,
      refreshProgress,
      migrateLegacyLocalData,
      saveProfile,
      generatePlan,
      toggleTask,
      discardDailyPlan,
      finishStudySession,
      toggleRoadmapTopic,
      generateRecommendations,
      toggleResourceBookmark,
      updateSettings,
      resetAllData,
    }),
    [
      isHydrated,
      isLoading,
      isSaving,
      error,
      hasLegacyLocalData,
      profile,
      dailyPlan,
      roadmapProgress,
      roadmapStages,
      stageAnalytics,
      studyHistory,
      quizAttempts,
      savedResourceIds,
      recommendations,
      settings,
      summary,
      clearError,
      refreshProgress,
      migrateLegacyLocalData,
      saveProfile,
      generatePlan,
      toggleTask,
      discardDailyPlan,
      finishStudySession,
      toggleRoadmapTopic,
      generateRecommendations,
      toggleResourceBookmark,
      updateSettings,
      resetAllData,
    ]
  );

  return (
    <MentorContext.Provider value={value}>{children}</MentorContext.Provider>
  );
}

export function useMentor(): MentorContextValue {
  const ctx = useContext(MentorContext);
  if (!ctx) {
    throw new Error("useMentor must be used within a MentorProvider");
  }
  return ctx;
}
