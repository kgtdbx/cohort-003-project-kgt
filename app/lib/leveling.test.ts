import { describe, it, expect } from "vitest";
import {
  xpForNextLevel,
  xpToLevel,
  xpProgressInCurrentLevel,
} from "./leveling";

describe("xpForNextLevel", () => {
  it("level 1→2 requires 80 XP", () => {
    expect(xpForNextLevel(1)).toBe(80);
  });

  it("level 2→3 requires 197 XP", () => {
    expect(xpForNextLevel(2)).toBe(197);
  });

  it("level 10→11 requires 1596 XP (PRD example)", () => {
    expect(xpForNextLevel(10)).toBe(1596);
  });

  it("scales monotonically with level", () => {
    expect(xpForNextLevel(5)).toBeGreaterThan(xpForNextLevel(4));
    expect(xpForNextLevel(10)).toBeGreaterThan(xpForNextLevel(9));
  });
});

describe("xpToLevel", () => {
  it("returns level 1 at 0 XP", () => {
    expect(xpToLevel(0)).toBe(1);
  });

  it("returns level 1 just below level 2 boundary (79 XP)", () => {
    expect(xpToLevel(79)).toBe(1);
  });

  it("returns level 2 at exact level 2 boundary (80 XP)", () => {
    expect(xpToLevel(80)).toBe(2);
  });

  it("returns level 2 just above level 2 boundary (81 XP)", () => {
    expect(xpToLevel(81)).toBe(2);
  });

  it("returns level 3 at exact level 3 boundary (277 XP)", () => {
    // 80 + 197 = 277
    expect(xpToLevel(277)).toBe(3);
  });

  it("returns level 2 just below level 3 boundary (276 XP)", () => {
    expect(xpToLevel(276)).toBe(2);
  });

  it("returns level 10 at exact level 10 boundary (6156 XP)", () => {
    // sum of xpForNextLevel(1..9): 80+197+334+485+648+822+1004+1194+1392 = 6156
    expect(xpToLevel(6156)).toBe(10);
  });

  it("returns level 11 at exact level 11 boundary (7752 XP)", () => {
    // 6156 + xpForNextLevel(10)=1596 = 7752
    expect(xpToLevel(7752)).toBe(11);
  });

  it("handles very large XP values (levels scale infinitely)", () => {
    expect(xpToLevel(100_000)).toBeGreaterThan(10);
  });
});

describe("xpProgressInCurrentLevel", () => {
  it("returns 0 progress at 0 XP", () => {
    expect(xpProgressInCurrentLevel(0)).toEqual({
      current: 0,
      required: 80,
      percentage: 0,
    });
  });

  it("returns 50% progress at halfway through level 1 (40 XP)", () => {
    expect(xpProgressInCurrentLevel(40)).toEqual({
      current: 40,
      required: 80,
      percentage: 50,
    });
  });

  it("resets to 0 progress at exact level boundary (80 XP = level 2)", () => {
    expect(xpProgressInCurrentLevel(80)).toEqual({
      current: 0,
      required: 197,
      percentage: 0,
    });
  });

  it("calculates correct mid-level progress (180 XP)", () => {
    // 80 XP to reach level 2, then 100 XP into the 197 needed for level 3
    // percentage: round(100/197 * 100) = round(50.76) = 51
    expect(xpProgressInCurrentLevel(180)).toEqual({
      current: 100,
      required: 197,
      percentage: 51,
    });
  });

  it("percentage stays within [0, 100] at high levels", () => {
    const result = xpProgressInCurrentLevel(100_000);
    expect(result.current).toBeGreaterThanOrEqual(0);
    expect(result.current).toBeLessThan(result.required);
    expect(result.percentage).toBeGreaterThanOrEqual(0);
    expect(result.percentage).toBeLessThanOrEqual(100);
  });
});
