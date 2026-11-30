import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type SensorRow = {
  id: number;
  session_id?: string | null;
  device_id: string | null;
  heart_rate: number | null;
  spo2: number | null;
  temperature: number | null;
  red_raw: number | null;
  ir_raw: number | null;
  sampling_interval: number | null;
  recovery_time: number | null;
  created_at: string;
};

// Only the publishable (anon) key is used; reads are limited by the table's RLS policies.
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? "";
const SUPABASE_KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ?? "";

export const DEMO_DEVICE_ID = "DEMO";
let client: SupabaseClient | null = null;
export const isSupabaseConfigured = () => SUPABASE_URL !== "" && SUPABASE_KEY !== "";
export function getClient() {
  if (!client) client = createClient(SUPABASE_URL, SUPABASE_KEY);
  return client;
}

export const isSimulated = (row: Pick<SensorRow, "device_id">) =>
  (row.device_id ?? "").toUpperCase().includes(DEMO_DEVICE_ID);

export class NotConfiguredError extends Error {}

/** Fetch newest readings for the selected device, subject to RLS. */
export async function fetchSensorData(deviceId = DEMO_DEVICE_ID): Promise<SensorRow[]> {
  if (!isSupabaseConfigured()) throw new NotConfiguredError("not-configured");
  if (deviceId === DEMO_DEVICE_ID) {
    const url = new URL(`${SUPABASE_URL.replace(/\/+$/, "")}/rest/v1/sensor_data`);
    url.search = new URLSearchParams({ select: "*", device_id: `eq.${DEMO_DEVICE_ID}`, order: "created_at.desc,id.desc", limit: "1000" }).toString();
    const response = await fetch(url, { headers: { apikey: SUPABASE_KEY }, signal: AbortSignal.timeout(10000), cache: "no-store" });
    if (!response.ok) throw new Error(`Supabase HTTP ${response.status}: ${await response.text()}`);
    return ((await response.json()) as SensorRow[]).reverse();
  }
  const { data, error } = await getClient()
    .from("sensor_data")
    .select("id,device_id,session_id,heart_rate,spo2,temperature,red_raw,ir_raw,sampling_interval,recovery_time,created_at")
    .eq("device_id", deviceId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(1000)
    .abortSignal(AbortSignal.timeout(10000));
  if (error) throw new Error(`Supabase ${error.code}: ${error.message}`);
  return ((data ?? []) as SensorRow[]).reverse();
}

export const fmt = (v: number | null | undefined, digits = 0) =>
  v === null || v === undefined || Number.isNaN(v) ? "--" : v.toFixed(digits);

export const latestRow = (rows: SensorRow[]) =>
  rows.reduce<SensorRow | null>((a, r) => (!a || (Date.parse(r.created_at) > Date.parse(a.created_at) || (Date.parse(r.created_at) === Date.parse(a.created_at) && r.id > a.id)) ? r : a), null);

export function toCsv(rows: SensorRow[]): string {
  const cols: (keyof SensorRow)[] = ["id","device_id","session_id","heart_rate","spo2","temperature","red_raw","ir_raw","sampling_interval","recovery_time","created_at"];
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [[...cols, "data_type"].join(","), ...rows.map((r) => [...cols.map((c) => esc(r[c])), isSimulated(r) ? "demo" : "sensor"].join(","))].join("\n");
}

export function downloadCsv(rows: SensorRow[]) {
  const blob = new Blob(["\uFEFF" + toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `smart-recovery-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function latestSession(rows: SensorRow[]): SensorRow[] {
  const last = latestRow(rows);
  if (!last) return [];
  // Legacy rows have no reliable session identity: never calculate HRR across them.
  if (!last.session_id) return [{ ...last, recovery_time: null }];
  return rows.filter(r => r.device_id === last.device_id && r.session_id === last.session_id).sort((a,b) => (a.recovery_time ?? Infinity) - (b.recovery_time ?? Infinity));
}
