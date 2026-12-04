import { useCallback, useEffect, useState } from "react";

export function useClipboard(timeoutMs = 1600) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), timeoutMs);
    return () => window.clearTimeout(timer);
  }, [copied, timeoutMs]);

  const copy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      return true;
    } catch {
      return false;
    }
  }, []);

  return { copied, copy };
}
