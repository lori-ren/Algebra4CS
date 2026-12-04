import { useMemo, useState } from "react";
import { CustomSelect } from "@/components/CustomSelect";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import {
  ALPHABET,
  evaluateFreeMonoidAdjunction,
  evaluateNaturalitySquare,
  NAT_TRANS_SPECS,
  SAMPLE_MORPHISMS,
  TARGET_MONOIDS,
  type Letter,
  type MorphismId,
  type NatTransId,
  type TargetMonoidId,
} from "./functorMath";
import "./FunctorLabs.scss";

type LabMode = "naturality" | "adjunction";

const LIST_PRESETS: Array<{ label: string; values: number[] }> = [
  { label: "[0, 1, 2, 3]", values: [0, 1, 2, 3] },
  { label: "[2, 0, -3]", values: [2, 0, -3] },
  { label: "[1, 4, 0, 5]", values: [1, 4, 0, 5] },
  { label: "空列表 []", values: [] },
];

const WORD_PRESETS: Array<{ label: string; w1: Letter[]; w2: Letter[] }> = [
  { label: "w₁ = ab, w₂ = bc", w1: ["a", "b"], w2: ["b", "c"] },
  { label: "w₁ = caa, w₂ = b", w1: ["c", "a", "a"], w2: ["b"] },
  { label: "w₁ = ε（空字）, w₂ = abc", w1: [], w2: ["a", "b", "c"] },
];

const NAT_OPTIONS = NAT_TRANS_SPECS.map((s) => ({ value: s.id, label: s.label }));
const MORPH_OPTIONS = SAMPLE_MORPHISMS.map((m) => ({ value: m.id, label: m.label }));
const MONOID_OPTIONS = TARGET_MONOIDS.map((m) => ({ value: m.id, label: m.label }));

function computeNaturality(
  transId: NatTransId,
  morphismId: MorphismId,
  rawList: number[],
  optionPresent: boolean,
  optionValue: number
) {
  const spec = NAT_TRANS_SPECS.find((s) => s.id === transId) ?? NAT_TRANS_SPECS[0];
  const morph = SAMPLE_MORPHISMS.find((m) => m.id === morphismId) ?? SAMPLE_MORPHISMS[0];
  const result = evaluateNaturalitySquare(transId, morphismId, rawList, optionPresent, optionValue);
  return { spec, morph, result };
}

function computeAdjunction(
  monoidId: TargetMonoidId,
  genMap: Record<Letter, number>,
  word1: Letter[],
  word2: Letter[]
) {
  const monoid = TARGET_MONOIDS.find((m) => m.id === monoidId) ?? TARGET_MONOIDS[0];
  const result = evaluateFreeMonoidAdjunction(monoidId, genMap, word1, word2);
  return { monoid, result };
}

function formatWord(w: Letter[]): string {
  return w.length === 0 ? "ε" : w.join("");
}

