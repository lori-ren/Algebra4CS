// Pure mathematical algorithms for Chapter 06 interactive labs:
// 1. Finite abelian group classifier (elementary divisors <-> invariant factors + Z_n^x structure)
// 2. Semidirect product N ⋊_φ H Cayley table builder, element orders, and isomorphism analyzer.

export interface PrimePowerFactor {
  p: number;
  exp: number;
}

export interface AbelianGroupDecomposition {
  key: string;
  /** Elementary divisors grouped by prime, sorted by prime ascending then exponent ascending */
  elementaryDivisors: Array<{ p: number; exp: number; power: number }>;
  /** Invariant factors d_1 | d_2 | ... | d_k (d_1 > 1) */
  invariantFactors: number[];
  /** Group exponent = largest invariant factor (max element order) */
  exponent: number;
  isCyclic: boolean;
  elementaryTex: string;
  invariantTex: string;
}

export interface UnitGroupStructure {
  n: number;
  phi: number;
  elementaryTex: string;
  invariantFactors: number[];
  invariantTex: string;
  exponent: number;
  isCyclic: boolean;
}

export function factorize(n: number): PrimePowerFactor[] {
  const factors: PrimePowerFactor[] = [];
  let rem = n;
  for (let p = 2; p * p <= rem; p++) {
    if (rem % p === 0) {
      let exp = 0;
      while (rem % p === 0) {
        rem = Math.floor(rem / p);
        exp++;
      }
      factors.push({ p, exp });
    }
  }
  if (rem > 1) {
    factors.push({ p: rem, exp: 1 });
  }
  return factors;
}

/** Generate all integer partitions of `total` in ascending part order, e.g. 3 -> [[1,1,1],[1,2],[3]]. */
export function integerPartitions(total: number, minPart = 1): number[][] {
  if (total === 0) return [[]];
  const result: number[][] = [];
  for (let first = minPart; first <= total; first++) {
    for (const rest of integerPartitions(total - first, first)) {
      result.push([first, ...rest]);
    }
  }
  return result;
}

/** Convert prime-wise exponent partitions to invariant factor chain d_1 | d_2 | ... | d_k. */
export function elementaryToInvariantFactors(
  primeParts: Array<{ p: number; exps: number[] }>
): number[] {
  const maxLen = primeParts.reduce((m, item) => Math.max(m, item.exps.length), 0);
  if (maxLen === 0) return [];

  const factors = new Array<number>(maxLen).fill(1);
  // Right-align each prime's sorted exponents (largest exponents multiply into the rightmost factor)
  for (const { p, exps } of primeParts) {
    const sorted = [...exps].sort((a, b) => a - b);
    const offset = maxLen - sorted.length;
    for (let i = 0; i < sorted.length; i++) {
      factors[offset + i] *= p ** sorted[i];
    }
  }
  return factors;
}

function formatZProdTex(moduli: number[]): string {
  if (moduli.length === 0) return "\\{0\\}";
  return moduli.map((m) => `\\mathbb{Z}_{${m}}`).join(" \\times ");
}

