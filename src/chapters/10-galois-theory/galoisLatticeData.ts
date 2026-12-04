// Structured Galois correspondence data for Chapter 10 interactive Dual Lattice Explorer.
// Models three canonical Galois extensions:
// 1. Q(cbrt(2), omega) / Q with Galois group S_3 (order 6) — highlights non-normal vs normal subgroups.
// 2. Q(sqrt(2), sqrt(3)) / Q with Galois group V_4 = C_2 x C_2 (order 4) — all subgroups normal.
// 3. Q(fourthrt(2), i) / Q with Galois group D_4 (order 8) — rich lattice with 10 subgroups/subfields.

export interface GaloisAutoDesc {
  id: string;
  symbolTex: string;
  actionTex: string;
  order: number;
}

export interface GaloisSubgroupNode {
  id: string;
  /** Group side */
  subgroupTex: string;
  elementsTex: string;
  groupOrder: number;
  indexInG: number;
  isNormal: boolean;
  quotientTex: string | null;
  /** Field side (order-reversing dual!) */
  fixedFieldTex: string;
  degreeOverBase: number;
  degreeUnderTop: number;
  /** Containment links: immediate larger subgroups (parents in subgroup lattice) */
  subgroupParents: string[];
  /** Layout row (0 = top of subgroup lattice = G, maxRow = bottom = {e}) */
  tier: number;
  /** Short pedagogical explanation shown when this node is selected */
  note: string;
}

export interface GaloisExtensionCase {
  id: string;
  label: string;
  titleTex: string;
  polyTex: string;
  groupNameTex: string;
  groupOrder: number;
  generatorsNoteTex: string;
  automorphisms: GaloisAutoDesc[];
  nodes: GaloisSubgroupNode[];
}

