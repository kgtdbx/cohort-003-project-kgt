import { eq, and, or, sum, desc } from "drizzle-orm";
import { db } from "~/db";
import { xpEvents, streakActivities } from "~/db/schema";
import { xpToLevel, xpProgressInCurrentLevel } from "~/lib/leveling";
import { getLessonById, getLessonsByModule } from "~/services/lessonService";
import { isLessonCompleted } from "~/services/progressService";

export const XP_AMOUNTS = { lesson: 10, quiz_pass: 5 } as const;

export interface GamificationSummary {
  totalXp: number;
  level: number;
  xpCurrent: number;
  xpRequired: number;
  xpPercentage: number;
  currentStreak: number;
  longestStreak: number;
}

export function awardXp(
  userId: number,
  amount: number,
  sourceType: string,
  sourceId: number
) {
  const existing = db
    .select()
    .from(xpEvents)
    .where(
      and(
        eq(xpEvents.userId, userId),
        eq(xpEvents.sourceType, sourceType),
        eq(xpEvents.sourceId, sourceId)
      )
    )
    .get();

  if (existing) return null;

  return db
    .insert(xpEvents)
    .values({ userId, amount, sourceType, sourceId })
    .returning()
    .get();
}

export function getTotalXp(userId: number): number {
  const result = db
    .select({ total: sum(xpEvents.amount) })
    .from(xpEvents)
    .where(eq(xpEvents.userId, userId))
    .get();

  return Number(result?.total ?? 0);
}

export function getXpEvents(userId: number) {
  return db.select().from(xpEvents).where(eq(xpEvents.userId, userId)).all();
}

export function getXpForLessons(userId: number, lessonIds: number[]): number {
  if (lessonIds.length === 0) return 0;
  const result = db
    .select({ total: sum(xpEvents.amount) })
    .from(xpEvents)
    .where(
      and(
        eq(xpEvents.userId, userId),
        eq(xpEvents.sourceType, "lesson"),
        or(...lessonIds.map((id) => eq(xpEvents.sourceId, id)))!
      )
    )
    .get();
  return Number(result?.total ?? 0);
}

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export function recordStreakActivity(userId: number): void {
  const date = todayUtc();
  const existing = db
    .select()
    .from(streakActivities)
    .where(
      and(eq(streakActivities.userId, userId), eq(streakActivities.date, date))
    )
    .get();

  if (existing) return;

  db.insert(streakActivities).values({ userId, date }).run();
}

export function getCurrentStreak(userId: number): number {
  const rows = db
    .select({ date: streakActivities.date })
    .from(streakActivities)
    .where(eq(streakActivities.userId, userId))
    .orderBy(desc(streakActivities.date))
    .all();

  if (rows.length === 0) return 0;

  const today = todayUtc();
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  // Streak must include today or yesterday to be active
  if (rows[0].date !== today && rows[0].date !== yesterday) return 0;

  let streak = 0;
  let expected = rows[0].date;

  for (const row of rows) {
    if (row.date !== expected) break;
    streak++;
    const d = new Date(expected + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() - 1);
    expected = d.toISOString().slice(0, 10);
  }

  return streak;
}

export function getLongestStreak(userId: number): number {
  const rows = db
    .select({ date: streakActivities.date })
    .from(streakActivities)
    .where(eq(streakActivities.userId, userId))
    .orderBy(desc(streakActivities.date))
    .all();

  if (rows.length === 0) return 0;

  let longest = 0;
  let current = 1;

  for (let i = 1; i < rows.length; i++) {
    const prev = new Date(rows[i - 1].date + "T00:00:00Z");
    const curr = new Date(rows[i].date + "T00:00:00Z");
    const diffDays = Math.round((prev.getTime() - curr.getTime()) / 86400000);

    if (diffDays === 1) {
      current++;
    } else {
      longest = Math.max(longest, current);
      current = 1;
    }
  }

  return Math.max(longest, current);
}

export function getGamificationSummary(userId: number): GamificationSummary {
  const totalXp = getTotalXp(userId);
  const level = xpToLevel(totalXp);
  const { current, required, percentage } = xpProgressInCurrentLevel(totalXp);
  const currentStreak = getCurrentStreak(userId);
  const longestStreak = getLongestStreak(userId);
  return {
    totalXp,
    level,
    xpCurrent: current,
    xpRequired: required,
    xpPercentage: percentage,
    currentStreak,
    longestStreak,
  };
}

export interface QuizPassResult {
  xpAwarded: number | null;
  leveledUp: boolean;
  newLevel: number;
}

export function completeQuizGamification(
  userId: number,
  quizId: number
): QuizPassResult {
  const levelBefore = xpToLevel(getTotalXp(userId));
  const xpEvent = awardXp(userId, XP_AMOUNTS.quiz_pass, "quiz_pass", quizId);

  if (xpEvent === null) {
    return { xpAwarded: null, leveledUp: false, newLevel: levelBefore };
  }

  const levelAfter = xpToLevel(getTotalXp(userId));
  return {
    xpAwarded: XP_AMOUNTS.quiz_pass,
    leveledUp: levelAfter > levelBefore,
    newLevel: levelAfter,
  };
}

export interface LessonCompletionResult {
  xpAwarded: number | null;
  streakRecorded: boolean;
  leveledUp: boolean;
  newLevel: number;
  moduleCompleted: boolean;
  moduleXp: number;
}

export function completeLessonGamification(
  userId: number,
  lessonId: number
): LessonCompletionResult {
  const levelBefore = xpToLevel(getTotalXp(userId));
  const xpEvent = awardXp(userId, XP_AMOUNTS.lesson, "lesson", lessonId);

  if (xpEvent === null) {
    return {
      xpAwarded: null,
      streakRecorded: false,
      leveledUp: false,
      newLevel: levelBefore,
      moduleCompleted: false,
      moduleXp: 0,
    };
  }

  recordStreakActivity(userId);

  const levelAfter = xpToLevel(getTotalXp(userId));

  let moduleCompleted = false;
  let moduleXp = 0;

  const completedLesson = getLessonById(lessonId);
  if (completedLesson) {
    const moduleLessons = getLessonsByModule(completedLesson.moduleId);
    const allComplete = moduleLessons.every((l) =>
      isLessonCompleted(userId, l.id)
    );
    if (allComplete) {
      moduleCompleted = true;
      moduleXp = getXpForLessons(
        userId,
        moduleLessons.map((l) => l.id)
      );
    }
  }

  return {
    xpAwarded: XP_AMOUNTS.lesson,
    streakRecorded: true,
    leveledUp: levelAfter > levelBefore,
    newLevel: levelAfter,
    moduleCompleted,
    moduleXp,
  };
}
