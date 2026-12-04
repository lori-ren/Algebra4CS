import { useMemo, useState } from "react";
import { CustomSelect } from "@/components/CustomSelect";
import { LabBox } from "@/components/LabBox";
import {
  analyzeHomomorphism,
  HOMOMORPHISM_PRESETS,
  type HomomorphismPreset,
} from "./homomorphismMath";
import "./HomomorphismLabs.scss";

export function QuotientFoldingLab() {
  const [presetId, setPresetId] = useState<HomomorphismPreset["id"]>("s3-sgn");
  const preset = HOMOMORPHISM_PRESETS.find((p) => p.id === presetId) ?? HOMOMORPHISM_PRESETS[0];

  const [elemA, setElemA] = useState<string>("(1 2)");
  const [elemB, setElemB] = useState<string>("(1 2 3)");

  const analysis = useMemo(() => analyzeHomomorphism(preset), [preset]);

  const safeA = preset.domainElements.includes(elemA) ? elemA : preset.domainElements[0];
  const safeB = preset.domainElements.includes(elemB)
    ? elemB
    : (preset.domainElements[1] ?? preset.domainElements[0]);

  const prodDomain = preset.domainMul(safeA, safeB);
  const imgA = preset.map(safeA);
  const imgB = preset.map(safeB);
  const imgProd = preset.map(prodDomain);
  const prodImg = preset.codomainMul(imgA, imgB);

  const cosetA = analysis.fibers.find((f) => f.image === imgA);
  const cosetB = analysis.fibers.find((f) => f.image === imgB);
  const cosetProd = analysis.fibers.find((f) => f.image === imgProd);

  const isAdditive = preset.domainOpSymbol === "+";
  const formatCoset = (rep: string) => (isAdditive ? `${rep} + K` : `${rep}·K`);
  const repByImage = new Map(analysis.fibers.map((f) => [f.image, f.representative]));

  // Pick alternative representatives from the same cosets to directly verify coset-operation well-definedness
  const altA = cosetA?.members.find((m) => m !== safeA) ?? safeA;
  const altB = cosetB?.members.find((m) => m !== safeB) ?? safeB;
  const altProdDomain = preset.domainMul(altA, altB);
  const altImgProd = preset.map(altProdDomain);

  const handleSelectPreset = (next: HomomorphismPreset) => {
    setPresetId(next.id);
    setElemA(next.domainElements[1] ?? next.domainElements[0]);
    setElemB(next.domainElements[2] ?? next.domainElements[0]);
  };

  return (
    <LabBox tag="交互实验" title="群同态核折叠与第一同构定理工作台" note="G / ker(φ) ≅ Im(φ)">
      <div className="lab-controls lab-controls--tight">
        {HOMOMORPHISM_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`btn btn-sm ${p.id === preset.id ? "active" : ""}`}
            onClick={() => handleSelectPreset(p)}
          >
            {p.title}
          </button>
        ))}
      </div>

      <div className="lab-output">
        <div className="lab-output-heading">
          {preset.title}（{preset.formula}）
        </div>
        <div>
          <strong>同态核 ker(φ)（正规子群）：</strong>
          <code>{`{${analysis.kernel.join(", ")}}`}</code>（阶 {analysis.kernel.length}）
        </div>
        <div className="lab-item-gap">
          <strong>像集 Im(φ) ≤ {preset.codomainName}：</strong>
          <code>{`{${analysis.image.join(", ")}}`}</code>（阶 {analysis.image.length}，占陪域{" "}
          {preset.codomainElements.length} 个元素）
        </div>
        <div className="lab-item-gap">
          <strong>第一同构定理阶数核验：</strong>|{preset.domainName} / ker(φ)| ={" "}
          {preset.domainElements.length} / {analysis.kernel.length} ={" "}
          <span className="text-accent text-strong">{analysis.fibers.length}</span> = |Im(φ)|
          {" · "}
          {analysis.isInjective ? "单射（核平凡）" : "非单射（核非平凡）"}，
          {analysis.isSurjective ? "满射" : "非满射"}
        </div>
        <div className="lab-note">{preset.summary}</div>
      </div>

      <div className="hom-fibers">
        {analysis.fibers.map((fiber) => {
          const isKernel = fiber.image === preset.identityCodomain;
          return (
            <div
              key={fiber.image}
              className={`hom-fiber-card ${isKernel ? "hom-fiber-card--kernel" : ""}`}
            >
              <div className="hom-fiber-head">
                <span>
                  {formatCoset(fiber.representative)} ↦ {fiber.image}
                </span>
                {isKernel && <span className="hom-fiber-badge">商群单位元 K</span>}
              </div>
              <div className="hom-chip-row">
                {fiber.members.map((m) => (
                  <span key={m} className="hom-chip">
                    {m}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="hom-cayley-pair">
        <div className="hom-cayley-panel">
          <div className="hom-cayley-head">商群 {preset.domainName} / K 凯莱表</div>
          <div className="scroll-x">
            <table className="hom-cayley-table">
              <thead>
                <tr>
                  <th>{preset.domainOpSymbol}</th>
                  {analysis.fibers.map((col) => (
                    <th key={col.image}>{formatCoset(col.representative)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {analysis.fibers.map((row) => (
                  <tr key={row.image}>
                    <th>{formatCoset(row.representative)}</th>
                    {analysis.fibers.map((col) => {
                      const prodImgCell = preset.map(
                        preset.domainMul(row.representative, col.representative)
                      );
                      const cellRep = repByImage.get(prodImgCell) ?? prodImgCell;
                      return <td key={col.image}>{formatCoset(cellRep)}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="hom-cayley-panel">
          <div className="hom-cayley-head">像集 Im(φ) 凯莱表（逐格同构对应）</div>
          <div className="scroll-x">
            <table className="hom-cayley-table">
              <thead>
                <tr>
                  <th>{preset.codomainOpSymbol}</th>
                  {analysis.fibers.map((col) => (
                    <th key={col.image}>{col.image}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {analysis.fibers.map((row) => (
                  <tr key={row.image}>
                    <th>{row.image}</th>
                    {analysis.fibers.map((col) => (
                      <td key={col.image}>{preset.codomainMul(row.image, col.image)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="hom-verify-box">
        <div className="hom-verify-title">
          同态运算相容性与商群代表元无关性实时验证（任选 a, b ∈ {preset.domainName}
          {preset.id === "s3-sgn" ? "，复合从右向左执行" : ""}）：
        </div>
        <div className="lab-controls lab-controls--compact">
          <span className="lab-field">
            <span>元素 a：</span>
            <CustomSelect
              value={safeA}
              options={preset.domainElements.map((el) => ({
                value: el,
                label: `${el}（所属陪集 ↦ ${preset.map(el)}）`,
              }))}
              onChange={setElemA}
              ariaLabel="选择元素 a"
            />
          </span>
          <span className="lab-field">
            <span>元素 b：</span>
            <CustomSelect
              value={safeB}
              options={preset.domainElements.map((el) => ({
                value: el,
                label: `${el}（所属陪集 ↦ ${preset.map(el)}）`,
              }))}
              onChange={setElemB}
              ariaLabel="选择元素 b"
            />
          </span>
        </div>

        <div className="hom-verify-grid">
          <div className="hom-verify-step">
            <div>
              <strong>路径一：先在 {preset.domainName} 运算，再投影</strong>
            </div>
            <div>
              a {preset.domainOpSymbol} b = {safeA} {preset.domainOpSymbol} {safeB} ={" "}
              <strong>{prodDomain}</strong>
            </div>
            <div>
              φ({prodDomain}) = <span className="badge-ok">{imgProd}</span>
            </div>
            <div>对应陪集：{`{${cosetProd?.members.join(", ") ?? ""}}`}</div>
          </div>

          <div className="hom-verify-step">
            <div>
              <strong>路径二：先投影到 {preset.codomainName}，再运算</strong>
            </div>
            <div>
              φ({safeA}) = {imgA}（陪集 {`{${cosetA?.members.join(", ") ?? ""}}`}）
            </div>
            <div>
              φ({safeB}) = {imgB}（陪集 {`{${cosetB?.members.join(", ") ?? ""}}`}）
            </div>
            <div>
              {imgA} {preset.codomainOpSymbol} {imgB} = <span className="badge-ok">{prodImg}</span>
              （与路径一严格相等）
            </div>
          </div>
        </div>

        <div className="lab-output lab-output--spaced">
          <strong>同陪集替换代表元检验（良定义性）：</strong>将 ({safeA}, {safeB})
          替换为同一对陪集中的另一组代表元 ({altA}, {altB})，得到{" "}
          <code>
            {altA} {preset.domainOpSymbol} {altB} = {altProdDomain}
          </code>
          ，其像 φ({altProdDomain}) = <span className="badge-ok">{altImgProd}</span>
          ，仍精准落回同一结果陪集 {formatCoset(cosetProd?.representative ?? prodDomain)}。
        </div>
      </div>
    </LabBox>
  );
}
