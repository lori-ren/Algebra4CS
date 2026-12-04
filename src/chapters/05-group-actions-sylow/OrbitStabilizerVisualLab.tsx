import { useMemo, useState } from "react";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import "./ActionSylowLabs.scss";

type SquareColoring = [0 | 1, 0 | 1, 0 | 1, 0 | 1]; // vertices 0(TL), 1(TR), 2(BR), 3(BL)

interface D4Element {
  id: string;
  tex: string;
  suffix: string;
  desc: string;
  apply: (c: SquareColoring) => SquareColoring;
  cycles: number[][]; // 0-indexed vertex cycles
}

// D4 acting on vertex colorings of a square: vertices indexed clockwise 0(TL), 1(TR), 2(BR), 3(BL).
// Action convention: (g·f)(v) = f(g^{-1}(v)) — for visual simplicity we map vertex i -> new position perm[i].
const D4_ELEMENTS: D4Element[] = [
  {
    id: "e",
    tex: "e",
    suffix: " (0°)",
    desc: "恒等变换：4 个 1-轮换，所有 16 种染色均不动",
    apply: ([a, b, c, d]) => [a, b, c, d],
    cycles: [[0], [1], [2], [3]],
  },
  {
    id: "r",
    tex: "r",
    suffix: " (90°)",
    desc: "顺时针转 90°：1 个 4-轮换 (0 1 2 3)，仅全白/全黑不动",
    apply: ([a, b, c, d]) => [d, a, b, c],
    cycles: [[0, 1, 2, 3]],
  },
  {
    id: "r2",
    tex: "r^2",
    suffix: " (180°)",
    desc: "旋转 180°：2 个 2-轮换 (0 2)(1 3)，对角同色即不动",
    apply: ([a, b, c, d]) => [c, d, a, b],
    cycles: [
      [0, 2],
      [1, 3],
    ],
  },
  {
    id: "r3",
    tex: "r^3",
    suffix: " (270°)",
    desc: "顺时针转 270°：1 个 4-轮换 (0 3 2 1)，仅全白/全黑不动",
    apply: ([a, b, c, d]) => [b, c, d, a],
    cycles: [[0, 3, 2, 1]],
  },
  {
    id: "sv",
    tex: "s_v",
    suffix: "（竖轴翻转）",
    desc: "左右翻转：2 个 2-轮换 (0 1)(3 2)",
    apply: ([a, b, c, d]) => [b, a, d, c],
    cycles: [
      [0, 1],
      [3, 2],
    ],
  },
  {
    id: "sh",
    tex: "s_h",
    suffix: "（横轴翻转）",
    desc: "上下翻转：2 个 2-轮换 (0 3)(1 2)",
    apply: ([a, b, c, d]) => [d, c, b, a],
    cycles: [
      [0, 3],
      [1, 2],
    ],
  },
  {
    id: "sd1",
    tex: "s_{d1}",
    suffix: "（主对角翻转）",
    desc: "过 0-2 对角线翻转：2 个 1-轮换 + 1 个 2-轮换 (0)(2)(1 3)",
    apply: ([a, b, c, d]) => [a, d, c, b],
    cycles: [[0], [2], [1, 3]],
  },
  {
    id: "sd2",
    tex: "s_{d2}",
    suffix: "（副对角翻转）",
    desc: "过 1-3 对角线翻转：2 个 1-轮换 + 1 个 2-轮换 (1)(3)(0 2)",
    apply: ([a, b, c, d]) => [c, b, a, d],
    cycles: [[1], [3], [0, 2]],
  },
];

const ALL_COLORINGS: SquareColoring[] = Array.from({ length: 16 }, (_, mask) => [
  ((mask >> 3) & 1) as 0 | 1,
  ((mask >> 2) & 1) as 0 | 1,
  ((mask >> 1) & 1) as 0 | 1,
  (mask & 1) as 0 | 1,
]);

function keyOf(c: SquareColoring): string {
  return c.join("");
}

function MiniSquareSvg({ coloring, highlight }: { coloring: SquareColoring; highlight?: boolean }) {
  const pts = [
    { x: 14, y: 14 },
    { x: 46, y: 14 },
    { x: 46, y: 46 },
    { x: 14, y: 46 },
  ];
  return (
    <svg
      className={`sq-mini-svg ${highlight ? "sq-mini-svg--hl" : ""}`}
      viewBox="0 0 60 60"
      role="img"
      aria-label={`正方形染色 ${coloring.join("")}`}
    >
      <rect x="14" y="14" width="32" height="32" className="sq-frame" />
      {pts.map((pt, i) => (
        <circle
          key={i}
          cx={pt.x}
          cy={pt.y}
          r="7.5"
          className={coloring[i] === 1 ? "sq-bead sq-bead--dark" : "sq-bead sq-bead--light"}
        />
      ))}
    </svg>
  );
}

