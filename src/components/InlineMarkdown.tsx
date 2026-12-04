import { Fragment, memo, useMemo, type ReactNode } from "react";
import { MathTex } from "./MathTex";

// Single-pass tokenizer for lightweight inline Markdown + KaTeX inside string props
// (block titles, Quiz text, LabBox headers/notes, CustomSelect labels, Ref popover titles).
// Precedence: inline code (`...`) > inline math ($...$) > bold (**...**) > plain text.
// Code and math spans are parsed atomically so inner `*` / `$` characters are never re-parsed.
const INLINE_TOKEN_RE = /(`[^`\n]+`|\$[^$\n]+?\$|\*\*[^*\n]+?\*\*)/g;

function parseInlineMarkdown(text: string): ReactNode[] {
  if (!text) return [];
  const parts = text.split(INLINE_TOKEN_RE);
  const nodes: ReactNode[] = [];

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part) continue;

    if (part.length >= 2 && part.startsWith("`") && part.endsWith("`")) {
      nodes.push(<code key={i}>{part.slice(1, -1)}</code>);
    } else if (part.length >= 2 && part.startsWith("$") && part.endsWith("$")) {
      nodes.push(<MathTex key={i} tex={part.slice(1, -1)} />);
    } else if (part.length >= 4 && part.startsWith("**") && part.endsWith("**")) {
      nodes.push(<strong key={i}>{parseInlineMarkdown(part.slice(2, -2))}</strong>);
    } else {
      nodes.push(<Fragment key={i}>{part}</Fragment>);
    }
  }

  return nodes;
}

interface InlineMarkdownProps {
  text: string;
  className?: string;
}

// Renders an inline Markdown string supporting `$math$`, `` `code` ``, and `**bold**` without
// wrapping paragraphs. When `className` is given, renders a single `<span className={className}>`
// container directly so callers do not need an extra wrapper span.
export const InlineMarkdown = memo(function InlineMarkdown({
  text,
  className,
}: InlineMarkdownProps) {
  const nodes = useMemo(() => parseInlineMarkdown(text), [text]);
  if (className) {
    return <span className={className}>{nodes}</span>;
  }
  return <>{nodes}</>;
});