export const GALOIS_CASES: GaloisExtensionCase[] = [
  {
    id: "x3-2",
    label: "x³ - 2 分裂域（S₃，6 阶非交换）",
    titleTex: "E = \\mathbb{Q}(\\sqrt[3]{2}, \\omega) / \\mathbb{Q}",
    polyTex: "f(x) = x^3 - 2",
    groupNameTex: "\\operatorname{Gal}(E/\\mathbb{Q}) \\cong S_3 \\cong D_3",
    groupOrder: 6,
    generatorsNoteTex:
      "r(\\sqrt[3]{2}) = \\omega\\sqrt[3]{2},\\; r(\\omega) = \\omega;\\quad s(\\sqrt[3]{2}) = \\sqrt[3]{2},\\; s(\\omega) = \\omega^2",
    automorphisms: [
      {
        id: "e",
        symbolTex: "e",
        actionTex: "\\sqrt[3]{2} \\mapsto \\sqrt[3]{2},\\; \\omega \\mapsto \\omega",
        order: 1,
      },
      {
        id: "r",
        symbolTex: "r",
        actionTex: "\\sqrt[3]{2} \\mapsto \\omega\\sqrt[3]{2},\\; \\omega \\mapsto \\omega",
        order: 3,
      },
      {
        id: "r2",
        symbolTex: "r^2",
        actionTex: "\\sqrt[3]{2} \\mapsto \\omega^2\\sqrt[3]{2},\\; \\omega \\mapsto \\omega",
        order: 3,
      },
      {
        id: "s",
        symbolTex: "s",
        actionTex: "\\sqrt[3]{2} \\mapsto \\sqrt[3]{2},\\; \\omega \\mapsto \\omega^2",
        order: 2,
      },
      {
        id: "rs",
        symbolTex: "rs",
        actionTex: "\\sqrt[3]{2} \\mapsto \\omega\\sqrt[3]{2},\\; \\omega \\mapsto \\omega^2",
        order: 2,
      },
      {
        id: "r2s",
        symbolTex: "r^2 s",
        actionTex: "\\sqrt[3]{2} \\mapsto \\omega^2\\sqrt[3]{2},\\; \\omega \\mapsto \\omega^2",
        order: 2,
      },
    ],
    nodes: [
      {
        id: "G",
        subgroupTex: "S_3 = \\langle r, s \\rangle",
        elementsTex: "\\{e, r, r^2, s, rs, r^2s\\}",
        groupOrder: 6,
        indexInG: 1,
        isNormal: true,
        quotientTex: "\\{e\\}",
        fixedFieldTex: "\\mathbb{Q}",
        degreeOverBase: 1,
        degreeUnderTop: 6,
        subgroupParents: [],
        tier: 0,
        note: "整个伽罗瓦群固定且仅固定基域 Q（[E : Q] = 6 = |S_3|）。",
      },
      {
        id: "A3",
        subgroupTex: "A_3 = \\langle r \\rangle",
        elementsTex: "\\{e, r, r^2\\}",
        groupOrder: 3,
        indexInG: 2,
        isNormal: true,
        quotientTex: "S_3 / A_3 \\cong C_2",
        fixedFieldTex: "\\mathbb{Q}(\\omega) = \\mathbb{Q}(\\sqrt{-3})",
        degreeOverBase: 2,
        degreeUnderTop: 3,
        subgroupParents: ["G"],
        tier: 1,
        note: "A_3 是 2 指数正规子群，故固定域 Q(ω)/Q 是 2 次伽罗瓦扩张（x^2+x+1 的分裂域），伽罗瓦群同构于 S_3/A_3 ≅ C_2。",
      },
      {
        id: "Hs",
        subgroupTex: "\\langle s \\rangle",
        elementsTex: "\\{e, s\\}",
        groupOrder: 2,
        indexInG: 3,
        isNormal: false,
        quotientTex: null,
        fixedFieldTex: "\\mathbb{Q}(\\sqrt[3]{2})",
        degreeOverBase: 3,
        degreeUnderTop: 2,
        subgroupParents: ["G"],
        tier: 1,
        note: "复共轭 s 固定实根 ∛2。由于 ⟨s⟩ 在 S_3 中不正规，固定域 Q(∛2)/Q 不是正规扩张（仅含 x^3-2 的 1 个实根，缺另外两个复根）。",
      },
      {
        id: "Hrs",
        subgroupTex: "\\langle rs \\rangle",
        elementsTex: "\\{e, rs\\}",
        groupOrder: 2,
        indexInG: 3,
        isNormal: false,
        quotientTex: null,
        fixedFieldTex: "\\mathbb{Q}(\\omega^2\\sqrt[3]{2})",
        degreeOverBase: 3,
        degreeUnderTop: 2,
        subgroupParents: ["G"],
        tier: 1,
        note: "验证：rs(ω^2 ∛2) = r(ω ∛2) = ω^2 ∛2。与 ⟨s⟩ 共轭，故其固定域是 Q(∛2) 的共轭域（非正规）。",
      },
      {
        id: "Hr2s",
        subgroupTex: "\\langle r^2 s \\rangle",
        elementsTex: "\\{e, r^2 s\\}",
        groupOrder: 2,
        indexInG: 3,
        isNormal: false,
        quotientTex: null,
        fixedFieldTex: "\\mathbb{Q}(\\omega\\sqrt[3]{2})",
        degreeOverBase: 3,
        degreeUnderTop: 2,
        subgroupParents: ["G"],
        tier: 1,
        note: "验证：r^2 s(ω ∛2) = r^2(ω^2 ∛2) = ω^2·ω^2 ∛2 = ω ∛2。三座 3 次子域对应 S_3 中 3 个共轭 2 阶子群。",
      },
      {
        id: "E",
        subgroupTex: "\\{e\\}",
        elementsTex: "\\{e\\}",
        groupOrder: 1,
        indexInG: 6,
        isNormal: true,
        quotientTex: "S_3",
        fixedFieldTex: "\\mathbb{Q}(\\sqrt[3]{2}, \\omega)",
        degreeOverBase: 6,
        degreeUnderTop: 1,
        subgroupParents: ["A3", "Hs", "Hrs", "Hr2s"],
        tier: 2,
        note: "平凡子群 {e} 固定整个分裂域 E；因为子群越小约束越少，固定域越大（反序对应）。",
      },
    ],
  },
  {
    id: "sqrt2-sqrt3",
    label: "Q(√2, √3) / Q（V₄ = C₂ × C₂，4 阶阿贝尔）",
    titleTex: "E = \\mathbb{Q}(\\sqrt{2}, \\sqrt{3}) / \\mathbb{Q}",
    polyTex: "f(x) = (x^2 - 2)(x^2 - 3)",
    groupNameTex: "\\operatorname{Gal}(E/\\mathbb{Q}) \\cong V_4 \\cong C_2 \\times C_2",
    groupOrder: 4,
    generatorsNoteTex:
      "\\sigma(\\sqrt{2}) = -\\sqrt{2},\\; \\sigma(\\sqrt{3}) = \\sqrt{3};\\quad \\tau(\\sqrt{2}) = \\sqrt{2},\\; \\tau(\\sqrt{3}) = -\\sqrt{3}",
    automorphisms: [
      {
        id: "e",
        symbolTex: "e",
        actionTex: "\\sqrt{2} \\mapsto \\sqrt{2},\\; \\sqrt{3} \\mapsto \\sqrt{3}",
        order: 1,
      },
      {
        id: "sigma",
        symbolTex: "\\sigma",
        actionTex: "\\sqrt{2} \\mapsto -\\sqrt{2},\\; \\sqrt{3} \\mapsto \\sqrt{3}",
        order: 2,
      },
      {
        id: "tau",
        symbolTex: "\\tau",
        actionTex: "\\sqrt{2} \\mapsto \\sqrt{2},\\; \\sqrt{3} \\mapsto -\\sqrt{3}",
        order: 2,
      },
      {
        id: "st",
        symbolTex: "\\sigma\\tau",
        actionTex: "\\sqrt{2} \\mapsto -\\sqrt{2},\\; \\sqrt{3} \\mapsto -\\sqrt{3}",
        order: 2,
      },
    ],
    nodes: [
      {
        id: "G",
        subgroupTex: "V_4 = \\{e, \\sigma, \\tau, \\sigma\\tau\\}",
        elementsTex: "\\{e, \\sigma, \\tau, \\sigma\\tau\\}",
        groupOrder: 4,
        indexInG: 1,
        isNormal: true,
        quotientTex: "\\{e\\}",
        fixedFieldTex: "\\mathbb{Q}",
        degreeOverBase: 1,
        degreeUnderTop: 4,
        subgroupParents: [],
        tier: 0,
        note: "V_4 是阿贝尔群，故每个子群皆正规——对应的每个中间域在 Q 上都是伽罗瓦扩张。",
      },
      {
        id: "Hsigma",
        subgroupTex: "\\langle \\sigma \\rangle",
        elementsTex: "\\{e, \\sigma\\}",
        groupOrder: 2,
        indexInG: 2,
        isNormal: true,
        quotientTex: "V_4 / \\langle \\sigma \\rangle \\cong C_2",
        fixedFieldTex: "\\mathbb{Q}(\\sqrt{3})",
        degreeOverBase: 2,
        degreeUnderTop: 2,
        subgroupParents: ["G"],
        tier: 1,
        note: "σ 翻转 √2 而保持 √3 不动，因此不动点子域恰好是 Q(√3)。",
      },
      {
        id: "Htau",
        subgroupTex: "\\langle \\tau \\rangle",
        elementsTex: "\\{e, \\tau\\}",
        groupOrder: 2,
        indexInG: 2,
        isNormal: true,
        quotientTex: "V_4 / \\langle \\tau \\rangle \\cong C_2",
        fixedFieldTex: "\\mathbb{Q}(\\sqrt{2})",
        degreeOverBase: 2,
        degreeUnderTop: 2,
        subgroupParents: ["G"],
        tier: 1,
        note: "τ 翻转 √3 而保持 √2 不动，不动点子域恰好是 Q(√2)。",
      },
      {
        id: "Hst",
        subgroupTex: "\\langle \\sigma\\tau \\rangle",
        elementsTex: "\\{e, \\sigma\\tau\\}",
        groupOrder: 2,
        indexInG: 2,
        isNormal: true,
        quotientTex: "V_4 / \\langle \\sigma\\tau \\rangle \\cong C_2",
        fixedFieldTex: "\\mathbb{Q}(\\sqrt{6})",
        degreeOverBase: 2,
        degreeUnderTop: 2,
        subgroupParents: ["G"],
        tier: 1,
        note: "στ 同时翻转 √2 与 √3，所以乘积 √6 = √2·√3 保持不变！由此不靠猜就能直接找全全部 3 个二次子域。",
      },
      {
        id: "E",
        subgroupTex: "\\{e\\}",
        elementsTex: "\\{e\\}",
        groupOrder: 1,
        indexInG: 4,
        isNormal: true,
        quotientTex: "V_4",
        fixedFieldTex: "\\mathbb{Q}(\\sqrt{2}, \\sqrt{3})",
        degreeOverBase: 4,
        degreeUnderTop: 1,
        subgroupParents: ["Hsigma", "Htau", "Hst"],
        tier: 2,
        note: "平凡子群固定整个 4 次双二次扩张 E。",
      },
    ],
  },
  {
    id: "x4-2",
    label: "x⁴ - 2 分裂域（D₄，8 阶二面体群）",
    titleTex: "E = \\mathbb{Q}(\\sqrt[4]{2}, i) / \\mathbb{Q}",
    polyTex: "f(x) = x^4 - 2",
    groupNameTex: "\\operatorname{Gal}(E/\\mathbb{Q}) \\cong D_4",
    groupOrder: 8,
    generatorsNoteTex:
      "\\text{记 } \\alpha = \\sqrt[4]{2}:\\quad r(\\alpha) = i\\alpha,\\; r(i) = i;\\quad s(\\alpha) = \\alpha,\\; s(i) = -i",
    automorphisms: [
      {
        id: "e",
        symbolTex: "e",
        actionTex: "\\alpha \\mapsto \\alpha,\\; i \\mapsto i",
        order: 1,
      },
      {
        id: "r",
        symbolTex: "r",
        actionTex: "\\alpha \\mapsto i\\alpha,\\; i \\mapsto i",
        order: 4,
      },
      {
        id: "r2",
        symbolTex: "r^2",
        actionTex: "\\alpha \\mapsto -\\alpha,\\; i \\mapsto i",
        order: 2,
      },
      {
        id: "r3",
        symbolTex: "r^3",
        actionTex: "\\alpha \\mapsto -i\\alpha,\\; i \\mapsto i",
        order: 4,
      },
      {
        id: "s",
        symbolTex: "s",
        actionTex: "\\alpha \\mapsto \\alpha,\\; i \\mapsto -i",
        order: 2,
      },
      {
        id: "rs",
        symbolTex: "rs",
        actionTex: "\\alpha \\mapsto i\\alpha,\\; i \\mapsto -i",
        order: 2,
      },
      {
        id: "r2s",
        symbolTex: "r^2 s",
        actionTex: "\\alpha \\mapsto -\\alpha,\\; i \\mapsto -i",
        order: 2,
      },
      {
        id: "r3s",
        symbolTex: "r^3 s",
        actionTex: "\\alpha \\mapsto -i\\alpha,\\; i \\mapsto -i",
        order: 2,
      },
    ],
    nodes: [
      {
        id: "G",
        subgroupTex: "D_4 = \\langle r, s \\rangle",
        elementsTex: "\\{e, r, r^2, r^3, s, rs, r^2s, r^3s\\}",
        groupOrder: 8,
        indexInG: 1,
        isNormal: true,
        quotientTex: "\\{e\\}",
        fixedFieldTex: "\\mathbb{Q}",
        degreeOverBase: 1,
        degreeUnderTop: 8,
        subgroupParents: [],
        tier: 0,
        note: "完整 8 阶二面体群，固定基域 Q（记 α = ∜2）。",
      },
      {
        id: "R",
        subgroupTex: "\\langle r \\rangle \\cong C_4",
        elementsTex: "\\{e, r, r^2, r^3\\}",
        groupOrder: 4,
        indexInG: 2,
        isNormal: true,
        quotientTex: "D_4 / \\langle r \\rangle \\cong C_2",
        fixedFieldTex: "\\mathbb{Q}(i)",
        degreeOverBase: 2,
        degreeUnderTop: 4,
        subgroupParents: ["G"],
        tier: 1,
        note: "指数 2 必正规：固定域 Q(i) 是 2 次伽罗瓦扩张。",
      },
      {
        id: "V1",
        subgroupTex: "\\langle r^2, s \\rangle \\cong V_4",
        elementsTex: "\\{e, r^2, s, r^2 s\\}",
        groupOrder: 4,
        indexInG: 2,
        isNormal: true,
        quotientTex: "D_4 / \\langle r^2, s \\rangle \\cong C_2",
        fixedFieldTex: "\\mathbb{Q}(\\sqrt{2})",
        degreeOverBase: 2,
        degreeUnderTop: 4,
        subgroupParents: ["G"],
        tier: 1,
        note: "r^2(α^2) = (-α)^2 = α^2 且 s(α^2) = α^2，故固定域是 Q(√2)（2 次正规扩张）。",
      },
      {
        id: "V2",
        subgroupTex: "\\langle r^2, rs \\rangle \\cong V_4",
        elementsTex: "\\{e, r^2, rs, r^3 s\\}",
        groupOrder: 4,
        indexInG: 2,
        isNormal: true,
        quotientTex: "D_4 / \\langle r^2, rs \\rangle \\cong C_2",
        fixedFieldTex: "\\mathbb{Q}(i\\sqrt{2})",
        degreeOverBase: 2,
        degreeUnderTop: 4,
        subgroupParents: ["G"],
        tier: 1,
        note: "检验：rs(iα^2) = r(-iα^2) = (-i)(iα)^2 = iα^2，固定域为 Q(i√2)（2 次正规扩张）。",
      },
      {
        id: "Z",
        subgroupTex: "Z(D_4) = \\langle r^2 \\rangle",
        elementsTex: "\\{e, r^2\\}",
        groupOrder: 2,
        indexInG: 4,
        isNormal: true,
        quotientTex: "D_4 / Z(D_4) \\cong V_4",
        fixedFieldTex: "\\mathbb{Q}(\\sqrt{2}, i)",
        degreeOverBase: 4,
        degreeUnderTop: 2,
        subgroupParents: ["R", "V1", "V2"],
        tier: 2,
        note: "D_4 的中心是唯一的 2 阶正规子群，固定域 Q(√2, i) 恰好是 3 个二次子域的复合域，且 Gal(Q(√2,i)/Q) ≅ V_4。",
      },
      {
        id: "Hs",
        subgroupTex: "\\langle s \\rangle",
        elementsTex: "\\{e, s\\}",
        groupOrder: 2,
        indexInG: 4,
        isNormal: false,
        quotientTex: null,
        fixedFieldTex: "\\mathbb{Q}(\\sqrt[4]{2})",
        degreeOverBase: 4,
        degreeUnderTop: 2,
        subgroupParents: ["V1"],
        tier: 2,
        note: "在 V_1 中正规但在 D_4 中不正规（体现正规性不传递！）：对应 Q(∜2)/Q(√2) 正规、Q(√2)/Q 正规，但 Q(∜2)/Q 非正规。",
      },
      {
        id: "Hr2s",
        subgroupTex: "\\langle r^2 s \\rangle",
        elementsTex: "\\{e, r^2 s\\}",
        groupOrder: 2,
        indexInG: 4,
        isNormal: false,
        quotientTex: null,
        fixedFieldTex: "\\mathbb{Q}(i\\sqrt[4]{2})",
        degreeOverBase: 4,
        degreeUnderTop: 2,
        subgroupParents: ["V1"],
        tier: 2,
        note: "验证：r^2 s(iα) = r^2(-iα) = (-i)(-α) = iα；与 ⟨s⟩ 在 D_4 中共轭（非正规）。",
      },
      {
        id: "Hrs",
        subgroupTex: "\\langle rs \\rangle",
        elementsTex: "\\{e, rs\\}",
        groupOrder: 2,
        indexInG: 4,
        isNormal: false,
        quotientTex: null,
        fixedFieldTex: "\\mathbb{Q}((1+i)\\sqrt[4]{2})",
        degreeOverBase: 4,
        degreeUnderTop: 2,
        subgroupParents: ["V2"],
        tier: 2,
        note: "验证：rs((1+i)α) = r((1-i)α) = (1-i)(iα) = (1+i)α；非正规子群。",
      },
      {
        id: "Hr3s",
        subgroupTex: "\\langle r^3 s \\rangle",
        elementsTex: "\\{e, r^3 s\\}",
        groupOrder: 2,
        indexInG: 4,
        isNormal: false,
        quotientTex: null,
        fixedFieldTex: "\\mathbb{Q}((1-i)\\sqrt[4]{2})",
        degreeOverBase: 4,
        degreeUnderTop: 2,
        subgroupParents: ["V2"],
        tier: 2,
        note: "验证：r^3 s((1-i)α) = r^3((1+i)α) = (1+i)(-iα) = (1-i)α；与 ⟨rs⟩ 共轭（非正规）。",
      },
      {
        id: "E",
        subgroupTex: "\\{e\\}",
        elementsTex: "\\{e\\}",
        groupOrder: 1,
        indexInG: 8,
        isNormal: true,
        quotientTex: "D_4",
        fixedFieldTex: "\\mathbb{Q}(\\sqrt[4]{2}, i)",
        degreeOverBase: 8,
        degreeUnderTop: 1,
        subgroupParents: ["Z", "Hs", "Hr2s", "Hrs", "Hr3s"],
        tier: 3,
        note: "平凡子群对应整个 8 次分裂域 E = Q(∜2, i)；因为伽罗瓦群 D_4 是有限 2-群（|D_4| = 2^3），对应存在逐层次数为 2 的扩张塔 Q ⊂ Q(√2) ⊂ Q(∜2) ⊂ Q(∜2, i)，前两步在实域内连续开平方即得可尺规作图的 ∜2。",
      },
    ],
  },
];

