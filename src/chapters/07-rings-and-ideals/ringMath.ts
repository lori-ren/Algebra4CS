// Pure mathematical algorithms for Chapter 07 interactive labs:
// 1. Z_n ring structure scanner: units, zero divisors, nilpotents, idempotents, and principal ideal lattice.
// 2. Chinese Remainder Theorem (CRT) solver & step-by-step ring isomorphism explorer for Z_{m1} x ... x Z_{mk}.

export type ZnElementKind = "zero" | "unit" | "zero-divisor";

export interface ZnElementInfo {
  value: number;
  kind: ZnElementKind;
  isNilpotent: boolean;
  /** Smallest k >= 1 with value^k ≡ 0 (mod n), or null if not nilpotent */
  nilpotencyIndex: number | null;
  isIdempotent: boolean;
  /** Multiplicative inverse in Z_n if unit, else null */
  inverse: number | null;
  /** Smallest nonzero witness b in {1, ..., n-1} with value * b ≡ 0 (mod n), or null */
  zeroDivisorWitness: number | null;
  gcdWithN: number;
}

export interface ZnIdealInfo {
  /** Positive divisor d of n generating the principal ideal (d) = d Z / n Z */
  generator: number;
  /** Elements of the ideal inside {0, ..., n-1} */
  elements: number[];
  size: number;
  quotientOrder: number;
  isPrime: boolean;
  isMaximal: boolean;
  isZero: boolean;
  isWhole: boolean;
  /** Direct supersets (minimal ideals strictly containing this ideal in the inclusion poset) */
  directParents: number[];
  /** Direct subsets (maximal ideals strictly contained in this ideal in the inclusion poset) */
  directChildren: number[];
}

export interface ZnRingAnalysis {
  n: number;
  primeFactors: Array<{ p: number; exp: number }>;
  isField: boolean;
  isIntegralDomain: boolean;
  isReduced: boolean;
  elements: ZnElementInfo[];
  units: number[];
  zeroDivisors: number[];
  nilpotents: number[];
  idempotents: number[];
  /** Product of distinct prime factors of n (generator of the nilradical sqrt((0))) */
  radicalGenerator: number;
  ideals: ZnIdealInfo[];
  /** Maximal ideals (= prime ideals for finite Z_n, n >= 2) */
  maximalGenerators: number[];
  /** Direct product splitting into prime-power rings Z_{p_i^{e_i}} */
  crtFactors: Array<{ p: number; exp: number; modulus: number }>;
}

