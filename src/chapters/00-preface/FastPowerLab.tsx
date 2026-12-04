import { useMemo, useState } from "react";
import { LabBox } from "@/components/LabBox";

interface MonoidImpl<T> {
  empty: T;
  op: (a: T, b: T) => T;
  fmt: (x: T) => string;
}

type ModeKey = "modmul" | "str" | "fib" | "add" | "affine";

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
    if (n % 2 === 1) {
      result = M.op(result, cur);
      opCount += 1;
      steps.push(`bit=1 → result = op(result, cur) = ${M.fmt(result)}`);
    } else {
      steps.push("bit=0 → 保持 result，仅对 cur 执行自乘");
    }
    n = Math.floor(n / 2);
    if (n > 0) {
      cur = M.op(cur, cur);
      opCount += 1;
    }
  }
  return { result, steps, opCount };
}

type Mat2 = [[bigint, bigint], [bigint, bigint]];

function computeMode(mode: ModeKey, exp: number) {
  switch (mode) {
    case "modmul": {
      const M: MonoidImpl<number> = { empty: 1, op: (a, b) => (a * b) % 97, fmt: String };
      const { result, steps, opCount } = fastPower(M, 5, exp);
      return {
        desc: "base = 5，op(a, b) = (a * b) % 97，empty = 1",
        steps,
        opCount,
        note: `输出：5^${exp} mod 97 = ${result}（共执行 ${opCount} 次模乘；大整数模幂即 RSA 加解密的基础运算）`,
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
        desc: "base = [[1,1],[1,0]]，op = 2×2 矩阵乘法，empty = 单位矩阵 I",
        steps,
        opCount,
        note: `输出右上角即第 ${exp} 项斐波那契数：F(${exp}) = ${result[0][1]}（共 ${steps.length} 轮循环、实际调用 ${opCount} 次矩阵乘法）`,
      };
    }
    case "add": {
      const M: MonoidImpl<number> = { empty: 0, op: (a, b) => a + b, fmt: String };
      const { result, steps, opCount } = fastPower(M, 7, exp);
      return {
        desc: "base = 7，op(a, b) = a + b，empty = 0",
        steps,
        opCount,
        note: `加法幺半群上的“快速幂”等价于倍增实现的快速乘法：7 × ${exp} = ${result}（共 ${opCount} 次加法）`,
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
        desc: "f(x) = 2x + 1，以 (k, b) 表示 kx+b；复合 (k1,b1)∘(k2,b2) = (k1*k2, k1*b2+b1)，empty = (1, 0)",
        steps,
        opCount,
        note: `函数自复合 ${exp} 次：f^(${exp})(x) = ${result[0]}x + ${result[1]}（共 ${opCount} 次函数复合）`,
      };
    }
  }
}

export function FastPowerLab() {
  const [mode, setMode] = useState<ModeKey>("modmul");
  const [exp, setExp] = useState<number>(10);

  const clampedExp = Math.max(0, Math.min(40, Number.isNaN(exp) ? 0 : exp));
  const data = useMemo(() => computeMode(mode, clampedExp), [mode, clampedExp]);

  return (
    <LabBox
      title={
        <>
          ⚡ 交互实验：同一套 <code>fastPower</code> 驱动五种代数结构
        </>
      }
      tag="可运行"
    >
      <div className="lab-controls">
        <label>
          选择代数实现：{" "}
          <select value={mode} onChange={(e) => setMode(e.target.value as ModeKey)}>
            <option value="modmul">1. 模乘法 (RSA 核心原语) — (ℤ_97, ×, 1)</option>
            <option value="str">2. 字符串重复 — (String, +, &quot;&quot;)</option>
            <option value="fib">3. 2×2 矩阵乘法（O(log n) 次乘法求斐波那契）— (Mat2, ×, I)</option>
            <option value="add">4. 整数加法（退化为快速乘法）— (ℤ, +, 0)</option>
            <option value="affine">5. 仿射函数复合 f(x)=2x+1 迭代 n 次 — (Fn, ∘, id)</option>
          </select>
        </label>
        <label>
          指数 n：{" "}
          <input
            className="lab-input-sm"
            type="number"
            min={0}
            max={40}
            value={clampedExp}
            onChange={(e) => setExp(parseInt(e.target.value, 10) || 0)}
          />
        </label>
      </div>

      <div className="lab-output">
        <div className="lab-comment">// {data.desc}</div>
        <div>
          <strong>
            执行轨迹（共 {data.steps.length} 轮循环、实际调用 {data.opCount} 次二元运算，朴素实现需{" "}
            {clampedExp} 次）：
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
