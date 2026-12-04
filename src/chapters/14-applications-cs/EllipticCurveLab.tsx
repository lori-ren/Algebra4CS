import { useMemo, useState } from "react";
import { CustomSelect } from "@/components/CustomSelect";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import {
  CURVE_PRESETS,
  EC_INFINITY,
  ecAdd,
  ecScalarMulTrace,
  enumerateCurvePoints,
  formatEcPoint,
  type CurveSpec,
  type EcPoint,
} from "./cryptoMath";
import "./AppLabs.scss";

const CURVE_OPTIONS = CURVE_PRESETS.map((c) => ({ value: c.id, label: c.label }));
const SUBSCRIPT_DIGITS = ["₀", "₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈", "₉"];

function toSubscript(n: number): string {
  return String(n)
    .split("")
    .map((ch) => SUBSCRIPT_DIGITS[Number(ch)] ?? ch)
    .join("");
}

function findDefaultIndices(spec: CurveSpec): [number, number] {
  const pts = enumerateCurvePoints(spec.p, spec.a, spec.b);
  const pi = pts.findIndex((pt) => pt.x === spec.defaultP[0] && pt.y === spec.defaultP[1]);
  const qi = pts.findIndex((pt) => pt.x === spec.defaultQ[0] && pt.y === spec.defaultQ[1]);
  return [pi >= 0 ? pi : 0, qi >= 0 ? qi : 1];
}

const [INITIAL_P_IDX, INITIAL_Q_IDX] = findDefaultIndices(CURVE_PRESETS[0]);

function computeCurveState(curveId: string, pIdx: number, qIdx: number, scalarK: number) {
  const spec = CURVE_PRESETS.find((c) => c.id === curveId) ?? CURVE_PRESETS[0];
  const affinePoints = enumerateCurvePoints(spec.p, spec.a, spec.b);
  const allPoints: EcPoint[] = [
    ...affinePoints.map((pt) => ({ infinity: false as const, x: pt.x, y: pt.y })),
    EC_INFINITY,
  ];
  const P = allPoints[pIdx % allPoints.length] ?? EC_INFINITY;
  const Q = allPoints[qIdx % allPoints.length] ?? EC_INFINITY;
  const addDetail = ecAdd(P, Q, spec.p, spec.a);
  const scalarTrace = ecScalarMulTrace(P, scalarK, spec.p, spec.a);
  return { spec, affinePoints, allPoints, P, Q, addDetail, scalarTrace };
}

