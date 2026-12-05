import { useMemo, useState } from "react";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import "./FpLabs.scss";

type AlgebraId = "eval" | "pretty" | "depth" | "nodeCount" | "simplify";

interface AstNode {
  id: string;
  kind: "Lit" | "Add" | "Mul";
  label: string;
  value?: number;
  left?: AstNode;
  right?: AstNode;
}

interface PresetExpr {
  id: string;
  label: string;
  root: AstNode;
}

const PRESET_EXPRS: PresetExpr[] = [
  {
    id: "arith-1",
    label: "(2 + 3) * (4 + 1)",
    root: {
      id: "n0",
      kind: "Mul",
      label: "Mul",
      left: {
        id: "n1",
        kind: "Add",
        label: "Add",
        left: { id: "n3", kind: "Lit", label: "Lit 2", value: 2 },
        right: { id: "n4", kind: "Lit", label: "Lit 3", value: 3 },
      },
      right: {
        id: "n2",
        kind: "Add",
        label: "Add",
        left: { id: "n5", kind: "Lit", label: "Lit 4", value: 4 },
        right: { id: "n6", kind: "Lit", label: "Lit 1", value: 1 },
      },
    },
  },
  {
    id: "arith-zero",
    label: "(0 + 5) * (1 * 7)（化简演示）",
    root: {
      id: "n0",
      kind: "Mul",
      label: "Mul",
      left: {
        id: "n1",
        kind: "Add",
        label: "Add",
        left: { id: "n3", kind: "Lit", label: "Lit 0", value: 0 },
        right: { id: "n4", kind: "Lit", label: "Lit 5", value: 5 },
      },
      right: {
        id: "n2",
        kind: "Mul",
        label: "Mul",
        left: { id: "n5", kind: "Lit", label: "Lit 1", value: 1 },
        right: { id: "n6", kind: "Lit", label: "Lit 7", value: 7 },
      },
    },
  },
  {
    id: "arith-skew",
    label: "((3 * 0) + 6) + 2",
    root: {
      id: "n0",
      kind: "Add",
      label: "Add",
      left: {
        id: "n1",
        kind: "Add",
        label: "Add",
        left: {
          id: "n3",
          kind: "Mul",
          label: "Mul",
          left: { id: "n5", kind: "Lit", label: "Lit 3", value: 3 },
          right: { id: "n6", kind: "Lit", label: "Lit 0", value: 0 },
        },
        right: { id: "n4", kind: "Lit", label: "Lit 6", value: 6 },
      },
      right: { id: "n2", kind: "Lit", label: "Lit 2", value: 2 },
    },
  },
];

interface AlgebraSpec {
  id: AlgebraId;
  label: string;
  carrierTex: string;
  ruleDesc: string;
  evalLeaf: (v: number) => string;
  evalAdd: (l: string, r: string) => string;
  evalMul: (l: string, r: string) => string;
}

const ALGEBRAS: AlgebraSpec[] = [
  {
    id: "eval",
    label: "整数求值 evalAlg",
    carrierTex: "\\alpha : \\mathrm{ExprF}\\,\\mathbb{Z} \\to \\mathbb{Z}",
    ruleDesc: "Lit n ↦ n；Add x y ↦ x + y；Mul x y ↦ x · y",
    evalLeaf: (v) => String(v),
    evalAdd: (l, r) => String(Number(l) + Number(r)),
    evalMul: (l, r) => String(Number(l) * Number(r)),
  },
  {
    id: "pretty",
    label: "表达式打印 prettyAlg",
    carrierTex: "\\alpha : \\mathrm{ExprF}\\,\\mathrm{String} \\to \\mathrm{String}",
    ruleDesc: "Lit n ↦ show n；Add x y ↦ (x + y)；Mul x y ↦ (x * y)",
    evalLeaf: (v) => String(v),
    evalAdd: (l, r) => `(${l} + ${r})`,
    evalMul: (l, r) => `(${l} * ${r})`,
  },
  {
    id: "depth",
    label: "树高 depthAlg",
    carrierTex: "\\alpha : \\mathrm{ExprF}\\,\\mathbb{N} \\to \\mathbb{N}",
    ruleDesc: "Lit _ ↦ 1；Add l r / Mul l r ↦ 1 + max(l, r)",
    evalLeaf: () => "1",
    evalAdd: (l, r) => String(1 + Math.max(Number(l), Number(r))),
    evalMul: (l, r) => String(1 + Math.max(Number(l), Number(r))),
  },
  {
    id: "nodeCount",
    label: "节点数 sizeAlg",
    carrierTex: "\\alpha : \\mathrm{ExprF}\\,\\mathbb{N} \\to \\mathbb{N}",
    ruleDesc: "Lit _ ↦ 1；Add l r / Mul l r ↦ 1 + l + r",
    evalLeaf: () => "1",
    evalAdd: (l, r) => String(1 + Number(l) + Number(r)),
    evalMul: (l, r) => String(1 + Number(l) + Number(r)),
  },
  {
    id: "simplify",
    label: "代数化简 simplifyAlg",
    carrierTex: "\\alpha : \\mathrm{ExprF}\\,\\mathrm{Expr} \\to \\mathrm{Expr}",
    ruleDesc:
      "消去 0 + x = x、1 * x = x、0 * x = 0，其余保留节点结构（画板以表达式文本展示化简后的 AST）",
    evalLeaf: (v) => String(v),
    evalAdd: (l, r) => (l === "0" ? r : r === "0" ? l : `(${l} + ${r})`),
    evalMul: (l, r) =>
      l === "0" || r === "0" ? "0" : l === "1" ? r : r === "1" ? l : `(${l} * ${r})`,
  },
];

