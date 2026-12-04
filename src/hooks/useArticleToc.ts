import { useEffect, useState, type RefObject } from "react";

export interface TocHeading {
  id: string;
  text: string;
  level: number;
}

export function useArticleToc(articleRef: RefObject<HTMLElement | null>, depKey: string) {
  const [headings, setHeadings] = useState<TocHeading[]>([]);

  useEffect(() => {
    const el = articleRef.current;
    if (!el) return;

    const collect = () => {
      const nodes = el.querySelectorAll("h2[id], h3[id]");
      const list: TocHeading[] = [];
      nodes.forEach((node) => {
        const text = node.textContent?.trim();
        if (text && node.id) {
          list.push({ id: node.id, text, level: node.tagName === "H2" ? 2 : 3 });
        }
      });
      setHeadings(list);
    };

    collect();
    const observer = new MutationObserver(collect);
    observer.observe(el, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [articleRef, depKey]);

  return headings;
}
