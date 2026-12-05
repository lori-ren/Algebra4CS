import { useMemo, useState } from "react";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import "./AppLabs.scss";

type GraphMode = "tropical" | "boolean" | "bottleneck";

interface EdgeDef {
  from: number;
  to: number;
  w: number;
}

const VERTICES = [
  { id: 0, label: "v₁", x: 74, y: 102 },
  { id: 1, label: "v₂", x: 215, y: 38 },
  { id: 2, label: "v₃", x: 215, y: 168 },
  { id: 3, label: "v₄", x: 366, y: 102 },
];

const DEFAULT_EDGES: EdgeDef[] = [
  { from: 0, to: 1, w: 4 },
  { from: 0, to: 2, w: 9 },
  { from: 1, to: 2, w: 2 },
  { from: 1, to: 3, w: 7 },
  { from: 2, to: 3, w: 3 },
  { from: 3, to: 0, w: 6 },
];

const INF = Number.POSITIVE_INFINITY;
const NEG_INF = Number.NEGATIVE_INFINITY;

interface SemiringOps {
  id: GraphMode;
  label: string;
  zero: number;
  one: number;
  zeroTex: string;
  oneTex: string;
  opDesc: string;
  add: (a: number, b: number) => number;
  mul: (a: number, b: number) => number;
  edgeVal: (w: number) => number;
  format: (v: number) => string;
}

const SEMIRINGS: Record<GraphMode, SemiringOps> = {
  tropical: {
    id: "tropical",
    label: "热带半环 (min, +) — 全源最短路径",
    zero: INF,
    one: 0,
    zeroTex: "+\\infty",
    oneTex: "0",
    opDesc: "汇合 ⊕ = min，串联 ⊗ = +（零元 +∞，单位元 0）",
    add: (a, b) => Math.min(a, b),
    mul: (a, b) => (a === INF || b === INF ? INF : a + b),
    edgeVal: (w) => w,
    format: (v) => (v === INF ? "∞" : String(v)),
  },
  boolean: {
    id: "boolean",
    label: "布尔半环 (∨, ∧) — 有向图可达性闭包",
    zero: 0,
    one: 1,
    zeroTex: "\\mathrm{false}",
    oneTex: "\\mathrm{true}",
    opDesc: "汇合 ⊕ = ∨（或），串联 ⊗ = ∧（与）（零元 0，单位元 1）",
    add: (a, b) => (a || b ? 1 : 0),
    mul: (a, b) => (a && b ? 1 : 0),
    edgeVal: () => 1,
    format: (v) => (v ? "T" : "F"),
  },
  bottleneck: {
    id: "bottleneck",
    label: "瓶颈半环 (max, min) — 最大带宽路径",
    zero: NEG_INF,
    one: INF,
    zeroTex: "-\\infty",
    oneTex: "+\\infty",
    opDesc: "汇合 ⊕ = max，串联 ⊗ = min（零元 -∞，单位元 +∞）",
    add: (a, b) => Math.max(a, b),
    mul: (a, b) => Math.min(a, b),
    edgeVal: (w) => w,
    format: (v) => (v === INF ? "+∞" : v === NEG_INF ? "-∞" : String(v)),
  },
};

function computeClosureStages(edges: EdgeDef[], ops: SemiringOps): number[][][] {
  const n = VERTICES.length;
  // R^(0): direct edges + zero-step diagonal I ⊕ A (valid because all three semirings are idempotent & non-negative cycles)
  const r0: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (__, j) => (i === j ? ops.one : ops.zero))
  );
  for (const e of edges) {
    r0[e.from][e.to] = ops.add(r0[e.from][e.to], ops.edgeVal(e.w));
  }
  const stages: number[][][] = [r0];
  for (let k = 0; k < n; k++) {
    const prev = stages[k];
    const next: number[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (__, j) => ops.add(prev[i][j], ops.mul(prev[i][k], prev[k][j])))
    );
    stages.push(next);
  }
  return stages;
}

