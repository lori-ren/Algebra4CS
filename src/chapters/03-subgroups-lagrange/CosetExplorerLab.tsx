import { useMemo, useState } from "react";
import { LabBox } from "@/components/LabBox";
import { COSET_GROUPS, computeCosets, partitionsMatch } from "./subgroupMath";
import "./SubgroupLabs.scss";

export function CosetExplorerLab() {
  const [groupId, setGroupId] = useState<"Z12" | "D3" | "D4">("D3");
  const [subgroupId, setSubgroupId] = useState<string>("d3-ref");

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
  const leftLabel = isAdditive ? "左陪集划分 g + H" : "左陪集划分 gH";
  const rightLabel = isAdditive ? "右陪集划分 H + g" : "右陪集划分 Hg";

  const handleGroupChange = (nextId: "Z12" | "D3" | "D4") => {
    setGroupId(nextId);
    const nextGroup = COSET_GROUPS.find((g) => g.id === nextId) ?? COSET_GROUPS[0];
    setSubgroupId(nextGroup.subgroups[0].id);
  };

  return (
    <LabBox title="🧩 交互实验：左陪集 gH 与右陪集 Hg 划分对照浏览器" tag="拉格朗日等分">
      <div className="lab-controls lab-controls--tight">
        {COSET_GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            className={`btn btn-sm ${g.id === group.id ? "active" : ""}`}
            onClick={() => handleGroupChange(g.id)}
          >
            {g.name}
          </button>
        ))}
      </div>

      <div className="lab-controls">
        <label>
          选择子群 H：{" "}
          <select value={subgroup.id} onChange={(e) => setSubgroupId(e.target.value)}>
            {group.subgroups.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="lab-output">
        <div>
          <strong>拉格朗日等式核验：</strong>
          |G| = {group.order} = [G : H] · |H| ={" "}
          <span className="text-accent text-strong">{leftCosets.length}</span> ×{" "}
          <span className="text-accent text-strong">{subgroup.elements.length}</span>
          （每个陪集大小严格相等）
        </div>
        <div className={samePartition ? "lab-note--success" : "lab-note--danger"}>
          {samePartition
            ? "✓ 左陪集划分与右陪集划分完全重合（满足第 4 章“正规子群”条件，可将陪集块良定义地乘成商群 G/H）。"
            : "✗ 左陪集划分与右陪集划分不重合（高亮红框表示该块未出现在另一侧划分中，第 4 章将看到这类子群无法良定义陪集乘法）。"}
        </div>
        <div className="lab-note">{subgroup.note}</div>
      </div>

      <div className="coset-columns">
        <div className="coset-panel">
          <div className="coset-panel-head">
            <span>{leftLabel}</span>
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
                  代表元 g ∈ {`{${block.reps.join(", ")}}`}（任选其一均得此块）
                </div>
                <div className="coset-chips">
                  {block.members.map((m) => (
                    <span key={m} className="coset-chip">
                      {m}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="coset-panel">
          <div className="coset-panel-head">
            <span>{rightLabel}</span>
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
                  代表元 g ∈ {`{${block.reps.join(", ")}}`}（任选其一均得此块）
                </div>
                <div className="coset-chips">
                  {block.members.map((m) => (
                    <span key={m} className="coset-chip">
                      {m}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </LabBox>
  );
}
