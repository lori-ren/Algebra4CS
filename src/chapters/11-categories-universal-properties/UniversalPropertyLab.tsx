import { useMemo, useState } from "react";
import { CommDiagram, type DiagramEdge, type DiagramNode } from "@/components/CommDiagram";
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
  const [selectedTraceIdx, setSelectedTraceIdx] = useState<number>(0);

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
    setSelectedTraceIdx(0);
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

  // Build live SVG commutative diagram synchronized with valid/invalid status and selected row
  const liveDiagram = useMemo((): {
    nodes: DiagramNode[];
    edges: DiagramEdge[];
    caption: string;
    ariaLabel: string;
  } => {
    if (kind === "product") {
      if (!data.product.valid) {
        return {
          ariaLabel: "积对象泛性质（缺失输入态射）",
          caption: data.product.reason ?? "当前类型组合无法构造测试态射对 (f, g)",
          nodes: [
            {
              id: "C",
              x: 260,
              y: 34,
              w: 122,
              h: 44,
              label: `$C = ${data.C.tex}$`,
              sublabel: `$|C| = ${data.nC} > 0$`,
              tone: "rose",
            },
            {
              id: "A",
              x: 84,
              y: 160,
              w: 116,
              h: 44,
              label: `$A = ${data.A.tex}$`,
              sublabel: `$|A|=${data.nA}$`,
              tone: data.nA === 0 ? "rose" : "sky",
            },
            {
              id: "P",
              x: 260,
              y: 160,
              w: 136,
              h: 44,
              label: "$A \\times B$",
              sublabel: "$|A\\times B|=0$",
              tone: "rose",
            },
            {
              id: "B",
              x: 436,
              y: 160,
              w: 116,
              h: 44,
              label: `$B = ${data.B.tex}$`,
              sublabel: `$|B|=${data.nB}$`,
              tone: data.nB === 0 ? "rose" : "green",
            },
          ],
          edges: [
            {
              from: "P",
              to: "A",
              label: "$\\pi_1$",
              tone: "sky",
              labelOffset: [0, 16],
              labelWidth: 40,
            },
            {
              from: "P",
              to: "B",
              label: "$\\pi_2$",
              tone: "green",
              labelOffset: [0, 16],
              labelWidth: 40,
            },
          ],
        };
      }

      const row =
        data.product.rows.length > 0
          ? data.product.rows[selectedTraceIdx % data.product.rows.length]
          : null;
      return {
        ariaLabel: "积对象泛性质实时交换图",
        caption: row
          ? `追踪元素 \`${row.input}\`：\`f(${row.input}) = ${row.fVal}\` 且 \`g(${row.input}) = ${row.gVal}\`，中介态射唯一送至 \`${row.pairVal}\`，投射回两翼完全吻合`
          : `当前 $C = \\mathbf{0}$：空映射 $\\emptyset : \\mathbf{0} \\to A \\times B$ 唯一且交换图空真成立`,
        nodes: [
          {
            id: "C",
            x: 260,
            y: 34,
            w: 112,
            h: 44,
            label: `$C = ${data.C.tex}$`,
            sublabel: row ? `输入 \`${row.input}\`` : "$|C|=0$",
            tone: "amber",
          },
          {
            id: "A",
            x: 84,
            y: 160,
            w: 116,
            h: 44,
            label: `$A = ${data.A.tex}$`,
            sublabel: row ? `\`${row.fVal}\`` : `$|A|=${data.nA}$`,
            tone: "sky",
          },
          {
            id: "P",
            x: 260,
            y: 160,
            w: 136,
            h: 44,
            label: "$A \\times B$",
            sublabel: row ? `\`${row.pairVal}\`` : `$|A\\times B|=${data.nA * data.nB}$`,
            tone: "accent",
          },
          {
            id: "B",
            x: 436,
            y: 160,
            w: 116,
            h: 44,
            label: `$B = ${data.B.tex}$`,
            sublabel: row ? `\`${row.gVal}\`` : `$|B|=${data.nB}$`,
            tone: "green",
          },
        ],
        edges: [
          { from: "C", to: "A", label: "$f$", tone: "sky", labelOffset: [-18, -6], labelWidth: 44 },
          {
            from: "C",
            to: "P",
            label: "$\\exists!\\,\\langle f, g \\rangle$",
            tone: "accent",
            dashed: true,
            labelOffset: [46, 0],
            labelWidth: 96,
          },
          {
            from: "C",
            to: "B",
            label: "$g$",
            tone: "green",
            labelOffset: [18, -6],
            labelWidth: 44,
          },
          {
            from: "P",
            to: "A",
            label: "$\\pi_1$",
            tone: "sky",
            labelOffset: [0, 16],
            labelWidth: 40,
          },
          {
            from: "P",
            to: "B",
            label: "$\\pi_2$",
            tone: "green",
            labelOffset: [0, 16],
            labelWidth: 40,
          },
        ],
      };
    }

    if (kind === "coproduct") {
      if (!data.coproduct.valid) {
        return {
          ariaLabel: "余积对象泛性质（缺失输入态射）",
          caption: data.coproduct.reason ?? "当前类型组合无法构造非空类型到空类型的态射",
          nodes: [
            {
              id: "A",
              x: 84,
              y: 38,
              w: 116,
              h: 44,
              label: `$A = ${data.A.tex}$`,
              sublabel: `$|A|=${data.nA}$`,
              tone: data.nA > 0 ? "sky" : "default",
            },
            {
              id: "S",
              x: 260,
              y: 38,
              w: 140,
              h: 44,
              label: "$A + B$",
              sublabel: `$|A+B|=${data.nA + data.nB} > 0$`,
              tone: "rose",
            },
            {
              id: "B",
              x: 436,
              y: 38,
              w: 116,
              h: 44,
              label: `$B = ${data.B.tex}$`,
              sublabel: `$|B|=${data.nB}$`,
              tone: data.nB > 0 ? "green" : "default",
            },
            {
              id: "C",
              x: 260,
              y: 162,
              w: 122,
              h: 44,
              label: `$C = ${data.C.tex}$`,
              sublabel: "$|C| = 0$（不可达）",
              tone: "rose",
            },
          ],
          edges: [
            {
              from: "A",
              to: "S",
              label: "$\\iota_1$",
              tone: "sky",
              labelOffset: [0, -16],
              labelWidth: 40,
            },
            {
              from: "B",
              to: "S",
              label: "$\\iota_2$",
              tone: "green",
              labelOffset: [0, -16],
              labelWidth: 40,
            },
          ],
        };
      }

      const row =
        data.coproduct.rows.length > 0
          ? data.coproduct.rows[selectedTraceIdx % data.coproduct.rows.length]
          : null;
      const isLeft = row?.branch === "Left";
      return {
        ariaLabel: "余积对象泛性质实时交换图",
        caption: row
          ? `追踪分支 \`${row.taggedInput}\`：沿 ${isLeft ? "$\\iota_1$ 后经 $[f,g]$" : "$\\iota_2$ 后经 $[f,g]$"} 与直接走 ${isLeft ? "$f$" : "$g$"} 均命中 \`${row.output}\``
          : `当前 $A + B = \\mathbf{0}$：存在唯一空映射 $\\emptyset : \\mathbf{0} \\to C$`,
        nodes: [
          {
            id: "A",
            x: 84,
            y: 38,
            w: 116,
            h: 44,
            label: `$A = ${data.A.tex}$`,
            sublabel: row && isLeft ? `输入 \`${row.rawValue}\`` : `$|A|=${data.nA}$`,
            tone: isLeft ? "sky" : "default",
          },
          {
            id: "S",
            x: 260,
            y: 38,
            w: 140,
            h: 44,
            label: "$A + B$",
            sublabel: row ? `\`${row.taggedInput}\`` : `$|A+B|=${data.nA + data.nB}$`,
            tone: "accent",
          },
          {
            id: "B",
            x: 436,
            y: 38,
            w: 116,
            h: 44,
            label: `$B = ${data.B.tex}$`,
            sublabel: row && !isLeft ? `输入 \`${row.rawValue}\`` : `$|B|=${data.nB}$`,
            tone: row && !isLeft ? "green" : "default",
          },
          {
            id: "C",
            x: 260,
            y: 162,
            w: 122,
            h: 44,
            label: `$C = ${data.C.tex}$`,
            sublabel: row ? `输出 \`${row.output}\`` : `$|C|=${data.nC}$`,
            tone: "amber",
          },
        ],
        edges: [
          {
            from: "A",
            to: "S",
            label: "$\\iota_1$",
            tone: isLeft ? "sky" : "default",
            labelOffset: [0, -16],
            labelWidth: 40,
          },
          {
            from: "B",
            to: "S",
            label: "$\\iota_2$",
            tone: row && !isLeft ? "green" : "default",
            labelOffset: [0, -16],
            labelWidth: 40,
          },
          {
            from: "A",
            to: "C",
            label: "$f$",
            tone: isLeft ? "sky" : "default",
            labelOffset: [-18, 6],
            labelWidth: 40,
          },
          {
            from: "S",
            to: "C",
            label: "$\\exists!\\,[f, g]$",
            tone: "accent",
            dashed: true,
            labelOffset: [44, 0],
            labelWidth: 92,
          },
          {
            from: "B",
            to: "C",
            label: "$g$",
            tone: row && !isLeft ? "green" : "default",
            labelOffset: [18, 6],
            labelWidth: 40,
          },
        ],
      };
    }

    if (!data.exponential.valid) {
      return {
        ariaLabel: "指数对象与柯里化泛性质（无有效输入函数）",
        caption: data.exponential.reason ?? "当前类型组合不存在函数 f : C × A → B",
        nodes: [
          {
            id: "CA",
            x: 112,
            y: 44,
            w: 146,
            h: 46,
            label: "$C \\times A$",
            sublabel: `$|C\\times A|=${data.nC * data.nA} > 0$`,
            tone: "rose",
          },
          {
            id: "BAA",
            x: 392,
            y: 44,
            w: 162,
            h: 46,
            label: "$B^A \\times A$",
            sublabel: `$|B^A|=${data.exponential.expCardinality}$`,
            tone: "rose",
          },
          {
            id: "B",
            x: 392,
            y: 162,
            w: 142,
            h: 44,
            label: `$B = ${data.B.tex}$`,
            sublabel: "$|B| = 0$（无映射）",
            tone: "rose",
          },
        ],
        edges: [
          {
            from: "BAA",
            to: "B",
            label: "$\\operatorname{eval}$",
            tone: "green",
            labelOffset: [34, 0],
            labelWidth: 56,
          },
        ],
      };
    }

    const row =
      data.exponential.rows.length > 0
        ? data.exponential.rows[selectedTraceIdx % data.exponential.rows.length]
        : null;
    const sampleCheck = row?.evalChecks[0] ?? null;
    return {
      ariaLabel: "指数对象与柯里化泛性质实时交换图",
      caption:
        row && sampleCheck
          ? `存在唯一 $k = \\operatorname{curry}(f) : C \\to B^A$；追踪 \`(${row.cElem}, ${sampleCheck.aElem})\`：先经 $k \\times \\operatorname{id}_A$ 得函数表 \`${row.fnSummary}\` 再 $\\operatorname{eval}$，与 \`f(${row.cElem}, ${sampleCheck.aElem}) = ${sampleCheck.direct}\` 一致`
          : data.nC === 0
            ? `当 $C = \\mathbf{0}$ 时，$f : \\mathbf{0} \\to B$ 与唯一态射 $k = \\operatorname{curry}(f) : \\mathbf{0} \\to B^A$ 均为空函数（$|B^A| = ${data.exponential.expCardinality}$）`
            : `当 $A = \\mathbf{0}$ 时，$f : C \\times \\mathbf{0} \\to B$ 为空函数，$B^\\mathbf{0}$ 为含唯一空函数的单点集，唯一态射 $k = \\operatorname{curry}(f) : C \\to B^\\mathbf{0}$ 为常值映射（$|B^A| = ${data.exponential.expCardinality}$）`,
      nodes: [
        {
          id: "CA",
          x: 112,
          y: 44,
          w: 146,
          h: 46,
          label: "$C \\times A$",
          sublabel:
            row && sampleCheck
              ? `\`(${row.cElem}, ${sampleCheck.aElem})\``
              : `$|C\\times A|=${data.nC * data.nA}$`,
          tone: "amber",
        },
        {
          id: "BAA",
          x: 392,
          y: 44,
          w: 162,
          h: 46,
          label: "$B^A \\times A$",
          sublabel:
            row && sampleCheck
              ? `\`(f̃(${row.cElem}), ${sampleCheck.aElem})\``
              : `$|B^A|=${data.exponential.expCardinality}$`,
          tone: "accent",
        },
        {
          id: "B",
          x: 392,
          y: 162,
          w: 142,
          h: 44,
          label: `$B = ${data.B.tex}$`,
          sublabel: sampleCheck ? `输出 \`${sampleCheck.direct}\`` : `$|B|=${data.nB}$`,
          tone: "green",
        },
      ],
      edges: [
        {
          from: "CA",
          to: "BAA",
          label: "$\\operatorname{curry}(f) \\times \\operatorname{id}_A$",
          tone: "accent",
          dashed: true,
          labelOffset: [0, -18],
          labelWidth: 152,
        },
        {
          from: "BAA",
          to: "B",
          label: "$\\operatorname{eval}$",
          tone: "green",
          labelOffset: [34, 0],
          labelWidth: 56,
        },
        {
          from: "CA",
          to: "B",
          label: "$f$",
          tone: "amber",
          labelOffset: [-22, 12],
          labelWidth: 36,
        },
      ],
    };
  }, [kind, data, selectedTraceIdx]);

  return (
    <LabBox
      tag="交互实验"
      title="泛性质交换图与代数数据类型（ADT）基数算术推演台"
      note="在有限集合范畴 $\mathbf{FinSet}$ 中交互切换积、余积与指数对象，点击表格中的追踪按钮在上方矢量交换图上实时跟踪元素沿两条路径的流动"
    >
      <div className="lab-controls lab-controls--tight">
        {KIND_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`btn btn-sm ${kind === t.id ? "active" : ""}`}
            onClick={() => {
              setKind(t.id);
              setSelectedTraceIdx(0);
            }}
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

      <CommDiagram
        width={520}
        height={202}
        ariaLabel={liveDiagram.ariaLabel}
        caption={liveDiagram.caption}
        nodes={liveDiagram.nodes}
        edges={liveDiagram.edges}
      />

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
                点击下方映射按钮修改函数值，点击表格首列按钮可在上方交换图中高亮该元素的追踪轨迹：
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
                          onClick={() => {
                            cycleMapF(idx, data.nA);
                            setSelectedTraceIdx(idx);
                          }}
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
                          onClick={() => {
                            cycleMapG(idx, data.nB);
                            setSelectedTraceIdx(idx);
                          }}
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
                      <th>输入 c ∈ C（追踪）</th>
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
                      data.product.rows.map((r, rIdx) => {
                        const isActive = selectedTraceIdx % data.product.rows.length === rIdx;
                        return (
                          <tr key={r.input} className={isActive ? "cat-row-active" : ""}>
                            <td className="cat-mono">
                              <button
                                type="button"
                                className={`btn btn-sm ${isActive ? "active" : ""}`}
                                aria-pressed={isActive}
                                onClick={() => setSelectedTraceIdx(rIdx)}
                              >
                                {r.input}
                              </button>
                            </td>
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
                        );
                      })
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
              <div className="lab-note">
                点击修改两个分支处理器 f、g，点击首列追踪按钮高亮对应注入分支的交换图路径：
              </div>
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
                          onClick={() => {
                            cycleMapF(idx, data.nC);
                            setSelectedTraceIdx(idx);
                          }}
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
                          onClick={() => {
                            cycleMapG(idx, data.nC);
                            setSelectedTraceIdx(data.nA + idx);
                          }}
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
                      <th>带标签输入 x ∈ A + B（追踪）</th>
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
                      data.coproduct.rows.map((r, rIdx) => {
                        const isActive = selectedTraceIdx % data.coproduct.rows.length === rIdx;
                        return (
                          <tr key={r.taggedInput} className={isActive ? "cat-row-active" : ""}>
                            <td className="cat-mono">
                              <button
                                type="button"
                                className={`btn btn-sm ${isActive ? "active" : ""}`}
                                aria-pressed={isActive}
                                onClick={() => setSelectedTraceIdx(rIdx)}
                              >
                                {r.taggedInput}
                              </button>
                            </td>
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
                        );
                      })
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
                点击修改二元函数 <MathTex tex="f(c, a) \in B" />{" "}
                的真值表，点击首列按钮可在上方交换图中追踪对应高阶函数{" "}
                <MathTex tex="\tilde{f}(c)" /> 的求值路径：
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
                          onClick={() => {
                            cycleMapF(flatIdx, data.nB);
                            setSelectedTraceIdx(ci);
                          }}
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
                      <th>c ∈ C（追踪）</th>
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
                      data.exponential.rows.map((row, rIdx) => {
                        const isActive = selectedTraceIdx % data.exponential.rows.length === rIdx;
                        return (
                          <tr key={row.cElem} className={isActive ? "cat-row-active" : ""}>
                            <td className="cat-mono">
                              <button
                                type="button"
                                className={`btn btn-sm ${isActive ? "active" : ""}`}
                                aria-pressed={isActive}
                                onClick={() => setSelectedTraceIdx(rIdx)}
                              >
                                {row.cElem}
                              </button>
                            </td>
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
                        );
                      })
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
