import { useMemo, useState, type ReactNode } from "react";
import { CustomSelect, type SelectOption } from "@/components/CustomSelect";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import "./MonoidLabs.scss";

type OpMode = "sum" | "mul" | "str" | "sub" | "avg" | "avg_fix" | "float";

const OP_MODE_OPTIONS: SelectOption<OpMode>[] = [
  {
    value: "sum",
    label: (
      <>
        加法 <MathTex tex="(\mathbb{Z}, +, 0)" /> — 合法 Monoid
      </>
    ),
  },
  {
    value: "mul",
    label: (
      <>
        乘法 <MathTex tex="(\mathbb{Z}, \times, 1)" /> — 合法 Monoid
      </>
    ),
  },
  {
    value: "str",
    label: (
      <>
        字符串拼接 <code>(String, +, &quot;&quot;)</code> — 非交换合法 Monoid
      </>
    ),
  },
  {
    value: "sub",
    label: (
      <>
        减法 <MathTex tex="(\mathbb{Z}, -)" /> — 违反结合律（且无双边单位元）
      </>
    ),
  },
  {
    value: "avg",
    label: (
      <>
        直接平均 <MathTex tex="\mathrm{avg}(a, b) = (a + b) / 2" /> — 违反结合律
      </>
    ),
  },
  {
    value: "avg_fix",
    label: (
      <>
        升维修复平均：二元组 <MathTex tex="(\mathrm{sum}, \mathrm{count})" /> — 合法 Monoid
      </>
    ),
  },
  { value: "float", label: "IEEE 754 binary64 浮点加法 — 舍入破坏结合律" },
];

const NUM_SAMPLES = [
  [10, 4, 2, 8],
  [100, 30, 10, 5],
  [7, 3, 9, 1],
];

const BIGINT_SAMPLES: bigint[][] = NUM_SAMPLES.map((row) => row.map((x) => BigInt(x)));

const STR_SAMPLES = [
  ["Al", "ge", "br", "a!"],
  ["Ma", "pR", "ed", "uce"],
  ["Mo", "no", "id", "s!"],
];

const FLOAT_SAMPLES = [
  [1e16, 1, -1e16, 1],
  [1e17, 5, -1e17, 5],
  [1e18, 50, -1e18, 50],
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
  sampleMatch: boolean;
  globallyAssociative: boolean;
  explain: ReactNode;
}

function evaluate<T>(
  items: T[],
  op: (a: T, b: T) => T,
  fmt: (x: T) => string,
  eq: (a: T, b: T) => boolean,
  globallyAssociative: boolean,
  explain: ReactNode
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
    sampleMatch: eq(leftRes, parRes) && eq(parRes, rightRes),
    globallyAssociative,
    explain,
  };
}

