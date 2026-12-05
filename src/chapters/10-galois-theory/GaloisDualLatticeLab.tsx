import { useMemo, useState } from "react";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import {
  GALOIS_CASES,
  getSubgroupAncestors,
  getSubgroupDescendants,
  type GaloisExtensionCase,
  type GaloisSubgroupNode,
} from "./galoisLatticeData";
import "./GaloisLabs.scss";

interface PositionedNode {
  node: GaloisSubgroupNode;
  x: number;
  y: number;
}

const SVG_W = 540;
const NODE_W = 104;
const NODE_H = 44;

// Compact KaTeX labels tailored to fit cleanly inside Hasse nodes (full expressions appear in the detail card)
const COMPACT_SUBGROUP_TEX: Record<string, Record<string, string>> = {
  "x3-2": {
    G: "S_3",
    A3: "A_3",
  },
  "sqrt2-sqrt3": {
    G: "V_4",
  },
  "x4-2": {
    G: "D_4",
    R: "\\langle r \\rangle",
    V1: "\\langle r^2, s \\rangle",
    V2: "\\langle r^2, rs \\rangle",
    Z: "\\langle r^2 \\rangle",
  },
};

const COMPACT_FIELD_TEX: Record<string, Record<string, string>> = {
  "x3-2": {
    A3: "\\mathbb{Q}(\\omega)",
    E: "\\mathbb{Q}(\\sqrt[3]{2},\\omega)",
  },
  "sqrt2-sqrt3": {
    E: "\\mathbb{Q}(\\sqrt{2},\\sqrt{3})",
  },
  "x4-2": {
    Hrs: "\\mathbb{Q}((1+i)\\alpha)",
    Hr3s: "\\mathbb{Q}((1-i)\\alpha)",
    E: "\\mathbb{Q}(\\alpha, i)",
  },
};

// Human-readable Chinese accessible names for subgroups and fixed fields
const ACCESSIBLE_NAMES: Record<string, Record<string, { subgroup: string; field: string }>> = {
  "x3-2": {
    G: { subgroup: "全群 S3", field: "基域有理数域 Q" },
    A3: { subgroup: "交错子群 A3（由 r 生成）", field: "二次域 Q(ω)" },
    Hs: { subgroup: "由反射 s 生成的 2 阶子群", field: "实三次域 Q(2 的立方根)" },
    Hrs: { subgroup: "由反射 rs 生成的 2 阶子群", field: "共轭三次域 Q(ω² 乘 2 的立方根)" },
    Hr2s: { subgroup: "由反射 r²s 生成的 2 阶子群", field: "共轭三次域 Q(ω 乘 2 的立方根)" },
    E: { subgroup: "平凡子群 {e}", field: "全分裂域 Q(2 的立方根, ω)" },
  },
  "sqrt2-sqrt3": {
    G: { subgroup: "全群克莱因四元群 V4", field: "基域有理数域 Q" },
    Hsigma: { subgroup: "由 σ 生成的 2 阶子群", field: "二次域 Q(根号 3)" },
    Htau: { subgroup: "由 τ 生成的 2 阶子群", field: "二次域 Q(根号 2)" },
    Hst: { subgroup: "由 στ 生成的 2 阶子群", field: "二次域 Q(根号 6)" },
    E: { subgroup: "平凡子群 {e}", field: "全分裂域 Q(根号 2, 根号 3)" },
  },
  "x4-2": {
    G: { subgroup: "全群二面体群 D4", field: "基域有理数域 Q" },
    R: { subgroup: "由旋转 r 生成的 4 阶循环子群", field: "二次域 Q(i)" },
    V1: { subgroup: "由 r² 与 s 生成的 4 阶子群", field: "二次域 Q(根号 2)" },
    V2: { subgroup: "由 r² 与 rs 生成的 4 阶子群", field: "二次域 Q(i 乘根号 2)" },
    Z: { subgroup: "中心子群 Z(D4)（由 r² 生成）", field: "四次域 Q(根号 2, i)" },
    Hs: { subgroup: "由反射 s 生成的 2 阶子群", field: "实四次域 Q(2 的四次方根)" },
    Hr2s: { subgroup: "由反射 r²s 生成的 2 阶子群", field: "共轭四次域 Q(i 乘 2 的四次方根)" },
    Hrs: { subgroup: "由反射 rs 生成的 2 阶子群", field: "共轭四次域 Q((1+i) 乘 2 的四次方根)" },
    Hr3s: { subgroup: "由反射 r³s 生成的 2 阶子群", field: "共轭四次域 Q((1-i) 乘 2 的四次方根)" },
    E: { subgroup: "平凡子群 {e}", field: "全分裂域 Q(2 的四次方根, i)" },
  },
};

