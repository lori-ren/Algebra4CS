// Pure mathematical algorithms for Chapter 08 interactive lab:
// Exact polynomial arithmetic over Q (exact BigInt rationals) and F_p (p in {2, 3, 5, 7}):
// long division with step trace, extended Euclidean algorithm (gcd + Bezout polynomials),
// and exhaustive irreducibility test for small degrees (deg <= 6) over F_p.

export interface Rational {
  num: bigint;
  den: bigint; // always > 0n, gcd(|num|, den) === 1n
}

export function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

export function rat(num: bigint, den: bigint = 1n): Rational {
  if (den === 0n) throw new RangeError("Denominator cannot be zero");
  if (num === 0n) return { num: 0n, den: 1n };
  const sign = den < 0n ? -1n : 1n;
  const n = num * sign;
  const d = den * sign;
  const g = gcdBigInt(n, d);
  return { num: n / g, den: d / g };
}

export type FieldKind = "Q" | "F2" | "F3" | "F5" | "F7";

export interface FieldSpec {
  id: FieldKind;
  labelTex: string;
  prime: number | null; // null means Q
}

export const FIELD_SPECS: FieldSpec[] = [
  { id: "F2", labelTex: "\\mathbb{F}_2", prime: 2 },
  { id: "F3", labelTex: "\\mathbb{F}_3", prime: 3 },
  { id: "F5", labelTex: "\\mathbb{F}_5", prime: 5 },
  { id: "F7", labelTex: "\\mathbb{F}_7", prime: 7 },
  { id: "Q", labelTex: "\\mathbb{Q}", prime: null },
];

function modP(a: bigint, p: bigint): bigint {
  return ((a % p) + p) % p;
}

function modInvP(a: bigint, p: bigint): bigint {
  let oldR = modP(a, p);
  let r = p;
  let oldS = 1n;
  let s = 0n;
  while (r !== 0n) {
    const q = oldR / r;
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
  }
  if (oldR !== 1n) throw new RangeError("Not invertible mod p");
  return modP(oldS, p);
}

/** Field operations on unified Rational representation (for F_p, den is always 1n and num in [0, p-1]). */
export interface FieldOps {
  spec: FieldSpec;
  zero: Rational;
  one: Rational;
  fromInt: (n: bigint) => Rational;
  fromRat: (r: Rational) => Rational | null;
  isZero: (a: Rational) => boolean;
  isOne: (a: Rational) => boolean;
  isNegOne: (a: Rational) => boolean;
  add: (a: Rational, b: Rational) => Rational;
  sub: (a: Rational, b: Rational) => Rational;
  neg: (a: Rational) => Rational;
  mul: (a: Rational, b: Rational) => Rational;
  inv: (a: Rational) => Rational;
  div: (a: Rational, b: Rational) => Rational;
  formatCoeff: (a: Rational) => string;
}

export function getFieldOps(id: FieldKind): FieldOps {
  const spec = FIELD_SPECS.find((f) => f.id === id) ?? FIELD_SPECS[0];
  if (spec.prime === null) {
    return {
      spec,
      zero: { num: 0n, den: 1n },
      one: { num: 1n, den: 1n },
      fromInt: (n) => rat(n, 1n),
      fromRat: (r) => rat(r.num, r.den),
      isZero: (a) => a.num === 0n,
      isOne: (a) => a.num === 1n && a.den === 1n,
      isNegOne: (a) => a.num === -1n && a.den === 1n,
      add: (a, b) => rat(a.num * b.den + b.num * a.den, a.den * b.den),
      sub: (a, b) => rat(a.num * b.den - b.num * a.den, a.den * b.den),
      neg: (a) => ({ num: -a.num, den: a.den }),
      mul: (a, b) => rat(a.num * b.num, a.den * b.den),
      inv: (a) => {
        if (a.num === 0n) throw new RangeError("Division by zero in Q");
        return rat(a.den, a.num);
      },
      div: (a, b) => {
        if (b.num === 0n) throw new RangeError("Division by zero in Q");
        return rat(a.num * b.den, a.den * b.num);
      },
      formatCoeff: (a) => (a.den === 1n ? a.num.toString() : `\\frac{${a.num}}{${a.den}}`),
    };
  }

  const p = BigInt(spec.prime);
  const norm = (x: bigint): Rational => ({ num: modP(x, p), den: 1n });
  return {
    spec,
    zero: { num: 0n, den: 1n },
    one: { num: 1n, den: 1n },
    fromInt: (n) => norm(n),
    fromRat: (r) => {
      const d = modP(r.den, p);
      if (d === 0n) return null;
      return norm(modP(r.num, p) * modInvP(d, p));
    },
    isZero: (a) => a.num === 0n,
    isOne: (a) => a.num === 1n,
    isNegOne: (a) => a.num === p - 1n,
    add: (a, b) => norm(a.num + b.num),
    sub: (a, b) => norm(a.num - b.num),
    neg: (a) => norm(-a.num),
    mul: (a, b) => norm(a.num * b.num),
    inv: (a) => {
      if (a.num === 0n) throw new RangeError("Division by zero in F_p");
      return norm(modInvP(a.num, p));
    },
    div: (a, b) => {
      if (b.num === 0n) throw new RangeError("Division by zero in F_p");
      return norm(a.num * modInvP(b.num, p));
    },
    formatCoeff: (a) => a.num.toString(),
  };
}

