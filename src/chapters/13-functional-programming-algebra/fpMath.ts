// Pure mathematical & functional engine for Chapter 13 interactive lab:
// 1. Haskell `do`-notation desugaring visualizer (Maybe / Either / List) with live evaluation.
//    All integer divisions use truncation toward zero (`quot` in Haskell, `Math.trunc` in TS, `/` in C++).
// 2. Fixed-sample Monad law property checker contrasting lawful Monads (Maybe, List) against
//    broken containers (single-level sync Thenable assimilation model of Promise.resolve,
//    and a step-counting pseudo-Writer violating left/right identity).

export type DoExampleId = "safeDiv" | "eitherParse" | "listPairs";

export interface DoDesugarStep {
  title: string;
  code: string;
  explanation: string;
}

export interface DoInputPreset {
  label: string;
  x: number;
  y: number;
  z: number;
}

export interface DoExampleSpec {
  id: DoExampleId;
  label: string;
  monadName: string;
  presets: DoInputPreset[];
  doBlock: string;
  desugarSteps: DoDesugarStep[];
  tsEquivalent: string;
  cppEquivalent: string;
}

export const DO_EXAMPLES: DoExampleSpec[] = [
  {
    id: "safeDiv",
    label: "Maybe 单子：安全整数除法链（safeQuot）",
    monadName: "Maybe",
    presets: [
      { label: "正常路径 (24, 3, 2)", x: 24, y: 3, z: 2 },
      { label: "第一步除零短路 (24, 0, 2)", x: 24, y: 0, z: 2 },
      { label: "第二步除零短路 (24, 4, 0)", x: 24, y: 4, z: 0 },
      { label: "负除数向零截断 (11, -2, 2)", x: 11, y: -2, z: 2 },
    ],
    doBlock: `-- safeQuot uses Haskell \`quot\` (truncation toward zero) to match TS/C++
calc :: Int -> Int -> Int -> Maybe Int
calc x y z = do
  a <- safeQuot x y
  b <- safeQuot a z
  pure (b + 1)`,
    desugarSteps: [
      {
        title: "第 1 步：展开第一行绑定 `a <- safeQuot x y`",
        code: `safeQuot x y >>= \\a -> do
  b <- safeQuot a z
  pure (b + 1)`,
        explanation:
          "对变量绑定适用规则 `do { x <- m; stmts } ≡ m >>= \\x -> do { stmts }`（若左侧为可失败模式，如 `Just a <- m`，Haskell 还会生成调用 `MonadFail.fail` 的失败分支）。",
      },
      {
        title: "第 2 步：展开第二行绑定 `b <- safeQuot a z`",
        code: `safeQuot x y >>= \\a ->
  safeQuot a z >>= \\b ->
    pure (b + 1)`,
        explanation: "最后一条表达式 `pure (b + 1)` 直接作为最内层 lambda 的返回值。",
      },
    ],
    tsEquivalent: `const calc = (x: number, y: number, z: number): Maybe<number> =>
  flatMapMaybe(safeQuot(x, y), (a) =>
    flatMapMaybe(safeQuot(a, z), (b) => just(b + 1))
  );`,
    cppEquivalent: `auto calc(int x, int y, int z) -> std::optional<int> {
  return safe_quot(x, y)
    .and_then([z](int a) { return safe_quot(a, z); })
    .transform([](int b) { return b + 1; }); // C++23 monadic optional
}`,
  },
  {
    id: "eitherParse",
    label: "Either 单子：带错误信息的校验链",
    monadName: "Either String",
    presets: [
      { label: "两步均通过 (num=24, den=4)", x: 24, y: 4, z: 0 },
      { label: "分子非正短路 (num=-6, den=2)", x: -6, y: 2, z: 0 },
      { label: "分母为零短路 (num=24, den=0)", x: 24, y: 0, z: 0 },
      { label: "负分母向零截断 (num=5, den=-2)", x: 5, y: -2, z: 0 },
    ],
    doBlock: `-- quot truncates toward zero (e.g. quot 5 (-2) == -2), matching TS/C++
checkRatio :: Int -> Int -> Either String Int
checkRatio num den = do
  n <- requirePos "分子" num
  d <- requireNonZero "分母" den
  pure (quot n d)`,
    desugarSteps: [
      {
        title: "第 1 步：展开第一行 `n <- requirePos ...`",
        code: `requirePos "分子" num >>= \\n -> do
  d <- requireNonZero "分母" den
  pure (quot n d)`,
        explanation: "若为 Left err，则短路跳过后续 lambda 直接透传错误。",
      },
      {
        title: "第 2 步：完全脱糖为嵌套 `>>=`",
        code: `requirePos "分子" num >>= \\n ->
  requireNonZero "分母" den >>= \\d ->
    pure (quot n d)`,
        explanation: "只有两步都返回 Right 时才执行向零截断整数除法 `quot` 并包装为 Right。",
      },
    ],
    tsEquivalent: `const checkRatio = (num: number, den: number): Result<number, string> =>
  flatMapResult(requirePos("分子", num), (n) =>
    flatMapResult(requireNonZero("分母", den), (d) => ok(Math.trunc(n / d)))
  );`,
    cppEquivalent: `auto check_ratio(int num, int den) -> std::expected<int, std::string> {
  return require_pos("分子", num)
    .and_then([den](int n) {
      return require_nonzero("分母", den)
        .transform([n](int d) { return n / d; });
    });
}`,
  },
  {
    id: "listPairs",
    label: "List 单子：非确定性笛卡尔组合",
    monadName: "List []",
    presets: [
      { label: "组合 [1, 2] × [10, 20]", x: 1, y: 10, z: 20 },
      { label: "含重复元素 [3, 4] × [5, 5]", x: 3, y: 5, z: 5 },
      { label: "含负数与零 [-1, 0] × [0, 2]", x: -1, y: 0, z: 2 },
    ],
    doBlock: `pairs :: [Int] -> [Int] -> [(Int, Int)]
pairs xs ys = do
  x <- xs
  y <- ys
  pure (x, y)`,
    desugarSteps: [
      {
        title: "第 1 步：外层 `x <- xs` 展开为 `concatMap`",
        code: `xs >>= \\x -> do
  y <- ys
  pure (x, y)`,
        explanation: "对 `List` 单子，`m >>= f` 即 `concat (map f m)`。",
      },
      {
        title: "第 2 步：完全脱糖为嵌套 `>>=`（等价列表推导）",
        code: `xs >>= \\x ->
  ys >>= \\y ->
    [(x, y)]`,
        explanation: "等价于双层循环与列表推导 `[(x, y) | x <- xs, y <- ys]`。",
      },
    ],
    tsEquivalent: `const pairs = (xs: readonly number[], ys: readonly number[]) =>
  xs.flatMap((x) => ys.flatMap((y) => [[x, y] as const]));`,
    cppEquivalent: `// C++20/23 ranges join + transform
// xs | views::transform([&](int x){ return ys | views::transform([x](int y){ return pair{x, y}; }); }) | views::join`,
  },
];

