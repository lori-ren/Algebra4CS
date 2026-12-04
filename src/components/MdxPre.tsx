import { isValidElement, type ReactNode } from "react";
import { CodeBlock } from "./CodeBlock";

export function MdxPre({ children }: { children?: ReactNode }) {
  if (isValidElement<{ className?: string; children?: string }>(children)) {
    const className = children.props.className || "";
    const match = /language-([\w-]+)/.exec(className);
    const lang = match ? match[1] : "text";
    const raw = typeof children.props.children === "string" ? children.props.children : "";
    return <CodeBlock code={raw} language={lang} />;
  }
  return <pre>{children}</pre>;
}
