// Pure mathematical engine for Chapter 09 interactive lab:
// Finite fields GF(2^n) represented as F_2[x]/(m(x)) where elements and polynomials
// are bitmasks over F_2 (bit k is the coefficient of x^k).

export interface Gf2nSpec {
  id: string;
  degree: number;
  /** Bitmask of irreducible polynomial m(x) of degree n (bit n is always 1). */
  modulus: number;
  label: string;
  modTex: string;
  /** Default primitive generator element (bitmask) of GF(2^n)^x. */
  generator: number;
  /** Short note about where this field / polynomial appears in CS. */
  note: string;
}

export const GF2N_SPECS: Gf2nSpec[] = [
  {
    id: "gf4",
    degree: 2,
    modulus: 0b111, // x^2 + x + 1
    label: "GF(2^2) = F_4",
    modTex: "x^2 + x + 1",
    generator: 0b10, // x
    note: "最小非素有限域（4 个元素），乘法群阶为 3。",
  },
  {
    id: "gf8-1011",
    degree: 3,
    modulus: 0b1011, // x^3 + x + 1
    label: "GF(2^3) (x^3+x+1)",
    modTex: "x^3 + x + 1",
    generator: 0b10, // x
    note: "8 元域，x 为本原元，生成 7 阶循环乘法群。",
  },
  {
    id: "gf8-1101",
    degree: 3,
    modulus: 0b1101, // x^3 + x^2 + 1
    label: "GF(2^3) (x^3+x^2+1)",
    modTex: "x^3 + x^2 + 1",
    generator: 0b10, // x
    note: "另一不可约三次多项式构造的 8 元域，与前者同构（x ↦ x+1）。",
  },
  {
    id: "gf16-10011",
    degree: 4,
    modulus: 0b10011, // x^4 + x + 1
    label: "GF(2^4) (x^4+x+1)",
    modTex: "x^4 + x + 1",
    generator: 0b10, // x (order 15)
    note: "16 元域，含真子域 GF(4) 与 GF(2)；本原多项式，x 的阶为 15。",
  },
  {
    id: "gf16-11111",
    degree: 4,
    modulus: 0b11111, // x^4 + x^3 + x^2 + x + 1 = Phi_5(x)
    label: "GF(2^4) (Phi_5)",
    modTex: "x^4 + x^3 + x^2 + x + 1",
    generator: 0b11, // x + 1 (order 15; x itself has order 5!)
    note: "不可约但非本原：x^5 = 1，故 x 阶仅为 5；本原元需取 x+1（阶 15）。",
  },
  {
    id: "gf256-aes",
    degree: 8,
    modulus: 0x11b, // x^8 + x^4 + x^3 + x + 1
    label: "GF(2^8) (AES)",
    modTex: "x^8 + x^4 + x^3 + x + 1",
    generator: 0x03, // x + 1 (order 255; x has order 51)
    note: "AES (Rijndael) 标准字节域：x 阶为 51，本原元为 0x03 = x + 1（阶 255）。",
  },
];

/** Degree of a non-negative integer bitmask polynomial over F_2 (-1 for 0). */
export function f2PolyDeg(a: number): number {
  if (a === 0) return -1;
  return 31 - Math.clz32(a >>> 0);
}

/** Carryless polynomial multiplication in F_2[x] (safe up to deg(a) + deg(b) <= 30). */
export function f2PolyMulRaw(a: number, b: number): number {
  let res = 0;
  let x = a >>> 0;
  let y = b >>> 0;
  while (y !== 0) {
    if ((y & 1) !== 0) res ^= x;
    x <<= 1;
    y >>>= 1;
  }
  return res >>> 0;
}

/** Polynomial division a = q * b + r in F_2[x]. */
export function f2PolyDivMod(a: number, b: number): { q: number; r: number } {
  if (b === 0) throw new RangeError("Division by zero polynomial in F_2[x]");
  let r = a >>> 0;
  let q = 0;
  const degB = f2PolyDeg(b);
  while (r !== 0 && f2PolyDeg(r) >= degB) {
    const shift = f2PolyDeg(r) - degB;
    q ^= 1 << shift;
    r ^= b << shift;
  }
  return { q: q >>> 0, r: r >>> 0 };
}

export interface GfMulStep {
  bitIndex: number;
  /** Unreduced shifted polynomial a(x) * x^bitIndex in F_2[x]. */
  shiftedA: number;
  /** Reduced residue a(x) * x^bitIndex mod m(x) in GF(2^n). */
  reducedA: number;
  contributed: boolean;
  accumAfter: number;
}

