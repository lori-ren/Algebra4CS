import { useMemo, useState } from "react";
import { CustomSelect } from "@/components/CustomSelect";
import { LabBox } from "@/components/LabBox";
import {
  gcd,
  getCyclicGenerators,
  getCyclicSubgroupByOrder,
  getDivisors,
  getGeneratedSequence,
  getSubgroupLatticeEdges,
} from "./subgroupMath";
import "./SubgroupLabs.scss";

const MODULUS_OPTIONS = [6, 8, 10, 12, 15, 16, 18, 20, 24];

function primeFactorCount(x: number): number {
  let rem = x;
  let count = 0;
  for (let p = 2; p * p <= rem; p++) {
    while (rem % p === 0) {
      count += 1;
      rem /= p;
    }
  }
  if (rem > 1) count += 1;
  return count;
}

export function CyclicLatticeLab() {
  const [n, setN] = useState<number>(12);
  const [step, setStep] = useState<number>(2);

  const safeStep = ((step % n) + n) % n;

  const data = useMemo(() => {
    const divisors = getDivisors(n);
    const generators = getCyclicGenerators(n);
    const sequence = getGeneratedSequence(n, safeStep);
    const subgroupOrder = sequence.length;
    const canonicalGen = (n / subgroupOrder) % n;
    const edges = getSubgroupLatticeEdges(divisors);
    const subgroups = divisors.map((d) => getCyclicSubgroupByOrder(n, d));

    // Group divisors by number of prime factors (with multiplicity) to display Hasse levels top-down
    const byRank = new Map<number, number[]>();
    for (const d of divisors) {
      const rank = primeFactorCount(d);
      const list = byRank.get(rank) ?? [];
      list.push(d);
      byRank.set(rank, list);
    }
    const levels = [...byRank.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([rank, orders]) => ({ rank, orders }));

    const directCovers = edges
      .filter((e) => e.childOrder === subgroupOrder)
      .map((e) => e.parentOrder);
    const directCovered = edges
      .filter((e) => e.parentOrder === subgroupOrder)
      .map((e) => e.childOrder);

    return {
      divisors,
      generators,
      sequence,
      subgroupOrder,
      canonicalGen,
      subgroups,
      levels,
      directCovers,
      directCovered,
    };
  }, [n, safeStep]);

  const radius = 84;
  const positions = Array.from({ length: n }, (_, k) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * k) / n;
    return {
      k,
      x: radius * Math.cos(angle),
      y: radius * Math.sin(angle),
    };
  });

  const inSubgroup = new Set(data.sequence);
  const handleModulusChange = (nextN: number) => {
    setN(nextN);
    setStep((prev) => prev % nextN);
  };

  return (
    <LabBox tag="交互实验" title="循环群 ℤₙ 生成轨道与子群格浏览器" note="子群 ↔ 正因数">
      <div className="lab-controls">
        <span className="lab-field">
          <span>模数 n（群 ℤₙ）：</span>
          <CustomSelect
            value={n}
            options={MODULUS_OPTIONS.map((m) => ({ value: m, label: `ℤ_${m}（${m} 阶）` }))}
            onChange={handleModulusChange}
            ariaLabel="选择循环群模数 n"
          />
        </span>
        <span className="lab-field">
          <span>选取元素 g（0..{n - 1}）：</span>
          <CustomSelect
            value={safeStep}
            options={Array.from({ length: n }, (_, k) => ({
              value: k,
              label: `g = ${k}（阶 ${n / gcd(n, k)}）`,
            }))}
            onChange={setStep}
            ariaLabel="选择循环群元素 g"
          />
        </span>
      </div>

      <div className="cyclic-stage">
        <div className="cyclic-svg-card">
          <svg
            viewBox="-114 -114 228 228"
            width="220"
            height="220"
            aria-label={`循环群 Z_${n} 中元素 ${safeStep} 的生成轨道圆图`}
          >
            <circle
              cx="0"
              cy="0"
              r={radius}
              fill="none"
              stroke="var(--border-strong)"
              strokeDasharray="3 4"
            />

            {data.sequence.length > 1 &&
              data.sequence.map((val, idx) => {
                const nextVal = data.sequence[(idx + 1) % data.sequence.length];
                const p1 = positions[val];
                const p2 = positions[nextVal];
                return (
                  <line
                    key={`${val}-${nextVal}`}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="var(--accent)"
                    strokeWidth="2.2"
                    opacity="0.85"
                  />
                );
              })}

            {positions.map((pt) => {
              const active = inSubgroup.has(pt.k);
              const isGen = pt.k === safeStep;
              return (
                <g key={pt.k} transform={`translate(${pt.x}, ${pt.y})`}>
                  <circle
                    r={n > 18 ? 10 : 12}
                    fill={isGen ? "var(--green)" : active ? "var(--accent)" : "var(--bg-elevated)"}
                    stroke={active ? "transparent" : "var(--border-strong)"}
                    strokeWidth="1.5"
                  />
                  <text
                    textAnchor="middle"
                    dy="4"
                    fontSize={n > 18 ? "9.5" : "10.5"}
                    fontFamily="monospace"
                    fontWeight={active ? "700" : "500"}
                    fill={active ? "#fff" : "var(--text-muted)"}
                  >
                    {pt.k}
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="cyclic-svg-caption">
            轨道 ⟨{safeStep}⟩（绿点为当前选取元素 g = {safeStep}）
          </div>
        </div>

        <div>
          <div className="lattice-box">
            <div className="lattice-title">
              ℤ_{n} 的全部子群格（按子群阶 d 的素因子数计重数分层，例如 12 = 2²×3 的素因子数计重数为
              3，对应子群位于第 3 层，连同第 0 层平凡子群共 4 层；点击节点切换至对应唯一 d
              阶子群）：
            </div>
            <div className="lattice-levels">
              {data.levels.map((lvl) => (
                <div key={lvl.rank} className="lattice-row">
                  <span className="lattice-rank">素因子数（计重数）{lvl.rank}</span>
                  {lvl.orders.map((d) => {
                    const canon = (n / d) % n;
                    const active = d === data.subgroupOrder;
                    return (
                      <button
                        key={d}
                        type="button"
                        className={`lattice-node ${active ? "lattice-node--active" : ""}`}
                        aria-pressed={active}
                        onClick={() => setStep(canon)}
                      >
                        ⟨{canon}⟩（{d} 阶）
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="lab-output lab-output--spaced">
            <div className="lab-output-heading">
              生成子群 ⟨{safeStep}⟩ = ⟨{data.canonicalGen}⟩
            </div>
            <div>
              <strong>轨迹顺序：</strong>
              <code>{data.sequence.join(" → ")} → 0</code>
            </div>
            <div className="lab-item-gap">
              <strong>子群阶与整群倍率：</strong>
              |⟨{safeStep}⟩| = <span className="text-accent text-strong">{data.subgroupOrder}</span>
              （= {n} / gcd({n}, {safeStep})），整群阶与子群阶之比 |ℤ_{n}| / |⟨{safeStep}⟩| ={" "}
              <strong>{n / data.subgroupOrder}</strong>（第 3 节称为指数 [ℤ_{n} : ⟨{safeStep}⟩]）
            </div>
            <div className="lab-item-gap">
              <strong>格中紧邻关系：</strong>
              直接父子群（商为素数）：
              {data.directCovers.length > 0
                ? data.directCovers.map((d) => `⟨${(n / d) % n}⟩(${d}阶)`).join("，")
                : "无（已是整群）"}
              ；直接子子群：
              {data.directCovered.length > 0
                ? data.directCovered.map((d) => `⟨${(n / d) % n}⟩(${d}阶)`).join("，")
                : "无（已是平凡子群）"}
            </div>
            <div className="lab-item-gap">
              <strong>
                整群 ℤ_{n} 的全体生成元（共 φ({n}) = {data.generators.length} 个）：
              </strong>
              <code>{`{${data.generators.join(", ")}}`}</code>
            </div>
          </div>
        </div>
      </div>
    </LabBox>
  );
}
