import { Highlight, themes } from "prism-react-renderer";
import { useClipboard } from "@/hooks/useClipboard";
import { ensureExtraPrismLanguages } from "./prismLanguages";
import "./CodeBlock.scss";

ensureExtraPrismLanguages();

interface CodeBlockProps {
  code: string;
  language?: string;
  title?: string;
}

export function CodeBlock({ code, language = "typescript", title }: CodeBlockProps) {
  const { copied, copy } = useClipboard();
  const trimmed = code.replace(/\n$/, "");

  return (
    <div className="code-wrap">
      <div className="code-header">
        <span>{title || language.toUpperCase()}</span>
        <button type="button" className="code-copy-btn" onClick={() => copy(trimmed)}>
          {copied ? "已复制" : "复制"}
        </button>
      </div>
      <Highlight theme={themes.nightOwl} code={trimmed} language={language}>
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
