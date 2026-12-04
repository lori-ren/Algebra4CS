import { useMemo, useState } from "react";
import { CustomSelect } from "@/components/CustomSelect";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import {
  evaluateCoproductUniversal,
  evaluateExponentialUniversal,
  evaluateProductUniversal,
  FINITE_TYPES,
  getTypeSpec,
  UNIVERSAL_PRESETS,
  type UniversalKind,
  type UniversalPreset,
} from "./categoryMath";
import "./CategoryLabs.scss";

const KIND_TABS: Array<{ id: UniversalKind; label: string }> = [
  { id: "product", label: "积 Product (A × B)" },
  { id: "coproduct", label: "余积 Coproduct (A + B)" },
  { id: "exponential", label: "指数 / 柯里化 (B^A)" },
];

const TYPE_OPTIONS = FINITE_TYPES.map((t) => ({ value: t.id, label: t.label }));

function computeLabResult(
  kind: UniversalKind,
  typeAId: string,
  typeBId: string,
  typeCId: string,
  mapF: number[],
  mapG: number[]
) {
  const A = getTypeSpec(typeAId);
  const B = getTypeSpec(typeBId);
  const C = getTypeSpec(typeCId);
  const nA = A.elements.length;
  const nB = B.elements.length;
  const nC = C.elements.length;

  const product = evaluateProductUniversal(A, B, C, mapF, mapG);
  const coproduct = evaluateCoproductUniversal(A, B, C, mapF, mapG);
  const exponential = evaluateExponentialUniversal(A, B, C, mapF);

  return {
    A,
    B,
    C,
    nA,
    nB,
    nC,
    kind,
    product,
    coproduct,
    exponential,
  };
}

