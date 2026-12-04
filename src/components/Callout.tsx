import type { ReactNode } from "react";
import "./Callout.scss";

export type CalloutType = "intuition" | "code-map" | "warning" | "theorem" | "pitfall";

interface CalloutProps {
  type?: CalloutType;
  title: string;
  children: ReactNode;
}

export function Callout({ type = "intuition", title, children }: CalloutProps) {
  return (
    <div className={`callout callout--${type}`}>
      <div className="callout-title">{title}</div>
      {children}
    </div>
  );
}
