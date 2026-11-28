import { createFileRoute } from "@tanstack/react-router";
import { Clock, Droplets, HeartPulse, Thermometer, Timer, TrendingDown } from "lucide-react";
import { DataState, DemoBadge, Heartbeat, MetricCard, PageHeader, Panel } from "@/components/sr/ui";
import { TrendChart } from "@/components/sr/trend-chart";
import { usePrefs } from "@/hooks/use-prefs";
import { useSensorData } from "@/hooks/use-sensor-data";
import { pageHead } from "@/lib/head";
import { computeHrr } from "@/lib/hrr";
import { fmt, isSimulated, isSupabaseConfigured, latestRow } from "@/lib/sensor";

export const Route = createFileRoute("/")({
  head: () => pageHead("Tổng quan", "Nhịp tim, SpO₂, nhiệt độ da và chỉ số phục hồi HRR60/HRR120 theo thời gian thực."),
  component: Overview,
});

function Overview() {
  const { t, lang } = usePrefs();
  const { rows, isLoading, isError, notConfigured } = useSensorData();
  const last = latestRow(rows);
  const hrr = computeHrr(rows.map((r) => ({ t: r.recovery_time ?? NaN, hr: r.heart_rate })));
  const anyDemo = rows.some(isSimulated);
  const timeline = rows.filter((r) => r.recovery_time !== null);
  return (
    <>
      <PageHeader title={t("overview")} subtitle={t("tagline")} action={<span className="hidden text-xs text-muted-foreground sm:block">{t("autoRefresh")}</span>} />
      <DataState isLoading={isLoading} isError={isError} notConfigured={notConfigured} empty={!isLoading && !isError && !notConfigured && rows.length === 0} />
      {anyDemo && (
        <div className="mb-6 rounded-2xl border border-border bg-amber-soft px-4 py-3 text-sm text-foreground">⚠ {t("demoData")}</div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-1">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-coral-soft text-coral"><HeartPulse className="h-5 w-5 motion-safe:animate-beat" /></span>
            <p className="text-sm font-medium text-muted-foreground">{t("heartRate")}</p>
            {last && <span className="ml-auto"><DemoBadge demo={isSimulated(last)} /></span>}
          </div>
          <p className="mt-5 font-display text-6xl font-extrabold tracking-tight text-foreground">
            {fmt(last?.heart_rate)}<span className="ml-2 text-lg font-medium text-muted-foreground">BPM</span>
          </p>
          <Heartbeat />
        </Panel>
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
          <MetricCard label={t("spo2")} value={fmt(last?.spo2)} unit="%" icon={<Droplets className="h-4 w-4" />} t="sky" />
          <MetricCard label={t("temperature")} value={fmt(last?.temperature, 1)} unit="°C" icon={<Thermometer className="h-4 w-4" />} t="amber" />
          <MetricCard label="HRR60" value={fmt(hrr.hrr60)} unit="BPM" icon={<TrendingDown className="h-4 w-4" />} hint={hrr.hrr60 === null ? t("needMore") : undefined} />
          <MetricCard label="HRR120" value={fmt(hrr.hrr120)} unit="BPM" icon={<TrendingDown className="h-4 w-4" />} hint={hrr.hrr120 === null ? t("needMore") : undefined} />
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label={t("recoveryTime")} value={fmt(last?.recovery_time)} unit={t("seconds")} icon={<Timer className="h-4 w-4" />} />
        <MetricCard label={t("samplingInterval")} value={fmt(last?.sampling_interval)} unit="ms" icon={<Clock className="h-4 w-4" />} />
        <MetricCard label={t("lastUpdate")} value={last ? new Date(last.created_at).toLocaleTimeString(lang === "vi" ? "vi-VN" : "en-GB") : "--"} icon={<Clock className="h-4 w-4" />} hint={last ? new Date(last.created_at).toLocaleDateString(lang === "vi" ? "vi-VN" : "en-GB") : undefined} />
        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <p className="text-sm font-medium text-muted-foreground">{t("dataSource")}</p>
          <p className="mt-3 font-display text-lg font-bold text-foreground">{isSupabaseConfigured() ? "Supabase" : "--"}</p>
          <p className="mt-3 text-sm font-medium text-muted-foreground">{t("deviceStatus")}</p>
          <p className="mt-1 text-sm text-foreground">{t("statusUnavailable")}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2"><TrendChart rows={rows} metric="heart_rate" height={260} /></Panel>
        <Panel>
          <h2 className="mb-4 text-sm font-semibold text-foreground">{t("timeline")}</h2>
          {timeline.length === 0 ? <p className="text-sm text-muted-foreground">--</p> : (
            <ol className="relative space-y-4 border-l border-border pl-5">
              {timeline.slice(0, 8).map((r) => (
                <li key={r.id} className="relative">
                  <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full bg-sage ring-4 ring-card" />
                  <p className="text-xs text-muted-foreground">{r.recovery_time}s</p>
                  <p className="text-sm font-medium text-foreground">{fmt(r.heart_rate)} BPM · {fmt(r.spo2)}% · {fmt(r.temperature, 1)}°C</p>
                </li>
              ))}
            </ol>
          )}
        </Panel>
        <Panel><TrendChart rows={rows} metric="spo2" zoom={false} /></Panel>
        <Panel><TrendChart rows={rows} metric="temperature" zoom={false} /></Panel>
        <Panel className="flex items-center text-sm leading-relaxed text-muted-foreground">{t("disclaimer")}</Panel>
      </div>
    </>
  );
}
