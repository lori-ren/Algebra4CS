import { useMemo, useState } from "react";
import { CommDiagram, type DiagramEdge, type DiagramNode } from "@/components/CommDiagram";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import "./CategoryLabs.scss";

type LimitMode = "pullback" | "equalizer";

interface PullbackCase {
  id: string;
  label: string;
  desc: string;
  isPreimage?: boolean;
  leftName: string;
  rightName: string;
  baseName: string;
  leftRows: Array<{ id: string; key: string; payload: string }>;
  rightRows: Array<{ id: string; key: string; payload: string }>;
}

const PULLBACK_CASES: PullbackCase[] = [
  {
    id: "sql-join",
    label: "SQL 等值内连接（Users ⋈ Orders on dept）",
    desc: "在 FinSet 中，沿外键投影 f: Users → Dept 与 g: Orders → Dept 的拉回恰好是等值内连接 {(u, o) | f(u) = g(o)}",
    leftName: "Users (A)",
    rightName: "Orders (B)",
    baseName: "Dept (Z)",
    leftRows: [
      { id: "u1", key: "eng", payload: "Alice" },
      { id: "u2", key: "sec", payload: "Bob" },
      { id: "u3", key: "eng", payload: "Carol" },
    ],
    rightRows: [
      { id: "o1", key: "eng", payload: "#101" },
      { id: "o2", key: "ops", payload: "#102" },
      { id: "o3", key: "sec", payload: "#103" },
    ],
  },
  {
    id: "preimage",
    label: "原像（纤维积作为特殊拉回）",
    desc: "取单点子集包含映射 g: {y₀} ↪ Z（将 y₀ 映为自身）时，拉回 A ×_Z {y₀} 同构于函数 f 的原像 f⁻¹(y₀)",
    isPreimage: true,
    leftName: "X (A)",
    rightName: "{y₀} (B)",
    baseName: "Z",
    leftRows: [
      { id: "x1", key: "eng", payload: "x₁" },
      { id: "x2", key: "sec", payload: "x₂" },
      { id: "x3", key: "eng", payload: "x₃" },
      { id: "x4", key: "ops", payload: "x₄" },
    ],
    rightRows: [{ id: "pt", key: "eng", payload: "eng" }],
  },
];

const KEYS = ["eng", "sec", "ops"] as const;

const EQUALIZER_DOMAIN = ["0", "1", "2", "3", "4", "5"];

