import { useMemo, useState, type ReactNode } from "react";
import { CustomSelect } from "@/components/CustomSelect";
import { LabBox } from "@/components/LabBox";
import { MathTex, MathText } from "@/components/MathTex";
import "./D3Labs.scss";

interface ParsedCycleResult {
  error?: string;
  perm: number[];
  cycles: number[][];
  order: number;
  transpositions: [number, number][];
  isEven: boolean;
  inverseCycles: number[][];
  steps: string[];
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function lcm(a: number, b: number): number {
  return (a / gcd(a, b)) * b;
}

function toDisjointCycles(perm: number[]): number[][] {
  const n = perm.length;
  const visited = new Array<boolean>(n).fill(false);
  const cycles: number[][] = [];
  for (let i = 0; i < n; i++) {
    if (visited[i]) continue;
    const cyc: number[] = [];
    let cur = i;
    while (!visited[cur]) {
      visited[cur] = true;
      cyc.push(cur + 1);
      cur = perm[cur];
    }
    if (cyc.length > 1) cycles.push(cyc);
  }
  return cycles;
}

function formatCyclesTex(cycles: number[][]): string {
  if (cycles.length === 0) return "e";
  return cycles.map((c) => `(${c.join("\\;")})`).join("");
}

function parseAndEvaluate(input: string, n: number): ParsedCycleResult {
  const trimmed = input.trim();
  const identity = Array.from({ length: n }, (_, i) => i);

  if (!trimmed || trimmed === "e" || trimmed === "()") {
    return {
      perm: identity,
      cycles: [],
      order: 1,
      transpositions: [],
      isEven: true,
      inverseCycles: [],
      steps: ["输入为空或单位元 $e$，所有元素保持不动。"],
    };
  }

  // Extract parenthesized cycles like (1 3 5)(2 4)
  const rawMatches = [...trimmed.matchAll(/\(([^()]*)\)/g)];
  const remainder = trimmed.replace(/\([^()]*\)/g, "").trim();
  if (rawMatches.length === 0 || remainder.length > 0) {
    return {
      error: "格式错误：请使用圆括号输入轮换，例如 (1 3 5)(2 3 4)(1 2)",
      perm: identity,
      cycles: [],
      order: 1,
      transpositions: [],
      isEven: true,
      inverseCycles: [],
      steps: [],
    };
  }

  const parsedCycles: number[][] = [];
  for (const m of rawMatches) {
    const nums = m[1]
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map((s) => Number(s));

    if (nums.some((x) => !Number.isInteger(x) || x < 1 || x > n)) {
      return {
        error: `轮换 (${m[1]}) 中包含超出范围 1..${n} 的非法数字`,
        perm: identity,
        cycles: [],
        order: 1,
        transpositions: [],
        isEven: true,
        inverseCycles: [],
        steps: [],
      };
    }
    if (new Set(nums).size !== nums.length) {
      return {
        error: `单个轮换 (${m[1]}) 内不可包含重复数字`,
        perm: identity,
        cycles: [],
        order: 1,
        transpositions: [],
        isEven: true,
        inverseCycles: [],
        steps: [],
      };
    }
    if (nums.length > 1) parsedCycles.push(nums);
  }

  // Apply cycles from right to left (standard function composition)
  const applyCycle = (x: number, cyc: number[]): number => {
    const idx = cyc.indexOf(x);
    if (idx === -1) return x;
    return cyc[(idx + 1) % cyc.length];
  };

  const perm: number[] = [];
  const steps: string[] = [];

  for (let start = 1; start <= n; start++) {
    let cur = start;
    const trace: number[] = [start];
    for (let cIdx = parsedCycles.length - 1; cIdx >= 0; cIdx--) {
      const next = applyCycle(cur, parsedCycles[cIdx]);
      if (next !== cur) {
        trace.push(next);
        cur = next;
      }
    }
    perm.push(cur - 1);
    steps.push(
      trace.length > 1
        ? `$${start} \\mapsto ${trace.slice(1).join(" \\to ")}$ （最终映到 $${cur}$）`
        : `$${start} \\mapsto ${start}$ （不动点）`
    );
  }

  const cycles = toDisjointCycles(perm);
  const order = cycles.reduce((acc, c) => lcm(acc, c.length), 1);

  const transpositions: [number, number][] = [];
  for (const c of cycles) {
    for (let i = c.length - 1; i >= 1; i--) {
      transpositions.push([c[0], c[i]]);
    }
  }

  const invPerm = new Array<number>(n);
  for (let i = 0; i < n; i++) invPerm[perm[i]] = i;
  const inverseCycles = toDisjointCycles(invPerm);

  return {
    perm,
    cycles,
    order,
    transpositions,
    isEven: transpositions.length % 2 === 0,
    inverseCycles,
    steps,
  };
}

const PRESET_EXAMPLES: Array<{ id: string; label: ReactNode; n: number; expr: string }> = [
  {
    id: "ex1",
    label: (
      <>
        例 1：
        <MathTex tex="(1\;3\;5)(2\;3\;4)(1\;2)" />
      </>
    ),
    n: 6,
    expr: "(1 3 5)(2 3 4)(1 2)",
  },
  {
    id: "ex2",
    label: (
      <>
        例 2：轮换共轭 <MathTex tex="(1\;2\;3)(2\;4\;5)(1\;3\;2)" />
      </>
    ),
    n: 6,
    expr: "(1 2 3)(2 4 5)(1 3 2)",
  },
  {
    id: "ex3",
    label: (
      <>
        例 3：非交换检验 <MathTex tex="(1\;2)(2\;3)" />
        （可手动对调对比）
      </>
    ),
    n: 4,
    expr: "(1 2)(2 3)",
  },
  {
    id: "ex4",
    label: (
      <>
        例 4：12 阶置换 <MathTex tex="(1\;4\;2\;6)(3\;7\;5)" />
      </>
    ),
    n: 7,
    expr: "(1 4 2 6)(3 7 5)",
  },
];

export function PermutationLab() {
  const [n, setN] = useState<number>(6);
  const [expr, setExpr] = useState<string>("(1 3 5)(2 3 4)(1 2)");

  const result = useMemo(() => parseAndEvaluate(expr, n), [expr, n]);

  return (
    <LabBox
      tag="交互实验"
      title={
        <>
          对称群 <MathTex tex="S_n" /> 轮换复合、有向环图与奇偶分解
        </>
      }
      note="环图与计算"
    >
      <div className="lab-controls lab-controls--tight">
        {PRESET_EXAMPLES.map((ex) => (
          <button
            key={ex.id}
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setN(ex.n);
              setExpr(ex.expr);
            }}
          >
            {ex.label}
          </button>
        ))}
      </div>

