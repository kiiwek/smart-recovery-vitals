import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpDown, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DataState, DemoBadge, PageHeader, Panel } from "@/components/sr/ui";
import { usePrefs } from "@/hooks/use-prefs";
import { useSensorData } from "@/hooks/use-sensor-data";
import { pageHead } from "@/lib/head";
import { downloadCsv, fmt, isSimulated, type SensorRow } from "@/lib/sensor";

type SortKey = "created_at" | "heart_rate" | "spo2" | "temperature" | "recovery_time";
const SORTS: SortKey[] = ["created_at", "heart_rate", "spo2", "temperature", "recovery_time"];
const str = (v: unknown) => (typeof v === "string" ? v : "");

export const Route = createFileRoute("/history")({
  validateSearch: (s: Record<string, unknown>) => ({
    q: str(s["q"]),
    device: str(s["device"]) || "all",
    from: str(s["from"]),
    to: str(s["to"]),
    sort: (SORTS as string[]).includes(str(s["sort"])) ? (str(s["sort"]) as SortKey) : "recovery_time",
    dir: s["dir"] === "desc" ? ("desc" as const) : ("asc" as const),
    page: typeof s["page"] === "number" && s["page"] > 0 ? Math.floor(s["page"]) : 1,
  }),
  head: () => pageHead("Lịch sử đo", "Tra cứu, lọc theo thiết bị và ngày, xuất CSV lịch sử đo."),
  component: HistoryPage,
});

const PER = 10;

function HistoryPage() {
  const { t, lang } = usePrefs();
  const s = Route.useSearch();
  const nav = Route.useNavigate();
  const set = (p: Partial<typeof s>) => nav({ to: ".", search: (prev) => ({ ...prev, page: 1, ...p }), replace: true });
  const { rows, isLoading, isError, notConfigured } = useSensorData();
  const [detail, setDetail] = useState<SensorRow | null>(null);
  const devices = [...new Set(rows.map((r) => r.device_id ?? "--"))];
  const locale = lang === "vi" ? "vi-VN" : "en-GB";

  const filtered = rows
    .filter((r) => s.device === "all" || (r.device_id ?? "--") === s.device)
    .filter((r) => !s.from || r.created_at.slice(0, 10) >= s.from)
    .filter((r) => !s.to || r.created_at.slice(0, 10) <= s.to)
    .filter((r) => !s.q || `${r.id} ${r.device_id ?? ""} ${r.heart_rate ?? ""} ${r.spo2 ?? ""} ${r.temperature ?? ""}`.toLowerCase().includes(s.q.toLowerCase()))
    .sort((a, b) => {
      const av = a[s.sort], bv = b[s.sort];
      if (av === null) return 1;
      if (bv === null) return -1;
      const c = av < bv ? -1 : av > bv ? 1 : 0;
      return s.dir === "asc" ? c : -c;
    });
  const pages = Math.max(1, Math.ceil(filtered.length / PER));
  const page = Math.min(s.page, pages);
  const shown = filtered.slice((page - 1) * PER, page * PER);

  const Th = ({ k, label }: { k: SortKey; label: string }) => (
    <th className="px-3 py-3 text-left font-medium">
      <button className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => set({ sort: k, dir: s.sort === k && s.dir === "asc" ? "desc" : "asc" })}>
        {label}<ArrowUpDown className="h-3 w-3" />
      </button>
    </th>
  );

  return (
    <>
      <PageHeader
        title={t("history")}
        subtitle={`${filtered.length} ${t("records")}`}
        action={<Button onClick={() => downloadCsv(filtered)} disabled={filtered.length === 0} size="sm" className="rounded-full"><Download className="mr-1.5 h-4 w-4" />{t("exportCsv")}</Button>}
      />
      <DataState isLoading={isLoading} isError={isError} notConfigured={notConfigured} empty={!isLoading && !isError && !notConfigured && rows.length === 0} />
      <Panel className="p-0 sm:p-0">
        <div className="grid gap-3 border-b border-border p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input placeholder={t("search")} defaultValue={s.q} onChange={(e) => set({ q: e.target.value })} aria-label={t("search")} />
          <Select value={s.device} onValueChange={(v) => set({ device: v })}>
            <SelectTrigger aria-label={t("device")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("device")}: {t("all")}</SelectItem>
              {devices.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
            </SelectContent>
          </Select>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">{t("from")}<Input type="date" value={s.from} onChange={(e) => set({ from: e.target.value })} /></label>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">{t("to")}<Input type="date" value={s.to} onChange={(e) => set({ to: e.target.value })} /></label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <Th k="created_at" label={t("time")} />
                <th className="px-3 py-3 text-left font-medium">{t("device")}</th>
                <Th k="heart_rate" label="BPM" />
                <Th k="spo2" label="SpO₂ %" />
                <Th k="temperature" label="°C" />
                <Th k="recovery_time" label={`${t("recoveryTime")} (s)`} />
                <th className="px-3 py-3 text-left font-medium">{t("type")}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} onClick={() => setDetail(r)} className="cursor-pointer border-b border-border last:border-0 hover:bg-muted">
                  <td className="px-3 py-3 text-muted-foreground">{new Date(r.created_at).toLocaleString(locale)}</td>
                  <td className="px-3 py-3 font-medium text-foreground">{r.device_id ?? "--"}</td>
                  <td className="px-3 py-3 text-foreground">{fmt(r.heart_rate)}</td>
                  <td className="px-3 py-3 text-foreground">{fmt(r.spo2)}</td>
                  <td className="px-3 py-3 text-foreground">{fmt(r.temperature, 1)}</td>
                  <td className="px-3 py-3 text-foreground">{fmt(r.recovery_time)}</td>
                  <td className="px-3 py-3"><DemoBadge demo={isSimulated(r)} /></td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={7} className="px-3 py-10 text-center text-muted-foreground">{t("empty")}</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between p-4 text-xs text-muted-foreground">
          <span>{t("page")} {page}/{pages}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => nav({ to: ".", search: (p) => ({ ...p, page: page - 1 }) })}>‹</Button>
            <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => nav({ to: ".", search: (p) => ({ ...p, page: page + 1 }) })}>›</Button>
          </div>
        </div>
      </Panel>
      <Dialog open={detail !== null} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("details")} #{detail?.id}</DialogTitle></DialogHeader>
          {detail && (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {(Object.keys(detail) as (keyof SensorRow)[]).map((k) => (
                <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium text-foreground">{detail[k] ?? "--"}</dd></div>
              ))}
              <dt className="text-muted-foreground">{t("type")}</dt><dd><DemoBadge demo={isSimulated(detail)} /></dd>
            </dl>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
