import { useMemo, useState, type ReactNode } from "react";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import "./SetTheoryLabs.scss";

type TabMode = "poset" | "equiv";
type PosetKey = "div2346" | "div12" | "proper-subsets";
type EquivRuleKey = "add-one" | "half-floor" | "square";

interface PosetNodeSpec {
  id: string;
  label: string;
  tex: string;
  x: number;
  y: number;
}

interface PosetSpec {
  ariaName: string;
  name: ReactNode;
  relationDesc: ReactNode;
  nodes: PosetNodeSpec[];
  coverEdges: Array<[string, string]>; // [lower, upper]
  leq: (a: string, b: string) => boolean;
}

const SUBSET_BITS: Record<string, number> = {
  "∅": 0b000,
  "{1}": 0b001,
  "{2}": 0b010,
  "{3}": 0b100,
  "{1,2}": 0b011,
  "{1,3}": 0b101,
  "{2,3}": 0b110,
};

const POSETS: Record<PosetKey, PosetSpec> = {
  div2346: {
    ariaName: "{2, 3, 4, 6} 整除偏序",
    name: (
      <>
        <MathTex tex="\{2, 3, 4, 6\}" /> 整除偏序（双极大元、无最大元）
      </>
    ),
    relationDesc: (
      <>
        <MathTex tex="a \preceq b \iff a \mid b" />
        （整除关系）
      </>
    ),
    nodes: [
      { id: "2", label: "2", tex: "2", x: 115, y: 185 },
      { id: "3", label: "3", tex: "3", x: 265, y: 185 },
      { id: "4", label: "4", tex: "4", x: 115, y: 72 },
      { id: "6", label: "6", tex: "6", x: 265, y: 72 },
    ],
    coverEdges: [
      ["2", "4"],
      ["2", "6"],
      ["3", "6"],
    ],
    leq: (a, b) => Number(b) % Number(a) === 0,
  },
  div12: {
    ariaName: "D_12 整除格",
    name: (
      <>
        <MathTex tex="D_{12} = \{1, 2, 3, 4, 6, 12\}" /> 整除格（有唯一最大/最小元）
      </>
    ),
    relationDesc: (
      <>
        <MathTex tex="a \preceq b \iff a \mid b" />
        （整除关系，构成完整格）
      </>
    ),
    nodes: [
      { id: "1", label: "1", tex: "1", x: 190, y: 230 },
      { id: "2", label: "2", tex: "2", x: 120, y: 162 },
      { id: "3", label: "3", tex: "3", x: 260, y: 162 },
      { id: "4", label: "4", tex: "4", x: 120, y: 94 },
      { id: "6", label: "6", tex: "6", x: 260, y: 94 },
      { id: "12", label: "12", tex: "12", x: 190, y: 34 },
    ],
    coverEdges: [
      ["1", "2"],
      ["1", "3"],
      ["2", "4"],
      ["2", "6"],
      ["3", "6"],
      ["4", "12"],
      ["6", "12"],
    ],
    leq: (a, b) => Number(b) % Number(a) === 0,
  },
  "proper-subsets": {
    ariaName: "P({1,2,3}) 真子集包含偏序",
    name: (
      <>
        <MathTex tex="\mathcal{P}(\{1,2,3\}) \setminus \{\text{全集}\}" /> 真子集包含偏序（3
        个极大元）
      </>
    ),
    relationDesc: (
      <>
        <MathTex tex="A \preceq B \iff A \subseteq B" />
        （直接类比环论中的极大理想）
      </>
    ),
    nodes: [
      { id: "∅", label: "∅", tex: "\\emptyset", x: 190, y: 230 },
      { id: "{1}", label: "{1}", tex: "\\{1\\}", x: 80, y: 148 },
      { id: "{2}", label: "{2}", tex: "\\{2\\}", x: 190, y: 148 },
      { id: "{3}", label: "{3}", tex: "\\{3\\}", x: 300, y: 148 },
      { id: "{1,2}", label: "{1,2}", tex: "\\{1,2\\}", x: 80, y: 58 },
      { id: "{1,3}", label: "{1,3}", tex: "\\{1,3\\}", x: 190, y: 58 },
      { id: "{2,3}", label: "{2,3}", tex: "\\{2,3\\}", x: 300, y: 58 },
    ],
    coverEdges: [
      ["∅", "{1}"],
      ["∅", "{2}"],
      ["∅", "{3}"],
      ["{1}", "{1,2}"],
      ["{1}", "{1,3}"],
      ["{2}", "{1,2}"],
      ["{2}", "{2,3}"],
      ["{3}", "{1,3}"],
      ["{3}", "{2,3}"],
    ],
    leq: (a, b) => (SUBSET_BITS[a] & SUBSET_BITS[b]) === SUBSET_BITS[a],
  },
};

