import { useState } from "react";
import { LabBox } from "@/components/LabBox";
import "./HomomorphismLabs.scss";

type DiagramTab = "first" | "diamond" | "correspondence";

// Interactive SVG commutative & lattice diagrams for the Four Isomorphism Theorems.
export function IsomorphismDiagramsLab() {
  const [tab, setTab] = useState<DiagramTab>("first");
  const [correspSelected, setCorrespSelected] = useState<"z12" | "2z" | "3z" | "6z">("2z");

  const correspInfo: Record<
    "z12" | "2z" | "3z" | "6z",
    { upLabel: string; downLabel: string; index: number; desc: string }
  > = {
    z12: {
      upLabel: "ℤ₁₂（12 阶）",
      downLabel: "ℤ₁₂ / ⟨6⟩ ≅ ℤ₆（6 阶）",
      index: 1,
      desc: "整群对应商群自身，指数 [G : G] = 1。",
    },
    "2z": {
      upLabel: "⟨2⟩ = {0,2,4,6,8,10}（6 阶）",
      downLabel: "⟨2⟩ / ⟨6⟩ = {0, 2, 4} mod 6（3 阶）",
      index: 2,
      desc: "包含 N = ⟨6⟩ 的 6 阶子群，压扁 N（2 阶）后精确变成商群 ℤ₆ 中唯一的 3 阶子群，指数保持 2 不变！",
    },
    "3z": {
      upLabel: "⟨3⟩ = {0,3,6,9}（4 阶）",
      downLabel: "⟨3⟩ / ⟨6⟩ = {0, 3} mod 6（2 阶）",
      index: 3,
      desc: "包含 N = ⟨6⟩ 的 4 阶子群，压扁 N 后对应 ℤ₆ 中唯一的 2 阶子群，指数保持 3 不变。",
    },
    "6z": {
      upLabel: "N = ⟨6⟩ = {0, 6}（2 阶正规核）",
      downLabel: "N / N = {[0]₆}（1 阶平凡子群）",
      index: 6,
      desc: "核 N 本身被压成商群里的单位元 {e}；任何不包含 N 的子群（如 ⟨4⟩ = {0,4,8}）不参与此对应。",
    },
  };

  return (
    <LabBox title="📐 交互图示：第一、第二（钻石）与第四（格对应）同构定理几何图解" tag="交互图示">
      <div className="lab-controls">
        <button
          type="button"
          className={`btn btn-sm ${tab === "first" ? "active" : ""}`}
          onClick={() => setTab("first")}
        >
          第一同构定理：交换三角形 φ = ι ∘ φ̄ ∘ π
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === "diamond" ? "active" : ""}`}
          onClick={() => setTab("diamond")}
        >
          第二同构定理：钻石子群格（D₄ 实景）
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === "correspondence" ? "active" : ""}`}
          onClick={() => setTab("correspondence")}
        >
          第四同构定理：ℤ₁₂ → ℤ₁₂/⟨6⟩ 格对应
        </button>
      </div>

      {tab === "first" && (
        <div className="iso-diagram-wrap">
          <svg
            className="iso-svg"
            viewBox="0 0 500 205"
            role="img"
            aria-label="第一同构定理交换图分解 G -> G/K -> Im(φ) -> H"
          >
            <defs>
              <marker
                id="iso-arrow"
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
                id="iso-arrow-green"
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

            <g className="iso-box">
              <rect x="26" y="24" width="90" height="44" rx="8" />
              <text x="71" y="51" textAnchor="middle">
                原群 G
              </text>
            </g>
            <g className="iso-box">
              <rect x="384" y="24" width="90" height="44" rx="8" />
              <text x="429" y="51" textAnchor="middle">
                陪域 H
              </text>
            </g>
            <g className="iso-box iso-box--accent">
              <rect x="92" y="138" width="122" height="44" rx="8" />
              <text x="153" y="165" textAnchor="middle">
                商群 G / ker(φ)
              </text>
            </g>
            <g className="iso-box iso-box--green">
              <rect x="292" y="138" width="116" height="44" rx="8" />
              <text x="350" y="165" textAnchor="middle">
                像集 Im(φ)
              </text>
            </g>

            {/* Top direct homomorphism φ */}
            <line
              x1="118"
              y1="46"
              x2="378"
              y2="46"
              className="iso-edge"
              markerEnd="url(#iso-arrow)"
            />
            <text x="250" y="36" textAnchor="middle" className="iso-edge-label">
              同态 φ（直接压缩并嵌入）
            </text>

            {/* Left projection π */}
            <line
              x1="86"
              y1="70"
              x2="132"
              y2="132"
              className="iso-edge"
              markerEnd="url(#iso-arrow)"
            />
            <text x="72" y="112" textAnchor="middle" className="iso-edge-label">
              满投射 π
            </text>

            {/* Bottom isomorphism φ̄ */}
            <line
              x1="216"
              y1="160"
              x2="286"
              y2="160"
              className="iso-edge iso-edge--green"
              markerEnd="url(#iso-arrow-green)"
            />
            <text
              x="251"
              y="150"
              textAnchor="middle"
              className="iso-edge-label iso-edge-label--green"
            >
              ≅ 同构 φ̄
            </text>

            {/* Right inclusion ι */}
            <line
              x1="368"
              y1="136"
              x2="414"
              y2="74"
              className="iso-edge"
              markerEnd="url(#iso-arrow)"
            />
            <text x="424" y="112" textAnchor="middle" className="iso-edge-label">
              单嵌入 ι
            </text>
          </svg>
          <div className="lab-note">
            任意群同态 φ 均可标准拆解为三阶段流水线：先由 π 按核折叠等价元（满射），再经 φ̄
            做无损结构重命名（双射同构），最后由包含映射 ι 嵌入陪域 H（单射；当 φ 满射时 Im(φ) =
            H）。
          </div>
        </div>
      )}

      {tab === "diamond" && (
        <div className="iso-diagram-wrap">
          <svg
            className="iso-svg"
            viewBox="0 0 480 258"
            role="img"
            aria-label="第二同构定理钻石子群格"
          >
            {/* Edges: parallel opposite pairs colored identically */}
            <line x1="240" y1="54" x2="128" y2="104" className="iso-edge" />
            <line x1="240" y1="54" x2="352" y2="104" className="iso-edge iso-edge--green" />
            <line x1="128" y1="136" x2="240" y2="180" className="iso-edge iso-edge--green" />
            <line x1="352" y1="136" x2="240" y2="180" className="iso-edge" />

            <text x="336" y="72" className="iso-edge-label iso-edge-label--green">
              商群 HN / N
            </text>
            <text x="140" y="172" textAnchor="end" className="iso-edge-label iso-edge-label--green">
              商群 H / (H ∩ N)
            </text>

            <g className="iso-box iso-box--accent">
              <rect x="150" y="16" width="180" height="38" rx="8" />
              <text x="240" y="39" textAnchor="middle">
                HN = D₄（8 阶）
              </text>
            </g>
            <g className="iso-box">
              <rect x="26" y="100" width="136" height="38" rx="8" />
              <text x="94" y="123" textAnchor="middle">
                H = ⟨r², s⟩（4 阶）
              </text>
            </g>
            <g className="iso-box">
              <rect x="318" y="100" width="136" height="38" rx="8" />
              <text x="386" y="123" textAnchor="middle">
                N = ⟨r⟩ ◁ D₄（4 阶）
              </text>
            </g>
            <g className="iso-box iso-box--green">
              <rect x="148" y="176" width="184" height="38" rx="8" />
              <text x="240" y="199" textAnchor="middle">
                H ∩ N = ⟨r²⟩（2 阶）
              </text>
            </g>

            <text
              x="240"
              y="242"
              textAnchor="middle"
              className="iso-edge-label iso-edge-label--green"
            >
              两条绿色平行边对应的商群同构：HN / N ≅ H / (H ∩ N)
            </text>
          </svg>
          <div className="lab-note">
            实景示例（G = D₄）：取子群 H = {"{e, r², s, sr²}"} 与正规旋转子群 N = ⟨r⟩，两者交出 H ∩
            N = {"{e, r²}"}（2 阶），并生成 HN = D₄（8 阶）。两条绿色对边分别对应 D₄/⟨r⟩ ≅ ℤ₂ 与
            H/⟨r²⟩ ≅ ℤ₂！
          </div>
        </div>
      )}

      {tab === "correspondence" && (
        <div className="iso-diagram-wrap">
          <div className="lab-controls lab-controls--tight">
            <span className="lab-note">
              点击上方格中任意包含 N = ⟨6⟩ 的子群，高亮它在商群 ℤ₁₂/⟨6⟩ ≅ ℤ₆ 中的像：
            </span>
            {(["z12", "2z", "3z", "6z"] as const).map((k) => (
              <button
                key={k}
                type="button"
                className={`btn btn-sm ${correspSelected === k ? "active" : ""}`}
                onClick={() => setCorrespSelected(k)}
              >
                {correspInfo[k].upLabel}
              </button>
            ))}
          </div>

          <svg
            className="iso-svg"
            viewBox="0 0 500 220"
            role="group"
            aria-label="第四同构定理子群格保序对应图"
          >
            <text x="128" y="20" textAnchor="middle" className="iso-col-title">
              G = ℤ₁₂ 中包含 N = ⟨6⟩ 的子群格
            </text>
            <text x="374" y="20" textAnchor="middle" className="iso-col-title">
              商群 ℤ₁₂ / ⟨6⟩ ≅ ℤ₆ 的全部子群格
            </text>

            {/* Left lattice edges */}
            <line x1="128" y1="62" x2="72" y2="112" className="iso-edge" />
            <line x1="128" y1="62" x2="184" y2="112" className="iso-edge" />
            <line x1="72" y1="142" x2="128" y2="178" className="iso-edge" />
            <line x1="184" y1="142" x2="128" y2="178" className="iso-edge" />

            {/* Right lattice edges */}
            <line x1="374" y1="62" x2="318" y2="112" className="iso-edge" />
            <line x1="374" y1="62" x2="430" y2="112" className="iso-edge" />
            <line x1="318" y1="142" x2="374" y2="178" className="iso-edge" />
            <line x1="430" y1="142" x2="374" y2="178" className="iso-edge" />

            {/* Bridge dashed link for selected pair */}
            {correspSelected === "z12" && (
              <line x1="168" y1="48" x2="334" y2="48" className="iso-bridge" />
            )}
            {correspSelected === "2z" && (
              <line x1="108" y1="126" x2="282" y2="126" className="iso-bridge" />
            )}
            {correspSelected === "3z" && (
              <line x1="220" y1="126" x2="394" y2="126" className="iso-bridge" />
            )}
            {correspSelected === "6z" && (
              <line x1="168" y1="192" x2="334" y2="192" className="iso-bridge" />
            )}

            {/* Left nodes */}
            {(
              [
                { id: "z12", x: 128, y: 48, text: "ℤ₁₂ (12)" },
                { id: "2z", x: 72, y: 126, text: "⟨2⟩ (6)" },
                { id: "3z", x: 184, y: 126, text: "⟨3⟩ (4)" },
                { id: "6z", x: 128, y: 192, text: "N=⟨6⟩ (2)" },
              ] as const
            ).map((n) => (
              <g
                key={n.id}
                className={`iso-box iso-box--click ${correspSelected === n.id ? "iso-box--active" : ""}`}
                onClick={() => setCorrespSelected(n.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setCorrespSelected(n.id);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-pressed={correspSelected === n.id}
                aria-label={`高亮原群子群 ${n.text}`}
              >
                <rect x={n.x - 42} y={n.y - 16} width="84" height="32" rx="7" />
                <text x={n.x} y={n.y + 4} textAnchor="middle">
                  {n.text}
                </text>
              </g>
            ))}

            {/* Right nodes */}
            {(
              [
                { id: "z12", x: 374, y: 48, text: "ℤ₆ (6)" },
                { id: "2z", x: 318, y: 126, text: "⟨2⟩₆ (3)" },
                { id: "3z", x: 430, y: 126, text: "⟨3⟩₆ (2)" },
                { id: "6z", x: 374, y: 192, text: "{0} (1)" },
              ] as const
            ).map((n) => (
              <g
                key={`r-${n.id}`}
                className={`iso-box iso-box--click ${correspSelected === n.id ? "iso-box--active" : ""}`}
                onClick={() => setCorrespSelected(n.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setCorrespSelected(n.id);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-pressed={correspSelected === n.id}
                aria-label={`高亮商群子群 ${n.text}`}
              >
                <rect x={n.x - 42} y={n.y - 16} width="84" height="32" rx="7" />
                <text x={n.x} y={n.y + 4} textAnchor="middle">
                  {n.text}
                </text>
              </g>
            ))}
          </svg>

          <div className="lab-output lab-output--spaced">
            <div>
              <strong>保序对应：</strong>
              {correspInfo[correspSelected].upLabel} ⟷ {correspInfo[correspSelected].downLabel}
              （指数保持 ={" "}
              <span className="text-accent text-strong">{correspInfo[correspSelected].index}</span>
              ）
            </div>
            <div className="lab-note">{correspInfo[correspSelected].desc}</div>
          </div>
        </div>
      )}
    </LabBox>
  );
}