export function NaturalityAdjunctionLab() {
  const [mode, setMode] = useState<LabMode>("naturality");

  // Naturality square state
  const [transId, setTransId] = useState<NatTransId>("safeHead");
  const [morphismId, setMorphismId] = useState<MorphismId>("parity");
  const [rawList, setRawList] = useState<number[]>([0, 1, 2, 3]);
  const [optionPresent, setOptionPresent] = useState<boolean>(true);
  const [optionValue, setOptionValue] = useState<number>(3);

  // Free-Forgetful adjunction state
  const [monoidId, setMonoidId] = useState<TargetMonoidId>("addInt");
  const [genMap, setGenMap] = useState<Record<Letter, number>>({ a: 2, b: 3, c: 5 });
  const [word1, setWord1] = useState<Letter[]>(["a", "b"]);
  const [word2, setWord2] = useState<Letter[]>(["b", "c"]);

  const natData = useMemo(
    () => computeNaturality(transId, morphismId, rawList, optionPresent, optionValue),
    [transId, morphismId, rawList, optionPresent, optionValue]
  );

  const adjData = useMemo(
    () => computeAdjunction(monoidId, genMap, word1, word2),
    [monoidId, genMap, word1, word2]
  );

  const cycleGenVal = (ch: Letter) => {
    setGenMap((prev) => ({ ...prev, [ch]: (prev[ch] % 6) + 1 }));
  };

  return (
    <LabBox
      tag="交互实验"
      title="自然性交换方块与自由-忘却伴随双射验证台"
      note="实时比对自然性方块两条复合路径 $\alpha_B \circ F(f)$ 与 $G(f) \circ \alpha_A$，并检验自由幺半群伴随双射 $\operatorname{Hom}_{\mathbf{Mon}}(\Sigma^*, M) \cong \operatorname{Hom}_{\mathbf{Set}}(\Sigma, U(M))$"
    >
      <div className="lab-controls lab-controls--tight">
        <button
          type="button"
          className={`btn btn-sm ${mode === "naturality" ? "active" : ""}`}
          onClick={() => setMode("naturality")}
        >
          自然性交换方块（Naturality）
        </button>
        <button
          type="button"
          className={`btn btn-sm ${mode === "adjunction" ? "active" : ""}`}
          onClick={() => setMode("adjunction")}
        >
          自由-忘却伴随（List ⊣ U）
        </button>
      </div>

      {mode === "naturality" && (
        <div className="func-card">
          <div className="func-grid">
            <div className="func-field">
              <label>选择变换家族 α : F ⇒ G</label>
              <CustomSelect
                options={NAT_OPTIONS}
                value={transId}
                onChange={(v) => setTransId(v as NatTransId)}
              />
            </div>
            <div className="func-field">
              <label>选择底范畴态射 f : A → B</label>
              <CustomSelect
                options={MORPH_OPTIONS}
                value={morphismId}
                onChange={(v) => setMorphismId(v as MorphismId)}
              />
            </div>
          </div>

          <div className="lab-note">
            <MathTex tex={natData.spec.signatureTex} /> · {natData.spec.description}
          </div>

          {natData.spec.sourceFunctor === "List" ? (
            <div className="lab-controls lab-controls--tight">
              {LIST_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setRawList(p.values)}
                >
                  输入 {p.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="lab-controls lab-controls--tight">
              <button
                type="button"
                className={`btn btn-sm ${optionPresent ? "active" : ""}`}
                onClick={() => setOptionPresent(true)}
              >
                Some({optionValue})
              </button>
              <button
                type="button"
                className={`btn btn-sm ${!optionPresent ? "active" : ""}`}
                onClick={() => setOptionPresent(false)}
              >
                None
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setOptionValue((v) => ((v + 2) % 6) - 1)}
              >
                切换值（当前 {optionValue}）
              </button>
            </div>
          )}

          <div className="func-square-grid">
            <div className="func-path-box">
              <div className="func-card-title">
                路径一：先提升 <MathTex tex="F(f)" />
                ，再施变换 <MathTex tex="\alpha_B" />
              </div>
              <div className="func-mono">起点 x = {natData.result.inputDisplay}</div>
              <div className="func-mono">
                ① {natData.result.path1Step1Label} = {natData.result.path1Step1}
              </div>
              <div className="func-mono">
                ② {natData.result.path1FinalLabel} = <strong>{natData.result.path1Final}</strong>
              </div>
            </div>
            <div className="func-path-box">
              <div className="func-card-title">
                路径二：先施变换 <MathTex tex="\alpha_A" />
                ，再提升 <MathTex tex="G(f)" />
              </div>
              <div className="func-mono">起点 x = {natData.result.inputDisplay}</div>
              <div className="func-mono">
                ① {natData.result.path2Step1Label} = {natData.result.path2Step1}
              </div>
              <div className="func-mono">
                ② {natData.result.path2FinalLabel} = <strong>{natData.result.path2Final}</strong>
              </div>
            </div>
          </div>

          <div className="lab-section-gap">
            <span
              className={`func-pill ${natData.result.commutes ? "func-pill--ok" : "func-pill--bad"}`}
            >
              {natData.result.commutes
                ? `交换方块在该样本点成立：${natData.result.path1Final} = ${natData.result.path2Final} ✓`
                : `交换方块被破坏：${natData.result.path1Final} ≠ ${natData.result.path2Final} ✗（非自然变换！）`}
            </span>
          </div>
        </div>
      )}

      {mode === "adjunction" && (
        <div className="func-card">
          <div className="func-grid">
            <div className="func-field">
              <label>选择目标幺半群 M ∈ Ob(Mon)</label>
              <CustomSelect
                options={MONOID_OPTIONS}
                value={monoidId}
                onChange={(v) => setMonoidId(v as TargetMonoidId)}
              />
            </div>
            <div className="func-field">
              <label>
                点击修改集合映射 <MathTex tex="f : \Sigma \to U(M)" />
              </label>
              <div className="func-chip-row">
                {ALPHABET.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    className="func-chip"
                    onClick={() => cycleGenVal(ch)}
                  >
                    f({ch}) = {adjData.result.inputMap[ch]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lab-controls lab-controls--tight">
            {WORD_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setWord1(p.w1);
                  setWord2(p.w2);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="scroll-x">
            <table className="func-table">
              <thead>
                <tr>
                  <th>校验项目</th>
                  <th>左端计算</th>
                  <th>右端计算</th>
                  <th>结论</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    同态保拼接{" "}
                    <MathTex tex="\tilde{f}(w_1 \cdot w_2) = \tilde{f}(w_1) \star \tilde{f}(w_2)" />
                  </td>
                  <td className="func-mono">
                    f̃({formatWord(adjData.result.concatWord)}) = {adjData.result.evalConcat}
                  </td>
                  <td className="func-mono">
                    {adjData.result.evalW1} {adjData.monoid.opSymbol} {adjData.result.evalW2} ={" "}
                    {adjData.result.opOfEvals}
                  </td>
                  <td>
                    <span
                      className={`func-pill ${adjData.result.homLawHolds ? "func-pill--ok" : "func-pill--bad"}`}
                    >
                      {adjData.result.homLawHolds ? "一致 ✓" : "不一致 ✗"}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    同态保单位元 <MathTex tex="\tilde{f}(\varepsilon) = e_M" />
                  </td>
                  <td className="func-mono">f̃(ε) = {adjData.result.emptyEval}</td>
                  <td className="func-mono">e_M = {adjData.monoid.identity}</td>
                  <td>
                    <span
                      className={`func-pill ${adjData.result.unitLawHolds ? "func-pill--ok" : "func-pill--bad"}`}
                    >
                      {adjData.result.unitLawHolds ? "一致 ✓" : "不一致 ✗"}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    伴随双射往返 <MathTex tex="U(\tilde{f}) \circ \eta_\Sigma = f" />
                  </td>
                  <td className="func-mono">
                    {ALPHABET.map((c) => `f̃([${c}])=${adjData.result.recoveredMap[c]}`).join(", ")}
                  </td>
                  <td className="func-mono">
                    {ALPHABET.map((c) => `f(${c})=${adjData.result.inputMap[c]}`).join(", ")}
                  </td>
                  <td>
                    <span
                      className={`func-pill ${adjData.result.bijectionRoundTripOk ? "func-pill--ok" : "func-pill--bad"}`}
                    >
                      {adjData.result.bijectionRoundTripOk ? "双射还原 ✓" : "不匹配 ✗"}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </LabBox>
  );
}
