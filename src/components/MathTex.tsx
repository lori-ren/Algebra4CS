import { memo, useMemo } from "react";
import { renderKatexCached } from "@/utils/katexRender";

interface MathProps {
  tex: string;
  block?: boolean;
}

export const MathTex = memo(function MathTex({ tex, block = false }: MathProps) {
  const html = useMemo(() => renderKatexCached(tex, block), [tex, block]);

  if (block) {
    return <div className="math-display-wrap" dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
});
