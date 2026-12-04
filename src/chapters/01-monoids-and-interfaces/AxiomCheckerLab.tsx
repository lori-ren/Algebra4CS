import { useMemo, useState, type ReactNode } from "react";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import "./MonoidLabs.scss";

interface Preset {
  label: ReactNode;
  names: [string, string, string];
  table: number[][];
}

const PRESETS: Record<string, Preset> = {
  add3: {
    label: (
      <>
        模 3 加法 <MathTex tex="(a + b) \bmod 3" />
      </>
    ),
    names: ["0", "1", "2"],
    table: [
      [0, 1, 2],
      [1, 2, 0],
      [2, 0, 1],
    ],
  },
  mul3: {
    label: (
      <>
        模 3 乘法 <MathTex tex="(a \times b) \bmod 3" />
      </>
    ),
    names: ["0", "1", "2"],
    table: [
      [0, 0, 0],
      [0, 1, 2],
      [0, 2, 1],
    ],
  },
  max: {
    label: (
      <>
        取最大值 <MathTex tex="\max(a, b)" />
      </>
    ),
    names: ["0", "1", "2"],
    table: [
      [0, 1, 2],
      [1, 1, 2],
      [2, 2, 2],
    ],
  },
  left: {
    label: (
      <>
        左投影 <MathTex tex="(a, b) \mapsto a" />
      </>
    ),
    names: ["0", "1", "2"],
    table: [
      [0, 0, 0],
      [1, 1, 1],
      [2, 2, 2],
    ],
  },
  rps: {
    label: "石头剪刀布（胜者）",
    names: ["✊", "✌️", "🖐️"],
    table: [
      [0, 0, 2],
      [0, 1, 1],
      [2, 1, 2],
    ],
  },
};