export function UniversalPropertyLab() {
  const [kind, setKind] = useState<UniversalKind>("product");
  const [typeAId, setTypeAId] = useState<string>("bool");
  const [typeBId, setTypeBId] = useState<string>("rgb");
  const [typeCId, setTypeCId] = useState<string>("rgb");
  const [mapF, setMapF] = useState<number[]>([0, 1, 1, 0, 1, 0, 0, 1, 0]);
  const [mapG, setMapG] = useState<number[]>([1, 2, 0, 0, 1, 2, 0, 1, 0]);

  const data = useMemo(
    () => computeLabResult(kind, typeAId, typeBId, typeCId, mapF, mapG),
    [kind, typeAId, typeBId, typeCId, mapF, mapG]
  );

  const applyPreset = (p: UniversalPreset) => {
    setKind(p.kind);
    setTypeAId(p.typeA);
    setTypeBId(p.typeB);
    setTypeCId(p.typeC);
    setMapF([...p.mapF, 0, 0, 0, 0, 0, 0]);
    setMapG([...p.mapG, 0, 0, 0, 0, 0, 0]);
  };

  const cycleMapF = (idx: number, mod: number) => {
    if (mod <= 0) return;
    setMapF((prev) => {
      const next = [...prev];
      while (next.length <= idx) next.push(0);
      next[idx] = ((next[idx] ?? 0) + 1) % mod;
      return next;
    });
  };

  const cycleMapG = (idx: number, mod: number) => {
    if (mod <= 0) return;
    setMapG((prev) => {
      const next = [...prev];
      while (next.length <= idx) next.push(0);
      next[idx] = ((next[idx] ?? 0) + 1) % mod;
      return next;
    });
  };

  return (
    <LabBox
      tag="交互实验"
      title="泛性质交换图与代数数据类型（ADT）基数算术推演台"
      note="在有限集合范畴 $\mathbf{FinSet}$ 中交互切换积、余积与指数对象，验证唯一中介态射与交换图等式"
    >
      <div className="lab-controls lab-controls--tight">
        {KIND_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`btn btn-sm ${kind === t.id ? "active" : ""}`}
            onClick={() => setKind(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="lab-controls lab-controls--tight">
        {UNIVERSAL_PRESETS.map((p) => (
          <button key={p.id} type="button" className="btn btn-sm" onClick={() => applyPreset(p)}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="cat-select-grid">
        <div className="cat-select-card">
          <label>
            类型 <MathTex tex="A" />
          </label>
          <CustomSelect options={TYPE_OPTIONS} value={typeAId} onChange={setTypeAId} />
        </div>
        <div className="cat-select-card">
          <label>
            类型 <MathTex tex="B" />
          </label>
          <CustomSelect options={TYPE_OPTIONS} value={typeBId} onChange={setTypeBId} />
        </div>
        <div className="cat-select-card">
          <label>
            测试对象 <MathTex tex="C" />
          </label>
          <CustomSelect options={TYPE_OPTIONS} value={typeCId} onChange={setTypeCId} />
        </div>
      </div>

      <div className="cat-card">
        <div className="cat-card-title">有限类型基数算术（ADT 同构不变量）</div>
        <div className="cat-arith-strip">
          <span className="cat-pill">
            <MathTex tex={`|A| = ${data.nA},\\; |B| = ${data.nB},\\; |C| = ${data.nC}`} />
          </span>
          <span className="cat-pill">
            <MathTex tex={`|A + B| = ${data.nA} + ${data.nB} = ${data.nA + data.nB}`} />
          </span>
          <span className="cat-pill">
            <MathTex tex={`|A \\times B| = ${data.nA} \\times ${data.nB} = ${data.nA * data.nB}`} />
          </span>
          <span className="cat-pill">
            <MathTex tex={`|B^A| = ${data.nB}^{${data.nA}} = ${data.nB ** data.nA}`} />
          </span>
        </div>
        <div className="lab-note">
          分配律基数验证：
          <MathTex
            tex={`|C \\times (A + B)| = ${data.nC * (data.nA + data.nB)} = ${data.nC * data.nA} + ${data.nC * data.nB} = |C \\times A + C \\times B|`}
          />
          {" · "}
          柯里化基数验证：
          <MathTex
            tex={`|B^{C \\times A}| = ${data.nB}^{${data.nC * data.nA}} = (${data.nB}^{${data.nA}})^{${data.nC}} = |(B^A)^C|`}
          />
        </div>
      </div>

      {kind === "product" && (
        <div className="cat-card lab-section-gap">
          <div className="cat-card-title">
            积的泛性质：给定 <MathTex tex="f : C \to A" /> 与 <MathTex tex="g : C \to B" />
            ，唯一诱导 <MathTex tex="\langle f, g \rangle : C \to A \times B" />
          </div>
          {!data.product.valid ? (
            <div className="badge-bad">{data.product.reason}</div>
          ) : (
            <>
              <div className="lab-note">
                点击下方映射按钮可循环修改函数值，观察唯一中介态射实时同步：
              </div>
              <div className="cat-card-grid">
                <div className="cat-card">
                  <strong>
                    输入态射 <MathTex tex="f : C \to A" />
                  </strong>
                  <div className="cat-mapper-row">
                    {data.C.elements.length === 0 ? (
                      <span className="lab-comment">C = 0：存在唯一空映射 ∅</span>
                    ) : (
                      data.C.elements.map((c, idx) => (
                        <button
                          key={c}
                          type="button"
                          className="cat-mapper-chip"
                          onClick={() => cycleMapF(idx, data.nA)}
                        >
                          {c} ↦ {data.A.elements[(mapF[idx] ?? 0) % data.nA]}
                        </button>
                      ))
                    )}
                  </div>
                </div>
                <div className="cat-card">
                  <strong>
                    输入态射 <MathTex tex="g : C \to B" />
                  </strong>
                  <div className="cat-mapper-row">
                    {data.C.elements.length === 0 ? (
                      <span className="lab-comment">C = 0：存在唯一空映射 ∅</span>
                    ) : (
                      data.C.elements.map((c, idx) => (
                        <button
                          key={c}
                          type="button"
                          className="cat-mapper-chip"
                          onClick={() => cycleMapG(idx, data.nB)}
                        >
                          {c} ↦ {data.B.elements[(mapG[idx] ?? 0) % data.nB]}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
              <div className="scroll-x">
                <table className="cat-table">
                  <thead>
                    <tr>
                      <th>输入 c ∈ C</th>
                      <th>f(c)</th>
                      <th>g(c)</th>
                      <th>唯一中介态射 ⟨f, g⟩(c)</th>
                      <th>交换图校验</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.product.rows.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="lab-comment">
                          C 为空类型 0：唯一中介态射为空映射 ∅，交换条件空真成立。
                        </td>
                      </tr>
                    ) : (
                      data.product.rows.map((r) => (
                        <tr key={r.input}>
                          <td className="cat-mono">{r.input}</td>
                          <td className="cat-mono">{r.fVal}</td>
                          <td className="cat-mono">{r.gVal}</td>
                          <td className="cat-mono">{r.pairVal}</td>
                          <td>
                            <span
                              className={`cat-pill ${r.proj1Check && r.proj2Check ? "cat-pill--ok" : "cat-pill--bad"}`}
                            >
                              π₁ = {r.proj1Val}, π₂ = {r.proj2Val}{" "}
                              {r.proj1Check && r.proj2Check ? "✓" : "✗"}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {kind === "coproduct" && (
        <div className="cat-card lab-section-gap">
          <div className="cat-card-title">
            余积（和类型）的泛性质：给定 <MathTex tex="f : A \to C" /> 与{" "}
            <MathTex tex="g : B \to C" />
            ，唯一诱导模式匹配函数 <MathTex tex="[f, g] : A + B \to C" />
          </div>
          {!data.coproduct.valid ? (
            <div className="badge-bad">{data.coproduct.reason}</div>
          ) : (
            <>
              <div className="lab-note">点击修改两个分支处理器 f、g，观察唯一合并态射 [f, g]：</div>
              <div className="cat-card-grid">
                <div className="cat-card">
                  <strong>
                    左分支处理器 <MathTex tex="f : A \to C" />
                  </strong>
                  <div className="cat-mapper-row">
                    {data.A.elements.length === 0 ? (
                      <span className="lab-comment">A = 0：唯一空映射 ∅（0 + B ≅ B）</span>
                    ) : (
                      data.A.elements.map((a, idx) => (
                        <button
                          key={a}
                          type="button"
                          className="cat-mapper-chip"
                          onClick={() => cycleMapF(idx, data.nC)}
                        >
                          {a} ↦ {data.C.elements[(mapF[idx] ?? 0) % data.nC]}
                        </button>
                      ))
                    )}
                  </div>
                </div>
                <div className="cat-card">
                  <strong>
                    右分支处理器 <MathTex tex="g : B \to C" />
                  </strong>
                  <div className="cat-mapper-row">
                    {data.B.elements.length === 0 ? (
                      <span className="lab-comment">B = 0：唯一空映射 ∅（A + 0 ≅ A）</span>
                    ) : (
                      data.B.elements.map((b, idx) => (
                        <button
                          key={b}
                          type="button"
                          className="cat-mapper-chip"
                          onClick={() => cycleMapG(idx, data.nC)}
                        >
                          {b} ↦ {data.C.elements[(mapG[idx] ?? 0) % data.nC]}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
              <div className="scroll-x">
                <table className="cat-table">
                  <thead>
                    <tr>
                      <th>带标签输入 x ∈ A + B</th>
                      <th>对应注入</th>
                      <th>[f, g](x)</th>
                      <th>交换图校验</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.coproduct.rows.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="lab-comment">
                          A + B = 0：存在唯一空映射 0 → C。
                        </td>
                      </tr>
                    ) : (
                      data.coproduct.rows.map((r) => (
                        <tr key={r.taggedInput}>
                          <td className="cat-mono">{r.taggedInput}</td>
                          <td className="cat-mono">
                            {r.branch === "Left" ? `inl(${r.rawValue})` : `inr(${r.rawValue})`}
                          </td>
                          <td className="cat-mono">{r.output}</td>
                          <td>
                            <span
                              className={`cat-pill ${r.commuteCheck ? "cat-pill--ok" : "cat-pill--bad"}`}
                            >
                              {r.branch === "Left"
                                ? `[f,g](inl(${r.rawValue})) = ${r.output} (${r.expected})`
                                : `[f,g](inr(${r.rawValue})) = ${r.output} (${r.expected})`}{" "}
                              {r.commuteCheck ? "✓" : "✗"}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {kind === "exponential" && (
        <div className="cat-card lab-section-gap">
          <div className="cat-card-title">
            指数对象与柯里化泛性质：给定 <MathTex tex="f : C \times A \to B" />
            ，唯一诱导 <MathTex tex="\operatorname{curry}(f) : C \to B^A" /> 满足{" "}
            <MathTex tex="\operatorname{eval} \circ (\operatorname{curry}(f) \times \operatorname{id}_A) = f" />
          </div>
          {!data.exponential.valid ? (
            <div className="badge-bad">{data.exponential.reason}</div>
          ) : (
            <>
              <div className="lab-note">
                点击修改二元函数 <MathTex tex="f(c, a) \in B" /> 的真值表，下方自动导出唯一高阶函数{" "}
                <MathTex tex="\tilde{f} = \operatorname{curry}(f) : C \to (A \to B)" />：
              </div>
              <div className="cat-mapper-row">
                {data.C.elements.length === 0 || data.A.elements.length === 0 ? (
                  <span className="lab-comment">
                    C × A 为空：存在唯一空二元函数，柯里化映射亦唯一。
                  </span>
                ) : (
                  data.C.elements.flatMap((cElem, ci) =>
                    data.A.elements.map((aElem, ai) => {
                      const flatIdx = ci * data.nA + ai;
                      const out = data.B.elements[(mapF[flatIdx] ?? 0) % data.nB];
                      return (
                        <button
                          key={`${cElem}-${aElem}`}
                          type="button"
                          className="cat-mapper-chip"
                          onClick={() => cycleMapF(flatIdx, data.nB)}
                        >
                          f({cElem}, {aElem}) = {out}
                        </button>
                      );
                    })
                  )
                )}
              </div>
              <div className="scroll-x">
                <table className="cat-table">
                  <thead>
                    <tr>
                      <th>c ∈ C</th>
                      <th>
                        唯一诱导函数 <MathTex tex="\tilde{f}(c) \in B^A" />
                      </th>
                      <th>
                        <MathTex tex="\operatorname{eval}(\tilde{f}(c), a) = f(c, a)" /> 校验
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.exponential.rows.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="lab-comment">
                          C = 0：唯一诱导态射为空映射 0 → B^A。
                        </td>
                      </tr>
                    ) : (
                      data.exponential.rows.map((row) => (
                        <tr key={row.cElem}>
                          <td className="cat-mono">{row.cElem}</td>
                          <td className="cat-mono">{row.fnSummary}</td>
                          <td>
                            <span
                              className={`cat-pill ${row.allPassed ? "cat-pill--ok" : "cat-pill--bad"}`}
                            >
                              {row.evalChecks.length === 0
                                ? "A = 0（空真）✓"
                                : `${row.passedCount}/${row.evalChecks.length} ${row.allPassed ? "全部一致 ✓" : "存在不一致 ✗"}`}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </LabBox>
  );
}
