import { createFileRoute, Link } from "@tanstack/react-router";
import { Droplets, HeartPulse, Thermometer } from "lucide-react";
import { DataState, Heartbeat, PageHeader, Panel } from "@/components/sr/ui";
import { TrendChart } from "@/components/sr/trend-chart";
import { usePrefs } from "@/hooks/use-prefs";
import { useSensorData } from "@/hooks/use-sensor-data";
import { pageHead } from "@/lib/head";
import { fmt, latestRow } from "@/lib/sensor";

export const Route = createFileRoute("/")({
  head: () => pageHead("Tổng quan", "Nhịp tim, SpO₂, nhiệt độ da và chỉ số phục hồi HRR60/HRR120 theo thời gian thực."),
  component: Overview,
});

function Overview() {
  const { t, lang, deviceId } = usePrefs();
  const { sessionRows: rows, isLoading, isError, notConfigured, error } = useSensorData();
  const last = latestRow(rows);
  return <>
    <PageHeader title={t("overview")} subtitle={lang === "vi" ? "Chăm sóc cơ thể mỗi ngày ♡" : "Care for yourself every day ♡"} />
    <DataState isLoading={isLoading} isError={isError} notConfigured={notConfigured} empty={!isLoading && !isError && !notConfigured && !rows.length} />
    {isError && <p className="mb-4 text-sm text-destructive">{error?.message}</p>}
    <p className="mb-4 text-sm text-muted-foreground">{deviceId === "DEMO" ? (lang === "vi" ? "Dữ liệu mô phỏng" : "Simulated data") : (lang === "vi" ? "Dữ liệu thiết bị thật" : "Real device data")} · {last ? new Date(last.created_at).toLocaleString(lang === "vi" ? "vi-VN" : "en-GB") : "--"}</p>
    <div className="grid gap-4 md:grid-cols-3">
      <Panel className="metric-heart"><HeartPulse className="h-8 w-8 text-coral"/><p className="mt-3 text-sm">{t("heartRate")}</p><p className="mt-2 text-5xl font-bold">{fmt(last?.heart_rate)} <span className="text-sm">BPM</span></p><Heartbeat /></Panel>
      <Panel className="metric-oxygen"><Droplets className="h-8 w-8 text-sky"/><p className="mt-3 text-sm">{t("spo2")}</p><p className="mt-2 text-5xl font-bold">{fmt(last?.spo2)} <span className="text-sm">%</span></p></Panel>
      <Panel className="metric-temp"><Thermometer className="h-8 w-8 text-amber"/><p className="mt-3 text-sm">{t("temperature")}</p><p className="mt-2 text-5xl font-bold">{fmt(last?.temperature, 1)} <span className="text-sm">°C</span></p></Panel>
    </div>
    <Panel className="mt-5"><TrendChart rows={rows} metric="heart_rate" height={280}/><Link to="/recovery" className="mt-4 block rounded-full bg-primary px-5 py-3 text-center font-semibold text-primary-foreground">♡ {t("recovery")}</Link></Panel>
    <p className="mt-4 text-xs text-muted-foreground">{t("disclaimer")}</p>
  </>;
}
