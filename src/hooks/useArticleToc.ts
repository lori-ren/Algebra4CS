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
        if (!node.id) return;
        // Clone and strip KaTeX's hidden MathML tree so TOC labels stay concise and readable.
        const clone = node.cloneNode(true) as HTMLElement;
        clone.querySelectorAll(".katex-mathml").forEach((m) => m.remove());
        const text = clone.textContent?.replace(/\s+/g, " ").trim();
        if (text) {
          list.push({ id: node.id, text, level: node.tagName === "H2" ? 2 : 3 });
        }
      });
      setHeadings((prev) => {
        if (
          prev.length === list.length &&
          prev.every(
            (item, idx) =>
              item.id === list[idx].id &&
              item.text === list[idx].text &&
              item.level === list[idx].level
          )
        ) {
          return prev;
        }
        return list;
      });
    };

    collect();
    const observer = new MutationObserver(collect);
    observer.observe(el, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [articleRef, depKey]);

  return headings;
}