interface EquivRule {
  name: ReactNode;
  formulaTex: string;
  generalProof: ReactNode;
  fn: (rep: number) => number;
}

const EQUIV_RULES: Record<EquivRuleKey, EquivRule> = {
  "add-one": {
    name: (
      <>
        合法：
        <MathTex tex="f([a]_6) = [a + 1]_6" />
      </>
    ),
    formulaTex: "\\mathrm{rep} \\mapsto (\\mathrm{rep} + 1) \\bmod 6",
    generalProof: (
      <>
        一般论证：设任意同余代表元 <MathTex tex="a' = a + 6k" />（
        <MathTex tex="k \in \mathbb{Z}" />
        ），则 <MathTex tex="(a' + 1) - (a + 1) = 6k" /> 恒被 6 整除，故 <MathTex tex="f" />{" "}
        对全体整数代表元良定义。
      </>
    ),
    fn: (rep) => (((rep + 1) % 6) + 6) % 6,
  },
  square: {
    name: (
      <>
        合法：
        <MathTex tex="f([a]_6) = [a^2]_6" />
      </>
    ),
    formulaTex: "\\mathrm{rep} \\mapsto (\\mathrm{rep}^2) \\bmod 6",
    generalProof: (
      <>
        一般论证：设任意同余代表元 <MathTex tex="a' = a + 6k" />（
        <MathTex tex="k \in \mathbb{Z}" />
        ），则 <MathTex tex="(a')^2 - a^2 = 12ak + 36k^2 = 6(2ak + 6k^2)" /> 恒被 6 整除，故{" "}
        <MathTex tex="f" /> 对全体整数代表元良定义。
      </>
    ),
    fn: (rep) => (((rep * rep) % 6) + 6) % 6,
  },
  "half-floor": {
    name: (
      <>
        非法反例：
        <MathTex tex="h([a]_6) = [\lfloor a/2 \rfloor]_6" />
      </>
    ),
    formulaTex: "\\mathrm{rep} \\mapsto \\lfloor \\mathrm{rep} / 2 \\rfloor \\bmod 6",
    generalProof: (
      <>
        反例否决：同一等价类 <MathTex tex="[2]_6" /> 中的两个代表元 <MathTex tex="2" /> 与{" "}
        <MathTex tex="8" /> 分别映到 <MathTex tex="[1]_6" /> 与 <MathTex tex="[4]_6 \neq [1]_6" />
        ，商集上不存在该函数。
      </>
    ),
    fn: (rep) => ((Math.floor(rep / 2) % 6) + 6) % 6,
  },
};

