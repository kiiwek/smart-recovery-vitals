import { useState } from "react";
import { Area, AreaChart, Brush, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { usePrefs } from "@/hooks/use-prefs";
import type { SensorRow } from "@/lib/sensor";
import { cn } from "@/lib/utils";

type Metric = "heart_rate" | "spo2" | "temperature";
const META: Record<Metric, { color: string; unit: string; label: "heartRate" | "spo2" | "temperature" }> = {
  heart_rate: { color: "var(--coral)", unit: "BPM", label: "heartRate" },
  spo2: { color: "var(--sky)", unit: "%", label: "spo2" },
  temperature: { color: "var(--amber)", unit: "°C", label: "temperature" },
};

export function TrendChart({ rows, metric, height = 220, zoom = true }: { rows: SensorRow[]; metric: Metric; height?: number; zoom?: boolean }) {
  const { t } = usePrefs();
  const m = META[metric];
  const [range, setRange] = useState<number | "all">("all");
  const sorted = rows.filter((r) => r.recovery_time !== null).sort((a, b) => (a.recovery_time ?? 0) - (b.recovery_time ?? 0));
  const maxT = sorted.length ? sorted[sorted.length - 1]!.recovery_time ?? 0 : 0;
  const data = sorted
    .filter((r) => range === "all" || (r.recovery_time ?? 0) >= maxT - range)
    .map((r) => ({ t: r.recovery_time, v: r[metric] }));
  const id = `g-${metric}`;
  return (
    <div>
      <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <p className="min-w-0 truncate text-sm font-semibold text-foreground">{t(m.label)} <span className="font-normal text-muted-foreground">({m.unit})</span></p>
        <div className="flex gap-1 rounded-full bg-muted p-0.5">
          {(["all", 60, 120] as const).map((r) => (
            <button key={r} onClick={() => setRange(r)} className={cn("rounded-full px-2.5 py-1 text-[11px] font-medium text-muted-foreground", range === r && "bg-card text-foreground shadow-soft")}>
              {r === "all" ? t("all") : `${r}s`}
            </button>
          ))}
        </div>
      </div>
      {data.length === 0 ? (
        <div className="grid place-items-center rounded-2xl bg-muted text-sm text-muted-foreground" style={{ height }}>--</div>
      ) : (
        <ResponsiveContainer width="100%" height={height}>
          <AreaChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={m.color} stopOpacity={0.35} />
                <stop offset="100%" stopColor={m.color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 6" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="t" tickFormatter={(v: number) => `${v}s`} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
            <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12, color: "var(--foreground)" }}
              labelFormatter={(v) => `${t("recoveryTime")}: ${String(v)}s`}
              formatter={(v) => [v === null || v === undefined ? "--" : `${String(v)} ${m.unit}`, t(m.label)]}
            />
            <Area type="monotone" dataKey="v" stroke={m.color} strokeWidth={2.2} fill={`url(#${id})`} connectNulls={false} animationDuration={900} dot={{ r: 2.5, fill: m.color }} />
            {zoom && data.length > 3 && <Brush dataKey="t" height={18} stroke="var(--sage)" fill="var(--muted)" travellerWidth={8} />}
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
