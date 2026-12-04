import { useMemo, useState } from "react";
import { CustomSelect } from "@/components/CustomSelect";
import { LabBox } from "@/components/LabBox";
import {
  auditMonadContainer,
  DO_EXAMPLES,
  evaluateDoExample,
  type ContainerId,
  type DoExampleId,
} from "./fpMath";
import "./FpLabs.scss";

type TabMode = "desugar" | "laws";

const DO_OPTIONS = DO_EXAMPLES.map((e) => ({ value: e.id, label: e.label }));

const CONTAINER_OPTIONS: Array<{ value: ContainerId; label: string }> = [
  { value: "maybe", label: "Maybe 单子（合法）" },
  { value: "list", label: "List 单子（合法）" },
  { value: "brokenPromise", label: "JavaScript Promise 模型（违反左单位律）" },
  { value: "brokenCounterWriter", label: "计步伪 Writer（违反左右单位律）" },
];

function computeDesugarState(exampleId: DoExampleId, x: number, y: number, z: number) {
  const spec = DO_EXAMPLES.find((e) => e.id === exampleId) ?? DO_EXAMPLES[0];
  const trace = evaluateDoExample(exampleId, x, y, z);
  return { spec, trace };
}

export function TypeclassDesugarLab() {
  const [tab, setTab] = useState<TabMode>("desugar");
  const [exampleId, setExampleId] = useState<DoExampleId>("safeDiv");
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [x, setX] = useState<number>(24);
  const [y, setY] = useState<number>(3);
  const [z, setZ] = useState<number>(2);

  const [containerId, setContainerId] = useState<ContainerId>("brokenPromise");

  const desugarData = useMemo(() => computeDesugarState(exampleId, x, y, z), [exampleId, x, y, z]);

  const auditData = useMemo(() => auditMonadContainer(containerId), [containerId]);

  const currentStep =
    desugarData.spec.desugarSteps[Math.min(stepIdx, desugarData.spec.desugarSteps.length - 1)];

  const handleExampleChange = (nextId: DoExampleId) => {
    const nextSpec = DO_EXAMPLES.find((e) => e.id === nextId) ?? DO_EXAMPLES[0];
    const firstPreset = nextSpec.presets[0];
    setExampleId(nextId);
    setStepIdx(0);
    setX(firstPreset.x);
    setY(firstPreset.y);
    setZ(firstPreset.z);
  };

  return (
    <LabBox
      tag="交互实验"
      title="Haskell do-记号脱糖与 Typeclass 单子律样例检验台"
      note="交互将 Haskell `do` 代码块逐步脱糖为显式 `>>=` 链并对照 TypeScript / C++23 等价管道，同时在具体有限样例上检验合法单子与破律容器"
    >
      <div className="lab-controls lab-controls--tight">
        <button
          type="button"
          className={`btn btn-sm ${tab === "desugar" ? "active" : ""}`}
          onClick={() => setTab("desugar")}
        >
          do-记号脱糖与三语言对照
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === "laws" ? "active" : ""}`}
          onClick={() => setTab("laws")}
        >
          单子律样例检验（含 Promise 破律）
        </button>
      </div>

      {tab === "desugar" && (
        <div className="fp-card">
          <div className="fp-grid">
            <div>
              <div className="fp-card-title">选择单子场景</div>
              <CustomSelect
                options={DO_OPTIONS}
                value={exampleId}
                onChange={(v) => handleExampleChange(v as DoExampleId)}
              />
            </div>
            <div>
              <div className="fp-card-title">选择该场景的测试输入</div>
              <div className="lab-controls lab-controls--tight">
                {desugarData.spec.presets.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    className={`btn btn-sm ${x === p.x && y === p.y && z === p.z ? "active" : ""}`}
                    onClick={() => {
                      setX(p.x);
                      setY(p.y);
                      setZ(p.z);
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="fp-grid">
            <div>
              <div className="fp-card-title">Haskell `do` 语法糖</div>
              <pre className="fp-code">{desugarData.spec.doBlock}</pre>
            </div>
            <div>
              <div className="fp-card-title">逐步脱糖结果（{currentStep.title}）</div>
              <div className="lab-controls lab-controls--tight">
                {desugarData.spec.desugarSteps.map((s, i) => (
                  <button
                    key={s.title}
                    type="button"
                    className={`btn btn-sm ${stepIdx === i ? "active" : ""}`}
                    onClick={() => setStepIdx(i)}
                  >
                    第 {i + 1} 步
                  </button>
                ))}
              </div>
              <pre className="fp-code">{currentStep.code}</pre>
              <div className="lab-note">{currentStep.explanation}</div>
            </div>
          </div>

          <div className="fp-grid">
            <div>
              <div className="fp-card-title">TypeScript 等价管道</div>
              <pre className="fp-code">{desugarData.spec.tsEquivalent}</pre>
            </div>
            <div>
              <div className="fp-card-title">C++23 等价管道</div>
              <pre className="fp-code">{desugarData.spec.cppEquivalent}</pre>
            </div>
          </div>

          <div className="fp-step-list">
            <div className="fp-card-title">
              当前输入执行轨迹（{desugarData.trace.summary}）→ 结果：
              <span className="fp-pill fp-pill--ok">{desugarData.trace.output}</span>
            </div>
            {desugarData.trace.steps.map((s) => (
              <div key={s} className="fp-step fp-mono">
                {s}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "laws" && (
        <div className="fp-card">
          <div className="fp-grid">
            <div>
              <div className="fp-card-title">选择待检验容器</div>
              <CustomSelect
                options={CONTAINER_OPTIONS}
                value={containerId}
                onChange={(v) => setContainerId(v as ContainerId)}
              />
            </div>
            <div>
              <div className="fp-card-title">结构与样例说明</div>
              <div className="lab-note">{auditData.description}</div>
              <div className="lab-note fp-mono">测试函数：{auditData.sampleDef}</div>
            </div>
          </div>

          <div className="scroll-x">
            <table className="fp-table">
              <thead>
                <tr>
                  <th>单子公理</th>
                  <th>检验公式</th>
                  <th>左端计算</th>
                  <th>右端计算</th>
                  <th>样例结论与说明</th>
                </tr>
              </thead>
              <tbody>
                {auditData.laws.map((row) => (
                  <tr key={row.lawName}>
                    <td>
                      <strong>{row.lawName}</strong>
                    </td>
                    <td className="fp-mono">{row.formula}</td>
                    <td className="fp-mono">{row.lhs}</td>
                    <td className="fp-mono">{row.rhs}</td>
                    <td>
                      <span className={`fp-pill ${row.passed ? "fp-pill--ok" : "fp-pill--bad"}`}>
                        {row.passed ? "通过 ✓" : "破律 ✗"}
                      </span>{" "}
                      <span>{row.counterexampleNote}</span>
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
