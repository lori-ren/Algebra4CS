import { useMemo, useState } from "react";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import "./PolyLabs.scss";

interface GaussPreset {
  id: string;
  label: string;
  alpha: [number, number]; // a + b i
  beta: [number, number]; // c + d i (non-zero)
}

const GAUSS_PRESETS: GaussPreset[] = [
  { id: "g1", label: "α = 5 + 3i，β = 2 + i", alpha: [5, 3], beta: [2, 1] },
  { id: "g2", label: "α = 4 + 5i，β = 1 + 2i", alpha: [4, 5], beta: [1, 2] },
  { id: "g3", label: "α = -3 + 4i，β = 2 - i", alpha: [-3, 4], beta: [2, -1] },
  { id: "g4", label: "整除情形：α = 5，β = 2 + i", alpha: [5, 0], beta: [2, 1] },
];

function fmtGauss(re: number, im: number): string {
  if (im === 0) return String(re);
  if (re === 0) return im === 1 ? "i" : im === -1 ? "-i" : `${im}i`;
  const sign = im > 0 ? " + " : " - ";
  const absIm = Math.abs(im);
  return `${re}${sign}${absIm === 1 ? "" : absIm}i`;
}

export function GaussianLatticeLab() {
  const [alphaRe, setAlphaRe] = useState<number>(5);
  const [alphaIm, setAlphaIm] = useState<number>(3);
  const [betaRe, setBetaRe] = useState<number>(2);
  const [betaIm, setBetaIm] = useState<number>(1);

  const data = useMemo(() => {
    const normB = betaRe * betaRe + betaIm * betaIm;
    // Exact quotient alpha / beta = (alpha * conj(beta)) / normB
    const numRe = alphaRe * betaRe + alphaIm * betaIm;
    const numIm = alphaIm * betaRe - alphaRe * betaIm;
    const exactX = numRe / normB;
    const exactY = numIm / normB;
    const qRe = Math.round(exactX);
    const qIm = Math.round(exactY);
    // q * beta
    const qbRe = qRe * betaRe - qIm * betaIm;
    const qbIm = qRe * betaIm + qIm * betaRe;
    // Remainder r = alpha - q * beta
    const rRe = alphaRe - qbRe;
    const rIm = alphaIm - qbIm;
    const normR = rRe * rRe + rIm * rIm;
    const normA = alphaRe * alphaRe + alphaIm * alphaIm;

    // Enumerate all ideal multiples (m + n i) * beta covering the entire visible viewport (±range around q*beta)
    const viewHalf = 8.5;
    const cornerOffsets = [
      [-viewHalf, -viewHalf],
      [viewHalf, -viewHalf],
      [viewHalf, viewHalf],
      [-viewHalf, viewHalf],
    ];
    let minDm = 0;
    let maxDm = 0;
    let minDn = 0;
    let maxDn = 0;
    for (const [dx, dy] of cornerOffsets) {
      // (dx + dy i) / beta = ((dx*betaRe + dy*betaIm) + (dy*betaRe - dx*betaIm) i) / normB
      const u = (dx * betaRe + dy * betaIm) / normB;
      const v = (dy * betaRe - dx * betaIm) / normB;
      minDm = Math.min(minDm, Math.floor(u) - 1);
      maxDm = Math.max(maxDm, Math.ceil(u) + 1);
      minDn = Math.min(minDn, Math.floor(v) - 1);
      maxDn = Math.max(maxDn, Math.ceil(v) + 1);
    }

    const multiples: Array<{ m: number; n: number; x: number; y: number; isNearest: boolean }> = [];
    for (let dm = minDm; dm <= maxDm; dm++) {
      for (let dn = minDn; dn <= maxDn; dn++) {
        const m = qRe + dm;
        const n = qIm + dn;
        const x = m * betaRe - n * betaIm;
        const y = m * betaIm + n * betaRe;
        if (Math.abs(x - qbRe) <= viewHalf && Math.abs(y - qbIm) <= viewHalf) {
          multiples.push({ m, n, x, y, isNearest: dm === 0 && dn === 0 });
        }
      }
    }

    // Fundamental cell around q*beta: corners q*beta + (±0.5 ± 0.5i)*beta
    const cellCorners = [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0.5, 0.5],
      [-0.5, 0.5],
    ].map(([u, v]) => ({
      x: qbRe + u * betaRe - v * betaIm,
      y: qbIm + u * betaIm + v * betaRe,
    }));

    return {
      normA,
      normB,
      normR,
      exactX,
      exactY,
      qRe,
      qIm,
      qbRe,
      qbIm,
      rRe,
      rIm,
      multiples,
      cellCorners,
    };
  }, [alphaRe, alphaIm, betaRe, betaIm]);

  const applyPreset = (p: GaussPreset) => {
    setAlphaRe(p.alpha[0]);
    setAlphaIm(p.alpha[1]);
    setBetaRe(p.beta[0]);
    setBetaIm(p.beta[1]);
  };

  // SVG viewport centered around (qbRe, qbIm) with range ±7
  const size = 300;
  const range = 7.5;
  const cxWorld = data.qbRe;
  const cyWorld = data.qbIm;
  const scale = (size - 32) / (2 * range);
  const toSvgX = (x: number) => size / 2 + (x - cxWorld) * scale;
  const toSvgY = (y: number) => size / 2 - (y - cyWorld) * scale;

  const cellPoly = data.cellCorners.map((c) => `${toSvgX(c.x)},${toSvgY(c.y)}`).join(" ");
  const boundRadiusPx = Math.sqrt(0.5 * data.normB) * scale;

  return (
    <LabBox
      tag="交互实验"
      title="高斯整数环 $\mathbb{Z}[i]$ 复平面格点几何与欧几里得带余除法画板"
      note="绿色网格为理想 $(\beta) = \mathbb{Z}[i]\cdot\beta$ 的全部倍点格网；紫色正方形为最近倍点 $q\beta$ 的 Voronoi 单元格，其外接圆半径 $\frac{\sqrt{2}}{2}|\beta|$ 严格保证余数范数 $\nu(r) \le \frac{1}{2}\nu(\beta) < \nu(\beta)$"
    >
      <div className="lab-controls lab-controls--tight">
        {GAUSS_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`btn btn-sm ${
              alphaRe === p.alpha[0] &&
              alphaIm === p.alpha[1] &&
              betaRe === p.beta[0] &&
              betaIm === p.beta[1]
                ? "active"
                : ""
            }`}
            onClick={() => applyPreset(p)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="gauss-layout">
        <svg
          className="gauss-svg"
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label="高斯整数环理想格点与欧几里得带余除法几何图"
        >
          {/* Integer grid background */}
          {Array.from({ length: 17 }, (_, i) => {
            const wx = Math.floor(cxWorld) - 8 + i;
            const wy = Math.floor(cyWorld) - 8 + i;
            return (
              <g key={i}>
                <line
                  className={wx === 0 ? "gauss-axis" : "gauss-grid"}
                  x1={toSvgX(wx)}
                  y1={0}
                  x2={toSvgX(wx)}
                  y2={size}
                />
                <line
                  className={wy === 0 ? "gauss-axis" : "gauss-grid"}
                  x1={0}
                  y1={toSvgY(wy)}
                  x2={size}
                  y2={toSvgY(wy)}
                />
              </g>
            );
          })}

          {/* Voronoi square cell and guaranteed radius circle around q*beta */}
          <polygon className="gauss-cell" points={cellPoly} />
          <circle
            className="gauss-bound-circle"
            cx={toSvgX(data.qbRe)}
            cy={toSvgY(data.qbIm)}
            r={boundRadiusPx}
          />

          {/* Ideal (beta) lattice points */}
          {data.multiples.map((pt) => {
            const sx = toSvgX(pt.x);
            const sy = toSvgY(pt.y);
            if (sx < -10 || sx > size + 10 || sy < -10 || sy > size + 10) return null;
            return (
              <circle
                key={`${pt.m}-${pt.n}`}
                className={pt.isNearest ? "gauss-dot-qb" : "gauss-dot-ideal"}
                cx={sx}
                cy={sy}
                r={pt.isNearest ? 5.2 : 3.2}
              >
                <title>{`(${fmtGauss(pt.m, pt.n)})·β = ${fmtGauss(pt.x, pt.y)}`}</title>
              </circle>
            );
          })}

          {/* Remainder vector r = alpha - q*beta */}
          <line
            className="gauss-rem-vec"
            x1={toSvgX(data.qbRe)}
            y1={toSvgY(data.qbIm)}
            x2={toSvgX(alphaRe)}
            y2={toSvgY(alphaIm)}
          />

          {/* Target alpha */}
          <circle className="gauss-dot-alpha" cx={toSvgX(alphaRe)} cy={toSvgY(alphaIm)} r={5.5}>
            <title>{`α = ${fmtGauss(alphaRe, alphaIm)}`}</title>
          </circle>

          <text className="gauss-tag" x={toSvgX(alphaRe) + 8} y={toSvgY(alphaIm) - 6}>
            α
          </text>
          <text className="gauss-tag-qb" x={toSvgX(data.qbRe) + 8} y={toSvgY(data.qbIm) + 14}>
            qβ
          </text>
        </svg>

        <div className="gauss-panel">
          <div className="gauss-title">实时调整被除数 α 与除数 β</div>
          <div className="lab-controls lab-controls--tight">
            <button type="button" className="btn btn-sm" onClick={() => setAlphaRe((v) => v - 1)}>
              Re(α) -1
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setAlphaRe((v) => v + 1)}>
              Re(α) +1
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setAlphaIm((v) => v - 1)}>
              Im(α) -1
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setAlphaIm((v) => v + 1)}>
              Im(α) +1
            </button>
          </div>

          <div className="gauss-formula">
            <div>
              <strong>被除数与除数：</strong>
              <MathTex
                tex={`\\alpha = ${fmtGauss(alphaRe, alphaIm)},\\quad \\beta = ${fmtGauss(betaRe, betaIm)}`}
              />
            </div>
            <div>
              <strong>复平面精确商：</strong>
              <MathTex
                tex={`\\frac{\\alpha}{\\beta} = ${data.exactX.toFixed(2)} ${data.exactY >= 0 ? "+" : "-"} ${Math.abs(data.exactY).toFixed(2)}i`}
              />
            </div>
            <div>
              <strong>四舍五入取整商：</strong>
              <MathTex
                tex={`q = ${fmtGauss(data.qRe, data.qIm)},\\quad q\\beta = ${fmtGauss(data.qbRe, data.qbIm)}`}
              />
            </div>
            <div>
              <strong>余数：</strong>
              <MathTex tex={`r = \\alpha - q\\beta = ${fmtGauss(data.rRe, data.rIm)}`} />
            </div>
            <div className="lab-section-gap">
              <span className="poly-badge poly-badge--ok">
                范数检验：ν(r) = {data.normR} ≤ ½ ν(β) = {(data.normB / 2).toFixed(1)} &lt; ν(β) ={" "}
                {data.normB} ✓
              </span>
            </div>
          </div>
        </div>
      </div>
    </LabBox>
  );
}
