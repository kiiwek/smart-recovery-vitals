import { createFileRoute } from "@tanstack/react-router";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { PageHeader, Panel } from "@/components/sr/ui";
import { usePrefs } from "@/hooks/use-prefs";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/settings")({
  head: () => pageHead("Cài đặt", "Ngôn ngữ, giao diện và cấu hình cảm biến (chờ tích hợp)."),
  component: SettingsPage,
});

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4"><p className="min-w-0 text-sm font-medium text-foreground">{label}</p>{children}</div>;
}

function SettingsPage() {
  const { t, lang, setLang, dark, setDark } = usePrefs();
  return (
    <>
      <PageHeader title={t("settings")} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="text-base font-semibold text-foreground">{t("appearance")}</h2>
          <div className="divide-y divide-border">
            <Row label={t("language")}>
              <Select value={lang} onValueChange={(v) => setLang(v === "en" ? "en" : "vi")}>
                <SelectTrigger className="w-36" aria-label={t("language")}><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="vi">Tiếng Việt</SelectItem><SelectItem value="en">English</SelectItem></SelectContent>
              </Select>
            </Row>
            <Row label={t("dark")}><Switch checked={dark} onCheckedChange={setDark} aria-label={t("dark")} /></Row>
          </div>
        </Panel>
        <Panel>
          <div className="flex items-center gap-2"><h2 className="text-base font-semibold text-foreground">{t("hardware")}</h2><span className="rounded-full bg-amber-soft px-2 py-0.5 text-[11px] font-semibold text-foreground">{t("pending")}</span></div>
          <p className="mt-1 text-xs text-muted-foreground">{t("pendingNote")}</p>
          <fieldset disabled className="divide-y divide-border opacity-60">
            <Row label={`${t("samplingInterval")} (ms)`}><Input className="w-28" placeholder="--" /></Row>
            <Row label={`${t("bleInterval")} (ms)`}><Input className="w-28" placeholder="--" /></Row>
            <Row label={t("mode")}><Input className="w-28" placeholder="--" /></Row>
            <Row label={t("filtering")}><Switch disabled /></Row>
          </fieldset>
        </Panel>
      </div>
    </>
  );
}
