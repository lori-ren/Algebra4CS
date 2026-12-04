---
name: reader-review
description: Fan out fresh read-only subagent(s) acting as Algebra4CS's target reader (a non-math-major programmer learning abstract algebra) to read specified chapter(s), keep the subagent alive for follow-up discussion/re-reading, and report unclear passages, reader questions, section friction, and actionable suggestions for author review. Strictly report-only — never auto-edits chapter files.
argument-hint: '<chapter-id(s)> [--scope prose|all] [--persona "..."]'
allowed-tools: Agent, SendMessage, Read, AskUserQuestion
---

# Reader Review Skill (Target-Reader Subagent Fan-Out & Persistent Session)

Use this skill to spawn fresh **target-reader subagent(s)** — simulating a working programmer with non-math-major undergraduate math background — to read one or more Algebra4CS chapters independently (unanchored by author context), keep each subagent's session alive so the author can ask follow-up questions or trigger a re-read after revisions via `SendMessage`, and output a structured Chinese review digest:

1. **不够清楚的地方**：定义缺少动机、证明跳步、符号密集、缺少小例子、前后置知识断层，或实验/习题衔接不顺；
2. **读者希望搞清楚的问题**：真实读者在页边会写下的疑问、边界追问或与前文/编程直觉的对照困惑；
3. **面向作者审阅的改进建议**：带精确 `file_path:line` 定位、按影响度排序且不牺牲数学严谨性的落地建议。

## Hard Constraints

1. **Strictly read-only & report-only:** Neither the main agent nor the reader subagent may edit or write chapter files during this skill. Present the structured report so the author decides what to adopt, discuss, or ignore.
2. **Fresh subagent(s), NOT fork:** Spawn fresh read-only subagent(s) (`Agent` tool with `subagent_type: "Explore"` or default fresh agent explicitly instructed to stay read-only — **never** `subagent_type: "fork"`) so the simulated reader has zero author-side memory or confirmation bias.
3. **Fan out concurrently for multiple chapters:**
   - One target chapter → spawn 1 fresh reader subagent.
   - Multiple target chapters (e.g., `03 04 05`) → fan out 1 fresh reader subagent per chapter in a **single message** with parallel `Agent` tool calls so all chapters are read concurrently without cross-contamination.
   - When the user passes `--multi-persona` (or explicitly requests multiple backgrounds), fan out 1 subagent per persona for the same chapter in parallel.
4. **Keep the subagent session reusable:**
   - Record each spawned reader subagent's agent ID in the report.
   - When the user later asks follow-up questions to the reader ("让读者展开说说 U2" / "如果把这里改成……读者能看懂吗？") or asks the reader to re-read after edits, continue that exact subagent via `SendMessage({ to: "<agent-id>", message: "..." })` instead of starting from scratch, preserving the reader's reading session.
5. **Preserve mathematical rigor:**
   - The target reader wants genuine undergraduate abstract algebra and formal proofs — never recommend dumbing down or deleting proofs. Focus on unexplained leaps, unmotivated constructions, dense formula walls, missing small concrete anchors, and unclear analogies.

## Default Target-Reader Persona

Unless overridden via `--persona "..."`, brief the subagent with this persona:

> 你是一名计算机专业研究生，已经毕业并参加工程开发工作几年。具备一定的大学数学基础（高数、线性代数、概率论、离散数学以及算法课中的数论基础），代码与工程抽象能力强，但离开校园后数学推导手生，也从未受过数学系严格的抽象代数/群论证明训练。你正在认真自学 Algebra4CS，希望既真正读懂定理与严谨证明，又希望每一步抽象跃迁有清晰的直觉与锚点，遇到没有动机的抽象构造、跨度过大的证明跳步、过度密集的符号推导、跨章硬依赖进阶习题、或与直觉/实验脱节的地方会真实卡壳。

## Workflow

### Step 1 — Resolve Target Chapter(s) & Options

