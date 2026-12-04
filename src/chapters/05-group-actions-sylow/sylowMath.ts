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
  key: string;
  tex: string;
  suffix: string;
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
      key: `rot-${j}`,
      tex: j === 0 ? "e" : j === 1 ? "r" : `r^{${j}}`,
      suffix: `（${angleLabel}）`,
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
          key: `ref-${j}`,
          tex: `s_{${j}}`,
          suffix: `（过顶点 ${j} 翻转）`,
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
          key: `ref-v${j}`,
          tex: `s_{v${j}}`,
          suffix: "（过对顶翻转）",
          cycleCount: vertCycles,
          fixedPoints: powBig(k, vertCycles),
          kind: "reflection",
        });
      }
      // n/2 reflections through opposite edge midpoints: n/2 pairs -> n/2 cycles
      const edgeCycles = n / 2;
      for (let j = 0; j < n / 2; j++) {
        rows.push({
          key: `ref-e${j}`,
          tex: `s_{e${j}}`,
          suffix: "（过对边中点翻转）",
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
      verdictTitle: `素数阶群（$|G| = ${n}$）：必为循环单群 $\\mathbb{Z}_{${n}}$`,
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
      verdictTitle: `非平凡 $p$-群（$|G| = ${p}^{${exp}}$）：必存在非平凡中心，绝非单群`,
      verdictDetail: `由类方程推论，$|Z(G)| \\ge ${p}$；若 $Z(G) < G$ 则 $Z(G)$ 为真非平凡正规子群，若 $Z(G) = G$（阿贝尔群）则其真非平凡子群皆正规。`,
    };
  }

  // Case 3: Some prime p forces n_p = 1
  const forced = constraints.filter((c) => c.forcedNormal);
  if (forced.length > 0) {
    const forcedDesc = forced
      .map((c) => `$n_{${c.p}} = 1$（唯一 ${c.pPower} 阶正规子群）`)
      .join("，");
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
        ? `各素因子均满足 $n_p = 1$（${forcedDesc}），故任意 ${n} 阶群必同构于其全体 Sylow 子群的内直积（若各指数皆为 1，则必为循环群 $\\mathbb{Z}_{${n}}$）。`
        : `由西罗第三定理直接锁死 ${forcedDesc}，该子群是真非平凡正规子群，故不存在 ${n} 阶单群。`,
    };
  }

  // Case 4: Prime-order element counting bound (exact for exp === 1 Sylow subgroups whose distinct copies intersect trivially)
  // Assuming every exp === 1 Sylow subgroup has n_p > 1, they contribute at least
  // M = sum_{exp=1} min(n_p > 1) * (p - 1) mutually disjoint non-identity elements of prime orders.
  const primeExpConstraints = constraints.filter((c) => c.exp === 1);
  const nonTrivialMinElements = primeExpConstraints.reduce((acc, c) => {
    const minGt1 = c.candidates.find((d) => d > 1) ?? 1;
    return acc + minGt1 * (c.p - 1);
  }, 0);

  if (nonTrivialMinElements >= n) {
    const breakdown = primeExpConstraints
      .map((c) => {
        const minGt1 = c.candidates.find((d) => d > 1) ?? 1;
        return `$${minGt1} \\times (${c.p} - 1) = ${minGt1 * (c.p - 1)}$ 个 ${c.p} 阶元`;
      })
      .join(" $+$ ");
    return {
      n,
      factors,
      constraints,
      isGuaranteedNonSimple: true,
      verdictTitle: `元素计数推出矛盾：不存在 ${n} 阶单群`,
      verdictDetail: `若各素数阶 Sylow 子群均不正规（$n_p > 1$），仅不同素数阶元素就至少需要 ${breakdown} $= ${nonTrivialMinElements}$ 个，加上单位元后严格超过群阶 ${n}，矛盾！故必至少有一个 $n_p = 1$。`,
    };
  }

  // Case 5: Remaining-slot squeeze for a higher prime-power Sylow q-subgroup (exp >= 2).
  // Elements of a Sylow q-subgroup have order dividing q^exp, so they are completely disjoint
  // from all prime-order elements counted in M (for primes p != q with exp === 1).
  // Thus if n - M <= q^exp, the remaining slots can hold at most ONE Sylow q-subgroup (forcing n_q = 1).
  if (nonTrivialMinElements > 0) {
    const remainingSlots = n - nonTrivialMinElements;
    const squeezedPower = constraints.find((c) => c.exp >= 2 && remainingSlots <= c.pPower);
    if (squeezedPower) {
      const breakdown = primeExpConstraints
        .map((c) => {
          const minGt1 = c.candidates.find((d) => d > 1) ?? 1;
          return `$${minGt1} \\times (${c.p} - 1) = ${minGt1 * (c.p - 1)}$ 个 ${c.p} 阶元`;
        })
        .join(" $+$ ");
      const squeezeConclusion =
        remainingSlots < squeezedPower.pPower
          ? `连 1 个 ${squeezedPower.pPower} 阶子群都无法容纳，直接导出矛盾！故必至少有一个素数阶 Sylow 子群唯一正规（$n_p = 1$）。`
          : `至多只够容纳 1 个 ${squeezedPower.pPower} 阶子群，强制 $n_{${squeezedPower.p}} = 1$！`;
      return {
        n,
        factors,
        constraints,
        isGuaranteedNonSimple: true,
        verdictTitle:
          remainingSlots < squeezedPower.pPower
            ? `剩余空间不足导出矛盾：不存在 ${n} 阶单群`
            : `剩余空间挤压推出唯一正规 Sylow 子群：不存在 ${n} 阶单群`,
        verdictDetail: `若各素数阶 Sylow 子群均不正规（$n_p > 1$），仅这些素数阶元素就已占去至少 ${breakdown} $= ${nonTrivialMinElements}$ 个位置；而 Sylow $${squeezedPower.p}$-子群（阶 ${squeezedPower.pPower}）的元素阶均为 $${squeezedPower.p}$ 的幂，与前者完全不交，只能落入剩余的 $${n} - ${nonTrivialMinElements} = ${remainingSlots}$ 个元素中——${squeezeConclusion}`,
      };
    }
  }

  // Case 6: Small-index embedding criterion (Exercise 5.5):
  // If G is simple, any proper subgroup of index k > 1 forces G to embed into S_k, so |G| | k!.
  // We only evaluate exact divisibility for k <= 12; any candidate with k > 12 is conservatively
  // kept unruled-out rather than claiming it passes divisibility.
  const smallIndexFailure = constraints
    .map((c) => {
      const nonOneCandidates = c.candidates.filter((d) => d > 1);
      const unruledOutCandidates = nonOneCandidates.filter((k) => {
        if (k > 12) return true; // Only test k <= 12; conservatively keep larger candidates unruled-out
        let fact = 1n;
        for (let i = 2; i <= k; i++) fact *= BigInt(i);
        return fact % BigInt(n) === 0n;
      });
      return { c, nonOneCandidates, unruledOutCandidates };
    })
    .find(
      ({ nonOneCandidates, unruledOutCandidates }) =>
        nonOneCandidates.length > 0 && unruledOutCandidates.length === 0
    );

  if (smallIndexFailure) {
    const { c, nonOneCandidates } = smallIndexFailure;
    const maxK = nonOneCandidates[nonOneCandidates.length - 1];
    let fact = 1n;
    for (let i = 2; i <= maxK; i++) fact *= BigInt(i);
    return {
      n,
      factors,
      constraints,
      isGuaranteedNonSimple: true,
      verdictTitle: `对称群嵌入判据排除单群（习题 5.5）：不存在 ${n} 阶单群`,
      verdictDetail: `若 $n_{${c.p}} > 1$，则其所有大于 1 的候选值 $\\{${nonOneCandidates.join(", ")}\\}$ 均不满足 $${n} \\mid n_{${c.p}}!$（例如最大候选 $k = ${maxK}$ 仅有 $${maxK}! = ${fact.toString()}$，不被 ${n} 整除）。由 $G$ 共轭作用于 $\\operatorname{Syl}_{${c.p}}(G)$ 诱导的同态 $G \\to S_k$（因 $n_{${c.p}} > 1$ 且共轭作用传递，故该同态非平凡，若 $G$ 为单群则核必为 $\\{e\\}$ 即必单射），矛盾！故必存在真非平凡正规子群。`,
    };
  }

  const sylowIndexFailure = constraints.find((c) => {
    if (c.m <= 1 || c.m > 12) return false;
    let fact = 1n;
    for (let i = 2; i <= c.m; i++) fact *= BigInt(i);
    return fact % BigInt(n) !== 0n;
  });

  if (sylowIndexFailure) {
    let fact = 1n;
    for (let i = 2; i <= sylowIndexFailure.m; i++) fact *= BigInt(i);
    return {
      n,
      factors,
      constraints,
      isGuaranteedNonSimple: true,
      verdictTitle: `小指数子群嵌入判据排除单群（习题 5.5）：不存在 ${n} 阶单群`,
      verdictDetail: `Sylow $${sylowIndexFailure.p}$-子群 $P$（阶 ${sylowIndexFailure.pPower}）在 $G$ 中的指数为 $k = [G : P] = ${sylowIndexFailure.m}$。由 $G$ 左平移作用于陪集空间 $G/P$ 诱导的同态 $G \\to S_{${sylowIndexFailure.m}}$，若 $G$ 为单群则必单射，要求 $${n} \\mid ${sylowIndexFailure.m}! = ${fact.toString()}$，矛盾！故必存在真非平凡正规子群。`,
    };
  }

  return {
    n,
    factors,
    constraints,
    isGuaranteedNonSimple: false,
    verdictTitle: `仅凭基本 $n_p$ 约束、素数阶计数与小指数嵌入尚不能直接排除 ${n} 阶单群`,
    verdictDetail:
      n === 60
        ? "$60 = 2^2 \\cdot 3 \\cdot 5$ 正是最小非交换单群 $A_5$ 的阶数（在 $A_5$ 中 $n_2 = 5,\\; n_3 = 10,\\; n_5 = 6$，没有任何 $n_p = 1$，详见习题 5.6）。"
        : "需结合更精细的交集分析、正规化子计数或更深入的有限群结构定理进一步判断。",
  };
}
