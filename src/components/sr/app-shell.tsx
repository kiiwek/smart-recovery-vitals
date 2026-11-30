import { getClient, isSupabaseConfigured } from "@/lib/sensor";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Activity, BarChart3, Cpu, History, Info, LayoutDashboard, Menu, Moon, PanelLeftClose, PanelLeftOpen, Settings, Sun } from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { usePrefs } from "@/hooks/use-prefs";
import type { Key } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Logo, LogoMark } from "./logo";

const NAV = [
  { to: "/", key: "overview", icon: LayoutDashboard },
  { to: "/recovery", key: "recovery", icon: Activity },
  { to: "/history", key: "history", icon: History },
  { to: "/analytics", key: "analytics", icon: BarChart3 },
  { to: "/devices", key: "devices", icon: Cpu },
  { to: "/settings", key: "settings", icon: Settings },
  { to: "/about", key: "about", icon: Info },
] as const satisfies readonly { to: string; key: Key; icon: unknown }[];

function NavList({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { t } = usePrefs();
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map(({ to, key, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          onClick={onNavigate}
          activeOptions={{ exact: to === "/" }}
          title={collapsed ? t(key) : undefined}
          className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground", collapsed && "justify-center px-0")}
          activeProps={{ className: "bg-sidebar-accent text-foreground" }}
        >
          <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
          {!collapsed && <span className="truncate">{t(key)}</span>}
        </Link>
      ))}
    </nav>
  );
}

function Controls() {
  const { lang, setLang, dark, setDark } = usePrefs();
  return (
    <div className="flex items-center gap-1">
      <button onClick={() => setLang(lang === "vi" ? "en" : "vi")} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Language">
        {lang === "vi" ? "VI" : "EN"}
      </button>
      <button onClick={() => setDark(!dark)} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Theme">
        {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t, lang, deviceId, setDeviceId } = usePrefs();
  const qc = useQueryClient();
  const [authMessage, setAuthMessage] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-background">
      <aside className={cn("fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-sidebar-border bg-sidebar p-4 transition-[width] duration-300 lg:flex", collapsed ? "w-20" : "w-64")}>
        <div className={cn("mb-8 flex items-center", collapsed ? "justify-center" : "justify-between")}>
          {collapsed ? <LogoMark /> : <Logo />}
        </div>
        <NavList collapsed={collapsed} />
        <div className="mt-auto space-y-3">
          {!collapsed && <p className="px-3 text-xs leading-relaxed text-muted-foreground">{t("disclaimer")}</p>}
          <div className={cn("flex items-center", collapsed ? "flex-col gap-2" : "justify-between")}>
            <Controls />
            <button onClick={() => setCollapsed(!collapsed)} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Toggle sidebar">
              {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-background/85 px-4 py-3 backdrop-blur lg:hidden">
        <Logo />
        <div className="flex items-center gap-1">
          <Controls />
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-foreground hover:bg-muted" aria-label="Menu">
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 bg-sidebar p-5">
          <SheetTitle className="mb-6"><Logo /></SheetTitle>
          <NavList collapsed={false} onNavigate={() => setOpen(false)} />
          <p className="mt-8 text-xs leading-relaxed text-muted-foreground">{t("disclaimer")}</p>
        </SheetContent>
      </Sheet>

      <main className={cn("transition-[padding] duration-300", collapsed ? "lg:pl-20" : "lg:pl-64")}>
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10"><div className="mb-5 flex flex-wrap items-center gap-2"><span className="text-sm text-muted-foreground">{lang === "vi" ? "Nguồn đo" : "Data source"}</span>{["DEMO", "REAL"].map(id => <button key={id} aria-pressed={deviceId === id} onClick={() => setDeviceId(id)} className={cn("rounded-full border px-4 py-2 text-sm font-semibold", deviceId === id ? "bg-primary text-primary-foreground" : "bg-card text-foreground")}>{id === "DEMO" ? (lang === "vi" ? "Mô phỏng" : "Simulation") : (lang === "vi" ? "Thiết bị thật" : "Real device")}</button>)}</div>{deviceId === "REAL" && <form className="mb-5 flex flex-wrap items-center gap-2" onSubmit={async e => { e.preventDefault(); const f = new FormData(e.currentTarget); try { if (!isSupabaseConfigured()) throw new Error("Supabase not configured"); const { error } = await getClient().auth.signInWithPassword({email: String(f.get("email")), password: String(f.get("password"))}); if (error) throw error; setAuthMessage("OK"); await qc.invalidateQueries({queryKey:["sensor_data"]}); } catch (err) { setAuthMessage(err instanceof Error ? err.message : "Login failed"); } }}><input required name="email" type="email" placeholder="Email" className="rounded-xl border bg-card p-2"/><input required name="password" type="password" placeholder="Password" className="rounded-xl border bg-card p-2"/><button className="rounded-xl bg-primary p-2 text-primary-foreground" type="submit">{lang === "vi" ? "Đăng nhập" : "Sign in"}</button><button type="button" className="rounded-xl border p-2" onClick={async () => { if (isSupabaseConfigured()) await getClient().auth.signOut(); qc.removeQueries({queryKey:["sensor_data", "REAL"]}); setDeviceId("DEMO"); setAuthMessage(""); }}>{lang === "vi" ? "Đăng xuất" : "Sign out"}</button><span role="status" className="text-sm">{authMessage}</span></form>}{children}</div>
      </main>
    </div>
  );
}
