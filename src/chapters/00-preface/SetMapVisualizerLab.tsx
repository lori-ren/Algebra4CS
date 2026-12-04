import { useMemo, useState } from "react";
import { InlineMarkdown } from "@/components/InlineMarkdown";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import "./SetTheoryLabs.scss";

type MapPresetKey = "bijection" | "inj-not-surj" | "surj-not-inj" | "neither";
type LabMode = "properties" | "image-intersection";

interface MapPreset {
  label: string;
  domain: string[];
  domainTex: string[];
  codomain: string[];
  codomainTex: string[];
  mapping: number[];
  defaultU1: number[];
  defaultU2: number[];
}

const PRESETS: Record<MapPresetKey, MapPreset> = {
  bijection: {
    label: "双射（$|A| = |B| = 4$）",
    domain: ["a₁", "a₂", "a₃", "a₄"],
    domainTex: ["a_1", "a_2", "a_3", "a_4"],
    codomain: ["b₁", "b₂", "b₃", "b₄"],
    codomainTex: ["b_1", "b_2", "b_3", "b_4"],
    mapping: [1, 3, 0, 2],
    defaultU1: [0, 1],
    defaultU2: [1, 2],
  },
  "inj-not-surj": {
    label: "单射、非满射",
    domain: ["a₁", "a₂", "a₃"],
    domainTex: ["a_1", "a_2", "a_3"],
    codomain: ["b₁", "b₂", "b₃", "b₄"],
    codomainTex: ["b_1", "b_2", "b_3", "b_4"],
    mapping: [0, 2, 3],
    defaultU1: [0, 1],
    defaultU2: [1, 2],
  },
  "surj-not-inj": {
    label: "满射、非单射",
    domain: ["a₁", "a₂", "a₃", "a₄"],
    domainTex: ["a_1", "a_2", "a_3", "a_4"],
    codomain: ["b₁", "b₂", "b₃"],
    codomainTex: ["b_1", "b_2", "b_3"],
    mapping: [0, 1, 1, 2],
    defaultU1: [0, 1],
    defaultU2: [2, 3],
  },
  neither: {
    label: "非单射、非满射（经典碰撞反例）",
    domain: ["-2", "-1", "1", "2"],
    domainTex: ["-2", "-1", "1", "2"],
    codomain: ["0", "1", "4", "9"],
    codomainTex: ["0", "1", "4", "9"],
    mapping: [2, 1, 1, 2],
    defaultU1: [0, 1],
    defaultU2: [2, 3],
  },
};

function nodeY(index: number, count: number): number {
  const top = 66;
  const bottom = 246;
  if (count <= 1) return (top + bottom) / 2;
  return top + ((bottom - top) * index) / (count - 1);
}

function fmtSetTex(items: string[]): string {
  return items.length === 0 ? "\\emptyset" : `\\{${items.join(", ")}\\}`;
}

