import { lazy, type ComponentType } from "react";

export interface ChapterMeta {
  id: string;
  num: string;
  title: string;
  short: string;
  part: string;
  status: "ready" | "planned";
  summary: string;
  tags: string[];
  component: ComponentType;
}

export const CHAPTERS: ChapterMeta[] = [
  {
    id: "00-preface",
    num: "00",
    title: "序章：集合论基础、公理化方法与整数算术",
    short: "序章：集合论与公理化基础",
    part: "Part I · 基础与代数结构",
    status: "ready",
    summary:
      "以严谨集合论为主干：集合运算、有序对与基数（康托尔定理）、关系映射与像/原像、等价关系与商集、偏序与 Zorn 引理，辅以泛型公理化视角与整数算术基石。",
    tags: ["严谨集合论", "关系与商集", "偏序与算术"],
    component: lazy(() => import("@/chapters/00-preface/index.mdx")),
  },
  {
    id: "01-monoids-and-interfaces",
    num: "01",
    title: "二元运算、半群与幺半群",
    short: "半群与幺半群",
    part: "Part I · 基础与代数结构",
    status: "ready",
    summary:
      "二元运算、结合律广义化、单位元唯一性、可逆元集合构成群的构造、自由幺半群与 MapReduce/公理检测实验。",
    tags: ["Monoid", "广义结合律", "自由幺半群"],
    component: lazy(() => import("@/chapters/01-monoids-and-interfaces/index.mdx")),
  },
  {
    id: "02-groups-and-symmetry",
    num: "02",
    title: "群公理、经典群族与对称群",
    short: "群公理与对称群",
    part: "Part II · 群论",
    status: "ready",
    summary:
      "群公理体系与弱化等价条件、消去律、元素的阶、对称群 S_n 的不相交轮换分解与奇偶性、二面体群 D_n 与凯莱表。",
    tags: ["Group", "S_n 轮换分解", "D_3 沙盒"],
    component: lazy(() => import("@/chapters/02-groups-and-symmetry/index.mdx")),
  },
  {
    id: "03-subgroups-lagrange",
    num: "03",
    title: "子群、循环群、陪集与拉格朗日定理",
    short: "子群与拉格朗日定理",
    part: "Part II · 群论",
    status: "ready",
    summary:
      "子群判定定理、生成子群、循环群分类及其子群格结构、陪集等价类分解、拉格朗日定理与欧拉/费马定理。",
    tags: ["循环群分类", "陪集划分", "拉格朗日定理"],
    component: lazy(() => import("@/chapters/03-subgroups-lagrange/index.mdx")),
  },
  {
    id: "04-homomorphisms-quotients",
    num: "04",
    title: "同态、正规子群、商群与同构定理",
    short: "同态、商群与同构定理",
    part: "Part II · 群论",
    status: "ready",
    summary:
      "同态基本性质、核与正规子群、良定义的商群乘法、第一/第二/第三同构定理、对应定理、凯莱定理与直积。",
    tags: ["正规子群", "三大同构定理", "凯莱定理"],
    component: lazy(() => import("@/chapters/04-homomorphisms-quotients/index.mdx")),
  },
  {
    id: "05-group-actions-sylow",
    num: "05",
    title: "群作用、轨道-稳定子定理与西罗定理",
    short: "群作用与西罗定理",
    part: "Part II · 群论",
    status: "ready",
    summary:
      "群在集合上的作用、轨道与稳定子、类方程、Burnside 引理（组合计数）、柯西定理与西罗第一/二/三定理及有限群分类应用。",
    tags: ["轨道-稳定子", "类方程", "Sylow 定理"],
    component: lazy(() => import("@/chapters/05-group-actions-sylow/index.mdx")),
  },
  {
    id: "06-finite-group-structure",
    num: "06",
    title: "有限群结构：有限阿贝尔群基本定理、半直积与可解群",
    short: "有限群结构与可解群",
    part: "Part II · 群论",
    status: "planned",
    summary:
      "有限阿贝尔群基本定理（初等因子与不变因子双分解）、半直积构造与小阶群分类、合成列与 Jordan–Hölder 定理、导出列与可解群。",
    tags: ["有限阿贝尔群", "半直积", "可解群"],
    component: lazy(() => import("@/chapters/06-finite-group-structure/index.mdx")),
  },
  {
    id: "07-rings-and-ideals",
    num: "07",
    title: "环、理想、商环与环同构定理",
    short: "环、理想与商环",
    part: "Part III · 环论",
    status: "planned",
    summary:
      "环与整环、零因子与可逆元群、特征、理想与主理想、商环构造、素理想与极大理想判定、中国剩余定理（环论形式）。",
    tags: ["Ideal", "素/极大理想", "中国剩余定理"],
    component: lazy(() => import("@/chapters/07-rings-and-ideals/index.mdx")),
  },
  {
    id: "08-factorization-pid-ufd",
    num: "08",
    title: "多项式环与唯一分解理论（ED ⊂ PID ⊂ UFD）",
    short: "多项式环与唯一分解",
    part: "Part III · 环论",
    status: "planned",
    summary:
      "整环的分式域、多项式环带余除法、不可约元与素元、ED/PID/UFD 层次、高斯引理、艾森斯坦判别法与多元多项式 Gröbner 基导引。",
    tags: ["ED / PID / UFD", "不可约判别", "Gröbner 基"],
    component: lazy(() => import("@/chapters/08-factorization-pid-ufd/index.mdx")),
  },
  {
    id: "09-fields-and-galois",
    num: "09",
    title: "域扩张、分裂域、有限域与分圆扩张",
    short: "域扩张与有限域",
    part: "Part IV · 域论与伽罗瓦理论",
    status: "planned",
    summary:
      "域扩张次数与塔定理、代数元与极小多项式、尺规作图不可能性、分裂域、有限域 GF(p^n) 存在唯一性、Frobenius 自同构与分圆扩张。",
    tags: ["塔定理", "有限域 GF(p^n)", "分圆扩张"],
    component: lazy(() => import("@/chapters/09-fields-and-galois/index.mdx")),
  },
  {
    id: "10-galois-theory",
    num: "10",
    title: "伽罗瓦理论导引：对称与方程根式可解性",
    short: "伽罗瓦理论导引",
    part: "Part IV · 域论与伽罗瓦理论",
    status: "planned",
    summary:
      "域自同构群、可分与伽罗瓦扩张、伽罗瓦基本定理（子域与子群反序对应）、分圆扩张伽罗瓦群、可解群与五次及以上方程无求根公式。",
    tags: ["伽罗瓦基本定理", "可解群", "五次方程"],
    component: lazy(() => import("@/chapters/10-galois-theory/index.mdx")),
  },
  {
    id: "11-categories-universal-properties",
    num: "11",
    title: "范畴、泛性质与代数数据类型",
    short: "范畴与泛性质",
    part: "Part V · 范畴论与现代函数式编程",
    status: "planned",
    summary:
      "范畴与态射、同构与单/满态射、始/终对象、积与余积（代数数据类型 ADT）、指数对象与柯里化（CCC），并用泛性质统一回望全书构造。",
    tags: ["Category", "泛性质", "ADT / CCC"],
    component: lazy(() => import("@/chapters/11-categories-universal-properties/index.mdx")),
  },
  {
    id: "12-functors-adjunctions-monads",
    num: "12",
    title: "函子、自然变换、伴随与单子",
    short: "函子、伴随与单子",
    part: "Part V · 范畴论与现代函数式编程",
    status: "planned",
    summary:
      "协变/反变函子、自然变换与参数多态、米田引理与凯莱定理大统一、伴随函子（自由-忘却与伽罗瓦连接）以及单子作为自函子范畴上的幺半群。",
    tags: ["Functor", "米田引理", "Adjunction / Monad"],
    component: lazy(() => import("@/chapters/12-functors-adjunctions-monads/index.mdx")),
  },
  {
    id: "13-functional-programming-algebra",
    num: "13",
    title: "函数式编程中的代数抽象：Haskell、C++ 与 TypeScript 实战",
    short: "函数式编程与代数抽象",
    part: "Part V · 范畴论与现代函数式编程",
    status: "planned",
    summary:
      "面向工程背景的极简 Haskell 语法速览，串起 Typeclass 代数层级、F-Algebra 与泛化折叠、Maybe/Either/Reader/State 单子工程落点及 C++/TypeScript 跨语言对照。",
    tags: ["Haskell", "Typeclass 层级", "F-Algebra / Monad"],
    component: lazy(() => import("@/chapters/13-functional-programming-algebra/index.mdx")),
  },
  {
    id: "14-applications-cs",
    num: "14",
    title: "专题附录：现代计算机科学中的代数模型",
    short: "专题：CS 中的代数模型",
    part: "Part VI · 计算专题附录",
    status: "planned",
    summary:
      "回望全书理论在系统与安全工程中的集中落点：离散对数/RSA/椭圆曲线群、AES 有限域、CRC 与 Reed-Solomon 纠错码、Shamir 秘密共享与格/CRDT 半格。",
    tags: ["ECC / RSA", "Reed-Solomon", "格与 CRDT"],
    component: lazy(() => import("@/chapters/14-applications-cs/index.mdx")),
  },
];
