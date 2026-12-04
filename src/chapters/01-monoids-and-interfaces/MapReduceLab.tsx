import { useMemo, useState } from "react";
import { LabBox } from "@/components/LabBox";
import "./MonoidLabs.scss";

type OpMode = "sum" | "mul" | "str" | "sub" | "avg" | "avg_fix" | "float";

const NUM_SAMPLES = [
  [10, 4, 2, 8],
  [100, 30, 10, 5],
  [7, 3, 9, 1],
];

const STR_SAMPLES = [
  ["Al", "ge", "br", "a!"],
  ["Ma", "pR", "ed", "uce"],
  ["Mo", "no", "id", "s!"],
];

interface EvalResult {
  items: string[];
  l1: string;
  l2: string;
  leftRes: string;
  p1: string;
  p2: string;
  parRes: string;
  rightRes: string;
  ok: boolean;
  explain: string;
}

function evaluate<T>(
  items: T[],
  op: (a: T, b: T) => T,
  fmt: (x: T) => string,
  eq: (a: T, b: T) => boolean,
  explain: string
): EvalResult {
  const [a, b, c, d] = items;
  const l1 = op(a, b);
  const l2 = op(l1, c);
  const leftRes = op(l2, d);

  const p1 = op(a, b);
  const p2 = op(c, d);
  const parRes = op(p1, p2);

  const r1 = op(c, d);
  const r2 = op(b, r1);
  const rightRes = op(a, r2);

  return {
    items: items.map(fmt),
    l1: fmt(l1),
    l2: fmt(l2),
    leftRes: fmt(leftRes),
    p1: fmt(p1),
    p2: fmt(p2),
    parRes: fmt(parRes),
    rightRes: fmt(rightRes),
    ok: eq(leftRes, parRes) && eq(parRes, rightRes),
    explain,
  };
}

export function MapReduceLab() {
  const [mode, setMode] = useState<OpMode>("sum");
  const [sampleIdx, setSampleIdx] = useState(0);

  const res = useMemo<EvalResult>(() => {
    const nums = NUM_SAMPLES[sampleIdx % NUM_SAMPLES.length];
    const strs = STR_SAMPLES[sampleIdx % STR_SAMPLES.length];

    switch (mode) {
      case "sum":
        return evaluate(
          nums,
          (a, b) => a + b,
          String,
          (a, b) => a === b,
          "加法满足结合律，任意括号划分与分片拓扑均产出完全一致的结果。"
        );
      case "mul":
        return evaluate(
          nums,
          (a, b) => a * b,
          String,
          (a, b) => a === b,
          "乘法满足结合律，平衡树并行归约与顺序扫描严格等价。"
        );
      case "str":
        return evaluate(
          strs,
          (a, b) => a + b,
          (x) => `"${x}"`,
          (a, b) => a === b,
          "字符串拼接不可交换，但结合律成立。只要最终按原始分片顺序拼接，即可安全并发执行。"
        );
      case "sub":
        return evaluate(
          nums,
          (a, b) => a - b,
          String,
          (a, b) => a === b,
          "减法破坏结合律：((a-b)-c)-d = a-b-c-d，而 (a-b)-(c-d) = a-b-c+d，符号发生翻转。"
        );
      case "avg":
        return evaluate(
          nums,
          (a, b) => (a + b) / 2,
          (x) => Number(x.toFixed(4)).toString(),
          (a, b) => Math.abs(a - b) < 1e-9,
          "标量平均破坏结合律：左折叠隐式分配了权重 (1/8, 1/8, 1/4, 1/2)，平衡树分配了均等权重 (1/4, 1/4, 1/4, 1/4)。"
        );
      case "avg_fix":
        return evaluate(
          nums.map((x) => ({ sum: x, count: 1 })),
          (a, b) => ({ sum: a.sum + b.sum, count: a.count + b.count }),
          (x) => `(${x.sum}, n=${x.count}) ⇒ avg=${(x.sum / x.count).toFixed(2)}`,
          (a, b) => a.sum === b.sum && a.count === b.count,
          "升维为 (sum, count) 后重新满足结合律，三种括号策略产出完全一致的聚合状态。"
        );
      case "float":
        return evaluate(
          [1e16, 1, 1, -1e16],
          (a, b) => a + b,
          String,
          (a, b) => a === b,
          "实数加法满足结合律，但 IEEE-754 float64 受限于 53 位尾数精度（1e16 + 1 === 1e16），在工程上破坏了结合律。分布式浮点汇总出现幽灵误差往往源于此处。"
        );
    }
  }, [mode, sampleIdx]);

  return (
    <LabBox title="🔀 交互实验：哪些运算支持安全 MapReduce？" tag="结合律检测">
      <div className="lab-controls">
        <label>
          选择运算：{" "}
          <select value={mode} onChange={(e) => setMode(e.target.value as OpMode)}>
            <option value="sum">加法 (ℤ, +, 0) — 合法 Monoid</option>
            <option value="mul">乘法 (ℤ, ×, 1) — 合法 Monoid</option>
            <option value="str">字符串拼接 (String, +, &quot;&quot;) — 非交换合法 Monoid</option>
            <option value="sub">减法 (ℤ, -, 0) — 违反结合律</option>
            <option value="avg">直接平均 avg(a, b) = (a+b)/2 — 违反结合律</option>
            <option value="avg_fix">升维修复平均：二元组 (sum, count) — 合法 Monoid</option>
            <option value="float">IEEE 754 浮点数加法 — 有限精度导致的结合律破缺</option>
          </select>
        </label>
        <button className="btn btn-sm" type="button" onClick={() => setSampleIdx((i) => i + 1)}>
          切换测试样本
        </button>
      </div>

      <div className="lab-output">
        <div>
          <strong>输入序列：</strong>[{res.items.join(", ")}]
        </div>
        <div className="mr-tree-grid">
          <div className="mr-tree-card">
            <h4>策略 A：单机左折叠 (((a ∘ b) ∘ c) ∘ d)</h4>
            <div>1. a ∘ b = {res.l1}</div>
            <div>2. (a ∘ b) ∘ c = {res.l2}</div>
            <div>
              3. 最终结果 = <strong>{res.leftRes}</strong>
            </div>
          </div>
          <div className="mr-tree-card">
            <h4>策略 B：双机并行 MapReduce (a ∘ b) ∘ (c ∘ d)</h4>
            <div>Worker 1: a ∘ b = {res.p1}</div>
            <div>Worker 2: c ∘ d = {res.p2}</div>
            <div>
              Reduce 汇总 = <strong>{res.parRes}</strong>
            </div>
          </div>
        </div>
        <div className="lab-section-gap">
          <div>
            附加校验：右折叠 a ∘ (b ∘ (c ∘ d)) = <strong>{res.rightRes}</strong>
          </div>
          <div className={`lab-item-gap ${res.ok ? "badge-ok" : "badge-bad"}`}>
            {res.ok
              ? "✅ 三种结合顺序结果一致，支持安全并行归约。"
              : "❌ 结果分歧，结合律失效，无法直接并行归约。"}
          </div>
          <div className="lab-note">{res.explain}</div>
        </div>
      </div>
    </LabBox>
  );
}
