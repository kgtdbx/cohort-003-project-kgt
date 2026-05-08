import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createTestDb, seedBaseData } from "~/test/setup";
import * as schema from "~/db/schema";

let testDb: ReturnType<typeof createTestDb>;
let base: ReturnType<typeof seedBaseData>;

vi.mock("~/db", () => ({
  get db() {
    return testDb;
  },
}));

// Import after mock so the module picks up our test db
import {
  awardXp,
  getTotalXp,
  getXpEvents,
  getXpForLessons,
  recordStreakActivity,
  getCurrentStreak,
  getLongestStreak,
  getGamificationSummary,
  XP_AMOUNTS,
} from "./gamificationService";
import {
  completeLessonGamification,
  completeQuizGamification,
} from "./gamificationActions.server";

describe("gamificationService", () => {
  beforeEach(() => {
    testDb = createTestDb();
    base = seedBaseData(testDb);
  });

  describe("awardXp", () => {
    it("inserts an XP event and returns it", () => {
      const event = awardXp(base.user.id, 10, "lesson", 1);

      expect(event).not.toBeNull();
      expect(event?.userId).toBe(base.user.id);
      expect(event?.amount).toBe(10);
      expect(event?.sourceType).toBe("lesson");
      expect(event?.sourceId).toBe(1);
    });

    it("no-ops on duplicate (same userId + sourceType + sourceId)", () => {
      awardXp(base.user.id, 10, "lesson", 1);
      const duplicate = awardXp(base.user.id, 10, "lesson", 1);

      expect(duplicate).toBeNull();
    });

    it("allows different sourceType for same sourceId", () => {
      awardXp(base.user.id, 10, "lesson", 1);
      const quizEvent = awardXp(base.user.id, 5, "quiz", 1);

      expect(quizEvent).not.toBeNull();
      expect(quizEvent?.sourceType).toBe("quiz");
    });

    it("allows different sourceId for same sourceType", () => {
      awardXp(base.user.id, 10, "lesson", 1);
      const second = awardXp(base.user.id, 10, "lesson", 2);

      expect(second).not.toBeNull();
    });

    it("allows the same source for different users", () => {
      awardXp(base.user.id, 10, "lesson", 1);
      const otherEvent = awardXp(base.instructor.id, 10, "lesson", 1);

      expect(otherEvent).not.toBeNull();
    });
  });

  describe("quiz_pass XP", () => {
    it("awards 5 XP on first quiz pass", () => {
      const event = awardXp(base.user.id, 5, "quiz_pass", 42);

      expect(event).not.toBeNull();
      expect(event?.amount).toBe(5);
      expect(event?.sourceType).toBe("quiz_pass");
      expect(event?.sourceId).toBe(42);
    });

    it("returns null on retry — no duplicate XP awarded", () => {
      awardXp(base.user.id, 5, "quiz_pass", 42);
      const retry = awardXp(base.user.id, 5, "quiz_pass", 42);

      expect(retry).toBeNull();
      expect(getTotalXp(base.user.id)).toBe(5);
    });

    it("awards no XP when quiz is failed (awardXp not called)", () => {
      // Simulate fail: caller skips awardXp when passed===false
      // No awardXp call here → XP stays at 0
      expect(getTotalXp(base.user.id)).toBe(0);
    });
  });

  describe("getTotalXp", () => {
    it("returns 0 when the user has no XP events", () => {
      expect(getTotalXp(base.user.id)).toBe(0);
    });

    it("returns the sum of all XP events for the user", () => {
      awardXp(base.user.id, 10, "lesson", 1);
      awardXp(base.user.id, 10, "lesson", 2);
      awardXp(base.user.id, 5, "quiz", 1);

      expect(getTotalXp(base.user.id)).toBe(25);
    });

    it("is scoped to the user", () => {
      awardXp(base.user.id, 10, "lesson", 1);
      awardXp(base.instructor.id, 10, "lesson", 2);

      expect(getTotalXp(base.user.id)).toBe(10);
    });

    it("does not double-count blocked duplicates", () => {
      awardXp(base.user.id, 10, "lesson", 1);
      awardXp(base.user.id, 10, "lesson", 1); // duplicate, no-op

      expect(getTotalXp(base.user.id)).toBe(10);
    });
  });

  describe("getXpEvents", () => {
    it("returns empty array when user has no events", () => {
      expect(getXpEvents(base.user.id)).toEqual([]);
    });

    it("returns all XP events for the user", () => {
      awardXp(base.user.id, 10, "lesson", 1);
      awardXp(base.user.id, 5, "quiz", 1);

      const events = getXpEvents(base.user.id);

      expect(events).toHaveLength(2);
      expect(events.map((e) => e.amount).sort((a, b) => a - b)).toEqual([
        5, 10,
      ]);
    });

    it("does not return events for other users", () => {
      awardXp(base.instructor.id, 10, "lesson", 1);

      expect(getXpEvents(base.user.id)).toEqual([]);
    });
  });

  describe("getXpForLessons", () => {
    it("returns 0 when no lessons provided", () => {
      expect(getXpForLessons(base.user.id, [])).toBe(0);
    });

    it("sums XP earned from specified lessons", () => {
      awardXp(base.user.id, 10, "lesson", 1);
      awardXp(base.user.id, 10, "lesson", 2);
      awardXp(base.user.id, 10, "lesson", 3);

      expect(getXpForLessons(base.user.id, [1, 2])).toBe(20);
    });

    it("ignores non-lesson XP events", () => {
      awardXp(base.user.id, 10, "lesson", 1);
      awardXp(base.user.id, 5, "quiz_pass", 1);

      expect(getXpForLessons(base.user.id, [1])).toBe(10);
    });

    it("does not include XP from other users", () => {
      awardXp(base.instructor.id, 10, "lesson", 1);

      expect(getXpForLessons(base.user.id, [1])).toBe(0);
    });
  });

  describe("streak functions", () => {
    function mockDate(isoDate: string) {
      vi.setSystemTime(new Date(isoDate + "T12:00:00Z"));
    }

    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    describe("recordStreakActivity", () => {
      it("inserts an activity for today", () => {
        mockDate("2026-01-01");
        recordStreakActivity(base.user.id);
        expect(getCurrentStreak(base.user.id)).toBe(1);
      });

      it("no-ops when called twice on the same UTC day", () => {
        mockDate("2026-01-01");
        recordStreakActivity(base.user.id);
        recordStreakActivity(base.user.id);
        expect(getCurrentStreak(base.user.id)).toBe(1);
      });

      it("records separate rows on different days", () => {
        mockDate("2026-01-01");
        recordStreakActivity(base.user.id);
        mockDate("2026-01-02");
        recordStreakActivity(base.user.id);
        expect(getCurrentStreak(base.user.id)).toBe(2);
      });
    });

    describe("getCurrentStreak", () => {
      it("returns 0 when user has no activity", () => {
        expect(getCurrentStreak(base.user.id)).toBe(0);
      });

      it("returns 1 for a single activity today", () => {
        mockDate("2026-01-05");
        recordStreakActivity(base.user.id);
        expect(getCurrentStreak(base.user.id)).toBe(1);
      });

      it("returns 1 for a single activity yesterday (streak still alive)", () => {
        mockDate("2026-01-05");
        recordStreakActivity(base.user.id);
        mockDate("2026-01-06");
        // Today has no activity yet; yesterday still counts
        expect(getCurrentStreak(base.user.id)).toBe(1);
      });

      it("returns 0 when last activity was 2+ days ago (streak broken)", () => {
        mockDate("2026-01-01");
        recordStreakActivity(base.user.id);
        mockDate("2026-01-03");
        expect(getCurrentStreak(base.user.id)).toBe(0);
      });

      it("returns correct streak for consecutive days", () => {
        for (let d = 1; d <= 5; d++) {
          mockDate(`2026-01-0${d}`);
          recordStreakActivity(base.user.id);
        }
        expect(getCurrentStreak(base.user.id)).toBe(5);
      });

      it("resets streak after a gap", () => {
        mockDate("2026-01-01");
        recordStreakActivity(base.user.id);
        mockDate("2026-01-02");
        recordStreakActivity(base.user.id);
        // Skip day 3
        mockDate("2026-01-04");
        recordStreakActivity(base.user.id);
        expect(getCurrentStreak(base.user.id)).toBe(1);
      });

      it("is scoped to the user", () => {
        mockDate("2026-01-01");
        recordStreakActivity(base.instructor.id);
        expect(getCurrentStreak(base.user.id)).toBe(0);
      });
    });

    describe("getLongestStreak", () => {
      it("returns 0 when user has no activity", () => {
        expect(getLongestStreak(base.user.id)).toBe(0);
      });

      it("returns 1 for a single activity", () => {
        mockDate("2026-01-01");
        recordStreakActivity(base.user.id);
        expect(getLongestStreak(base.user.id)).toBe(1);
      });

      it("returns longest run when there are gaps", () => {
        // Run of 3
        for (let d = 1; d <= 3; d++) {
          mockDate(`2026-01-0${d}`);
          recordStreakActivity(base.user.id);
        }
        // Gap on day 4
        // Run of 2
        mockDate("2026-01-05");
        recordStreakActivity(base.user.id);
        mockDate("2026-01-06");
        recordStreakActivity(base.user.id);

        expect(getLongestStreak(base.user.id)).toBe(3);
      });

      it("preserves longest streak even after current streak resets", () => {
        // Run of 5
        for (let d = 1; d <= 5; d++) {
          mockDate(`2026-01-0${d}`);
          recordStreakActivity(base.user.id);
        }
        // Gap — streak resets
        mockDate("2026-01-10");
        recordStreakActivity(base.user.id);

        expect(getLongestStreak(base.user.id)).toBe(5);
      });
    });
  });

  describe("getGamificationSummary", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-01-10T12:00:00Z"));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("returns level 1, 0 XP, 0 streaks when user has no data", () => {
      const summary = getGamificationSummary(base.user.id);

      expect(summary.totalXp).toBe(0);
      expect(summary.level).toBe(1);
      expect(summary.xpCurrent).toBe(0);
      expect(summary.xpRequired).toBe(80);
      expect(summary.xpPercentage).toBe(0);
      expect(summary.currentStreak).toBe(0);
      expect(summary.longestStreak).toBe(0);
    });

    it("returns correct level and progress for mid-level XP", () => {
      // Level 1 requires 80 XP; award 40 XP = halfway through level 1
      awardXp(base.user.id, 40, "lesson", 1);

      const summary = getGamificationSummary(base.user.id);

      expect(summary.totalXp).toBe(40);
      expect(summary.level).toBe(1);
      expect(summary.xpCurrent).toBe(40);
      expect(summary.xpRequired).toBe(80);
      expect(summary.xpPercentage).toBe(50);
    });

    it("advances to level 2 at exact level boundary (80 XP)", () => {
      awardXp(base.user.id, 80, "lesson", 1);

      const summary = getGamificationSummary(base.user.id);

      expect(summary.totalXp).toBe(80);
      expect(summary.level).toBe(2);
      expect(summary.xpCurrent).toBe(0);
    });

    it("reflects current and longest streak values", () => {
      recordStreakActivity(base.user.id);

      const summary = getGamificationSummary(base.user.id);

      expect(summary.currentStreak).toBe(1);
      expect(summary.longestStreak).toBe(1);
    });
  });

  describe("completeQuizGamification", () => {
    it("first pass awards XP_AMOUNTS.quiz_pass XP and returns correct shape", () => {
      const result = completeQuizGamification(base.user.id, 42);

      expect(result.xpAwarded).toBe(XP_AMOUNTS.quiz_pass);
      expect(result.leveledUp).toBe(false);
      expect(result.newLevel).toBe(1);
      expect(getTotalXp(base.user.id)).toBe(XP_AMOUNTS.quiz_pass);
    });

    it("retry is idempotent: xpAwarded null, XP unchanged", () => {
      completeQuizGamification(base.user.id, 42);
      const retry = completeQuizGamification(base.user.id, 42);

      expect(retry.xpAwarded).toBeNull();
      expect(getTotalXp(base.user.id)).toBe(XP_AMOUNTS.quiz_pass);
    });

    it("detects level-up when XP crosses level threshold", () => {
      // 75 XP already awarded; quiz_pass adds 5 XP → 80 XP = level 2
      awardXp(base.user.id, 75, "other", 9999);

      const result = completeQuizGamification(base.user.id, 42);

      expect(result.leveledUp).toBe(true);
      expect(result.newLevel).toBe(2);
    });
  });

  // Integration tests: lesson completion orchestration
  // Tests the same sequence the route action performs:
  // markLessonComplete → awardXp → recordStreakActivity → module completion check
  describe("lesson completion orchestration", () => {
    let mod: typeof schema.modules.$inferSelect;
    let lesson1: typeof schema.lessons.$inferSelect;
    let lesson2: typeof schema.lessons.$inferSelect;

    beforeEach(() => {
      mod = testDb
        .insert(schema.modules)
        .values({ courseId: base.course.id, title: "Module 1", position: 1 })
        .returning()
        .get();
      lesson1 = testDb
        .insert(schema.lessons)
        .values({ moduleId: mod.id, title: "Lesson 1", position: 1 })
        .returning()
        .get();
      lesson2 = testDb
        .insert(schema.lessons)
        .values({ moduleId: mod.id, title: "Lesson 2", position: 2 })
        .returning()
        .get();
    });

    it("completing a lesson awards 10 XP", () => {
      awardXp(base.user.id, XP_AMOUNTS.lesson, "lesson", lesson1.id);

      expect(getTotalXp(base.user.id)).toBe(10);
    });

    it("completing a lesson records a streak activity", () => {
      awardXp(base.user.id, XP_AMOUNTS.lesson, "lesson", lesson1.id);
      recordStreakActivity(base.user.id);

      expect(getCurrentStreak(base.user.id)).toBe(1);
    });

    it("completing the same lesson twice doesn't award duplicate XP", () => {
      awardXp(base.user.id, XP_AMOUNTS.lesson, "lesson", lesson1.id);
      awardXp(base.user.id, XP_AMOUNTS.lesson, "lesson", lesson1.id);

      expect(getTotalXp(base.user.id)).toBe(10);
      expect(getXpEvents(base.user.id)).toHaveLength(1);
    });

    it("completing last lesson in module yields correct module XP total", () => {
      // Complete both lessons and award XP for each
      awardXp(base.user.id, XP_AMOUNTS.lesson, "lesson", lesson1.id);
      awardXp(base.user.id, XP_AMOUNTS.lesson, "lesson", lesson2.id);

      const moduleXp = getXpForLessons(base.user.id, [lesson1.id, lesson2.id]);

      expect(moduleXp).toBe(XP_AMOUNTS.lesson * 2);
    });

    it("partial module completion returns zero XP for uncompleted lessons", () => {
      // Only award XP for lesson1, not lesson2
      awardXp(base.user.id, XP_AMOUNTS.lesson, "lesson", lesson1.id);

      const moduleXp = getXpForLessons(base.user.id, [lesson1.id, lesson2.id]);

      // Only lesson1's XP counted
      expect(moduleXp).toBe(XP_AMOUNTS.lesson);
    });
  });

  describe("completeLessonGamification", () => {
    let mod: typeof schema.modules.$inferSelect;
    let lesson1: typeof schema.lessons.$inferSelect;
    let lesson2: typeof schema.lessons.$inferSelect;

    function markComplete(userId: number, lessonId: number) {
      testDb
        .insert(schema.lessonProgress)
        .values({
          userId,
          lessonId,
          status: schema.LessonProgressStatus.Completed,
          completedAt: new Date().toISOString(),
        })
        .run();
    }

    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-01-10T12:00:00Z"));

      mod = testDb
        .insert(schema.modules)
        .values({ courseId: base.course.id, title: "Module 1", position: 1 })
        .returning()
        .get();
      lesson1 = testDb
        .insert(schema.lessons)
        .values({ moduleId: mod.id, title: "Lesson 1", position: 1 })
        .returning()
        .get();
      lesson2 = testDb
        .insert(schema.lessons)
        .values({ moduleId: mod.id, title: "Lesson 2", position: 2 })
        .returning()
        .get();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("first completion awards XP, records streak, and returns correct shape", () => {
      markComplete(base.user.id, lesson1.id);

      const result = completeLessonGamification(base.user.id, lesson1.id);

      expect(result.xpAwarded).toBe(XP_AMOUNTS.lesson);
      expect(result.streakRecorded).toBe(true);
      expect(result.leveledUp).toBe(false);
      expect(result.newLevel).toBe(1);
      expect(result.moduleCompleted).toBe(false);
      expect(result.moduleXp).toBe(0);
    });

    it("re-completion is idempotent: xpAwarded null, moduleCompleted false", () => {
      markComplete(base.user.id, lesson1.id);
      completeLessonGamification(base.user.id, lesson1.id);

      const result = completeLessonGamification(base.user.id, lesson1.id);

      expect(result.xpAwarded).toBeNull();
      expect(result.streakRecorded).toBe(false);
      expect(result.moduleCompleted).toBe(false);
    });

    it("detects module completion when all lessons are complete", () => {
      markComplete(base.user.id, lesson1.id);
      markComplete(base.user.id, lesson2.id);
      awardXp(base.user.id, XP_AMOUNTS.lesson, "lesson", lesson2.id);

      const result = completeLessonGamification(base.user.id, lesson1.id);

      expect(result.moduleCompleted).toBe(true);
      expect(result.moduleXp).toBe(XP_AMOUNTS.lesson * 2);
    });

    it("does not flag module completion when some lessons remain incomplete", () => {
      markComplete(base.user.id, lesson1.id);
      // lesson2 is NOT marked complete

      const result = completeLessonGamification(base.user.id, lesson1.id);

      expect(result.moduleCompleted).toBe(false);
    });

    it("detects level-up when XP crosses level threshold", () => {
      // 70 XP already awarded; completing lesson1 adds 10 XP → 80 XP = level 2
      awardXp(base.user.id, 70, "other", 9999);
      markComplete(base.user.id, lesson1.id);

      const result = completeLessonGamification(base.user.id, lesson1.id);

      expect(result.leveledUp).toBe(true);
      expect(result.newLevel).toBe(2);
    });
  });
});
