import type { ReactNode } from "react";
import { useLazyDetails } from "@/hooks/useDisclosure";
import "./Callout.scss";

export type CalloutType = "intuition" | "code-map" | "warning" | "theorem" | "pitfall";

interface CalloutProps {
  id?: string;
  type?: CalloutType;
  tag?: ReactNode;
  title?: ReactNode;
  collapsible?: boolean;
  defaultOpen?: boolean;
  muted?: boolean;
  children: ReactNode;
}

// Unified pedagogical block foundation: renders either a static callout card (theorem, definition,
// example, warning, code-map) or a lazy collapsible disclosure (Proof, Aside) with consistent
// `[tag] + title` header styling.
export function Callout({
  id,
  type = "intuition",
  tag,
  title,
  collapsible = false,
  defaultOpen = false,
  muted = false,
  children,
}: CalloutProps) {
  const { hasOpened, onToggle } = useLazyDetails(defaultOpen);

  if (collapsible) {
    return (
      <details
        id={id}
        className={`callout callout--${type} callout--collapsible${muted ? " callout--muted" : ""}`}
        open={defaultOpen}
        onToggle={onToggle}
      >
        <summary className="callout-summary">
          {tag && <span className="callout-tag">{tag}</span>}
          {title && <span className="callout-title-text">{title}</span>}
        </summary>
        {hasOpened && <div className="callout-body">{children}</div>}
      </details>
    );
  }

  return (
    <div id={id} className={`callout callout--${type}`}>
      {(tag || title) && (
        <div className="callout-header">
          {tag && <span className="callout-tag">{tag}</span>}
          {title && <span className="callout-title-text">{title}</span>}
        </div>
      )}
      {children}
    </div>
  );
}
