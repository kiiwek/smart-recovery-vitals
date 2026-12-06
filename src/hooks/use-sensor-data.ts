import { usePrefs } from "@/hooks/use-prefs";
import { useQuery } from "@tanstack/react-query";
import { fetchSensorData, latestSession, NotConfiguredError } from "@/lib/sensor";

export function useSensorData() {
  const { deviceId } = usePrefs();
  const q = useQuery({
    queryKey: ["sensor_data", deviceId],
    queryFn: () => fetchSensorData(deviceId),
    refetchInterval: deviceId === "REAL" ? 1000 : 5000,
    retry: (n, e) => !(e instanceof NotConfiguredError) && n < 2,
  });
  return { ...q, rows: q.data ?? [], sessionRows: latestSession(q.data ?? []), notConfigured: q.error instanceof NotConfiguredError };
}
