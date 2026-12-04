import { useState } from "react";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import { D3_BY_KEY, D3_ELEMENTS, mulD3, type D3Key } from "./d3Math";
import "./D3Labs.scss";

export function CayleyTableLab() {
  const [selected, setSelected] = useState<{ a: D3Key; b: D3Key } | null>(null);

  const ab = selected ? mulD3(selected.a, selected.b) : null;
  const ba = selected ? mulD3(selected.b, selected.a) : null;
  const commutes = ab !== null && ab === ba;

  return (
    <LabBox
      tag="交互实验"
      title={
        <>
          <MathTex tex="D_3" /> 凯莱表（乘法表）
        </>
      }
      note="点击或键盘选择单元格"
    >
      <div className="scroll-x">
        <table className="cayley-table">
          <thead>
            <tr>
              <th>
                <MathTex tex="a \cdot b" />
              </th>
              {D3_ELEMENTS.map((col) => (
                <th key={col.key}>
                  <MathTex tex={col.tex} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {D3_ELEMENTS.map((row) => (
              <tr key={row.key}>
                <th>
                  <MathTex tex={row.tex} />
                </th>
                {D3_ELEMENTS.map((col) => {
                  const prodKey = mulD3(row.key, col.key);
                  const prodEl = D3_BY_KEY[prodKey];
                  const isMain = selected?.a === row.key && selected?.b === col.key;
                  const isSym = selected?.a === col.key && selected?.b === row.key && !isMain;
                  const cls = [
                    "cayley-cell-btn",
                    prodKey === "e" ? "hl-diag" : "",
                    isMain ? "hl-cell" : isSym ? "hl-cross" : "",
                  ]
                    .filter(Boolean)
                    .join(" ");
                  return (
                    <td key={col.key}>
                      <button
                        type="button"
                        className={cls}
                        aria-pressed={isMain}
                        aria-label={`${row.label} 乘以 ${col.label} 等于 ${prodEl.label}`}
                        title={`${row.label} · ${col.label} = ${prodEl.label}`}
                        onClick={() => setSelected({ a: row.key, b: col.key })}
                      >
                        <MathTex tex={prodEl.tex} />
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="lab-output lab-output--spaced">
        {selected && ab && ba ? (
          <>
            <div>
              <strong>正向复合：</strong>
              <MathTex
                tex={`${D3_BY_KEY[selected.a].tex} \\cdot ${D3_BY_KEY[selected.b].tex} = ${D3_BY_KEY[ab].tex}`}
              />
              （先做 <MathTex tex={D3_BY_KEY[selected.b].tex} />
              ，再做 <MathTex tex={D3_BY_KEY[selected.a].tex} />）
            </div>
            <div>
              <strong>交换对照：</strong>
              <MathTex
                tex={`${D3_BY_KEY[selected.b].tex} \\cdot ${D3_BY_KEY[selected.a].tex} = ${D3_BY_KEY[ba].tex}`}
              />
            </div>
            <div className={commutes ? "lab-note--success" : "lab-note--danger"}>
              {commutes
                ? "✓ 该对元素满足交换律（表格关于主对角线在此处对称）。"
                : "✗ 该对元素不可交换（表格关于主对角线在此处不对称）。"}
            </div>
            {ab === "e" && (
              <div className="lab-note--accent">
                ★ 乘积为单位元 <MathTex tex="e" />
                ，说明 <MathTex tex={D3_BY_KEY[selected.a].tex} /> 与{" "}
                <MathTex tex={D3_BY_KEY[selected.b].tex} /> 互为逆元。
              </div>
            )}
          </>
        ) : (
          <>
            点击或使用键盘选择表格内任意格子，系统将高亮 <MathTex tex="a \cdot b" /> 与其对称位置{" "}
            <MathTex tex="b \cdot a" />
            ，并校验该对元素是否可交换。
          </>
        )}
      </div>
    </LabBox>
  );
}
