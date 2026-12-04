import type { ReactNode } from "react";
import { useLazyDetails } from "@/hooks/useDisclosure";
import "./Proof.scss";

interface ProofProps {
  id?: string;
  title?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function Proof({ id, title = "展开证明", defaultOpen = false, children }: ProofProps) {
  const { hasOpened, onToggle } = useLazyDetails(defaultOpen);

  return (
    <details
      id={id ? `ref-${id}` : undefined}
      className="proof"
      open={defaultOpen}
      onToggle={onToggle}
    >
      <summary>
        <span className="proof-badge">证明</span>
        <span className="proof-title">{title}</span>
      </summary>
      {hasOpened && (
        <div className="proof-body">
          {children}
          <div className="qed">∎ Q.E.D.</div>
        </div>
      )}
    </details>
  );
}