/** Return all ancestor IDs (larger subgroups, i.e., smaller subfields) of `nodeId`. */
export function getSubgroupAncestors(nodes: GaloisSubgroupNode[], nodeId: string): Set<string> {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const visited = new Set<string>();
  const stack = [...(byId.get(nodeId)?.subgroupParents ?? [])];
  while (stack.length > 0) {
    const cur = stack.pop();
    if (!cur || visited.has(cur)) continue;
    visited.add(cur);
    for (const p of byId.get(cur)?.subgroupParents ?? []) {
      stack.push(p);
    }
  }
  return visited;
}

/** Return all descendant IDs (smaller subgroups, i.e., larger subfields) of `nodeId`. */
export function getSubgroupDescendants(nodes: GaloisSubgroupNode[], nodeId: string): Set<string> {
  const children = new Map<string, string[]>();
  for (const n of nodes) {
    for (const p of n.subgroupParents) {
      const list = children.get(p) ?? [];
      list.push(n.id);
      children.set(p, list);
    }
  }
  const visited = new Set<string>();
  const stack = [...(children.get(nodeId) ?? [])];
  while (stack.length > 0) {
    const cur = stack.pop();
    if (!cur || visited.has(cur)) continue;
    visited.add(cur);
    for (const c of children.get(cur) ?? []) {
      stack.push(c);
    }
  }
  return visited;
}
