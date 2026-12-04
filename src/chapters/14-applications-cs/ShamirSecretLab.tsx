import { useMemo, useState } from "react";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import { computeShamirSharing } from "./cryptoMath";
import "./AppLabs.scss";

const PRIME_OPTIONS = [17, 47, 97, 257];
const TOTAL_SHARE_OPTIONS = [4, 5, 6];
const COEFF_PRESETS: Array<{ label: string; coeffs: number[] }> = [
  { label: "固定系数 (13, 7, 19)", coeffs: [13, 7, 19] },
  { label: "固定系数 (29, 41, 5)", coeffs: [29, 41, 5] },
  { label: "固定系数 (3, 11, 23)", coeffs: [3, 11, 23] },
];

export function ShamirSecretLab() {
  const [prime, setPrime] = useState<number>(97);
  const [secret, setSecret] = useState<number>(13);
  const [threshold, setThreshold] = useState<number>(3);
  const [totalShares, setTotalShares] = useState<number>(5);
  const [coeffIdx, setCoeffIdx] = useState<number>(0);
  const [selectedXs, setSelectedXs] = useState<number[]>([1, 2, 4]);

  const data = useMemo(
    () =>
      computeShamirSharing(
        prime,
        secret,
        threshold,
        totalShares,
        COEFF_PRESETS[coeffIdx].coeffs,
        selectedXs
      ),
    [prime, secret, threshold, totalShares, coeffIdx, selectedXs]
  );

  const toggleShare = (x: number) => {
    setSelectedXs((prev) =>
      prev.includes(x) ? prev.filter((v) => v !== x) : [...prev, x].sort((a, b) => a - b)
    );
  };

  const handleThresholdChange = (k: number) => {
    setThreshold(k);
    if (totalShares < k) {
      setTotalShares(k);
    }
  };

  const handleTotalSharesChange = (n: number) => {
    setTotalShares(n);
    if (threshold > n) {
      setThreshold(n);
    }
    setSelectedXs((prev) => prev.filter((x) => x <= n));
  };

  const polyTex = data.coeffs
    .map((c, idx) => (idx === 0 ? `${c}` : idx === 1 ? `${c}x` : `${c}x^{${idx}}`))
    .join(" + ");

  return (
    <LabBox
      tag="交互实验"
      title="Shamir $(k, n)$ 秘密共享与有限域拉格朗日插值沙盒"
      note="使用固定系数预设演示素域 $\mathbb{F}_p$ 上 $k-1$ 次多项式的份额生成与 $x = 0$ 拉格朗日插值（实际协议中非恒定系数须在 $\mathbb{F}_p$ 上独立均匀随机抽样并对持有者保密，才能获得信息论完美保密性）"
    >
      <div className="lab-controls lab-controls--tight">
        {PRIME_OPTIONS.map((p) => (
          <button
            key={p}
            type="button"
            className={`btn btn-sm ${prime === p ? "active" : ""}`}
            onClick={() => {
              setPrime(p);
              setSecret((s) => s % p);
            }}
          >
            素域 <MathTex tex={`\\mathbb{F}_{${p}}`} />
          </button>
        ))}
        {[2, 3, 4].map((k) => (
          <button
            key={k}
            type="button"
            className={`btn btn-sm ${threshold === k ? "active" : ""}`}
            onClick={() => handleThresholdChange(k)}
          >
            门限 k = {k}
          </button>
        ))}
        {TOTAL_SHARE_OPTIONS.map((n) => (
          <button
            key={n}
            type="button"
            className={`btn btn-sm ${totalShares === n ? "active" : ""}`}
            onClick={() => handleTotalSharesChange(n)}
          >
            总份额 n = {n}
          </button>
        ))}
        {COEFF_PRESETS.map((cp, idx) => (
          <button
            key={cp.label}
            type="button"
            className={`btn btn-sm ${coeffIdx === idx ? "active" : ""}`}
            onClick={() => setCoeffIdx(idx)}
          >
            {cp.label}
          </button>
        ))}
      </div>

      <div className="app-card">
        <div className="app-grid">
          <div>
            <div className="app-card-title">
              秘密值 <MathTex tex={`s = f(0) = ${data.coeffs[0]} \\in \\mathbb{F}_{${prime}}`} />
            </div>
            <div className="lab-controls lab-controls--tight">
              {[7, 13, 42, 85].map((cand) => {
                const v = cand % prime;
                return (
                  <button
                    key={cand}
                    type="button"
                    className={`btn btn-sm ${data.coeffs[0] === v ? "active" : ""}`}
                    onClick={() => setSecret(v)}
                  >
                    s = {v}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <div className="app-card-title">
              演示用固定系数多项式（次数 ≤ {data.threshold - 1}）
            </div>
            <div className="app-mono">
              <MathTex tex={`f(x) = ${polyTex} \\pmod{${prime}}`} />
            </div>
          </div>
        </div>

        <div className="app-card-title">
          点击勾选参与恢复的份额（当前已选 {data.selected.length} 份 / 门限 k = {data.threshold}{" "}
          份，总计 n = {totalShares} 份）：
        </div>
        <div className="app-share-row">
          {data.shares.map((sh) => {
            const picked = selectedXs.includes(sh.x);
            return (
              <button
                key={sh.x}
                type="button"
                className={`app-share-chip ${picked ? "is-selected" : ""}`}
                onClick={() => toggleShare(sh.x)}
              >
                份额 #{sh.x}: ({sh.x}, {sh.y}) {picked ? "✓" : ""}
              </button>
            );
          })}
        </div>

        <div className="scroll-x">
          <table className="app-table">
            <thead>
              <tr>
                <th>已选份额 (xᵢ, yᵢ)</th>
                <th>
                  拉格朗日基值 <MathTex tex="L_i(0) \bmod p" />
                </th>
                <th>
                  加权贡献 <MathTex tex="y_i L_i(0) \bmod p" />
                </th>
              </tr>
            </thead>
            <tbody>
              {data.terms.length === 0 ? (
                <tr>
                  <td colSpan={3} className="lab-comment">
                    尚未勾选份额，无插值计算结果。
                  </td>
                </tr>
              ) : (
                data.terms.map((t) => (
                  <tr key={t.x}>
                    <td className="app-mono">
                      ({t.x}, {t.y})
                    </td>
                    <td className="app-mono">{t.basisAtZero}</td>
                    <td className="app-mono">{t.contribution}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="lab-section-gap">
          <span
            className={`app-pill ${data.enoughShares && data.matchesSecret ? "app-pill--ok" : "app-pill--bad"}`}
          >
            {data.recoveredAtZero === null
              ? "尚无插值结果（请至少勾选 1 份份额）"
              : data.enoughShares
                ? `已达门限（${data.selected.length} ≥ ${data.threshold}）：唯一插值恢复 f(0) = ${data.recoveredAtZero}（与秘密 ${data.coeffs[0]} 一致 ✓）`
                : `份额不足（${data.selected.length} < ${data.threshold}）：低次插值候选常数项为 ${data.recoveredAtZero}（秘密尚未唯一确定${
                    data.matchesSecret
                      ? "；该固定样本下候选值恰好碰巧等于真实秘密，但在随机秘密系数模型下所有候选值等似然、无恢复保证"
                      : data.selected.length === data.threshold - 1
                        ? "，每个候选秘密各存在唯一一个次数 < k 的相容多项式"
                        : `，每个候选秘密各有 ${prime}^${data.threshold - data.selected.length - 1} 个次数 < k 的相容多项式`
                  }）`}
          </span>
        </div>
      </div>
    </LabBox>
  );
}
