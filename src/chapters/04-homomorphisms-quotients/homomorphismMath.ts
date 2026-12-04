// Math models for Chapter 04: finite group homomorphisms, kernels, images, and First Isomorphism Theorem coset folding.

export interface HomomorphismPreset {
  id: "z12-mod4" | "s3-sgn" | "d4-v4" | "z8-double";
  titlePrefix: string;
  titleTex: string;
  titleSuffix?: string;
  formulaTex: string;
  domainTex: string;
  codomainTex: string;
  domainOpTex: string;
  codomainOpTex: string;
  domainElements: string[];
  codomainElements: string[];
  domainMul: (a: string, b: string) => string;
  codomainMul: (a: string, b: string) => string;
  identityDomain: string;
  identityCodomain: string;
  map: (x: string) => string;
  summary: string;
}

export function homElementToTex(el: string): string {
  if (el.includes("²")) return el.replace("²", "^2");
  if (el.includes("³")) return el.replace("³", "^3");
  if (el.startsWith("(") && el.includes(" ")) return el.replace(/ /g, "\\;");
  return el;
}

// Helper for D_4 multiplication in standard superscript form: e, r, r², r³, s, sr, sr², sr³
function mulD4(x: string, y: string): string {
  const parseExp = (s: string): number => {
    if (s === "") return 1;
    if (s === "²" || s === "2") return 2;
    if (s === "³" || s === "3") return 3;
    return Number(s);
  };
  const parse = (el: string): { flip: 0 | 1; rot: number } => {
    if (el === "e") return { flip: 0, rot: 0 };
    if (el === "s") return { flip: 1, rot: 0 };
    if (el.startsWith("sr")) return { flip: 1, rot: parseExp(el.slice(2)) };
    if (el.startsWith("r")) return { flip: 0, rot: parseExp(el.slice(1)) };
    throw new Error(`Invalid D4 element: ${el}`);
  };
  const fmt = (flip: 0 | 1, rot: number): string => {
    const k = ((rot % 4) + 4) % 4;
    const sup = k === 1 ? "" : k === 2 ? "²" : k === 3 ? "³" : "";
    if (flip === 0) return k === 0 ? "e" : `r${sup}`;
    return k === 0 ? "s" : `sr${sup}`;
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
    titlePrefix: "模约简：",
    titleTex: "\\mathbb{Z}_{12} \\to \\mathbb{Z}_4",
    formulaTex: "\\varphi([x]_{12}) = [x]_4",
    domainTex: "\\mathbb{Z}_{12}",
    codomainTex: "\\mathbb{Z}_4",
    domainOpTex: "+",
    codomainOpTex: "+",
    domainElements: Array.from({ length: 12 }, (_, i) => String(i)),
    codomainElements: ["0", "1", "2", "3"],
    domainMul: (a, b) => String((Number(a) + Number(b)) % 12),
    codomainMul: (a, b) => String((Number(a) + Number(b)) % 4),
    identityDomain: "0",
    identityCodomain: "0",
    map: (x) => String(Number(x) % 4),
    summary:
      "核 $\\ker(\\varphi) = \\{0, 4, 8\\}$，商群 $\\mathbb{Z}_{12} / \\langle 4 \\rangle$ 恰好把每 3 个相差 4 的元素折叠成 $\\mathbb{Z}_4$ 中的同一个余数。",
  },
  {
    id: "s3-sgn",
    titlePrefix: "奇偶符号同态：",
    titleTex: "S_3 \\to \\{+1, -1\\}",
    formulaTex: "\\operatorname{sgn}(\\sigma) \\in \\{+1, -1\\}",
    domainTex: "S_3",
    codomainTex: "\\{+1, -1\\}",
    domainOpTex: "\\circ",
    codomainOpTex: "\\cdot",
    domainElements: ["e", "(1 2 3)", "(1 3 2)", "(1 2)", "(1 3)", "(2 3)"],
    codomainElements: ["+1", "-1"],
    domainMul: mulS3,
    codomainMul: (a, b) => (a === b ? "+1" : "-1"),
    identityDomain: "e",
    identityCodomain: "+1",
    map: (x) => (x === "e" || x === "(1 2 3)" || x === "(1 3 2)" ? "+1" : "-1"),
    summary:
      "非交换群 $S_3$ 模去正规子群 $\\ker(\\operatorname{sgn}) = A_3$ 后塌缩成 2 阶交换群 $\\{+1, -1\\}$，完整呈现“忽略内部细节、提取奇偶校验位”（注：$S_3$ 置换复合按函数复合从右向左执行）。",
  },
  {
    id: "d4-v4",
    titlePrefix: "模去中心：",
    titleTex: "D_4 \\to V_4",
    formulaTex: "\\varphi(s^a r^b) = (a \\bmod 2,\\; b \\bmod 2)",
    domainTex: "D_4",
    codomainTex: "V_4",
    domainOpTex: "\\cdot",
    codomainOpTex: "\\oplus",
    domainElements: ["e", "r", "r²", "r³", "s", "sr", "sr²", "sr³"],
    codomainElements: ["(0,0)", "(0,1)", "(1,0)", "(1,1)"],
    domainMul: mulD4,
    codomainMul: mulV4,
    identityDomain: "e",
    identityCodomain: "(0,0)",
    map: (x) => {
      if (x === "e" || x === "r²") return "(0,0)";
      if (x === "r" || x === "r³") return "(0,1)";
      if (x === "s" || x === "sr²") return "(1,0)";
      return "(1,1)";
    },
    summary:
      "8 阶非交换群 $D_4$ 模去 2 阶中心 $Z(D_4) = \\{e, r^2\\}$ 后同构于 4 阶克莱因四元群 $V_4$（虽然 $D_4$ 非交换满足 $rs = sr^{-1}$，但在模 2 下 $-1 \\equiv +1$，故指数奇偶性严格保运算！）。",
  },
  {
    id: "z8-double",
    titlePrefix: "非满射同态：",
    titleTex: "\\mathbb{Z}_8 \\to \\mathbb{Z}_8",
    titleSuffix: "（乘 2）",
    formulaTex: "\\varphi([x]_8) = [2x]_8",
    domainTex: "\\mathbb{Z}_8",
    codomainTex: "\\mathbb{Z}_8",
    domainOpTex: "+",
    codomainOpTex: "+",
    domainElements: Array.from({ length: 8 }, (_, i) => String(i)),
    codomainElements: Array.from({ length: 8 }, (_, i) => String(i)),
    domainMul: (a, b) => String((Number(a) + Number(b)) % 8),
    codomainMul: (a, b) => String((Number(a) + Number(b)) % 8),
    identityDomain: "0",
    identityCodomain: "0",
    map: (x) => String((2 * Number(x)) % 8),
    summary:
      "该同态既非单射也非满射：$\\ker(\\varphi) = \\{0, 4\\}$，像集 $\\operatorname{Im}(\\varphi) = \\{0, 2, 4, 6\\}$ 是真子群，清晰展示第一同构定理同构的是 $\\operatorname{Im}(\\varphi)$ 而非整个陪域。",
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
