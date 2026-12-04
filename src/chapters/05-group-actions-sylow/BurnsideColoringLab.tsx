import { useMemo, useState } from "react";
import { CustomSelect } from "@/components/CustomSelect";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import { computeBurnsidePolygon } from "./sylowMath";
import "./ActionSylowLabs.scss";

export function BurnsideColoringLab() {
  const [n, setN] = useState<number>(4);
  const [colors, setColors] = useState<number>(2);
  const [allowFlip, setAllowFlip] = useState<boolean>(true);

  const result = useMemo(
    () => computeBurnsidePolygon(n, colors, allowFlip),
    [n, colors, allowFlip]
  );

  const totalRaw = BigInt(colors) ** BigInt(n);

  return (
    <LabBox tag="交互实验" title="Burnside 引理正多边形对称染色计数器" note="轨道平均不动点">
      <div className="lab-controls">
        <span className="lab-field">
          <span>
            正多边形顶点数 <MathTex tex="n" />：
          </span>
          <CustomSelect
            value={n}
            options={[3, 4, 5, 6, 7, 8].map((v) => ({ value: v, label: `正 ${v} 边形` }))}
            onChange={setN}
            ariaLabel="选择正多边形顶点数 n"
          />
        </span>

        <span className="lab-field">
          <span>
            可用颜色数 <MathTex tex="k" />：
          </span>
          <CustomSelect
            value={colors}
            options={[2, 3, 4, 5].map((c) => ({ value: c, label: `${c} 种颜色` }))}
            onChange={setColors}
            ariaLabel="选择可用颜色数 k"
          />
        </span>

        <button
          type="button"
          className={`btn btn-sm ${!allowFlip ? "active" : ""}`}
          onClick={() => setAllowFlip(false)}
        >
          仅旋转 <MathTex tex={`C_${n}`} />
          （项链）
        </button>
        <button
          type="button"
          className={`btn btn-sm ${allowFlip ? "active" : ""}`}
          onClick={() => setAllowFlip(true)}
        >
          旋转+翻转 <MathTex tex={`D_${n}`} />
          （手链）
        </button>
      </div>

      <div className="lab-output">
        <div className="lab-output-heading">
          本质不同的染色方案数（轨道数 <MathTex tex={`|X / G| = ${result.orbitCount.toString()}`} />
          ）
        </div>
        <div>
          <strong>Burnside 均值公式：</strong>
          <MathTex
            tex={`|X / G| = \\frac{1}{|G|} \\sum_{g \\in G} |X^g| = \\frac{${result.totalFixed.toString()}}{${result.groupOrder}} = ${result.orbitCount.toString()}`}
          />
        </div>
        <div className="lab-item-gap">
          <strong>原始标号染色总数：</strong>
          <MathTex tex={`${colors}^{${n}} = ${totalRaw.toString()}`} />
          （对称群阶 <MathTex tex={`|G| = ${result.groupOrder}`} />）
        </div>
      </div>

      <div className="scroll-x">
        <table className="burnside-table">
          <thead>
            <tr>
              <th>
                群元素 <MathTex tex="g" />
              </th>
              <th>
                顶点轮换数 <MathTex tex="c(g)" />
              </th>
              <th>
                不动点染色数 <MathTex tex="|X^g| = k^{c(g)}" />
              </th>
            </tr>
          </thead>
          <tbody>
            {result.rows.map((row) => (
              <tr key={row.key}>
                <td>
                  <MathTex tex={row.tex} />
                  {row.suffix}
                </td>
                <td>{row.cycleCount}</td>
                <td>
                  <MathTex tex={`${colors}^{${row.cycleCount}} = ${row.fixedPoints.toString()}`} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </LabBox>
  );
}
