// Math models for Chapter 04: finite group homomorphisms, kernels, images, and First Isomorphism Theorem coset folding.

export interface HomomorphismPreset {
  id: "z12-mod4" | "s3-sgn" | "d4-v4" | "z8-double";
  title: string;
  formula: string;
  domainName: string;
  codomainName: string;
  domainOpSymbol: string;
  codomainOpSymbol: string;
  domainElements: string[];
  codomainElements: string[];
  domainMul: (a: string, b: string) => string;
  codomainMul: (a: string, b: string) => string;
  identityDomain: string;
  identityCodomain: string;
  map: (x: string) => string;
  summary: string;
}

// Helper for D_4 multiplication in standard form e, r, r2, r3, s, sr, sr2, sr3
function mulD4(x: string, y: string): string {
  const parse = (el: string): { flip: 0 | 1; rot: number } => {
    if (el === "e") return { flip: 0, rot: 0 };
    if (el === "s") return { flip: 1, rot: 0 };
    if (el.startsWith("sr")) return { flip: 1, rot: el.length === 2 ? 1 : Number(el.slice(2)) };
    if (el.startsWith("r")) return { flip: 0, rot: el.length === 1 ? 1 : Number(el.slice(1)) };
    throw new Error(`Invalid D4 element: ${el}`);
  };
  const fmt = (flip: 0 | 1, rot: number): string => {
    const k = ((rot % 4) + 4) % 4;
    if (flip === 0) return k === 0 ? "e" : k === 1 ? "r" : `r${k}`;
    return k === 0 ? "s" : k === 1 ? "sr" : `sr${k}`;
  };
  const px = parse(x);
  const py = parse(y);
  if (py.flip === 0) return fmt(px.flip, px.rot + py.rot);
  return fmt(px.flip === 1 ? 0 : 1, py.rot - px.rot);
}

// Helper for S_3 multiplication (standard permutation elements)
const S3_PERM: Record<string, [number, number, number]> = {
  e: [0, 1, 2],
  "(1 2 3)": [1, 2, 0],
  "(1 3 2)": [2, 0, 1],
  "(1 2)": [1, 0, 2],
  "(1 3)": [2, 1, 0],
  "(2 3)": [0, 2, 1],
};

function mulS3(a: string, b: string): string {
  const pa = S3_PERM[a];
  const pb = S3_PERM[b];
  const comp: [number, number, number] = [pa[pb[0]], pa[pb[1]], pa[pb[2]]];
  for (const [label, perm] of Object.entries(S3_PERM)) {
    if (perm[0] === comp[0] && perm[1] === comp[1] && perm[2] === comp[2]) return label;
  }
  throw new Error(`Unexpected S3 composition: ${a} * ${b}`);
}

// Klein four-group V_4 = {(0,0), (1,0), (0,1), (1,1)} under coordinatewise XOR
function mulV4(a: string, b: string): string {
  const parse = (s: string): [number, number] => [Number(s[1]), Number(s[3])];
  const [a1, a2] = parse(a);
  const [b1, b2] = parse(b);
  return `(${a1 ^ b1},${a2 ^ b2})`;
}

