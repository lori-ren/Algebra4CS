// Pure finite-field arithmetic engine for Chapter 14 interactive labs:
// 1. Shamir (k, n) Secret Sharing over a prime field F_p (polynomial evaluation & Lagrange interpolation at 0).
// 2. Elliptic Curve Point Group E(F_p): y^2 = x^3 + ax + b (mod p) with point addition, doubling,
//    modular line enumeration, and scalar multiplication.

export function modP(a: number, p: number): number {
  return ((a % p) + p) % p;
}

/** Simple primality test for small positive integers used to validate prime field modulus p. */
export function isSmallPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let d = 2; d * d <= n; d++) {
    if (n % d === 0) return false;
  }
  return true;
}

/** Compute multiplicative inverse of a mod prime p via Extended Euclidean Algorithm. */
export function modInv(a: number, p: number): number {
  let t = 0;
  let newT = 1;
  let r = p;
  let newR = modP(a, p);
  while (newR !== 0) {
    const q = Math.floor(r / newR);
    [t, newT] = [newT, t - q * newT];
    [r, newR] = [newR, r - q * newR];
  }
  if (r !== 1) throw new Error(`${a} is not invertible mod ${p}`);
  return modP(t, p);
}

// --- Part 1: Shamir (k, n) Secret Sharing over F_p ---

export interface ShamirShare {
  x: number;
  y: number;
}

export interface LagrangeTerm {
  x: number;
  y: number;
  basisAtZero: number;
  contribution: number;
}

export interface ShamirResult {
  prime: number;
  threshold: number;
  coeffs: number[]; // coeffs[0] = secret, coeffs[j] = a_j for j=1..k-1
  shares: ShamirShare[];
  selected: ShamirShare[];
  terms: LagrangeTerm[];
  recoveredAtZero: number | null;
  matchesSecret: boolean;
  enoughShares: boolean;
}

/** Evaluate polynomial c_0 + c_1 x + ... + c_{d} x^d mod p via Horner's method. */
export function evalPolyModP(coeffs: number[], x: number, p: number): number {
  let acc = 0;
  for (let i = coeffs.length - 1; i >= 0; i--) {
    acc = modP(acc * x + coeffs[i], p);
  }
  return acc;
}

/**
 * Generate n Shamir shares at x = 1..n over prime field F_p and reconstruct f(0) from selected share indices.
 * Enforces prime p and integer threshold bounds 2 <= threshold <= totalShares < p.
 */
export function computeShamirSharing(
  prime: number,
  secret: number,
  threshold: number,
  totalShares: number,
  nonConstantCoeffs: number[],
  selectedXs: number[]
): ShamirResult {
  if (!isSmallPrime(prime)) {
    throw new RangeError(`Modulus p must be a prime integer, received ${prime}`);
  }
  if (
    !Number.isInteger(threshold) ||
    !Number.isInteger(totalShares) ||
    threshold < 2 ||
    threshold > totalShares ||
    totalShares >= prime
  ) {
    throw new RangeError(
      `Shamir parameters must satisfy integers 2 <= k <= n < p (got k=${threshold}, n=${totalShares}, p=${prime})`
    );
  }

  if (!Number.isSafeInteger(secret)) {
    throw new RangeError(`Secret must be a finite safe integer, received ${secret}`);
  }
  const s = modP(secret, prime);
  const coeffs: number[] = [s];
  for (let i = 1; i < threshold; i++) {
    const rawCoeff = nonConstantCoeffs[i - 1] ?? i * 7 + 3;
    if (!Number.isSafeInteger(rawCoeff)) {
      throw new RangeError(
        `Polynomial coefficient a_${i} must be a finite safe integer, received ${rawCoeff}`
      );
    }
    coeffs.push(modP(rawCoeff, prime));
  }

  const shares: ShamirShare[] = [];
  for (let x = 1; x <= totalShares; x++) {
    shares.push({ x, y: evalPolyModP(coeffs, x, prime) });
  }

  const uniqueSelected = shares.filter((sh) => selectedXs.includes(sh.x));
  const terms: LagrangeTerm[] = uniqueSelected.map((sh, i) => {
    let num = 1;
    let den = 1;
    for (let j = 0; j < uniqueSelected.length; j++) {
      if (i === j) continue;
      num = modP(num * -uniqueSelected[j].x, prime);
      den = modP(den * (sh.x - uniqueSelected[j].x), prime);
    }
    const basisAtZero = modP(num * modInv(den, prime), prime);
    const contribution = modP(sh.y * basisAtZero, prime);
    return { x: sh.x, y: sh.y, basisAtZero, contribution };
  });

  const recoveredAtZero =
    terms.length === 0 ? null : terms.reduce((acc, t) => modP(acc + t.contribution, prime), 0);
  const enoughShares = uniqueSelected.length >= threshold;

  return {
    prime,
    threshold,
    coeffs,
    shares,
    selected: uniqueSelected,
    terms,
    recoveredAtZero,
    matchesSecret: recoveredAtZero !== null && recoveredAtZero === s,
    enoughShares,
  };
}

// --- Part 2: Elliptic Curve Point Group E(F_p): y^2 = x^3 + a x + b ---

export interface CurveSpec {
  id: string;
  label: string;
  p: number;
  a: number;
  b: number;
  defaultP: [number, number];
  defaultQ: [number, number];
}