export function gcdInt(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

/** Extended Euclidean algorithm returning [g, u, v] with g = gcd(|a|, |b|) and a*u + b*v = g. */
export function extGcdInt(a: number, b: number): [number, number, number] {
  let oldR = a;
  let r = b;
  let oldS = 1;
  let s = 0;
  let oldT = 0;
  let t = 1;
  while (r !== 0) {
    const q = Math.trunc(oldR / r);
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
    [oldT, t] = [t, oldT - q * t];
  }
  if (oldR < 0) {
    return [-oldR, -oldS, -oldT];
  }
  return [oldR, oldS, oldT];
}

export function modPos(a: number, m: number): number {
  return ((a % m) + m) % m;
}

export function modInverseInt(a: number, m: number): number | null {
  if (m <= 1) return null;
  const [g, u] = extGcdInt(modPos(a, m), m);
  if (g !== 1) return null;
  return modPos(u, m);
}

export function factorizeInt(n: number): Array<{ p: number; exp: number }> {
  const out: Array<{ p: number; exp: number }> = [];
  let rem = n;
  for (let p = 2; p * p <= rem; p++) {
    if (rem % p === 0) {
      let exp = 0;
      while (rem % p === 0) {
        rem = Math.floor(rem / p);
        exp++;
      }
      out.push({ p, exp });
    }
  }
  if (rem > 1) out.push({ p: rem, exp: 1 });
  return out;
}

export function isPrimeInt(n: number): boolean {
  if (n < 2) return false;
  for (let p = 2; p * p <= n; p++) {
    if (n % p === 0) return false;
  }
  return true;
}

/** Analyze the commutative ring Z/nZ for n >= 2. */
export function analyzeZnRing(n: number): ZnRingAnalysis {
  const primeFactors = factorizeInt(n);
  const isField = primeFactors.length === 1 && primeFactors[0].exp === 1;
  const isIntegralDomain = isField;
  const radicalGenerator = primeFactors.reduce((acc, f) => acc * f.p, 1);
  const isReduced = radicalGenerator === n;

  const elements: ZnElementInfo[] = [];
  const units: number[] = [];
  const zeroDivisors: number[] = [];
  const nilpotents: number[] = [];
  const idempotents: number[] = [];

  for (let a = 0; a < n; a++) {
    const g = gcdInt(a, n);
    let kind: ZnElementKind;
    let inverse: number | null = null;
    let zeroDivisorWitness: number | null = null;

    if (a === 0) {
      kind = "zero";
    } else if (g === 1) {
      kind = "unit";
      inverse = modInverseInt(a, n);
      units.push(a);
    } else {
      kind = "zero-divisor";
      // Since g = gcd(a, n) > 1, b = n / g is the smallest positive witness with a*b ≡ 0 (mod n)
      zeroDivisorWitness = n / g;
      zeroDivisors.push(a);
    }

    const isIdempotent = (a * a) % n === a;
    if (isIdempotent) idempotents.push(a);

    // An element a in Z_n is nilpotent iff radicalGenerator | a
    let nilpotencyIndex: number | null = null;
    if (a % radicalGenerator === 0) {
      let cur = a % n;
      let k = 1;
      while (cur !== 0 && k <= n) {
        cur = (cur * a) % n;
        k++;
      }
      nilpotencyIndex = k;
      nilpotents.push(a);
    }

    elements.push({
      value: a,
      kind,
      isNilpotent: nilpotencyIndex !== null,
      nilpotencyIndex,
      isIdempotent,
      inverse,
      zeroDivisorWitness,
      gcdWithN: g,
    });
  }

  // Enumerate all positive divisors d | n; each corresponds uniquely to the ideal (d) = dZ / nZ
  const divisors: number[] = [];
  for (let d = 1; d * d <= n; d++) {
    if (n % d === 0) {
      divisors.push(d);
      if (d * d !== n) divisors.push(n / d);
    }
  }
  divisors.sort((a, b) => a - b);

  // Ideal inclusion: (d1) ⊆ (d2) iff d2 | d1.
  // So direct supersets of (d) are (p_div) with p_div | d and d / p_div prime;
  // direct subsets of (d) are (c_div) with d | c_div and c_div / d prime.
  const ideals: ZnIdealInfo[] = divisors.map((d) => {
    const elems: number[] = [];
    if (d === n) {
      elems.push(0);
    } else {
      for (let v = 0; v < n; v += d) elems.push(v);
    }
    const isPrime = isPrimeInt(d);
    const directParents = divisors.filter(
      (parent) => parent < d && d % parent === 0 && isPrimeInt(d / parent)
    );
    const directChildren = divisors.filter(
      (child) => child > d && child % d === 0 && isPrimeInt(child / d)
    );
    return {
      generator: d,
      elements: elems,
      size: n / d,
      quotientOrder: d,
      isPrime,
      isMaximal: isPrime,
      isZero: d === n,
      isWhole: d === 1,
      directParents,
      directChildren,
    };
  });

  const maximalGenerators = ideals.filter((id) => id.isMaximal).map((id) => id.generator);
  const crtFactors = primeFactors.map(({ p, exp }) => ({
    p,
    exp,
    modulus: p ** exp,
  }));

  return {
    n,
    primeFactors,
    isField,
    isIntegralDomain,
    isReduced,
    elements,
    units,
    zeroDivisors,
    nilpotents,
    idempotents,
    radicalGenerator,
    ideals,
    maximalGenerators,
    crtFactors,
  };
}

// ============================================================================
// Chinese Remainder Theorem (CRT) Solver for Z / (m1 * ... * mk) Z
// ============================================================================

export interface CrtEquation {
  remainder: number;
  modulus: number;
}

export interface CrtIdempotentStep {
  index: number;
  modulus: number;
  remainder: number;
  cofactorM: number;
  cofactorInverse: number;
  /** Orthogonal idempotent e_i = M_i * y_i (mod M): e_i ≡ 1 (mod m_i), e_i ≡ 0 (mod m_j, j != i) */
  idempotentE: number;
  contribution: number;
}

export interface CrtResult {
  valid: boolean;
  errorMessage: string | null;
  productM: number;
  solution: number;
  steps: CrtIdempotentStep[];
}

export function solveCrt(equations: CrtEquation[]): CrtResult {
  if (equations.length < 2) {
    return {
      valid: false,
      errorMessage: "请至少提供两个同余方程。",
      productM: 0,
      solution: 0,
      steps: [],
    };
  }

  for (const eq of equations) {
    if (!Number.isSafeInteger(eq.modulus) || eq.modulus < 2) {
      return {
        valid: false,
        errorMessage: "每个模数都必须是安全整数范围内且大于等于 2 的整数。",
        productM: 0,
        solution: 0,
        steps: [],
      };
    }
    if (!Number.isSafeInteger(eq.remainder)) {
      return {
        valid: false,
        errorMessage: "余数必须是安全整数范围内的整数（|a| ≤ 2^53 - 1）。",
        productM: 0,
        solution: 0,
        steps: [],
      };
    }
  }

  // Check pairwise coprimality
  for (let i = 0; i < equations.length; i++) {
    for (let j = i + 1; j < equations.length; j++) {
      const g = gcdInt(equations[i].modulus, equations[j].modulus);
      if (g !== 1) {
        return {
          valid: false,
          errorMessage: `模数 ${equations[i].modulus} 与 ${equations[j].modulus} 不互素（最大公因数为 ${g}），理想 (${equations[i].modulus}) + (${equations[j].modulus}) = (${g}) ≠ Z，环论 CRT 前提不成立。`,
          productM: 0,
          solution: 0,
          steps: [],
        };
      }
    }
  }

  const productM = equations.reduce((acc, eq) => acc * eq.modulus, 1);
  if (!Number.isSafeInteger(productM) || productM > 1_000_000) {
    return {
      valid: false,
      errorMessage: "模数乘积过大（为保证演示清晰请控制在 1,000,000 以内）。",
      productM: 0,
      solution: 0,
      steps: [],
    };
  }

  const steps: CrtIdempotentStep[] = [];
  let sum = 0;

  for (let i = 0; i < equations.length; i++) {
    const m = equations[i].modulus;
    const a = modPos(equations[i].remainder, m);
    const M_i = productM / m;
    const y_i = modInverseInt(M_i, m);
    if (y_i === null) {
      return {
        valid: false,
        errorMessage: `无法求 ${M_i} 在模 ${m} 下的逆元。`,
        productM: 0,
        solution: 0,
        steps: [],
      };
    }
    const e_i = modPos(M_i * y_i, productM);
    const contribution = modPos(a * e_i, productM);
    sum = modPos(sum + contribution, productM);

    steps.push({
      index: i + 1,
      modulus: m,
      remainder: a,
      cofactorM: M_i,
      cofactorInverse: y_i,
      idempotentE: e_i,
      contribution,
    });
  }

  return {
    valid: true,
    errorMessage: null,
    productM,
    solution: sum,
    steps,
  };
}
