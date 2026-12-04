import { useMemo, useState } from "react";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import {
  buildPowerTable,
  formatBin,
  formatF2PolyTex,
  formatHex,
  GF2N_SPECS,
  gf2nFrobeniusOrbit,
  gf2nInvWithTrace,
  gf2nMulWithTrace,
  gf2nOrder,
  gf2nPow,
  parseGfElement,
  positiveDivisors,
  type Gf2nSpec,
} from "./finiteFieldMath";
import "./FieldLabs.scss";

interface GfPreset {
  id: string;
  label: string;
  specId: string;
  rawA: string;
  rawB: string;
}

const GF_PRESETS: GfPreset[] = [
  {
    id: "aes-53-ca",
    label: "AES 字节求逆：0x53 × 0xCA = 1",
    specId: "gf256-aes",
    rawA: "0x53",
    rawB: "0xCA",
  },
  {
    id: "aes-nonprim",
    label: "AES 非本原对比：0x02(阶51) vs 0x03(本原)",
    specId: "gf256-aes",
    rawA: "0x02",
    rawB: "0x03",
  },
  {
    id: "aes-mul-57-83",
    label: "AES 字节域乘法：0x57 × 0x83",
    specId: "gf256-aes",
    rawA: "0x57",
    rawB: "0x83",
  },
  {
    id: "gf8-gen",
    label: "GF(8) 生成元幂次与逆元",
    specId: "gf8-1011",
    rawA: "0b101",
    rawB: "0b011",
  },
  {
    id: "gf16-nonprim",
    label: "GF(16) 非本原 Phi_5 对比",
    specId: "gf16-11111",
    rawA: "0b0010",
    rawB: "0b0011",
  },
  {
    id: "gf4-demo",
    label: "GF(4) 四元域全览",
    specId: "gf4",
    rawA: "0b10",
    rawB: "0b11",
  },
];

function evaluateGfLab(spec: Gf2nSpec, rawA: string, rawB: string) {
  const parsedA = parseGfElement(rawA, spec.degree);
  const parsedB = parseGfElement(rawB, spec.degree);
  const groupOrder = (1 << spec.degree) - 1;
  const subfields = positiveDivisors(spec.degree);
  const powerTable = buildPowerTable(spec.generator, spec, Math.min(groupOrder, 16));

  if (!parsedA.ok) {
    return {
      ok: false as const,
      error: `元素 a：${parsedA.error}`,
      groupOrder,
      subfields,
      powerTable,
    };
  }
  if (!parsedB.ok) {
    return {
      ok: false as const,
      error: `元素 b：${parsedB.error}`,
      groupOrder,
      subfields,
      powerTable,
    };
  }

  const a = parsedA.value;
  const b = parsedB.value;
  const sum = a ^ b;
  const mulTrace = gf2nMulWithTrace(a, b, spec);
  const invA = gf2nInvWithTrace(a, spec);
  const orderA = gf2nOrder(a, spec);
  const orderB = gf2nOrder(b, spec);
  const frobA = gf2nFrobeniusOrbit(a, spec);
  const fermatCheck = a === 0 ? 0 : gf2nPow(a, groupOrder, spec);

  return {
    ok: true as const,
    a,
    b,
    sum,
    mulTrace,
    invA,
    orderA,
    orderB,
    frobA,
    fermatCheck,
    groupOrder,
    subfields,
    powerTable,
  };
}