export const HOMOMORPHISM_PRESETS: HomomorphismPreset[] = [
  {
    id: "z12-mod4",
    title: "模约简：ℤ₁₂ → ℤ₄",
    formula: "φ([x]₁₂) = [x]₄",
    domainName: "ℤ₁₂",
    codomainName: "ℤ₄",
    domainOpSymbol: "+",
    codomainOpSymbol: "+",
    domainElements: Array.from({ length: 12 }, (_, i) => String(i)),
    codomainElements: ["0", "1", "2", "3"],
    domainMul: (a, b) => String((Number(a) + Number(b)) % 12),
    codomainMul: (a, b) => String((Number(a) + Number(b)) % 4),
    identityDomain: "0",
    identityCodomain: "0",
    map: (x) => String(Number(x) % 4),
    summary:
      "核 ker(φ) = {0, 4, 8}，商群 ℤ₁₂ / ⟨4⟩ 恰好把每 3 个相差 4 的元素折叠成 ℤ₄ 中的同一个余数。",
  },
  {
    id: "s3-sgn",
    title: "奇偶符号同态：S₃ → {+1, -1}",
    formula: "sgn(σ) ∈ {+1, -1}",
    domainName: "S₃",
    codomainName: "{+1, -1}",
    domainOpSymbol: "∘",
    codomainOpSymbol: "·",
    domainElements: ["e", "(1 2 3)", "(1 3 2)", "(1 2)", "(1 3)", "(2 3)"],
    codomainElements: ["+1", "-1"],
    domainMul: mulS3,
    codomainMul: (a, b) => (a === b ? "+1" : "-1"),
    identityDomain: "e",
    identityCodomain: "+1",
    map: (x) => (x === "e" || x === "(1 2 3)" || x === "(1 3 2)" ? "+1" : "-1"),
    summary:
      "非交换群 S₃ 模去正规子群 ker(sgn) = A₃ 后塌缩成 2 阶交换群 {+1, -1}，完整呈现“忽略内部细节、提取奇偶校验位”。",
  },
  {
    id: "d4-v4",
    title: "模去中心：D₄ → V₄",
    formula: "φ(sᵃrᵇ) = (a mod 2, b mod 2)",
    domainName: "D₄",
    codomainName: "V₄",
    domainOpSymbol: "·",
    codomainOpSymbol: "⊕",
    domainElements: ["e", "r", "r2", "r3", "s", "sr", "sr2", "sr3"],
    codomainElements: ["(0,0)", "(0,1)", "(1,0)", "(1,1)"],
    domainMul: mulD4,
    codomainMul: mulV4,
    identityDomain: "e",
    identityCodomain: "(0,0)",
    map: (x) => {
      if (x === "e" || x === "r2") return "(0,0)";
      if (x === "r" || x === "r3") return "(0,1)";
      if (x === "s" || x === "sr2") return "(1,0)";
      return "(1,1)";
    },
    summary:
      "8 阶非交换群 D₄ 模去 2 阶中心 Z(D₄) = {e, r²} 后同构于 4 阶克莱因四元群 V₄（说明非交换群的商群可以是阿贝尔群）。",
  },
  {
    id: "z8-double",
    title: "非满射同态：ℤ₈ → ℤ₈（乘 2）",
    formula: "φ([x]₈) = [2x]₈",
    domainName: "ℤ₈",
    codomainName: "ℤ₈",
    domainOpSymbol: "+",
    codomainOpSymbol: "+",
    domainElements: Array.from({ length: 8 }, (_, i) => String(i)),
    codomainElements: Array.from({ length: 8 }, (_, i) => String(i)),
    domainMul: (a, b) => String((Number(a) + Number(b)) % 8),
    codomainMul: (a, b) => String((Number(a) + Number(b)) % 8),
    identityDomain: "0",
    identityCodomain: "0",
    map: (x) => String((2 * Number(x)) % 8),
    summary:
      "该同态既非单射也非满射：ker(φ) = {0, 4}，像集 Im(φ) = {0, 2, 4, 6} 是真子群，清晰展示第一同构定理同构的是 Im(φ) 而非整个陪域。",
  },
];

export interface FiberCoset {
  image: string;
  members: string[];
  representative: string;
}

export interface HomomorphismAnalysis {
  kernel: string[];
  image: string[];
  fibers: FiberCoset[];
  isInjective: boolean;
  isSurjective: boolean;
}

export function analyzeHomomorphism(preset: HomomorphismPreset): HomomorphismAnalysis {
  const kernel = preset.domainElements.filter((x) => preset.map(x) === preset.identityCodomain);
  const fiberMap = new Map<string, string[]>();

  for (const x of preset.domainElements) {
    const y = preset.map(x);
    const list = fiberMap.get(y) ?? [];
    list.push(x);
    fiberMap.set(y, list);
  }

  const image = preset.codomainElements.filter((y) => fiberMap.has(y));
  const fibers: FiberCoset[] = image.map((y) => {
    const members = fiberMap.get(y) ?? [];
    return {
      image: y,
      members,
      representative: members[0],
    };
  });

  return {
    kernel,
    image,
    fibers,
    isInjective: kernel.length === 1,
    isSurjective: image.length === preset.codomainElements.length,
  };
}
