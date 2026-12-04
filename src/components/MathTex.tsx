import { memo, useMemo } from "react";
import { renderKatexCached } from "@/utils/katexRender";

interface MathProps {
  tex: string;
  block?: boolean;
  display?: boolean;
}

export const MathTex = memo(function MathTex({ tex, block = false, display = false }: MathProps) {
  const isBlock = block || display;
  const html = useMemo(() => renderKatexCached(tex, isBlock), [tex, isBlock]);

  if (isBlock) {
    return <div className="math-display-wrap" dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
});
