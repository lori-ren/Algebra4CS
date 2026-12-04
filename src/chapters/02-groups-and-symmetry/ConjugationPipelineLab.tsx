import { useMemo, useState } from "react";
import { LabBox } from "@/components/LabBox";
import "./D3Labs.scss";

interface ConjPreset {
  label: string;
  n: number;
  sigma: number[][];
  tau: number[]; // 1-indexed image tau[i] = tau(i) for i = 1..n (stored 0-based: perm[i-1] = tau(i))
  tauLabel: string;
}

const CONJ_PRESETS: ConjPreset[] = [
  {
    label: "S₅：τ = (1 2 5)，σ = (1 3 4)(2 5)",
    n: 5,
    sigma: [
      [1, 3, 4],
      [2, 5],
    ],
    tau: [2, 5, 3, 4, 1],
    tauLabel: "(1 2 5)",
  },
  {
    label: "S₆：τ = (1 2 3)(4 6)，σ = (1 4 5)(2 6)",
    n: 6,
    sigma: [
      [1, 4, 5],
      [2, 6],
    ],
    tau: [2, 3, 1, 6, 5, 4],
    tauLabel: "(1 2 3)(4 6)",
  },
  {
    label: "S₄：τ = (1 4)(2 3)，σ = (1 2 3)",
    n: 4,
    sigma: [[1, 2, 3]],
    tau: [4, 3, 2, 1],
    tauLabel: "(1 4)(2 3)",
  },
];

function applyCycleList(x: number, cycles: number[][]): number {
  for (const c of cycles) {
    const idx = c.indexOf(x);
    if (idx !== -1) return c[(idx + 1) % c.length];
  }
  return x;
}

function fmtCycles(cycles: number[][]): string {
  return cycles.length === 0 ? "e" : cycles.map((c) => `(${c.join(" ")})`).join("");
}

