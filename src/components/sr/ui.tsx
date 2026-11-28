import type { ReactNode } from "react";
import { AlertCircle, CloudOff, Loader2 } from "lucide-react";
import { usePrefs } from "@/hooks/use-prefs";
import { cn } from "@/lib/utils";

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
      <div className="min-w-0">
        <h1 className="truncate text-2xl font-bold text-foreground sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6", className)}>{children}</section>;
}

export function DemoBadge({ demo }: { demo: boolean }) {
  const { t } = usePrefs();
  return demo ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-soft px-2 py-0.5 text-[11px] font-semibold text-foreground">● {t("demo")}</span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">● {t("sensor")}</span>
  );
}

const tone = {
  coral: "bg-coral-soft text-coral",
  sky: "bg-sky-soft text-sky",
  amber: "bg-amber-soft text-amber",
  sage: "bg-secondary text-primary",
} as const;
export type Tone = keyof typeof tone;

export function MetricCard({ label, value, unit, icon, t: toneKey = "sage", hint }: { label: string; value: string; unit?: string; icon: ReactNode; t?: Tone; hint?: string | undefined }) {
  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-soft transition-transform duration-300 hover:-translate-y-0.5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <p className="min-w-0 truncate text-sm font-medium text-muted-foreground">{label}</p>
        <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-2xl", tone[toneKey])}>{icon}</span>
      </div>
      <p className="mt-4 font-display text-3xl font-bold tracking-tight text-foreground">
        {value}
        {unit && value !== "--" && <span className="ml-1 text-base font-medium text-muted-foreground">{unit}</span>}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function DataState({ isLoading, isError, notConfigured, empty }: { isLoading: boolean; isError: boolean; notConfigured: boolean; empty: boolean }) {
  const { t } = usePrefs();
  let content: ReactNode = null;
  if (notConfigured) content = <><CloudOff className="h-4 w-4 shrink-0" />{t("notConfigured")}</>;
  else if (isLoading) content = <><Loader2 className="h-4 w-4 shrink-0 animate-spin" />{t("loading")}</>;
  else if (isError) content = <><AlertCircle className="h-4 w-4 shrink-0 text-destructive" />{t("error")}</>;
  else if (empty) content = <><AlertCircle className="h-4 w-4 shrink-0" />{t("empty")}</>;
  if (!content) return null;
  return <div role="status" className="mb-6 flex items-center gap-2.5 rounded-2xl border border-border bg-muted px-4 py-3 text-sm text-muted-foreground">{content}</div>;
}

export function Heartbeat() {
  return (
    <svg viewBox="0 0 300 60" className="h-14 w-full" aria-hidden="true">
      <path d="M0 30h60l10-14 12 30 10-40 12 38 8-14h70l10-14 12 30 10-40 12 38 8-14h26" fill="none" className="stroke-coral motion-safe:animate-ecg" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
