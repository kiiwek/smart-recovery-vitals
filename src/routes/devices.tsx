import { createFileRoute } from "@tanstack/react-router";
import { Bluetooth, Cable, Cpu } from "lucide-react";
import { Architecture, HARDWARE } from "@/components/sr/architecture";
import { PageHeader, Panel } from "@/components/sr/ui";
import { usePrefs } from "@/hooks/use-prefs";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/devices")({
  head: () => pageHead("Thiết bị", "Kiến trúc hệ thống và phần cứng EFR32xG21, MAX30102, MAX6675."),
  component: Devices,
});

function Devices() {
  const { t } = usePrefs();
  const links = [
    { icon: Cable, name: "UART → PC" },
    { icon: Bluetooth, name: "BLE" },
    { icon: Cpu, name: "EFR32xG21" },
  ];
  return (
    <>
      <PageHeader title={t("devices")} />
      <div className="grid gap-4 sm:grid-cols-3">
        {links.map(({ icon: Icon, name }) => (
          <Panel key={name}>
            <div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-2xl bg-secondary text-primary"><Icon className="h-4 w-4" /></span><p className="font-semibold text-foreground">{name}</p></div>
            <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><span className="h-2 w-2 rounded-full bg-muted-foreground/40" />{t("notConnected")}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t("statusUnavailable")}</p>
          </Panel>
        ))}
      </div>
      <Panel className="mt-4"><h2 className="mb-4 text-base font-semibold text-foreground">{t("architecture")}</h2><Architecture /></Panel>
      <Panel className="mt-4">
        <h2 className="mb-4 text-base font-semibold text-foreground">{t("hardware")}</h2>
        <dl className="divide-y divide-border">
          {HARDWARE.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-3 text-sm"><dt className="min-w-0 truncate font-semibold text-foreground">{k}</dt><dd className="text-right text-muted-foreground">{v}</dd></div>
          ))}
        </dl>
      </Panel>
    </>
  );
}
