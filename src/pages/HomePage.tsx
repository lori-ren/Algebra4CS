import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { CHAPTERS } from "@/data/chapters";
import { useAppState } from "@/hooks/useAppState";
import { useGroupedChapters } from "@/hooks/useChapters";
import { LabBox } from "@/components/LabBox";
import { MathTex } from "@/components/MathTex";
import "./HomePage.scss";

interface StructureNode {
  id: string;
  name: string;
  axioms: ReactNode;
  code: string;
  examples: ReactNode;
  power: ReactNode;
}

const STRUCTURES: StructureNode[] = [
  {
    id: "magma",
    name: "原群 (Magma)",
    axioms: (
      <>
        集合 <MathTex tex="S" /> + 二元运算 <MathTex tex="\mathrm{op} : S \times S \to S" />
        （仅要求封闭性）
      </>
    ),
    code: "interface Magma<T> { combine(a: T, b: T): T; }",
    examples: (
      <>
        整数减法 <MathTex tex="(\mathbb{Z}, -)" />
        、IEEE-754 浮点数加法（受舍入误差影响，严格意义上不满足结合律）
      </>
    ),
    power: "约束极弱，连括号位置都无法自由调整，几乎无法推导通用性质。",
  },
  {
    id: "semigroup",
    name: "半群 (Semigroup)",
    axioms: (
      <>
        原群 + 结合律：
        <MathTex tex="(a \circ b) \circ c = a \circ (b \circ c)" />
      </>
    ),
    code: "interface Semigroup<T> extends Magma<T> { /* 契约：结合律成立 */ }",
    examples: (
      <>
        非空字符串拼接、矩阵乘法、取最大值 <MathTex tex="\max(a, b)" />
      </>
    ),
    power: (
      <>
        支持分治归约与 <MathTex tex="O(\log n)" />{" "}
        快速幂。在不改变元素相对次序的前提下，可任意划分计算区间。
      </>
    ),
  },
  {
    id: "monoid",
    name: "幺半群 (Monoid)",
    axioms: (
      <>
        半群 + 单位元 <MathTex tex="e" />：<MathTex tex="e \circ a = a \circ e = a" />
      </>
    ),
    code: "interface Monoid<T> extends Semigroup<T> { empty(): T; }",
    examples: (
      <>
        <MathTex tex="(\mathbb{Z}, +, 0)" />、<code>(String, concat, &quot;&quot;)</code>、
        <code>(List, append, [])</code>、Git patch 叠加
      </>
    ),
    power: "分布式 MapReduce、线段树与增量聚合的理论模型，优雅处理空输入边界。",
  },
  {
    id: "group",
    name: "群 (Group)",
    axioms: (
      <>
        幺半群 + 逆元：每个 <MathTex tex="a" /> 存在 <MathTex tex="a^{-1}" /> 使{" "}
        <MathTex tex="a \circ a^{-1} = a^{-1} \circ a = e" />
      </>
    ),
    code: "interface Group<T> extends Monoid<T> { inverse(a: T): T; }",
    examples: (
      <>
        <MathTex tex="(\mathbb{Z}, +, 0, -a)" />
        、正多边形对称变换 <MathTex tex="D_n" />
        、可逆矩阵 <MathTex tex="GL_n" />
        、椭圆曲线点加
      </>
    ),
    power: (
      <>
        所有操作具备精确可逆性（数学版 Ctrl+Z）；方程 <MathTex tex="a \circ x = b" /> 恒有唯一解。
      </>
    ),
  },
  {
    id: "abelian",
    name: "阿贝尔群 (Abelian Group)",
    axioms: (
      <>
        群 + 交换律：
        <MathTex tex="a \circ b = b \circ a" />
      </>
    ),
    code: "interface AbelianGroup<T> extends Group<T> { /* 契约：运算可交换 */ }",
    examples: (
      <>
        <MathTex tex="(\mathbb{Z}, +)" />
        、模加法 <MathTex tex="\mathbb{Z}_n" />
        、向量加法、定长位向量异或 <code>(BitVec, ^, 0)</code>
      </>
    ),
    power:
      "运算顺序彻底解耦。Diffie-Hellman 密钥交换正依赖这种可交换结构让两端独立收敛至同一密钥。",
  },
  {
    id: "ring",
    name: "环 (Ring)",
    axioms: (
      <>
        两套运算 <MathTex tex="(+, \times)" />
        ：加法构成阿贝尔群，乘法构成半群/幺半群，且满足分配律
      </>
    ),
    code: "interface Ring<T> { add, zero, neg, mul, one /* 满足左/右分配律 */ }",
    examples: (
      <>
        整数 <MathTex tex="\mathbb{Z}" />
        、32 位无符号整数 <MathTex tex="\mathbb{Z}/2^{32}\mathbb{Z}" />
        、多项式环 <MathTex tex="F[x]" />
        、方阵环 <MathTex tex="M_n(\mathbb{R})" />
      </>
    ),
    power: (
      <>
        支持加减乘完整运算，允许存在无法求乘法逆元的元素（例如整数 <MathTex tex="2" /> 或模{" "}
        <MathTex tex="2^{32}" /> 下的偶数）。
      </>
    ),
  },
  {
    id: "field",
    name: "域 (Field)",
    axioms: "交换幺环 + 所有非零元素均存在乘法逆元",
    code: "interface Field<T> extends Ring<T> { inv(a: T): T; /* a != 0 */ }",
    examples: (
      <>
        有理数 <MathTex tex="\mathbb{Q}" />
        、实数 <MathTex tex="\mathbb{R}" />
        、复数 <MathTex tex="\mathbb{C}" />
        、有限域 <MathTex tex="\mathbb{F}_p" /> 与 <MathTex tex="\mathrm{GF}(2^8)" />
      </>
    ),
    power: (
      <>
        完整支持四则运算，线性代数、高斯消元与拉格朗日插值直接适用。
        <MathTex tex="\mathrm{GF}(2^8)" /> 是 AES 与 Reed-Solomon 纠错码的运算底座。
      </>
    ),
  },
];

