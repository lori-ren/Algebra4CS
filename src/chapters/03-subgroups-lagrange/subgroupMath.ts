// Math helpers for Chapter 03 labs: cyclic groups Z_n, divisor Hasse diagrams, and cosets in Z_12, D_3, D_4.

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

export function getDivisors(n: number): number[] {
  const divs: number[] = [];
  for (let d = 1; d * d <= n; d++) {
    if (n % d === 0) {
      divs.push(d);
      if (d * d !== n) divs.push(n / d);
    }
  }
  return divs.sort((a, b) => a - b);
}

export function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) {
    if (n % i === 0) return false;
  }
  return true;
}

export interface CyclicSubgroupInfo {
  order: number;
  generator: number; // Canonical minimal non-negative generator (n / order) mod n
  elements: number[];
}

export function getCyclicSubgroupByOrder(n: number, order: number): CyclicSubgroupInfo {
  const step = n / order;
  const elements: number[] = [];
  for (let k = 0; k < order; k++) {
    elements.push((k * step) % n);
  }
  return {
    order,
    generator: step % n,
    elements,
  };
}

export function getGeneratedSequence(n: number, g: number): number[] {
  const norm = ((g % n) + n) % n;
  const seq: number[] = [0];
  let cur = norm;
  while (cur !== 0) {
    seq.push(cur);
    cur = (cur + norm) % n;
  }
  return seq;
}

export function getCyclicGenerators(n: number): number[] {
  const gens: number[] = [];
  for (let g = 0; g < n; g++) {
    if (gcd(g, n) === 1) gens.push(g);
  }
  return gens;
}

export interface HasseEdge {
  parentOrder: number; // Larger subgroup order (multiple of childOrder)
  childOrder: number;
}

// In C_n, <d_parent> covers <d_child> in the subgroup lattice iff parentOrder / childOrder is prime.
export function getSubgroupLatticeEdges(divisors: number[]): HasseEdge[] {
  const edges: HasseEdge[] = [];
  for (const childOrder of divisors) {
    for (const parentOrder of divisors) {
      if (parentOrder > childOrder && parentOrder % childOrder === 0) {
        if (isPrime(parentOrder / childOrder)) {
          edges.push({ parentOrder, childOrder });
        }
      }
    }
  }
  return edges;
}

// Finite group model for the coset partition explorer
export interface SubgroupOption {
  id: string;
  label: string;
  elements: string[];
  note: string;
}

export interface FiniteGroupSpec {
  id: "Z12" | "D3" | "D4";
  name: string;
  order: number;
  isAbelian: boolean;
  elements: string[];
  mul: (a: string, b: string) => string;
  subgroups: SubgroupOption[];
}

// Dihedral group D_n helper: elements encoded as "e", "r", "r2", ..., "s", "sr", "sr2", ...
function makeDihedralMul(n: number) {
  const parse = (el: string): { flip: 0 | 1; rot: number } => {
    if (el === "e") return { flip: 0, rot: 0 };
    if (el === "s") return { flip: 1, rot: 0 };
    if (el.startsWith("sr")) {
      const pow = el.length === 2 ? 1 : Number(el.slice(2));
      return { flip: 1, rot: pow % n };
    }
    if (el.startsWith("r")) {
      const pow = el.length === 1 ? 1 : Number(el.slice(1));
      return { flip: 0, rot: pow % n };
    }
    throw new Error(`Invalid dihedral element: ${el}`);
  };

  const format = (flip: 0 | 1, rot: number): string => {
    const k = ((rot % n) + n) % n;
    if (flip === 0) {
      if (k === 0) return "e";
      return k === 1 ? "r" : `r${k}`;
    }
    if (k === 0) return "s";
    return k === 1 ? "sr" : `sr${k}`;
  };

  // (s^a r^i)(s^b r^j): if b === 0 -> s^a r^(i+j); if b === 1 -> s^(a xor 1) r^(j - i)
  return (x: string, y: string): string => {
    const px = parse(x);
    const py = parse(y);
    if (py.flip === 0) {
      return format(px.flip, px.rot + py.rot);
    }
    const nextFlip: 0 | 1 = px.flip === 1 ? 0 : 1;
    return format(nextFlip, py.rot - px.rot);
  };
}

