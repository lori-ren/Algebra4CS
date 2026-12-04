import { useCallback, useState, type SyntheticEvent } from "react";

export function useDisclosure(initial = false) {
  const [isOpen, setIsOpen] = useState(initial);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((v) => !v), []);
  return { isOpen, open, close, toggle };
}

// Tracks whether a native <details> element has ever been opened so heavy collapsed content can mount lazily.
export function useLazyDetails(defaultOpen = false) {
  const [hasOpened, setHasOpened] = useState(defaultOpen);
  const onToggle = useCallback((event: SyntheticEvent<HTMLDetailsElement>) => {
    if (event.currentTarget.open) {
      setHasOpened(true);
    }
  }, []);
  return { hasOpened, onToggle };
}