/** Enumerate all non-isomorphic finite abelian groups of order n >= 1. */
export function classifyFiniteAbelianGroups(n: number): {
  n: number;
  factors: PrimePowerFactor[];
  groups: AbelianGroupDecomposition[];
} {
  if (n === 1) {
    return {
      n: 1,
      factors: [],
      groups: [
        {
          key: "1",
          elementaryDivisors: [],
          invariantFactors: [],
          exponent: 1,
          isCyclic: true,
          elementaryTex: "\\{0\\}",
          invariantTex: "\\{0\\}",
        },
      ],
    };
  }

  const factors = factorize(n);
  const perPrimePartitions = factors.map(({ p, exp }) => ({
    p,
    partitions: integerPartitions(exp),
  }));

  // Cartesian product across all prime powers
  let combos: Array<Array<{ p: number; exps: number[] }>> = [[]];
  for (const entry of perPrimePartitions) {
    const next: Array<Array<{ p: number; exps: number[] }>> = [];
    for (const prefix of combos) {
      for (const exps of entry.partitions) {
        next.push([...prefix, { p: entry.p, exps }]);
      }
    }
    combos = next;
  }

  const groups: AbelianGroupDecomposition[] = combos.map((combo) => {
    const elementaryDivisors: Array<{ p: number; exp: number; power: number }> = [];
    for (const { p, exps } of combo) {
      for (const exp of exps) {
        elementaryDivisors.push({ p, exp, power: p ** exp });
      }
    }
    const invariantFactors = elementaryToInvariantFactors(combo);
    const exponent = invariantFactors[invariantFactors.length - 1] ?? 1;
    const isCyclic = invariantFactors.length <= 1;

    return {
      key: invariantFactors.join("-"),
      elementaryDivisors,
      invariantFactors,
      exponent,
      isCyclic,
      elementaryTex: formatZProdTex(elementaryDivisors.map((d) => d.power)),
      invariantTex: formatZProdTex(invariantFactors),
    };
  });

  // Sort cyclic (length 1) first, then fewer invariant factors, then largest exponent first
  groups.sort((a, b) => {
    if (a.invariantFactors.length !== b.invariantFactors.length) {
      return a.invariantFactors.length - b.invariantFactors.length;
    }
    for (let i = a.invariantFactors.length - 1; i >= 0; i--) {
      if (a.invariantFactors[i] !== b.invariantFactors[i]) {
        return b.invariantFactors[i] - a.invariantFactors[i];
      }
    }
    return 0;
  });

  return { n, factors, groups };
}

/**
 * Decompose the multiplicative group (Z/nZ)^x into elementary divisors and invariant factors
 * using CRT plus the structure of (Z/p^k Z)^x:
 *   - p odd: cyclic of order p^{k-1}(p - 1)
 *   - p = 2, k = 1: trivial {1}
 *   - p = 2, k = 2: Z_2
 *   - p = 2, k >= 3: Z_2 x Z_{2^{k-2}}
 */
export function analyzeUnitGroup(n: number): UnitGroupStructure {
  if (n <= 2) {
    return {
      n,
      phi: 1,
      elementaryTex: "\\{1\\}",
      invariantFactors: [],
      invariantTex: "\\{1\\}",
      exponent: 1,
      isCyclic: true,
    };
  }

  const factors = factorize(n);
  const cyclicOrders: number[] = [];
  let phi = 1;

  for (const { p, exp } of factors) {
    const phiPk = p ** (exp - 1) * (p - 1);
    phi *= phiPk;
    if (p === 2) {
      if (exp === 2) {
        cyclicOrders.push(2);
      } else if (exp >= 3) {
        cyclicOrders.push(2, 2 ** (exp - 2));
      }
    } else {
      cyclicOrders.push(phiPk);
    }
  }

  // Factor each cyclic order into prime powers to collect elementary divisors
  const byPrime = new Map<number, number[]>();
  for (const ord of cyclicOrders) {
    for (const { p, exp } of factorize(ord)) {
      const list = byPrime.get(p) ?? [];
      list.push(exp);
      byPrime.set(p, list);
    }
  }

  const primeParts = [...byPrime.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([p, exps]) => ({ p, exps: [...exps].sort((a, b) => a - b) }));

  const elementaryModuli: number[] = [];
  for (const { p, exps } of primeParts) {
    for (const exp of exps) elementaryModuli.push(p ** exp);
  }
  const invariantFactors = elementaryToInvariantFactors(primeParts);
  const exponent = invariantFactors[invariantFactors.length - 1] ?? 1;

  return {
    n,
    phi,
    elementaryTex: formatZProdTex(elementaryModuli),
    invariantFactors,
    invariantTex: formatZProdTex(invariantFactors),
    exponent,
    isCyclic: invariantFactors.length <= 1,
  };
}

// ============================================================================
// Semidirect Product N ⋊_φ H Builder (for N = Z_m, H = Z_k, φ(1) = multiplication by r mod m)
// ============================================================================