export const CURVE_PRESETS: CurveSpec[] = [
  {
    id: "f17-2-2",
    label: "$E(\\mathbb{F}_{17}): y^2 = x^3 + 2x + 2$（群阶 19，素阶循环群）",
    p: 17,
    a: 2,
    b: 2,
    defaultP: [5, 1],
    defaultQ: [6, 3],
  },
  {
    id: "f13-1-1",
    label: "$E(\\mathbb{F}_{13}): y^2 = x^3 + x + 1$（群阶 18）",
    p: 13,
    a: 1,
    b: 1,
    defaultP: [0, 1],
    defaultQ: [1, 4],
  },
  {
    id: "f23-1-1",
    label: "$E(\\mathbb{F}_{23}): y^2 = x^3 + x + 1$（群阶 28）",
    p: 23,
    a: 1,
    b: 1,
    defaultP: [0, 1],
    defaultQ: [1, 7],
  },
];

export type EcPoint =
  | { readonly infinity: true }
  | { readonly infinity: false; readonly x: number; readonly y: number };

export const EC_INFINITY: EcPoint = { infinity: true };

export function formatEcPoint(pt: EcPoint): string {
  return pt.infinity ? "𝒪 (无穷远点)" : `(${pt.x}, ${pt.y})`;
}

export function enumerateCurvePoints(
  p: number,
  a: number,
  b: number
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  for (let x = 0; x < p; x++) {
    const rhs = modP(x * x * x + a * x + b, p);
    for (let y = 0; y < p; y++) {
      if (modP(y * y, p) === rhs) {
        pts.push({ x, y });
      }
    }
  }
  return pts;
}

export interface EcAddDetail {
  result: EcPoint;
  caseLabel: string;
  slope: number | null;
  linePoints: Array<{ x: number; y: number }>;
  formulaNote: string;
}

/** Add two points P and Q on E(F_p): y^2 = x^3 + a x + b (p > 3 prime) and enumerate the discrete mod-p line. */
export function ecAdd(P: EcPoint, Q: EcPoint, p: number, a: number): EcAddDetail {
  if (P.infinity) {
    return {
      result: Q,
      caseLabel: "单位元律：𝒪 + Q = Q",
      slope: null,
      linePoints: [],
      formulaNote: "无穷远点 𝒪 为加法单位元",
    };
  }
  if (Q.infinity) {
    return {
      result: P,
      caseLabel: "单位元律：P + 𝒪 = P",
      slope: null,
      linePoints: [],
      formulaNote: "无穷远点 𝒪 为加法单位元",
    };
  }
  if (P.x === Q.x && modP(P.y + Q.y, p) === 0) {
    const verticalLine = Array.from({ length: p }, (_, y) => ({ x: P.x, y }));
    return {
      result: EC_INFINITY,
      caseLabel: "互为逆元：P + (-P) = 𝒪",
      slope: null,
      linePoints: verticalLine,
      formulaNote: `竖直线 x ≡ ${P.x} (mod ${p}) 与无穷远点相交，故结果为 𝒪`,
    };
  }
  let slope: number;
  let caseLabel: string;
  if (P.x === Q.x && P.y === Q.y) {
    const num = modP(3 * P.x * P.x + a, p);
    const den = modP(2 * P.y, p);
    slope = modP(num * modInv(den, p), p);
    caseLabel = "倍点（切线公式）：P = Q";
  } else {
    const num = modP(Q.y - P.y, p);
    const den = modP(Q.x - P.x, p);
    slope = modP(num * modInv(den, p), p);
    caseLabel = "异点相加（割线公式）：P ≠ ±Q";
  }
  const intercept = modP(P.y - slope * P.x, p);
  const linePoints = Array.from({ length: p }, (_, x) => ({
    x,
    y: modP(slope * x + intercept, p),
  }));
  const x3 = modP(slope * slope - P.x - Q.x, p);
  const y3 = modP(slope * (P.x - x3) - P.y, p);
  const result: EcPoint = { infinity: false, x: x3, y: y3 };
  return {
    result,
    caseLabel,
    slope,
    linePoints,
    formulaNote: `λ = ${slope} (mod ${p})，模 ${p} 直线 y ≡ ${slope}x + ${intercept}，x₃ = ${x3}，y₃ = ${y3}`,
  };
}

/** Exact binary double-and-add scalar multiplication k * P for any non-negative integer k. */
export function ecScalarMul(P: EcPoint, k: number, p: number, a: number): EcPoint {
  if (!Number.isInteger(k) || k < 0) {
    throw new RangeError(`Scalar k must be a non-negative integer, received ${k}`);
  }
  let res: EcPoint = EC_INFINITY;
  let base: EcPoint = P;
  let n = k;
  while (n > 0) {
    if (n % 2 === 1) {
      res = ecAdd(res, base, p, a).result;
    }
    base = ecAdd(base, base, p, a).result;
    n = Math.floor(n / 2);
  }
  return res;
}

/**
 * Compute exact scalar multiplication k * P (via double-and-add) together with a prefix trace
 * [1P, 2P, ..., min(k, maxTraceSteps) * P] computed by repeated addition for display.
 */
export function ecScalarMulTrace(
  P: EcPoint,
  k: number,
  p: number,
  a: number,
  maxTraceSteps = 12
): { result: EcPoint; multiples: EcPoint[]; truncated: boolean } {
  const result = ecScalarMul(P, k, p, a);
  const limit = Math.min(k, Math.max(0, maxTraceSteps));
  const multiples: EcPoint[] = [];
  let acc: EcPoint = EC_INFINITY;
  for (let i = 1; i <= limit; i++) {
    acc = ecAdd(acc, P, p, a).result;
    multiples.push(acc);
  }
  return { result, multiples, truncated: k > limit };
}
