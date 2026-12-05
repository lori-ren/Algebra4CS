import { useMemo, useState } from "react";
import { CommDiagram, type DiagramEdge, type DiagramNode } from "@/components/CommDiagram";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import "./FunctorLabs.scss";

type MonadId = "list" | "option";

interface TripleSample {
  id: string;
  monad: MonadId;
  label: string;
  tripleDisplay: string;
  outerFirstStep: string; // mu_{T(A)}(x)
  innerFirstStep: string; // T(mu_A)(x)
  finalFlat: string;
  unitSample: string;
  leftUnitWrapped: string; // eta_{T(A)}(y)
  rightUnitWrapped: string; // T(eta_A)(y)
}

const SAMPLES: TripleSample[] = [
  {
    id: "list-1",
    monad: "list",
    label: "List: [[[1, 2], [3]], [[4]]]",
    tripleDisplay: "[[[1, 2], [3]], [[4]]]",
    outerFirstStep: "[[1, 2], [3], [4]]",
    innerFirstStep: "[[1, 2, 3], [4]]",
    finalFlat: "[1, 2, 3, 4]",
    unitSample: "[1, 2]",
    leftUnitWrapped: "[[1, 2]]",
    rightUnitWrapped: "[[1], [2]]",
  },
  {
    id: "list-empty",
    monad: "list",
    label: "List: [[[], [5]], []]",
    tripleDisplay: "[[[], [5]], []]",
    outerFirstStep: "[[], [5]]",
    innerFirstStep: "[[5], []]",
    finalFlat: "[5]",
    unitSample: "[]",
    leftUnitWrapped: "[[]]",
    rightUnitWrapped: "[]",
  },
  {
    id: "opt-some",
    monad: "option",
    label: "Option: Some(Some(Some(7)))",
    tripleDisplay: "Some(Some(Some(7)))",
    outerFirstStep: "Some(Some(7))",
    innerFirstStep: "Some(Some(7))",
    finalFlat: "Some(7)",
    unitSample: "Some(7)",
    leftUnitWrapped: "Some(Some(7))",
    rightUnitWrapped: "Some(Some(7))",
  },
  {
    id: "opt-mid-none",
    monad: "option",
    label: "Option: Some(Some(None))",
    tripleDisplay: "Some(Some(None))",
    outerFirstStep: "Some(None)",
    innerFirstStep: "Some(None)",
    finalFlat: "None",
    unitSample: "None",
    leftUnitWrapped: "Some(None)",
    rightUnitWrapped: "None",
  },
];

type LawView = "assoc" | "unit";