export function HomePage() {
  const { completed } = useAppState();
  const [activeId, setActiveId] = useState<string>("monoid");

  const activeNode = STRUCTURES.find((s) => s.id === activeId) ?? STRUCTURES[2];
  const pct = Math.round((completed.size / CHAPTERS.length) * 100);
  const grouped = useGroupedChapters();

  return (
    <>
      <section className="hero">
        <div className="chapter-kicker">ALGEBRA FOR PROGRAMMERS · INTERACTIVE COURSE</div>
        <h1>面向程序员的抽象代数</h1>
        <p className="lead lead--flush">
          这是一份以完整本科抽象代数知识体系为目标的交互式教程。泛型接口、不可变数据结构与交互实验充当直觉脚手架，核心内容忠实覆盖严谨集合论、幺半群、群论与有限群结构、环论与唯一分解、域扩张与伽罗瓦理论，并延伸至范畴论与函数式编程代数抽象，每章配备严格证明与课后习题。
        </p>
        <div className="hero-meta">
          <span className="pill">📚 {CHAPTERS.length} 章完整本科抽象代数容量</span>
          <span className="pill">📐 严谨公理推导 · 课后习题与隐藏解答</span>
          <span className="pill">🧪 React 交互实验 · 辅助建立直觉</span>
          <span className="pill">⚡ Vite + React + MDX · 离线 KaTeX</span>
        </div>
        <div className="hero-actions">
          <Link className="btn btn-primary" to="/chapter/00-preface">
            从第 00 章（集合论与公理化基础）开始 →
          </Link>
          <Link className="btn" to="/chapter/02-groups-and-symmetry">
            前往第 02 章：群公理、经典群族与对称群
          </Link>
        </div>
      </section>

      <section className="progress-wrap">
        <div className="progress-head">
          <strong>学习进度</strong>
          <span>
            {completed.size} / {CHAPTERS.length} 章已完成 ({pct}%)
          </span>
        </div>
        <progress className="progress-track" value={completed.size} max={CHAPTERS.length} />
      </section>

      <h2 id="hierarchy">抽象代数家族树：一套接口继承体系</h2>
      <p>
        抽象代数的核心对象构成一条逐层收紧约束的 <strong>Interface 继承链</strong>
        。每向接口添加一条公理，就能多推导出一批对所有实现类通用的定理与算法。点击下方节点查看各层契约。
      </p>

      <LabBox tag="交互图谱" title="代数结构继承图谱" note="点击节点查看详情">
        <div className="lab-controls">
          {STRUCTURES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              className={`btn btn-sm ${s.id === activeId ? "active" : ""}`}
              onClick={() => setActiveId(s.id)}
            >
              {idx > 0 ? "→ " : ""}
              {s.name.split(" ")[0]}
            </button>
          ))}
        </div>
        <div className="lab-output">
          <div className="lab-output-heading">{activeNode.name}</div>
          <div>
            <strong>数学公理：</strong>
            {activeNode.axioms}
          </div>
          <div className="lab-item-gap">
            <strong>接口对照：</strong>
            <code>{activeNode.code}</code>
          </div>
          <div className="lab-item-gap">
            <strong>典型实例：</strong>
            {activeNode.examples}
          </div>
          <div className="lab-item-gap text-green">
            <strong>工程与理论能力：</strong>
            {activeNode.power}
          </div>
        </div>
      </LabBox>

      <h2 id="syllabus">课程大纲与章节目录</h2>
      <p>
        全书分为{" "}
        <strong>
          {grouped.length} 个模块、{CHAPTERS.length} 个独立章节
        </strong>
        ，涵盖标准本科抽象代数与现代 CS 代数基础的完整核心脉络（集合论与幺半群 →
        群论、西罗定理与有限群结构 → 环与唯一分解 → 域扩张、有限域与伽罗瓦理论 →
        范畴论与函数式代数抽象 →
        计算机科学综合专题）。每个章节均配有定理推导、交互可视化组件以及分层课后习题。
      </p>

      {grouped.map((group) => (
        <div key={group.part}>
          <h3 className="part-heading">{group.part}</h3>
          <div className="chapter-grid">
            {group.items.map((ch) => {
              const isDone = completed.has(ch.id);
              return (
                <Link key={ch.id} className="chapter-card" to={`/chapter/${ch.id}`}>
                  <div className="chapter-card-top">
                    <span className="chapter-card-num">CHAPTER {ch.num}</span>
                    {isDone ? (
                      <span className="nav-status done">✓ 已读</span>
                    ) : ch.status === "planned" ? (
                      <span className="nav-status planned">规划中</span>
                    ) : null}
                  </div>
                  <h3>{ch.title}</h3>
                  <p>{ch.summary}</p>
                  <div className="chapter-card-tags">
                    {ch.tags.map((t) => (
                      <span key={t} className="mini-tag">
                        {t}
                      </span>
                    ))}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      ))}

      <h2 id="guide">使用说明</h2>
      <ul>
        <li>
          <strong>直觉与实验并行：</strong>
          阅读定义后可直接操作页面内的交互沙盒，观察公理成立与失效时的系统行为。
        </li>
        <li>
          <strong>推导按需展开：</strong>严格证明统一收纳在{" "}
          <span className="proof-hint">▶ 证明 · 展开完整推导</span>{" "}
          折叠块中，数学史与工程案例收纳于同风格折叠旁注，方便快速通读或逐行核对。
        </li>
        <li>
          <strong>快速扩展新章：</strong>在 <code>src/chapters/</code> 下编辑对应章节的{" "}
          <code>index.mdx</code> 并挂载专属 React 实验组件，其余导航、目录、主题与代码高亮自动生效。
        </li>
      </ul>
    </>
  );
}
