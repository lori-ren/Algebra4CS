import { useMemo, useState } from "react";
import { InlineMarkdown } from "@/components/InlineMarkdown";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import { analyzeSylowOrder } from "./sylowMath";
import "./ActionSylowLabs.scss";

const PRESET_ORDERS = [12, 15, 21, 30, 35, 45, 56, 60, 72, 100];

export function SylowConstraintLab() {
  const [rawOrder, setRawOrder] = useState<string>("56");

  const parsed = Number(rawOrder);
  const validOrder = Number.isInteger(parsed) && parsed >= 2 && parsed <= 10000 ? parsed : null;

  const analysis = useMemo(
    () => (validOrder !== null ? analyzeSylowOrder(validOrder) : null),
    [validOrder]
  );

  return (
    <LabBox
      tag="交互实验"
      title="西罗（Sylow）子群个数约束与非单群判别器"
      note="$n_p \equiv 1 \pmod p,\; n_p \mid m$"
    >
      <div className="lab-controls lab-controls--tight">
        {PRESET_ORDERS.map((ord) => (
          <button
            key={ord}
            type="button"
            className={`btn btn-sm ${validOrder === ord ? "active" : ""}`}
            onClick={() => setRawOrder(String(ord))}
          >
            <MathTex tex={`|G| = ${ord}`} />
          </button>
        ))}
      </div>

      <div className="lab-controls">
        <label>
          自定义有限群阶数 <MathTex tex="n" />
          （2..10000）：{" "}
          <input
            type="number"
            className="lab-input-sm"
            min={2}
            max={10000}
            value={rawOrder}
            onChange={(e) => setRawOrder(e.target.value)}
          />
        </label>
      </div>

      {!analysis ? (
        <div className="lab-output">
          <div className="badge-bad">请输入 2 到 10000 之间的整数作为有限群阶数。</div>
        </div>
      ) : (
        <>
          <div className="lab-output">
            <div className="lab-output-heading">
              <MathTex
                tex={`|G| = ${analysis.n} = ${analysis.factors
                  .map((f) => (f.exp === 1 ? `${f.p}` : `${f.p}^{${f.exp}}`))
                  .join(" \\cdot ")}`}
              />
            </div>
            <div
              className={analysis.isGuaranteedNonSimple ? "lab-note--success" : "lab-note--accent"}
            >
              <InlineMarkdown text={analysis.verdictTitle} />
            </div>
            <div className="lab-note">
              <InlineMarkdown text={analysis.verdictDetail} />
            </div>
          </div>

          <div className="sylow-grid">
            {analysis.constraints.map((c) => (
              <div key={c.p} className={`sylow-card ${c.forcedNormal ? "sylow-card--forced" : ""}`}>
                <div className="sylow-card-head">
                  <span>
                    Sylow <MathTex tex={String(c.p)} />
                    -子群（阶 <MathTex tex={String(c.pPower)} />）
                  </span>
                  <span className={`sylow-pill ${c.forcedNormal ? "sylow-pill--ok" : ""}`}>
                    {c.forcedNormal ? "必正规" : "待定"}
                  </span>
                </div>
                <div>
                  约束：
                  <MathTex tex={`n_{${c.p}} \\equiv 1 \\pmod{${c.p}}`} /> 且{" "}
                  <MathTex tex={`n_{${c.p}} \\mid ${c.m}`} />
                </div>
                <div className="sylow-candidates">
                  合法候选：
                  <MathTex tex={`n_{${c.p}} \\in \\{${c.candidates.join(", ")}\\}`} />
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </LabBox>
  );
}
