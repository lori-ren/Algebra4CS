import type { ReactNode } from "react";
import "./Proof.scss";

interface ProofProps {
  title?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function Proof({ title = "展开证明", defaultOpen = false, children }: ProofProps) {
  return (
    <details className="proof" open={defaultOpen}>
      <summary>{title}</summary>
      <div className="proof-body">
        {children}
        <div className="qed">∎ Q.E.D.</div>
      </div>
    </details>
  );
}
