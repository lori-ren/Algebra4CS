// Pure mathematical engine for Chapter 12 interactive lab:
// 1. Naturality square verifier for concrete functors (List, Option) and transformations
//    (safeHead, reverse, singleton, and a deliberate non-natural counterexample).
// 2. Free-Forgetful adjunction bijection verifier: Hom_Mon(List(A), M) <-> Hom_Set(A, U(M)).

export type MorphismId = "double" | "parity" | "squareMod5" | "negate";

export interface MorphismSpec {
  id: MorphismId;
  label: string;
  formula: string;
  domainLabel: string;
  codomainLabel: string;
  apply: (x: number) => string;
}

export const SAMPLE_MORPHISMS: MorphismSpec[] = [
  {
    id: "double",
    label: "f(x) = 2x",
    formula: "x \\mapsto 2x",
    domainLabel: "\\mathbb{Z}",
    codomainLabel: "\\mathbb{Z}",
    apply: (x) => String(2 * x),
  },
  {
    id: "parity",
    label: "f(x) = 奇偶（even / odd）",
    formula: "x \\mapsto (x \\bmod 2 = 0 ? \\text{偶} : \\text{奇})",
    domainLabel: "\\mathbb{Z}",
    codomainLabel: "\\{\\text{偶}, \\text{奇}\\}",
    apply: (x) => (Math.abs(x) % 2 === 0 ? "偶" : "奇"),
  },
  {
    id: "squareMod5",
    label: "f(x) = x² mod 5",
    formula: "x \\mapsto x^2 \\bmod 5",
    domainLabel: "\\mathbb{Z}",
    codomainLabel: "\\mathbb{Z}_5",
    apply: (x) => String((((x * x) % 5) + 5) % 5),
  },
  {
    id: "negate",
    label: "f(x) = -x",
    formula: "x \\mapsto -x",
    domainLabel: "\\mathbb{Z}",
    codomainLabel: "\\mathbb{Z}",
    apply: (x) => String(-x),
  },
];

export type NatTransId = "safeHead" | "reverse" | "toList" | "badDropZero";

export interface NatTransSpec {
  id: NatTransId;
  label: string;
  signatureTex: string;
  sourceFunctor: "List" | "Option";
  targetFunctor: "List" | "Option";
  isNatural: boolean;
  description: string;
}

export const NAT_TRANS_SPECS: NatTransSpec[] = [
  {
    id: "safeHead",
    label: "safeHead : List ⇒ Option（自然变换）",
    signatureTex: "\\alpha_A : \\mathrm{List}(A) \\to \\mathrm{Option}(A)",
    sourceFunctor: "List",
    targetFunctor: "Option",
    isNatural: true,
    description: "取列表首元素（空列表映至 None）：完全不检视元素值，天然满足自然性方块。",
  },
  {
    id: "reverse",
    label: "reverse : List ⇒ List（自然变换）",
    signatureTex: "\\alpha_A : \\mathrm{List}(A) \\to \\mathrm{List}(A)",
    sourceFunctor: "List",
    targetFunctor: "List",
    isNatural: true,
    description: "将列表反转：仅重排位置而不检查元素内容，先 map 再反转恒等于先反转再 map。",
  },
  {
    id: "toList",
    label: "optionToList : Option ⇒ List（自然变换）",
    signatureTex: "\\alpha_A : \\mathrm{Option}(A) \\to \\mathrm{List}(A)",
    sourceFunctor: "Option",
    targetFunctor: "List",
    isNatural: true,
    description: "None 映至 []、Some(a) 映至 [a]：在 Option 与 List 两个容器函子之间构成自然变换。",
  },
  {
    id: "badDropZero",
    label: "非自然反例：过滤掉特定值“0”（违反自然性）",
    signatureTex: "\\beta_A : \\mathrm{List}(A) \\to \\mathrm{List}(A)",
    sourceFunctor: "List",
    targetFunctor: "List",
    isNatural: false,
    description:
      "在 Z 上丢弃 0、在目标集合上丢弃“0”或“偶”。注意对个别映射（如 2x 或 -x）或空列表可能碰巧交换，但只要存在反例即非自然变换——例如选奇偶映射与 [0, 1, 2, 3] 时，两路径分别得到 [奇, 奇] 与 [奇, 偶, 奇]。",
  },
];

type OptionVal<T> = { readonly tag: "None" } | { readonly tag: "Some"; readonly value: T };

function formatList(xs: string[]): string {
  return `[${xs.join(", ")}]`;
}

function formatOption(opt: OptionVal<string>): string {
  return opt.tag === "None" ? "None" : `Some(${opt.value})`;
}

