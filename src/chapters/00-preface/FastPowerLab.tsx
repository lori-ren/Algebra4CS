import { useMemo, useState, type ChangeEvent, type ReactNode } from "react";
import { CustomSelect, type SelectOption } from "@/components/CustomSelect";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";

interface MonoidImpl<T> {
  empty: T;
  op: (a: T, b: T) => T;
  fmt: (x: T) => string;
}

type ModeKey = "modmul" | "str" | "fib" | "add" | "affine";

const MODE_OPTIONS: SelectOption<ModeKey>[] = [
  {
    value: "modmul",
    label: (
      <>
        1. 模乘法 (RSA 核心原语) — <MathTex tex="(\mathbb{Z}_{97}, \times, 1)" />
      </>
    ),
  },
  {
    value: "str",
    label: (
      <>
        2. 字符串重复 — <code>(String, +, &quot;&quot;)</code>
      </>
    ),
  },
  {
    value: "fib",
    label: (
      <>
        3. <MathTex tex="2 \times 2" /> 矩阵乘法（
        <MathTex tex="O(\log n)" /> 次乘法求斐波那契）— <MathTex tex="(M_2, \times, I)" />
      </>
    ),
  },
  {
    value: "add",
    label: (
      <>
        4. 整数加法（退化为快速乘法）— <MathTex tex="(\mathbb{Z}, +, 0)" />
      </>
    ),
  },
  {
    value: "affine",
    label: (
      <>
        5. 仿射函数复合 <MathTex tex="f(x) = 2x + 1" /> 迭代 <MathTex tex="n" /> 次 —{" "}
        <MathTex tex="(\mathrm{Fn}, \circ, \mathrm{id})" />
      </>
    ),
  },
];

function fastPower<T>(M: MonoidImpl<T>, base: T, exp: number) {
  if (!Number.isSafeInteger(exp) || exp < 0) {
    throw new RangeError("Exponent must be a non-negative safe integer.");
  }
  let result = M.empty;
  let cur = base;
  const steps: string[] = [];
  let opCount = 0;
  let n = exp;
  while (n > 0) {
    const bit = n % 2;
    const curStr = M.fmt(cur);
    let line: string;
    if (bit === 1) {
      result = M.op(result, cur);
      opCount += 1;
      line = `bit=1（cur=${curStr}）→ result = op(result, cur) = ${M.fmt(result)}`;
    } else {
      line = `bit=0（cur=${curStr}）→ 保持 result`;
    }
    n = Math.floor(n / 2);
    if (n > 0) {
      cur = M.op(cur, cur);
      opCount += 1;
      line += `；随后自乘 cur ← op(cur, cur) = ${M.fmt(cur)}`;
    }
    steps.push(line);
  }
  return { result, steps, opCount };
}

type Mat2 = [[bigint, bigint], [bigint, bigint]];

