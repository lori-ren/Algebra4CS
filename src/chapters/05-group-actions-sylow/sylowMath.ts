// Math helpers for Chapter 05 labs: Burnside coloring orbit counting (C_n / D_n) and Sylow n_p constraint solver.

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

export interface BurnsideElementRow {
  label: string;
  cycleCount: number;
  fixedPoints: bigint;
  kind: "rotation" | "reflection";
}

export interface BurnsideResult {
  groupOrder: number;
  rows: BurnsideElementRow[];
  totalFixed: bigint;
  orbitCount: bigint;
}

function powBig(base: number, exp: number): bigint {
  let res = 1n;
  const b = BigInt(base);
  for (let i = 0; i < exp; i++) res *= b;
  return res;
}

// Computes exact Burnside fixed-point table for vertex colorings of a regular n-gon (n >= 3)
// with k colors under cyclic rotations C_n (necklaces) or dihedral symmetries D_n (bracelets).
export function computeBurnsidePolygon(
  n: number,
  k: number,
  includeReflections: boolean
): BurnsideResult {
  const rows: BurnsideElementRow[] = [];

  // Rotations r^j (0 <= j < n) decompose vertices into gcd(n, j) disjoint cycles of equal length
  for (let j = 0; j < n; j++) {
    const cycles = gcd(n, j);
    let angleLabel = "0°";
    if (j > 0) {
      const degNum = 360 * j;
      if (degNum % n === 0) {
        angleLabel = `${degNum / n}°`;
      } else {
        const g = gcd(degNum, n);
        angleLabel = `${degNum / g}/${n / g}° ≈ ${(degNum / n).toFixed(1)}°`;
      }
    }
    rows.push({
      label: j === 0 ? "e (0°)" : `r^${j} (${angleLabel})`,
      cycleCount: cycles,
      fixedPoints: powBig(k, cycles),
      kind: "rotation",
    });
  }

  if (includeReflections) {
    if (n % 2 === 1) {
      // Every reflection fixes 1 vertex and pairs the remaining (n - 1) / 2 pairs -> (n + 1) / 2 cycles
      const cycles = (n + 1) / 2;
      for (let j = 0; j < n; j++) {
        rows.push({
          label: `s_${j}（过顶点 ${j} 翻转）`,
          cycleCount: cycles,
          fixedPoints: powBig(k, cycles),
          kind: "reflection",
        });
      }
    } else {
      // n/2 reflections through opposite vertices: 2 fixed + (n-2)/2 pairs -> n/2 + 1 cycles
      const vertCycles = n / 2 + 1;
      for (let j = 0; j < n / 2; j++) {
        rows.push({
          label: `s_v${j}（过对顶翻转）`,
          cycleCount: vertCycles,
          fixedPoints: powBig(k, vertCycles),
          kind: "reflection",
        });
      }
      // n/2 reflections through opposite edge midpoints: n/2 pairs -> n/2 cycles
      const edgeCycles = n / 2;
      for (let j = 0; j < n / 2; j++) {
        rows.push({
          label: `s_e${j}（过对边中点翻转）`,
          cycleCount: edgeCycles,
          fixedPoints: powBig(k, edgeCycles),
          kind: "reflection",
        });
      }
    }
  }

  const groupOrder = rows.length;
  const totalFixed = rows.reduce((acc, r) => acc + r.fixedPoints, 0n);
  const orbitCount = totalFixed / BigInt(groupOrder);

  return { groupOrder, rows, totalFixed, orbitCount };
}

export interface PrimeFactor {
  p: number;
  exp: number;
  pPower: number;
}

export function factorize(n: number): PrimeFactor[] {
  const factors: PrimeFactor[] = [];
  let rem = n;
  for (let p = 2; p * p <= rem; p++) {
    if (rem % p === 0) {
      let exp = 0;
      let pPower = 1;
      while (rem % p === 0) {
        exp += 1;
        pPower *= p;
        rem /= p;
      }
      factors.push({ p, exp, pPower });
    }
  }
  if (rem > 1) {
    factors.push({ p: rem, exp: 1, pPower: rem });
  }
  return factors;
}

export function getDivisors(n: number): number[] {
  const divs: number[] = [];
  for (let d = 1; d * d <= n; d++) {
    if (n % d === 0) {
      divs.push(d);
      if (d * d !== n) divs.push(n / d);
    }
  }
  return divs.sort((a, b) => a - b);
}

export interface SylowPrimeConstraint {
  p: number;
  exp: number;
  pPower: number;
  m: number; // n / p^exp
  candidates: number[]; // All d | m with d === 1 (mod p)
  forcedNormal: boolean; // True iff candidates === [1]
}

export interface SylowAnalysis {
  n: number;
  factors: PrimeFactor[];
  constraints: SylowPrimeConstraint[];
  verdictTitle: string;
  verdictDetail: string;
  isGuaranteedNonSimple: boolean;
}