// Interactive SVG lab showing D4 orbits, stabilizers, and Burnside double-counting on 2-colored squares.
export function OrbitStabilizerVisualLab() {
  const [selectedMask, setSelectedMask] = useState<number>(0b1100); // adjacent 2 black
  const [selectedGId, setSelectedGId] = useState<string>("r2");

  const currentColoring = ALL_COLORINGS[selectedMask];
  const selectedG = D4_ELEMENTS.find((g) => g.id === selectedGId) ?? D4_ELEMENTS[0];

  const analysis = useMemo(() => {
    const orbitMap = new Map<string, SquareColoring>();
    const stabilizer: D4Element[] = [];

    for (const g of D4_ELEMENTS) {
      const img = g.apply(currentColoring);
      const k = keyOf(img);
      if (!orbitMap.has(k)) orbitMap.set(k, img);
      if (k === keyOf(currentColoring)) stabilizer.push(g);
    }

    const fixedBySelectedG = ALL_COLORINGS.filter((c) => keyOf(selectedG.apply(c)) === keyOf(c));

    return {
      orbit: [...orbitMap.values()],
      stabilizer,
      fixedBySelectedG,
    };
  }, [currentColoring, selectedG]);

  const toggleVertex = (idx: number) => {
    const bit = 1 << (3 - idx);
    setSelectedMask((prev) => prev ^ bit);
  };

  return (
    <LabBox
      tag="证明图解"
      title={
        <>
          <MathTex tex="D_4" /> 作用在正方形染色上的轨道-稳定子守恒与 Burnside 双向计数
        </>
      }
      note="染色实验"
    >
      <div className="os-grid">
        <div className="os-card">
          <div className="os-card-title">
            ① 点击正方形 4 个顶点自由涂色（状态 <MathTex tex="x \in X" />）
          </div>
          <div className="os-main-svg-wrap">
            <svg
              className="os-main-svg"
              viewBox="0 0 180 180"
              role="group"
              aria-label="可点击染色的正方形顶点"
            >
              <rect x="40" y="40" width="100" height="100" className="sq-frame" />
              {[
                { x: 40, y: 40, idx: 0 },
                { x: 140, y: 40, idx: 1 },
                { x: 140, y: 140, idx: 2 },
                { x: 40, y: 140, idx: 3 },
              ].map((v) => {
                const isDark = currentColoring[v.idx] === 1;
                return (
                  <g
                    key={v.idx}
                    className="os-vertex-btn"
                    onClick={() => toggleVertex(v.idx)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleVertex(v.idx);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-pressed={isDark}
                    aria-label={`切换顶点 ${v.idx} 颜色（当前为${isDark ? "深色" : "浅色"}）`}
                  >
                    <circle
                      cx={v.x}
                      cy={v.y}
                      r="18"
                      className={isDark ? "sq-bead sq-bead--dark" : "sq-bead sq-bead--light"}
                    />
                    <text
                      x={v.x}
                      y={v.y + 4}
                      textAnchor="middle"
                      className={isDark ? "sq-label--dark" : "sq-label--light"}
                    >
                      {v.idx}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="lab-controls lab-controls--tight">
            {[0, 1, 2, 3].map((idx) => {
              const isDark = currentColoring[idx] === 1;
              return (
                <button
                  key={idx}
                  type="button"
                  className={`btn btn-sm ${isDark ? "active" : ""}`}
                  aria-pressed={isDark}
                  onClick={() => toggleVertex(idx)}
                >
                  顶点 {idx}：{isDark ? "黑" : "白"}
                </button>
              );
            })}
          </div>
          <div className="lab-output">
            <div>
              <strong>轨道-稳定子守恒核验：</strong>
              <MathTex
                tex={`|D_4| = 8 = |D_4 \\cdot x| \\times |(D_4)_x| = ${analysis.orbit.length} \\times ${analysis.stabilizer.length}`}
              />
            </div>
            <div className="lab-item-gap">
              <strong>
                稳定子 <MathTex tex="(D_4)_x" />
                （保持当前涂色不变的对称操作）：
              </strong>
              <MathTex tex={`\\{${analysis.stabilizer.map((g) => g.tex).join(", ")}\\}`} />
            </div>
          </div>
        </div>

        <div className="os-card">
          <div className="os-card-title">
            ② 当前状态的整条轨道 <MathTex tex="D_4 \cdot x" />
            （共 {analysis.orbit.length} 种等价涂色）
          </div>
          <div className="os-mini-row">
            {analysis.orbit.map((c) => (
              <div key={keyOf(c)} className="os-mini-item">
                <MiniSquareSvg coloring={c} highlight={keyOf(c) === keyOf(currentColoring)} />
              </div>
            ))}
          </div>

          <div className="os-card-title os-card-title--spaced">
            ③ Burnside 双向计数：固定群元素 <MathTex tex="g" />
            ，查看不动点集 <MathTex tex="X^g" />
          </div>
          <div className="lab-controls lab-controls--tight">
            {D4_ELEMENTS.map((g) => (
              <button
                key={g.id}
                type="button"
                className={`btn btn-sm ${g.id === selectedG.id ? "active" : ""}`}
                onClick={() => setSelectedGId(g.id)}
              >
                <MathTex tex={g.tex} />
              </button>
            ))}
          </div>
          <div className="lab-note">
            <strong>
              <MathTex tex={selectedG.tex} />
              {selectedG.suffix}
            </strong>
            ：{selectedG.desc} <MathTex tex="\implies" />{" "}
            <MathTex
              tex={`|X^{${selectedG.tex}}| = 2^{${selectedG.cycles.length}} = ${analysis.fixedBySelectedG.length}`}
            />
          </div>
          <div className="os-mini-row">
            {analysis.fixedBySelectedG.map((c) => (
              <div key={keyOf(c)} className="os-mini-item">
                <MiniSquareSvg coloring={c} highlight={keyOf(c) === keyOf(currentColoring)} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </LabBox>
  );
}
