import type { SupabaseClient } from "@supabase/supabase-js";
import { SOFTWARE_INTERNSHIP_ROADMAP } from "@/data/roadmapData";
import { getLocalDateISO, DEFAULT_SETTINGS } from "@/lib/storage";
import type {
  AcademicYear,
  AiRecommendations,
  DailyStudyPlan,
  MentorSettings,
  PreferredLanguage,
  QuizAttemptRecord,
  RoadmapProgressMap,
  SkillLevel,
  StudentProfile,
  StudySessionLog,
  StudyTask,
  TaskCategory,
  TaskDifficulty,
} from "@/types/mentor";

export interface WorkspacePayload {
  profile: StudentProfile | null;
  dailyPlan: DailyStudyPlan | null;
  roadmapProgress: RoadmapProgressMap;
  studyHistory: StudySessionLog[];
  quizAttempts: QuizAttemptRecord[];
  savedResourceIds: string[];
  recommendations: AiRecommendations | null;
  settings: MentorSettings;
}

export async function fetchCompleteStudentWorkspace(
  supabase: SupabaseClient,
  userId: string,
  userEmail?: string
): Promise<WorkspacePayload> {
  const todayISO = getLocalDateISO();

  const [
    profileRes,
    activeSessionRes,
    historySessionsRes,
    roadmapRes,
    quizRes,
    savedRes,
    recsRes,
    settingsRes,
  ] = await Promise.all([
    supabase
      .from("student_profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("daily_study_sessions")
      .select("*")
      .eq("student_id", userId)
      .eq("study_date", todayISO)
      .eq("session_status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("daily_study_sessions")
      .select("*")
      .eq("student_id", userId)
      .eq("session_status", "completed")
      .order("study_date", { ascending: false })
      .order("completed_at", { ascending: false })
      .limit(30),
    supabase
      .from("roadmap_progress")
      .select("topic_id, completed")
      .eq("student_id", userId),
    supabase
      .from("quiz_attempts")
      .select(
        "id, quiz_topic, programming_language, difficulty, total_questions, correct_answers, score_percentage, attempted_at, created_at"
      )
      .eq("student_id", userId)
      .not("score_percentage", "is", null)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("saved_resources")
      .select("resource_id")
      .eq("student_id", userId),
    supabase
      .from("ai_recommendations")
      .select("*")
      .eq("student_id", userId)
      .order("generated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("student_settings")
      .select("*")
      .eq("student_id", userId)
      .maybeSingle(),
  ]);

  const profileRow = profileRes.data;
  const profile: StudentProfile | null = profileRow
    ? {
        id: profileRow.id,
        email: profileRow.email || userEmail || "",
        fullName: profileRow.full_name || "",
        collegeName: profileRow.college_name || "",
        academicYear: (profileRow.academic_year || "2nd Year") as AcademicYear,
        careerGoal:
          profileRow.career_goal || "Software Development Internship",
        skillLevel: (profileRow.skill_level || "Beginner") as SkillLevel,
        preferredLanguage: (profileRow.preferred_language ||
          "Python") as PreferredLanguage,
        skillsToImprove: Array.isArray(profileRow.skills_to_improve)
          ? profileRow.skills_to_improve
          : [],
        targetTimeline: profileRow.target_timeline || "Within 3–4 Months",
        onboardingCompleted: Boolean(profileRow.onboarding_completed),
        updatedAt: profileRow.updated_at || new Date().toISOString(),
      }
    : null;

  // Hydrate today's active plan & tasks if an active session exists
  let dailyPlan: DailyStudyPlan | null = null;
  const activeSession = activeSessionRes.data;

  if (activeSession) {
    const planRes = await supabase
      .from("study_plans")
      .select("*")
      .eq("student_id", userId)
      .eq("session_id", activeSession.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (planRes.data) {
      const tasksRes = await supabase
        .from("study_tasks")
        .select("*")
        .eq("student_id", userId)
        .eq("plan_id", planRes.data.id)
        .order("position", { ascending: true });

      const tasks: StudyTask[] = (tasksRes.data ?? []).map((row) => ({
        id: row.id,
        planId: row.plan_id,
        title: row.title,
        topic: row.topic,
        description: row.description,
        category: (row.category || "Concept Learning") as TaskCategory,
        durationMinutes: row.estimated_duration_minutes,
        difficulty: (row.difficulty || "Medium") as TaskDifficulty,
        learningActivity: row.learning_activity || undefined,
        practiceActivity: row.practice_activity || undefined,
        resourceSuggestion: row.resource_suggestion || undefined,
        completed: Boolean(row.completed),
        completedAt: row.completed_at || undefined,
        position: row.position ?? 0,
      }));

      dailyPlan = {
        id: planRes.data.id,
        sessionId: activeSession.id,
        dateISO: activeSession.study_date,
        title: planRes.data.title,
        availableMinutes: activeSession.available_duration_minutes,
        tasks,
        generatedAt: planRes.data.created_at,
        lastUpdatedAt: planRes.data.updated_at,
        planSummary: planRes.data.description,
        aiGenerationStatus: planRes.data.ai_generation_status,
        aiModel: planRes.data.ai_model || undefined,
      };
    }
  }

  // Build study history from completed sessions + their plans/tasks
  const historyRows = historySessionsRes.data ?? [];
  let studyHistory: StudySessionLog[] = [];

  if (historyRows.length > 0) {
    const sessionIds = historyRows.map((s) => s.id);
    const { data: histPlans } = await supabase
      .from("study_plans")
      .select("id, session_id, title")
      .eq("student_id", userId)
      .in("session_id", sessionIds);

    const planIds = (histPlans ?? []).map((p) => p.id);
    const { data: histTasks } =
      planIds.length > 0
        ? await supabase
            .from("study_tasks")
            .select("plan_id, topic, completed")
            .eq("student_id", userId)
            .in("plan_id", planIds)
        : { data: [] };

    studyHistory = historyRows.map((sess) => {
      const plan = (histPlans ?? []).find((p) => p.session_id === sess.id);
      const tasks = plan
        ? (histTasks ?? []).filter((t) => t.plan_id === plan.id)
        : [];
      const completedTasks = tasks.filter((t) => t.completed);
      const topics = Array.from(
        new Set(
          (completedTasks.length > 0 ? completedTasks : tasks).map(
            (t) => t.topic
          )
        )
      );

      return {
        id: sess.id,
        dateISO: sess.study_date,
        completedAt: sess.completed_at || sess.updated_at,
        title: plan?.title || "Completed Study Session",
        topics,
        durationMinutes: sess.completed_duration_minutes,
        tasksCompleted: completedTasks.length,
        totalTasks: tasks.length,
        availableMinutes: sess.available_duration_minutes,
        sessionStatus: sess.session_status,
        notes: sess.notes || undefined,
      };
    });
  }

  const roadmapProgress: RoadmapProgressMap = {};
  (roadmapRes.data ?? []).forEach((row) => {
    if (row.completed) {
      roadmapProgress[row.topic_id] = true;
    }
  });

  const quizAttempts: QuizAttemptRecord[] = (quizRes.data ?? []).map((row) => ({
    id: row.id,
    quizTopic: row.quiz_topic,
    programmingLanguage: row.programming_language,
    difficulty: row.difficulty,
    totalQuestions: row.total_questions,
    correctAnswers: row.correct_answers,
    scorePercentage: row.score_percentage,
    attemptedAt: row.attempted_at,
    createdAt: row.created_at,
  }));

  const savedResourceIds = (savedRes.data ?? []).map((r) => r.resource_id);

  const recRow = recsRes.data;
  const recommendations: AiRecommendations | null = recRow
    ? {
        id: recRow.id,
        nextToLearn: recRow.next_to_learn ?? [],
        skillsToImprove: recRow.skills_to_improve ?? [],
        topicsToRevise: recRow.topics_to_revise ?? [],
        suitableProjects: recRow.suitable_projects ?? [],
        careerGoalSkills: recRow.career_goal_skills ?? [],
        assistantInsights: recRow.assistant_insights ?? [],
        aiModel: recRow.ai_model,
        generatedAt: recRow.generated_at,
      }
    : null;

  const settingsRow = settingsRes.data;
  const settings: MentorSettings = settingsRow
    ? {
        defaultDailyMinutes: settingsRow.default_daily_minutes ?? 60,
        studyReminders: Boolean(settingsRow.study_reminders),
        milestoneDigest: Boolean(settingsRow.milestone_digest),
        streakAlerts: Boolean(settingsRow.streak_alerts),
        focusTimerSound: Boolean(settingsRow.focus_timer_sound),
      }
    : DEFAULT_SETTINGS;

  return {
    profile,
    dailyPlan,
    roadmapProgress,
    studyHistory,
    quizAttempts,
    savedResourceIds,
    recommendations,
    settings,
  };
}

export function findRoadmapTopicMeta(topicId: string): {
  stageNumber: number;
  stageTitle: string;
  topicTitle: string;
} | null {
  for (const stage of SOFTWARE_INTERNSHIP_ROADMAP) {
    const topic = stage.topics.find((t) => t.id === topicId);
    if (topic) {
      return {
        stageNumber: stage.stageNumber,
        stageTitle: stage.title,
        topicTitle: topic.title,
      };
    }
  }
  return null;
}
