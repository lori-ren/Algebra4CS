import { createContext } from "react";

export type Theme = "light" | "dark";

export interface AppContextValue {
  theme: Theme;
  toggleTheme: () => void;
  completed: Set<string>;
  toggleComplete: (chapterId: string) => void;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
}

export const AppContext = createContext<AppContextValue | null>(null);
