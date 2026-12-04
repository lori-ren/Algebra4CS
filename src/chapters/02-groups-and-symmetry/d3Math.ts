export type D3Key = "e" | "r" | "r2" | "s" | "sr" | "sr2";

export interface D3Element {
  key: D3Key;
  label: string;
  tex: string;
  from: [number, number, number];
  desc: string;
  order: number;
  inv: D3Key;
}

export const D3_ELEMENTS: D3Element[] = [
  {
    key: "e",
    label: "e",
    tex: "e",
    from: [0, 1, 2],
    desc: "恒等变换（原地不动）",
    order: 1,
    inv: "e",
  },
  { key: "r", label: "r", tex: "r", from: [2, 0, 1], desc: "顺时针旋转 120°", order: 3, inv: "r2" },
  {
    key: "r2",
    label: "r²",
    tex: "r^2",
    from: [1, 2, 0],
    desc: "顺时针旋转 240°",
    order: 3,
    inv: "r",
  },
  {
    key: "s",
    label: "s",
    tex: "s",
    from: [0, 2, 1],
    desc: "沿顶轴翻转 (右下↔左下)",
    order: 2,
    inv: "s",
  },
  {
    key: "sr",
    label: "sr",
    tex: "sr",
    from: [2, 1, 0],
    desc: "先转 120° 再翻（沿右底轴翻）",
    order: 2,
    inv: "sr",
  },
  {
    key: "sr2",
    label: "sr²",
    tex: "sr^2",
    from: [1, 0, 2],
    desc: "先转 240° 再翻（沿左底轴翻）",
    order: 2,
    inv: "sr2",
  },
];

export const D3_BY_KEY: Record<D3Key, D3Element> = Object.fromEntries(
  D3_ELEMENTS.map((el) => [el.key, el])
) as Record<D3Key, D3Element>;

export function mulD3(aKey: D3Key, bKey: D3Key): D3Key {
  const a = D3_BY_KEY[aKey].from;
  const b = D3_BY_KEY[bKey].from;
  const next: [number, number, number] = [b[a[0]], b[a[1]], b[a[2]]];
  const match = D3_ELEMENTS.find(
    (el) => el.from[0] === next[0] && el.from[1] === next[1] && el.from[2] === next[2]
  );
  return match ? match.key : "e";
}
