import { describe, expect, it } from "vitest";
import { computeHrr } from "../lib/hrr";

describe("computeHrr", () => {
  it("HRR60 and HRR120 are the initial HR minus HR at 60 s and 120 s", () => {
    const r = computeHrr([
      { t: 0, hr: 160 }, { t: 30, hr: 150 }, { t: 60, hr: 135 }, { t: 120, hr: 110 },
    ]);
    expect(r).toMatchObject({ initial: 160, hrr60: 25, hrr120: 50, latest: 110, reduction: 50 });
  });
  it("does not invent HRR when no reading is near 60 s or 120 s", () => {
    const r = computeHrr([{ t: 0, hr: 150 }, { t: 30, hr: 140 }]);
    expect(r.hrr60).toBeNull();
    expect(r.hrr120).toBeNull();
  });
  it("does not compute HRR without an initial reading", () => {
    expect(computeHrr([{ t: 60, hr: 130 }, { t: 120, hr: 110 }]).hrr60).toBeNull();
  });
  it("ignores missing heart rate values", () => {
    expect(computeHrr([{ t: 0, hr: null }]).initial).toBeNull();
  });
});
