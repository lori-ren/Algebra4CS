import { Fragment, memo, useMemo } from "react";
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

// Renders inline Chinese/English prose containing `$...$` math segments via KaTeX.
// Useful for dynamic data strings (e.g. lab analysis summaries, quiz options) without verbose JSX fragments.
export const MathText = memo(function MathText({ text }: { text: string }) {
  const parts = useMemo(() => text.split(/(\$[^$\n]+?\$)/g), [text]);

  return (
    <>
      {parts.map((part, idx) =>
        part.length >= 2 && part.startsWith("$") && part.endsWith("$") ? (
          <MathTex key={idx} tex={part.slice(1, -1)} />
        ) : (
          <Fragment key={idx}>{part}</Fragment>
        )
      )}
    </>
  );
});
