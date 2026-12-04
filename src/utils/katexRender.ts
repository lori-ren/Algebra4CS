import katex from "katex";

// Session-level cache for repeated inline formulas (e.g. G, H, a, b, Z_n) shared by MathTex and Ref previews.
const katexCache = new Map<string, string>();

export function renderKatexCached(tex: string, block: boolean): string {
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
