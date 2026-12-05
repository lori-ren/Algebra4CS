import { useMemo, useState } from "react";
import { CustomSelect } from "@/components/CustomSelect";
import { InlineMarkdown } from "@/components/InlineMarkdown";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import { buildSemidirectGroup, SEMIDIRECT_PRESETS } from "./structureMath";
import "./StructureLabs.scss";

export function SemidirectBuilderLab() {
  const [presetId, setPresetId] = useState<string>("z3-z2-d3");
  // Start with x = (0, 1) and y = (1, 0) in Z_3 ⋊_2 Z_2 to immediately show the twist
  const [selectedPair, setSelectedPair] = useState<[number, number]>([3, 1]);

  const preset = SEMIDIRECT_PRESETS.find((p) => p.id === presetId) ?? SEMIDIRECT_PRESETS[0];
  const analysis = useMemo(() => buildSemidirectGroup(preset), [preset]);

  const safeI = selectedPair[0] < analysis.order ? selectedPair[0] : 0;
  const safeJ = selectedPair[1] < analysis.order ? selectedPair[1] : 0;
  const elX = analysis.elements[safeI];
  const elY = analysis.elements[safeJ];
  const prodXY = analysis.elements[analysis.table[safeI][safeJ]];
  const prodYX = analysis.elements[analysis.table[safeJ][safeI]];
  const pairCommutes = prodXY.index === prodYX.index;
  const forwardFactor = analysis.actionPowers[elX.b];
  const reverseFactor = analysis.actionPowers[elY.b];
  const forwardTwisted = (forwardFactor * elY.a) % preset.m;
  const reverseTwisted = (reverseFactor * elX.a) % preset.m;
  const forwardNonTrivial = forwardFactor !== 1 && elY.a !== 0;
  const reverseNonTrivial = reverseFactor !== 1 && elX.a !== 0;

  let nonCommuteReason = "正序与反序乘积不同";
  if (!pairCommutes) {
    if (forwardNonTrivial && reverseNonTrivial) {
      nonCommuteReason = "正序与反序乘积不同（两个方向均触发非平凡作用且结果不等）";
    } else if (forwardNonTrivial) {
      nonCommuteReason = "正序与反序乘积不同（正序中左元第二分量对右元第一分量施加了非平凡作用）";
    } else if (reverseNonTrivial) {
      nonCommuteReason = "正序与反序乘积不同（反序中右元第二分量对左元第一分量施加了非平凡作用）";
    }
  }

  const handleSelectPreset = (nextId: string) => {
    setPresetId(nextId);
    const nextPreset = SEMIDIRECT_PRESETS.find((p) => p.id === nextId) ?? SEMIDIRECT_PRESETS[0];
    // Pick a generator of N (1, 0) and a generator of H (0, 1) to immediately highlight the twist
    const idxN = 1 % nextPreset.m;
    const idxH = nextPreset.m;
    setSelectedPair([idxH, idxN]);
  };

  return (
    <LabBox
      tag="交互实验"
      title="半直积 $N \rtimes_\varphi H$ 乘表构造与同构类探测器"
      note="$(a_1, b_1)(a_2, b_2) = (a_1 + r^{b_1} a_2,\; b_1 + b_2)$"
    >
      <div className="lab-controls lab-controls--tight">
        {SEMIDIRECT_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`btn btn-sm ${p.id === preset.id ? "active" : ""}`}
            onClick={() => handleSelectPreset(p.id)}
          >
            <InlineMarkdown text={p.label} />
          </button>
        ))}
      </div>

      <div className="lab-output">
        <div className="lab-output-heading">
          <MathTex
            tex={`\\mathbb{Z}_{${preset.m}} \\rtimes_{${preset.r}} \\mathbb{Z}_{${preset.k}} \\cong ${preset.isomorphismNameTex}`}
          />{" "}
          （阶 {analysis.order}，{analysis.isAbelian ? "阿贝尔群" : "非交换群"}）
        </div>
        <div>
          <strong>自同构作用：</strong>
          <MathTex tex={`\\varphi(b)(a) = ${preset.r}^b \\cdot a \\bmod ${preset.m}`} /> （映射表：
          <MathTex
            tex={analysis.actionPowers
              .map((pow, b) => `\\varphi(${b}) = \\times ${pow}`)
              .join(",\\; ")}
          />
          ）
        </div>
        <div className="lab-note">
          <InlineMarkdown text={preset.summary} />
        </div>
      </div>

      <div className="semidirect-grid">
        <div className="semidirect-card">
          <div className="semidirect-card-title">单步乘法扭曲验证（对比交换性）</div>
          <div className="lab-controls lab-controls--compact">
            <span className="lab-field">
              <span>
                左元 <MathTex tex="x" />：
              </span>
              <CustomSelect
                value={safeI}
                options={analysis.elements.map((el) => ({
                  value: el.index,
                  label: `$${el.tex}$`,
                }))}
                onChange={(val) => setSelectedPair([val, safeJ])}
                ariaLabel="选择左元 x"
              />
            </span>
            <span className="lab-field">
              <span>
                右元 <MathTex tex="y" />：
              </span>
              <CustomSelect
                value={safeJ}
                options={analysis.elements.map((el) => ({
                  value: el.index,
                  label: `$${el.tex}$`,
                }))}
                onChange={(val) => setSelectedPair([safeI, val])}
                ariaLabel="选择右元 y"
              />
            </span>
          </div>
          <div>
            <strong>正序乘积：</strong>
            <MathTex
              tex={`\\varphi(${elX.b})(${elY.a}) = (${forwardFactor} \\cdot ${elY.a}) \\bmod ${preset.m} = ${forwardTwisted}`}
            />
          </div>
          <div className="lab-item-gap">
            第一分量：
            <MathTex tex={`(${elX.a} + ${forwardTwisted}) \\bmod ${preset.m} = ${prodXY.a}`} />
            ；第二分量：
            <MathTex tex={`(${elX.b} + ${elY.b}) \\bmod ${preset.k} = ${prodXY.b}`} />
          </div>
          <div className="lab-item-gap">
            得 <MathTex tex={`(${elX.a}, ${elX.b}) \\cdot (${elY.a}, ${elY.b}) = ${prodXY.tex}`} />
          </div>
          <div className="lab-item-gap">
            <strong>反序乘积：</strong>
            <MathTex
              tex={`\\varphi(${elY.b})(${elX.a}) = (${reverseFactor} \\cdot ${elX.a}) \\bmod ${preset.m} = ${reverseTwisted}`}
            />
          </div>
          <div className="lab-item-gap">
            第一分量：
            <MathTex tex={`(${elY.a} + ${reverseTwisted}) \\bmod ${preset.m} = ${prodYX.a}`} />
            ；第二分量：
            <MathTex tex={`(${elY.b} + ${elX.b}) \\bmod ${preset.k} = ${prodYX.b}`} />
          </div>
          <div className="lab-item-gap">
            得 <MathTex tex={`(${elY.a}, ${elY.b}) \\cdot (${elX.a}, ${elX.b}) = ${prodYX.tex}`} />
          </div>
          <div className="lab-item-gap">
            <span className={pairCommutes ? "badge-ok" : "badge-bad"}>
              {pairCommutes ? "此对元素可交换（正序与反序乘积相等）" : nonCommuteReason}
            </span>
          </div>
        </div>

        <div className="semidirect-card">
          <div className="semidirect-card-title">结构指纹（元素阶分布与中心）</div>
          <div>
            <strong>
              中心 <MathTex tex="Z(G)" />
              （阶 {analysis.centerIndices.length}）：
            </strong>
            <MathTex
              tex={`\\{${analysis.centerIndices.map((idx) => analysis.elements[idx].tex).join(", ")}\\}`}
            />
          </div>
          <div className="lab-item-gap">
            <strong>元素阶分布（同构不变量）：</strong>
            <div className="semidirect-dist-row">
              {analysis.orderDistribution.map((item) => (
                <span key={item.order} className="semidirect-dist-pill">
                  {item.order} 阶 × {item.count}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="semidirect-cayley-graph">
        <div className="semidirect-card-title">
          凯莱有向图（Cayley Graph）：蓝实线右乘 <MathTex tex="(1, 0) \in N" />
          ，橙虚线右乘 <MathTex tex="(0, 1) \in H" />
          （高亮选中 <MathTex tex="x" /> 与 <MathTex tex="x \cdot y" />）
        </div>
        <svg
          className="semidirect-svg"
          viewBox="0 0 460 420"
          role="img"
          aria-label="半直积群凯莱有向图"
        >
          <defs>
            <marker
              id="semi-arr-n"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" className="semi-arrow-n" />
            </marker>
            <marker
              id="semi-arr-h"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" className="semi-arrow-h" />
            </marker>
          </defs>
          {(() => {
            const cx = 230;
            const cy = 210;
            const k = preset.k;
            const m = preset.m;
            // Ensure generous ring spacing (>= 36px even when k = 4) and clean node radius
            const nodeR = k >= 4 ? 11 : analysis.order > 12 ? 11 : 13;
            const minR = k >= 4 ? 46 : 58;
            const ringStep = k === 1 ? 0 : k === 2 ? 78 : k === 3 ? 54 : 39;
            const coords = analysis.elements.map((el) => {
              // Place cosets N*(0, b) on concentric rings (inner to outer as b increases)
              const radius = minR + el.b * ringStep;
              const angle = -Math.PI / 2 + (2 * Math.PI * el.a) / m;
              return {
                x: cx + radius * Math.cos(angle),
                y: cy + radius * Math.sin(angle),
                radius,
                angle,
              };
            });
            const genN = 1 % m;
            const genH = m; // (0, 1) since k >= 2 for all presets

            const buildEdgePath = (i: number, j: number, curveOffset: number) => {
              const p1 = coords[i];
              const p2 = coords[j];
              const dx = p2.x - p1.x;
              const dy = p2.y - p1.y;
              const len = Math.hypot(dx, dy) || 1;
              const ux = dx / len;
              const uy = dy / len;
              const nx = -uy;
              const ny = ux;
              if (curveOffset === 0) {
                const startGap = Math.min(nodeR + 2, len * 0.35);
                const endGap = Math.min(nodeR + 4, len * 0.4);
                const x1 = p1.x + ux * startGap;
                const y1 = p1.y + uy * startGap;
                const x2 = p2.x - ux * endGap;
                const y2 = p2.y - uy * endGap;
                return `M ${x1} ${y1} L ${x2} ${y2}`;
              }
              const mx = (p1.x + p2.x) / 2 + nx * curveOffset;
              const my = (p1.y + p2.y) / 2 + ny * curveOffset;
              const d1x = mx - p1.x;
              const d1y = my - p1.y;
              const l1 = Math.hypot(d1x, d1y) || 1;
              const d2x = p2.x - mx;
              const d2y = p2.y - my;
              const l2 = Math.hypot(d2x, d2y) || 1;
              const x1 = p1.x + (d1x / l1) * (nodeR + 2);
              const y1 = p1.y + (d1y / l1) * (nodeR + 2);
              const x2 = p2.x - (d2x / l2) * (nodeR + 4);
              const y2 = p2.y - (d2y / l2) * (nodeR + 4);
              return `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`;
            };

            return (
              <>
                {analysis.elements.map((el) => {
                  const toN = analysis.table[el.index][genN];
                  const stepN = analysis.actionPowers[el.b];
                  // For non-adjacent jumps on ring b (step != 1 and != m - 1), route via a concentric circular arc
                  // in the empty radial lane between ring b and ring b+1 (or outside the outermost ring), guaranteeing
                  // >= 8.5px clearance from every non-endpoint node across all presets.
                  const isSkipChord = stepN !== 1 && stepN !== m - 1;
                  let pathN: string;
                  if (!isSkipChord) {
                    pathN = buildEdgePath(el.index, toN, 0);
                  } else {
                    const p1 = coords[el.index];
                    const p2 = coords[toN];
                    let da = p2.angle - p1.angle;
                    while (da > Math.PI) da -= 2 * Math.PI;
                    while (da < -Math.PI) da += 2 * Math.PI;
                    const laneR = el.b === k - 1 ? p1.radius + 22 : p1.radius + ringStep * 0.5;
                    const sign = da >= 0 ? 1 : -1;
                    const sAngle = p1.angle + sign * 0.14;
                    const eAngle = p2.angle - sign * 0.14;
                    const ax1 = cx + laneR * Math.cos(sAngle);
                    const ay1 = cy + laneR * Math.sin(sAngle);
                    const ax2 = cx + laneR * Math.cos(eAngle);
                    const ay2 = cy + laneR * Math.sin(eAngle);
                    const d1x = ax1 - p1.x;
                    const d1y = ay1 - p1.y;
                    const l1 = Math.hypot(d1x, d1y) || 1;
                    const sx1 = p1.x + (d1x / l1) * (nodeR + 2);
                    const sy1 = p1.y + (d1y / l1) * (nodeR + 2);
                    const d2x = p2.x - ax2;
                    const d2y = p2.y - ay2;
                    const l2 = Math.hypot(d2x, d2y) || 1;
                    const ex2 = p2.x - (d2x / l2) * (nodeR + 4);
                    const ey2 = p2.y - (d2y / l2) * (nodeR + 4);
                    const sweepFlag = da >= 0 ? 1 : 0;
                    pathN = `M ${sx1} ${sy1} L ${ax1} ${ay1} A ${laneR} ${laneR} 0 0 ${sweepFlag} ${ax2} ${ay2} L ${ex2} ${ey2}`;
                  }
                  const toH = analysis.table[el.index][genH];
                  // Curve wrap-around edges from outermost ring back to innermost ring to avoid passing through middle rings;
                  // also slightly separate bidirectional edges when k = 2.
                  const isWrapBack = k >= 3 && el.b === k - 1;
                  const curveH = isWrapBack ? 42 : k === 2 ? 12 : 0;
                  const pathH = buildEdgePath(el.index, toH, curveH);
                  return (
                    <g key={`edges-${el.index}`}>
                      <path d={pathN} className="semi-edge-n" markerEnd="url(#semi-arr-n)" />
                      <path d={pathH} className="semi-edge-h" markerEnd="url(#semi-arr-h)" />
                    </g>
                  );
                })}
                {analysis.elements.map((el) => {
                  const pt = coords[el.index];
                  const isX = el.index === safeI;
                  const isProd = el.index === prodXY.index;
                  const isMirror = el.index === prodYX.index && !pairCommutes;
                  const cls = [
                    "semi-node",
                    isX ? "semi-node--x" : "",
                    isProd ? "semi-node--prod" : "",
                    isMirror ? "semi-node--mirror" : "",
                  ]
                    .filter(Boolean)
                    .join(" ");
                  return (
                    <g
                      key={`node-${el.index}`}
                      className={cls}
                      onClick={() => setSelectedPair([el.index, safeJ])}
                    >
                      <circle cx={pt.x} cy={pt.y} r={nodeR} />
                      <text x={pt.x} y={pt.y + 3.5} textAnchor="middle">
                        {el.a},{el.b}
                      </text>
                    </g>
                  );
                })}
              </>
            );
          })()}
        </svg>
        <div className="lab-note">
          每个同心圆层对应一个陪集 <MathTex tex="N \cdot (0, b)" />
          ：观察外层（
          <MathTex tex="b > 0" />
          ）的蓝色 <MathTex tex="(1, 0)" /> 箭头如何按自同构倍率 <MathTex tex="r^b \bmod m" />{" "}
          翻转或跨步跳动（如 <MathTex tex="D_3" /> 外圈与内圈恰好反向，而直积{" "}
          <MathTex tex="\mathbb{Z}_3 \times \mathbb{Z}_2" />{" "}
          内外圈同向）。点击图中任意节点可切换左元 <MathTex tex="x" />。
        </div>
      </div>

      {analysis.order <= 12 ? (
        <div className="semidirect-table-wrap">
          <table className="semidirect-cayley">
            <thead>
              <tr>
                <th>
                  <MathTex tex="x \cdot y" />
                </th>
                {analysis.elements.map((col) => (
                  <th key={col.index}>
                    <MathTex tex={col.tex} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {analysis.elements.map((row) => (
                <tr key={row.index}>
                  <th>
                    <MathTex tex={row.tex} />
                  </th>
                  {analysis.elements.map((col) => {
                    const prod = analysis.elements[analysis.table[row.index][col.index]];
                    const isSel = row.index === safeI && col.index === safeJ;
                    const isMirror =
                      !isSel && row.index === safeJ && col.index === safeI && !pairCommutes;
                    const isId = prod.index === 0;
                    const cls = [
                      isSel ? "is-selected" : "",
                      isMirror ? "is-mirror" : "",
                      isId ? "is-identity" : "",
                    ]
                      .filter(Boolean)
                      .join(" ");
                    return (
                      <td
                        key={col.index}
                        className={cls}
                        onClick={() => setSelectedPair([row.index, col.index])}
                      >
                        {prod.tex}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="lab-note">
          当前群阶数为 {analysis.order}（大于 12），已省略完整 {analysis.order}×{analysis.order}{" "}
          凯莱表以保持排版清晰，可直接通过上方选择器检验任意两元素的半直积乘法与交换性。
        </div>
      )}
    </LabBox>
  );
}