export function MonadCoherenceLab() {
  const [sampleId, setSampleId] = useState<string>("list-1");
  const [lawView, setLawView] = useState<LawView>("assoc");

  const sample = useMemo(() => SAMPLES.find((s) => s.id === sampleId) ?? SAMPLES[0], [sampleId]);

  const T = sample.monad === "list" ? "\\mathrm{List}" : "\\mathrm{Option}";

  const assocDiagram = useMemo((): { nodes: DiagramNode[]; edges: DiagramEdge[] } => {
    return {
      nodes: [
        {
          id: "T3",
          x: 108,
          y: 48,
          w: 176,
          h: 50,
          label: `$${T}^3(A)$`,
          sublabel: `\`${sample.tripleDisplay}\``,
          tone: "amber",
        },
        {
          id: "T2R",
          x: 432,
          y: 48,
          w: 176,
          h: 50,
          label: `$${T}^2(A)$（先压内层）`,
          sublabel: `\`${sample.innerFirstStep}\``,
          tone: "sky",
        },
        {
          id: "T2L",
          x: 108,
          y: 174,
          w: 176,
          h: 50,
          label: `$${T}^2(A)$（先压外层）`,
          sublabel: `\`${sample.outerFirstStep}\``,
          tone: "accent",
        },
        {
          id: "T1",
          x: 432,
          y: 174,
          w: 176,
          h: 50,
          label: `$${T}(A)$`,
          sublabel: `\`${sample.finalFlat}\` ✓`,
          tone: "green",
        },
      ],
      edges: [
        {
          from: "T3",
          to: "T2R",
          label: "$T(\\mu_A)$",
          tone: "sky",
          labelOffset: [0, -18],
          labelWidth: 68,
        },
        {
          from: "T2R",
          to: "T1",
          label: "$\\mu_A$",
          tone: "sky",
          labelOffset: [26, 0],
          labelWidth: 44,
        },
        {
          from: "T3",
          to: "T2L",
          label: "$\\mu_{T(A)}$",
          tone: "accent",
          labelOffset: [-34, 0],
          labelWidth: 56,
        },
        {
          from: "T2L",
          to: "T1",
          label: "$\\mu_A$",
          tone: "accent",
          labelOffset: [0, 18],
          labelWidth: 44,
        },
      ],
    };
  }, [sample, T]);

  const unitDiagram = useMemo((): { nodes: DiagramNode[]; edges: DiagramEdge[] } => {
    const wrappedSub =
      sample.leftUnitWrapped === sample.rightUnitWrapped
        ? `\`${sample.leftUnitWrapped}\``
        : `左\`${sample.leftUnitWrapped}\` / 右\`${sample.rightUnitWrapped}\``;
    return {
      nodes: [
        {
          id: "TL",
          x: 78,
          y: 52,
          w: 120,
          h: 48,
          label: `$${T}(A)$`,
          sublabel: `\`${sample.unitSample}\``,
          tone: "accent",
        },
        {
          id: "T2",
          x: 280,
          y: 52,
          w: 184,
          h: 52,
          label: `$${T}^2(A)$`,
          sublabel: wrappedSub,
          tone: "amber",
        },
        {
          id: "TR",
          x: 482,
          y: 52,
          w: 120,
          h: 48,
          label: `$${T}(A)$`,
          sublabel: `\`${sample.unitSample}\``,
          tone: "sky",
        },
        {
          id: "TB",
          x: 280,
          y: 180,
          w: 152,
          h: 48,
          label: `$${T}(A)$`,
          sublabel: `\`${sample.unitSample}\` ✓`,
          tone: "green",
        },
      ],
      edges: [
        {
          from: "TL",
          to: "T2",
          label: "$\\eta_{T(A)}$",
          tone: "accent",
          labelOffset: [0, -24],
          labelWidth: 56,
        },
        {
          from: "TR",
          to: "T2",
          label: "$T(\\eta_A)$",
          tone: "sky",
          labelOffset: [0, -24],
          labelWidth: 56,
        },
        {
          from: "T2",
          to: "TB",
          label: "$\\mu_A$",
          tone: "amber",
          labelOffset: [22, 0],
          labelWidth: 42,
        },
        {
          from: "TL",
          to: "TB",
          label: "$\\operatorname{id}$",
          tone: "green",
          labelOffset: [-20, 12],
          labelWidth: 38,
        },
        {
          from: "TR",
          to: "TB",
          label: "$\\operatorname{id}$",
          tone: "green",
          labelOffset: [20, 12],
          labelWidth: 38,
        },
      ],
    };
  }, [sample, T]);

  return (
    <LabBox
      tag="交互实验"
      title="单子相干性交换图演练台（结合律方块 $\mu \circ \mu T = \mu \circ T\mu$ 与左右单位三角）"
      note="切换 `List` 与 `Option` 的三层嵌套样本，在矢量交换图中逐节点对照“先压外层”与“先压内层”、以及“外层包裹”与“内层逐元素包裹”"
    >
      <div className="lab-controls lab-controls--tight">
        <button
          type="button"
          className={`btn btn-sm ${lawView === "assoc" ? "active" : ""}`}
          onClick={() => setLawView("assoc")}
        >
          结合律交换方块（T³ → T）
        </button>
        <button
          type="button"
          className={`btn btn-sm ${lawView === "unit" ? "active" : ""}`}
          onClick={() => setLawView("unit")}
        >
          左右单位律交换三角（T → T² → T）
        </button>
      </div>

      <div className="lab-controls lab-controls--tight">
        {SAMPLES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`btn btn-sm ${sample.id === s.id ? "active" : ""}`}
            onClick={() => setSampleId(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {lawView === "assoc" ? (
        <CommDiagram
          width={540}
          height={224}
          ariaLabel="单子结合律交换方块实时追踪"
          caption="注意两条路径的中间状态在 List 上确实不同，但再次应用 $\mu_A$ 后必定汇聚到同一个一维结果"
          nodes={assocDiagram.nodes}
          edges={assocDiagram.edges}
        />
      ) : (
        <CommDiagram
          width={560}
          height={228}
          ariaLabel="单子左右单位律交换三角实时追踪"
          caption={
            sample.leftUnitWrapped === sample.rightUnitWrapped
              ? "外层套壳 $\\eta_{T(A)}$ 与内层逐元素套壳 $T(\\eta_A)$ 在当前样本上碰巧得到相同的双层容器，经 $\\mu_A$ 压平后均还原为恒等映射"
              : "外层套壳 $\\eta_{T(A)}$ 与内层逐元素套壳 $T(\\eta_A)$ 产生不同的双层容器，但经 $\\mu_A$ 压平后均还原为恒等映射"
          }
          nodes={unitDiagram.nodes}
          edges={unitDiagram.edges}
        />
      )}

      <div className="func-card">
        <div className="func-card-title">当前样本的范畴公式对照</div>
        {lawView === "assoc" ? (
          <div className="lab-note">
            <MathTex tex="\mu_A \circ \mu_{T(A)}" />
            （先外后内）：
            <code>{sample.tripleDisplay}</code> → <code>{sample.outerFirstStep}</code> →{" "}
            <strong>
              <code>{sample.finalFlat}</code>
            </strong>
            <br />
            <MathTex tex="\mu_A \circ T(\mu_A)" />
            （先内后外）：
            <code>{sample.tripleDisplay}</code> → <code>{sample.innerFirstStep}</code> →{" "}
            <strong>
              <code>{sample.finalFlat}</code>
            </strong>
          </div>
        ) : (
          <div className="lab-note">
            <MathTex tex="\mu_A \circ \eta_{T(A)}" />
            （外层包裹再压平）：
            <code>{sample.unitSample}</code> → <code>{sample.leftUnitWrapped}</code> →{" "}
            <strong>
              <code>{sample.unitSample}</code>
            </strong>
            <br />
            <MathTex tex="\mu_A \circ T(\eta_A)" />
            （内层逐元素包裹再压平）：
            <code>{sample.unitSample}</code> → <code>{sample.rightUnitWrapped}</code> →{" "}
            <strong>
              <code>{sample.unitSample}</code>
            </strong>
          </div>
        )}
      </div>
    </LabBox>
  );
}