function layoutLattice(
  nodes: GaloisSubgroupNode[],
  reverseVertical: boolean
): { positions: Map<string, PositionedNode>; height: number } {
  const maxTier = Math.max(...nodes.map((n) => n.tier));
  const tiers: GaloisSubgroupNode[][] = Array.from({ length: maxTier + 1 }, () => []);
  for (const n of nodes) {
    tiers[n.tier].push(n);
  }
  const ordered = reverseVertical ? [...tiers].reverse() : tiers;
  const rowGap = 78;
  const topPad = 36;
  const height = topPad * 2 + maxTier * rowGap;
  const positions = new Map<string, PositionedNode>();

  ordered.forEach((rowNodes, rowIdx) => {
    const y = topPad + rowIdx * rowGap;
    const count = rowNodes.length;
    const padX = count >= 5 ? 54 : 74;
    const span = SVG_W - 2 * padX;
    rowNodes.forEach((node, idx) => {
      const x = count === 1 ? SVG_W / 2 : padX + (span * idx) / (count - 1);
      positions.set(node.id, { node, x, y });
    });
  });

  return { positions, height };
}

function computeLatticeState(extCase: GaloisExtensionCase, selectedId: string) {
  const selected = extCase.nodes.find((n) => n.id === selectedId) ?? extCase.nodes[0];
  const ancestors = getSubgroupAncestors(extCase.nodes, selected.id);
  const descendants = getSubgroupDescendants(extCase.nodes, selected.id);

  // Build Hasse edges (child -> parent in subgroup lattice)
  const edges: Array<{ from: string; to: string }> = [];
  for (const n of extCase.nodes) {
    for (const parentId of n.subgroupParents) {
      edges.push({ from: n.id, to: parentId });
    }
  }

  const subgroupLayout = layoutLattice(extCase.nodes, false);
  const fieldLayout = layoutLattice(extCase.nodes, true);

  return { selected, ancestors, descendants, edges, subgroupLayout, fieldLayout };
}

