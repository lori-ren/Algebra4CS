import { memo, useMemo } from "react";
import katex from "katex";

interface MathProps {
  tex: string;
  block?: boolean;
}

// Cache rendered KaTeX strings across repeated inline symbols (e.g. G, H, a, b, Z_n) within a session.
const katexCache = new Map<string, string>();

function renderKatexCached(tex: string, block: boolean): string {
  const key = `${block ? "1" : "0"}:${tex}`;
  const cached = katexCache.get(key);
  if (cached !== undefined) return cached;

  let html: string;
  try {
    html = katex.renderToString(tex, {
      displayMode: block,
      throwOnError: false,
    });
  } catch {
    html = tex;
  }
  katexCache.set(key, html);
  return html;
}

export const MathTex = memo(function MathTex({ tex, block = false }: MathProps) {
  const html = useMemo(() => renderKatexCached(tex, block), [tex, block]);

  if (block) {
    return <div className="math-display-wrap" dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
});