// Interactive SVG diagram for set functions: injectivity/surjectivity/bijectivity and image-of-intersection counterexample.
export function SetMapVisualizerLab() {
  const [presetKey, setPresetKey] = useState<MapPresetKey>("neither");
  const [mode, setMode] = useState<LabMode>("properties");
  const [mapping, setMapping] = useState<number[]>(PRESETS.neither.mapping);
  const [selectedA, setSelectedA] = useState<number | null>(null);
  const [u1, setU1] = useState<Set<number>>(() => new Set(PRESETS.neither.defaultU1));
  const [u2, setU2] = useState<Set<number>>(() => new Set(PRESETS.neither.defaultU2));

  const preset = PRESETS[presetKey];

  const applyPreset = (key: MapPresetKey) => {
    setPresetKey(key);
    setMapping([...PRESETS[key].mapping]);
    setSelectedA(null);
    setU1(new Set(PRESETS[key].defaultU1));
    setU2(new Set(PRESETS[key].defaultU2));
  };

  const handleDomainClick = (i: number) => {
    if (mode !== "properties") return;
    setSelectedA((prev) => (prev === i ? null : i));
  };

  const handleCodomainClick = (j: number) => {
    if (mode !== "properties" || selectedA === null) return;
    setMapping((prev) => {
      const next = [...prev];
      next[selectedA] = j;
      return next;
    });
    setSelectedA(null);
  };

  const toggleInSet = (which: "u1" | "u2", idx: number) => {
    const setter = which === "u1" ? setU1 : setU2;
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const analysis = useMemo(() => {
    const preimageCounts = Array<number>(preset.codomain.length).fill(0);
    for (const target of mapping) {
      preimageCounts[target] += 1;
    }

    const collisions: number[] = [];
    const missed: number[] = [];
    preimageCounts.forEach((cnt, j) => {
      if (cnt > 1) collisions.push(j);
      if (cnt === 0) missed.push(j);
    });

    const isInjective = collisions.length === 0;
    const isSurjective = missed.length === 0;
    const isBijective = isInjective && isSurjective;

    // Image-of-intersection check (Proposition 0.2)
    const interU = [...u1].filter((i) => u2.has(i));
    const imgU1 = new Set([...u1].map((i) => mapping[i]));
    const imgU2 = new Set([...u2].map((i) => mapping[i]));
    const imgInterU = new Set(interU.map((i) => mapping[i]));
    const interImg = [...imgU1].filter((j) => imgU2.has(j));
    const interEquals =
      imgInterU.size === interImg.length && interImg.every((j) => imgInterU.has(j));

    return {
      preimageCounts,
      collisions,
      missed,
      isInjective,
      isSurjective,
      isBijective,
      interU,
      imgU1,
      imgU2,
      imgInterU,
      interImg,
      interEquals,
    };
  }, [mapping, preset.codomain.length, u1, u2]);

  return (
    <LabBox tag="交互图示" title="集合映射、单满双射与像/原像碰撞实验台">
      <div className="lab-controls lab-controls--tight">
        <button
          type="button"
          className={`btn btn-sm ${mode === "properties" ? "active" : ""}`}
          onClick={() => {
            setMode("properties");
            setSelectedA(null);
          }}
        >
          模式 1：连线改映射（单/满/双射）
        </button>
        <button
          type="button"
          className={`btn btn-sm ${mode === "image-intersection" ? "active" : ""}`}
          onClick={() => {
            setMode("image-intersection");
            setSelectedA(null);
          }}
        >
          模式 2：检验 <MathTex tex="f(U_1 \cap U_2)" /> vs <MathTex tex="f(U_1) \cap f(U_2)" />
        </button>
      </div>

      <div className="lab-controls">
        {(Object.keys(PRESETS) as MapPresetKey[]).map((key) => (
          <button
            key={key}
            type="button"
            className={`btn btn-sm ${presetKey === key ? "active" : ""}`}
            onClick={() => applyPreset(key)}
          >
            <InlineMarkdown text={PRESETS[key].label} />
          </button>
        ))}
      </div>

      <div className="setlab-grid">
        <div className="setlab-svg-wrap">
          <svg
            className="setlab-svg"
            viewBox="0 0 380 286"
            role="group"
            aria-label="集合 A 到集合 B 的映射示意图"
          >
            <defs>
              <marker
                id="setlab-arrow-default"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
              </marker>
              <marker
                id="setlab-arrow-collision"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--rose)" />
              </marker>
              <marker
                id="setlab-arrow-highlight"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--green)" />
              </marker>
              <marker
                id="setlab-arrow-muted"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--border-strong)" />
              </marker>
            </defs>

            <text x="86" y="24" textAnchor="middle" className="setlab-heading-text">
              定义域 A
            </text>
            <text x="294" y="24" textAnchor="middle" className="setlab-heading-text">
              陪域 B
            </text>

            <ellipse
              cx="86"
              cy="156"
              rx="58"
              ry="118"
              className="setlab-ellipse setlab-ellipse--domain"
            />
            <ellipse
              cx="294"
              cy="156"
              rx="58"
              ry="118"
              className="setlab-ellipse setlab-ellipse--codomain"
            />

            {mapping.map((targetJ, i) => {
              const y1 = nodeY(i, preset.domain.length);
              const y2 = nodeY(targetJ, preset.codomain.length);
              const isColliding = analysis.preimageCounts[targetJ] > 1;
              const inBoth = u1.has(i) && u2.has(i);
              const inEither = u1.has(i) || u2.has(i);
              const isSpuriousOverlap =
                mode === "image-intersection" &&
                analysis.interImg.includes(targetJ) &&
                !analysis.imgInterU.has(targetJ) &&
                inEither;

              let cls = "setlab-arrow";
              let marker = "url(#setlab-arrow-default)";
              if (mode === "properties") {
                if (isColliding) {
                  cls += " setlab-arrow--collision";
                  marker = "url(#setlab-arrow-collision)";
                }
              } else {
                if (isSpuriousOverlap) {
                  cls += " setlab-arrow--collision";
                  marker = "url(#setlab-arrow-collision)";
                } else if (inBoth) {
                  cls += " setlab-arrow--highlight";
                  marker = "url(#setlab-arrow-highlight)";
                } else if (!inEither) {
                  cls += " setlab-arrow--muted";
                  marker = "url(#setlab-arrow-muted)";
                }
              }

              return (
                <path
                  key={`edge-${i}`}
                  d={`M 108 ${y1} C 180 ${y1}, 200 ${y2}, 268 ${y2}`}
                  className={cls}
                  markerEnd={marker}
                />
              );
            })}

            {preset.domain.map((label, i) => {
              const y = nodeY(i, preset.domain.length);
              let nodeCls = "setlab-node";
              if (mode === "properties") {
                if (selectedA === i) nodeCls += " setlab-node--selected";
              } else {
                const in1 = u1.has(i);
                const in2 = u2.has(i);
                if (in1 && in2) nodeCls += " setlab-node--both";
                else if (in1) nodeCls += " setlab-node--u1";
                else if (in2) nodeCls += " setlab-node--u2";
              }
              const isInteractive = mode === "properties";
              return (
                <g
                  key={`a-${i}`}
                  className={`${nodeCls} ${isInteractive ? "" : "setlab-node--static"}`}
                  onClick={isInteractive ? () => handleDomainClick(i) : undefined}
                  onKeyDown={
                    isInteractive
                      ? (e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleDomainClick(i);
                          }
                        }
                      : undefined
                  }
                  tabIndex={isInteractive ? 0 : undefined}
                  role={isInteractive ? "button" : undefined}
                  aria-pressed={isInteractive ? selectedA === i : undefined}
                  aria-label={isInteractive ? `选择定义域元素 ${label}` : undefined}
                >
                  <circle cx="86" cy={y} r="20" />
                  <text x="86" y={y + 4} textAnchor="middle">
                    {label}
                  </text>
                </g>
              );
            })}

            {preset.codomain.map((label, j) => {
              const y = nodeY(j, preset.codomain.length);
              let nodeCls = "setlab-node";
              if (mode === "properties") {
                if (analysis.preimageCounts[j] > 1) nodeCls += " setlab-node--collision";
                else if (analysis.preimageCounts[j] === 0) nodeCls += " setlab-node--missed";
                else nodeCls += " setlab-node--hit";
              } else {
                const inInterImg = analysis.interImg.includes(j);
                const inImgInter = analysis.imgInterU.has(j);
                if (inInterImg && !inImgInter) nodeCls += " setlab-node--collision";
                else if (inImgInter) nodeCls += " setlab-node--both";
                else if (analysis.imgU1.has(j)) nodeCls += " setlab-node--u1";
                else if (analysis.imgU2.has(j)) nodeCls += " setlab-node--u2";
              }
              const isInteractive = mode === "properties";
              return (
                <g
                  key={`b-${j}`}
                  className={`${nodeCls} ${isInteractive ? "" : "setlab-node--static"}`}
                  onClick={isInteractive ? () => handleCodomainClick(j) : undefined}
                  onKeyDown={
                    isInteractive
                      ? (e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleCodomainClick(j);
                          }
                        }
                      : undefined
                  }
                  tabIndex={isInteractive ? 0 : undefined}
                  role={isInteractive ? "button" : undefined}
                  aria-disabled={isInteractive ? selectedA === null : undefined}
                  aria-label={isInteractive ? `设置目标陪域元素 ${label}` : undefined}
                >
                  <circle cx="294" cy={y} r="20" />
                  <text x="294" y={y + 4} textAnchor="middle">
                    {label}
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="setlab-legend">
            {mode === "properties" ? (
              <span>
                {selectedA !== null ? (
                  <>
                    已选中 <MathTex tex={preset.domainTex[selectedA]} />
                    ，点击右侧任意 <MathTex tex="B" /> 中元素即可重定向{" "}
                    <MathTex tex={`f(${preset.domainTex[selectedA]})`} />。
                  </>
                ) : (
                  <>
                    交互提示：先点左侧 <MathTex tex="A" /> 的节点，再点右侧 <MathTex tex="B" />{" "}
                    的节点，实时改造映射并观察碰撞/漏射变化。
                  </>
                )}
              </span>
            ) : (
              <span>
                红线表示：
                <MathTex tex="U_1" /> 与 <MathTex tex="U_2" />{" "}
                的不同元素经非单射碰撞进同一像点，导致 <MathTex tex="f(U_1) \cap f(U_2)" /> 严格大于{" "}
                <MathTex tex="f(U_1 \cap U_2)" />。
              </span>
            )}
          </div>
        </div>

        <div className="setlab-panel">
          <div className="setlab-status-row">
            <span
              className={`setlab-pill ${analysis.isInjective ? "setlab-pill--ok" : "setlab-pill--bad"}`}
            >
              单射 {analysis.isInjective ? "✓" : "✗"}
            </span>
            <span
              className={`setlab-pill ${analysis.isSurjective ? "setlab-pill--ok" : "setlab-pill--bad"}`}
            >
              满射 {analysis.isSurjective ? "✓" : "✗"}
            </span>
            <span
              className={`setlab-pill ${analysis.isBijective ? "setlab-pill--ok" : "setlab-pill--bad"}`}
            >
              双射（可逆） {analysis.isBijective ? "✓" : "✗"}
            </span>
          </div>

          {mode === "properties" ? (
            <div className="lab-output">
              <div className="lab-comment">
                当前映射：
                <MathTex
                  tex={preset.domainTex
                    .map((a, i) => `${a} \\mapsto ${preset.codomainTex[mapping[i]]}`)
                    .join(",\\quad ")}
                />
              </div>
              <div>
                <strong>
                  像集 <MathTex tex="\operatorname{Im}(f)" />：
                </strong>
                <MathTex
                  tex={fmtSetTex(
                    preset.codomainTex.filter((_, j) => analysis.preimageCounts[j] > 0)
                  )}
                />
              </div>
              {analysis.collisions.length > 0 ? (
                <div className="lab-note lab-note--danger">
                  单射失败：陪域元素{" "}
                  {analysis.collisions.map((j, idx) => {
                    const sources = preset.domainTex.filter((_, i) => mapping[i] === j);
                    return (
                      <span key={j}>
                        {idx > 0 && "；"}
                        <MathTex tex={preset.codomainTex[j]} /> 有多个原像{" "}
                        <MathTex tex={fmtSetTex(sources)} />
                      </span>
                    );
                  })}
                </div>
              ) : (
                <div className="lab-note lab-note--success">无碰撞：不同输入全部落入不同输出。</div>
              )}
              {analysis.missed.length > 0 ? (
                <div className="lab-note lab-note--danger">
                  满射失败：陪域元素{" "}
                  <MathTex tex={fmtSetTex(analysis.missed.map((j) => preset.codomainTex[j]))} />{" "}
                  的原像为空 <MathTex tex="\emptyset" />。
                </div>
              ) : (
                <div className="lab-note lab-note--success">
                  全覆盖：
                  <MathTex tex="\operatorname{Im}(f) = B" />
                  ，每个元素均有原像。
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="setlab-subset-grid">
                <div className="setlab-subset-box">
                  <h4>
                    勾选子集 <MathTex tex="U_1 \subseteq A" />
                  </h4>
                  <div className="setlab-chip-row">
                    {preset.domainTex.map((a, i) => (
                      <button
                        key={`u1-${i}`}
                        type="button"
                        className={`btn btn-sm ${u1.has(i) ? "active" : ""}`}
                        onClick={() => toggleInSet("u1", i)}
                      >
                        <MathTex tex={a} />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="setlab-subset-box">
                  <h4>
                    勾选子集 <MathTex tex="U_2 \subseteq A" />
                  </h4>
                  <div className="setlab-chip-row">
                    {preset.domainTex.map((a, i) => (
                      <button
                        key={`u2-${i}`}
                        type="button"
                        className={`btn btn-sm ${u2.has(i) ? "active" : ""}`}
                        onClick={() => toggleInSet("u2", i)}
                      >
                        <MathTex tex={a} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lab-output">
                <div>
                  <MathTex
                    tex={`U_1 \\cap U_2 = ${fmtSetTex(analysis.interU.map((i) => preset.domainTex[i]))}`}
                  />
                </div>
                <div>
                  <MathTex
                    tex={`f(U_1 \\cap U_2) = ${fmtSetTex([...analysis.imgInterU].sort().map((j) => preset.codomainTex[j]))}`}
                  />
                </div>
                <div className="lab-item-gap">
                  <MathTex
                    tex={`f(U_1) = ${fmtSetTex([...analysis.imgU1].sort().map((j) => preset.codomainTex[j]))}, \\qquad f(U_2) = ${fmtSetTex([...analysis.imgU2].sort().map((j) => preset.codomainTex[j]))}`}
                  />
                </div>
                <div>
                  <MathTex
                    tex={`f(U_1) \\cap f(U_2) = ${fmtSetTex(analysis.interImg.sort().map((j) => preset.codomainTex[j]))}`}
                  />
                </div>
                <div
                  className={`lab-note ${analysis.interEquals ? "lab-note--success" : "lab-note--danger"}`}
                >
                  {analysis.interEquals ? (
                    <>
                      本次选中子集满足 <MathTex tex="f(U_1 \cap U_2) = f(U_1) \cap f(U_2)" />
                      （仅当 <MathTex tex="f" /> 单射时才对一切子集恒成立）。
                    </>
                  ) : (
                    <>
                      等号失效！
                      <MathTex tex="f(U_1 \cap U_2) \subsetneq f(U_1) \cap f(U_2)" />
                      ——因为不同子集的元素被非单射碰撞到了同一像点！
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </LabBox>
  );
}