export function GaloisDualLatticeLab() {
  const [caseId, setCaseId] = useState<string>("x3-2");
  const [selectedId, setSelectedId] = useState<string>("A3");

  const extCase = useMemo(
    () => GALOIS_CASES.find((c) => c.id === caseId) ?? GALOIS_CASES[0],
    [caseId]
  );

  const state = useMemo(() => computeLatticeState(extCase, selectedId), [extCase, selectedId]);

  const handleCaseSwitch = (nextCase: GaloisExtensionCase) => {
    setCaseId(nextCase.id);
    setSelectedId(nextCase.nodes[1]?.id ?? nextCase.nodes[0].id);
  };

  const getRole = (id: string): "selected" | "ancestor" | "descendant" | "idle" => {
    if (id === state.selected.id) return "selected";
    if (state.ancestors.has(id)) return "ancestor";
    if (state.descendants.has(id)) return "descendant";
    return "idle";
  };

  const isEdgeHighlighted = (fromId: string, toId: string): "ancestor" | "descendant" | "idle" => {
    const sel = state.selected.id;
    const inAnc = (id: string) => id === sel || state.ancestors.has(id);
    const inDesc = (id: string) => id === sel || state.descendants.has(id);
    if (inAnc(fromId) && inAnc(toId)) return "ancestor";
    if (inDesc(fromId) && inDesc(toId)) return "descendant";
    return "idle";
  };

  const renderLatticeSvg = (mode: "subgroup" | "field") => {
    const layout = mode === "subgroup" ? state.subgroupLayout : state.fieldLayout;
    const isNarrow = extCase.nodes.length >= 9;
    const boxW = isNarrow ? 98 : NODE_W;
    const boxH = NODE_H;

    return (
      <svg
        className="galois-hasse-svg"
        viewBox={`0 0 ${SVG_W} ${layout.height}`}
        role="group"
        aria-label={mode === "subgroup" ? "子群格哈斯图" : "中间域格哈斯图"}
      >
        {/* Hasse edges */}
        {state.edges.map((e) => {
          const p1 = layout.positions.get(e.from);
          const p2 = layout.positions.get(e.to);
          if (!p1 || !p2) return null;
          const hl = isEdgeHighlighted(e.from, e.to);
          return (
            <line
              key={`${mode}-${e.from}-${e.to}`}
              className={`galois-edge galois-edge--${hl}`}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
            />
          );
        })}

        {/* Interactive nodes */}
        {extCase.nodes.map((node) => {
          const pos = layout.positions.get(node.id);
          if (!pos) return null;
          const role = getRole(node.id);
          const isSelected = role === "selected";
          const normCls = node.isNormal ? "galois-svg-box--normal" : "galois-svg-box--nonnormal";
          const displayTex =
            mode === "subgroup"
              ? (COMPACT_SUBGROUP_TEX[extCase.id]?.[node.id] ?? node.subgroupTex)
              : (COMPACT_FIELD_TEX[extCase.id]?.[node.id] ?? node.fixedFieldTex);
          const readable = ACCESSIBLE_NAMES[extCase.id]?.[node.id];
          const ariaLabel =
            mode === "subgroup"
              ? `选择${readable?.subgroup ?? node.id}（阶 ${node.groupOrder}，${node.isNormal ? "正规子群" : "非正规子群"}）`
              : `选择${readable?.field ?? node.id}（扩张次数 ${node.degreeOverBase}，${node.isNormal ? "伽罗瓦扩张" : "非正规扩张"}）`;
          return (
            <g
              key={`${mode}-${node.id}`}
              className="galois-svg-node"
              onClick={() => setSelectedId(node.id)}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              aria-label={ariaLabel}
              onKeyDown={(ev) => {
                if (ev.key === "Enter" || ev.key === " ") {
                  ev.preventDefault();
                  setSelectedId(node.id);
                }
              }}
            >
              <rect
                className="galois-svg-focus-ring"
                x={pos.x - boxW / 2 - 3}
                y={pos.y - boxH / 2 - 3}
                width={boxW + 6}
                height={boxH + 6}
                rx={9}
              />
              <rect
                className={`galois-svg-box galois-svg-box--${role} ${normCls}`}
                x={pos.x - boxW / 2}
                y={pos.y - boxH / 2}
                width={boxW}
                height={boxH}
                rx={7}
              />
              <foreignObject x={pos.x - boxW / 2} y={pos.y - boxH / 2} width={boxW} height={boxH}>
                <div className="galois-svg-node-inner">
                  <div className="galois-svg-node-tex">
                    <MathTex tex={displayTex} />
                  </div>
                  <div className="galois-svg-node-meta">
                    {mode === "subgroup"
                      ? `|H|=${node.groupOrder}`
                      : `[K:F]=${node.degreeOverBase}`}
                  </div>
                </div>
              </foreignObject>
            </g>
          );
        })}
      </svg>
    );
  };

  return (
    <LabBox
      tag="交互实验"
      title="伽罗瓦基本定理双格哈斯图探索器（子群格 $\longleftrightarrow$ 中间域格）"
      note="点击左侧子群格或右侧中间域格中的任意节点，同步点亮哈斯图包含链的上下反转与正规性对偶"
    >
      <div className="lab-controls lab-controls--tight">
        {GALOIS_CASES.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`btn btn-sm ${extCase.id === c.id ? "active" : ""}`}
            onClick={() => handleCaseSwitch(c)}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="galois-banner">
        <div>
          <strong>扩张：</strong>
          <MathTex tex={extCase.titleTex} />
          {" · "}
          <strong>分裂多项式：</strong>
          <MathTex tex={extCase.polyTex} />
          {" · "}
          <strong>伽罗瓦群：</strong>
          <MathTex tex={extCase.groupNameTex} />
        </div>
        <div className="lab-note">
          <strong>生成自同构作用：</strong>
          <MathTex tex={extCase.generatorsNoteTex} />
        </div>
      </div>

      <div className="galois-dual-grid">
        <div className="galois-lattice-panel">
          <div className="galois-panel-header">
            <span>子群格哈斯图（Subgroups of G）</span>
            <span className="galois-panel-sub">上大下小：G → &#123;e&#125;</span>
          </div>
          {renderLatticeSvg("subgroup")}
        </div>

        <div className="galois-lattice-panel">
          <div className="galois-panel-header">
            <span>中间域格哈斯图（Intermediate Fields）</span>
            <span className="galois-panel-sub">上大下小：E → F（与左侧严格反序）</span>
          </div>
          {renderLatticeSvg("field")}
        </div>
      </div>

      <div className="galois-legend">
        <span className="galois-swatch galois-swatch--selected">当前选中对 (H, E^H)</span>
        <span className="galois-swatch galois-swatch--larger-h">
          更大子群 H&apos; ⊃ H ↔ 更小子域 K&apos; ⊂ K
        </span>
        <span className="galois-swatch galois-swatch--smaller-h">
          更小子群 H&apos; ⊂ H ↔ 更大子域 K&apos; ⊃ K
        </span>
        <span className="galois-swatch galois-swatch--dashed">
          虚线边框：非正规子群 ↔ 非正规中间扩张
        </span>
      </div>

      <div className="galois-detail-card">
        <div>
          <strong>当前对偶对：</strong>
          <MathTex
            tex={`H = ${state.selected.subgroupTex} \\;\\longleftrightarrow\\; K = E^H = ${state.selected.fixedFieldTex}`}
          />{" "}
          <span
            className={`galois-pill ${state.selected.isNormal ? "galois-pill--ok" : "galois-pill--warn"}`}
          >
            {state.selected.isNormal ? "H ◁ G ⟺ K/F 为伽罗瓦扩张" : "H 不正规 ⟺ K/F 非正规扩张"}
          </span>
        </div>
        <div className="lab-item-gap">
          <strong>子群元素：</strong>
          <MathTex tex={state.selected.elementsTex} />
          {" · "}
          <strong>次数核对：</strong>
          <MathTex
            tex={`[E : K] = |H| = ${state.selected.degreeUnderTop}, \\quad [K : F] = [G : H] = ${state.selected.degreeOverBase}`}
          />
        </div>
        {state.selected.quotientTex && (
          <div className="lab-item-gap">
            <strong>商群与中间伽罗瓦群同构：</strong>
            <MathTex tex={`\\operatorname{Gal}(K/F) \\cong ${state.selected.quotientTex}`} />
          </div>
        )}
        <div className="lab-note">{state.selected.note}</div>
      </div>

      <div className="scroll-x">
        <table className="galois-auto-table">
          <thead>
            <tr>
              <th>自同构</th>
              <th>生成元作用</th>
              <th>元素阶</th>
              <th>是否属于当前子群 H</th>
            </tr>
          </thead>
          <tbody>
            {extCase.automorphisms.map((auto) => {
              const inH = isAutoInSubgroup(extCase.id, state.selected.id, auto.id);
              return (
                <tr key={auto.id}>
                  <td>
                    <MathTex tex={auto.symbolTex} />
                  </td>
                  <td>
                    <MathTex tex={auto.actionTex} />
                  </td>
                  <td>{auto.order}</td>
                  <td>
                    <span className={inH ? "badge-ok" : "lab-comment"}>
                      {inH ? "属于 H（逐点固定 K）" : "不在 H 中"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </LabBox>
  );
}

function isAutoInSubgroup(caseId: string, nodeId: string, autoId: string): boolean {
  if (autoId === "e" || nodeId === "G") return true;
  if (nodeId === "E") return false;
  const membership: Record<string, Record<string, string[]>> = {
    "x3-2": {
      A3: ["e", "r", "r2"],
      Hs: ["e", "s"],
      Hrs: ["e", "rs"],
      Hr2s: ["e", "r2s"],
    },
    "sqrt2-sqrt3": {
      Hsigma: ["e", "sigma"],
      Htau: ["e", "tau"],
      Hst: ["e", "st"],
    },
    "x4-2": {
      R: ["e", "r", "r2", "r3"],
      V1: ["e", "r2", "s", "r2s"],
      V2: ["e", "r2", "rs", "r3s"],
      Z: ["e", "r2"],
      Hs: ["e", "s"],
      Hr2s: ["e", "r2s"],
      Hrs: ["e", "rs"],
      Hr3s: ["e", "r3s"],
    },
  };
  return membership[caseId]?.[nodeId]?.includes(autoId) ?? false;
}
