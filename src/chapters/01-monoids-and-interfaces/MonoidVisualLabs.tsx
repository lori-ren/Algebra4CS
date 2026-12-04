import { useMemo, useState, type ReactNode } from "react";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import "./MonoidLabs.scss";

type OpMode = "add" | "sub" | "concat" | "max";

interface TreeEval {
  id: string;
  expr: string;
  exprTex: string;
  // Coordinates for 4 leaves (x=28, 72, 116, 160; y=118) and 3 internal nodes
  nodes: Array<{
    id: string;
    x: number;
    y: number;
    label: string;
    isRoot?: boolean;
    isLeaf?: boolean;
  }>;
  edges: Array<[number, number]>;
  rootVal: string;
}

interface TargetMonoidKeySpec {
  name: ReactNode;
  formula: ReactNode;
  emptyLabel: string;
  mapChar: (ch: string) => string;
  evalWord: (word: string) => { mapped: string[]; folded: string };
}

const TARGET_MONOIDS: Record<"length" | "countA" | "mod3", TargetMonoidKeySpec> = {
  length: {
    name: (
      <>
        长度同态 <MathTex tex="(\mathbb{N}, +, 0)" />
      </>
    ),
    formula: (
      <>
        <MathTex tex="f(c) = 1" />
        ，运算为 <MathTex tex="+" />
      </>
    ),
    emptyLabel: "0",
    mapChar: () => "1",
    evalWord: (w) => ({
      mapped: [...w].map(() => "1"),
      folded: String(w.length),
    }),
  },
  countA: {
    name: (
      <>
        字符 <code>&apos;a&apos;</code> 计数 <MathTex tex="(\mathbb{N}, +, 0)" />
      </>
    ),
    formula: (
      <>
        <MathTex tex="f(\text{'a'}) = 1" />
        ，其余为 <MathTex tex="0" />
        ，运算为 <MathTex tex="+" />
      </>
    ),
    emptyLabel: "0",
    mapChar: (ch) => (ch === "a" ? "1" : "0"),
    evalWord: (w) => {
      const mapped = [...w].map((ch) => (ch === "a" ? "1" : "0"));
      const total = [...w].filter((ch) => ch === "a").length;
      return { mapped, folded: String(total) };
    },
  },
  mod3: {
    name: (
      <>
        校验和 <MathTex tex="(\mathbb{Z}_3, +, 0)" />
      </>
    ),
    formula: (
      <>
        <MathTex tex="f(\text{'a'}) = 1,\; f(\text{'b'}) = 2,\; f(\text{'c'}) = 0 \pmod 3" />
      </>
    ),
    emptyLabel: "0",
    mapChar: (ch) => (ch === "a" ? "1" : ch === "b" ? "2" : "0"),
    evalWord: (w) => {
      const vals: number[] = [...w].map((ch) => (ch === "a" ? 1 : ch === "b" ? 2 : 0));
      const sum = vals.reduce((acc, v) => (acc + v) % 3, 0);
      return { mapped: vals.map(String), folded: String(sum) };
    },
  },
};

function combineOp(mode: OpMode, x: string, y: string): string {
  if (mode === "concat") return x + y;
  const a = Number(x);
  const b = Number(y);
  if (mode === "add") return String(a + b);
  if (mode === "sub") return String(a - b);
  return String(Math.max(a, b));
}

