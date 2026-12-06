import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getClient, isSupabaseConfigured, NotConfiguredError } from "@/lib/sensor";
import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DataState, PageHeader, Panel } from "@/components/sr/ui";
import { usePrefs } from "@/hooks/use-prefs";
import { pageHead } from "@/lib/head";
import { fmt, type SensorRow } from "@/lib/sensor";

export const Route = createFileRoute("/analytics")({
  head: () => pageHead("Thống kê", "Thống kê trung bình, thấp nhất, cao nhất của các chỉ số đo."),
  component: Analytics,
});

function stats(rows: SensorRow[], k: "heart_rate" | "spo2" | "temperature") {
  const v = rows.map((r) => r[k]).filter((x): x is number => typeof x === "number" && Number.isFinite(x) && (k === "heart_rate" ? x >= 38 && x <= 190 : k === "spo2" ? x >= 70 && x <= 100 : x > 0));
  if (!v.length) return { avg: null, min: null, max: null, n: 0 };
  return { avg: v.reduce((a, b) => a + b, 0) / v.length, min: v.reduce((a,b)=>Math.min(a,b)), max: v.reduce((a,b)=>Math.max(a,b)), n: v.length };
}

const vnDay = (date = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
const shiftDay = (day: string, n: number) => new Date(Date.parse(day + "T00:00:00Z") + n * 86400000).toISOString().slice(0,10);
const stamp = (day: string) => new Date(day + "T00:00:00+07:00").toISOString();
const localTime = (s: string) => new Date(s).toLocaleString("vi-VN", {timeZone:"Asia/Ho_Chi_Minh"});
async function loadStats(device: string, from: string, to: string, signal: AbortSignal) {
  if (!isSupabaseConfigured()) throw new NotConfiguredError("not-configured");
  const rows: SensorRow[] = [];
  // Freeze the upper boundary for consistent pagination during live uploads.
  const end = to ? stamp(shiftDay(to,1)) : new Date().toISOString();
  for (let offset=0; ; offset+=500) {
    let q = getClient().from("sensor_data").select("id,device_id,session_id,heart_rate,spo2,temperature,red_raw,ir_raw,sampling_interval,recovery_time,created_at").eq("device_id",device).lt("created_at",end);
    if (from) q=q.gte("created_at",stamp(from));
    const {data,error}=await q.order("created_at",{ascending:true}).order("id",{ascending:true}).range(offset,offset+499).abortSignal(signal);
    if(error) throw error;
    rows.push(...((data ?? []) as SensorRow[]));
    if (!data || data.length<500) break;
  }
  return rows;
}
function Analytics() {
  const { t, deviceId } = usePrefs();
  const today=vnDay();
  const [period,setPeriod]=useState("today");
  const [start,setStart]=useState(today);
  const [end,setEnd]=useState(today);
  const [session,setSession]=useState("");
  const [page,setPage]=useState(0);
  const from=period==="all"?"":period==="custom"?start:shiftDay(today,period==="week"?-6:period==="month"?-29:0);
  const to=period==="all"?"":period==="custom"?end:today;
  const valid=period!=="custom" || (!!start && !!end && start<=end);
  const q=useQuery({queryKey:["analytics",deviceId,from,to],queryFn:({signal})=>loadStats(deviceId,from,to,signal),enabled:valid,retry:false,refetchInterval:30000});
  const all=valid?(q.data??[]):[];
  const sessions=new Map<string,string>();
  for(const r of all) if(r.session_id && !sessions.has(r.session_id)) sessions.set(r.session_id,r.created_at);
  const selected=session && (session==="legacy" || sessions.has(session))?session:"";
  const rows=selected?all.filter(r=>selected==="legacy"?!r.session_id:r.session_id===selected):all;
  const daily = new Map<string, SensorRow[]>();
  for (const r of rows) { const day=vnDay(new Date(r.created_at)); const group=daily.get(day)??[]; group.push(r); daily.set(day,group); }
  const pageSize=50;
  const lastPage=Math.max(0,Math.ceil(rows.length/pageSize)-1);
  const currentPage=Math.min(page,lastPage);
  const history=rows.slice().reverse().slice(currentPage*pageSize,(currentPage+1)*pageSize);
  const {isLoading,isError}=q;
  const notConfigured=q.error instanceof NotConfiguredError;
  const items = [
    { k: "heart_rate" as const, label: t("heartRate"), unit: "BPM", d: 0, color: "text-coral" },
    { k: "spo2" as const, label: t("spo2"), unit: "%", d: 1, color: "text-sky" },
    { k: "temperature" as const, label: t("temperature"), unit: "°C", d: 1, color: "text-amber" },
  ];
  const buckets = new Map<string, number>();
  for (const r of rows) if (r.heart_rate !== null && r.heart_rate >= 38 && r.heart_rate <= 190) { const b = `${Math.floor(r.heart_rate / 10) * 10}`; buckets.set(b, (buckets.get(b) ?? 0) + 1); }
  const dist = [...buckets.entries()].sort((a, b) => Number(a[0]) - Number(b[0])).map(([b, n]) => ({ b: `${b}–${Number(b) + 9}`, n }));
  return (
    <>
      <PageHeader title={t("analytics")} subtitle={`${rows.length} ${t("records")}`} />
      <Panel className="mb-4 space-y-3">
        <div className="flex flex-wrap gap-2">{[["today","Hôm nay"],["week","7 ngày"],["month","30 ngày"],["all","Tất cả"],["custom","Tùy chọn"]].map(([v,label])=><button key={v} type="button" onClick={()=>{setPeriod(v);setSession("");setPage(0);}} className={`rounded-full border px-4 py-2 text-sm ${period===v?"bg-primary text-primary-foreground":"bg-background text-foreground"}`}>{label}</button>)}</div>
        {period==="custom" && <div className="flex flex-wrap gap-3"><label className="text-sm">Từ ngày <input type="date" className="rounded-lg border bg-background p-2" value={start} onChange={e=>{setStart(e.target.value);setSession("");setPage(0);}} /></label><label className="text-sm">Đến ngày <input type="date" className="rounded-lg border bg-background p-2" value={end} onChange={e=>{setEnd(e.target.value);setSession("");setPage(0);}} /></label></div>}
        {!valid && <p className="text-sm text-red-600">Vui lòng chọn khoảng ngày hợp lệ.</p>}
        <label className="block text-sm">Phiên đo <select className="mt-1 block w-full rounded-lg border bg-background p-2" value={selected} onChange={e=>{setSession(e.target.value);setPage(0);}}><option value="">Tất cả phiên</option>{[...sessions].reverse().map(([id,time])=><option key={id} value={id}>{localTime(time)} · {id.slice(0,8)}</option>)}{all.some(r=>!r.session_id)&&<option value="legacy">Dữ liệu cũ chưa có mã phiên</option>}</select></label>
        <p className="text-xs text-muted-foreground">{from?`${from} — ${to}`:"Toàn bộ lịch sử"} · Giờ Việt Nam (UTC+7) · {rows.length} bản ghi</p>
        {rows.length>0 && <p className="text-xs text-muted-foreground">Bản ghi đầu: {localTime(rows[0].created_at)} · Gần nhất: {localTime(rows[rows.length-1].created_at)}</p>}
      </Panel>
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
        <h2 className="mb-3 font-semibold">Thống kê theo ngày</h2>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b text-muted-foreground"><th className="p-2">Ngày</th><th>Bản ghi</th><th>BPM hợp lệ</th><th>SpO₂ hợp lệ</th><th>Nhiệt độ hợp lệ</th></tr></thead><tbody>
          {[...daily].reverse().map(([day,group])=><tr key={day} className="border-b"><td className="p-2">{day.split("-").reverse().join("/")}</td><td>{group.length}</td><td>{stats(group,"heart_rate").n}</td><td>{stats(group,"spo2").n}</td><td>{stats(group,"temperature").n}</td></tr>)}
        </tbody></table></div>
        {!daily.size && <p className="text-sm text-muted-foreground">Chưa có dữ liệu trong khoảng đã chọn.</p>}
      </Panel>
      <Panel className="mt-4">
        <h2 className="font-semibold">Lịch sử lấy mẫu</h2>
        <p className="mb-3 text-xs text-muted-foreground">Thời điểm ghi nhận (UTC+7) · Mới nhất trước · --: không có giá trị hợp lệ</p>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b text-muted-foreground"><th className="p-2">Ngày giờ</th><th>BPM</th><th>SpO₂ (%)</th><th>Nhiệt độ (°C)</th></tr></thead><tbody>
          {history.map(r=><tr key={r.id} className="border-b"><td className="whitespace-nowrap p-2">{localTime(r.created_at)}</td><td>{fmt(stats([r],"heart_rate").avg,0)}</td><td>{fmt(stats([r],"spo2").avg,1)}</td><td>{fmt(stats([r],"temperature").avg,1)}</td></tr>)}
        </tbody></table></div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm"><span>{rows.length?currentPage*pageSize+1:0}–{Math.min((currentPage+1)*pageSize,rows.length)} / {rows.length} bản ghi</span><div className="flex items-center gap-2"><button className="rounded-lg border px-3 py-1 disabled:opacity-40" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>Trước</button><span>{currentPage+1}/{lastPage+1}</span><button className="rounded-lg border px-3 py-1 disabled:opacity-40" disabled={currentPage>=lastPage} onClick={()=>setPage(currentPage+1)}>Sau</button></div></div>
      </Panel>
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