export function SemiringPathLab() {
  const [mode, setMode] = useState<GraphMode>("tropical");
  const [stage, setStage] = useState<number>(2);
  const [edges, setEdges] = useState<EdgeDef[]>(DEFAULT_EDGES);

  const ops = SEMIRINGS[mode];
  const stages = useMemo(() => computeClosureStages(edges, ops), [edges, ops]);
  const currentMat = stages[stage];
  const prevMat = stage > 0 ? stages[stage - 1] : null;
  const isBoolean = mode === "boolean";

  const bumpEdgeWeight = (idx: number) => {
    if (isBoolean) return;
    setEdges((prev) => prev.map((e, i) => (i === idx ? { ...e, w: (e.w % 9) + 1 } : e)));
  };

  return (
    <LabBox
      tag="交互实验"
      title="半环路径代数与 Floyd–Warshall 分阶段闭包交互台"
      note="同一张有向带权图与同一套半环递推 $R^{(k)}_{ij} = R^{(k-1)}_{ij} \oplus \bigl(R^{(k-1)}_{ik} \otimes R^{(k-1)}_{kj}\bigr)$：切换三种半环并单步推进中间顶点 $k$，观察矩阵与边权更新（高亮绿色单元表示本阶段 $k$ 产生严格改进）"
    >
      <div className="lab-controls lab-controls--tight">
        {(Object.keys(SEMIRINGS) as GraphMode[]).map((m) => (
          <button
            key={m}
            type="button"
            className={`btn btn-sm ${mode === m ? "active" : ""}`}
            onClick={() => setMode(m)}
          >
            {SEMIRINGS[m].label}
          </button>
        ))}
      </div>

      <div className="lab-controls lab-controls--tight">
        {[0, 1, 2, 3, 4].map((k) => (
          <button
            key={k}
            type="button"
            className={`btn btn-sm ${stage === k ? "active" : ""}`}
            onClick={() => setStage(k)}
          >
            {k === 0 ? "k = 0（初始 I ⊕ A）" : `允许中转 {v₁..${VERTICES[k - 1].label}}`}
          </button>
        ))}
      </div>

      <div className="lab-note">
        <strong>当前半环：</strong>
        {ops.opDesc} ·{" "}
        {isBoolean
          ? "布尔可达性模式仅关心有向边是否存在（边权已锁定，切回热带或瓶颈半环可调节边权）。"
          : "点击图中边权标签或下方边权按钮可循环修改边权（1..9）。"}
      </div>

      <div className="semiring-layout">
        <svg className="semiring-svg" viewBox="0 0 440 236" role="img" aria-label="4顶点有向带权图">
          <defs>
            <marker
              id="sr-arrow"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9.5 5 L 0 9 z" fill="var(--text-muted)" />
            </marker>
            <marker
              id="sr-arrow-active"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9.5 5 L 0 9 z" fill="var(--accent)" />
            </marker>
          </defs>

          {edges.map((e, idx) => {
            const s = VERTICES[e.from];
            const t = VERTICES[e.to];
            const dx = t.x - s.x;
            const dy = t.y - s.y;
            const len = Math.hypot(dx, dy) || 1;
            const ux = dx / len;
            const uy = dy / len;
            // For 3->0, ux = -1 and uy = 0 so normal (nx, ny) = (0, -1); negative curve bows downward below v3 (y=168).
            const curve = e.from === 3 && e.to === 0 ? -196 : 0;
            const nx = -uy;
            const ny = ux;
            const x1 = s.x + ux * 20;
            const y1 = s.y + uy * 20;
            const x2 = t.x - ux * 22;
            const y2 = t.y - uy * 22;
            const cpx = (x1 + x2) / 2 + nx * curve;
            const cpy = (y1 + y2) / 2 + ny * curve;
            const d =
              curve === 0
                ? `M ${x1} ${y1} L ${x2} ${y2}`
                : `M ${x1} ${y1} Q ${cpx} ${cpy} ${x2} ${y2}`;
            const lx = 0.25 * x1 + 0.5 * cpx + 0.25 * x2 + (curve === 0 ? nx * 13 : 0);
            const ly = 0.25 * y1 + 0.5 * cpy + 0.25 * y2 + (curve === 0 ? ny * 13 : 8);
            const touchesPivot = stage > 0 && (e.from === stage - 1 || e.to === stage - 1);
            return (
              <g
                key={`${e.from}-${e.to}`}
                className={`semiring-edge-group ${isBoolean ? "semiring-edge-group--locked" : ""}`}
                onClick={() => bumpEdgeWeight(idx)}
              >
                <path
                  className={`semiring-edge ${touchesPivot ? "semiring-edge--pivot" : ""}`}
                  d={d}
                  markerEnd={touchesPivot ? "url(#sr-arrow-active)" : "url(#sr-arrow)"}
                />
                <rect
                  className="semiring-w-bg"
                  x={lx - 13}
                  y={ly - 10}
                  width={26}
                  height={19}
                  rx={5}
                />
                <text className="semiring-w-txt" x={lx} y={ly + 4} textAnchor="middle">
                  {isBoolean ? "T" : e.w}
                </text>
              </g>
            );
          })}

          {VERTICES.map((v) => {
            const isPivot = stage > 0 && v.id === stage - 1;
            const isUnlocked = v.id < stage;
            const cls = isPivot
              ? "semiring-node semiring-node--pivot"
              : isUnlocked
                ? "semiring-node semiring-node--unlocked"
                : "semiring-node";
            return (
              <g key={v.id} onClick={() => setStage(v.id + 1)} className="semiring-node-g">
                <circle className={cls} cx={v.x} cy={v.y} r={19} />
                <text className="semiring-node-txt" x={v.x} y={v.y + 4} textAnchor="middle">
                  {v.label}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="app-card">
          <div className="app-card-title">
            阶段矩阵 <MathTex tex={`R^{(${stage})}`} />（
            {stage === 0 ? (
              "初始仅含单边与 0 步对角"
            ) : (
              <>
                刚引入中转点 <MathTex tex={`v_{${stage}}`} />
              </>
            )}
            ）
          </div>
          <div className="scroll-x">
            <table className="app-table">
              <thead>
                <tr>
                  <th>i \ j</th>
                  {VERTICES.map((v) => (
                    <th key={v.id}>{v.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {currentMat.map((row, i) => (
                  <tr key={VERTICES[i].id}>
                    <th>{VERTICES[i].label}</th>
                    {row.map((val, j) => {
                      const changed = prevMat !== null && prevMat[i][j] !== val;
                      return (
                        <td
                          key={VERTICES[j].id}
                          className={`app-mono ${changed ? "semiring-cell-improved" : ""}`}
                        >
                          {ops.format(val)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="lab-note">
            <MathTex tex={`\\mathbf{0} = ${ops.zeroTex},\\; \\mathbf{1} = ${ops.oneTex}`} />
            {stage > 0 && (
              <>
                {" · 本轮以 "}
                <MathTex tex={`v_{${stage}}`} />
                {" 为中转顶点，共更新 "}
                {
                  currentMat.flatMap((r, i) => r.filter((v, j) => prevMat && prevMat[i][j] !== v))
                    .length
                }
                {" 个矩阵项"}
              </>
            )}
          </div>
        </div>
      </div>

      <div className="semiring-edge-controls">
        <span className="semiring-edge-controls-label">边权调整（键盘可操作）：</span>
        {edges.map((e, idx) => (
          <button
            key={`ctrl-${e.from}-${e.to}`}
            type="button"
            className="btn btn-sm"
            disabled={isBoolean}
            aria-label={
              isBoolean
                ? `边 ${VERTICES[e.from].label} 到 ${VERTICES[e.to].label}：布尔模式下仅表示连通（不可修改权值）`
                : `修改边 ${VERTICES[e.from].label} 到 ${VERTICES[e.to].label} 的权值，当前为 ${e.w}`
            }
            onClick={() => bumpEdgeWeight(idx)}
          >
            {VERTICES[e.from].label}→{VERTICES[e.to].label}: {isBoolean ? "T" : e.w}
          </button>
        ))}
      </div>
    </LabBox>
  );
}
