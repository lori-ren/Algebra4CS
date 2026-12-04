import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const HIGHLIGHT_CLASS = "ref-target-highlight";

export function scrollToRefAnchor(anchorId: string): boolean {
  const target = document.getElementById(anchorId);
  if (!target) return false;

  // Auto-open collapsible <details> targets (e.g. <Proof id="...">) or ancestors before scrolling.
  if (target instanceof HTMLDetailsElement && !target.open) {
    target.open = true;
  } else {
    const ancestorDetails = target.closest("details");
    if (ancestorDetails && !ancestorDetails.open) {
      ancestorDetails.open = true;
    }
  }

  target.scrollIntoView({ behavior: "smooth", block: "center" });
  target.classList.remove(HIGHLIGHT_CLASS);
  // Trigger reflow so repeated jumps to the same anchor replay the pulse animation.
  void target.offsetWidth;
  target.classList.add(HIGHLIGHT_CLASS);

  window.setTimeout(() => {
    target.classList.remove(HIGHLIGHT_CLASS);
  }, 1900);
  return true;
}

// Watches `?ref=<anchorId>` after cross-chapter navigation and scrolls once the lazy MDX chunk mounts.
export function useRefAnchorScroll() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(search);
    const anchorId = params.get("ref");
    if (!anchorId) return;

    if (scrollToRefAnchor(anchorId)) return;

    const observer = new MutationObserver(() => {
      if (scrollToRefAnchor(anchorId)) {
        observer.disconnect();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    const timeout = window.setTimeout(() => observer.disconnect(), 5000);
    return () => {
      observer.disconnect();
      window.clearTimeout(timeout);
    };
  }, [pathname, search]);
}
