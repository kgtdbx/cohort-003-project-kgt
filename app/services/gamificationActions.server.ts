// Server-only file (.server.ts) — imports lessonService and progressService
// which pull in better-sqlite3. Vite will never bundle this for the client.

import { xpToLevel } from "~/lib/leveling";
import { getLessonById, getLessonsByModule } from "~/services/lessonService";
import { isLessonCompleted } from "~/services/progressService";
import {
  awardXp,
  getTotalXp,
  getXpForLessons,
  recordStreakActivity,
  XP_AMOUNTS,
} from "~/services/gamificationService";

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