export function MapReduceLab() {
  const [mode, setMode] = useState<OpMode>("sum");
  const [sampleIdx, setSampleIdx] = useState(0);

  const res = useMemo<EvalResult>(() => {
    const nums = NUM_SAMPLES[sampleIdx % NUM_SAMPLES.length];
    const bigNums = BIGINT_SAMPLES[sampleIdx % BIGINT_SAMPLES.length];
    const strs = STR_SAMPLES[sampleIdx % STR_SAMPLES.length];

    switch (mode) {
      case "sum":
        return evaluate(
          bigNums,
          (a, b) => a + b,
          String,
          (a, b) => a === b,
          true,
          "数学结论：任意精度整数加法（此处以 BigInt 精确计算）全局满足结合律，任意括号划分与分片拓扑均产出完全一致的结果。"
        );
      case "mul":
        return evaluate(
          bigNums,
          (a, b) => a * b,
          String,
          (a, b) => a === b,
          true,
          "数学结论：任意精度整数乘法（此处以 BigInt 精确计算）全局满足结合律，平衡树并行归约与顺序扫描严格等价。"
        );
      case "str":
        return evaluate(
          strs,
          (a, b) => a + b,
          (x) => `"${x}"`,
          (a, b) => a === b,
          true,
          "数学结论：字符串拼接不可交换，但全局满足结合律。只要最终按原始分片顺序拼接，即可安全并发执行。"
        );
      case "sub":
        return evaluate(
          bigNums,
          (a, b) => a - b,
          String,
          (a, b) => a === b,
          false,
          <>
            数学结论：减法不满足结合律：
            <MathTex tex="((a - b) - c) - d = a - b - c - d" />
            ，而 <MathTex tex="(a - b) - (c - d) = a - b - c + d" />
            ，符号发生翻转。
          </>
        );
      case "avg":
        return evaluate(
          nums,
          (a, b) => (a + b) / 2,
          (x) => Number(x.toFixed(4)).toString(),
          (a, b) => Math.abs(a - b) < 1e-9,
          false,
          <>
            数学结论：标量平均不满足结合律：左折叠隐式分配了权重{" "}
            <MathTex tex="(\tfrac{1}{8}, \tfrac{1}{8}, \tfrac{1}{4}, \tfrac{1}{2})" />
            ，平衡树分配了均等权重{" "}
            <MathTex tex="(\tfrac{1}{4}, \tfrac{1}{4}, \tfrac{1}{4}, \tfrac{1}{4})" />。
          </>
        );
      case "avg_fix":
        return evaluate(
          bigNums.map((x) => ({ sum: x, count: 1n })),
          (a, b) => ({ sum: a.sum + b.sum, count: a.count + b.count }),
          (x) =>
            x.count === 0n
              ? "(0, n=0) ⇒ 空聚合，均值未定义"
              : `(${x.sum}, n=${x.count}) ⇒ avg=${(Number(x.sum) / Number(x.count)).toFixed(2)}`,
          (a, b) => a.sum === b.sum && a.count === b.count,
          true,
          <>
            数学结论：载体为 <MathTex tex="\mathbb{Z} \times \mathbb{N}" /> 的直积幺半群{" "}
            <MathTex tex="(\mathrm{sum}, \mathrm{count})" />
            （此处用 <code>BigInt</code> 精确聚合），单位元为空分片状态 <MathTex tex="e = (0, 0)" />
            （与任意分片 <MathTex tex="(s, n)" /> 合并均满足{" "}
            <MathTex tex="(0, 0) + (s, n) = (s, n) + (0, 0) = (s, n)" />
            ，均值仅在最终 <MathTex tex="\mathrm{count} > 0" /> 时计算；若{" "}
            <MathTex tex="\mathrm{count} = 0" />{" "}
            则均值未定义）。该直积运算全局满足结合律，任意并行拆分与顺序折叠产出完全一致的聚合状态（注：若底层求和改回浮点数，舍入破坏结合律的问题仍会保留）。
          </>
        );
      case "float": {
        // In IEEE-754 binary64, adding a small value to +/- 10^k (k >= 16) rounds away the low bits,
        // so left-fold produces the small value while balanced and right-fold cancel the large terms to 0.
        const floats = FLOAT_SAMPLES[sampleIdx % FLOAT_SAMPLES.length];
        return evaluate(
          floats,
          (a, b) => a + b,
          String,
          (a, b) => a === b,
          false,
          "数学结论：IEEE-754 binary64 浮点数加法受限于 53 位有效尾数精度，大数吃掉小数尾数导致全局不满足结合律：不同加括号方式产出不同结果。"
        );
      }
    }
  }, [mode, sampleIdx]);

  return (
    <LabBox tag="交互实验" title="哪些运算支持安全 MapReduce？" note="结合律检测">
      <div className="lab-controls">
        <span className="lab-field">
          <span>选择运算：</span>
          <CustomSelect
            value={mode}
            options={OP_MODE_OPTIONS}
            onChange={setMode}
            ariaLabel="选择运算"
          />
        </span>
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
            <h4>
              策略 A：单机左折叠 <MathTex tex="(((a \circ b) \circ c) \circ d)" />
            </h4>
            <div>
              1. <MathTex tex="a \circ b =" /> {res.l1}
            </div>
            <div>
              2. <MathTex tex="(a \circ b) \circ c =" /> {res.l2}
            </div>
            <div>
              3. 最终结果 = <strong>{res.leftRes}</strong>
            </div>
          </div>
          <div className="mr-tree-card">
            <h4>
              策略 B：双机并行 MapReduce <MathTex tex="(a \circ b) \circ (c \circ d)" />
            </h4>
            <div>
              工作节点 1：
              <MathTex tex="a \circ b =" /> {res.p1}
            </div>
            <div>
              工作节点 2：
              <MathTex tex="c \circ d =" /> {res.p2}
            </div>
            <div>
              Reduce 汇总 = <strong>{res.parRes}</strong>
            </div>
          </div>
        </div>
        <div className="lab-section-gap">
          <div>
            附加校验：右折叠 <MathTex tex="a \circ (b \circ (c \circ d)) =" />{" "}
            <strong>{res.rightRes}</strong>
          </div>
          <div className={`lab-item-gap ${res.sampleMatch ? "badge-ok" : "badge-bad"}`}>
            {res.sampleMatch
              ? "✓ 本样本所比较的三种括号方式结果一致（注：单个样本一致仅作必要检验，全局是否可并行仍取决于结合律证明）。"
              : "✗ 本样本三种括号方式结果分歧，已直接构成结合律失效的反例。"}
          </div>
          <div className={`lab-item-gap ${res.globallyAssociative ? "badge-ok" : "badge-bad"}`}>
            {res.globallyAssociative
              ? "全局性质：结合律成立，可按任意括号树安全并行归约。"
              : "全局性质：结合律不成立，任意重分组无法保证与原括号结构结果一致（必须保留预先约定的求值树）。"}
          </div>
          <div className="lab-note">{res.explain}</div>
        </div>
      </div>
    </LabBox>
  );
}
