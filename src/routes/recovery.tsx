import { createFileRoute } from "@tanstack/react-router";
import { ArrowDown, HeartPulse, Timer, TrendingDown } from "lucide-react";
import { DataState, MetricCard, PageHeader, Panel } from "@/components/sr/ui";
import { TrendChart } from "@/components/sr/trend-chart";
import { usePrefs } from "@/hooks/use-prefs";
import { useSensorData } from "@/hooks/use-sensor-data";
import { pageHead } from "@/lib/head";
import { computeHrr } from "@/lib/hrr";
import { fmt, type SensorRow } from "@/lib/sensor";

export const Route = createFileRoute("/recovery")({
  head: () => pageHead("Phân tích phục hồi", "HRR60, HRR120 và xu hướng nhịp tim, SpO₂, nhiệt độ da trong phiên phục hồi."),
  component: Recovery,
});

function trend(rows: SensorRow[], key: "heart_rate" | "spo2" | "temperature") {
  const v = rows.filter((r) => r[key] !== null && r.recovery_time !== null).sort((a, b) => a.recovery_time! - b.recovery_time!);
  if (v.length < 2) return null;
  return (v[v.length - 1]![key] as number) - (v[0]![key] as number);
}

function Recovery() {
  const { t, lang } = usePrefs();
  const { sessionRows: rows, isLoading, isError, notConfigured } = useSensorData();
  const h = computeHrr(rows.map((r) => ({ t: r.recovery_time ?? NaN, hr: r.heart_rate })));
  const maxT = rows.reduce<number | null>((m, r) => (r.recovery_time !== null && (m === null || r.recovery_time > m) ? r.recovery_time : m), null);
  const vi = lang === "vi";
  const obs: string[] = [];
  const hrT = trend(rows, "heart_rate"), spT = trend(rows, "spo2"), tpT = trend(rows, "temperature");
  if (hrT !== null) obs.push(vi ? `Nhịp tim đã ${hrT <= 0 ? "giảm" : "tăng"} ${Math.abs(hrT).toFixed(0)} BPM từ đầu đến cuối phiên đo.` : `Heart rate ${hrT <= 0 ? "decreased" : "increased"} by ${Math.abs(hrT).toFixed(0)} BPM across the session.`);
  if (spT !== null) obs.push(vi ? `SpO₂ thay đổi ${spT >= 0 ? "+" : ""}${spT.toFixed(1)}% trong phiên đo.` : `SpO₂ changed by ${spT >= 0 ? "+" : ""}${spT.toFixed(1)}% during the session.`);
  if (tpT !== null) obs.push(vi ? `Nhiệt độ da thay đổi ${tpT >= 0 ? "+" : ""}${tpT.toFixed(1)}°C.` : `Skin temperature changed by ${tpT >= 0 ? "+" : ""}${tpT.toFixed(1)}°C.`);
  return (
    <>
      <PageHeader title={t("recovery")} subtitle="HRR = HR₀ − HR(t)" />
      <DataState isLoading={isLoading} isError={isError} notConfigured={notConfigured} empty={!isLoading && !isError && !notConfigured && rows.length === 0} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard label={t("initialHr")} value={fmt(h.initial)} unit="BPM" icon={<HeartPulse className="h-4 w-4" />} t="coral" />
        <MetricCard label={t("latestHr")} value={fmt(h.latest)} unit="BPM" icon={<HeartPulse className="h-4 w-4" />} t="coral" />
        <MetricCard label={t("reduction")} value={fmt(h.reduction)} unit="BPM" icon={<ArrowDown className="h-4 w-4" />} />
        <MetricCard label={t("recoveryTime")} value={fmt(maxT)} unit={t("seconds")} icon={<Timer className="h-4 w-4" />} />
        <MetricCard label="HRR60" value={fmt(h.hrr60)} unit="BPM" icon={<TrendingDown className="h-4 w-4" />} hint={h.hrr60 === null ? t("needMore") : `${fmt(h.initial)} − ${fmt(h.hr60)}`} />
        <MetricCard label="HRR120" value={fmt(h.hrr120)} unit="BPM" icon={<TrendingDown className="h-4 w-4" />} hint={h.hrr120 === null ? t("needMore") : `${fmt(h.initial)} − ${fmt(h.hr120)}`} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel className="lg:col-span-2"><TrendChart rows={rows} metric="heart_rate" height={280} /></Panel>
        <Panel><TrendChart rows={rows} metric="temperature" /></Panel>
        <Panel><TrendChart rows={rows} metric="spo2" /></Panel>
      </div>
      <Panel className="mt-4">
        <h2 className="text-base font-semibold text-foreground">{t("observations")}</h2>
        {obs.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">--</p> : (
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-foreground">{obs.map((o) => <li key={o}>{o}</li>)}</ul>
        )}
        <p className="mt-4 text-xs text-muted-foreground">{t("disclaimer")}</p>
      </Panel>
    </>
  );
}
