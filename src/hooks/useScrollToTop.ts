import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export function useScrollToTop() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(search);
    if (params.has("ref")) return;
    window.scrollTo({ top: 0 });
  }, [pathname, search]);
}