export interface DoTraceResult {
  summary: string;
  steps: string[];
  output: string;
}

/** Run the selected do-notation pipeline on concrete inputs and produce step trace. */
export function evaluateDoExample(
  exampleId: DoExampleId,
  x: number,
  y: number,
  z: number
): DoTraceResult {
  if (exampleId === "safeDiv") {
    const steps: string[] = [];
    if (y === 0) {
      steps.push(`1. safeQuot(${x}, ${y}) = Nothing（除数为 0，立即短路）`);
      steps.push("2. Nothing >>= (\\a -> ...) = Nothing（跳过后续绑定）");
      return { summary: `输入 x=${x}, y=${y}, z=${z}`, steps, output: "Nothing" };
    }
    const a = Math.trunc(x / y);
    steps.push(`1. safeQuot(${x}, ${y}) = Just ${a}（向零截断）`);
    if (z === 0) {
      steps.push(`2. safeQuot(${a}, ${z}) = Nothing（除数为 0，短路退出）`);
      return { summary: `输入 x=${x}, y=${y}, z=${z}`, steps, output: "Nothing" };
    }
    const b = Math.trunc(a / z);
    steps.push(`2. safeQuot(${a}, ${z}) = Just ${b}（向零截断）`);
    steps.push(`3. pure (${b} + 1) = Just ${b + 1}`);
    return { summary: `输入 x=${x}, y=${y}, z=${z}`, steps, output: `Just ${b + 1}` };
  }

  if (exampleId === "eitherParse") {
    const steps: string[] = [];
    if (x <= 0) {
      steps.push(`1. requirePos("分子", ${x}) = Left "分子必须为正整数"（立即短路）`);
      return { summary: `输入 num=${x}, den=${y}`, steps, output: 'Left "分子必须为正整数"' };
    }
    steps.push(`1. requirePos("分子", ${x}) = Right ${x}`);
    if (y === 0) {
      steps.push(`2. requireNonZero("分母", ${y}) = Left "分母不能为 0"（短路）`);
      return { summary: `输入 num=${x}, den=${y}`, steps, output: 'Left "分母不能为 0"' };
    }
    steps.push(`2. requireNonZero("分母", ${y}) = Right ${y}`);
    const q = Math.trunc(x / y);
    steps.push(`3. pure (quot ${x} ${y}) = Right ${q}（向零截断整数商）`);
    return { summary: `输入 num=${x}, den=${y}`, steps, output: `Right ${q}` };
  }

  // listPairs
  const xs = [x, x + 1];
  const ys = [y, z];
  const out: string[] = [];
  const steps: string[] = [`外层 xs = [${xs.join(", ")}]，内层 ys = [${ys.join(", ")}]`];
  for (const xi of xs) {
    const row = ys.map((yi) => `(${xi}, ${yi})`);
    steps.push(`x = ${xi} → [${row.join(", ")}]`);
    out.push(...row);
  }
  return {
    summary: `xs = [${xs.join(", ")}], ys = [${ys.join(", ")}]`,
    steps,
    output: `[${out.join(", ")}]`,
  };
}