function computeMode(
  mode: ModeKey,
  exp: number
): { desc: ReactNode; steps: string[]; opCount: number; note: ReactNode } {
  switch (mode) {
    case "modmul": {
      const M: MonoidImpl<number> = { empty: 1, op: (a, b) => (a * b) % 97, fmt: String };
      const { result, steps, opCount } = fastPower(M, 5, exp);
      return {
        desc: (
          <>
            <MathTex tex="\mathrm{base} = 5,\; \mathrm{op}(a, b) = (a \cdot b) \bmod 97,\; \mathrm{empty} = 1" />
          </>
        ),
        steps,
        opCount,
        note: (
          <>
            输出：
            <MathTex tex={`5^{${exp}} \\bmod 97 = ${result}`} />
            （共执行 {opCount} 次模乘；大整数模幂即 RSA 加解密的基础运算）
          </>
        ),
      };
    }
    case "str": {
      const M: MonoidImpl<string> = {
        empty: "",
        op: (a, b) => a + b,
        fmt: (x) => `"${x.length > 24 ? `${x.slice(0, 24)}…（长度 ${x.length}）` : x}"`,
      };
      const { result, steps, opCount } = fastPower(M, "ab", exp);
      return {
        desc: 'base = "ab"，op(a, b) = a + b，empty = ""',
        steps,
        opCount,
        note: `输出：长度 ${result.length}，预览 "${result.slice(0, 32)}${result.length > 32 ? "…" : ""}"（共执行 ${opCount} 次拼接）`,
      };
    }
    case "fib": {
      const M: MonoidImpl<Mat2> = {
        empty: [
          [1n, 0n],
          [0n, 1n],
        ],
        op: (A, B) => [
          [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
          [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
        ],
        fmt: (m) => `[[${m[0][0]}, ${m[0][1]}], [${m[1][0]}, ${m[1][1]}]]`,
      };
      const { result, steps, opCount } = fastPower<Mat2>(
        M,
        [
          [1n, 1n],
          [1n, 0n],
        ],
        exp
      );
      return {
        desc: (
          <>
            <MathTex tex="\mathrm{base} = \begin{pmatrix}1 & 1 \\ 1 & 0\end{pmatrix}" />，
            <MathTex tex="\mathrm{op}" /> 为 <MathTex tex="2 \times 2" /> 矩阵乘法，
            <MathTex tex="\mathrm{empty} = I_2" />
          </>
        ),
        steps,
        opCount,
        note: (
          <>
            输出右上角即第 <MathTex tex={String(exp)} /> 项斐波那契数：
            <MathTex tex={`F(${exp}) = ${result[0][1].toString()}`} />
            （共 {steps.length} 轮循环、实际调用 {opCount} 次矩阵乘法）
          </>
        ),
      };
    }
    case "add": {
      const M: MonoidImpl<number> = { empty: 0, op: (a, b) => a + b, fmt: String };
      const { result, steps, opCount } = fastPower(M, 7, exp);
      return {
        desc: (
          <>
            <MathTex tex="\mathrm{base} = 7,\; \mathrm{op}(a, b) = a + b,\; \mathrm{empty} = 0" />
          </>
        ),
        steps,
        opCount,
        note: (
          <>
            加法幺半群上的“快速幂”等价于倍增实现的快速乘法：
            <MathTex tex={`7 \\times ${exp} = ${result}`} />
            （共 {opCount} 次加法）
          </>
        ),
      };
    }
    case "affine": {
      const M: MonoidImpl<[bigint, bigint]> = {
        empty: [1n, 0n],
        op: ([k1, b1], [k2, b2]) => [k1 * k2, k1 * b2 + b1],
        fmt: ([k, b]) => `x ↦ ${k}x + ${b}`,
      };
      const { result, steps, opCount } = fastPower<[bigint, bigint]>(M, [2n, 1n], exp);
      return {
        desc: (
          <>
            <MathTex tex="f(x) = 2x + 1" />
            ，以 <MathTex tex="(k, b)" /> 表示 <MathTex tex="kx + b" />
            ；复合 <MathTex tex="(k_1, b_1) \circ (k_2, b_2) = (k_1 k_2,\; k_1 b_2 + b_1)" />，
            <MathTex tex="\mathrm{empty} = (1, 0)" />
          </>
        ),
        steps,
        opCount,
        note: (
          <>
            函数自复合 <MathTex tex={String(exp)} /> 次：
            <MathTex tex={`f^{(${exp})}(x) = ${result[0].toString()}x + ${result[1].toString()}`} />
            （共 {opCount} 次函数复合）
          </>
        ),
      };
    }
  }
}

export function FastPowerLab() {
  const [mode, setMode] = useState<ModeKey>("modmul");
  const [expInput, setExpInput] = useState<string>("10");
  const [exp, setExp] = useState<number>(10);
  const [inputError, setInputError] = useState<string | null>(null);

  const handleExpChange = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setExpInput(raw);
    if (raw.trim() === "") {
      setInputError("请输入 0 至 40 之间的整数指数（当前暂按上一有效值展示）。");
      return;
    }
    const parsed = e.target.valueAsNumber;
    if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 0 || parsed > 40) {
      setInputError("指数需为 0 至 40 之间的整数（不支持小数、越界或非法数值）。");
      return;
    }
    setInputError(null);
    setExp(parsed);
  };

  const data = useMemo(() => computeMode(mode, exp), [mode, exp]);

  return (
    <LabBox
      tag="交互实验"
      title={
        <>
          同一套 <code>fastPower</code> 驱动五种代数结构
        </>
      }
      note="可运行"
    >
      <div className="lab-controls">
        <span className="lab-field">
          <span>选择代数实现：</span>
          <CustomSelect
            value={mode}
            options={MODE_OPTIONS}
            onChange={setMode}
            ariaLabel="选择代数实现"
          />
        </span>
        <label>
          指数 <MathTex tex="n" />：{" "}
          <input
            className="lab-input-sm"
            type="number"
            min={0}
            max={40}
            step={1}
            value={expInput}
            onChange={handleExpChange}
          />
        </label>
      </div>
      {inputError && <div className="badge-bad">{inputError}</div>}

      <div className="lab-output">
        <div className="lab-comment">// {data.desc}</div>
        <div>
          <strong>
            执行轨迹（共 {data.steps.length} 轮循环、实际调用 {data.opCount} 次二元运算，朴素实现需{" "}
            {exp} 次）：
          </strong>
        </div>
        <div className="lab-trace">
          {data.steps.length > 0
            ? data.steps.map((s, i) => (
                <div key={i}>
                  步骤 {i + 1}: {s}
                </div>
              ))
            : "exp = 0 → 直接返回单位元 empty（0 次运算）"}
        </div>
        <div className="lab-note--success">{data.note}</div>
      </div>
    </LabBox>
  );
}