export function EllipticCurveLab() {
  const [curveId, setCurveId] = useState<string>(CURVE_PRESETS[0].id);
  const [pIdx, setPIdx] = useState<number>(INITIAL_P_IDX);
  const [qIdx, setQIdx] = useState<number>(INITIAL_Q_IDX);
  const [scalarK, setScalarK] = useState<number>(4);
  const [pickTarget, setPickTarget] = useState<"P" | "Q">("P");

  const data = useMemo(
    () => computeCurveState(curveId, pIdx, qIdx, scalarK),
    [curveId, pIdx, qIdx, scalarK]
  );

  const pointOptions = data.allPoints.map((pt, idx) => ({
    value: String(idx),
    label: formatEcPoint(pt),
  }));

  const groupOrder = data.allPoints.length;
  const scalarOptions = [1, 2, 3, 4, 6, 10, groupOrder];

  const handleCurveChange = (nextId: string) => {
    const nextSpec = CURVE_PRESETS.find((c) => c.id === nextId) ?? CURVE_PRESETS[0];
    const [pi, qi] = findDefaultIndices(nextSpec);
    setCurveId(nextId);
    setPIdx(pi);
    setQIdx(qi);
    setScalarK(4);
  };

  // SVG coordinate helpers for discrete F_p x F_p grid
  const size = 280;
  const pad = 26;
  const step = (size - 2 * pad) / Math.max(1, data.spec.p - 1);
  const toSvgX = (x: number) => pad + x * step;
  const toSvgY = (y: number) => size - pad - y * step;

  const isSameAffine = (pt: EcPoint, x: number, y: number) =>
    !pt.infinity && pt.x === x && pt.y === y;

  const pSub = toSubscript(data.spec.p);

  return (
    <LabBox
      tag="交互实验"
      title="有限域椭圆曲线 $E(\mathbb{F}_p)$ 点群加法与标量倍乘画板"
      note="在离散格点 $\mathbb{F}_p \times \mathbb{F}_p$ 上点击或下拉选取点 $P, Q$，实时高亮模 $p$ 割线/切线/竖直线上的离散点并计算 $P + Q$ 与 $kP$（可点击 $k = |E(\mathbb{F}_p)|$ 观察群阶归零到 $\mathcal{O}$）"
    >
      <div className="app-grid">
        <div>
          <div className="app-card-title">选择椭圆曲线</div>
          <CustomSelect options={CURVE_OPTIONS} value={curveId} onChange={handleCurveChange} />
        </div>
        <div>
          <div className="app-card-title">
            点 <MathTex tex="P" />
          </div>
          <CustomSelect
            options={pointOptions}
            value={String(pIdx % data.allPoints.length)}
            onChange={(v) => setPIdx(Number(v))}
          />
        </div>
        <div>
          <div className="app-card-title">
            点 <MathTex tex="Q" />
          </div>
          <CustomSelect
            options={pointOptions}
            value={String(qIdx % data.allPoints.length)}
            onChange={(v) => setQIdx(Number(v))}
          />
        </div>
      </div>

      <div className="lab-controls lab-controls--tight">
        <button
          type="button"
          className={`btn btn-sm ${pickTarget === "P" ? "active" : ""}`}
          onClick={() => setPickTarget("P")}
        >
          画板点击设为 P
        </button>
        <button
          type="button"
          className={`btn btn-sm ${pickTarget === "Q" ? "active" : ""}`}
          onClick={() => setPickTarget("Q")}
        >
          画板点击设为 Q
        </button>
        {scalarOptions.map((k) => (
          <button
            key={k}
            type="button"
            className={`btn btn-sm ${scalarK === k ? "active" : ""}`}
            onClick={() => setScalarK(k)}
          >
            {k === groupOrder ? `k = ${k} (群阶)` : `k = ${k}`}
          </button>
        ))}
      </div>

      <div className="ecc-layout">
        <div>
          <svg
            className="ecc-svg"
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label={`有限域椭圆曲线 E(F_${data.spec.p}) 离散点群图`}
          >
            {Array.from({ length: data.spec.p }, (_, i) => (
              <g key={i}>
                <line
                  className={i === 0 ? "ecc-axis" : "ecc-grid-line"}
                  x1={toSvgX(i)}
                  y1={pad}
                  x2={toSvgX(i)}
                  y2={size - pad}
                />
                <line
                  className={i === 0 ? "ecc-axis" : "ecc-grid-line"}
                  x1={pad}
                  y1={toSvgY(i)}
                  x2={size - pad}
                  y2={toSvgY(i)}
                />
              </g>
            ))}

            {/* Discrete points of the mod-p secant, tangent, or vertical line */}
            {data.addDetail.linePoints.map((lp) => (
              <circle
                key={`line-${lp.x}-${lp.y}`}
                className="ecc-line-pt"
                cx={toSvgX(lp.x)}
                cy={toSvgY(lp.y)}
                r={2.1}
              />
            ))}

            {data.affinePoints.map((pt, idx) => {
              const isP = isSameAffine(data.P, pt.x, pt.y);
              const isQ = isSameAffine(data.Q, pt.x, pt.y);
              const isSum = isSameAffine(data.addDetail.result, pt.x, pt.y);
              const isK = isSameAffine(data.scalarTrace.result, pt.x, pt.y);
              const roles: string[] = [];
              if (isP) roles.push("p");
              if (isQ) roles.push("q");
              if (isSum) roles.push("sum");
              if (isK) roles.push("k");
              const primaryCls = roles.length > 0 ? `ecc-dot-${roles[0]}` : "ecc-dot";
              const cx = toSvgX(pt.x);
              const cy = toSvgY(pt.y);
              return (
                <g key={`${pt.x}-${pt.y}`}>
                  <circle
                    className={primaryCls}
                    cx={cx}
                    cy={cy}
                    r={roles.length > 0 ? 4.8 : 3.2}
                    onClick={() => (pickTarget === "P" ? setPIdx(idx) : setQIdx(idx))}
                  >
                    <title>{`(${pt.x}, ${pt.y})`}</title>
                  </circle>
                  {roles.slice(1).map((role, rIdx) => (
                    <circle
                      key={role}
                      className={`ecc-ring ecc-ring--${role}`}
                      cx={cx}
                      cy={cy}
                      r={7.5 + rIdx * 2.6}
                    />
                  ))}
                </g>
              );
            })}

            <text className="ecc-label" x={pad} y={15}>
              𝔽{pSub} × 𝔽{pSub}（共 {groupOrder} 个群元素，含 𝒪）
            </text>
          </svg>
          <div className="ecc-legend">
            <span className="ecc-swatch">
              <span className="ecc-swatch-dot ecc-swatch-dot--p" /> P
            </span>
            <span className="ecc-swatch">
              <span className="ecc-swatch-dot ecc-swatch-dot--q" /> Q
            </span>
            <span className="ecc-swatch">
              <span className="ecc-swatch-dot ecc-swatch-dot--sum" /> P + Q
            </span>
            <span className="ecc-swatch">
              <span className="ecc-swatch-dot ecc-swatch-dot--k" /> {scalarK}P
            </span>
            <span className="ecc-swatch">
              <span className="ecc-swatch-dot ecc-swatch-dot--line" /> 模 p 直线离散点
            </span>
          </div>
        </div>

        <div className="app-card">
          <div className="app-card-title">
            群加法 <MathTex tex="P + Q" /> 实时计算
          </div>
          <div className="app-mono">
            P = {formatEcPoint(data.P)}，Q = {formatEcPoint(data.Q)}
          </div>
          <div className="lab-note">判定情形：{data.addDetail.caseLabel}</div>
          <div className="app-mono">{data.addDetail.formulaNote}</div>
          <div className="lab-section-gap">
            <span className="app-pill app-pill--ok">
              P + Q = {formatEcPoint(data.addDetail.result)}
            </span>
          </div>

          <div className="app-card-title lab-section-gap">
            标量倍乘轨迹 <MathTex tex={`${scalarK}P`} />
            （ECDLP 群运算原型）
          </div>
          <div className="app-mono">
            {data.scalarTrace.multiples
              .map((pt, i) => `${i + 1}P = ${formatEcPoint(pt)}`)
              .join(" → ")}
            {data.scalarTrace.truncated
              ? ` → … → ${scalarK}P = ${formatEcPoint(data.scalarTrace.result)}`
              : ""}
          </div>
          <div className="lab-section-gap">
            <span className="app-pill">
              精确结果（二进制双倍-加）：{scalarK}P = {formatEcPoint(data.scalarTrace.result)}
            </span>
          </div>
        </div>
      </div>
    </LabBox>
  );
}
