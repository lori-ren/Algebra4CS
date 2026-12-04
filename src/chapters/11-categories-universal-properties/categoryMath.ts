// Pure mathematical engine for Chapter 11 interactive lab:
// Verifying Universal Properties (Product, Coproduct, Exponential / Currying)
// on finite sets (small finite types in Set) and computing ADT cardinality arithmetic.

export interface FiniteTypeSpec {
  id: string;
  label: string;
  tex: string;
  elements: string[];
}

export const FINITE_TYPES: FiniteTypeSpec[] = [
  { id: "void", label: "空类型（Void / never，0）", tex: "\\mathbf{0}", elements: [] },
  { id: "unit", label: "单元类型（Unit / ()，1）", tex: "\\mathbf{1}", elements: ["()"] },
  { id: "bool", label: "布尔类型（Bool，2）", tex: "\\mathbf{2}", elements: ["false", "true"] },
  { id: "rgb", label: "颜色类型（Color，3）", tex: "\\mathbf{3}", elements: ["R", "G", "B"] },
];

export type UniversalKind = "product" | "coproduct" | "exponential";

export interface UniversalPreset {
  id: string;
  kind: UniversalKind;
  label: string;
  typeA: string;
  typeB: string;
  typeC: string;
  /** Map indices for f: C->A (product), f: A->C (coproduct), or uncurried table (exponential) */
  mapF: number[];
  mapG: number[];
}

export const UNIVERSAL_PRESETS: UniversalPreset[] = [
  {
    id: "prod-bool-rgb",
    kind: "product",
    label: "积：Color → Bool × Color",
    typeA: "bool",
    typeB: "rgb",
    typeC: "rgb",
    mapF: [0, 1, 1], // R->false, G->true, B->true
    mapG: [1, 2, 0], // R->G, G->B, B->R
  },
  {
    id: "prod-unit-bool",
    kind: "product",
    label: "积：Bool → Unit × Bool",
    typeA: "unit",
    typeB: "bool",
    typeC: "bool",
    mapF: [0, 0],
    mapG: [1, 0], // NOT
  },
  {
    id: "coprod-bool-rgb",
    kind: "coproduct",
    label: "余积：Either Bool Color → Bool",
    typeA: "bool",
    typeB: "rgb",
    typeC: "bool",
    mapF: [1, 0], // Left(false)->true, Left(true)->false
    mapG: [0, 1, 1], // Right(R)->false, Right(G)->true, Right(B)->true
  },
  {
    id: "coprod-void-bool",
    kind: "coproduct",
    label: "余积：Either Void Bool → Color（0 + B ≅ B）",
    typeA: "void",
    typeB: "bool",
    typeC: "rgb",
    mapF: [], // unique empty map 0 -> C
    mapG: [0, 2], // Right(false)->R, Right(true)->B
  },
  {
    id: "exp-curry-bool",
    kind: "exponential",
    label: "指数/柯里化：(Bool × Bool → Bool) ≅ (Bool → Bool^Bool)",
    typeA: "bool",
    typeB: "bool",
    typeC: "bool",
    // Uncurried f: C x A -> B indexed by c * |A| + a: XOR(c, a)
    mapF: [0, 1, 1, 0],
    mapG: [],
  },
  {
    id: "exp-curry-rgb",
    kind: "exponential",
    label: "指数/柯里化：(Color × Bool → Bool) ≅ (Color → Bool^Bool)",
    typeA: "bool",
    typeB: "bool",
    typeC: "rgb",
    // (R,F)->T, (R,T)->F; (G,F)->F, (G,T)->T; (B,F)->T, (B,T)->T
    mapF: [1, 0, 0, 1, 1, 1],
    mapG: [],
  },
];

export function getTypeSpec(id: string): FiniteTypeSpec {
  return FINITE_TYPES.find((t) => t.id === id) ?? FINITE_TYPES[2];
}

export interface ProductRow {
  input: string;
  fVal: string;
  gVal: string;
  pairVal: string;
  proj1Val: string;
  proj2Val: string;
  proj1Check: boolean;
  proj2Check: boolean;
}

/** Construct mediating morphism <f, g> : C -> A x B and evaluate pi_1 o <f,g> = f, pi_2 o <f,g> = g. */
export function evaluateProductUniversal(
  A: FiniteTypeSpec,
  B: FiniteTypeSpec,
  C: FiniteTypeSpec,
  mapF: number[],
  mapG: number[]
): { valid: boolean; reason?: string; rows: ProductRow[]; cardinality: number } {
  const card = A.elements.length * B.elements.length;
  if (C.elements.length > 0 && (A.elements.length === 0 || B.elements.length === 0)) {
    return {
      valid: false,
      reason:
        "当 C 非空时，不存在从 C 到空类型 0 的函数；由于 A 或 B 为空，无法同时给定一对态射 f : C → A 与 g : C → B（这也对应 A × 0 ≅ 0）。",
      rows: [],
      cardinality: card,
    };
  }

  const evalF = (ci: number): string => A.elements[(mapF[ci] ?? 0) % A.elements.length] ?? "";
  const evalG = (ci: number): string => B.elements[(mapG[ci] ?? 0) % B.elements.length] ?? "";
  // Mediating morphism <f, g> represented as a structured pair map C -> (A, B)
  const mediate = (ci: number): readonly [string, string] => [evalF(ci), evalG(ci)];
  const pi1 = (pair: readonly [string, string]): string => pair[0];
  const pi2 = (pair: readonly [string, string]): string => pair[1];

  const rows: ProductRow[] = C.elements.map((c, idx) => {
    const fVal = evalF(idx);
    const gVal = evalG(idx);
    const pair = mediate(idx);
    const proj1Val = pi1(pair);
    const proj2Val = pi2(pair);
    return {
      input: c,
      fVal,
      gVal,
      pairVal: `(${pair[0]}, ${pair[1]})`,
      proj1Val,
      proj2Val,
      proj1Check: proj1Val === fVal,
      proj2Check: proj2Val === gVal,
    };
  });
  return { valid: true, rows, cardinality: card };
}

