import { useMemo, useState } from "react";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import "./FieldLabs.scss";

const ROOT_N_OPTIONS = [3, 4, 5, 6, 8, 12];

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    [x, y] = [y, x % y];
  }
  return x;
}

const CYCLOTOMIC_POLY_TEX: Record<number, string> = {
  3: "\\Phi_3(x) = x^2 + x + 1",
  4: "\\Phi_4(x) = x^2 + 1",
  5: "\\Phi_5(x) = x^4 + x^3 + x^2 + x + 1",
  6: "\\Phi_6(x) = x^2 - x + 1",
  8: "\\Phi_8(x) = x^4 + 1",
  12: "\\Phi_{12}(x) = x^4 - x^2 + 1",
};

export function CyclotomicRootsLab() {
  const [n, setN] = useState<number>(8);
  const [selectedK, setSelectedK] = useState<number>(1);
  const [autoMultiplier, setAutoMultiplier] = useState<number>(3);

  const units = useMemo(() => {
    const out: number[] = [];
    for (let k = 1; k < n; k++) {
      if (gcd(k, n) === 1) out.push(k);
    }
    return out;
  }, [n]);

  const safeM = units.includes(autoMultiplier) ? autoMultiplier : (units[1] ?? 1);
  const safeK = selectedK % n;

  const roots = useMemo(() => {
    const r = 98;
    const cx = 140;
    const cy = 140;
    return Array.from({ length: n }, (_, k) => {
      const angle = (2 * Math.PI * k) / n;
      const x = cx + r * Math.cos(angle);
      const y = cy - r * Math.sin(angle);
      const isPrimitive = gcd(k, n) === 1;
      const order = n / gcd(k, n);
      return { k, x, y, isPrimitive, order };
    });
  }, [n]);

  // Galois automorphism sigma_m: zeta_n^k -> zeta_n^(m*k mod n)
  const autoArrows = useMemo(() => {
    return roots
      .filter((rt) => rt.isPrimitive)
      .map((rt) => {
        const targetK = (safeM * rt.k) % n;
        const dst = roots[targetK];
        return { src: rt, dst };
      });
  }, [roots, safeM, n]);

  // Orbit of selectedK under powers of zeta_n (or additive subgroup) vs Galois orbit
  const selectedRoot = roots[safeK];
  const galoisOrbit = useMemo(() => {
    const orb = new Set<number>();
    for (const u of units) {
      orb.add((u * safeK) % n);
    }
    return orb;
  }, [units, safeK, n]);

  return (
    <LabBox
      tag="交互实验"
      title="单位圆上的 $n$ 次分圆根与伽罗瓦自同构置换画板"
      note="绿色节点为本原 $n$ 次单位根（$\Phi_n(x)$ 的全部 $\varphi(n)$ 个根），灰色节点为低阶单位根；切换自同构 $\sigma_m : \zeta_n \mapsto \zeta_n^m$（$m \in (\mathbb{Z}/n\mathbb{Z})^\times$）实时观察根的置换轨道"
    >
      <div className="lab-controls lab-controls--tight">
        {ROOT_N_OPTIONS.map((m) => (
          <button
            key={m}
            type="button"
            className={`btn btn-sm ${n === m ? "active" : ""}`}
            onClick={() => {
              setN(m);
              setSelectedK(1);
            }}
          >
            n = {m}（φ({m}) ={" "}
            {Array.from({ length: m }, (_, i) => i).filter((i) => i > 0 && gcd(i, m) === 1).length}
            ）
          </button>
        ))}
      </div>

      <div className="lab-controls lab-controls--tight">
        <span>
          选择自同构{" "}
          <MathTex tex="\sigma_m \in \operatorname{Gal}(\mathbb{Q}(\zeta_n)/\mathbb{Q})" />：
        </span>
        {units.map((u) => (
          <button
            key={u}
            type="button"
            className={`btn btn-sm ${safeM === u ? "active" : ""}`}
            onClick={() => setAutoMultiplier(u)}
          >
            <MathTex tex={`\\sigma_{${u}} (\\zeta \\mapsto \\zeta^{${u}})`} />
          </button>
        ))}
      </div>

      <div className="cyclo-layout">
        <svg
          className="cyclo-svg"
          viewBox="0 0 280 280"
          role="group"
          aria-label={`复平面单位圆上的 ${n} 次单位根与分圆自同构作用图`}
        >
          <defs>
            <marker
              id="cyclo-arr"
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9.5 5 L 0 9 z" fill="var(--accent)" />
            </marker>
          </defs>

          {/* Axes & unit circle */}
          <line className="cyclo-axis" x1={20} y1={140} x2={260} y2={140} />
          <line className="cyclo-axis" x1={140} y1={20} x2={140} y2={260} />
          <circle className="cyclo-circle" cx={140} cy={140} r={98} />

          {/* Regular n-gon */}
          <polygon className="cyclo-poly" points={roots.map((r) => `${r.x},${r.y}`).join(" ")} />

          {/* Galois automorphism arrows on primitive roots */}
          {autoArrows.map(({ src, dst }) => {
            if (src.k === dst.k) return null;
            const dx = dst.x - src.x;
            const dy = dst.y - src.y;
            const len = Math.hypot(dx, dy) || 1;
            const x1 = src.x + (dx / len) * 10;
            const y1 = src.y + (dy / len) * 10;
            const x2 = dst.x - (dx / len) * 12;
            const y2 = dst.y - (dy / len) * 12;
            const mx = (x1 + x2) / 2;
            const my = (y1 + y2) / 2;
            // Bend slightly toward center so opposite arrows separate cleanly
            const cpx = mx + (140 - mx) * 0.22;
            const cpy = my + (140 - my) * 0.22;
            return (
              <path
                key={`arr-${src.k}-${dst.k}`}
                className="cyclo-arrow"
                d={`M ${x1} ${y1} Q ${cpx} ${cpy} ${x2} ${y2}`}
                markerEnd="url(#cyclo-arr)"
              />
            );
          })}

          {/* Root dots */}
          {roots.map((rt) => {
            const isSel = rt.k === safeK;
            const inOrb = galoisOrbit.has(rt.k);
            const cls = isSel
              ? "cyclo-dot cyclo-dot--sel"
              : rt.isPrimitive
                ? "cyclo-dot cyclo-dot--prim"
                : inOrb
                  ? "cyclo-dot cyclo-dot--orb"
                  : "cyclo-dot";
            const lx = 140 + (rt.x - 140) * 1.22;
            const ly = 140 + (rt.y - 140) * 1.22 + 3;
            return (
              <g
                key={rt.k}
                className="cyclo-node"
                role="button"
                tabIndex={0}
                aria-pressed={isSel}
                aria-label={`选择单位根 ζ_${n}^${rt.k}（乘法阶 ${rt.order}，${rt.isPrimitive ? "本原根" : "非本原根"}）`}
                onClick={() => setSelectedK(rt.k)}
                onKeyDown={(ev) => {
                  if (ev.key === "Enter" || ev.key === " ") {
                    ev.preventDefault();
                    setSelectedK(rt.k);
                  }
                }}
              >
                <circle
                  className={cls}
                  cx={rt.x}
                  cy={rt.y}
                  r={isSel ? 7 : rt.isPrimitive ? 5.5 : 4.2}
                >
                  <title>{`ζ_${n}^${rt.k}（阶 = ${rt.order}）`}</title>
                </circle>
                <text className="cyclo-label" x={lx} y={ly} textAnchor="middle">
                  {rt.k === 0 ? "1" : rt.k === 1 ? "ζ" : `ζ^${rt.k}`}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="cyclo-info">
          <div className="cyclo-info-title">
            <MathTex tex={CYCLOTOMIC_POLY_TEX[n] ?? `\\Phi_{${n}}(x)`} />
          </div>
          <div>
            <strong>扩张次数与伽罗瓦群：</strong>
            <MathTex
              tex={`[\\mathbb{Q}(\\zeta_{${n}}) : \\mathbb{Q}] = \\varphi(${n}) = ${units.length},\\quad \\operatorname{Gal}(\\mathbb{Q}(\\zeta_{${n}})/\\mathbb{Q}) \\cong (\\mathbb{Z}/${n}\\mathbb{Z})^\\times`}
            />
          </div>
          <div className="lab-item-gap">
            <strong>当前选中根：</strong>
            <MathTex tex={`\\zeta_{${n}}^{${safeK}}`} /> — 乘法阶为{" "}
            <strong>{selectedRoot.order}</strong>（
            {selectedRoot.isPrimitive
              ? "本原 n 次单位根 ✓"
              : `非本原，属于 Φ_${selectedRoot.order}(x) 的根`}
            ）
          </div>
          <div className="lab-item-gap">
            <strong>伽罗瓦轨道（同一极小多项式的全部共轭根）：</strong>
            <MathTex
              tex={`\\{${[...galoisOrbit]
                .sort((a, b) => a - b)
                .map((k) => (k === 0 ? "1" : `\\zeta^{${k}}`))
                .join(",\\; ")}\\}`}
            />{" "}
            （共 {galoisOrbit.size} 个根，对应不可约分圆多项式{" "}
            <MathTex tex={`\\Phi_{${selectedRoot.order}}(x)`} />）
          </div>
          <div className="lab-item-gap">
            <strong>当前自同构作用：</strong>
            <MathTex
              tex={`\\sigma_{${safeM}}(\\zeta_{${n}}^{${safeK}}) = \\zeta_{${n}}^{${(safeM * safeK) % n}}`}
            />
            {safeM === n - 1 ? "（恰好是复共轭 z ↦ z̄！）" : ""}
          </div>
        </div>
      </div>
    </LabBox>
  );
}
