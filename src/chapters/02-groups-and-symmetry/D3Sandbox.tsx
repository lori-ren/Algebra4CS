import { useState } from "react";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import { D3_BY_KEY, mulD3, type D3Key } from "./d3Math";
import "./D3Labs.scss";

const SLOTS = [
  { x: 0, y: -72 },
  { x: 62.35, y: 36 },
  { x: -62.35, y: 36 },
];

const VERTEX_COLORS = ["#4f46e5", "#059669", "#e11d48"];
const MAX_VISIBLE_OPS = 14;

interface SandboxState {
  curKey: D3Key;
  // Folded prefix preserves exact algebraic product when operation history exceeds MAX_VISIBLE_OPS.
  prefixKey: D3Key | null;
  history: D3Key[];
}

const INITIAL_STATE: SandboxState = {
  curKey: "e",
  prefixKey: null,
  history: [],
};

export function D3Sandbox() {
  const [state, setState] = useState<SandboxState>(INITIAL_STATE);
  const { curKey, prefixKey, history } = state;

  const el = D3_BY_KEY[curKey];
  const invEl = D3_BY_KEY[el.inv];
  const isFlipped = curKey.startsWith("s");

  const applyOp = (opKey: D3Key) => {
    setState((prev) => {
      const nextCur = mulD3(opKey, prev.curKey);
      if (prev.history.length < MAX_VISIBLE_OPS) {
        return {
          curKey: nextCur,
          prefixKey: prev.prefixKey,
          history: [...prev.history, opKey],
        };
      }
      const [oldest, ...rest] = prev.history;
      const nextPrefix = prev.prefixKey ? mulD3(oldest, prev.prefixKey) : oldest;
      return {
        curKey: nextCur,
        prefixKey: nextPrefix,
        history: [...rest, opKey],
      };
    });
  };

  const reset = () => {
    setState(INITIAL_STATE);
  };

  const runPair = (first: D3Key, second: D3Key) => {
    const afterFirst = mulD3(first, "e");
    const finalKey = mulD3(second, afterFirst);
    setState({
      curKey: finalKey,
      prefixKey: null,
      history: [first, second],
    });
  };

  const vertexPos = [0, 1, 2].map((vIdx) => {
    const slotIdx = el.from.indexOf(vIdx);
    return SLOTS[slotIdx];
  });

  return (
    <LabBox
      tag="交互实验"
      title={
        <>
          正三角形对称群 <MathTex tex="D_3" /> 变换沙盒
        </>
      }
      note="非交换群"
      action={
        <button className="btn btn-sm" type="button" onClick={reset}>
          重置为单位元 <MathTex tex="e" />
        </button>
      }
    >
      <div className="d3-stage">
        <div className="d3-svg-box">
          <svg
            viewBox="-110 -105 220 205"
            width="210"
            height="196"
            aria-label="正三角形对称变换可视化"
          >
            <line
              x1="0"
              y1="-92"
              x2="0"
              y2="82"
              stroke="var(--border-strong)"
              strokeDasharray="4 4"
              strokeWidth="1.5"
            />
            <text x="5" y="-82" fontSize="10" fill="var(--text-faint)" fontFamily="monospace">
              翻转轴 s
            </text>
            <text x="0" y="-92" textAnchor="middle" fontSize="10" fill="var(--text-faint)" dy="-3">
              顶部槽位
            </text>
            <text x="86" y="64" textAnchor="middle" fontSize="10" fill="var(--text-faint)">
              右下
            </text>
            <text x="-86" y="64" textAnchor="middle" fontSize="10" fill="var(--text-faint)">
              左下
            </text>

            <polygon
              points="0,-72 62.35,36 -62.35,36"
              fill={isFlipped ? "var(--rose-soft)" : "var(--accent-soft)"}
              stroke={isFlipped ? "var(--rose)" : "var(--accent)"}
              strokeWidth="3"
              strokeLinejoin="round"
            />

            {[0, 1, 2].map((vIdx) => (
              <g key={vIdx} transform={`translate(${vertexPos[vIdx].x}, ${vertexPos[vIdx].y})`}>
                <circle r="15" fill={VERTEX_COLORS[vIdx]} />
                <text
                  textAnchor="middle"
                  dy="5"
                  fill="#fff"
                  fontWeight="700"
                  fontSize="14"
                  fontFamily="monospace"
                >
                  {vIdx + 1}
                </text>
              </g>
            ))}
          </svg>
          <div className="d3-state-badge">
            当前等价群元素：
            <MathTex tex={el.tex} />
          </div>
        </div>

        <div>
          <div className="d3-prompt">
            点击按钮向当前三角形追加操作（左乘新操作），或用快捷组合对比 <MathTex tex="r \cdot s" />{" "}
            与 <MathTex tex="s \cdot r" />：
          </div>
          <div className="lab-controls lab-controls--tight">
            <button className="btn btn-primary btn-sm" type="button" onClick={() => applyOp("r")}>
              旋转 <MathTex tex="120^\circ" /> (<MathTex tex="r" />)
            </button>
            <button className="btn btn-primary btn-sm" type="button" onClick={() => applyOp("s")}>
              沿纵轴翻转 (<MathTex tex="s" />)
            </button>
            <button
              className="btn btn-sm"
              type="button"
              onClick={() => {
                if (curKey !== "e") applyOp(el.inv);
              }}
            >
              一键撤销当前总变换 (<MathTex tex="g^{-1}" />)
            </button>
          </div>
          <div className="lab-controls lab-controls--compact">
            <button className="btn btn-sm" type="button" onClick={() => runPair("s", "r")}>
              对比演示：先 <MathTex tex="s" /> 后 <MathTex tex="r" /> (<MathTex tex="r \cdot s" />)
            </button>
            <button className="btn btn-sm" type="button" onClick={() => runPair("r", "s")}>
              对比演示：先 <MathTex tex="r" /> 后 <MathTex tex="s" /> (<MathTex tex="s \cdot r" />)
            </button>
          </div>

          <div className="lab-output">
            <div>
              <strong>等价元素：</strong>
              <MathTex tex={el.tex} /> — {el.desc}
            </div>
            <div>
              <strong>朝向状态：</strong>
              {isFlipped ? (
                <span className="text-rose">背面朝上（经历了奇数次翻转）</span>
              ) : (
                <span className="text-accent">正面朝上（纯旋转）</span>
              )}
            </div>
            <div>
              <strong>槽位排布（顶部、右下、左下）：</strong>
              <code>[{el.from.map((i) => i + 1).join(", ")}]</code>
            </div>
            <div>
              <strong>元素的阶 / 逆元：</strong>连续重复 <strong>{el.order}</strong> 次回到{" "}
              <MathTex tex="e" />
              ；逆元 <MathTex tex={`(${el.tex})^{-1} = ${invEl.tex}`} />
            </div>
          </div>

          <div className="d3-history-label">
            操作栈（从右向左复合，最近一次在最左侧；超过 {MAX_VISIBLE_OPS}{" "}
            步时最右侧以合成元素折合保留精确乘积）：
          </div>
          <div className="d3-history-chips">
            {history.length > 0 ? (
              <>
                {history
                  .slice()
                  .reverse()
                  .map((k, idx) => (
                    <span key={idx} className="d3-history-step">
                      {idx > 0 && (
                        <span className="text-faint">
                          <MathTex tex="\circ" />
                        </span>
                      )}
                      <span className="d3-chip">
                        <MathTex tex={D3_BY_KEY[k].tex} />
                      </span>
                    </span>
                  ))}
                {prefixKey && (
                  <span className="d3-history-step">
                    <span className="text-faint">
                      <MathTex tex="\circ" />
                    </span>
                    <span className="d3-chip d3-chip--folded" title="更早操作已按群乘法折合">
                      [前序 = <MathTex tex={D3_BY_KEY[prefixKey].tex} />]
                    </span>
                  </span>
                )}
              </>
            ) : (
              <span className="d3-chip d3-chip--empty">
                <MathTex tex="e" />
                （空操作栈）
              </span>
            )}
          </div>
        </div>
      </div>
    </LabBox>
  );
}
