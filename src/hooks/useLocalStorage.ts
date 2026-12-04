import { useCallback, useState } from "react";

export function useLocalStorage<T>(
  key: string,
  initialValue: T | (() => T),
  serialize: (value: T) => string = JSON.stringify,
  deserialize: (raw: string) => T = JSON.parse
) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) {
        return deserialize(raw);
      }
    } catch {
      /* Ignore storage read/parse failures and fall back to initial value */
    }
    return typeof initialValue === "function" ? (initialValue as () => T)() : initialValue;
  });

  const setStoredValue = useCallback(
    (updater: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const next = typeof updater === "function" ? (updater as (p: T) => T)(prev) : updater;
        try {
          localStorage.setItem(key, serialize(next));
        } catch {
          /* Ignore storage quota errors */
        }
        return next;
      });
    },
    [key, serialize]
  );

  return [value, setStoredValue] as const;
}