1. Parse `$ARGUMENTS`:
   - One or more chapter identifiers (e.g., `03`, `03-subgroups-lagrange`, `src/chapters/03-subgroups-lagrange`, or `03 04 05`).
   - Optional `--scope prose|all` (default `all`: reader reads `index.mdx` plus interactive lab `*.tsx`/`*.ts` files in the chapter folder; `prose` reads `index.mdx` only).
   - Optional `--persona "<custom persona>"` to customize the simulated learner background.
   - Optional `--multi-persona` to fan out two contrasting learner perspectives in parallel (e.g., default working programmer + CS sophomore with only discrete math).
2. Read `src/data/chapters.ts` to:
   - Resolve each chapter argument to its exact folder `src/chapters/<id>/`.
   - Identify **prior chapters** (already read) vs. **later chapters** (not yet learned), so the reader subagent knows the exact prerequisite boundary.
   - If no chapter was specified in `$ARGUMENTS`, ask the user which `ready` chapter(s) to review via `AskUserQuestion`.

### Step 2 — Fan Out Fresh Reader Subagent(s)

In a **single turn**, spawn one fresh `Agent` per target chapter (or per `(chapter, persona)` pair) with `subagent_type: "Explore"` (read-only toolset: can `Read` chapter files, cannot `Edit`/`Write`).

In each subagent's prompt, include:

1. **Exact role & persona** (default or `--persona` override) and strict read-only rule.
2. **Exact files to read** (absolute paths):
   - Always `src/chapters/<id>/index.mdx`.
   - When `--scope all`, also list every `*.tsx` and `*.ts` interactive lab file in `src/chapters/<id>/` (skip `.scss` layout stylesheets).
3. **Course progression boundary**: compact list from `src/data/chapters.ts` marking earlier chapters as `(已学)` and later chapters as `(未学)`, instructing the reader to flag any unstated assumption from later chapters or math-major folklore.
4. **Authentic reading rubric**:
   - Read from top to bottom genuinely as a learner (NOT as a linter or typo hunter — only note formatting/rendering issues if they actively hurt math comprehension).
   - Do NOT ask to remove formal proofs; instead pinpoint _why_ a step feels abrupt and what minimal bridge (concrete warm-up, 1-2 sentence motivation, unpacked intermediate step, or counterexample) would make it click.
   - Cite exact `file_path:line` and section/theorem headings for every point.
5. **Required structured return sections (in Chinese)**:
   - **整体阅读体验**（2–4 句）+ **五维可读性自评（1–10 分）**：直觉引入、证明可跟随度、概念节奏、代码与实验衔接、习题友好度。
   - **逐节流畅度地图**：按正文实际标题逐节列出分级（`顺畅` / `需停顿` / `陡峭易卡壳`）与一句话体感。
   - **不够清楚的地方（`U1`, `U2`, ...）**：按影响度 `高 / 中 / 低` 排序，每条给出：
     - `file_path:line` + 节/定理名
     - 摩擦类型（`抽象缺动机` / `证明跳步` / `符号密集` / `缺小例子` / `类比断层` / `前置知识缺口` / `实验或习题摩擦`）
     - 第一人称卡壳原因
     - 具体可落地的修改建议
   - **希望搞清楚的问题（`Q1`, `Q2`, ...）**：读者在页边写下的真实提问、触发该疑问的直觉或边界案例、以及建议正文如何简明回应。
   - **读起来很顺、值得保留的亮点**：具体指出最有助于理解的例子、类比、思路导航或实验。
   - **高优先级修改建议（Top 3–5）**：按对理解收益排序，说明具体动作与预期效果。

Wait for all fanned-out subagents to complete (do not also read and duplicate their work inline).

### Step 3 — Present Author-Friendly Review Digest

When the subagent report(s) arrive:

1. Synthesize and relay the complete findings cleanly in **scannable Chinese Markdown** (if multiple chapters were fanned out, give a brief cross-chapter comparison table at the top followed by each chapter's full digest).
2. Always include each reader subagent's **Agent ID** at the top of its section so the session remains addressable.
3. End with a short actionable prompt reminding the author they can:
   - Pick specific items to revise (e.g., “采纳 U1、U3、Q2”);
   - Ask follow-up questions directly to the same reader session (continued via `SendMessage`);
   - After edits, ask the same reader session to re-read the updated passages to verify whether the confusion is resolved, and **then run `/chapter-review` (Codex read-only referee to `PASS`)** to audit mathematical rigor and conventions on the revised chapter before committing.