export interface NaturalityCheckResult {
  inputDisplay: string;
  // Path 1: alpha_B(F(f)(x))
  path1Step1Label: string;
  path1Step1: string;
  path1FinalLabel: string;
  path1Final: string;
  // Path 2: G(f)(alpha_A(x))
  path2Step1Label: string;
  path2Step1: string;
  path2FinalLabel: string;
  path2Final: string;
  commutes: boolean;
}

/** Evaluate both paths of the naturality square alpha_B o F(f) = G(f) o alpha_A. */
export function evaluateNaturalitySquare(
  transId: NatTransId,
  morphismId: MorphismId,
  rawList: number[],
  optionPresent: boolean,
  optionValue: number
): NaturalityCheckResult {
  const morph = SAMPLE_MORPHISMS.find((m) => m.id === morphismId) ?? SAMPLE_MORPHISMS[0];
  const f = morph.apply;

  if (transId === "safeHead") {
    const inputStr = rawList.map(String);
    // Path 1: F(f) then alpha_B
    const mapped = rawList.map(f);
    const p1Final: OptionVal<string> =
      mapped.length === 0 ? { tag: "None" } : { tag: "Some", value: mapped[0] };
    // Path 2: alpha_A then G(f)
    const headA: OptionVal<number> =
      rawList.length === 0 ? { tag: "None" } : { tag: "Some", value: rawList[0] };
    const p2Step1: OptionVal<string> =
      headA.tag === "None" ? { tag: "None" } : { tag: "Some", value: String(headA.value) };
    const p2Final: OptionVal<string> =
      headA.tag === "None" ? { tag: "None" } : { tag: "Some", value: f(headA.value) };
    const s1 = formatOption(p1Final);
    const s2 = formatOption(p2Final);
    return {
      inputDisplay: formatList(inputStr),
      path1Step1Label: "List(f)(xs)",
      path1Step1: formatList(mapped),
      path1FinalLabel: "safeHead_B(List(f)(xs))",
      path1Final: s1,
      path2Step1Label: "safeHead_A(xs)",
      path2Step1: formatOption(p2Step1),
      path2FinalLabel: "Option(f)(safeHead_A(xs))",
      path2Final: s2,
      commutes: s1 === s2,
    };
  }

  if (transId === "reverse") {
    const inputStr = rawList.map(String);
    const mapped = rawList.map(f);
    const p1Final = [...mapped].reverse();
    const revA = [...rawList].reverse();
    const p2Final = revA.map(f);
    const s1 = formatList(p1Final);
    const s2 = formatList(p2Final);
    return {
      inputDisplay: formatList(inputStr),
      path1Step1Label: "List(f)(xs)",
      path1Step1: formatList(mapped),
      path1FinalLabel: "reverse_B(List(f)(xs))",
      path1Final: s1,
      path2Step1Label: "reverse_A(xs)",
      path2Step1: formatList(revA.map(String)),
      path2FinalLabel: "List(f)(reverse_A(xs))",
      path2Final: s2,
      commutes: s1 === s2,
    };
  }

  if (transId === "toList") {
    const optA: OptionVal<number> = optionPresent
      ? { tag: "Some", value: optionValue }
      : { tag: "None" };
    const optAStr: OptionVal<string> = optionPresent
      ? { tag: "Some", value: String(optionValue) }
      : { tag: "None" };
    const optB: OptionVal<string> =
      optA.tag === "None" ? { tag: "None" } : { tag: "Some", value: f(optA.value) };
    const p1Final = optB.tag === "None" ? [] : [optB.value];
    const listA = optA.tag === "None" ? [] : [optA.value];
    const p2Final = listA.map(f);
    const s1 = formatList(p1Final);
    const s2 = formatList(p2Final);
    return {
      inputDisplay: formatOption(optAStr),
      path1Step1Label: "Option(f)(x)",
      path1Step1: formatOption(optB),
      path1FinalLabel: "toList_B(Option(f)(x))",
      path1Final: s1,
      path2Step1Label: "toList_A(x)",
      path2Step1: formatList(listA.map(String)),
      path2FinalLabel: "List(f)(toList_A(x))",
      path2Final: s2,
      commutes: s1 === s2,
    };
  }

  // Deliberate non-natural transformation: drop "0" in Z, drop "0" or "偶" in codomain
  const inputStr = rawList.map(String);
  const mapped = rawList.map(f);
  const dropCodomain = (s: string) => s !== "0" && s !== "偶";
  const p1Final = mapped.filter(dropCodomain);
  const filteredA = rawList.filter((x) => x !== 0);
  const p2Final = filteredA.map(f);
  const s1 = formatList(p1Final);
  const s2 = formatList(p2Final);
  return {
    inputDisplay: formatList(inputStr),
    path1Step1Label: "List(f)(xs)",
    path1Step1: formatList(mapped),
    path1FinalLabel: "β_B(List(f)(xs))",
    path1Final: s1,
    path2Step1Label: "β_A(xs)",
    path2Step1: formatList(filteredA.map(String)),
    path2FinalLabel: "List(f)(β_A(xs))",
    path2Final: s2,
    commutes: s1 === s2,
  };
}