interface PlacedNode {
  node: AstNode;
  x: number;
  y: number;
  parentId: string | null;
  postOrderIndex: number;
  result: string;
  formulaNote: string;
}

function layoutAndFold(
  root: AstNode,
  alg: AlgebraSpec
): {
  placed: PlacedNode[];
  edges: Array<{ from: PlacedNode; to: PlacedNode }>;
  width: number;
  height: number;
} {
  const results = new Map<string, { val: string; note: string; order: number }>();
  let orderCounter = 0;

  function foldPostOrder(n: AstNode): string {
    if (n.kind === "Lit") {
      const val = alg.evalLeaf(n.value ?? 0);
      results.set(n.id, {
        val,
        note: `α(Lit ${n.value ?? 0}) = ${val}`,
        order: orderCounter++,
      });
      return val;
    }
    const lv = foldPostOrder(n.left!);
    const rv = foldPostOrder(n.right!);
    const val = n.kind === "Add" ? alg.evalAdd(lv, rv) : alg.evalMul(lv, rv);
    results.set(n.id, {
      val,
      note: `α(${n.kind}(${lv}, ${rv})) = ${val}`,
      order: orderCounter++,
    });
    return val;
  }

  foldPostOrder(root);

  // Assign x-coordinates by uniform leaf slot spacing so even skewed trees never overlap
  const leafSlotGap = 136;
  const sidePad = 76;
  let nextLeafSlot = 0;
  let maxDepth = 0;
  const placed: PlacedNode[] = [];

  function place(n: AstNode, depth: number, parentId: string | null): number {
    maxDepth = Math.max(maxDepth, depth);
    const y = 40 + depth * 74;
    const info = results.get(n.id)!;
    let x: number;
    if (n.left && n.right) {
      const lx = place(n.left, depth + 1, n.id);
      const rx = place(n.right, depth + 1, n.id);
      x = (lx + rx) / 2;
    } else {
      x = sidePad + nextLeafSlot * leafSlotGap;
      nextLeafSlot += 1;
    }
    placed.push({
      node: n,
      x,
      y,
      parentId,
      postOrderIndex: info.order,
      result: info.val,
      formulaNote: info.note,
    });
    return x;
  }

  place(root, 0, null);
  const byId = new Map(placed.map((p) => [p.node.id, p]));
  const edges = placed
    .filter((p) => p.parentId !== null)
    .map((p) => ({ from: byId.get(p.parentId!)!, to: p }));

  const width = Math.max(520, sidePad * 2 + Math.max(0, nextLeafSlot - 1) * leafSlotGap);
  return { placed, edges, width, height: 80 + maxDepth * 74 };
}