      <div className="lab-controls">
        <span className="lab-field">
          <span>
            点数 <MathTex tex="n" />
            （对称群 <MathTex tex="S_n" />
            ）：
          </span>
          <CustomSelect
            value={n}
            options={[3, 4, 5, 6, 7, 8].map((k) => ({
              value: k,
              label: (
                <>
                  <MathTex tex={`S_${k}`} />（<MathTex tex={`${k}!`} /> 阶）
                </>
              ),
            }))}
            onChange={setN}
            ariaLabel="选择对称群点数 n"
          />
        </span>
        <label className="perm-input-wrap">
          轮换表达式：{" "}
          <input
            type="text"
            className="perm-input"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            placeholder="例如 (1 3 5)(2 3 4)(1 2)"
          />
        </label>
      </div>

      <div className="lab-output">
        {result.error ? (
          <div className="badge-bad">{result.error}</div>
        ) : (
          <>
            <div className="lab-output-heading">
              不相交轮换分解：
              <MathTex tex={formatCyclesTex(result.cycles)} />
              {result.cycles.length === 0 && "（恒等置换）"}
            </div>
            <div>
              <strong>双行表示：</strong>
              <MathTex
                tex={`\\begin{pmatrix} ${Array.from({ length: n }, (_, i) => i + 1).join(" & ")} \\\\ ${result.perm.map((v) => v + 1).join(" & ")} \\end{pmatrix}`}
              />
            </div>
            <div className="lab-item-gap">
              <strong>
                元素的阶 <MathTex tex="|\sigma|" />：
              </strong>
              <span className="text-accent text-strong">{result.order}</span>
              {result.cycles.length > 0 && (
                <>
                  {" "}
                  <MathTex
                    tex={`= \\operatorname{lcm}(${result.cycles.map((c) => c.length).join(", ")})`}
                  />
                </>
              )}
            </div>
            <div className="lab-item-gap">
              <strong>
                逆置换 <MathTex tex="\sigma^{-1}" />：
              </strong>
              <MathTex tex={formatCyclesTex(result.inverseCycles)} />
              {result.inverseCycles.length === 0 && "（恒等置换）"}
            </div>
            <div className="lab-item-gap">
              <strong>对换分解与奇偶性：</strong>
              {result.transpositions.length > 0 ? (
                <MathTex tex={result.transpositions.map(([a, b]) => `(${a}\\;${b})`).join("")} />
              ) : (
                "0 个对换"
              )}
              {" — "}
              <span className={result.isEven ? "badge-ok" : "text-amber text-strong"}>
                共 {result.transpositions.length} 个对换（
                {result.isEven ? (
                  <>
                    偶置换 <MathTex tex="\in A_n,\; \operatorname{sgn} = +1" />
                  </>
                ) : (
                  <>
                    奇置换 <MathTex tex="\notin A_n,\; \operatorname{sgn} = -1" />
                  </>
                )}
                ）
              </span>
            </div>
            <div className="lab-section-gap">
              <strong>有向轨道环图（每个点入度 = 出度 = 1，天然分解为不相交有向环）：</strong>
              <div className="perm-svg-wrap">
                <svg
                  className="perm-svg"
                  viewBox="-156 -128 312 256"
                  role="img"
                  aria-label={`对称群 S_${n} 置换有向环图`}
                >
                  <defs>
                    <marker
                      id="perm-arrow"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="5.5"
                      markerHeight="5.5"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
                    </marker>
                    <marker
                      id="perm-loop-arrow"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="5"
                      markerHeight="5"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--border-strong)" />
                    </marker>
                  </defs>
                  {Array.from({ length: n }, (_, i) => {
                    const angle1 = (2 * Math.PI * i) / n - Math.PI / 2;
                    const ux = Math.cos(angle1);
                    const uy = Math.sin(angle1);
                    const tx = -uy;
                    const ty = ux;
                    const x1 = 74 * ux;
                    const y1 = 74 * uy;
                    const target = result.perm[i];
                    if (target === i) {
                      // Directed self-loop exiting and re-entering the fixed-point node along the outward normal
                      const sx = x1 + ux * 12 + tx * 8;
                      const sy = y1 + uy * 12 + ty * 8;
                      const ex = x1 + ux * 13 - tx * 8;
                      const ey = y1 + uy * 13 - ty * 8;
                      const c1x = x1 + ux * 36 + tx * 22;
                      const c1y = y1 + uy * 36 + ty * 22;
                      const c2x = x1 + ux * 36 - tx * 22;
                      const c2y = y1 + uy * 36 - ty * 22;
                      return (
                        <path
                          key={`loop-${i}`}
                          d={`M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`}
                          className="perm-self-loop"
                          markerEnd="url(#perm-loop-arrow)"
                        />
                      );
                    }
                    const angle2 = (2 * Math.PI * target) / n - Math.PI / 2;
                    const x2 = 74 * Math.cos(angle2);
                    const y2 = 74 * Math.sin(angle2);
                    const dx = x2 - x1;
                    const dy = y2 - y1;
                    const len = Math.hypot(dx, dy) || 1;
                    const sx = x1 + (dx / len) * 16;
                    const sy = y1 + (dy / len) * 16;
                    const ex = x2 - (dx / len) * 18;
                    const ey = y2 - (dy / len) * 18;
                    const mx = (sx + ex) / 2 - (dy / len) * 16;
                    const my = (sy + ey) / 2 + (dx / len) * 16;
                    return (
                      <path
                        key={`arc-${i}`}
                        d={`M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`}
                        className="perm-arc"
                        markerEnd="url(#perm-arrow)"
                      />
                    );
                  })}
                  {Array.from({ length: n }, (_, i) => {
                    const angle = (2 * Math.PI * i) / n - Math.PI / 2;
                    const x = 74 * Math.cos(angle);
                    const y = 74 * Math.sin(angle);
                    const isFixed = result.perm[i] === i;
                    return (
                      <g
                        key={`node-${i}`}
                        className={`perm-node ${isFixed ? "perm-node--fixed" : ""}`}
                      >
                        <circle cx={x} cy={y} r="14" />
                        <text x={x} y={y + 4} textAnchor="middle">
                          {i + 1}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
            <div className="lab-section-gap">
              <strong>从右向左逐点追踪轨迹：</strong>
              <div className="lab-trace">
                {result.steps.map((s, idx) => (
                  <div key={idx}>
                    <MathText text={s} />
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </LabBox>
  );
}