export function LimitPullbackLab() {
  const [mode, setMode] = useState<LimitMode>("pullback");

  // Pullback state
  const [caseIdx, setCaseIdx] = useState<number>(0);
  const baseCase = PULLBACK_CASES[caseIdx];
  const [leftKeys, setLeftKeys] = useState<string[]>(() => baseCase.leftRows.map((r) => r.key));
  const [rightKeys, setRightKeys] = useState<string[]>(() => baseCase.rightRows.map((r) => r.key));
  const [selectedPairIdx, setSelectedPairIdx] = useState<number>(0);

  // Equalizer state: f, g: Z_6 -> Z_6
  const [eqF, setEqF] = useState<number[]>([0, 2, 4, 0, 2, 4]); // 2x mod 6
  const [eqG, setEqG] = useState<number[]>([0, 5, 4, 3, 2, 1]); // -x mod 6

  const switchCase = (idx: number) => {
    setCaseIdx(idx);
    setLeftKeys(PULLBACK_CASES[idx].leftRows.map((r) => r.key));
    setRightKeys(PULLBACK_CASES[idx].rightRows.map((r) => r.key));
    setSelectedPairIdx(0);
  };

  const cycleLeftKey = (i: number) => {
    setLeftKeys((prev) =>
      prev.map((k, idx) =>
        idx === i ? KEYS[(KEYS.indexOf(k as (typeof KEYS)[number]) + 1) % KEYS.length] : k
      )
    );
  };

  const cycleRightKey = (i: number) => {
    setRightKeys((prev) =>
      prev.map((k, idx) =>
        idx === i ? KEYS[(KEYS.indexOf(k as (typeof KEYS)[number]) + 1) % KEYS.length] : k
      )
    );
  };

  const preimageKey = rightKeys[0] ?? "eng";
  const rightDisplayName = baseCase.isPreimage ? `{${preimageKey}} (B)` : baseCase.rightName;

  const pullbackPairs = useMemo(() => {
    const out: Array<{
      aId: string;
      aLabel: string;
      bId: string;
      bLabel: string;
      key: string;
    }> = [];
    baseCase.leftRows.forEach((lr, li) => {
      const lk = leftKeys[li] ?? lr.key;
      baseCase.rightRows.forEach((rr, ri) => {
        const rk = rightKeys[ri] ?? rr.key;
        if (lk === rk) {
          out.push({
            aId: lr.id,
            aLabel: `${lr.id}:${lr.payload}`,
            bId: baseCase.isPreimage ? rk : rr.id,
            bLabel: baseCase.isPreimage ? rk : `${rr.id}:${rr.payload}`,
            key: lk,
          });
        }
      });
    });
    return out;
  }, [baseCase, leftKeys, rightKeys]);

  const activePair =
    pullbackPairs.length > 0 ? pullbackPairs[selectedPairIdx % pullbackPairs.length] : null;

  const pullbackDiagram = useMemo((): { nodes: DiagramNode[]; edges: DiagramEdge[] } => {
    return {
      nodes: [
        {
          id: "PB",
          x: 135,
          y: 44,
          w: 162,
          h: 46,
          label: baseCase.isPreimage ? `$A \\times_Z \\{${preimageKey}\\}$` : "$A \\times_Z B$",
          sublabel: activePair
            ? `\`(${activePair.aId}, ${activePair.bId})\``
            : `共 ${pullbackPairs.length} 条记录`,
          tone: "accent",
        },
        {
          id: "B",
          x: 395,
          y: 44,
          w: 148,
          h: 46,
          label: rightDisplayName,
          sublabel: baseCase.isPreimage
            ? `单点 \`${preimageKey}\``
            : activePair
              ? `\`${activePair.bLabel}\``
              : `${baseCase.rightRows.length} 行`,
          tone: "green",
        },
        {
          id: "A",
          x: 135,
          y: 162,
          w: 148,
          h: 46,
          label: baseCase.leftName,
          sublabel: activePair ? `\`${activePair.aLabel}\`` : `${baseCase.leftRows.length} 行`,
          tone: "sky",
        },
        {
          id: "Z",
          x: 395,
          y: 162,
          w: 148,
          h: 46,
          label: baseCase.baseName,
          sublabel: activePair ? `公共键 \`${activePair.key}\`` : "键域 {eng, sec, ops}",
          tone: "amber",
        },
      ],
      edges: [
        {
          from: "PB",
          to: "B",
          label: "$p_2$",
          tone: "green",
          labelOffset: [0, -16],
          labelWidth: 44,
        },
        { from: "PB", to: "A", label: "$p_1$", tone: "sky", labelOffset: [-26, 0], labelWidth: 44 },
        { from: "A", to: "Z", label: "$f$", tone: "amber", labelOffset: [0, 16], labelWidth: 44 },
        {
          from: "B",
          to: "Z",
          label: baseCase.isPreimage ? "$g$（包含）" : "$g$",
          tone: "amber",
          labelOffset: [34, 0],
          labelWidth: 74,
        },
      ],
    };
  }, [activePair, pullbackPairs.length, baseCase, preimageKey, rightDisplayName]);

  const equalizerElems = useMemo(
    () =>
      EQUALIZER_DOMAIN.map((label, i) => ({
        i,
        label,
        fv: eqF[i],
        gv: eqG[i],
        inEq: eqF[i] === eqG[i],
      })),
    [eqF, eqG]
  );

  const eqMembers = equalizerElems.filter((e) => e.inEq);

  const eqDiagram = useMemo((): { nodes: DiagramNode[]; edges: DiagramEdge[] } => {
    const setStr =
      eqMembers.length === 0 ? "\\emptyset" : `\\{${eqMembers.map((m) => m.label).join(", ")}\\}`;
    return {
      nodes: [
        {
          id: "E",
          x: 92,
          y: 78,
          w: 132,
          h: 48,
          label: "$\\operatorname{Eq}(f, g)$",
          sublabel: `$${setStr}$`,
          tone: "accent",
        },
        {
          id: "A",
          x: 276,
          y: 78,
          w: 112,
          h: 48,
          label: "$A = \\mathbb{Z}_6$",
          sublabel: "6 个元素",
          tone: "sky",
        },
        {
          id: "B",
          x: 454,
          y: 78,
          w: 112,
          h: 48,
          label: "$B = \\mathbb{Z}_6$",
          sublabel: "核对 f(x)=g(x)",
          tone: "green",
        },
      ],
      edges: [
        {
          from: "E",
          to: "A",
          label: "$e$（包含）",
          tone: "accent",
          labelOffset: [0, -18],
          labelWidth: 78,
        },
        {
          from: "A",
          to: "B",
          label: "$f$",
          tone: "sky",
          curve: -26,
          labelOffset: [0, -14],
          labelWidth: 36,
        },
        {
          from: "A",
          to: "B",
          label: "$g$",
          tone: "green",
          curve: 26,
          labelOffset: [0, 14],
          labelWidth: 36,
        },
      ],
    };
  }, [eqMembers]);

  return (
    <LabBox
      tag="交互实验"
      title="一般极限实验室：等化子（方程解集）与拉回（纤维积 / SQL 内连接）"
      note="通过有限集合上的实时操作体验两类最常用的极限：修改键值观察拉回方块 $f \circ p_1 = g \circ p_2$ 如何精确生成 SQL 等值连接与原像，或调整平行映射 $f, g$ 实时筛选等化子 $\operatorname{Eq}(f, g)$"
    >
      <div className="lab-controls lab-controls--tight">
        <button
          type="button"
          className={`btn btn-sm ${mode === "pullback" ? "active" : ""}`}
          onClick={() => setMode("pullback")}
        >
          拉回 Pullback（纤维积 / SQL Join）
        </button>
        <button
          type="button"
          className={`btn btn-sm ${mode === "equalizer" ? "active" : ""}`}
          onClick={() => setMode("equalizer")}
        >
          等化子 Equalizer（方程解集 / 核）
        </button>
      </div>

      {mode === "pullback" && (
        <div className="cat-card">
          <div className="lab-controls lab-controls--tight">
            {PULLBACK_CASES.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                className={`btn btn-sm ${caseIdx === idx ? "active" : ""}`}
                onClick={() => switchCase(idx)}
              >
                {c.label}
              </button>
            ))}
          </div>
          <div className="lab-note">{baseCase.desc}</div>

          <CommDiagram
            width={520}
            height={208}
            ariaLabel="拉回交换方块 A x_Z B -> A, B -> Z"
            caption={
              baseCase.isPreimage
                ? `拉回对象 $A \\times_Z \\{${preimageKey}\\}$ 的元素为配对 $(x, ${preimageKey})$，经第一投影 $p_1$ 自然同构于原像 $f^{-1}(${preimageKey})$`
                : "拉回泛性质：任意满足 $f \\circ q_1 = g \\circ q_2$ 的锥 $(C, q_1, q_2)$ 唯一穿过 $A \\times_Z B$ 分解"
            }
            nodes={pullbackDiagram.nodes}
            edges={pullbackDiagram.edges}
          />

          <div className="cat-card-grid">
            <div className="cat-card">
              <div className="cat-card-title">
                左表映射 <MathTex tex="f : A \to Z" />
                （点击切换键值）
              </div>
              <div className="cat-mapper-row">
                {baseCase.leftRows.map((r, i) => (
                  <button
                    key={r.id}
                    type="button"
                    className="cat-mapper-chip"
                    onClick={() => cycleLeftKey(i)}
                  >
                    {r.id}({r.payload}) ↦ {leftKeys[i]}
                  </button>
                ))}
              </div>
            </div>
            <div className="cat-card">
              <div className="cat-card-title">
                {baseCase.isPreimage ? (
                  <>
                    选择目标单点子集 <MathTex tex="B = \{y_0\} \hookrightarrow Z" />
                  </>
                ) : (
                  <>
                    右表映射 <MathTex tex="g : B \to Z" />
                    （点击切换键值）
                  </>
                )}
              </div>
              <div className="cat-mapper-row">
                {baseCase.isPreimage
                  ? KEYS.map((k) => (
                      <button
                        key={k}
                        type="button"
                        className={`btn btn-sm ${preimageKey === k ? "active" : ""}`}
                        onClick={() => setRightKeys([k])}
                      >
                        y₀ = {k}（包含 {k} ↦ {k}）
                      </button>
                    ))
                  : baseCase.rightRows.map((r, i) => (
                      <button
                        key={r.id}
                        type="button"
                        className="cat-mapper-chip"
                        onClick={() => cycleRightKey(i)}
                      >
                        {r.id}({r.payload}) ↦ {rightKeys[i]}
                      </button>
                    ))}
              </div>
            </div>
          </div>

          <div className="scroll-x">
            <table className="cat-table">
              <thead>
                <tr>
                  <th>拉回元素 (a, b) ∈ A ×_Z B（追踪）</th>
                  <th>p₁(a, b)</th>
                  <th>p₂(a, b)</th>
                  <th>等值校验 f(a) = g(b)</th>
                </tr>
              </thead>
              <tbody>
                {pullbackPairs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="lab-comment">
                      当前无匹配键值，拉回对象为空集 ∅（空内连接/空原像结果）。
                    </td>
                  </tr>
                ) : (
                  pullbackPairs.map((p, idx) => {
                    const isActive = selectedPairIdx % pullbackPairs.length === idx;
                    return (
                      <tr key={`${p.aId}-${p.bId}`} className={isActive ? "cat-row-active" : ""}>
                        <td className="cat-mono">
                          <button
                            type="button"
                            className={`btn btn-sm ${isActive ? "active" : ""}`}
                            aria-pressed={isActive}
                            onClick={() => setSelectedPairIdx(idx)}
                          >
                            ({p.aId}, {p.bId})
                          </button>
                        </td>
                        <td className="cat-mono">{p.aLabel}</td>
                        <td className="cat-mono">{p.bLabel}</td>
                        <td>
                          <span className="cat-pill cat-pill--ok">f = g = {p.key} ✓</span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {mode === "equalizer" && (
        <div className="cat-card">
          <div className="lab-note">
            给定平行态射 <MathTex tex="f, g : A \rightrightarrows B" />
            ，等化子 <MathTex tex="\operatorname{Eq}(f, g) = \{ x \in A \mid f(x) = g(x) \}" />{" "}
            精确刻画方程解集（在群/线性空间中当 <MathTex tex="g = 0" /> 时即为核{" "}
            <MathTex tex="\ker(f)" />
            ）。点击修改 <MathTex tex="f(x), g(x)" /> 实时观察等化子变化：
          </div>

          <CommDiagram
            width={540}
            height={156}
            ariaLabel="等化子图 Eq(f, g) -> A => B"
            caption="等化子泛性质：任何满足 $f \circ h = g \circ h$ 的态射 $h : C \to A$ 都唯一穿过包含映射 $e : \operatorname{Eq}(f,g) \hookrightarrow A$"
            nodes={eqDiagram.nodes}
            edges={eqDiagram.edges}
          />

          <div className="scroll-x">
            <table className="cat-table">
              <thead>
                <tr>
                  <th>x ∈ ℤ₆</th>
                  <th>f(x)（点击 +1 mod 6）</th>
                  <th>g(x)（点击 +1 mod 6）</th>
                  <th>是否属于 Eq(f, g)</th>
                </tr>
              </thead>
              <tbody>
                {equalizerElems.map((row) => (
                  <tr key={row.label} className={row.inEq ? "cat-row-active" : ""}>
                    <td className="cat-mono">{row.label}</td>
                    <td>
                      <button
                        type="button"
                        className="cat-mapper-chip"
                        onClick={() =>
                          setEqF((prev) => prev.map((v, i) => (i === row.i ? (v + 1) % 6 : v)))
                        }
                      >
                        f({row.label}) = {row.fv}
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="cat-mapper-chip"
                        onClick={() =>
                          setEqG((prev) => prev.map((v, i) => (i === row.i ? (v + 1) % 6 : v)))
                        }
                      >
                        g({row.label}) = {row.gv}
                      </button>
                    </td>
                    <td>
                      <span className={`cat-pill ${row.inEq ? "cat-pill--ok" : "cat-pill--bad"}`}>
                        {row.inEq
                          ? `${row.label} ∈ Eq（因 f(${row.label}) = g(${row.label}) = ${row.fv}）✓`
                          : `${row.label} ∉ Eq（${row.fv} ≠ ${row.gv}）`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </LabBox>
  );
}