// --- Part 2: Free-Forgetful Adjunction F -| U between Set and Mon ---

export type TargetMonoidId = "addInt" | "mulInt" | "addMod5";

export interface TargetMonoidSpec {
  id: TargetMonoidId;
  label: string;
  identity: number;
  opSymbol: string;
  op: (a: number, b: number) => number;
}

export const TARGET_MONOIDS: TargetMonoidSpec[] = [
  {
    id: "addInt",
    label: String.raw`整数加法幺半群 $(\mathbb{Z}, +, 0)$`,
    identity: 0,
    opSymbol: "+",
    op: (a, b) => a + b,
  },
  {
    id: "mulInt",
    label: String.raw`整数乘法幺半群 $(\mathbb{Z}, \times, 1)$`,
    identity: 1,
    opSymbol: "×",
    op: (a, b) => a * b,
  },
  {
    id: "addMod5",
    label: String.raw`模 5 加法幺半群 $(\mathbb{Z}_5, +_5, 0)$`,
    identity: 0,
    opSymbol: "+₅",
    op: (a, b) => (((a + b) % 5) + 5) % 5,
  },
];

export const ALPHABET = ["a", "b", "c"] as const;
export type Letter = (typeof ALPHABET)[number];

export interface AdjunctionCheckResult {
  word1: Letter[];
  word2: Letter[];
  concatWord: Letter[];
  // Unique monoid homomorphism f~ = foldMap(f) : List(Sigma) -> M
  evalW1: number;
  evalW2: number;
  evalConcat: number;
  opOfEvals: number;
  homLawHolds: boolean;
  emptyEval: number;
  unitLawHolds: boolean;
  // Normalized input generator map f : Sigma -> U(M)
  inputMap: Record<Letter, number>;
  // Round-trip check: extract g o eta_A recovers original generator map f
  recoveredMap: Record<Letter, number>;
  bijectionRoundTripOk: boolean;
}

/**
 * Evaluate Free-Forgetful adjunction bijection:
 *   Phi : Hom_Set(Sigma, U(M)) -> Hom_Mon(Sigma*, M),  f |-> foldMap(f)
 *   Psi : Hom_Mon(Sigma*, M) -> Hom_Set(Sigma, U(M)),  h |-> h o eta_Sigma  (eta(x) = [x])
 */
export function evaluateFreeMonoidAdjunction(
  monoidId: TargetMonoidId,
  genMap: Record<Letter, number>,
  word1: Letter[],
  word2: Letter[]
): AdjunctionCheckResult {
  const mon = TARGET_MONOIDS.find((m) => m.id === monoidId) ?? TARGET_MONOIDS[0];
  const normalize = (v: number): number => (mon.id === "addMod5" ? ((v % 5) + 5) % 5 : v);

  const normalizedMap: Record<Letter, number> = {
    a: normalize(genMap.a),
    b: normalize(genMap.b),
    c: normalize(genMap.c),
  };

  // Unique induced monoid homomorphism f~ : Sigma* -> M
  const foldWord = (w: Letter[]): number =>
    w.reduce((acc, ch) => mon.op(acc, normalizedMap[ch]), mon.identity);

  const concatWord: Letter[] = [...word1, ...word2];
  const evalW1 = foldWord(word1);
  const evalW2 = foldWord(word2);
  const evalConcat = foldWord(concatWord);
  const opOfEvals = mon.op(evalW1, evalW2);
  const emptyEval = foldWord([]);

  // Apply inverse Psi(f~)(x) = f~(eta(x)) = f~([x])
  const recoveredMap: Record<Letter, number> = {
    a: foldWord(["a"]),
    b: foldWord(["b"]),
    c: foldWord(["c"]),
  };

  const bijectionRoundTripOk = ALPHABET.every((ch) => recoveredMap[ch] === normalizedMap[ch]);

  return {
    word1,
    word2,
    concatWord,
    evalW1,
    evalW2,
    evalConcat,
    opOfEvals,
    homLawHolds: evalConcat === opOfEvals,
    emptyEval,
    unitLawHolds: emptyEval === mon.identity,
    inputMap: normalizedMap,
    recoveredMap,
    bijectionRoundTripOk,
  };
}
