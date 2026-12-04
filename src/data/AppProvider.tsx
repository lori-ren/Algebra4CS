import { useCallback, useEffect, type ReactNode } from "react";
import { AppContext, type Theme } from "@/data/appContext";
import { useLocalStorage } from "@/hooks/useLocalStorage";

const THEME_KEY = "algebra4cs_theme_v2";
const PROGRESS_KEY = "algebra4cs_completed_chapters_v2";

const serializeTheme = (value: Theme) => value;
const deserializeTheme = (raw: string): Theme => (raw === "dark" ? "dark" : "light");

const serializeSet = (value: Set<string>) => JSON.stringify([...value]);
const deserializeSet = (raw: string) => new Set<string>(JSON.parse(raw) as string[]);

function getPreferredTheme(): Theme {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useLocalStorage<Theme>(
    THEME_KEY,
    getPreferredTheme,
    serializeTheme,
    deserializeTheme
  );

  const [completed, setCompleted] = useLocalStorage<Set<string>>(
    PROGRESS_KEY,
    () => new Set<string>(),
    serializeSet,
    deserializeSet
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, [setTheme]);

  const toggleComplete = useCallback(
    (chapterId: string) => {
      setCompleted((prev) => {
        const next = new Set(prev);
        if (next.has(chapterId)) next.delete(chapterId);
        else next.add(chapterId);
        return next;
      });
    },
    [setCompleted]
  );

  return (
    <AppContext.Provider value={{ theme, toggleTheme, completed, toggleComplete }}>
      {children}
    </AppContext.Provider>
  );
}