export function FAlgebraTreeLab() {
  const [exprId, setExprId] = useState<string>("arith-1");
  const [algId, setAlgId] = useState<AlgebraId>("eval");
  const [stepLimit, setStepLimit] = useState<number>(7);

  const expr = useMemo(
    () => PRESET_EXPRS.find((e) => e.id === exprId) ?? PRESET_EXPRS[0],
    [exprId]
  );
  const alg = useMemo(() => ALGEBRAS.find((a) => a.id === algId) ?? ALGEBRAS[0], [algId]);

  const folded = useMemo(() => layoutAndFold(expr.root, alg), [expr, alg]);
  const totalSteps = folded.placed.length;
  const clampedStep = Math.min(Math.max(stepLimit, 0), totalSteps);

  const orderedSteps = useMemo(
    () => [...folded.placed].sort((a, b) => a.postOrderIndex - b.postOrderIndex),
    [folded.placed]
  );

  const activeNode = clampedStep > 0 ? orderedSteps[clampedStep - 1] : null;

  return (
    <LabBox
      tag="交互实验"
      title="F-Algebra 泛化折叠（Catamorphism）自底向上动画演示台"
      note="同一棵表达式语法树 $\mu\,\mathrm{ExprF}$ 配合五套不同局部代数 $\alpha : \mathrm{ExprF}(A) \to A$，单步观察 $\operatorname{cata}(\alpha) = \alpha \circ F(\operatorname{cata}(\alpha)) \circ \operatorname{out}$ 如何按后序折叠每个节点"
    >
      <div className="lab-controls lab-controls--tight">
        {PRESET_EXPRS.map((e) => (
          <button
            key={e.id}
            type="button"
            className={`btn btn-sm ${expr.id === e.id ? "active" : ""}`}
            onClick={() => {
              setExprId(e.id);
              setStepLimit(7);
            }}
          >
            {e.label}
          </button>
        ))}
      </div>

      <div className="lab-controls lab-controls--tight">
        {ALGEBRAS.map((a) => (
          <button
            key={a.id}
            type="button"
            className={`btn btn-sm ${alg.id === a.id ? "active" : ""}`}
            onClick={() => setAlgId(a.id)}
          >
            {a.label}
          </button>
        ))}
      </div>

      <div className="fp-card">
        <div className="fp-card-title">
          当前局部代数：
          <MathTex tex={alg.carrierTex} />
        </div>
        <div className="lab-note">{alg.ruleDesc}</div>

        <div className="lab-controls lab-controls--tight">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setStepLimit(0)}
            disabled={clampedStep === 0}
          >
            重置（展开未折叠树）
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setStepLimit((s) => Math.max(0, s - 1))}
            disabled={clampedStep === 0}
          >
            上一步
          </button>
          <button
            type="button"
            className="btn btn-sm active"
            onClick={() => setStepLimit((s) => Math.min(totalSteps, s + 1))}
            disabled={clampedStep >= totalSteps}
          >
            单步折叠（{clampedStep} / {totalSteps}）
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setStepLimit(totalSteps)}
            disabled={clampedStep >= totalSteps}
          >
            全部折叠完
          </button>
        </div>

        <svg
          className="fp-tree-svg"
          viewBox={`0 0 ${folded.width} ${folded.height}`}
          role="img"
          aria-label="F-Algebra 表达式语法树自底向上折叠图"
        >
          {folded.edges.map((e) => {
            const childDone = e.to.postOrderIndex < clampedStep;
            return (
              <line
                key={`${e.from.node.id}-${e.to.node.id}`}
                className={`fp-tree-edge ${childDone ? "fp-tree-edge--folded" : ""}`}
                x1={e.from.x}
                y1={e.from.y}
                x2={e.to.x}
                y2={e.to.y}
              />
            );
          })}

          {folded.placed.map((p) => {
            const isDone = p.postOrderIndex < clampedStep;
            const isCurrent = p.postOrderIndex === clampedStep - 1;
            const isLeaf = p.node.kind === "Lit";
            // Leaves are spaced by leafSlotGap = 136 so cap leaf boxes at 124; internal/root nodes have generous room
            const maxW = isLeaf ? 124 : 186;
            const boxW = isDone ? Math.max(88, Math.min(maxW, p.result.length * 8 + 30)) : 74;
            const boxH = 44;
            const cls = isCurrent
              ? "fp-tree-box fp-tree-box--current"
              : isDone
                ? "fp-tree-box fp-tree-box--done"
                : "fp-tree-box";
            return (
              <g
                key={p.node.id}
                className="fp-tree-node"
                onClick={() => setStepLimit(p.postOrderIndex + 1)}
              >
                <rect
                  className={cls}
                  x={p.x - boxW / 2}
                  y={p.y - boxH / 2}
                  width={boxW}
                  height={boxH}
                  rx={8}
                />
                <text className="fp-tree-title" x={p.x} y={p.y - 4} textAnchor="middle">
                  {p.node.label}
                </text>
                <text
                  className={isDone ? "fp-tree-val fp-tree-val--done" : "fp-tree-val"}
                  x={p.x}
                  y={p.y + 13}
                  textAnchor="middle"
                >
                  {isDone ? `⇒ ${p.result}` : `待第 ${p.postOrderIndex + 1} 步`}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="lab-section-gap">
          <span className={`fp-pill ${clampedStep === totalSteps ? "fp-pill--ok" : ""}`}>
            {activeNode
              ? `第 ${clampedStep} 步折叠节点 ${activeNode.node.label}：${activeNode.formulaNote}`
              : "点击“单步折叠”或树中任意节点，从叶子开始自底向上应用局部代数 α"}
          </span>
        </div>
      </div>
    </LabBox>
  );
}