export interface SemidirectPreset {
  id: string;
  label: string;
  m: number; // |N| for N = Z_m
  k: number; // |H| for H = Z_k
  r: number; // Aut(Z_m) action: φ(1)(a) = (r * a) mod m, requiring gcd(r, m) = 1 and r^k ≡ 1 (mod m)
  isomorphismNameTex: string;
  summary: string;
}

export const SEMIDIRECT_PRESETS: SemidirectPreset[] = [
  {
    id: "z3-z2-direct",
    label: String.raw`$\mathbb{Z}_3 \times \mathbb{Z}_2$（平凡作用 $r = 1$）`,
    m: 3,
    k: 2,
    r: 1,
    isomorphismNameTex: "\\mathbb{Z}_3 \\times \\mathbb{Z}_2 \\cong \\mathbb{Z}_6",
    summary: String.raw`平凡同态 $\varphi(h) = \mathrm{id}$ 不扭曲乘法，半直积退化为直积 $\mathbb{Z}_3 \times \mathbb{Z}_2 \cong \mathbb{Z}_6$（6 阶阿贝尔循环群）。`,
  },
  {
    id: "z3-z2-d3",
    label: String.raw`$\mathbb{Z}_3 \rtimes_{-1} \mathbb{Z}_2 \cong D_3$（反演作用 $r = 2$）`,
    m: 3,
    k: 2,
    r: 2,
    isomorphismNameTex: "D_3 \\cong S_3",
    summary: String.raw`取 $r = 2 \equiv -1 \pmod 3$（满足 $2^2 \equiv 1 \pmod 3$），反射共轭旋转使其反向：$h n h^{-1} = n^{-1}$，精确构造出 6 阶非交换群 $D_3 \cong S_3$。`,
  },
  {
    id: "z4-z2-d4",
    label: String.raw`$\mathbb{Z}_4 \rtimes_{-1} \mathbb{Z}_2 \cong D_4$（反演作用 $r = 3$）`,
    m: 4,
    k: 2,
    r: 3,
    isomorphismNameTex: "D_4",
    summary: String.raw`取 $r = 3 \equiv -1 \pmod 4$，拼出 8 阶二面体群 $D_4$（含 5 个 2 阶元与 2 个 4 阶元；对比之下 $Q_8$ 无法写成非平凡半直积）。`,
  },
  {
    id: "z5-z4-frob",
    label: String.raw`$\mathbb{Z}_5 \rtimes_2 \mathbb{Z}_4 \cong F_{20}$（4 阶作用 $r = 2$）`,
    m: 5,
    k: 4,
    r: 2,
    isomorphismNameTex: "F_{20} \\cong \\mathbb{Z}_5 \\rtimes_2 \\mathbb{Z}_4",
    summary: String.raw`因 $\operatorname{Aut}(\mathbb{Z}_5) \cong \mathbb{Z}_5^\times \cong \mathbb{Z}_4$，$r = 2$ 是 4 阶生成元（$2^4 = 16 \equiv 1 \pmod 5$），构造出 20 阶弗罗贝尼乌斯群（等价于模 $5$ 仿射变换群 $x \mapsto ax + b$，其中 $a \in \mathbb{Z}_5^\times,\; b \in \mathbb{Z}_5$）。`,
  },
  {
    id: "z6-z2-d6",
    label: String.raw`$\mathbb{Z}_6 \rtimes_{-1} \mathbb{Z}_2 \cong D_6$（反演作用 $r = 5$）`,
    m: 6,
    k: 2,
    r: 5,
    isomorphismNameTex: "D_6",
    summary: String.raw`取 $r = 5 \equiv -1 \pmod 6$，拼出 12 阶二面体群 $D_6 \cong D_3 \times \mathbb{Z}_2$（含 7 个 2 阶元）。`,
  },
  {
    id: "z4-z3-dic12",
    label: String.raw`$\mathbb{Z}_3 \rtimes_{-1} \mathbb{Z}_4 \cong \mathrm{Dic}_3$（核非平凡 $r = 2$）`,
    m: 3,
    k: 4,
    r: 2,
    isomorphismNameTex: "\\mathrm{Dic}_3 \\cong \\mathbb{Z}_3 \\rtimes \\mathbb{Z}_4",
    summary: String.raw`注意这里 $\varphi : \mathbb{Z}_4 \to \operatorname{Aut}(\mathbb{Z}_3) \cong \mathbb{Z}_2$ 是满同态但**不是单射**（$\ker\varphi = \{0, 2\}$），它构造出 12 阶双循环群 $\mathrm{Dic}_3$（含唯一 2 阶元、6 个 4 阶元，与 $D_6$、$A_4$ 均不同构！）。`,
  },
  {
    id: "z7-z3-nonab21",
    label: String.raw`$\mathbb{Z}_7 \rtimes_2 \mathbb{Z}_3$（唯一 21 阶非交换群 $r = 2$）`,
    m: 7,
    k: 3,
    r: 2,
    isomorphismNameTex: "\\mathbb{Z}_7 \\rtimes_2 \\mathbb{Z}_3",
    summary: String.raw`因为 $3 \mid (7 - 1)$，在 $\mathbb{Z}_7^\times$ 中存在 3 阶元 $r = 2$（$2^3 = 8 \equiv 1 \pmod 7$），拼出**最小奇数阶非交换群**（阶 $21$；14 个 3 阶元与 6 个 7 阶元）。`,
  },
];