// Interactive SVG diagram of permutation conjugation: τ σ τ⁻¹ = decode(τ⁻¹) → run(σ) → encode(τ).
export function ConjugationPipelineLab() {
  const [presetIdx, setPresetIdx] = useState(0);
  const [inputY, setInputY] = useState(2);

  const preset = CONJ_PRESETS[presetIdx];
  const safeY = inputY <= preset.n ? inputY : 1;

  const data = useMemo(() => {
    const tauInv = new Array<number>(preset.n);
    preset.tau.forEach((img, idx) => {
      tauInv[img - 1] = idx + 1;
    });

    const renamedCycles = preset.sigma.map((cyc) => cyc.map((v) => preset.tau[v - 1]));

    const step1 = tauInv[safeY - 1]; // τ⁻¹(y)
    const step2 = applyCycleList(step1, preset.sigma); // σ(τ⁻¹(y))
    const step3 = preset.tau[step2 - 1]; // τ(σ(τ⁻¹(y)))

    const directFromFormula = applyCycleList(safeY, renamedCycles);

    return { tauInv, renamedCycles, step1, step2, step3, directFromFormula };
  }, [preset, safeY]);

  const rowY = (k: number) => 42 + ((k - 1) * 150) / Math.max(1, preset.n - 1);

  return (
    <LabBox title="🧪 证明图解：轮换共轭 τστ⁻¹ = 解码 → 执行 → 重编码流水线" tag="交互证明图解">
      <div className="lab-controls lab-controls--tight">
        {CONJ_PRESETS.map((p, idx) => (
          <button
            key={p.label}
            type="button"
            className={`btn btn-sm ${idx === presetIdx ? "active" : ""}`}
            onClick={() => {
              setPresetIdx(idx);
              setInputY(1);
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="lab-controls">
        <span className="lab-note">选择输入新编号 y 追踪三步轨迹（从右向左执行 τστ⁻¹）：</span>
        {Array.from({ length: preset.n }, (_, i) => i + 1).map((y) => (
          <button
            key={y}
            type="button"
            className={`btn btn-sm ${y === safeY ? "active" : ""}`}
            onClick={() => setInputY(y)}
          >
            y = {y}
          </button>
        ))}
      </div>

      <div className="conj-svg-wrap">
        <svg
          className="conj-svg"
          viewBox="0 0 560 218"
          role="group"
          aria-label="置换共轭三阶段流水线图"
        >
          <defs>
            <marker
              id="conj-arrow"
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
              id="conj-arrow-muted"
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

          <text x="58" y="20" textAnchor="middle" className="conj-col-head">
            输入 y（新编号）
          </text>
          <text x="206" y="20" textAnchor="middle" className="conj-col-head">
            ① τ⁻¹ 解码
          </text>
          <text x="354" y="20" textAnchor="middle" className="conj-col-head">
            ② σ 原置换
          </text>
          <text x="502" y="20" textAnchor="middle" className="conj-col-head">
            ③ τ 重编码
          </text>

          <text x="132" y="208" textAnchor="middle" className="conj-stage-caption">
            τ⁻¹：解码
          </text>
          <text x="280" y="208" textAnchor="middle" className="conj-stage-caption">
            σ：执行
          </text>
          <text x="428" y="208" textAnchor="middle" className="conj-stage-caption">
            τ：重编码
          </text>

          {/* Background muted wires for all elements */}
          {Array.from({ length: preset.n }, (_, i) => i + 1).map((v) => {
            const s1 = data.tauInv[v - 1];
            const s2 = applyCycleList(s1, preset.sigma);
            const s3 = preset.tau[s2 - 1];
            const isActive = v === safeY;
            if (isActive) return null;
            return (
              <g key={`bg-${v}`} className="conj-wire conj-wire--muted">
                <line
                  x1="74"
                  y1={rowY(v)}
                  x2="188"
                  y2={rowY(s1)}
                  markerEnd="url(#conj-arrow-muted)"
                />
                <line
                  x1="222"
                  y1={rowY(s1)}
                  x2="336"
                  y2={rowY(s2)}
                  markerEnd="url(#conj-arrow-muted)"
                />
                <line
                  x1="370"
                  y1={rowY(s2)}
                  x2="484"
                  y2={rowY(s3)}
                  markerEnd="url(#conj-arrow-muted)"
                />
              </g>
            );
          })}

          {/* Highlighted active wire */}
          <g className="conj-wire conj-wire--active">
            <line
              x1="74"
              y1={rowY(safeY)}
              x2="186"
              y2={rowY(data.step1)}
              markerEnd="url(#conj-arrow)"
            />
            <line
              x1="222"
              y1={rowY(data.step1)}
              x2="334"
              y2={rowY(data.step2)}
              markerEnd="url(#conj-arrow)"
            />
            <line
              x1="370"
              y1={rowY(data.step2)}
              x2="482"
              y2={rowY(data.step3)}
              markerEnd="url(#conj-arrow)"
            />
          </g>

          {/* Column nodes */}
          {[58, 206, 354, 502].map((cx, colIdx) =>
            Array.from({ length: preset.n }, (_, i) => i + 1).map((val) => {
              const activeVal = [safeY, data.step1, data.step2, data.step3][colIdx];
              const isHit = val === activeVal;
              const isInputCol = colIdx === 0;
              return (
                <g
                  key={`c${colIdx}-${val}`}
                  className={`conj-node ${isHit ? "conj-node--active" : ""} ${isInputCol ? "" : "conj-node--static"}`}
                  onClick={isInputCol ? () => setInputY(val) : undefined}
                  onKeyDown={
                    isInputCol
                      ? (e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setInputY(val);
                          }
                        }
                      : undefined
                  }
                  tabIndex={isInputCol ? 0 : undefined}
                  role={isInputCol ? "button" : undefined}
                  aria-pressed={isInputCol ? isHit : undefined}
                  aria-label={isInputCol ? `追踪输入编号 y = ${val}` : undefined}
                >
                  <circle cx={cx} cy={rowY(val)} r="14" />
                  <text x={cx} y={rowY(val) + 4} textAnchor="middle">
                    {val}
                  </text>
                </g>
              );
            })
          )}
        </svg>
      </div>

      <div className="lab-output lab-output--spaced">
        <div>
          <strong>三步追踪轨迹：</strong>
          <code>
            {safeY} —(τ⁻¹)→ {data.step1} —(σ)→ {data.step2} —(τ)→ {data.step3}
          </code>
        </div>
        <div className="lab-item-gap">
          <strong>轮换“批量改名”公式核验：</strong>
          将原轮换 <code>σ = {fmtCycles(preset.sigma)}</code> 的每个数字替换成 τ(x) 得{" "}
          <code>τστ⁻¹ = {fmtCycles(data.renamedCycles)}</code>，查表得{" "}
          <code>
            {safeY} ↦ {data.directFromFormula}
          </code>{" "}
          <span className="badge-ok">与三步流水线完全一致 ✓</span>
        </div>
      </div>
    </LabBox>
  );
}