/** Polynomial stored as ascending degree array [c_0, c_1, ..., c_d], trimmed so leading coeff != 0 (empty = zero poly). */
export type Poly = Rational[];

export function trimPoly(poly: Poly, F: FieldOps): Poly {
  let end = poly.length;
  while (end > 0 && F.isZero(poly[end - 1])) end--;
  return poly.slice(0, end);
}

export function polyDeg(poly: Poly): number {
  return poly.length - 1; // -1 for zero polynomial
}

export function polyAdd(a: Poly, b: Poly, F: FieldOps): Poly {
  const len = Math.max(a.length, b.length);
  const out: Poly = [];
  for (let i = 0; i < len; i++) {
    out.push(F.add(a[i] ?? F.zero, b[i] ?? F.zero));
  }
  return trimPoly(out, F);
}

export function polySub(a: Poly, b: Poly, F: FieldOps): Poly {
  const len = Math.max(a.length, b.length);
  const out: Poly = [];
  for (let i = 0; i < len; i++) {
    out.push(F.sub(a[i] ?? F.zero, b[i] ?? F.zero));
  }
  return trimPoly(out, F);
}

export function polyMul(a: Poly, b: Poly, F: FieldOps): Poly {
  if (a.length === 0 || b.length === 0) return [];
  const out: Poly = Array.from({ length: a.length + b.length - 1 }, () => F.zero);
  for (let i = 0; i < a.length; i++) {
    if (F.isZero(a[i])) continue;
    for (let j = 0; j < b.length; j++) {
      if (F.isZero(b[j])) continue;
      out[i + j] = F.add(out[i + j], F.mul(a[i], b[j]));
    }
  }
  return trimPoly(out, F);
}

export function polyScale(a: Poly, c: Rational, F: FieldOps): Poly {
  if (F.isZero(c)) return [];
  return trimPoly(
    a.map((coef) => F.mul(coef, c)),
    F
  );
}

export function polyMonic(a: Poly, F: FieldOps): Poly {
  if (a.length === 0) return [];
  const lc = a[a.length - 1];
  return polyScale(a, F.inv(lc), F);
}

export interface PolyDivStep {
  stepNumber: number;
  termDeg: number;
  termCoeff: Rational;
  remainderBefore: Poly;
  subtracted: Poly;
  remainderAfter: Poly;
}

export interface PolyDivResult {
  quotient: Poly;
  remainder: Poly;
  steps: PolyDivStep[];
}

/** Polynomial long division a = q * b + r with deg(r) < deg(b), recording each elimination step. */
export function polyDivMod(a: Poly, b: Poly, F: FieldOps): PolyDivResult {
  const dividend = trimPoly(a, F);
  const divisor = trimPoly(b, F);
  if (divisor.length === 0) throw new RangeError("Division by zero polynomial");

  const degB = divisor.length - 1;
  const lcB = divisor[degB];
  let rem = [...dividend];
  const quot: Poly = Array.from({ length: Math.max(0, dividend.length - degB) }, () => F.zero);
  const steps: PolyDivStep[] = [];

  let stepNum = 1;
  while (rem.length > 0 && rem.length - 1 >= degB) {
    const degR = rem.length - 1;
    const shift = degR - degB;
    const coef = F.div(rem[degR], lcB);
    quot[shift] = F.add(quot[shift], coef);

    const subtrahend: Poly = Array.from({ length: shift }, () => F.zero).concat(
      divisor.map((d) => F.mul(d, coef))
    );
    const nextRem = polySub(rem, subtrahend, F);
    steps.push({
      stepNumber: stepNum++,
      termDeg: shift,
      termCoeff: coef,
      remainderBefore: rem,
      subtracted: trimPoly(subtrahend, F),
      remainderAfter: nextRem,
    });
    rem = nextRem;
  }

  return {
    quotient: trimPoly(quot, F),
    remainder: rem,
    steps,
  };
}

export interface PolyEuclidRow {
  dividend: Poly;
  divisor: Poly;
  quotient: Poly;
  remainder: Poly;
}

export interface PolyExtGcdResult {
  /** Monic gcd(a, b) (or [] if a = b = 0) */
  gcd: Poly;
  u: Poly;
  v: Poly;
  rows: PolyEuclidRow[];
}