// Dual-mode SVG lab: Poset Hasse diagrams (maximal vs greatest) and Quotient well-definedness checker on Z_6.
export function RelationPosetLab() {
  const [tab, setTab] = useState<TabMode>("poset");
  const [posetKey, setPosetKey] = useState<PosetKey>("div2346");
  const [selectedNode, setSelectedNode] = useState<string>("4");
  const [ruleKey, setRuleKey] = useState<EquivRuleKey>("half-floor");

  const poset = POSETS[posetKey];

  const handlePosetChange = (key: PosetKey) => {
    setPosetKey(key);
    setSelectedNode(POSETS[key].nodes[POSETS[key].nodes.length - 1].id);
  };

  const posetInfo = useMemo(() => {
    const ids = poset.nodes.map((n) => n.id);
    const maximals = ids.filter((m) => ids.every((x) => !poset.leq(m, x) || x === m));
    const minimals = ids.filter((m) => ids.every((x) => !poset.leq(x, m) || x === m));
    const greatest = ids.find((g) => ids.every((x) => poset.leq(x, g))) ?? null;
    const least = ids.find((l) => ids.every((x) => poset.leq(l, x))) ?? null;

    const upper = new Set(ids.filter((x) => x !== selectedNode && poset.leq(selectedNode, x)));
    const lower = new Set(ids.filter((x) => x !== selectedNode && poset.leq(x, selectedNode)));
    const incomparable = new Set(
      ids.filter((x) => x !== selectedNode && !upper.has(x) && !lower.has(x))
    );

    return { maximals, minimals, greatest, least, upper, lower, incomparable };
  }, [poset, selectedNode]);

  const equivAnalysis = useMemo(() => {
    const rule = EQUIV_RULES[ruleKey];
    const buckets = Array.from({ length: 6 }, (_, cls) => {
      const reps = [cls, cls + 6, cls + 12];
      const outputs = reps.map((r) => ({ rep: r, out: rule.fn(r) }));
      const distinct = new Set(outputs.map((o) => o.out));
      return {
        cls,
        outputs,
        isConsistent: distinct.size === 1,
      };
    });
    const allConsistent = buckets.every((b) => b.isConsistent);
    return { rule, buckets, allConsistent };
  }, [ruleKey]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, PosetNodeSpec>();
    for (const n of poset.nodes) map.set(n.id, n);
    return map;
  }, [poset]);

  const toSetTex = (ids: string[]) =>
    ids.length === 0
      ? "\\emptyset"
      : `\\{${ids.map((id) => nodeMap.get(id)?.tex ?? id).join(", ")}\\}`;
  const selectedTex = nodeMap.get(selectedNode)?.tex ?? selectedNode;

  return (
    <LabBox tag="交互图示" title="偏序哈斯图（极大元 vs 最大元）与商集良定义检验">
      <div className="lab-controls lab-controls--tight">
        <button
          type="button"
          className={`btn btn-sm ${tab === "poset" ? "active" : ""}`}
          onClick={() => setTab("poset")}
        >
          偏序集哈斯图（极大元 / 最大元）
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === "equiv" ? "active" : ""}`}
          onClick={() => setTab("equiv")}
        >
          等价类分桶与商集良定义检验（
          <MathTex tex="\mathbb{Z}_6" />）
        </button>
      </div>

      {tab === "poset" ? (
        <>
          <div className="lab-controls">
            {(Object.keys(POSETS) as PosetKey[]).map((key) => (
              <button
                key={key}
                type="button"
                className={`btn btn-sm ${posetKey === key ? "active" : ""}`}
                onClick={() => handlePosetChange(key)}
              >
                {POSETS[key].name}
              </button>
            ))}
          </div>

          <div className="setlab-grid">
            <div className="setlab-svg-wrap">
              <svg
                className="setlab-svg"
                viewBox="0 0 380 264"
                role="group"
                aria-label={`${poset.ariaName} 哈斯图`}
              >
                {poset.coverEdges.map(([lo, hi]) => {
                  const a = nodeMap.get(lo);
                  const b = nodeMap.get(hi);
                  if (!a || !b) return null;
                  const onChain =
                    (lo === selectedNode && posetInfo.upper.has(hi)) ||
                    (hi === selectedNode && posetInfo.lower.has(lo)) ||
                    (posetInfo.upper.has(lo) && posetInfo.upper.has(hi)) ||
                    (posetInfo.lower.has(lo) && posetInfo.lower.has(hi));
                  return (
                    <line
                      key={`${lo}-${hi}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      className={`poset-edge ${onChain ? "poset-edge--chain" : ""}`}
                    />
                  );
                })}

                {poset.nodes.map((node) => {
                  const isMaximal = posetInfo.maximals.includes(node.id);
                  let cls = "poset-node";
                  if (node.id === selectedNode) cls += " poset-node--selected";
                  else if (posetInfo.upper.has(node.id)) cls += " poset-node--upper";
                  else if (posetInfo.lower.has(node.id)) cls += " poset-node--lower";
                  else if (posetInfo.incomparable.has(node.id)) cls += " poset-node--incomp";

                  return (
                    <g
                      key={node.id}
                      className={cls}
                      onClick={() => setSelectedNode(node.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedNode(node.id);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-pressed={node.id === selectedNode}
                      aria-label={`检查偏序元素 ${node.label}`}
                    >
                      <circle cx={node.x} cy={node.y} r="22" />
                      <text x={node.x} y={node.y + 4} textAnchor="middle">
                        {node.label}
                      </text>
                      {isMaximal && (
                        <text
                          x={node.x}
                          y={node.y - 27}
                          textAnchor="middle"
                          className="poset-tag-text"
                        >
                          极大元
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
              <div className="setlab-legend">
                <span>
                  点击图中任意节点：蓝色=严格大于它，绿色=严格小于它，虚线琥珀色=与它不可比。
                </span>
              </div>
            </div>

            <div className="setlab-panel">
              <div className="setlab-status-row">
                <span className="setlab-pill setlab-pill--info">
                  极大元：
                  <MathTex tex={toSetTex(posetInfo.maximals)} />
                </span>
                <span
                  className={`setlab-pill ${posetInfo.greatest ? "setlab-pill--ok" : "setlab-pill--amber"}`}
                >
                  最大元：
                  {posetInfo.greatest ? (
                    <MathTex tex={nodeMap.get(posetInfo.greatest)?.tex ?? posetInfo.greatest} />
                  ) : (
                    "不存在"
                  )}
                </span>
                <span
                  className={`setlab-pill ${posetInfo.least ? "setlab-pill--ok" : "setlab-pill--amber"}`}
                >
                  最小元：
                  {posetInfo.least ? (
                    <MathTex tex={nodeMap.get(posetInfo.least)?.tex ?? posetInfo.least} />
                  ) : (
                    "不存在"
                  )}
                </span>
              </div>

              <div className="lab-output">
                <div className="lab-comment">{poset.relationDesc}</div>
                <div>
                  <strong>当前选中元素：</strong>
                  <MathTex tex={selectedTex} />
                </div>
                <div className="lab-item-gap">
                  严格上界（
                  <MathTex tex={`${selectedTex} \\prec x`} />
                  ）：
                  {posetInfo.upper.size === 0 ? (
                    <>
                      <MathTex tex="\emptyset" />
                      （上方无更严格元素 → 它是极大元！）
                    </>
                  ) : (
                    <MathTex tex={toSetTex([...posetInfo.upper])} />
                  )}
                </div>
                <div>
                  严格下界（
                  <MathTex tex={`x \\prec ${selectedTex}`} />
                  ）：
                  {posetInfo.lower.size === 0 ? (
                    <>
                      <MathTex tex="\emptyset" />
                      （它是极小元）
                    </>
                  ) : (
                    <MathTex tex={toSetTex([...posetInfo.lower])} />
                  )}
                </div>
                <div>
                  与当前元素不可比的元素：
                  {posetInfo.incomparable.size === 0 ? (
                    <>
                      <MathTex tex="\emptyset" />
                      （与全体元素皆可比）
                    </>
                  ) : (
                    <MathTex tex={toSetTex([...posetInfo.incomparable])} />
                  )}
                </div>
                <div className="lab-note">
                  {posetInfo.greatest ? (
                    <>
                      存在唯一最大元{" "}
                      <MathTex tex={nodeMap.get(posetInfo.greatest)?.tex ?? posetInfo.greatest} />
                      ，因此它同时是唯一的极大元。
                    </>
                  ) : (
                    `共有 ${posetInfo.maximals.length} 个极大元且彼此不可比，故整个偏序集不存在最大元！`
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="lab-controls">
            {(Object.keys(EQUIV_RULES) as EquivRuleKey[]).map((key) => (
              <button
                key={key}
                type="button"
                className={`btn btn-sm ${ruleKey === key ? "active" : ""}`}
                onClick={() => setRuleKey(key)}
              >
                {EQUIV_RULES[key].name}
              </button>
            ))}
          </div>

          <div className="equiv-bucket-grid">
            {equivAnalysis.buckets.map((bucket) => (
              <div
                key={bucket.cls}
                className={`equiv-bucket ${bucket.isConsistent ? "equiv-bucket--ok" : "equiv-bucket--conflict"}`}
              >
                <div className="equiv-bucket-head">
                  等价类 <MathTex tex={`[${bucket.cls}]_6`} />{" "}
                  {bucket.isConsistent ? "✓" : "✗ 冲突"}
                </div>
                <div className="equiv-bucket-items">
                  {bucket.outputs.map((item) => (
                    <span
                      key={item.rep}
                      className={`equiv-item-chip ${bucket.isConsistent ? "" : "equiv-item-chip--bad"}`}
                    >
                      <MathTex tex={`${item.rep} \\mapsto [${item.out}]_6`} />
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="lab-output lab-output--spaced">
            <div>
              <strong>测试公式：</strong>
              <MathTex tex={equivAnalysis.rule.formulaTex} />
              （对每个同余类 <MathTex tex="[r]_6" /> 抽取三个不同代表元{" "}
              <MathTex tex="r,\; r+6,\; r+12" /> 代入检验）
            </div>
            <div
              className={`lab-note ${equivAnalysis.allConsistent ? "lab-note--success" : "lab-note--danger"}`}
            >
              {equivAnalysis.allConsistent ? "所选代表元检验一致！" : "良定义失败！"}
              {equivAnalysis.rule.generalProof}
            </div>
          </div>
        </>
      )}
    </LabBox>
  );
}
