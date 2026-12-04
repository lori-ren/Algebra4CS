import { useMemo, useState } from "react";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import { solveCrt, type CrtEquation } from "./ringMath";
import "./RingLabs.scss";

interface CrtPreset {
  id: string;
  label: string;
  note?: string;
  equations: CrtEquation[];
}

const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE_BIGINT = BigInt(Number.MIN_SAFE_INTEGER);

/** Parse an integer string strictly without IEEE-754 rounding outside safe integer bounds. */
function parseSafeIntStrict(raw: string): number | "invalid" | "out-of-range" {
  const trimmed = raw.trim();
  if (!/^[+-]?\d+$/.test(trimmed)) return "invalid";
  const bi = BigInt(trimmed);
  if (bi > MAX_SAFE_BIGINT || bi < MIN_SAFE_BIGINT) return "out-of-range";
  return Number(bi);
}

const CRT_PRESETS: CrtPreset[] = [
  {
    id: "sunzi",
    label: "《孙子算经》物不知数（3, 5, 7）",
    equations: [
      { remainder: 2, modulus: 3 },
      { remainder: 3, modulus: 5 },
      { remainder: 2, modulus: 7 },
    ],
  },
  {
    id: "z12",
    label: "Z_12 ≅ Z_3 × Z_4（经典 2 模）",
    equations: [
      { remainder: 2, modulus: 3 },
      { remainder: 1, modulus: 4 },
    ],
  },
  {
    id: "rsa-mini",
    label: "RSA-CRT 私钥运算结果重组示意（11, 13）",
    note: "此处两余数分别模拟在两个素数模数下算出的私钥幂次输出 m_p 与 m_q，经 CRT 合并为模 N = 143 的解密/签名结果。",
    equations: [
      { remainder: 7, modulus: 11 },
      { remainder: 5, modulus: 13 },
    ],
  },
  {
    id: "non-coprime",
    label: "反例：不互素模数（4, 6）",
    equations: [
      { remainder: 1, modulus: 4 },
      { remainder: 2, modulus: 6 },
    ],
  },
];

function evaluateCrtRows(
  rows: ReadonlyArray<{ remainder: string; modulus: string }>
): { ok: false; errorMessage: string } | { ok: true; result: ReturnType<typeof solveCrt> } {
  const out: CrtEquation[] = [];
  for (const row of rows) {
    const rem = parseSafeIntStrict(row.remainder);
    const mod = parseSafeIntStrict(row.modulus);
    if (rem === "out-of-range" || mod === "out-of-range") {
      return {
        ok: false,
        errorMessage:
          "输入整数超出安全整数范围（|x| ≤ 9007199254740991），为避免精度舍入请缩小数值。",
      };
    }
    if (rem === "invalid" || mod === "invalid") {
      return {
        ok: false,
        errorMessage: "请在所有输入框中填入合法整数。",
      };
    }
    out.push({ remainder: rem, modulus: mod });
  }
  return { ok: true, result: solveCrt(out) };
}