export interface GfMulTrace {
  rawProduct: number;
  product: number;
  steps: GfMulStep[];
}

/** Multiply a * b mod m in GF(2^n) using Russian peasant / shift-and-XOR steps. */
export function gf2nMulWithTrace(a: number, b: number, spec: Gf2nSpec): GfMulTrace {
  const mask = (1 << spec.degree) - 1;
  const aNorm = a & mask;
  const bNorm = b & mask;
  const rawProduct = f2PolyMulRaw(aNorm, bNorm);
  const steps: GfMulStep[] = [];

  let curA = aNorm;
  let accum = 0;
  for (let bit = 0; bit < spec.degree; bit++) {
    const contributed = ((bNorm >>> bit) & 1) === 1;
    if (contributed) accum ^= curA;
    steps.push({
      bitIndex: bit,
      shiftedA: (aNorm << bit) >>> 0,
      reducedA: curA,
      contributed,
      accumAfter: accum,
    });
    const nextRaw = curA << 1;
    curA = (nextRaw & (1 << spec.degree)) !== 0 ? nextRaw ^ spec.modulus : nextRaw;
  }

  return { rawProduct, product: accum, steps };
}

/** Fast multiplication in GF(2^n). */
export function gf2nMul(a: number, b: number, spec: Gf2nSpec): number {
  return f2PolyDivMod(f2PolyMulRaw(a, b), spec.modulus).r;
}

/** Fast modular exponentiation in GF(2^n) for non-negative safe integer exponents. */
export function gf2nPow(base: number, exp: number, spec: Gf2nSpec): number {
  if (!Number.isSafeInteger(exp) || exp < 0) {
    throw new RangeError(`Exponent must be a non-negative safe integer, received ${exp}`);
  }
  let res = 1;
  let b = f2PolyDivMod(base, spec.modulus).r;
  let e = exp;
  while (e > 0) {
    if (e % 2 === 1) res = gf2nMul(res, b, spec);
    b = gf2nMul(b, b, spec);
    e = Math.floor(e / 2);
  }
  return res;
}

export interface GfExtGcdRow {
  dividend: number;
  divisor: number;
  quotient: number;
  remainder: number;
}

export interface GfInvResult {
  inv: number;
  u: number;
  v: number;
  rows: GfExtGcdRow[];
}

/** Compute multiplicative inverse of non-zero a in GF(2^n) via extended Euclidean algorithm in F_2[x]. */
export function gf2nInvWithTrace(a: number, spec: Gf2nSpec): GfInvResult | null {
  const mask = (1 << spec.degree) - 1;
  const aNorm = a & mask;
  if (aNorm === 0) return null;

  let oldR = spec.modulus;
  let r = aNorm;
  let oldS = 1;
  let s = 0;
  let oldT = 0;
  let t = 1;
  const rows: GfExtGcdRow[] = [];

  while (r !== 0) {
    const { q, r: nextR } = f2PolyDivMod(oldR, r);
    rows.push({ dividend: oldR, divisor: r, quotient: q, remainder: nextR });
    const nextS = oldS ^ f2PolyMulRaw(q, s);
    const nextT = oldT ^ f2PolyMulRaw(q, t);
    oldR = r;
    r = nextR;
    oldS = s;
    s = nextS;
    oldT = t;
    t = nextT;
  }

  if (oldR !== 1) return null;
  const inv = f2PolyDivMod(oldT, spec.modulus).r;
  return { inv, u: oldS, v: oldT, rows };
}

/** Multiplicative order of non-zero element a in GF(2^n)^x. */
export function gf2nOrder(a: number, spec: Gf2nSpec): number {
  const mask = (1 << spec.degree) - 1;
  const aNorm = a & mask;
  if (aNorm === 0) return 0;
  const groupOrder = (1 << spec.degree) - 1;
  let cur = aNorm;
  for (let k = 1; k <= groupOrder; k++) {
    if (cur === 1) return k;
    cur = gf2nMul(cur, aNorm, spec);
  }
  return groupOrder;
}

