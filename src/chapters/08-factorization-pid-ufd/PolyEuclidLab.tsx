import { useMemo, useState } from "react";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import {
  factorSmallFpPoly,
  FIELD_SPECS,
  formatPolyTex,
  getFieldOps,
  parsePolyDescending,
  polyDivMod,
  polyExtGcd,
  type FieldKind,
} from "./polyMath";
import "./PolyLabs.scss";

interface PolyPreset {
  id: string;
  label: string;
  field: FieldKind;
  rawA: string;
  rawB: string;
}

const POLY_PRESETS: PolyPreset[] = [
  {
    id: "q-bezout",
    label: "Q[x] 互素求贝祖式",
    field: "Q",
    rawA: "1, 0, 0, -2",
    rawB: "1, 0, -1",
  },
  {
    id: "q-common-gcd",
    label: "Q[x] 非平凡公因式",
    field: "Q",
    rawA: "1, -2, 0, 2, -1",
    rawB: "1, -1, -1, 1",
  },
  {
    id: "f2-aes-mini",
    label: "F_2[x] 不可约多项式求逆",
    field: "F2",
    rawA: "1, 0, 1, 1",
    rawB: "1, 1, 0",
  },
  {
    id: "f3-ex82",
    label: "F_3[x] 习题 8.2 求逆验证",
    field: "F3",
    rawA: "1, 0, 2, 1",
    rawB: "1, 0, 1",
  },
  {
    id: "f3-factor",
    label: "F_3[x] 模约简与可约分解",
    field: "F3",
    rawA: "1, 0, 1, 0, 1",
    rawB: "1, 0, 1",
  },
  {
    id: "f5-coprime",
    label: "F_5[x] 欧几里得辗转相除",
    field: "F5",
    rawA: "1, 0, 0, 2",
    rawB: "1, 2, 1",
  },
];

function evaluatePolyLab(fieldId: FieldKind, rawA: string, rawB: string) {
  const F = getFieldOps(fieldId);
  const parsedA = parsePolyDescending(rawA, F);
  const parsedB = parsePolyDescending(rawB, F);
  if (!parsedA.ok) {
    return { ok: false as const, F, error: `被除式 f(x)：${parsedA.error}` };
  }
  if (!parsedB.ok) {
    return { ok: false as const, F, error: `除式 g(x)：${parsedB.error}` };
  }
  if (parsedB.poly.length === 0) {
    return {
      ok: false as const,
      F,
      error: "除式 g(x) 在当前系数域中为零多项式，无法作带余除法。",
    };
  }
  const div = polyDivMod(parsedA.poly, parsedB.poly, F);
  const ext = polyExtGcd(parsedA.poly, parsedB.poly, F);
  const irredA = factorSmallFpPoly(parsedA.poly, F);
  const irredB = factorSmallFpPoly(parsedB.poly, F);
  return {
    ok: true as const,
    F,
    polyA: parsedA.poly,
    polyB: parsedB.poly,
    div,
    ext,
    irredA,
    irredB,
  };
}

