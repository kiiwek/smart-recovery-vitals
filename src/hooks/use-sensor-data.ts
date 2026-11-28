import { useQuery } from "@tanstack/react-query";
import { fetchSensorData, NotConfiguredError } from "@/lib/sensor";

export function useSensorData() {
  const q = useQuery({
    queryKey: ["sensor_data", "demo"],
    queryFn: fetchSensorData,
    refetchInterval: 5000,
    retry: (n, e) => !(e instanceof NotConfiguredError) && n < 2,
  });
  return { ...q, rows: q.data ?? [], notConfigured: q.error instanceof NotConfiguredError };
}