// Analyzes Sylow III constraints for finite groups of order n >= 2.
export function analyzeSylowOrder(n: number): SylowAnalysis {
  const factors = factorize(n);
  const constraints: SylowPrimeConstraint[] = factors.map(({ p, exp, pPower }) => {
    const m = n / pPower;
    const candidates = getDivisors(m).filter((d) => d % p === 1);
    return {
      p,
      exp,
      pPower,
      m,
      candidates,
      forcedNormal: candidates.length === 1 && candidates[0] === 1,
    };
  });

  // Case 1: Prime order
  if (factors.length === 1 && factors[0].exp === 1) {
    return {
      n,
      factors,
      constraints,
      isGuaranteedNonSimple: false,
      verdictTitle: `素数阶群（|G| = ${n}）：必为循环单群 ℤ_${n}`,
      verdictDetail: "无真非平凡子群，本身即为交换单群。",
    };
  }

  // Case 2: Prime power p^k (k >= 2)
  if (factors.length === 1 && factors[0].exp >= 2) {
    const { p, exp } = factors[0];
    return {
      n,
      factors,
      constraints,
      isGuaranteedNonSimple: true,
      verdictTitle: `非平凡 p-群（|G| = ${p}^${exp}）：必存在非平凡中心，绝非单群`,
      verdictDetail: `由类方程推论，|Z(G)| ≥ ${p}；若 Z(G) < G 则 Z(G) 为真非平凡正规子群，若 Z(G) = G（阿贝尔群）则其真非平凡子群皆正规。`,
    };
  }

  // Case 3: Some prime p forces n_p = 1
  const forced = constraints.filter((c) => c.forcedNormal);
  if (forced.length > 0) {
    const forcedDesc = forced.map((c) => `n_${c.p} = 1（唯一 ${c.pPower} 阶正规子群）`).join("，");
    const allForced = forced.length === constraints.length;
    return {
      n,
      factors,
      constraints,
      isGuaranteedNonSimple: true,
      verdictTitle: allForced
        ? `全部 Sylow 子群均唯一正规：任意 ${n} 阶群必分解为它们的直积（非单群）`
        : `存在唯一正规 Sylow 子群：不存在 ${n} 阶单群`,
      verdictDetail: allForced
        ? `各素因子均满足 n_p = 1（${forcedDesc}），故任意 ${n} 阶群必同构于其全体 Sylow 子群的内直积（若各指数皆为 1，则必为循环群 ℤ_${n}）。`
        : `由西罗第三定理直接锁死 ${forcedDesc}，该子群是真非平凡正规子群，故不存在 ${n} 阶单群。`,
    };
  }

  // Case 4: Element-counting bound (exact for prime-order Sylow subgroups where distinct P_p intersect trivially)
  // If every Sylow p-subgroup has prime order p (exp === 1), assuming no normal Sylow subgroup means
  // each p contributes at least minNonOne(n_p) * (p - 1) elements of order p, mutually disjoint across primes.
  const primeExpConstraints = constraints.filter((c) => c.exp === 1);
  const nonTrivialMinElements = primeExpConstraints.reduce((acc, c) => {
    const minGt1 = c.candidates.find((d) => d > 1) ?? 1;
    return acc + minGt1 * (c.p - 1);
  }, 0);

  if (nonTrivialMinElements >= n) {
    const breakdown = primeExpConstraints
      .map((c) => {
        const minGt1 = c.candidates.find((d) => d > 1) ?? 1;
        return `${minGt1}×(${c.p}−1)=${minGt1 * (c.p - 1)} 个 ${c.p} 阶元`;
      })
      .join(" + ");
    return {
      n,
      factors,
      constraints,
      isGuaranteedNonSimple: true,
      verdictTitle: `元素计数推出矛盾：不存在 ${n} 阶单群`,
      verdictDetail: `若各素数阶 Sylow 子群均不正规（n_p > 1），仅不同素数阶元素就至少需要 ${breakdown} = ${nonTrivialMinElements} 个，加上单位元后严格超过群阶 ${n}，矛盾！故必至少有一个 n_p = 1。`,
    };
  }

  return {
    n,
    factors,
    constraints,
    isGuaranteedNonSimple: false,
    verdictTitle: `仅凭基本 n_p 约束与素数阶计数尚不能直接排除 ${n} 阶单群`,
    verdictDetail:
      n === 60
        ? "60 = 2²·3·5 正是最小非交换单群 A₅ 的阶数（在 A₅ 中 n₂ = 5, n₃ = 10, n₅ = 6，没有任何 n_p = 1）。"
        : "需结合更精细的群作用（如向 S_{n_p} 的共轭同态、交集分析或 Burnside pᵃqᵇ 定理）进一步判断。",
  };
}
