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

function computeLatticeState(extCase: GaloisExtensionCase, selectedId: string) {
  const selected = extCase.nodes.find((n) => n.id === selectedId) ?? extCase.nodes[0];
  const ancestors = getSubgroupAncestors(extCase.nodes, selected.id);
  const descendants = getSubgroupDescendants(extCase.nodes, selected.id);

  const maxTier = Math.max(...extCase.nodes.map((n) => n.tier));
  const subgroupTiers: GaloisSubgroupNode[][] = Array.from({ length: maxTier + 1 }, () => []);
  for (const n of extCase.nodes) {
    subgroupTiers[n.tier].push(n);
  }
  // Dual field lattice reverses the vertical hierarchy: top = E ({e}), bottom = Q (G).
  const fieldTiers = [...subgroupTiers].reverse();

  return { selected, ancestors, descendants, subgroupTiers, fieldTiers };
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
    // Select an illuminating middle node by default
    setSelectedId(nextCase.nodes[1]?.id ?? nextCase.nodes[0].id);
  };

  const nodeStateClass = (node: GaloisSubgroupNode) => {
    const base = node.isNormal ? "galois-node-btn--normal" : "galois-node-btn--nonnormal";
    if (node.id === state.selected.id) return `${base} galois-node-btn--selected`;
    if (state.ancestors.has(node.id)) return `${base} galois-node-btn--ancestor`;
    if (state.descendants.has(node.id)) return `${base} galois-node-btn--descendant`;
    return base;
  };

  return (
    <LabBox
      tag="交互实验"
      title="伽罗瓦基本定理双格对偶探索器（子群格 $\longleftrightarrow$ 中间域格）"
      note="点击任意子群或子域节点，同步高亮包含关系反转与正规性对应"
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
            <span>子群格（Subgroups of G）</span>
            <span className="galois-panel-sub">上大下小：G → &#123;e&#125;</span>
          </div>
          <div className="galois-tier-list">
            {state.subgroupTiers.map((tierNodes, tIdx) => (
              <div key={tIdx} className="galois-tier-row">
                {tierNodes.map((node) => (
                  <button
                    key={node.id}
                    type="button"
                    className={`galois-node-btn ${nodeStateClass(node)}`}
                    onClick={() => setSelectedId(node.id)}
                  >
                    <MathTex tex={node.subgroupTex} />
                    <span className="galois-node-meta">
                      |H| = {node.groupOrder}
                      {node.isNormal ? " · 正规" : " · 非正规"}
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="galois-lattice-panel">
          <div className="galois-panel-header">
            <span>中间域格（Intermediate Fields）</span>
            <span className="galois-panel-sub">上大下小：E → F（与左侧上下颠倒）</span>
          </div>
          <div className="galois-tier-list">
            {state.fieldTiers.map((tierNodes, tIdx) => (
              <div key={tIdx} className="galois-tier-row">
                {tierNodes.map((node) => (
                  <button
                    key={node.id}
                    type="button"
                    className={`galois-node-btn ${nodeStateClass(node)}`}
                    onClick={() => setSelectedId(node.id)}
                  >
                    <MathTex tex={node.fixedFieldTex} />
                    <span className="galois-node-meta">
                      [K:F] = {node.degreeOverBase} · [E:K] = {node.degreeUnderTop}
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </div>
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
