import type { ReactNode } from "react";
import { useLazyDetails } from "@/hooks/useDisclosure";
import "./Aside.scss";

export type AsideKind = "history" | "case";

interface AsideProps {
  kind?: AsideKind;
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

const KIND_LABELS: Record<AsideKind, string> = {
  history: "数学史",
  case: "现实案例",
};

// Collapsible optional reading block for math history and real-world / engineering case studies.
export function Aside({ kind = "case", title, defaultOpen = false, children }: AsideProps) {
  const { hasOpened, onToggle } = useLazyDetails(defaultOpen);

  return (
    <details className={`aside aside--${kind}`} open={defaultOpen} onToggle={onToggle}>
      <summary>
        <span className="aside-badge">{KIND_LABELS[kind]}</span>
        <span className="aside-title">{title}</span>
      </summary>
      {hasOpened && <div className="aside-body">{children}</div>}
    </details>
  );
}
