import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type SensorRow = {
  id: number;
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
const SUPABASE_URL = (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) ?? "";
const SUPABASE_KEY = (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined) ?? "";

export const DEMO_DEVICE_ID = "DEMO";
let client: SupabaseClient | null = null;
export const isSupabaseConfigured = () => SUPABASE_URL !== "" && SUPABASE_KEY !== "";
function getClient() {
  if (!client) client = createClient(SUPABASE_URL, SUPABASE_KEY);
  return client;
}

export const isSimulated = (row: Pick<SensorRow, "device_id">) =>
  (row.device_id ?? "").toUpperCase().includes(DEMO_DEVICE_ID);

export class NotConfiguredError extends Error {}

/** Initial version: DEMO rows only, ordered by recovery_time. Widen the filter once authenticated access exists. */
export async function fetchSensorData(): Promise<SensorRow[]> {
  if (!isSupabaseConfigured()) throw new NotConfiguredError("not-configured");
  const { data, error } = await getClient()
    .from("sensor_data")
    .select("id,device_id,heart_rate,spo2,temperature,red_raw,ir_raw,sampling_interval,recovery_time,created_at")
    .eq("device_id", DEMO_DEVICE_ID)
    .order("recovery_time", { ascending: true, nullsFirst: false })
    .limit(1000);
  if (error) throw new Error("fetch-failed");
  return (data ?? []) as SensorRow[];
}

export const fmt = (v: number | null | undefined, digits = 0) =>
  v === null || v === undefined || Number.isNaN(v) ? "--" : v.toFixed(digits);

export const latestRow = (rows: SensorRow[]) =>
  rows.reduce<SensorRow | null>((a, r) => (!a || r.created_at > a.created_at ? r : a), null);

export function toCsv(rows: SensorRow[]): string {
  const cols: (keyof SensorRow)[] = ["id","device_id","heart_rate","spo2","temperature","red_raw","ir_raw","sampling_interval","recovery_time","created_at"];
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