export interface SemidirectElement {
  index: number;
  a: number; // in Z_m
  b: number; // in Z_k
  tex: string;
}

export interface SemidirectAnalysis {
  preset: SemidirectPreset;
  order: number;
  elements: SemidirectElement[];
  /** Cayley table indices [i][j] -> index of (el_i * el_j) */
  table: number[][];
  isAbelian: boolean;
  centerIndices: number[];
  orderDistribution: Array<{ order: number; count: number }>;
  /** For each b in Z_k, r^b mod m */
  actionPowers: number[];
}

function modPowInt(base: number, exp: number, mod: number): number {
  let res = 1 % mod;
  let b = ((base % mod) + mod) % mod;
  let e = exp;
  while (e > 0) {
    if (e & 1) res = (res * b) % mod;
    b = (b * b) % mod;
    e >>= 1;
  }
  return res;
}

export function buildSemidirectGroup(preset: SemidirectPreset): SemidirectAnalysis {
  const { m, k, r } = preset;
  const order = m * k;
  const actionPowers = Array.from({ length: k }, (_, b) => modPowInt(r, b, m));

  const elements: SemidirectElement[] = [];
  for (let b = 0; b < k; b++) {
    for (let a = 0; a < m; a++) {
      elements.push({
        index: b * m + a,
        a,
        b,
        tex: `(${a}, ${b})`,
      });
    }
  }

  const mulIdx = (i: number, j: number): number => {
    const x = elements[i];
    const y = elements[j];
    const nextA = (x.a + actionPowers[x.b] * y.a) % m;
    const nextB = (x.b + y.b) % k;
    return nextB * m + nextA;
  };

  const table: number[][] = Array.from({ length: order }, (_, i) =>
    Array.from({ length: order }, (_, j) => mulIdx(i, j))
  );

  let isAbelian = true;
  const centerIndices: number[] = [];
  for (let i = 0; i < order; i++) {
    let commutesAll = true;
    for (let j = 0; j < order; j++) {
      if (table[i][j] !== table[j][i]) {
        commutesAll = false;
        isAbelian = false;
      }
    }
    if (commutesAll) centerIndices.push(i);
  }

  const counts = new Map<number, number>();
  for (let i = 0; i < order; i++) {
    let cur = i;
    let ord = 1;
    while (cur !== 0 && ord <= order) {
      cur = table[cur][i];
      ord++;
    }
    counts.set(ord, (counts.get(ord) ?? 0) + 1);
  }

  const orderDistribution = [...counts.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([ord, count]) => ({ order: ord, count }));

  return {
    preset,
    order,
    elements,
    table,
    isAbelian,
    centerIndices,
    orderDistribution,
    actionPowers,
  };
}
