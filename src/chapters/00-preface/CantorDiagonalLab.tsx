import { useMemo, useState } from "react";
import { LabBox } from "@/components/LabBox";
import "./SetTheoryLabs.scss";

const DEFAULT_TABLE = [
  [1, 0, 1, 1, 0],
  [0, 1, 0, 1, 1],
  [1, 1, 0, 0, 1],
  [0, 0, 1, 1, 0],
  [1, 0, 0, 1, 0],
];

// Interactive Cantor diagonalization proof visualizer: flip any cell in f(n) and watch D stay distinct from every row.
export function CantorDiagonalLab() {
  const [table, setTable] = useState<number[][]>(() => DEFAULT_TABLE.map((row) => [...row]));

  const diagonal = useMemo(() => table.map((row, i) => (row[i] === 1 ? 0 : 1)), [table]);

  const toggleCell = (rowIdx: number, colIdx: number) => {
    setTable((prev) =>
      prev.map((row, r) => (r === rowIdx ? row.map((v, c) => (c === colIdx ? 1 - v : v)) : row))
    );
  };

  const resetTable = () => setTable(DEFAULT_TABLE.map((row) => [...row]));

  const randomizeTable = () => {
    setTable((prev) =>
      prev.map((row, r) => row.map((_, c) => ((r * 3 + c * 5 + prev[r][c] + 1) % 2 === 0 ? 1 : 0)))
    );
  };

  const fmtSubset = (bits: number[]) => {
    const members = bits.map((b, i) => (b === 1 ? String(i) : null)).filter(Boolean);
    return members.length === 0 ? "∅" : `{${members.join(", ")}}`;
  };

  return (
    <LabBox title="🧪 证明图解：康托尔对角线法（点击任意格子挑战反证构造 D）" tag="证明实验">
      <div className="lab-controls">
        <button type="button" className="btn btn-sm" onClick={randomizeTable}>
          翻牌变换 f(n) 列表
        </button>
        <button type="button" className="btn btn-sm" onClick={resetTable}>
          重置默认表
        </button>
        <span className="lab-note">
          假设满射 f : ℕ → P(ℕ) 企图列出全部子集（下表截取前 5 行与前 5 列 0..4
          的特征向量窗口），点击任意格子修改列表：
        </span>
      </div>

      <div className="cantor-table-wrap scroll-x">
        <table className="cantor-table">
          <thead>
            <tr>
              <th>序号 n</th>
              <th>0 ∈ f(n)?</th>
              <th>1 ∈ f(n)?</th>
              <th>2 ∈ f(n)?</th>
              <th>3 ∈ f(n)?</th>
              <th>4 ∈ f(n)?</th>
              <th>截断窗口 f(n) ∩ {"{0..4}"}</th>
              <th>与对角集 D 的矛盾点</th>
            </tr>
          </thead>
          <tbody>
            {table.map((row, r) => (
              <tr key={r}>
                <th>f({r})</th>
                {row.map((val, c) => {
                  const isDiag = r === c;
                  return (
                    <td key={c}>
                      <button
                        type="button"
                        className={`cantor-cell ${isDiag ? "cantor-cell--diag" : ""}`}
                        onClick={() => toggleCell(r, c)}
                        aria-label={`切换 f(${r}) 是否包含 ${c}`}
                      >
                        {val}
                      </button>
                    </td>
                  );
                })}
                <td className="cantor-subset">{fmtSubset(row)}</td>
                <td className="cantor-diff">
                  元素 {r}：f({r}) 为 {row[r]}，D 为 <strong>{diagonal[r]}</strong> ≠
                </td>
              </tr>
            ))}
            <tr className="cantor-d-row">
              <th>D = {"{n | n∉f(n)}"}</th>
              {diagonal.map((bit, c) => (
                <td key={c}>
                  <span className="cantor-d-bit">{bit}</span>
                </td>
              ))}
              <td className="cantor-subset">
                D ∩ {"{0..4}"} = {fmtSubset(diagonal)}
              </td>
              <td className="cantor-diff">与前 5 行至少在第 n 位相反！</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="lab-output lab-output--spaced">
        <div>
          <strong>对角反证集 D（前 5 位截断窗口）：</strong>
          特征向量 <code>({diagonal.join(", ")}, …)</code>，即{" "}
          <code>
            D ∩ {"{0..4}"} = {fmtSubset(diagonal)}
          </code>
        </div>
        <div className="lab-note lab-note--success">
          无论你如何点击修改窗口中 f(0) ~ f(4) 的任意格子，D 都会把主对角线上的每个比特取反（0 ↔
          1）；推广到全体自然数，对任意 n ∈ ℕ 同样按 n ∈ D ⟺ n ∉ f(n) 定义 D 的第 n 位，因此 D
          与列表中的每一行 f(n) 至少在元素 n 处不同，绝不可能出现在 f 的任何一行中！
        </div>
      </div>
    </LabBox>
  );
}