// --- Part 2: Fixed-Sample Monad Law Checker ---

export type ContainerId = "maybe" | "list" | "brokenPromise" | "brokenCounterWriter";

export interface LawCheckRow {
  lawName: string;
  formula: string;
  lhs: string;
  rhs: string;
  passed: boolean;
  counterexampleNote: string;
}

export interface ContainerAuditSpec {
  id: ContainerId;
  label: string;
  description: string;
  sampleDef: string;
  laws: LawCheckRow[];
}

// Single-level synchronous mock of ECMAScript Promise.resolve's thenable assimilation,
// scoped specifically to demonstrate why Promise.resolve(thenable).then(f) !== f(thenable).
interface FakeThenable {
  readonly kind: "Thenable";
  readonly payload: number;
  then: (cb: (v: number) => unknown) => unknown;
}

interface SyncPromise {
  readonly kind: "SyncPromise";
  readonly settled: unknown;
}

function isThenable(v: unknown): v is FakeThenable {
  return (
    typeof v === "object" &&
    v !== null &&
    "then" in v &&
    typeof (v as { then: unknown }).then === "function"
  );
}

// Single-level synchronous assimilation model for this counterexample
function promiseResolve(x: unknown): SyncPromise {
  if (isThenable(x)) {
    let extracted: unknown;
    x.then((inner) => {
      extracted = inner;
    });
    return { kind: "SyncPromise", settled: extracted };
  }
  return { kind: "SyncPromise", settled: x };
}

function promiseThen(p: SyncPromise, f: (v: unknown) => SyncPromise): SyncPromise {
  return f(p.settled);
}

