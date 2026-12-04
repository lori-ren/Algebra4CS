import type { ReactNode } from "react";
import { Callout, type CalloutType } from "./Callout";

export type AsideKind = "history" | "case";

interface AsideProps {
  kind?: AsideKind;
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

const ASIDE_SPECS: Record<AsideKind, { label: string; calloutType: CalloutType }> = {
  history: { label: "数学史", calloutType: "warning" },
  case: { label: "现实案例", calloutType: "code-map" },
};

// Collapsible optional reading block for math history and real-world / engineering case studies.
export function Aside({ kind = "case", title, defaultOpen = false, children }: AsideProps) {
  const spec = ASIDE_SPECS[kind];
  return (
    <Callout
      type={spec.calloutType}
      tag={spec.label}
      title={title}
      collapsible
      defaultOpen={defaultOpen}
      muted
    >
      {children}
    </Callout>
  );
}