export function PolyEuclidLab() {
  const [fieldId, setFieldId] = useState<FieldKind>("F2");
  const [rawA, setRawA] = useState<string>("1, 0, 1, 1");
  const [rawB, setRawB] = useState<string>("1, 1, 0");

  const data = useMemo(() => evaluatePolyLab(fieldId, rawA, rawB), [fieldId, rawA, rawB]);

  const applyPreset = (p: PolyPreset) => {
    setFieldId(p.field);
    setRawA(p.rawA);
    setRawB(p.rawB);
  };

  return (
    <LabBox
      tag="交互实验"
      title="域上多项式环 $F[x]$ 长除法、扩展欧几里得与不可约检测台"
      note="支持 $\mathbb{F}_2, \mathbb{F}_3, \mathbb{F}_5, \mathbb{F}_7$ 与精确有理数域 $\mathbb{Q}$"
    >
      <div className="lab-controls lab-controls--tight">
        {FIELD_SPECS.map((spec) => (
          <button
            key={spec.id}
            type="button"
            className={`btn btn-sm ${fieldId === spec.id ? "active" : ""}`}
            onClick={() => setFieldId(spec.id)}
          >
            <MathTex tex={`${spec.labelTex}[x]`} />
          </button>
        ))}
      </div>

      <div className="lab-controls lab-controls--tight">
        {POLY_PRESETS.map((p) => (
          <button key={p.id} type="button" className="btn btn-sm" onClick={() => applyPreset(p)}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="poly-input-row">
        <div className="poly-input-group">
          <label htmlFor="poly-input-a">
            被除式 <MathTex tex="f(x)" />
            （按降幂输入系数，逗号或空格分隔）
          </label>
          <input
            id="poly-input-a"
            type="text"
            className="poly-text-input"
            value={rawA}
            onChange={(e) => setRawA(e.target.value)}
            placeholder="例如：1, 0, -2, 1 表示 x³ - 2x + 1"
          />
          <div className="poly-preview">
            {data.ok ? (
              <>
                <MathTex tex={`f(x) = ${formatPolyTex(data.polyA, data.F)}`} />
                {data.irredA.status === "irreducible" && (
                  <>
                    {" "}
                    <span className="poly-badge poly-badge--ok">不可约</span>
                  </>
                )}
                {data.irredA.status === "reducible" &&
                  data.irredA.factorA &&
                  data.irredA.factorB && (
                    <>
                      {" "}
                      <span className="poly-badge poly-badge--warn">可约</span>（
                      <MathTex
                        tex={`(${formatPolyTex(data.irredA.factorA, data.F)})(${formatPolyTex(data.irredA.factorB, data.F)})`}
                      />
                      ）
                    </>
                  )}
                {data.irredA.status === "unsupported" && (
                  <>
                    {" "}
                    <span className="poly-badge">
                      {data.F.spec.prime === null
                        ? "Q[x] 请用第 5 节判别法"
                        : "次数 > 6，已跳过穷举不可约检测"}
                    </span>
                  </>
                )}
              </>
            ) : null}
          </div>
        </div>

        <div className="poly-input-group">
          <label htmlFor="poly-input-b">
            除式 <MathTex tex="g(x)" />
            （非零多项式，按降幂输入系数）
          </label>
          <input
            id="poly-input-b"
            type="text"
            className="poly-text-input"
            value={rawB}
            onChange={(e) => setRawB(e.target.value)}
            placeholder="例如：1, 1 表示 x + 1"
          />
          <div className="poly-preview">
            {data.ok ? (
              <>
                <MathTex tex={`g(x) = ${formatPolyTex(data.polyB, data.F)}`} />
                {data.irredB.status === "irreducible" && (
                  <>
                    {" "}
                    <span className="poly-badge poly-badge--ok">不可约</span>
                  </>
                )}
                {data.irredB.status === "reducible" &&
                  data.irredB.factorA &&
                  data.irredB.factorB && (
                    <>
                      {" "}
                      <span className="poly-badge poly-badge--warn">可约</span>（
                      <MathTex
                        tex={`(${formatPolyTex(data.irredB.factorA, data.F)})(${formatPolyTex(data.irredB.factorB, data.F)})`}
                      />
                      ）
                    </>
                  )}
                {data.irredB.status === "unsupported" && (
                  <>
                    {" "}
                    <span className="poly-badge">
                      {data.F.spec.prime === null
                        ? "Q[x] 请用第 5 节判别法"
                        : "次数 > 6，已跳过穷举不可约检测"}
                    </span>
                  </>
                )}
              </>
            ) : null}
          </div>
        </div>
      </div>

      {!data.ok ? (
        <div className="lab-output">
          <div className="badge-bad">{data.error}</div>
        </div>
      ) : (
        <>
          <div className="lab-output">
            <div className="lab-output-heading">
              带余除法结果（在 <MathTex tex={`${data.F.spec.labelTex}[x]`} /> 中）
            </div>
            <div>
              <strong>商式：</strong>
              <MathTex tex={`q(x) = ${formatPolyTex(data.div.quotient, data.F)}`} />
              {" · "}
              <strong>余式：</strong>
              <MathTex tex={`r(x) = ${formatPolyTex(data.div.remainder, data.F)}`} />
            </div>
            <div className="lab-item-gap">
              <strong>验证：</strong>
              <MathTex
                tex={`f(x) = (${formatPolyTex(data.div.quotient, data.F)})\\cdot(${formatPolyTex(data.polyB, data.F)}) + (${formatPolyTex(data.div.remainder, data.F)})`}
              />
            </div>
          </div>

          {data.div.steps.length > 0 && (
            <div className="scroll-x">
              <table className="poly-steps-table">
                <thead>
                  <tr>
                    <th>消元步</th>
                    <th>本步商项</th>
                    <th>消去多项式</th>
                    <th>剩余被除式</th>
                  </tr>
                </thead>
                <tbody>
                  {data.div.steps.map((st) => {
                    const termPoly = Array.from({ length: st.termDeg }, () => data.F.zero).concat([
                      st.termCoeff,
                    ]);
                    return (
                      <tr key={st.stepNumber}>
                        <td>#{st.stepNumber}</td>
                        <td>
                          <MathTex tex={formatPolyTex(termPoly, data.F)} />
                        </td>
                        <td>
                          <MathTex tex={formatPolyTex(st.subtracted, data.F)} />
                        </td>
                        <td>
                          <MathTex tex={formatPolyTex(st.remainderAfter, data.F)} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="poly-bezout-box">
            <div>
              <strong>欧几里得辗转相除轨迹（求最大公因式）：</strong>
            </div>
            {data.ext.rows.length > 0 && (
              <div className="scroll-x">
                <table className="poly-steps-table">
                  <thead>
                    <tr>
                      <th>轮次</th>
                      <th>被除式</th>
                      <th>除式</th>
                      <th>商式</th>
                      <th>余式</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.ext.rows.map((row, idx) => (
                      <tr key={idx}>
                        <td>#{idx + 1}</td>
                        <td>
                          <MathTex tex={formatPolyTex(row.dividend, data.F)} />
                        </td>
                        <td>
                          <MathTex tex={formatPolyTex(row.divisor, data.F)} />
                        </td>
                        <td>
                          <MathTex tex={formatPolyTex(row.quotient, data.F)} />
                        </td>
                        <td>
                          <MathTex tex={formatPolyTex(row.remainder, data.F)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="lab-section-gap">
              <strong>首一最大公因式（主理想生成元）：</strong>
              <MathTex
                tex={`\\gcd(f, g) = ${formatPolyTex(data.ext.gcd, data.F)} \\quad\\Longleftrightarrow\\quad (f, g) = (${formatPolyTex(data.ext.gcd, data.F)})`}
              />
            </div>
            <div className="lab-item-gap">
              <strong>贝祖多项式等式（</strong>
              <MathTex tex="u(x) f(x) + v(x) g(x) = \gcd(f, g)" />
              <strong>）：</strong>
            </div>
            <div className="lab-item-gap">
              <MathTex
                tex={`u(x) = ${formatPolyTex(data.ext.u, data.F)}, \\qquad v(x) = ${formatPolyTex(data.ext.v, data.F)}`}
              />
            </div>
            {data.ext.gcd.length === 1 &&
              data.F.isOne(data.ext.gcd[0]) &&
              data.polyA.length >= 2 && (
                <div className="lab-note">
                  因为 <MathTex tex="\gcd(f, g) = 1" />
                  ，在商环 <MathTex tex={`${data.F.spec.labelTex}[x]/(f(x))`} /> 中{" "}
                  <MathTex tex="g(x)" /> 的乘法逆元恰好为{" "}
                  <MathTex
                    tex={`v(x) \\bmod f(x) = ${formatPolyTex(polyDivMod(data.ext.v, data.polyA, data.F).remainder, data.F)}`}
                  />
                  （
                  {data.irredA.status === "irreducible"
                    ? "因 f(x) 不可约，该商环为域，此即有限域求逆与 AES S-box 构造的核心步骤"
                    : data.irredA.status === "reducible"
                      ? "注意此处 f(x) 可约，商环含零因子而非域，但凡与 f(x) 互素的元素仍存在乘法逆元"
                      : "当 f(x) 不可约时，该商环即为扩域，此过程直接给出域内乘法逆元"}
                  ）。
                </div>
              )}
          </div>
        </>
      )}
    </LabBox>
  );
}