/** Run executable checks on explicit finite samples for the 3 Kleisli Monad laws. */
export function auditMonadContainer(id: ContainerId): ContainerAuditSpec {
  if (id === "maybe") {
    type M<A> = { tag: "Nothing" } | { tag: "Just"; val: A };
    const pure = <A>(a: A): M<A> => ({ tag: "Just", val: a });
    const bind = <A, B>(m: M<A>, f: (a: A) => M<B>): M<B> =>
      m.tag === "Nothing" ? { tag: "Nothing" } : f(m.val);
    const fmt = (m: M<number>) => (m.tag === "Nothing" ? "Nothing" : `Just ${m.val}`);
    const f = (n: number): M<number> => (n % 2 === 0 ? pure(n / 2) : { tag: "Nothing" });
    const g = (n: number): M<number> => pure(n + 10);

    // Run finite sample batches actually covering even, odd (short-circuit), and Nothing
    const leftInputs = [6, 5];
    const leftResults = leftInputs.map((a) => ({
      l: fmt(bind(pure(a), f)),
      r: fmt(f(a)),
    }));
    const leftOk = leftResults.every((r) => r.l === r.r);

    const rightInputs: M<number>[] = [{ tag: "Nothing" }, pure(5)];
    const rightResults = rightInputs.map((m) => ({
      l: fmt(bind(m, pure)),
      r: fmt(m),
    }));
    const rightOk = rightResults.every((r) => r.l === r.r);

    const assocInputs: M<number>[] = [{ tag: "Nothing" }, pure(7), pure(8)];
    const assocResults = assocInputs.map((m) => ({
      l: fmt(bind(bind(m, f), g)),
      r: fmt(bind(m, (x) => bind(f(x), g))),
    }));
    const assocOk = assocResults.every((r) => r.l === r.r);

    return {
      id,
      label: "Maybe 单子（合法）",
      description:
        "标准可空容器：pure = Just，Nothing 短路传播。下方在有限样本集上逐一核对三条公理（普遍成立性由数学结构归纳保证，而非仅靠样本枚举）。",
      sampleDef: "f(n) = (n 偶 ? Just(n/2) : Nothing)，g(n) = Just(n + 10)",
      laws: [
        {
          lawName: "左单位律（样本 6, 5）",
          formula: "pure(a) >>= f = f(a)",
          lhs: leftResults.map((r) => r.l).join(" ; "),
          rhs: leftResults.map((r) => r.r).join(" ; "),
          passed: leftOk,
          counterexampleNote: "已检验偶数成功（6）与奇数短路（5）两个样本",
        },
        {
          lawName: "右单位律（样本 Nothing, Just 5）",
          formula: "m >>= pure = m",
          lhs: rightResults.map((r) => r.l).join(" ; "),
          rhs: rightResults.map((r) => r.r).join(" ; "),
          passed: rightOk,
          counterexampleNote: "已检验 Nothing 与 Just 5 两个样本",
        },
        {
          lawName: "结合律（样本 Nothing, Just 7, Just 8）",
          formula: "(m >>= f) >>= g = m >>= (x -> f(x) >>= g)",
          lhs: assocResults.map((r) => r.l).join(" ; "),
          rhs: assocResults.map((r) => r.r).join(" ; "),
          passed: assocOk,
          counterexampleNote: "已检验 Nothing、奇数短路（Just 7）与成功路径（Just 8）",
        },
      ],
    };
  }

  if (id === "list") {
    const pure = <A>(a: A): A[] => [a];
    const bind = <A, B>(xs: A[], f: (a: A) => B[]): B[] => xs.flatMap(f);
    const fmt = (xs: number[]) => `[${xs.join(", ")}]`;
    const f = (n: number) => [n, -n];
    const g = (n: number) => [n + 1, n * 2];

    const l1L = fmt(bind(pure(3), f));
    const l1R = fmt(f(3));

    const rightInputs = [[], [1, 2, 3]];
    const rightResults = rightInputs.map((xs) => ({ l: fmt(bind(xs, pure)), r: fmt(xs) }));
    const rightOk = rightResults.every((r) => r.l === r.r);

    const assocInputs = [[], [1, 2]];
    const assocResults = assocInputs.map((xs) => ({
      l: fmt(bind(bind(xs, f), g)),
      r: fmt(bind(xs, (x) => bind(f(x), g))),
    }));
    const assocOk = assocResults.every((r) => r.l === r.r);

    return {
      id,
      label: "List 单子（合法）",
      description:
        "自由幺半群伴随诱导的列表单子：pure(a) = [a]，bind = flatMap。下方展示有限样例检验结果（普遍成立性由第 12 章伴随定理保证）。",
      sampleDef: "f(n) = [n, -n]，g(n) = [n + 1, 2n]",
      laws: [
        {
          lawName: "左单位律（样本 3）",
          formula: "[3] >>= f = f(3)",
          lhs: l1L,
          rhs: l1R,
          passed: l1L === l1R,
          counterexampleNote: "样本 [3] 检验一致",
        },
        {
          lawName: "右单位律（样本 [], [1,2,3]）",
          formula: "xs >>= pure = xs",
          lhs: rightResults.map((r) => r.l).join(" ; "),
          rhs: rightResults.map((r) => r.r).join(" ; "),
          passed: rightOk,
          counterexampleNote: "已检验空列表 [] 与非空列表 [1, 2, 3]",
        },
        {
          lawName: "结合律（样本 [], [1,2]）",
          formula: "(xs >>= f) >>= g = xs >>= (x -> f(x) >>= g)",
          lhs: assocResults.map((r) => r.l).join(" ; "),
          rhs: assocResults.map((r) => r.r).join(" ; "),
          passed: assocOk,
          counterexampleNote: "已检验空列表 [] 与 [1, 2]",
        },
      ],
    };
  }

  if (id === "brokenPromise") {
    // Witness violating Left Identity using a single-level synchronous Thenable assimilation model
    const thenableX: FakeThenable = {
      kind: "Thenable",
      payload: 42,
      then: (cb) => cb(42),
    };
    const f = (v: unknown): SyncPromise => ({
      kind: "SyncPromise",
      settled: isThenable(v) ? "收到 Thenable 对象" : `收到被提前拆包的数字 ${String(v)}`,
    });

    const lhs1 = String(promiseThen(promiseResolve(thenableX), f).settled);
    const rhs1 = String(f(thenableX).settled);

    // Right identity on plain value 7: note native JS needs x => Promise.resolve(x) to preserve `this`
    const p7 = promiseResolve(7);
    const lhs2 = String(promiseThen(p7, (v) => promiseResolve(v)).settled);
    const rhs2 = String(p7.settled);

    // Associativity on non-thenable sample 7
    const fNum = (v: unknown) => promiseResolve(Number(v) + 1);
    const gNum = (v: unknown) => promiseResolve(Number(v) * 2);
    const lhs3 = String(promiseThen(promiseThen(p7, fNum), gNum).settled);
    const rhs3 = String(promiseThen(p7, (v) => promiseThen(fNum(v), gNum)).settled);

    return {
      id,
      label: "JavaScript Promise 模型（违反左单位律）",
      description:
        "ECMAScript 规范要求 Promise.resolve(x) 同化展平带 .then 方法的 Thenable，导致 Promise 无法把任意对象原样装入单层容器（下方用针对本例的单层同步 Thenable 模型演示该破律现象，两端比较兑现值而非原生 Promise 对象身份）。",
      sampleDef:
        "左单位律：x = { then: cb => cb(42) }，f(v) 检查 v 是否为 Thenable；结合律：p = Promise.resolve(7)，fNum(v) = Promise.resolve(Number(v) + 1)，gNum(v) = Promise.resolve(Number(v) * 2)",
      laws: [
        {
          lawName: "左单位律（含 Thenable 值 x）",
          formula: "Promise.resolve(x).then(f) 与 f(x) 的兑现值",
          lhs: lhs1,
          rhs: rhs1,
          passed: lhs1 === rhs1,
          counterexampleNote:
            "破律！Promise.resolve(x) 提前拆包了 thenableX，传给 f 的是 42 而不是 x 本身。",
        },
        {
          lawName: "右单位律（非 Thenable 样本 7）",
          formula: "p.then(x => Promise.resolve(x)) 与 p 的兑现值",
          lhs: `兑现值 ${lhs2}`,
          rhs: `兑现值 ${rhs2}`,
          passed: lhs2 === rhs2,
          counterexampleNote:
            "普通非 Thenable 样本的兑现值一致（注：原生 JS 须写作 x => Promise.resolve(x) 以保留 this，且两 Promise 对象身份不同）",
        },
        {
          lawName: "结合律（非 Thenable 样本 7）",
          formula: "p.then(fNum).then(gNum) 与 p.then(x => fNum(x).then(gNum))",
          lhs: `兑现值 ${lhs3}`,
          rhs: `兑现值 ${rhs3}`,
          passed: lhs3 === rhs3,
          counterexampleNote:
            "普通非 Thenable 样本兑现值均为 (7+1)*2 = 16；但跨任意类型不构成严格单子",
        },
      ],
    };
  }

  // brokenCounterWriter: W(A) = (A, count), pure(a) = (a, 0), bind adds +1 extra step
  type W<A> = readonly [A, number];
  const pureW = <A>(a: A): W<A> => [a, 0];
  const bindW = <A, B>(w: W<A>, f: (a: A) => W<B>): W<B> => {
    const [a, c1] = w;
    const [b, c2] = f(a);
    return [b, c1 + c2 + 1]; // Extra +1 breaks both unit laws
  };
  const fmtW = (w: W<number>) => `(${w[0]}, steps=${w[1]})`;
  const fW = (n: number): W<number> => [n + 1, 2];
  const gW = (n: number): W<number> => [n * 3, 4];

  const w1L = fmtW(bindW(pureW(5), fW));
  const w1R = fmtW(fW(5));
  const w2L = fmtW(bindW([5, 2], pureW));
  const w2R = fmtW([5, 2]);
  const w3L = fmtW(bindW(bindW([5, 1], fW), gW));
  const w3R = fmtW(bindW([5, 1], (x) => bindW(fW(x), gW)));

  return {
    id,
    label: "计步伪 Writer（满足结合律但破坏左右单位律）",
    description:
      "在 bind 中额外把计数加 1（c1 + c2 + 1）：由于整数运算 x ⊕ y = x + y + 1 结合但 0 不是单位元，结合律通过而左右单位律均失败。",
    sampleDef: "m = (5, 1)，f(n) = (n + 1, 2)，g(n) = (3n, 4)",
    laws: [
      {
        lawName: "左单位律（样本 5）",
        formula: "pure(5) >>= f = f(5)",
        lhs: w1L,
        rhs: w1R,
        passed: w1L === w1R,
        counterexampleNote: "破律！左端多加了 1 步（steps=3 ≠ 2）",
      },
      {
        lawName: "右单位律（样本 (5, 2)）",
        formula: "(5, 2) >>= pure = (5, 2)",
        lhs: w2L,
        rhs: w2R,
        passed: w2L === w2R,
        counterexampleNote: "破律！左端同样多加了 1 步（steps=3 ≠ 2）",
      },
      {
        lawName: "结合律（样本 (5, 1)）",
        formula: "(m >>= f) >>= g = m >>= (x -> f(x) >>= g)",
        lhs: w3L,
        rhs: w3R,
        passed: w3L === w3R,
        counterexampleNote: "通过：两侧都执行两次 bind，总步数均为 1 + 2 + 4 + 2 = 9",
      },
    ],
  };
}
