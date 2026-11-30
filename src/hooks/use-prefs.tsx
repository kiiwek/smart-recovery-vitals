import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { translate, type Key, type Lang } from "@/lib/i18n";

type Prefs = { deviceId: string; setDeviceId: (id: string) => void; lang: Lang; setLang: (l: Lang) => void; dark: boolean; setDark: (d: boolean) => void; t: (k: Key) => string };
const Ctx = createContext<Prefs | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [deviceId, setDeviceId] = useState("DEMO");
  const [lang, setLangState] = useState<Lang>("vi");
  const [dark, setDarkState] = useState(false);
  useEffect(() => {
    if (localStorage.getItem("sr-lang") === "en") setLangState("en");
    if (localStorage.getItem("sr-dark") === "1") setDarkState(true);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.lang = lang;
  }, [dark, lang]);
  const setLang = useCallback((l: Lang) => { setLangState(l); localStorage.setItem("sr-lang", l); }, []);
  const setDark = useCallback((d: boolean) => { setDarkState(d); localStorage.setItem("sr-dark", d ? "1" : "0"); }, []);
  const t = useCallback((k: Key) => translate(lang, k), [lang]);
  return <Ctx.Provider value={{ deviceId, setDeviceId, lang, setLang, dark, setDark, t }}>{children}</Ctx.Provider>;
}
export function usePrefs() {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePrefs outside PrefsProvider");
  return v;
}
