import { describe, it, expect, beforeEach, vi } from "vitest";
import { createTestDb, seedBaseData } from "~/test/setup";

let testDb: ReturnType<typeof createTestDb>;
let base: ReturnType<typeof seedBaseData>;

vi.mock("~/db", () => ({
  get db() {
    return testDb;
  },
}));

// Import after mock so the module picks up our test db
import { awardXp, getTotalXp, getXpEvents } from "./gamificationService";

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
});