function buildFiveCatalanTrees(mode: OpMode): TreeEval[] {
  const leaves = mode === "concat" ? ["a", "b", "c", "d"] : ["10", "4", "2", "1"];
  const [l0, l1, l2, l3] = leaves;
  const op = (x: string, y: string) => combineOp(mode, x, y);

  // Tree 1: ((a·b)·c)·d
  const t1_01 = op(l0, l1);
  const t1_012 = op(t1_01, l2);
  const t1_root = op(t1_012, l3);

  // Tree 2: (a·(b·c))·d
  const t2_12 = op(l1, l2);
  const t2_012 = op(l0, t2_12);
  const t2_root = op(t2_012, l3);

  // Tree 3: (a·b)·(c·d)
  const t3_01 = op(l0, l1);
  const t3_23 = op(l2, l3);
  const t3_root = op(t3_01, t3_23);

  // Tree 4: a·((b·c)·d)
  const t4_12 = op(l1, l2);
  const t4_123 = op(t4_12, l3);
  const t4_root = op(l0, t4_123);

  // Tree 5: a·(b·(c·d))
  const t5_23 = op(l2, l3);
  const t5_123 = op(l1, t5_23);
  const t5_root = op(l0, t5_123);

  const sym = mode === "add" ? "+" : mode === "sub" ? "-" : mode === "max" ? "∨" : "·";
  const symTex = mode === "add" ? "+" : mode === "sub" ? "-" : mode === "max" ? "\\vee" : "\\cdot";

  return [
    {
      id: "t1",
      expr: `((${l0}${sym}${l1})${sym}${l2})${sym}${l3}`,
      exprTex: `((${l0}${symTex}${l1})${symTex}${l2})${symTex}${l3}`,
      nodes: [
        { id: "r", x: 112, y: 22, label: t1_root, isRoot: true },
        { id: "m1", x: 76, y: 56, label: t1_012 },
        { id: "m2", x: 48, y: 90, label: t1_01 },
        { id: "a", x: 26, y: 124, label: l0, isLeaf: true },
        { id: "b", x: 70, y: 124, label: l1, isLeaf: true },
        { id: "c", x: 112, y: 90, label: l2, isLeaf: true },
        { id: "d", x: 156, y: 56, label: l3, isLeaf: true },
      ],
      edges: [
        [0, 1],
        [0, 6],
        [1, 2],
        [1, 5],
        [2, 3],
        [2, 4],
      ],
      rootVal: t1_root,
    },
    {
      id: "t2",
      expr: `(${l0}${sym}(${l1}${sym}${l2}))${sym}${l3}`,
      exprTex: `(${l0}${symTex}(${l1}${symTex}${l2}))${symTex}${l3}`,
      nodes: [
        { id: "r", x: 112, y: 22, label: t2_root, isRoot: true },
        { id: "m1", x: 74, y: 56, label: t2_012 },
        { id: "m2", x: 100, y: 90, label: t2_12 },
        { id: "a", x: 34, y: 90, label: l0, isLeaf: true },
        { id: "b", x: 78, y: 124, label: l1, isLeaf: true },
        { id: "c", x: 122, y: 124, label: l2, isLeaf: true },
        { id: "d", x: 156, y: 56, label: l3, isLeaf: true },
      ],
      edges: [
        [0, 1],
        [0, 6],
        [1, 3],
        [1, 2],
        [2, 4],
        [2, 5],
      ],
      rootVal: t2_root,
    },
    {
      id: "t3",
      expr: `(${l0}${sym}${l1})${sym}(${l2}${sym}${l3})`,
      exprTex: `(${l0}${symTex}${l1})${symTex}(${l2}${symTex}${l3})`,
      nodes: [
        { id: "r", x: 94, y: 26, label: t3_root, isRoot: true },
        { id: "m1", x: 50, y: 68, label: t3_01 },
        { id: "m2", x: 138, y: 68, label: t3_23 },
        { id: "a", x: 26, y: 116, label: l0, isLeaf: true },
        { id: "b", x: 74, y: 116, label: l1, isLeaf: true },
        { id: "c", x: 114, y: 116, label: l2, isLeaf: true },
        { id: "d", x: 162, y: 116, label: l3, isLeaf: true },
      ],
      edges: [
        [0, 1],
        [0, 2],
        [1, 3],
        [1, 4],
        [2, 5],
        [2, 6],
      ],
      rootVal: t3_root,
    },
    {
      id: "t4",
      expr: `${l0}${sym}((${l1}${sym}${l2})${sym}${l3})`,
      exprTex: `${l0}${symTex}((${l1}${symTex}${l2})${symTex}${l3})`,
      nodes: [
        { id: "r", x: 76, y: 22, label: t4_root, isRoot: true },
        { id: "m1", x: 114, y: 56, label: t4_123 },
        { id: "m2", x: 88, y: 90, label: t4_12 },
        { id: "a", x: 32, y: 56, label: l0, isLeaf: true },
        { id: "b", x: 66, y: 124, label: l1, isLeaf: true },
        { id: "c", x: 110, y: 124, label: l2, isLeaf: true },
        { id: "d", x: 154, y: 90, label: l3, isLeaf: true },
      ],
      edges: [
        [0, 3],
        [0, 1],
        [1, 2],
        [1, 6],
        [2, 4],
        [2, 5],
      ],
      rootVal: t4_root,
    },
    {
      id: "t5",
      expr: `${l0}${sym}(${l1}${sym}(${l2}${sym}${l3}))`,
      exprTex: `${l0}${symTex}(${l1}${symTex}(${l2}${symTex}${l3}))`,
      nodes: [
        { id: "r", x: 76, y: 22, label: t5_root, isRoot: true },
        { id: "m1", x: 112, y: 56, label: t5_123 },
        { id: "m2", x: 140, y: 90, label: t5_23 },
        { id: "a", x: 32, y: 56, label: l0, isLeaf: true },
        { id: "b", x: 76, y: 90, label: l1, isLeaf: true },
        { id: "c", x: 118, y: 124, label: l2, isLeaf: true },
        { id: "d", x: 162, y: 124, label: l3, isLeaf: true },
      ],
      edges: [
        [0, 3],
        [0, 1],
        [1, 4],
        [1, 2],
        [2, 5],
        [2, 6],
      ],
      rootVal: t5_root,
    },
  ];
}

