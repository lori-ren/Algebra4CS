import type { ReactNode } from "react";
import { Callout, type CalloutType } from "./Callout";

export interface MathBlockProps {
  id?: string;
  num?: string;
  title?: ReactNode;
  children: ReactNode;
}

interface BlockSpec {
  label: string;
  calloutType: CalloutType;
}

function createMathBlock(spec: BlockSpec) {
  return function MathBlock({ id, num, title, children }: MathBlockProps) {
    return (
      <Callout
        id={id ? `ref-${id}` : undefined}
        type={spec.calloutType}
        tag={num ? `${spec.label} ${num}` : spec.label}
        title={title}
      >
        {children}
      </Callout>
    );
  };
}

// Self-registering semantic math block components indexed at build time for <Ref id="..." />.
export const Axiom = createMathBlock({
  label: "公理",
  calloutType: "theorem",
});

export const Definition = createMathBlock({
  label: "定义",
  calloutType: "theorem",
});

export const Theorem = createMathBlock({
  label: "定理",
  calloutType: "theorem",
});

export const Proposition = createMathBlock({
  label: "命题",
  calloutType: "theorem",
});

export const Lemma = createMathBlock({
  label: "引理",
  calloutType: "theorem",
});

export const Corollary = createMathBlock({
  label: "推论",
  calloutType: "theorem",
});

export const Example = createMathBlock({
  label: "例",
  calloutType: "intuition",
});
