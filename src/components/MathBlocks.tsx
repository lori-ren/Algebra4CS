import type { ReactNode } from "react";
import { Callout, type CalloutType } from "./Callout";

export interface MathBlockProps {
  id?: string;
  num?: string;
  title?: string;
  children: ReactNode;
}

interface BlockSpec {
  kind: string;
  icon: string;
  calloutType: CalloutType;
  slug: string;
}

function formatBlockTitle(spec: BlockSpec, num?: string, title?: string): string {
  const head = num ? `${spec.icon} ${spec.kind} ${num}` : `${spec.icon} ${spec.kind}`;
  if (!title) return head;
  if (spec.kind === "例") return `${head}：${title}`;
  return `${head}（${title}）`;
}

function resolveBlockAnchor(spec: BlockSpec, id?: string, num?: string): string | undefined {
  if (id) return `ref-${id}`;
  if (num) return `ref-${spec.slug}-${num.replace(/\./g, "-")}`;
  return undefined;
}

function createMathBlock(spec: BlockSpec) {
  return function MathBlock({ id, num, title, children }: MathBlockProps) {
    return (
      <Callout
        id={resolveBlockAnchor(spec, id, num)}
        type={spec.calloutType}
        title={formatBlockTitle(spec, num, title)}
      >
        {children}
      </Callout>
    );
  };
}

// Self-registering semantic math block components indexed at build time for <Ref id="..." />.
export const Definition = createMathBlock({
  kind: "定义",
  icon: "📐",
  calloutType: "theorem",
  slug: "def",
});

export const Theorem = createMathBlock({
  kind: "定理",
  icon: "📜",
  calloutType: "theorem",
  slug: "thm",
});

export const Proposition = createMathBlock({
  kind: "命题",
  icon: "📜",
  calloutType: "theorem",
  slug: "prop",
});

export const Lemma = createMathBlock({
  kind: "引理",
  icon: "📜",
  calloutType: "theorem",
  slug: "lem",
});

export const Corollary = createMathBlock({
  kind: "推论",
  icon: "📜",
  calloutType: "theorem",
  slug: "cor",
});

export const Example = createMathBlock({
  kind: "例",
  icon: "🔎",
  calloutType: "intuition",
  slug: "ex",
});
