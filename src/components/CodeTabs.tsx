import { Children, isValidElement, useState, type ReactNode } from "react";
import { Highlight, themes } from "prism-react-renderer";
import { useClipboard } from "@/hooks/useClipboard";
import { stripInlineMarkdown } from "@/utils/inlineMarkdown";
import { InlineMarkdown } from "./InlineMarkdown";
import { ensureExtraPrismLanguages } from "./prismLanguages";
import "./CodeBlock.scss";

ensureExtraPrismLanguages();

export interface CodeTabItem {
  label: string;
  language: string;
  code: string;
  note?: string;
}

export interface CodeTabProps {
  label: string;
  language?: string;
  note?: string;
  children?: ReactNode;
}

// Declarative wrapper for fenced code blocks inside <CodeTabs> (preserves exact Markdown indentation).
export function CodeTab({ children }: CodeTabProps) {
  return <>{children}</>;
}

interface CodeTabsProps {
  title?: string;
  children: ReactNode;
}

function extractFencedCode(node: ReactNode): { code: string; language: string } | null {
  const flat = Children.toArray(node);
  for (const child of flat) {
    if (!isValidElement<{ className?: string; children?: ReactNode }>(child)) continue;
    const inner = child.props.children;
    if (typeof inner === "string") {
      const match = /language-([\w-]+)/.exec(child.props.className || "");
      return { code: inner, language: match ? match[1] : "text" };
    }
    const nested = extractFencedCode(inner);
    if (nested) return nested;
  }
  return null;
}

function extractTabsFromChildren(children: ReactNode): CodeTabItem[] {
  const result: CodeTabItem[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement<CodeTabProps>(child)) return;
    if (typeof child.props.label !== "string") return;
    const extracted = extractFencedCode(child.props.children);
    if (!extracted) return;
    result.push({
      label: child.props.label,
      language: child.props.language || extracted.language,
      code: extracted.code,
      note: child.props.note,
    });
  });
  return result;
}

// Multi-language tabbed code showcase (e.g., TypeScript / C++ / Haskell) for concrete engineering & algorithm examples.
export function CodeTabs({ title, children }: CodeTabsProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const { copied, copy } = useClipboard();

  const resolvedTabs = extractTabsFromChildren(children);
  if (resolvedTabs.length === 0) return null;

  const safeIdx = activeIdx < resolvedTabs.length ? activeIdx : 0;
  const current = resolvedTabs[safeIdx];
  const trimmed = current.code.replace(/^\n/, "").replace(/\n$/, "");

  return (
    <div className="code-wrap code-tabs">
      <div className="code-header code-tabs-header">
        <div className="code-tabs-left">
          {title && <InlineMarkdown className="code-tabs-title" text={title} />}
          <div
            className="code-tab-list"
            role="tablist"
            aria-label={title ? stripInlineMarkdown(title) : "代码语言切换"}
          >
            {resolvedTabs.map((tab, idx) => (
              <button
                key={`${tab.label}-${idx}`}
                type="button"
                role="tab"
                aria-selected={idx === safeIdx}
                className={`code-tab-btn ${idx === safeIdx ? "is-active" : ""}`}
                onClick={() => setActiveIdx(idx)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <button type="button" className="code-copy-btn" onClick={() => copy(trimmed)}>
          {copied ? "已复制" : "复制"}
        </button>
      </div>

      {current.note && (
        <div className="code-tab-note">
          <InlineMarkdown text={current.note} />
        </div>
      )}

      <Highlight theme={themes.nightOwl} code={trimmed} language={current.language}>
        {({ className, tokens, getLineProps, getTokenProps }) => (
          <pre className={`${className} code-pre`}>
            <code>
              {tokens.map((line, i) => (
                <div key={i} {...getLineProps({ line })}>
                  {line.map((token, key) => (
                    <span key={key} {...getTokenProps({ token })} />
                  ))}
                </div>
              ))}
            </code>
          </pre>
        )}
      </Highlight>
    </div>
  );
}
