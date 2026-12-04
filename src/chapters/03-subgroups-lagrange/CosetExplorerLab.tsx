import { useMemo, useState } from "react";
import { CustomSelect } from "@/components/CustomSelect";
import { LabBox } from "@/components/LabBox";
import { MathTex, MathText } from "@/components/MathTex";
import { COSET_GROUPS, computeCosets, groupElementToTex, partitionsMatch } from "./subgroupMath";
import "./SubgroupLabs.scss";

export function CosetExplorerLab() {
  const [groupId, setGroupId] = useState<"Z12" | "D3" | "D4">("D3");
  const [subgroupId, setSubgroupId] = useState<string>("d3-ref");
  const [selectedLeftIdx, setSelectedLeftIdx] = useState<number>(1);

  const group = COSET_GROUPS.find((g) => g.id === groupId) ?? COSET_GROUPS[1];
  const subgroup = group.subgroups.find((s) => s.id === subgroupId) ?? group.subgroups[0];

  const { leftCosets, rightCosets, samePartition, leftKeySet, rightKeySet } = useMemo(() => {
    const left = computeCosets(group, subgroup.elements, "left");
    const right = computeCosets(group, subgroup.elements, "right");
    return {
      leftCosets: left,
      rightCosets: right,
      samePartition: partitionsMatch(left, right),
      leftKeySet: new Set(left.map((b) => b.key)),
      rightKeySet: new Set(right.map((b) => b.key)),
    };
  }, [group, subgroup]);

  const isAdditive = group.id === "Z12";

  const safeLeftIdx = selectedLeftIdx < leftCosets.length ? selectedLeftIdx : 0;
  const activeCoset = leftCosets[safeLeftIdx] ?? leftCosets[0];
  const activeRep = activeCoset?.reps[0] ?? group.elements[0];
  const activeRepTex = groupElementToTex(activeRep);

  const handleGroupChange = (nextId: "Z12" | "D3" | "D4") => {
    setGroupId(nextId);
    const nextGroup = COSET_GROUPS.find((g) => g.id === nextId) ?? COSET_GROUPS[0];
    setSubgroupId(nextGroup.subgroups[0].id);
    setSelectedLeftIdx(1);
  };

  return (
    <LabBox
      tag="交互实验"
      title={
        <>
          左陪集 <MathTex tex="gH" /> 与右陪集 <MathTex tex="Hg" /> 划分对照浏览器
        </>
      }
      note="拉格朗日等分"
    >
      <div className="lab-controls lab-controls--tight">
        {COSET_GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            className={`btn btn-sm ${g.id === group.id ? "active" : ""}`}
            onClick={() => handleGroupChange(g.id)}
          >
            <MathTex tex={g.nameTex} />
            {g.nameSuffix}
          </button>
        ))}
      </div>

      <div className="lab-controls">
        <span className="lab-field">
          <span>
            选择子群 <MathTex tex="H" />：
          </span>
          <CustomSelect
            value={subgroup.id}
            options={group.subgroups.map((s) => ({
              value: s.id,
              label: (
                <>
                  <MathTex tex={s.labelTex} />
                  <MathText text={s.labelSuffix} />
                </>
              ),
            }))}
            onChange={setSubgroupId}
            ariaLabel="选择子群 H"
          />
        </span>
      </div>

      <div className="lab-output">
        <div>
          <strong>拉格朗日等式核验：</strong>
          <MathTex
            tex={`|G| = ${group.order} = [G : H] \\cdot |H| = ${leftCosets.length} \\times ${subgroup.elements.length}`}
          />
          （每个陪集大小严格相等）
        </div>
        <div className={samePartition ? "lab-note--success" : "lab-note--danger"}>
          {samePartition ? (
            <>
              ✓ 左陪集划分与右陪集划分完全重合（满足第 4
              章“正规子群”条件，可将陪集块良定义地乘成商群 <MathTex tex="G/H" />
              ）。
            </>
          ) : (
            "✗ 左陪集划分与右陪集划分不重合（高亮红框表示该块未出现在另一侧划分中，第 4 章将看到这类子群无法良定义陪集乘法）。"
          )}
        </div>
        <div className="lab-note">
          <MathText text={subgroup.note} />
        </div>
      </div>

      <div className="coset-columns">
        <div className="coset-panel">
          <div className="coset-panel-head">
            <span>
              左陪集划分 <MathTex tex={isAdditive ? "g + H" : "gH"} />
            </span>
            <span className="text-faint">{leftCosets.length} 块</span>
          </div>
          {leftCosets.map((block) => {
            const matched = rightKeySet.has(block.key);
            return (
              <div
                key={block.key}
                className={`coset-block ${samePartition ? "coset-block--match" : matched ? "" : "coset-block--diff"}`}
              >
                <div className="coset-block-label">
                  代表元{" "}
                  <MathTex tex={`g \\in \\{${block.reps.map(groupElementToTex).join(", ")}\\}`} />
                  （任选其一均得此块）
                </div>
                <div className="coset-chips">
                  {block.members.map((m) => (
                    <span key={m} className="coset-chip">
                      <MathTex tex={groupElementToTex(m)} />
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="coset-panel">
          <div className="coset-panel-head">
            <span>
              右陪集划分 <MathTex tex={isAdditive ? "H + g" : "Hg"} />
            </span>
            <span className="text-faint">{rightCosets.length} 块</span>
          </div>
          {rightCosets.map((block) => {
            const matched = leftKeySet.has(block.key);
            return (
              <div
                key={block.key}
                className={`coset-block ${samePartition ? "coset-block--match" : matched ? "" : "coset-block--diff"}`}
              >
                <div className="coset-block-label">
                  代表元{" "}
                  <MathTex tex={`g \\in \\{${block.reps.map(groupElementToTex).join(", ")}\\}`} />
                  （任选其一均得此块）
                </div>
                <div className="coset-chips">
                  {block.members.map((m) => (
                    <span key={m} className="coset-chip">
                      <MathTex tex={groupElementToTex(m)} />
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {activeCoset && (
        <div className="coset-bijection-box">
          <div className="coset-bijection-head">
            <span>
              拉格朗日等势性图解：左平移双射{" "}
              <MathTex
                tex={
                  isAdditive
                    ? `h \\mapsto ${activeRepTex} + h`
                    : `h \\mapsto ${activeRepTex} \\cdot h`
                }
              />
              （点击切换目标左陪集）
            </span>
            <div className="coset-bijection-tabs">
              {leftCosets.map((blk, idx) => {
                const repTex = groupElementToTex(blk.reps[0]);
                return (
                  <button
                    key={blk.key}
                    type="button"
                    className={`btn btn-sm ${idx === safeLeftIdx ? "active" : ""}`}
                    onClick={() => setSelectedLeftIdx(idx)}
                  >
                    <MathTex tex={isAdditive ? `${repTex} + H` : `${repTex}H`} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="coset-svg-wrap">
            <svg
              className="coset-svg"
              viewBox={`0 0 380 ${Math.max(120, subgroup.elements.length * 42 + 44)}`}
              role="img"
              aria-label={`从子群 H 到左陪集 ${isAdditive ? `${activeRep} + H` : `${activeRep}H`} 的左平移双射图`}
            >
              <defs>
                <marker
                  id="coset-bij-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
                </marker>
              </defs>
              <text x="84" y="22" textAnchor="middle" className="coset-svg-title">
                子群 H（|H| = {subgroup.elements.length}）
              </text>
              <text x="296" y="22" textAnchor="middle" className="coset-svg-title">
                左陪集 {isAdditive ? `${activeRep} + H` : `${activeRep}H`}（
                {isAdditive ? "|g + H|" : "|gH|"} = {activeCoset.members.length}）
              </text>
              {subgroup.elements.map((h, i) => {
                const y = 52 + i * 40;
                const target = group.mul(activeRep, h);
                return (
                  <g key={h}>
                    <line
                      x1="112"
                      y1={y}
                      x2="264"
                      y2={y}
                      className="coset-svg-arrow"
                      markerEnd="url(#coset-bij-arrow)"
                    />
                    <text x="190" y={y - 6} textAnchor="middle" className="coset-svg-op">
                      {isAdditive ? `${activeRep} + ${h}` : `${activeRep} · ${h}`}
                    </text>
                    <g className="coset-svg-node">
                      <rect x="56" y={y - 14} width="54" height="28" rx="7" />
                      <text x="83" y={y + 4} textAnchor="middle">
                        {h}
                      </text>
                    </g>
                    <g className="coset-svg-node coset-svg-node--target">
                      <rect x="270" y={y - 14} width="54" height="28" rx="7" />
                      <text x="297" y={y + 4} textAnchor="middle">
                        {target}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}
    </LabBox>
  );
}