export const COSET_GROUPS: FiniteGroupSpec[] = [
  {
    id: "Z12",
    name: "ℤ₁₂（12 阶循环加法群）",
    order: 12,
    isAbelian: true,
    elements: Array.from({ length: 12 }, (_, i) => String(i)),
    mul: (a, b) => String((Number(a) + Number(b)) % 12),
    subgroups: [
      {
        id: "z12-4",
        label: "⟨3⟩ = {0, 3, 6, 9}（4 阶）",
        elements: ["0", "3", "6", "9"],
        note: "阿贝尔群中左右陪集必然重合，商集大小 [ℤ₁₂ : ⟨3⟩] = 3。",
      },
      {
        id: "z12-3",
        label: "⟨4⟩ = {0, 4, 8}（3 阶）",
        elements: ["0", "4", "8"],
        note: "将 ℤ₁₂ 均匀切分为 4 个长度为 3 的同余类。",
      },
      {
        id: "z12-6",
        label: "⟨2⟩ = {0, 2, 4, 6, 8, 10}（6 阶）",
        elements: ["0", "2", "4", "6", "8", "10"],
        note: "偶数子群，指数为 2（划分为偶数类与奇数类）。",
      },
    ],
  },
  {
    id: "D3",
    name: "D₃（6 阶正三角形对称群）",
    order: 6,
    isAbelian: false,
    elements: ["e", "r", "r2", "s", "sr", "sr2"],
    mul: makeDihedralMul(3),
    subgroups: [
      {
        id: "d3-rot",
        label: "⟨r⟩ = {e, r, r2}（3 阶旋转子群）",
        elements: ["e", "r", "r2"],
        note: "指数为 2 的子群：尽管 D₃ 非交换，左右陪集仍完全重合（正规子群）。",
      },
      {
        id: "d3-ref",
        label: "⟨s⟩ = {e, s}（2 阶翻转子群）",
        elements: ["e", "s"],
        note: "典型反例：r⟨s⟩ = {r, sr2} 而 ⟨s⟩r = {r, sr}，左右陪集划分不重合！",
      },
    ],
  },
  {
    id: "D4",
    name: "D₄（8 阶正方形对称群）",
    order: 8,
    isAbelian: false,
    elements: ["e", "r", "r2", "r3", "s", "sr", "sr2", "sr3"],
    mul: makeDihedralMul(4),
    subgroups: [
      {
        id: "d4-rot",
        label: "⟨r⟩ = {e, r, r2, r3}（4 阶旋转子群）",
        elements: ["e", "r", "r2", "r3"],
        note: "指数为 2，左右陪集完全重合。",
      },
      {
        id: "d4-center",
        label: "Z(D₄) = {e, r2}（2 阶中心）",
        elements: ["e", "r2"],
        note: "180° 旋转 r² 与所有元素交换，因此任意 g 都有 gH = Hg。",
      },
      {
        id: "d4-ref",
        label: "⟨s⟩ = {e, s}（2 阶反射子群）",
        elements: ["e", "s"],
        note: "非正规子群：r⟨s⟩ = {r, sr3} ≠ {r, sr} = ⟨s⟩r，左右陪集切分方式不同。",
      },
      {
        id: "d4-v4",
        label: "{e, r2, s, sr2}（4 阶子群 ≅ V₄）",
        elements: ["e", "r2", "s", "sr2"],
        note: "指数为 2 的非循环子群，左右陪集完全重合。",
      },
    ],
  },
];

export interface CosetBlock {
  reps: string[];
  members: string[];
  key: string;
}

export function computeCosets(
  group: FiniteGroupSpec,
  subgroup: string[],
  side: "left" | "right"
): CosetBlock[] {
  const orderMap = new Map(group.elements.map((el, idx) => [el, idx]));
  const byKey = new Map<string, CosetBlock>();

  for (const g of group.elements) {
    const raw = subgroup.map((h) => (side === "left" ? group.mul(g, h) : group.mul(h, g)));
    const unique = [...new Set(raw)].sort(
      (a, b) => (orderMap.get(a) ?? 0) - (orderMap.get(b) ?? 0)
    );
    const key = unique.join(",");
    const existing = byKey.get(key);
    if (existing) {
      existing.reps.push(g);
    } else {
      byKey.set(key, { reps: [g], members: unique, key });
    }
  }

  return [...byKey.values()];
}

export function partitionsMatch(left: CosetBlock[], right: CosetBlock[]): boolean {
  if (left.length !== right.length) return false;
  const leftKeys = new Set(left.map((b) => b.key));
  return right.every((b) => leftKeys.has(b.key));
}