/** Extended Euclidean algorithm in F[x]: returns monic g = gcd(a, b) with a*u + b*v = g. */
export function polyExtGcd(a: Poly, b: Poly, F: FieldOps): PolyExtGcdResult {
  let oldR = trimPoly(a, F);
  let r = trimPoly(b, F);
  let oldS: Poly = [F.one];
  let s: Poly = [];
  let oldT: Poly = [];
  let t: Poly = [F.one];
  const rows: PolyEuclidRow[] = [];

  while (r.length > 0) {
    const { quotient, remainder } = polyDivMod(oldR, r, F);
    rows.push({ dividend: oldR, divisor: r, quotient, remainder });
    const nextS = polySub(oldS, polyMul(quotient, s, F), F);
    const nextT = polySub(oldT, polyMul(quotient, t, F), F);
    oldR = r;
    r = remainder;
    oldS = s;
    s = nextS;
    oldT = t;
    t = nextT;
  }

  if (oldR.length === 0) {
    return { gcd: [], u: [], v: [], rows };
  }

  const invLc = F.inv(oldR[oldR.length - 1]);
  return {
    gcd: polyScale(oldR, invLc, F),
    u: polyScale(oldS, invLc, F),
    v: polyScale(oldT, invLc, F),
    rows,
  };
}

/** Format polynomial in descending powers of x as LaTeX. */
export function formatPolyTex(poly: Poly, F: FieldOps): string {
  const p = trimPoly(poly, F);
  if (p.length === 0) return "0";
  const parts: string[] = [];

  for (let deg = p.length - 1; deg >= 0; deg--) {
    const c = p[deg];
    if (F.isZero(c)) continue;

    const isNegative = F.spec.prime === null && c.num < 0n;
    const absC: Rational = isNegative ? { num: -c.num, den: c.den } : c;
    const absIsOne = absC.num === 1n && absC.den === 1n;

    const sign = parts.length === 0 ? (isNegative ? "-" : "") : isNegative ? " - " : " + ";
    const varPart = deg === 1 ? "x" : `x^{${deg}}`;
    const term =
      deg === 0 ? F.formatCoeff(absC) : absIsOne ? varPart : `${F.formatCoeff(absC)}${varPart}`;
    parts.push(`${sign}${term}`);
  }
  return parts.join("");
}

/**
 * Parse a comma/space-separated list of descending coefficients (e.g. "1, 0, -2, 1" or "1/2, 0, -1")
 * into an ascending-degree Poly over F. Returns `{ ok: true, poly }` on success, or
 * `{ ok: false, error }` if malformed, degree > 8, or (for F_p) a reduced fraction's denominator is divisible by p.
 */
export function parsePolyDescending(
  raw: string,
  F: FieldOps
): { ok: true; poly: Poly } | { ok: false; error: string } {
  const tokens = raw
    .trim()
    .split(/[\s,，]+/)
    .filter(Boolean);
  if (tokens.length === 0) {
    return { ok: false, error: "请按降幂输入至少一个系数（例如：1, 0, -1 表示 x² - 1）。" };
  }
  if (tokens.length > 9) {
    return { ok: false, error: "为保持步进推导清晰，多项式次数请控制在 8 次以内。" };
  }

  const desc: Rational[] = [];
  for (const tok of tokens) {
    const match = /^([+-]?\d+)(?:\/([+-]?\d+))?$/.exec(tok);
    if (!match) {
      return {
        ok: false,
        error: `无法解析系数 “${tok}”：请使用整数或分数（如 -3、2/5），用逗号或空格分隔。`,
      };
    }
    const num = BigInt(match[1]);
    const den = match[2] !== undefined ? BigInt(match[2]) : 1n;
    if (den === 0n) {
      return { ok: false, error: `系数 “${tok}” 的分母不能为 0。` };
    }
    const reduced = F.fromRat(rat(num, den));
    if (reduced === null) {
      return {
        ok: false,
        error: `在有限域中系数 “${tok}” 的分母被特征整除，无法求逆。`,
      };
    }
    desc.push(reduced);
  }

  const asc = desc.reverse();
  return { ok: true, poly: trimPoly(asc, F) };
}

/** Check irreducibility of a polynomial over F_p (for small prime p <= 7 and deg <= 6) by exhaustive divisor test. */
export function factorSmallFpPoly(
  poly: Poly,
  F: FieldOps
): {
  status: "unit-or-zero" | "irreducible" | "reducible" | "unsupported";
  factorA?: Poly;
  factorB?: Poly;
} {
  if (F.spec.prime === null) return { status: "unsupported" };
  const p = F.spec.prime;
  const f = trimPoly(poly, F);
  const d = polyDeg(f);
  if (d <= 0) return { status: "unit-or-zero" };
  if (d === 1) return { status: "irreducible" };
  if (d > 6) return { status: "unsupported" };

  const maxDivDeg = Math.floor(d / 2);
  for (let divDeg = 1; divDeg <= maxDivDeg; divDeg++) {
    const total = p ** divDeg;
    for (let mask = 0; mask < total; mask++) {
      const coeffs: Poly = [];
      let tmp = mask;
      for (let i = 0; i < divDeg; i++) {
        coeffs.push(F.fromInt(BigInt(tmp % p)));
        tmp = Math.floor(tmp / p);
      }
      coeffs.push(F.one); // monic candidate divisor of degree divDeg
      const { quotient, remainder } = polyDivMod(f, coeffs, F);
      if (remainder.length === 0) {
        return { status: "reducible", factorA: coeffs, factorB: quotient };
      }
    }
  }
  return { status: "irreducible" };
}