export function FiniteFieldLab() {
  const [specId, setSpecId] = useState<string>("gf256-aes");
  const [rawA, setRawA] = useState<string>("0x53");
  const [rawB, setRawB] = useState<string>("0xCA");

  const spec = useMemo(() => GF2N_SPECS.find((s) => s.id === specId) ?? GF2N_SPECS[0], [specId]);
  const data = useMemo(() => evaluateGfLab(spec, rawA, rawB), [spec, rawA, rawB]);

  const handleSpecChange = (nextSpec: Gf2nSpec) => {
    setSpecId(nextSpec.id);
    const maxVal = (1 << nextSpec.degree) - 1;
    const curA = parseGfElement(rawA, nextSpec.degree);
    const curB = parseGfElement(rawB, nextSpec.degree);
    if (!curA.ok) setRawA(formatHex(Math.min(nextSpec.generator, maxVal), nextSpec.degree));
    if (!curB.ok)
      setRawB(formatHex(Math.min(nextSpec.generator ^ 1 || 1, maxVal), nextSpec.degree));
  };

  const applyPreset = (p: GfPreset) => {
    setSpecId(p.specId);
    setRawA(p.rawA);
    setRawB(p.rawB);
  };

  return (
    <LabBox
      tag="交互实验"
      title="有限域 $GF(2^n) \cong \mathbb{F}_2[x]/(m(x))$ 算术、求逆与 Frobenius 轨道工作台"
      note="覆盖 $\mathbb{F}_4, \mathbb{F}_8, \mathbb{F}_{16}$ 与 AES 字节域 $\mathbb{F}_{2^8}$"
    >
      <div className="lab-controls lab-controls--tight">
        {GF2N_SPECS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`btn btn-sm ${spec.id === s.id ? "active" : ""}`}
            onClick={() => handleSpecChange(s)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="lab-controls lab-controls--tight">
        {GF_PRESETS.map((p) => (
          <button key={p.id} type="button" className="btn btn-sm" onClick={() => applyPreset(p)}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="gf-spec-banner">
        <div>
          <strong>当前域构造：</strong>
          <MathTex
            tex={`\\mathbb{F}_{2^{${spec.degree}}} \\cong \\mathbb{F}_2[x]/(${spec.modTex})`}
          />
          {" · "}
          <strong>乘法群阶：</strong>
          <MathTex tex={`|\\mathbb{F}_{2^{${spec.degree}}}^\\times| = ${data.groupOrder}`} />
          {" · "}
          <strong>模多项式十六进制：</strong>
          <span className="gf-code-inline">0x{spec.modulus.toString(16).toUpperCase()}</span>
        </div>
        <div className="lab-note">{spec.note}</div>
        <div className="gf-subfields-row">
          <span>
            <strong>全部子域（</strong>
            <MathTex tex={`d \\mid ${spec.degree}`} />
            <strong>）：</strong>
          </span>
          {data.subfields.map((d) => (
            <span key={d} className="gf-pill">
              <MathTex tex={`\\mathbb{F}_{2^{${d}}}`} />
              （阶 {1 << d}）
            </span>
          ))}
        </div>
      </div>

      <div className="gf-input-grid">
        <div className="gf-input-group">
          <label htmlFor="gf-input-a">
            元素 <MathTex tex="a" />
            （支持 0x 十六进制 / 0b 二进制 / 十进制）
          </label>
          <input
            id="gf-input-a"
            type="text"
            className="gf-text-input"
            value={rawA}
            onChange={(e) => setRawA(e.target.value)}
            placeholder="例如：0x53 或 0b101"
          />
          <div className="gf-elem-meta">
            {data.ok ? (
              <>
                <MathTex tex={`a(\\alpha) = ${formatF2PolyTex(data.a, "\\alpha")}`} />{" "}
                <span className="gf-code-inline">{formatHex(data.a, spec.degree)}</span>{" "}
                <span className="gf-code-inline">0b{formatBin(data.a, spec.degree)}</span>{" "}
                {data.a > 0 && (
                  <span
                    className={`gf-pill ${data.orderA === data.groupOrder ? "gf-pill--ok" : "gf-pill--warn"}`}
                  >
                    阶 = {data.orderA}
                    {data.orderA === data.groupOrder ? "（本原元）" : ""}
                  </span>
                )}
              </>
            ) : null}
          </div>
        </div>

        <div className="gf-input-group">
          <label htmlFor="gf-input-b">
            元素 <MathTex tex="b" />
            （支持 0x 十六进制 / 0b 二进制 / 十进制）
          </label>
          <input
            id="gf-input-b"
            type="text"
            className="gf-text-input"
            value={rawB}
            onChange={(e) => setRawB(e.target.value)}
            placeholder="例如：0xCA 或 0b011"
          />
          <div className="gf-elem-meta">
            {data.ok ? (
              <>
                <MathTex tex={`b(\\alpha) = ${formatF2PolyTex(data.b, "\\alpha")}`} />{" "}
                <span className="gf-code-inline">{formatHex(data.b, spec.degree)}</span>{" "}
                <span className="gf-code-inline">0b{formatBin(data.b, spec.degree)}</span>{" "}
                {data.b > 0 && (
                  <span
                    className={`gf-pill ${data.orderB === data.groupOrder ? "gf-pill--ok" : "gf-pill--warn"}`}
                  >
                    阶 = {data.orderB}
                    {data.orderB === data.groupOrder ? "（本原元）" : ""}
                  </span>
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
              域内四则算术结果（特征 2 中加法即按位异或 XOR）
            </div>
            <div>
              <strong>加法 / 减法（XOR）：</strong>
              <MathTex tex={`a + b = a - b = ${formatF2PolyTex(data.sum, "\\alpha")}`} />{" "}
              <span className="gf-code-inline">{formatHex(data.sum, spec.degree)}</span>{" "}
              <span className="gf-code-inline">0b{formatBin(data.sum, spec.degree)}</span>
            </div>
            <div className="lab-item-gap">
              <strong>未约简无进位积：</strong>
              <MathTex
                tex={`a(x) \\cdot b(x) = ${formatF2PolyTex(data.mulTrace.rawProduct, "x")}`}
              />
            </div>
            <div className="lab-item-gap">
              <strong>模约简乘法：</strong>
              <MathTex
                tex={`a \\cdot b \\bmod m = ${formatF2PolyTex(data.mulTrace.product, "\\alpha")}`}
              />{" "}
              <span className="gf-code-inline">
                {formatHex(data.mulTrace.product, spec.degree)}
              </span>{" "}
              <span className="gf-code-inline">
                0b{formatBin(data.mulTrace.product, spec.degree)}
              </span>
              {data.mulTrace.product === 1 && (
                <>
                  {" "}
                  <span className="gf-pill gf-pill--ok">互为乘法逆元</span>
                </>
              )}
            </div>
            <div className="lab-item-gap">
              <strong>元素 a 的乘法逆元：</strong>
              {data.invA ? (
                <>
                  <MathTex tex={`a^{-1} = ${formatF2PolyTex(data.invA.inv, "\\alpha")}`} />{" "}
                  <span className="gf-code-inline">{formatHex(data.invA.inv, spec.degree)}</span>{" "}
                  （费马检查：
                  <MathTex tex={`a^{${data.groupOrder}} = ${data.fermatCheck}`} />）
                </>
              ) : (
                <span className="badge-bad">零元 0 不存在乘法逆元</span>
              )}
            </div>
          </div>

          <div className="gf-summary-grid">
            <div className="gf-card">
              <div className="gf-card-title">
                Frobenius 轨道与 <MathTex tex="\mathbb{F}_2" /> 上极小多项式（针对{" "}
                <MathTex tex="a" />）
              </div>
              <div>
                <strong>
                  共轭轨道 <MathTex tex="\{a, a^2, a^4, \dots\}" />
                  （大小 {data.frobA.orbit.length}）：
                </strong>
                <div className="scroll-x">
                  <table className="gf-table">
                    <thead>
                      <tr>
                        <th>迭代</th>
                        <th>共轭元素</th>
                        <th>编码</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.frobA.orbit.map((el, idx) => (
                        <tr key={idx}>
                          <td>
                            <MathTex tex={idx === 0 ? "a" : `a^{2^{${idx}}}`} />
                          </td>
                          <td>
                            <MathTex tex={formatF2PolyTex(el, "\\alpha")} />
                          </td>
                          <td>
                            <span className="gf-code-inline">{formatHex(el, spec.degree)}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="lab-note">
                  下一次平方 <MathTex tex={`a^{2^{${data.frobA.orbit.length}}} = a`} />{" "}
                  返回首项，轨道闭合。
                </div>
              </div>
              <div className="lab-item-gap">
                <strong>
                  在 <MathTex tex="\mathbb{F}_2[x]" /> 中的极小多项式：
                </strong>
                <div className="lab-item-gap">
                  <MathTex
                    tex={`\\operatorname{min}_{\\mathbb{F}_2}(a) = ${formatF2PolyTex(data.frobA.minPoly, "x")}`}
                  />{" "}
                  （次数 {data.frobA.orbit.length}，必整除 {spec.degree}）
                </div>
              </div>
              <div className="lab-note">
                因为 Frobenius 映射 <MathTex tex="\sigma(t) = t^2" /> 是域自同构，轨道大小即{" "}
                <MathTex tex="[\mathbb{F}_2(a):\mathbb{F}_2]" />
                ，所有共轭元之积 <MathTex tex="\prod (x - a^{2^k})" /> 的系数必然落回基域{" "}
                <MathTex tex="\mathbb{F}_2" />。
              </div>
            </div>

            <div className="gf-card">
              <div className="gf-card-title">
                乘法群生成元幂次表（
                <MathTex tex={`g = ${formatF2PolyTex(spec.generator, "\\alpha")}`} />
                ，阶 {data.powerTable.order}）
              </div>
              <div className="scroll-x">
                <table className="gf-table">
                  <thead>
                    <tr>
                      <th>幂次</th>
                      <th>多项式</th>
                      <th>编码</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.powerTable.rows.map((row) => (
                      <tr key={row.exp}>
                        <td>
                          <MathTex tex={`g^{${row.exp}}`} />
                        </td>
                        <td>
                          <MathTex tex={formatF2PolyTex(row.val, "\\alpha")} />
                        </td>
                        <td>
                          <span className="gf-code-inline">{formatHex(row.val, spec.degree)}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {data.powerTable.order > data.powerTable.rows.length && (
                <div className="lab-note">
                  当前乘法群共 {data.powerTable.order} 个非零元，此处展示前{" "}
                  {data.powerTable.rows.length} 项幂次。
                </div>
              )}
            </div>
          </div>

          {data.invA && data.invA.rows.length > 0 && (
            <div className="gf-card lab-section-gap">
              <div className="gf-card-title">
                扩展欧几里得求逆轨迹（在 <MathTex tex="\mathbb{F}_2[x]" /> 中解{" "}
                <MathTex tex="u(x)m(x) + v(x)a(x) = 1" />）
              </div>
              <div className="scroll-x">
                <table className="gf-table">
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
                    {data.invA.rows.map((row, idx) => (
                      <tr key={idx}>
                        <td>#{idx + 1}</td>
                        <td>
                          <MathTex tex={formatF2PolyTex(row.dividend, "x")} />
                        </td>
                        <td>
                          <MathTex tex={formatF2PolyTex(row.divisor, "x")} />
                        </td>
                        <td>
                          <MathTex tex={formatF2PolyTex(row.quotient, "x")} />
                        </td>
                        <td>
                          <MathTex tex={formatF2PolyTex(row.remainder, "x")} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="lab-item-gap">
                <strong>贝祖验证：</strong>
                <MathTex
                  tex={`(${formatF2PolyTex(data.invA.u, "x")})\\,m(x) + (${formatF2PolyTex(data.invA.v, "x")})\\,a(x) = 1`}
                />
              </div>
            </div>
          )}
        </>
      )}
    </LabBox>
  );
}
