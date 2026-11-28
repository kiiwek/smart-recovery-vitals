/** A reading inside one recovery session; t = seconds since recovery started (recovery_time). */
export type HrPoint = { t: number; hr: number | null };

export type HrrResult = {
  initial: number | null; latest: number | null; reduction: number | null;
  hr60: number | null; hr120: number | null; hrr60: number | null; hrr120: number | null;
};

/**
 * HRR60 = initial HR − HR at 60 s; HRR120 = initial HR − HR at 120 s.
 * Initial HR is the reading at the start of recovery (t ≤ tolerance). A value is only
 * computed when a real reading exists within ±tolerance seconds of the target; nothing is interpolated.
 */
export function computeHrr(points: HrPoint[], toleranceSec = 10): HrrResult {
  const valid = points
    .filter((p): p is { t: number; hr: number } => p.hr !== null && p.hr > 0 && Number.isFinite(p.t))
    .sort((a, b) => a.t - b.t);
  const near = (target: number) => {
    let best: { t: number; hr: number } | null = null;
    for (const p of valid) {
      const d = Math.abs(p.t - target);
      if (d <= toleranceSec && (!best || d < Math.abs(best.t - target))) best = p;
    }
    return best ? best.hr : null;
  };
  const initial = near(0);
  const latestPt = valid[valid.length - 1];
  const latest = latestPt ? latestPt.hr : null;
  const hr60 = near(60);
  const hr120 = near(120);
  return {
    initial, latest,
    reduction: initial !== null && latest !== null && valid.length > 1 ? initial - latest : null,
    hr60, hr120,
    hrr60: initial !== null && hr60 !== null ? initial - hr60 : null,
    hrr120: initial !== null && hr120 !== null ? initial - hr120 : null,
  };
}
