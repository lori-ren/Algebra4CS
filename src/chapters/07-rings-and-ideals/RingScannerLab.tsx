import { useMemo, useState } from "react";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import { analyzeZnRing } from "./ringMath";
import "./RingLabs.scss";

const PRESET_MODULI = [6, 7, 8, 9, 12, 15, 16, 18, 24, 30, 36];

export function RingScannerLab() {
  const [rawModulus, setRawModulus] = useState<string>("12");
  const [selectedElem, setSelectedElem] = useState<number>(4);
  const [selectedIdealGen, setSelectedIdealGen] = useState<number | null>(2);

  const parsed = Number(rawModulus);
  const validModulus = Number.isInteger(parsed) && parsed >= 2 && parsed <= 60 ? parsed : null;

  const analysis = useMemo(() => {
    if (validModulus === null) return null;
    return analyzeZnRing(validModulus);
  }, [validModulus]);

  const handleSelectModulus = (nextN: number) => {
    setRawModulus(String(nextN));
    // Pick a representative non-zero element (zero divisor if composite, else 2)
    const nextInfo = analyzeZnRing(nextN);
    setSelectedElem(nextInfo.zeroDivisors[0] ?? (nextN > 2 ? 2 : 1));
    setSelectedIdealGen(nextInfo.maximalGenerators[0] ?? null);
  };

  const safeElem =
    analysis && selectedElem >= 0 && selectedElem < analysis.n
      ? analysis.elements[selectedElem]
      : (analysis?.elements[0] ?? null);

  const activeIdeal =
    analysis && selectedIdealGen !== null
      ? (analysis.ideals.find((id) => id.generator === selectedIdealGen) ?? null)
      : null;

  const activeIdealSet = useMemo(
    () => new Set(activeIdeal ? activeIdeal.elements : []),
    [activeIdeal]
  );

  return (
    <LabBox
      tag="交互实验"
      title="模环 $\mathbb{Z}_n$ 元素解剖与理想格扫描仪"
      note="可逆元 / 零因子 / 幂零元 / 幂等元 / 素极大理想"
    >
      <div className="lab-controls lab-controls--tight">
        {PRESET_MODULI.map((m) => (
          <button
            key={m}
            type="button"
            className={`btn btn-sm ${validModulus === m ? "active" : ""}`}
            onClick={() => handleSelectModulus(m)}
          >
            <MathTex tex={`\\mathbb{Z}_{${m}}`} />
          </button>
        ))}
      </div>

      <div className="lab-controls">
        <label>
          自定义模数 <MathTex tex="n" />
          （2..60）：{" "}
          <input
            type="number"
            className="lab-input-sm"
            min={2}
            max={60}
            value={rawModulus}
            onChange={(e) => {
              const val = e.target.value;
              setRawModulus(val);
              const num = Number(val);
              if (Number.isInteger(num) && num >= 2 && num <= 60) {
                setSelectedElem((prev) => (prev < num ? prev : 0));
                setSelectedIdealGen((prev) => (prev !== null && num % prev === 0 ? prev : null));
              }
            }}
          />
        </label>
      </div>

      {!analysis || !safeElem ? (
        <div className="lab-output">
          <div className="badge-bad">请输入 2 到 60 之间的整数模数。</div>
        </div>
      ) : (
        <>
          <div className="lab-output">
            <div className="lab-output-heading">
              <MathTex
                tex={`\\mathbb{Z}_{${analysis.n}} \\quad (${analysis.n} = ${analysis.primeFactors
                  .map((f) => (f.exp === 1 ? `${f.p}` : `${f.p}^{${f.exp}}`))
                  .join(" \\cdot ")})`}
              />{" "}
              —{" "}
              {analysis.isField
                ? "域（同时也是整环）"
                : analysis.isReduced
                  ? "含零因子、无非零幂零元（约化环）"
                  : "含零因子且含非零幂零元"}
            </div>
            <div>
              <strong>元素分类统计：</strong>
              可逆元{" "}
              <MathTex tex={`|\\mathbb{Z}_{${analysis.n}}^\\times| = ${analysis.units.length}`} />
              {" · "}零因子 <MathTex tex={`${analysis.zeroDivisors.length}`} /> 个{" · "}幂零元{" "}
              <MathTex tex={`${analysis.nilpotents.length}`} /> 个（幂零根{" "}
              <MathTex
                tex={`\\mathcal{N}(\\mathbb{Z}_{${analysis.n}}) = (${analysis.radicalGenerator === analysis.n ? "0" : analysis.radicalGenerator})`}
              />
              ）{" · "}幂等元 <MathTex tex={`${analysis.idempotents.length}`} /> 个（
              <MathTex
                tex={`2^{${analysis.primeFactors.length}} = ${analysis.idempotents.length}`}
              />
              ，详见第 5 节与习题）
            </div>
            {analysis.crtFactors.length > 1 && (
              <div className="lab-note">
                <strong>中国剩余定理直积拆解（详见第 5 节）：</strong>
                <MathTex
                  tex={`\\mathbb{Z}_{${analysis.n}} \\cong ${analysis.crtFactors
                    .map((f) => `\\mathbb{Z}_{${f.modulus}}`)
                    .join(" \\times ")}`}
                />
                （对应每个直积因子的单位元投影恰生成全部{" "}
                <MathTex tex={`${analysis.idempotents.length}`} /> 个幂等元）
              </div>
            )}
          </div>

          <div className="ring-legend">
            <span className="ring-pill ring-pill--unit">
              绿：可逆元（
              <MathTex tex="\gcd(a,n)=1" />）
            </span>
            <span className="ring-pill ring-pill--zd">
              红：零因子（
              <MathTex tex="1 < \gcd(a,n) < n" />）
            </span>
            <span className="ring-pill ring-pill--zero">
              灰：零元 <MathTex tex="0" />
            </span>
            <span className="ring-pill ring-pill--nil">
              角标 N：幂零元（
              <MathTex tex="a^k = 0" />）
            </span>
            <span className="ring-pill ring-pill--idem">
              角标 E：幂等元（
              <MathTex tex="a^2 = a" />）
            </span>
          </div>

          <div className="ring-elem-grid">
            {analysis.elements.map((el) => {
              const kindClass =
                el.kind === "unit"
                  ? "ring-elem-btn--unit"
                  : el.kind === "zero-divisor"
                    ? "ring-elem-btn--zd"
                    : "ring-elem-btn--zero";
              const cls = [
                "ring-elem-btn",
                kindClass,
                safeElem.value === el.value ? "is-selected" : "",
                activeIdealSet.has(el.value) ? "is-in-ideal" : "",
              ]
                .filter(Boolean)
                .join(" ");
              return (
                <button
                  key={el.value}
                  type="button"
                  className={cls}
                  onClick={() => setSelectedElem(el.value)}
                >
                  <span>{el.value}</span>
                  {(el.isNilpotent || el.isIdempotent) && (
                    <span className="ring-elem-markers">
                      {el.isNilpotent && <span className="ring-marker ring-marker--nil">N</span>}
                      {el.isIdempotent && <span className="ring-marker ring-marker--idem">E</span>}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="ring-split-grid">
            <div className="ring-card">
              <div className="ring-card-title">
                元素体检：
                <MathTex tex={`[${safeElem.value}]_{${analysis.n}}`} />
              </div>
              <div>
                <strong>类型判定：</strong>
                {safeElem.kind === "zero" && "零元（加法单位元，吸收一切乘法）"}
                {safeElem.kind === "unit" && (
                  <>
                    <span className="badge-ok">可逆元（Unit）</span>，乘法逆元为{" "}
                    <MathTex tex={`${safeElem.inverse}`} />
                    （验证：
                    <MathTex
                      tex={`${safeElem.value} \\cdot ${safeElem.inverse} = ${safeElem.value * (safeElem.inverse ?? 0)} \\equiv 1 \\pmod{${analysis.n}}`}
                    />
                    ）
                  </>
                )}
                {safeElem.kind === "zero-divisor" && (
                  <>
                    <span className="badge-bad">零因子（Zero Divisor）</span>，因{" "}
                    <MathTex
                      tex={`\\gcd(${safeElem.value}, ${analysis.n}) = ${safeElem.gcdWithN} > 1`}
                    />
                    ，存在最小非零见证元 <MathTex tex={`${safeElem.zeroDivisorWitness}`} /> 使{" "}
                    <MathTex
                      tex={`${safeElem.value} \\cdot ${safeElem.zeroDivisorWitness} = ${safeElem.value * (safeElem.zeroDivisorWitness ?? 0)} \\equiv 0 \\pmod{${analysis.n}}`}
                    />
                  </>
                )}
              </div>
              <div className="lab-item-gap">
                <strong>幂零性：</strong>
                {safeElem.isNilpotent ? (
                  <>
                    是幂零元，最小归零幂次满足{" "}
                    <MathTex
                      tex={`${safeElem.value}^{${safeElem.nilpotencyIndex}} \\equiv 0 \\pmod{${analysis.n}}`}
                    />
                  </>
                ) : (
                  <>
                    不是幂零元（未包含 <MathTex tex={String(analysis.n)} /> 的全部互异素因子）
                  </>
                )}
              </div>
              <div className="lab-item-gap">
                <strong>幂等性：</strong>
                {safeElem.isIdempotent ? (
                  <>
                    是幂等元，满足{" "}
                    <MathTex
                      tex={`${safeElem.value}^2 = ${safeElem.value * safeElem.value} \\equiv ${safeElem.value} \\pmod{${analysis.n}}`}
                    />
                  </>
                ) : (
                  <>
                    不是幂等元（
                    <MathTex
                      tex={`${safeElem.value}^2 \\equiv ${(safeElem.value * safeElem.value) % analysis.n} \\not\\equiv ${safeElem.value} \\pmod{${analysis.n}}`}
                    />
                    ）
                  </>
                )}
              </div>
            </div>

            <div className="ring-card">
              <div className="ring-card-title">
                主理想格（共 {analysis.ideals.length} 个理想，点击高亮对应元素）
              </div>
              <div className="ring-ideal-list">
                {analysis.ideals.map((id) => (
                  <button
                    key={id.generator}
                    type="button"
                    className={`ring-ideal-btn ${selectedIdealGen === id.generator ? "active" : ""}`}
                    onClick={() =>
                      setSelectedIdealGen((prev) => (prev === id.generator ? null : id.generator))
                    }
                  >
                    <MathTex tex={id.isZero ? "(0)" : `(${id.generator})`} />
                    {id.isMaximal && <span className="ring-ideal-tag">素 & 极大</span>}
                  </button>
                ))}
              </div>
              {activeIdeal ? (
                <div className="lab-item-gap">
                  <div>
                    <strong>当前理想：</strong>
                    <MathTex
                      tex={`I = (${activeIdeal.isZero ? "0" : activeIdeal.generator}) = \\{${activeIdeal.elements.join(", ")}\\}`}
                    />
                    （共 {activeIdeal.size} 个元素）
                  </div>
                  <div className="lab-item-gap">
                    <strong>包含偏序邻接：</strong>
                    直接上邻居（极小真超理想）：
                    {activeIdeal.directParents.length > 0 ? (
                      <MathTex
                        tex={activeIdeal.directParents
                          .map((g) => (g === analysis.n ? "(0)" : `(${g})`))
                          .join(",\\; ")}
                      />
                    ) : (
                      "无（已是全环）"
                    )}
                    {" · "}直接下邻居（极大真子理想）：
                    {activeIdeal.directChildren.length > 0 ? (
                      <MathTex
                        tex={activeIdeal.directChildren
                          .map((g) => (g === analysis.n ? "(0)" : `(${g})`))
                          .join(",\\; ")}
                      />
                    ) : (
                      "无（已是零理想）"
                    )}
                  </div>
                  <div className="lab-item-gap">
                    <strong>商环结构：</strong>
                    <MathTex
                      tex={`\\mathbb{Z}_{${analysis.n}} / (${activeIdeal.isZero ? "0" : activeIdeal.generator}) \\cong ${
                        activeIdeal.isWhole
                          ? "\\{0\\}"
                          : `\\mathbb{Z}_{${activeIdeal.quotientOrder}}`
                      }`}
                    />{" "}
                    —{" "}
                    {activeIdeal.isWhole
                      ? "零环（非真理想，既非素理想也非极大理想）"
                      : activeIdeal.isMaximal
                        ? `商环为 ${activeIdeal.quotientOrder} 元域，故 I 同时为素理想与极大理想`
                        : "商环含零因子（非整环），故 I 既非素理想也非极大理想"}
                  </div>
                </div>
              ) : (
                <div className="lab-note">
                  点击上方任意主理想按钮，即可在左侧元素网格中用蓝框标出该理想并检视其商环结构。
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </LabBox>
  );
}
