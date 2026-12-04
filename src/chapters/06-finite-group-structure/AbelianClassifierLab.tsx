import { useMemo, useState } from "react";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import { analyzeUnitGroup, classifyFiniteAbelianGroups } from "./structureMath";
import "./StructureLabs.scss";

const PRESET_ORDERS = [8, 12, 16, 24, 36, 72, 100, 144, 360];

export function AbelianClassifierLab() {
  const [rawOrder, setRawOrder] = useState<string>("72");

  const parsed = Number(rawOrder);
  const validOrder = Number.isInteger(parsed) && parsed >= 1 && parsed <= 10000 ? parsed : null;

  const { classification, unitGroup } = useMemo(() => {
    if (validOrder === null) return { classification: null, unitGroup: null };
    return {
      classification: classifyFiniteAbelianGroups(validOrder),
      unitGroup: analyzeUnitGroup(validOrder),
    };
  }, [validOrder]);

  return (
    <LabBox
      tag="交互实验"
      title="有限阿贝尔群分类器与双分解对照台"
      note="初等因子 $\leftrightarrow$ 不变因子"
    >
      <div className="lab-controls lab-controls--tight">
        {PRESET_ORDERS.map((ord) => (
          <button
            key={ord}
            type="button"
            className={`btn btn-sm ${validOrder === ord ? "active" : ""}`}
            onClick={() => setRawOrder(String(ord))}
          >
            <MathTex tex={`n = ${ord}`} />
          </button>
        ))}
      </div>

      <div className="lab-controls">
        <label>
          自定义阶数 <MathTex tex="n" />
          （1..10000）：{" "}
          <input
            type="number"
            className="lab-input-sm"
            min={1}
            max={10000}
            value={rawOrder}
            onChange={(e) => setRawOrder(e.target.value)}
          />
        </label>
      </div>

      {!classification || !unitGroup ? (
        <div className="lab-output">
          <div className="badge-bad">请输入 1 到 10000 之间的正整数。</div>
        </div>
      ) : (
        <>
          <div className="lab-output">
            <div className="lab-output-heading">
              {classification.n === 1 ? (
                <MathTex tex="n = 1 \implies \text{仅 1 个平凡群 } \{0\}" />
              ) : (
                <MathTex
                  tex={`n = ${classification.n} = ${classification.factors
                    .map((f) => (f.exp === 1 ? `${f.p}` : `${f.p}^{${f.exp}}`))
                    .join(" \\cdot ")}`}
                />
              )}
            </div>
            <div>
              <strong>互不同构的 {classification.n} 阶阿贝尔群总数：</strong>
              <span className="text-accent text-strong">{classification.groups.length} 个</span>
              {classification.factors.length > 0 && (
                <>
                  {" "}
                  （由分拆数相乘：
                  <MathTex
                    tex={classification.factors.map((f) => `p(${f.exp})`).join(" \\cdot ")}
                  />{" "}
                  <MathTex tex={`= ${classification.groups.length}`} />）
                </>
              )}
            </div>
            <div className="lab-note">
              {classification.n === 1 ? (
                <>
                  平凡群 <MathTex tex="\{0\}" /> 的不变因子列表为空、最少生成元个数为{" "}
                  <MathTex tex="0" />
                  、群指数 <MathTex tex="\exp(G) = 1" />。
                </>
              ) : (
                <>
                  每个同构类均给出两套等价标准型：初等因子将各素数幂彻底拆细；不变因子按右对齐合并成整除链{" "}
                  <MathTex tex="d_1 \mid d_2 \mid \dots \mid d_k" />
                  ，长度 <MathTex tex="k" /> 即最少生成元个数，最右项 <MathTex tex="d_k" />{" "}
                  即群的指数 <MathTex tex="\exp(G)" />
                  （对有限阿贝尔群亦为元素最大阶）。
                </>
              )}
            </div>
          </div>

          <div className="scroll-x">
            <table className="abelian-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>初等因子形式（素数幂直积）</th>
                  <th>不变因子形式（整除链）</th>
                  <th>
                    指数 <MathTex tex="\exp(G)" />
                  </th>
                  <th>类型</th>
                </tr>
              </thead>
              <tbody>
                {classification.groups.map((g, idx) => (
                  <tr key={g.key}>
                    <td>{idx + 1}</td>
                    <td>
                      <MathTex tex={g.elementaryTex} />
                    </td>
                    <td>
                      <MathTex tex={g.invariantTex} />
                    </td>
                    <td>
                      <MathTex tex={String(g.exponent)} />
                    </td>
                    <td>
                      <span
                        className={`abelian-badge ${g.isCyclic ? "abelian-badge--cyclic" : ""}`}
                      >
                        {g.isCyclic ? "循环群" : `${g.invariantFactors.length} 个不变因子`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="abelian-unit-box">
            <div>
              <strong>
                附带对照：模 <MathTex tex={String(unitGroup.n)} /> 乘法群{" "}
                <MathTex tex={`\\mathbb{Z}_{${unitGroup.n}}^\\times`} /> 的精确同构型
              </strong>
              （阶 <MathTex tex={`\\varphi(${unitGroup.n}) = ${unitGroup.phi}`} />）
            </div>
            <div>
              初等因子：
              <MathTex
                tex={`\\mathbb{Z}_{${unitGroup.n}}^\\times \\cong ${unitGroup.elementaryTex}`}
              />
              {" · "}不变因子：
              <MathTex tex={unitGroup.invariantTex} />
              {" · "}元素最大阶（Carmichael 函数 <MathTex tex={`\\lambda(${unitGroup.n})`} />
              ）：
              <strong className="text-accent"> {unitGroup.exponent}</strong>（
              {unitGroup.isCyclic ? "存在生成元（原根），是循环群" : "无原根，非循环阿贝尔群"}）
            </div>
          </div>
        </>
      )}
    </LabBox>
  );
}