export function CrtWorkbenchLab() {
  const [rows, setRows] = useState<Array<{ remainder: string; modulus: string }>>([
    { remainder: "2", modulus: "3" },
    { remainder: "3", modulus: "5" },
    { remainder: "2", modulus: "7" },
  ]);
  const [activePresetNote, setActivePresetNote] = useState<string | null>(null);

  const evaluated = useMemo(() => evaluateCrtRows(rows), [rows]);

  const applyPreset = (preset: CrtPreset) => {
    setActivePresetNote(preset.note ?? null);
    setRows(
      preset.equations.map((eq) => ({
        remainder: String(eq.remainder),
        modulus: String(eq.modulus),
      }))
    );
  };

  const updateRow = (idx: number, field: "remainder" | "modulus", value: string) => {
    setActivePresetNote(null);
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
  };

  const addRow = () => {
    if (rows.length >= 4) return;
    setActivePresetNote(null);
    setRows((prev) => [...prev, { remainder: "1", modulus: "11" }]);
  };

  const removeRow = (idx: number) => {
    if (rows.length <= 2) return;
    setActivePresetNote(null);
    setRows((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <LabBox
      tag="交互实验"
      title="中国剩余定理（CRT）正交幂等元构造与同构求解台"
      note="$\mathbb{Z}/M\mathbb{Z} \cong \prod_i \mathbb{Z}/m_i\mathbb{Z}$"
    >
      <div className="lab-controls lab-controls--tight">
        {CRT_PRESETS.map((p) => (
          <button key={p.id} type="button" className="btn btn-sm" onClick={() => applyPreset(p)}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="crt-eq-list">
        {rows.map((row, idx) => (
          <div key={idx} className="crt-eq-row">
            <MathTex tex="x \equiv" />
            <input
              type="number"
              className="lab-input-sm"
              aria-label={`第 ${idx + 1} 个方程的余数`}
              value={row.remainder}
              onChange={(e) => updateRow(idx, "remainder", e.target.value)}
            />
            <span className="lab-field">
              <span>（模</span>
              <input
                type="number"
                className="lab-input-sm"
                aria-label={`第 ${idx + 1} 个方程的模数`}
                min={2}
                value={row.modulus}
                onChange={(e) => updateRow(idx, "modulus", e.target.value)}
              />
              <span>）</span>
            </span>
            {rows.length > 2 && (
              <button type="button" className="btn btn-sm" onClick={() => removeRow(idx)}>
                移除
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="lab-controls lab-controls--compact">
        <button type="button" className="btn btn-sm" disabled={rows.length >= 4} onClick={addRow}>
          + 增加同余方程（最多 4 个）
        </button>
      </div>

      {!evaluated.ok ? (
        <div className="lab-output">
          <div className="badge-bad">{evaluated.errorMessage}</div>
        </div>
      ) : !evaluated.result.valid ? (
        <div className="lab-output">
          <div className="badge-bad">{evaluated.result.errorMessage ?? "输入无效。"}</div>
        </div>
      ) : (
        <>
          <div className="lab-output">
            <div className="lab-output-heading">
              唯一解：
              <MathTex
                tex={`x \\equiv ${evaluated.result.solution} \\pmod{${evaluated.result.productM}}`}
              />
            </div>
            {activePresetNote && <div className="lab-note">{activePresetNote}</div>}
            <div>
              <strong>环同构：</strong>
              <MathTex
                tex={`\\mathbb{Z}_{${evaluated.result.productM}} \\cong ${evaluated.result.steps
                  .map((s) => `\\mathbb{Z}_{${s.modulus}}`)
                  .join(" \\times ")}`}
              />
            </div>
            <div className="lab-item-gap">
              <strong>正交幂等元线性重组：</strong>
              <MathTex
                tex={`x \\equiv ${evaluated.result.steps
                  .map((s) => `${s.remainder} \\cdot ${s.idempotentE}`)
                  .join(
                    " + "
                  )} \\equiv ${evaluated.result.solution} \\pmod{${evaluated.result.productM}}`}
              />
            </div>
            <div className="lab-note">
              每个基元素 <MathTex tex="e_i = M_i y_i \bmod M" /> 在第 <MathTex tex="i" /> 个分量模{" "}
              <MathTex tex="m_i" /> 余 <MathTex tex="1" />
              、在其余分量均余 <MathTex tex="0" />
              ，这组正交幂等元满足{" "}
              <MathTex tex="e_i^2 = e_i,\; e_i e_j = 0\;(i \neq j),\; \sum e_i = 1" />
              ，是环论 CRT 同构逆映射的显式构造（正如拉格朗日插值基多项式！）。
            </div>
          </div>

          <div className="scroll-x">
            <table className="crt-table">
              <thead>
                <tr>
                  <th>
                    方程 <MathTex tex="i" />
                  </th>
                  <th>
                    余数 <MathTex tex="a_i \bmod m_i" />
                  </th>
                  <th>
                    余子模 <MathTex tex="M_i = M / m_i" />
                  </th>
                  <th>
                    模逆 <MathTex tex="y_i = M_i^{-1} \bmod m_i" />
                  </th>
                  <th>
                    正交幂等元 <MathTex tex="e_i" />
                  </th>
                  <th>
                    验证 <MathTex tex="x \bmod m_i" />
                  </th>
                </tr>
              </thead>
              <tbody>
                {evaluated.result.steps.map((s) => (
                  <tr key={s.index}>
                    <td>{s.index}</td>
                    <td>
                      <MathTex tex={`${s.remainder} \\bmod ${s.modulus}`} />
                    </td>
                    <td>
                      <MathTex tex={String(s.cofactorM)} />
                    </td>
                    <td>
                      <MathTex tex={String(s.cofactorInverse)} />
                    </td>
                    <td>
                      <MathTex tex={String(s.idempotentE)} />
                    </td>
                    <td>
                      <span className="badge-ok">
                        <MathTex
                          tex={`${evaluated.result.solution % s.modulus} = ${s.remainder}`}
                        />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </LabBox>
  );
}
