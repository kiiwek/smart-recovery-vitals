import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DataState, PageHeader, Panel } from "@/components/sr/ui";
import { usePrefs } from "@/hooks/use-prefs";
import { useSensorData } from "@/hooks/use-sensor-data";
import { pageHead } from "@/lib/head";
import { fmt, type SensorRow } from "@/lib/sensor";

export const Route = createFileRoute("/analytics")({
  head: () => pageHead("Thống kê", "Thống kê trung bình, thấp nhất, cao nhất của các chỉ số đo."),
  component: Analytics,
});

function stats(rows: SensorRow[], k: "heart_rate" | "spo2" | "temperature") {
  const v = rows.map((r) => r[k]).filter((x): x is number => x !== null);
  if (!v.length) return { avg: null, min: null, max: null, n: 0 };
  return { avg: v.reduce((a, b) => a + b, 0) / v.length, min: Math.min(...v), max: Math.max(...v), n: v.length };
}

function Analytics() {
  const { t } = usePrefs();
  const { rows, isLoading, isError, notConfigured } = useSensorData();
  const items = [
    { k: "heart_rate" as const, label: t("heartRate"), unit: "BPM", d: 0, color: "text-coral" },
    { k: "spo2" as const, label: t("spo2"), unit: "%", d: 1, color: "text-sky" },
    { k: "temperature" as const, label: t("temperature"), unit: "°C", d: 1, color: "text-amber" },
  ];
  const buckets = new Map<string, number>();
  for (const r of rows) if (r.heart_rate !== null) { const b = `${Math.floor(r.heart_rate / 10) * 10}`; buckets.set(b, (buckets.get(b) ?? 0) + 1); }
  const dist = [...buckets.entries()].sort((a, b) => Number(a[0]) - Number(b[0])).map(([b, n]) => ({ b: `${b}–${Number(b) + 9}`, n }));
  return (
    <>
      <PageHeader title={t("analytics")} subtitle={`${rows.length} ${t("records")}`} />
      <DataState isLoading={isLoading} isError={isError} notConfigured={notConfigured} empty={!isLoading && !isError && !notConfigured && rows.length === 0} />
      <div className="grid gap-4 md:grid-cols-3">
        {items.map((it) => { const s = stats(rows, it.k); return (
          <Panel key={it.k}>
            <p className={`text-sm font-semibold ${it.color}`}>{it.label}</p>
            <p className="mt-3 font-display text-4xl font-bold text-foreground">{fmt(s.avg, it.d)}<span className="ml-1 text-base font-medium text-muted-foreground">{it.unit}</span></p>
            <p className="text-xs text-muted-foreground">{t("average")}</p>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
              <div><dt className="text-xs text-muted-foreground">{t("min")}</dt><dd className="font-semibold text-foreground">{fmt(s.min, it.d)}</dd></div>
              <div><dt className="text-xs text-muted-foreground">{t("max")}</dt><dd className="font-semibold text-foreground">{fmt(s.max, it.d)}</dd></div>
              <div><dt className="text-xs text-muted-foreground">{t("count")}</dt><dd className="font-semibold text-foreground">{s.n}</dd></div>
            </dl>
          </Panel>
        ); })}
      </div>
      <Panel className="mt-4">
        <h2 className="mb-4 text-sm font-semibold text-foreground">{t("heartRate")} (BPM) — {t("count")}</h2>
        {dist.length === 0 ? <p className="text-sm text-muted-foreground">--</p> : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={dist} margin={{ left: -20 }}>
              <CartesianGrid strokeDasharray="3 6" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="b" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: "var(--muted)" }} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12 }} />
              <Bar dataKey="n" name={t("count")} fill="var(--coral)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Panel>
    </>
  );
}
