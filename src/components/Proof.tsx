import type { ReactNode } from "react";
import { Callout } from "./Callout";

interface ProofProps {
  id?: string;
  title?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function Proof({ id, title = "展开完整推导", defaultOpen = false, children }: ProofProps) {
  return (
    <Callout
      id={id ? `ref-${id}` : undefined}
      type="intuition"
      tag="证明"
      title={title}
      collapsible
      defaultOpen={defaultOpen}
    >
      {children}
      <div className="qed">∎ Q.E.D.</div>
    </Callout>
  );
}
