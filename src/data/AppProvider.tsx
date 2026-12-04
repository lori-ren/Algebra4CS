import { useCallback, useEffect, type ReactNode } from "react";
import { AppContext, type Theme } from "@/data/appContext";
import { useLocalStorage } from "@/hooks/useLocalStorage";

const THEME_KEY = "algebra4cs_theme_v2";
const PROGRESS_KEY = "algebra4cs_completed_chapters_v2";
const SIDEBAR_COLLAPSED_KEY = "algebra4cs_sidebar_collapsed_v1";

const serializeTheme = (value: Theme) => value;
const deserializeTheme = (raw: string): Theme => (raw === "dark" ? "dark" : "light");

const serializeSet = (value: Set<string>) => JSON.stringify([...value]);
const deserializeSet = (raw: string) => new Set<string>(JSON.parse(raw) as string[]);

const serializeBool = (value: boolean) => (value ? "1" : "0");
const deserializeBool = (raw: string) => raw === "1";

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

  const [sidebarCollapsed, setSidebarCollapsed] = useLocalStorage<boolean>(
    SIDEBAR_COLLAPSED_KEY,
    false,
    serializeBool,
    deserializeBool
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, [setTheme]);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, [setSidebarCollapsed]);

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
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        completed,
        toggleComplete,
        sidebarCollapsed,
        toggleSidebar,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