// SVG visualization of all 5 Catalan parenthesization trees for n = 4 (associative vs non-associative).
export function CatalanTreesLab() {
  const [mode, setMode] = useState<OpMode>("add");
  const trees = useMemo(() => buildFiveCatalanTrees(mode), [mode]);
  const distinctRoots = useMemo(() => new Set(trees.map((t) => t.rootVal)), [trees]);
  const allEqual = distinctRoots.size === 1;

  return (
    <LabBox
      tag="交互图示"
      title={
        <>
          <MathTex tex="n = 4" /> 的全部 5 棵卡特兰加括号二叉树对比
        </>
      }
    >
      <div className="lab-controls">
        <button
          type="button"
          className={`btn btn-sm ${mode === "add" ? "active" : ""}`}
          onClick={() => setMode("add")}
        >
          整数加法 (<MathTex tex="+" />) · 结合
        </button>
        <button
          type="button"
          className={`btn btn-sm ${mode === "concat" ? "active" : ""}`}
          onClick={() => setMode("concat")}
        >
          字符串拼接 (<MathTex tex="\cdot" />) · 结合非交换
        </button>
        <button
          type="button"
          className={`btn btn-sm ${mode === "max" ? "active" : ""}`}
          onClick={() => setMode("max")}
        >
          取最大值 (<MathTex tex="\max" />) · 结合幂等
        </button>
        <button
          type="button"
          className={`btn btn-sm ${mode === "sub" ? "active" : ""}`}
          onClick={() => setMode("sub")}
        >
          整数减法 (<MathTex tex="-" />) · 反例（非结合！）
        </button>
      </div>

      <div className="catalan-grid">
        {trees.map((tree) => (
          <div
            key={tree.id}
            className={`catalan-card ${allEqual ? "catalan-card--ok" : "catalan-card--diff"}`}
          >
            <div className="catalan-expr">
              <MathTex tex={tree.exprTex} />
            </div>
            <svg
              className="catalan-svg"
              viewBox="0 0 188 144"
              role="img"
              aria-label={`表达式树 ${tree.expr} 结果为 ${tree.rootVal}`}
            >
              {tree.edges.map(([u, v], idx) => (
                <line
                  key={idx}
                  x1={tree.nodes[u].x}
                  y1={tree.nodes[u].y}
                  x2={tree.nodes[v].x}
                  y2={tree.nodes[v].y}
                  className="catalan-edge"
                />
              ))}
              {tree.nodes.map((n) => (
                <g
                  key={n.id}
                  className={`catalan-node ${
                    n.isRoot
                      ? allEqual
                        ? "catalan-node--root-ok"
                        : "catalan-node--root-diff"
                      : n.isLeaf
                        ? "catalan-node--leaf"
                        : "catalan-node--mid"
                  }`}
                >
                  <rect x={n.x - 18} y={n.y - 11} width="36" height="22" rx="6" />
                  <text x={n.x} y={n.y + 4} textAnchor="middle">
                    {n.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        ))}
      </div>

      <div className="lab-output lab-output--spaced">
        <div className={allEqual ? "lab-note lab-note--success" : "lab-note lab-note--danger"}>
          {allEqual ? (
            <>
              结合律生效：5 棵不同形状的二叉树根节点全部收敛到同一结果{" "}
              <MathTex tex={[...distinctRoots][0]} />
              ！（第 3 棵平衡树正是并行归约的 <MathTex tex="O(\log n)" /> 树。）
            </>
          ) : (
            <>
              结合律失效：同一顺序 <MathTex tex="(10, 4, 2, 1)" /> 在 5 种加括号方案下竟算出{" "}
              {distinctRoots.size} 个不同结果{" "}
              <MathTex tex={`\\{${[...distinctRoots].join(", ")}\\}`} />
              ，无法省略括号！
            </>
          )}
        </div>
      </div>
    </LabBox>
  );
}

// Interactive SVG commutative triangle illustrating the universal property of the free monoid Σ*.
export function FreeMonoidDiagramLab() {
  const [targetKey, setTargetKey] = useState<"length" | "countA" | "mod3">("countA");
  const [word, setWord] = useState("abca");

  const spec = TARGET_MONOIDS[targetKey];
  const cleanWord = word.replace(/[^abc]/g, "").slice(0, 8);
  const evalRes = useMemo(() => spec.evalWord(cleanWord), [spec, cleanWord]);

  return (
    <LabBox
      tag="交换图"
      title={
        <>
          自由幺半群 <MathTex tex="\Sigma^*" /> 的泛性质（<code>foldMap</code> 唯一延拓）
        </>
      }
    >
      <div className="lab-controls">
        {(Object.keys(TARGET_MONOIDS) as Array<"length" | "countA" | "mod3">).map((key) => (
          <button
            key={key}
            type="button"
            className={`btn btn-sm ${targetKey === key ? "active" : ""}`}
            onClick={() => setTargetKey(key)}
          >
            {TARGET_MONOIDS[key].name}
          </button>
        ))}
        <label>
          测试串 <MathTex tex="w \in \{a, b, c\}^*" />：{" "}
          <input
            type="text"
            className="lab-input-sm"
            value={word}
            maxLength={8}
            onChange={(e) => setWord(e.target.value.toLowerCase())}
            aria-label="输入字母表 a b c 组成的测试字符串"
          />
        </label>
      </div>

      <div className="free-diagram-grid">
        <div className="free-diagram-svg-wrap">
          <svg
            className="free-diagram-svg"
            viewBox="0 0 360 190"
            role="img"
            aria-label="自由幺半群泛性质交换三角形图"
          >
            <defs>
              <marker
                id="fm-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
              </marker>
              <marker
                id="fm-arrow-unique"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--green)" />
              </marker>
            </defs>

            {/* Nodes: Σ (top-left), Σ* (top-right), M (bottom-right) */}
            <g className="fm-obj">
              <rect x="26" y="20" width="96" height="42" rx="8" />
              <text x="74" y="45" textAnchor="middle">
                Σ = {"{a,b,c}"}
              </text>
            </g>
            <g className="fm-obj fm-obj--free">
              <rect x="228" y="20" width="106" height="42" rx="8" />
              <text x="281" y="45" textAnchor="middle">
                Σ* (自由幺半群)
              </text>
            </g>
            <g className="fm-obj fm-obj--target">
              <rect x="228" y="132" width="106" height="42" rx="8" />
              <text x="281" y="157" textAnchor="middle">
                目标幺半群 M
              </text>
            </g>

            {/* Arrows */}
            <line
              x1="124"
              y1="41"
              x2="222"
              y2="41"
              className="fm-edge"
              markerEnd="url(#fm-arrow)"
            />
            <text x="173" y="33" textAnchor="middle" className="fm-edge-label">
              单字符嵌入 ι
            </text>

            <line
              x1="98"
              y1="64"
              x2="224"
              y2="146"
              className="fm-edge"
              markerEnd="url(#fm-arrow)"
            />
            <text x="136" y="122" textAnchor="middle" className="fm-edge-label">
              任意集合映射 f
            </text>

            <line
              x1="281"
              y1="64"
              x2="281"
              y2="126"
              className="fm-edge fm-edge--unique"
              markerEnd="url(#fm-arrow-unique)"
            />
            <text
              x="316"
              y="100"
              textAnchor="middle"
              className="fm-edge-label fm-edge-label--unique"
            >
              ∃! 同态 f̃
            </text>
          </svg>
        </div>

        <div className="lab-output">
          <div className="lab-comment">{spec.formula}</div>
          <div>
            <strong>
              输入序列 <MathTex tex="w \in \Sigma^*" />：
            </strong>
            {cleanWord.length === 0 ? (
              <>
                <MathTex tex="\varepsilon" />
                （空串）
              </>
            ) : (
              <code>&quot;{cleanWord}&quot;</code>
            )}
          </div>
          <div className="lab-item-gap">
            <strong>
              逐字符施加 <MathTex tex="f" />：
            </strong>
            {cleanWord.length === 0 ? (
              <>
                <MathTex tex={`\\tilde{f}(\\varepsilon) = ${spec.emptyLabel}`} />
                （保单位元强制决定）
              </>
            ) : (
              <MathTex
                tex={[...cleanWord]
                  .map((ch, idx) => `f(\\text{'${ch}'}) = ${evalRes.mapped[idx]}`)
                  .join(",\\; ")}
              />
            )}
          </div>
          <div className="lab-item-gap">
            <strong>
              唯一同态归约 <MathTex tex="\tilde{f}(w) = \mathrm{foldMap}(w, f, M)" />：
            </strong>
            <span className="badge-ok">
              {cleanWord.length === 0 ? (
                <MathTex tex={spec.emptyLabel} />
              ) : (
                <MathTex tex={`${evalRes.mapped.join(" \\bullet ")} = ${evalRes.folded}`} />
              )}
            </span>
          </div>
          <div className="lab-note">
            交换性保证：对任意单字符 <MathTex tex="c \in \Sigma" />
            ，先嵌入 <MathTex tex="\Sigma^*" /> 再经 <MathTex tex="\tilde{f}" /> 求值，与直接算{" "}
            <MathTex tex="f(c)" /> 完全相等。
          </div>
        </div>
      </div>
    </LabBox>
  );
}
