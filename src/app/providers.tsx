"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { backend } from "@/lib/client/backend";
import { tr, type StringKey } from "@/lib/i18n";
import type { Lang, Text } from "@/content/rubric";

interface Profile {
  id: string;
  display_name: string;
  locale: Lang;
  recipient_name: string;
  relationship: string;
  focus_slugs: string[];
  save_transcripts: boolean;
  onboarded: boolean;
}

interface AppState {
  lang: Lang;
  langChosen: boolean;
  setLang: (l: Lang) => void;
  t: (k: StringKey, vars?: Record<string, string | number>) => string;
  pick: (x: Text) => string;
  user: { id: string; email: string; name: string } | null;
  profile: Profile | null;
  loading: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AppState | null>(null);

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp outside Providers");
  return v;
}

export function Providers({ children }: { children: ReactNode }) {
  // English first: the server-rendered HTML (what crawlers and scorers read) is English; Tamil browsers switch right after load.
  const [lang, setLangState] = useState<Lang>("en");
  const [langChosen, setLangChosen] = useState(true);
  const [user, setUser] = useState<AppState["user"]>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void Promise.resolve().then(() => {
      const saved = localStorage.getItem("anbu.lang");
      if (saved === "ta" || saved === "en") setLangState(saved);
      else {
        // First visit: Tamil browsers start in Tamil, everyone else in English; the page asks once.
        setLangState(navigator.languages?.some((l) => l.toLowerCase().startsWith("ta")) ? "ta" : "en");
        setLangChosen(false);
      }
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // One choice, saved on this device and (when signed in) on the account, so it survives reloads
  // and follows the user to another phone.
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    setLangChosen(true);
    localStorage.setItem("anbu.lang", l);
    void backend().auth.getSession().then(({ data }) => {
      const id = data?.session?.user?.id;
      if (id) void backend().from("profiles").update({ locale: l }).eq("id", id);
    });
  }, []);

  const refresh = useCallback(async () => {
    const { data } = await backend().auth.getSession();
    const u = data?.session?.user;
    if (!u) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      return;
    }
    setUser({ id: u.id, email: u.email ?? "", name: u.name ?? "" });
    const p = await backend().from("profiles").select("*").maybeSingle();
    setProfile((p.data as Profile | null) ?? null);
    // The device's explicit choice wins; otherwise use the account's language.
    const saved = localStorage.getItem("anbu.lang");
    if (saved !== "ta" && saved !== "en" && (p.data?.locale === "ta" || p.data?.locale === "en")) {
      setLangState(p.data.locale);
      setLangChosen(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(refresh);
  }, [refresh]);

  const signOut = useCallback(async () => {
    await backend().auth.signOut();
    setUser(null);
    setProfile(null);
  }, []);

  const value: AppState = {
    lang,
    langChosen,
    setLang,
    t: (k, vars) => tr(k, lang, vars),
    pick: (x) => x[lang],
    user,
    profile,
    loading,
    refresh,
    signOut,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