export function AxiomCheckerLab() {
  const [names, setNames] = useState<[string, string, string]>(["0", "1", "2"]);
  const [table, setTable] = useState<number[][]>([
    [0, 1, 2],
    [1, 2, 0],
    [2, 0, 1],
  ]);

  const applyPreset = (key: string) => {
    const p = PRESETS[key];
    setNames([...p.names]);
    setTable(p.table.map((row) => [...row]));
  };

  const cycleCell = (i: number, j: number) => {
    setTable((prev) =>
      prev.map((row, r) => row.map((v, c) => (r === i && c === j ? (v + 1) % 3 : v)))
    );
  };

  const report = useMemo(() => {
    const op = (a: number, b: number) => table[a][b];

    let assocFail: { a: number; b: number; c: number; lhs: number; rhs: number } | null = null;
    outer: for (let a = 0; a < 3; a++) {
      for (let b = 0; b < 3; b++) {
        for (let c = 0; c < 3; c++) {
          if (op(op(a, b), c) !== op(a, op(b, c))) {
            assocFail = { a, b, c, lhs: op(op(a, b), c), rhs: op(a, op(b, c)) };
            break outer;
          }
        }
      }
    }

    let commFail: { a: number; b: number; ab: number; ba: number } | null = null;
    outer2: for (let a = 0; a < 3; a++) {
      for (let b = a + 1; b < 3; b++) {
        if (op(a, b) !== op(b, a)) {
          commFail = { a, b, ab: op(a, b), ba: op(b, a) };
          break outer2;
        }
      }
    }

    const leftIdentities: number[] = [];
    const rightIdentities: number[] = [];
    for (let e = 0; e < 3; e++) {
      let isLeft = true;
      let isRight = true;
      for (let a = 0; a < 3; a++) {
        if (op(e, a) !== a) isLeft = false;
        if (op(a, e) !== a) isRight = false;
      }
      if (isLeft) leftIdentities.push(e);
      if (isRight) rightIdentities.push(e);
    }
    const identity = leftIdentities.find((e) => rightIdentities.includes(e)) ?? -1;

    let hasAllInv = false;
    let invMissing = -1;
    if (!assocFail && identity !== -1) {
      hasAllInv = true;
      for (let a = 0; a < 3; a++) {
        let found = false;
        for (let b = 0; b < 3; b++) {
          if (op(a, b) === identity && op(b, a) === identity) {
            found = true;
            break;
          }
        }
        if (!found) {
          hasAllInv = false;
          invMissing = a;
          break;
        }
      }
    }

    let verdict = "原群 (Magma)";
    if (!assocFail) {
      verdict = "半群 (Semigroup)";
      if (identity !== -1) {
        verdict = "幺半群 (Monoid)";
        if (hasAllInv) {
          verdict = commFail ? "群 (Group)" : "交换群 / 阿贝尔群 (Abelian Group)";
        }
      }
    }

    return {
      assocFail,
      commFail,
      identity,
      leftIdentities,
      rightIdentities,
      hasAllInv,
      invMissing,
      verdict,
    };
  }, [table]);

  const n = (i: number) => names[i];

  return (
    <LabBox tag="交互实验" title="3 元有限集合公理检测器" note="点击格子可编辑">
      <div className="lab-controls">
        {Object.entries(PRESETS).map(([key, p]) => (
          <button key={key} className="btn btn-sm" type="button" onClick={() => applyPreset(key)}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="checker-layout">
        <table className="checker-table">
          <thead>
            <tr>
              <th>
                <MathTex tex="\circ" />
              </th>
              {names.map((label, j) => (
                <th key={j}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.map((row, i) => (
              <tr key={i}>
                <th>{names[i]}</th>
                {row.map((val, j) => (
                  <td key={j}>
                    <button
                      type="button"
                      className="btn btn-sm checker-cell-btn"
                      title="点击循环切换该格结果"
                      onClick={() => cycleCell(i, j)}
                    >
                      {names[val]}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        <div className="lab-output checker-report">
          <div className="lab-output-heading">判定结果：{report.verdict}</div>
          <div className="axiom-row">
            <span>
              1. 封闭性（输出落回 <MathTex tex="S" /> 内）
            </span>
            <span className="badge-ok">✓ 成立</span>
          </div>
          <div className="axiom-row">
            <span>2. 结合律（穷举 27 组三元组）</span>
            {!report.assocFail ? (
              <span className="badge-ok">✓ 全部通过</span>
            ) : (
              <span className="badge-bad">
                ✗ ({n(report.assocFail.a)} <MathTex tex="\circ" /> {n(report.assocFail.b)}){" "}
                <MathTex tex="\circ" /> {n(report.assocFail.c)} = {n(report.assocFail.lhs)}{" "}
                <MathTex tex="\neq" /> {n(report.assocFail.a)} <MathTex tex="\circ" /> (
                {n(report.assocFail.b)} <MathTex tex="\circ" /> {n(report.assocFail.c)}) ={" "}
                {n(report.assocFail.rhs)}
              </span>
            )}
          </div>
          <div className="axiom-row">
            <span>3. 单位元</span>
            {report.identity !== -1 ? (
              <span className="badge-ok">
                ✓ 存在双边单位元，
                <MathTex tex="e =" /> {n(report.identity)}
              </span>
            ) : report.leftIdentities.length > 0 ? (
              <span className="badge-bad">
                ✗ 无双边单位元（仅有左单位元：{report.leftIdentities.map(n).join(", ")}）
              </span>
            ) : report.rightIdentities.length > 0 ? (
              <span className="badge-bad">
                ✗ 无双边单位元（仅有右单位元：{report.rightIdentities.map(n).join(", ")}）
              </span>
            ) : (
              <span className="badge-bad">✗ 不存在</span>
            )}
          </div>
          <div className="axiom-row">
            <span>4. 逆元（下章核心：群）</span>
            {report.assocFail ? (
              <span className="text-faint">— 结合律未通过，未进入幺半群/群层级</span>
            ) : report.identity === -1 ? (
              <span className="text-faint">— 无双边单位元，逆元无定义</span>
            ) : report.hasAllInv ? (
              <span className="badge-ok">✓ 全员可逆</span>
            ) : (
              <span className="badge-bad">✗ 元素 {n(report.invMissing)} 无逆元</span>
            )}
          </div>
          <div className="axiom-row">
            <span>附：交换律</span>
            {!report.commFail ? (
              <span className="badge-ok">✓ 成立</span>
            ) : (
              <span className="text-amber">
                ✗ {n(report.commFail.a)} <MathTex tex="\circ" /> {n(report.commFail.b)} ={" "}
                {n(report.commFail.ab)} <MathTex tex="\neq" /> {n(report.commFail.b)}{" "}
                <MathTex tex="\circ" /> {n(report.commFail.a)} = {n(report.commFail.ba)}
              </span>
            )}
          </div>
        </div>
      </div>
    </LabBox>
  );
}