type TaggedSum =
  | { readonly branch: "Left"; readonly index: number; readonly value: string }
  | { readonly branch: "Right"; readonly index: number; readonly value: string };

export interface CoproductRow {
  taggedInput: string;
  branch: "Left" | "Right";
  rawValue: string;
  output: string;
  expected: string;
  commuteCheck: boolean;
}

/** Construct mediating morphism [f, g] : A + B -> C and evaluate [f,g] o inl = f, [f,g] o inr = g. */
export function evaluateCoproductUniversal(
  A: FiniteTypeSpec,
  B: FiniteTypeSpec,
  C: FiniteTypeSpec,
  mapF: number[],
  mapG: number[]
): { valid: boolean; reason?: string; rows: CoproductRow[]; cardinality: number } {
  const card = A.elements.length + B.elements.length;
  if (C.elements.length === 0 && card > 0) {
    return {
      valid: false,
      reason: "当目标类型 C 为空类型 0 而 A + B 非空时，不存在态射 A + B → 0。",
      rows: [],
      cardinality: card,
    };
  }

  const evalF = (ai: number): string => C.elements[(mapF[ai] ?? 0) % C.elements.length] ?? "";
  const evalG = (bi: number): string => C.elements[(mapG[bi] ?? 0) % C.elements.length] ?? "";
  const inl = (ai: number): TaggedSum => ({ branch: "Left", index: ai, value: A.elements[ai] });
  const inr = (bi: number): TaggedSum => ({ branch: "Right", index: bi, value: B.elements[bi] });
  // Mediating morphism [f, g] : A + B -> C dispatches on the tag
  const mediate = (x: TaggedSum): string => (x.branch === "Left" ? evalF(x.index) : evalG(x.index));

  const rows: CoproductRow[] = [];
  A.elements.forEach((a, idx) => {
    const injected = inl(idx);
    const output = mediate(injected);
    const expected = evalF(idx);
    rows.push({
      taggedInput: `Left(${a})`,
      branch: "Left",
      rawValue: a,
      output,
      expected,
      commuteCheck: output === expected,
    });
  });
  B.elements.forEach((b, idx) => {
    const injected = inr(idx);
    const output = mediate(injected);
    const expected = evalG(idx);
    rows.push({
      taggedInput: `Right(${b})`,
      branch: "Right",
      rawValue: b,
      output,
      expected,
      commuteCheck: output === expected,
    });
  });
  return { valid: true, rows, cardinality: card };
}

export interface CurriedRow {
  cElem: string;
  fnSummary: string;
  evalChecks: Array<{ aElem: string; direct: string; viaEval: string; ok: boolean }>;
  passedCount: number;
  allPassed: boolean;
}

/** Construct curried morphism curry(f) : C -> B^A and check eval(curry(f)(c), a) = f(c, a). */
export function evaluateExponentialUniversal(
  A: FiniteTypeSpec,
  B: FiniteTypeSpec,
  C: FiniteTypeSpec,
  mapF: number[]
): {
  valid: boolean;
  reason?: string;
  rows: CurriedRow[];
  expCardinality: number;
  homCardinality: number;
} {
  const nA = A.elements.length;
  const nB = B.elements.length;
  const nC = C.elements.length;
  // In Set, |B^A| = |B|^{|A|} with 0^0 = 1 (unique empty function 0 -> 0)
  const expCard = nB ** nA;
  const homCard = nB ** (nC * nA);

  if (nB === 0 && nC * nA > 0) {
    return {
      valid: false,
      reason: "当 B 为空类型 0 且 C × A 非空时，不存在任何函数 C × A → 0（|0^{|C||A|}| = 0）。",
      rows: [],
      expCardinality: expCard,
      homCardinality: homCard,
    };
  }

  // Original uncurried morphism f : C x A -> B
  const evalUncurried = (ci: number, ai: number): string => {
    const flatIdx = ci * nA + ai;
    const bi = nB > 0 ? (mapF[flatIdx] ?? 0) % nB : 0;
    return B.elements[bi] ?? "";
  };

  // Construct explicit curried map table: for each c in C, store a finite function table A -> B
  const curriedTable: Array<Map<number, string>> = C.elements.map((_, ci) => {
    const fn = new Map<number, string>();
    A.elements.forEach((__, ai) => {
      fn.set(ai, evalUncurried(ci, ai));
    });
    return fn;
  });

  // Evaluation morphism eval : B^A x A -> B
  const applyEval = (fn: Map<number, string>, ai: number): string => fn.get(ai) ?? "";

  const rows: CurriedRow[] = C.elements.map((cElem, ci) => {
    const fnObj = curriedTable[ci];
    const evalChecks = A.elements.map((aElem, ai) => {
      const direct = evalUncurried(ci, ai);
      const viaEval = applyEval(fnObj, ai);
      return { aElem, direct, viaEval, ok: viaEval === direct };
    });
    const passedCount = evalChecks.filter((e) => e.ok).length;
    const fnSummary =
      evalChecks.length === 0
        ? "∅ (空函数)"
        : `{ ${evalChecks.map((e) => `${e.aElem} ↦ ${e.viaEval}`).join(", ")} }`;
    return {
      cElem,
      fnSummary,
      evalChecks,
      passedCount,
      allPassed: passedCount === evalChecks.length,
    };
  });

  return { valid: true, rows, expCardinality: expCard, homCardinality: homCard };
}
