import { useMemo } from "react";
import katex from "katex";

interface MathProps {
  tex: string;
  block?: boolean;
}

export function MathTex({ tex, block = false }: MathProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode: block,
        throwOnError: false,
      });
    } catch {
      return tex;
    }
  }, [tex, block]);

  if (block) {
    return <div className="katex-display" dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}
