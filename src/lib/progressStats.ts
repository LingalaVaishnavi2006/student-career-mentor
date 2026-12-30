import { SOFTWARE_INTERNSHIP_ROADMAP } from "@/data/roadmapData";
import { getLocalDateISO } from "@/lib/storage";
import type {
  DailyStudyPlan,
  ProgressSummary,
  QuizAttemptRecord,
  RoadmapProgressMap,
  RoadmapStage,
  RoadmapStageStatus,
  StageAnalyticsPoint,
  StudySessionLog,
  WeeklyActivityPoint,
} from "@/types/mentor";

export interface HydratedRoadmapStage extends RoadmapStage {
  completedCount: number;
  totalCount: number;
  completionPct: number;
  status: RoadmapStageStatus;
}

export function hydrateRoadmapStages(
  progressMap: RoadmapProgressMap
): HydratedRoadmapStage[] {
  let foundCurrent = false;

  return SOFTWARE_INTERNSHIP_ROADMAP.map((stage) => {
    const topics = stage.topics.map((topic) => ({
      ...topic,
      completed: Boolean(progressMap[topic.id]),
    }));

    const completedCount = topics.filter((t) => t.completed).length;
    const totalCount = topics.length;
    const completionPct =
      totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    let status: RoadmapStageStatus;
    if (completedCount === totalCount && totalCount > 0) {
      status = "completed";
    } else if (!foundCurrent) {
      status = "current";
      foundCurrent = true;
    } else if (completedCount > 0) {
      status = "current";
    } else {
      status = "upcoming";
    }

    return {
      ...stage,
      topics,
      completedCount,
      totalCount,
      completionPct,
      status,
    };
  });
}

export function computeStageAnalytics(
  progressMap: RoadmapProgressMap
): StageAnalyticsPoint[] {
  return hydrateRoadmapStages(progressMap).map((stage) => ({
    stage: `S${stage.stageNumber}: ${stage.title.split(" ")[0]}`,
    completedPct: stage.completionPct,
    completedCount: stage.completedCount,
    totalCount: stage.totalCount,
  }));
}

export function computeWeeklyActivity(
  studyHistory: StudySessionLog[],
  dailyPlan: DailyStudyPlan | null
): WeeklyActivityPoint[] {
  const today = new Date();
  const todayISO = getLocalDateISO(today);
  const points: WeeklyActivityPoint[] = [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const dateISO = getLocalDateISO(d);
    const dayLabel = d.toLocaleDateString("en-US", { weekday: "short" });

    const matchingSessions = studyHistory.filter((s) => s.dateISO === dateISO);
    const sessionMinutes = matchingSessions.reduce(
      (sum, s) => sum + s.durationMinutes,
      0
    );
    const sessionTasks = matchingSessions.reduce(
      (sum, s) => sum + s.tasksCompleted,
      0
    );

    let activeTodayMinutes = 0;
    let activeTodayTasks = 0;
    if (dateISO === todayISO && dailyPlan && dailyPlan.dateISO === todayISO) {
      activeTodayMinutes = dailyPlan.tasks
        .filter((t) => t.completed)
        .reduce((sum, t) => sum + t.durationMinutes, 0);
      activeTodayTasks = dailyPlan.tasks.filter((t) => t.completed).length;
    }

    const totalMinutes = sessionMinutes + activeTodayMinutes;
    const totalTasks = sessionTasks + activeTodayTasks;

    points.push({
      dateISO,
      day: dateISO === todayISO ? "Today" : dayLabel,
      studyMinutes: totalMinutes,
      studyHours: Number((totalMinutes / 60).toFixed(2)),
      tasksCompleted: totalTasks,
      sessionsCount: matchingSessions.length,
    });
  }

  return points;
}

export function computeProgressSummary(
  dailyPlan: DailyStudyPlan | null,
  roadmapProgress: RoadmapProgressMap,
  studyHistory: StudySessionLog[],
  quizAttempts: QuizAttemptRecord[] = []
): ProgressSummary {
  const tasks = dailyPlan?.tasks ?? [];
  const completedDailyTasks = tasks.filter((t) => t.completed).length;
  const totalDailyTasks = tasks.length;
  const unfinishedDailyTasks = totalDailyTasks - completedDailyTasks;
  const dailyCompletionPct =
    totalDailyTasks > 0
      ? Math.round((completedDailyTasks / totalDailyTasks) * 100)
      : 0;

  const availableMinutesToday = dailyPlan?.availableMinutes ?? 0;
  const completedMinutesToday = tasks
    .filter((t) => t.completed)
    .reduce((sum, t) => sum + t.durationMinutes, 0);
  const remainingStudyMinutesToday = Math.max(
    0,
    availableMinutesToday - completedMinutesToday
  );

  const stages = hydrateRoadmapStages(roadmapProgress);
  const completedRoadmapTopics = stages.reduce(
    (sum, s) => sum + s.completedCount,
    0
  );
  const totalRoadmapTopics = stages.reduce((sum, s) => sum + s.totalCount, 0);
  const roadmapCompletionPct =
    totalRoadmapTopics > 0
      ? Math.round((completedRoadmapTopics / totalRoadmapTopics) * 100)
      : 0;

  const historicalMinutes = studyHistory.reduce(
    (sum, s) => sum + s.durationMinutes,
    0
  );
  const totalLearningMinutes = historicalMinutes + completedMinutesToday;

  const scoredAttempts = quizAttempts.filter(
    (a) => typeof a.scorePercentage === "number"
  );
  const averageQuizScore =
    scoredAttempts.length > 0
      ? Math.round(
          scoredAttempts.reduce(
            (sum, a) => sum + (a.scorePercentage ?? 0),
            0
          ) / scoredAttempts.length
        )
      : null;

  const weeklyActivity = computeWeeklyActivity(studyHistory, dailyPlan);

  return {
    completedDailyTasks,
    unfinishedDailyTasks,
    totalDailyTasks,
    dailyCompletionPct,
    availableMinutesToday,
    completedMinutesToday,
    remainingStudyMinutesToday,
    totalSessionsCount: studyHistory.length,
    totalLearningMinutes,
    completedRoadmapTopics,
    totalRoadmapTopics,
    roadmapCompletionPct,
    quizAttemptsCount: scoredAttempts.length,
    averageQuizScore,
    weeklyActivity,
  };
}
