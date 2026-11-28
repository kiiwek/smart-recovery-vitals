import { createFileRoute } from "@tanstack/react-router";
import { Architecture, HARDWARE } from "@/components/sr/architecture";
import { LogoMark } from "@/components/sr/logo";
import { PageHeader, Panel } from "@/components/sr/ui";
import { usePrefs } from "@/hooks/use-prefs";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/about")({
  head: () => pageHead("Về dự án", "Smart Recovery – đồ án môn Giao tiếp máy tính và thu thập dữ liệu, ĐH Khoa học Tự nhiên, ĐHQG-HCM."),
  component: About,
});

function About() {
  const { t, lang } = usePrefs();
  const vi = lang === "vi";
  const goals = vi
    ? ["Thu thập nhịp tim, SpO₂ (MAX30102) và nhiệt độ da (MAX6675) bằng EFR32xG21.", "Truyền dữ liệu qua UART tới ứng dụng PC và qua BLE tới điện thoại.", "Lưu trữ trên Supabase và trực quan hóa quá trình phục hồi trên web.", "Tính HRR60/HRR120 phục vụ mục đích học tập."]
    : ["Acquire heart rate, SpO₂ (MAX30102) and skin temperature (MAX6675) with the EFR32xG21.", "Stream data over UART to a PC app and over BLE to a smartphone.", "Store data in Supabase and visualise recovery on the web.", "Compute HRR60/HRR120 for educational purposes."];
  return (
    <>
      <PageHeader title={t("about")} />
      <Panel className="bg-primary text-primary-foreground">
        <LogoMark className="h-10 w-10" />
        <h2 className="mt-5 max-w-3xl text-xl font-bold leading-snug sm:text-2xl">Smart Recovery – Hệ thống giám sát quá trình phục hồi nhịp tim và nhiệt độ da sau vận động sử dụng BLE</h2>
        <p className="mt-3 text-sm opacity-80">University of Science, VNU-HCM · Giao tiếp máy tính và thu thập dữ liệu</p>
        <p className="mt-6 font-display text-lg italic opacity-90">“{t("tagline")}”</p>
      </Panel>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel><h2 className="mb-3 text-base font-semibold text-foreground">{t("objectives")}</h2><ul className="list-disc space-y-2 pl-5 text-sm text-foreground">{goals.map((g) => <li key={g}>{g}</li>)}</ul></Panel>
        <Panel><h2 className="mb-3 text-base font-semibold text-foreground">{t("hardware")}</h2><ul className="space-y-2 text-sm">{HARDWARE.map(([k, v]) => <li key={k}><span className="font-semibold text-foreground">{k}</span> <span className="text-muted-foreground">— {v}</span></li>)}</ul></Panel>
      </div>
      <Panel className="mt-4"><h2 className="mb-4 text-base font-semibold text-foreground">{t("architecture")}</h2><Architecture /></Panel>
      <Panel className="mt-4">
        <h2 className="mb-3 text-base font-semibold text-foreground">{t("team")}</h2>
        <p className="text-sm text-muted-foreground">{vi ? "Danh sách thành viên sẽ được cập nhật." : "Team member list coming soon."}</p>
      </Panel>
      <p className="mt-6 text-center text-xs text-muted-foreground">{t("disclaimer")}</p>
    </>
  );
}