/** Frobenius orbit {a, a^2, a^4, ...} of a in GF(2^n) and its minimal polynomial over F_2. */
export function gf2nFrobeniusOrbit(
  a: number,
  spec: Gf2nSpec
): {
  orbit: number[];
  minPoly: number;
} {
  const mask = (1 << spec.degree) - 1;
  const aNorm = a & mask;
  const orbit: number[] = [];
  let cur = aNorm;
  do {
    orbit.push(cur);
    cur = gf2nMul(cur, cur, spec);
  } while (cur !== aNorm);

  // Multiply (x - r) over r in orbit inside GF(2^n)[x]; coefficients land in F_2.
  let poly: number[] = [1]; // ascending coefficients in GF(2^n)
  for (const root of orbit) {
    const next = new Array<number>(poly.length + 1).fill(0);
    for (let i = 0; i < poly.length; i++) {
      next[i + 1] ^= poly[i]; // * x
      next[i] ^= gf2nMul(poly[i], root, spec); // * (-root) = * root in char 2
    }
    poly = next;
  }
  let minPoly = 0;
  for (let i = 0; i < poly.length; i++) {
    if (poly[i] === 1) minPoly |= 1 << i;
  }
  return { orbit, minPoly };
}

/** Format an F_2[x] bitmask as a LaTeX polynomial in variable `varName` (default "x" or "\\alpha"). */
export function formatF2PolyTex(mask: number, varName: string = "x"): string {
  const val = mask >>> 0;
  if (val === 0) return "0";
  const terms: string[] = [];
  for (let d = f2PolyDeg(val); d >= 0; d--) {
    if (((val >>> d) & 1) === 0) continue;
    if (d === 0) terms.push("1");
    else if (d === 1) terms.push(varName);
    else terms.push(`${varName}^{${d}}`);
  }
  return terms.join(" + ");
}

/** Format element bitmask as fixed-width hex string (e.g., 0x53 for GF(2^8), 0x5 for n <= 4). */
export function formatHex(mask: number, degree: number): string {
  const digits = degree > 4 ? 2 : 1;
  return `0x${(mask >>> 0).toString(16).toUpperCase().padStart(digits, "0")}`;
}

/** Format element bitmask as fixed-width binary string of length `degree`. */
export function formatBin(mask: number, degree: number): string {
  return (mask >>> 0).toString(2).padStart(degree, "0");
}

/** Parse a hex (0x...), binary (0b...), or decimal integer in [0, 2^degree - 1]. */
export function parseGfElement(
  raw: string,
  degree: number
): { ok: true; value: number } | { ok: false; error: string } {
  const s = raw.trim();
  const maxVal = (1 << degree) - 1;
  if (s.length === 0) {
    return { ok: false, error: `请输入元素编码（整数 0~${maxVal}，或 0x 十六进制 / 0b 二进制）。` };
  }
  let parsed: number;
  if (/^0[xX][0-9a-fA-F]+$/.test(s)) {
    parsed = Number.parseInt(s.slice(2), 16);
  } else if (/^0[bB][01]+$/.test(s)) {
    parsed = Number.parseInt(s.slice(2), 2);
  } else if (/^\d+$/.test(s)) {
    parsed = Number.parseInt(s, 10);
  } else {
    return {
      ok: false,
      error: `无法解析 “${s}”：支持十进制（0~${maxVal}）、十六进制（如 0x53）或二进制（如 0b101）。`,
    };
  }
  if (!Number.isSafeInteger(parsed) || parsed < 0 || parsed > maxVal) {
    return {
      ok: false,
      error: `当前域阶数为 2^${degree} = ${maxVal + 1}，元素编码需落在 0~${maxVal}（0x00~${formatHex(maxVal, degree)}）范围内。`,
    };
  }
  return { ok: true, value: parsed };
}

/** Build discrete-log power table g^0, g^1, ..., g^{k-1} up to `limit` rows. */
export function buildPowerTable(
  gen: number,
  spec: Gf2nSpec,
  limit: number = 16
): { order: number; rows: Array<{ exp: number; val: number }> } {
  const order = gf2nOrder(gen, spec);
  const count = Math.min(order, limit);
  const rows: Array<{ exp: number; val: number }> = [];
  let cur = 1;
  for (let e = 0; e < count; e++) {
    rows.push({ exp: e, val: cur });
    cur = gf2nMul(cur, gen, spec);
  }
  return { order, rows };
}

/** Compute positive divisors of n in ascending order (used for subfield lattice of GF(2^n)). */
export function positiveDivisors(n: number): number[] {
  const out: number[] = [];
  for (let d = 1; d <= n; d++) {
    if (n % d === 0) out.push(d);
  }
  return out;
}
