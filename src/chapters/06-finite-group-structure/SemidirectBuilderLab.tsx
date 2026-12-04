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
            <MathTex
              tex={`(${elX.a}, ${elX.b}) \\cdot (${elY.a}, ${elY.b}) = \\bigl((${elX.a} + ${forwardTwisted}) \\bmod ${preset.m},\\; (${elX.b} + ${elY.b}) \\bmod ${preset.k}\\bigr) = ${prodXY.tex}`}
            />
          </div>
          <div className="lab-item-gap">
            <strong>反序乘积：</strong>
            <MathTex
              tex={`\\varphi(${elY.b})(${elX.a}) = (${reverseFactor} \\cdot ${elX.a}) \\bmod ${preset.m} = ${reverseTwisted}`}
            />
            ，得{" "}
            <MathTex
              tex={`(${elY.a}, ${elY.b}) \\cdot (${elX.a}, ${elX.b}) = \\bigl((${elY.a} + ${reverseTwisted}) \\bmod ${preset.m},\\; (${elY.b} + ${elX.b}) \\bmod ${preset.k}\\bigr) = ${prodYX.tex}`}
            />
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
