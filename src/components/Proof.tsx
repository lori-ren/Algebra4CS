import type { ReactNode } from "react";
import { useLazyDetails } from "@/hooks/useDisclosure";
import "./Proof.scss";

interface ProofProps {
  title?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function Proof({ title = "展开证明", defaultOpen = false, children }: ProofProps) {
  const { hasOpened, onToggle } = useLazyDetails(defaultOpen);

  return (
    <details className="proof" open={defaultOpen} onToggle={onToggle}>
      <summary>{title}</summary>
      {hasOpened && (
        <div className="proof-body">
          {children}
          <div className="qed">∎ Q.E.D.</div>
        </div>
      )}
    </details>
  );
}
