# AGENTS.md — Repository Guide for AI Agents

Guidance for coding agents contributing to **Algebra4CS** (Vite + React + TypeScript + MDX + Sass + offline KaTeX).

## Placement Rules

- `src/chapters/<chapter-id>/` — Self-contained chapter folders: prose (`index.mdx`) plus chapter-specific interactive lab components (`*.tsx`), math helpers (`*.ts`), and styles (`*.scss`).
- `src/components/` — Reusable layout and pedagogical UI components with co-located `.scss` files. Pedagogical blocks (`Aside`, `Callout`, `Axiom`, `Definition`, `Theorem`, `Proposition`, `Lemma`, `Corollary`, `Example`, `Proof`, `Exercise`, `ExercisePrompt`, `ExercisePart`, `ExerciseHint`, `ExerciseSolution`, `LabBox`, `Quiz`, `QuizOption`, `MathTex`, `CodeBlock`, `CodeTabs`, `CodeTab`, `Ref`) are globally provided to MDX via `src/components/mdxComponents.ts`.
- `src/hooks/` — Reusable custom React hooks for any shared stateful or effectful logic.
- `src/styles/` — Shared Sass partials (`_tokens.scss`, `_mixins.scss`, `_base.scss`, `_labs.scss`) and global entry (`main.scss`).
- `src/data/` — Course registry (`chapters.ts`) and global state providers (`AppProvider.tsx`, `appContext.ts`).
- `src/pages/` — Top-level route views (`HomePage`, `ChapterPage`).

## Coding & Architecture Conventions

- **Package Manager:** Always use `pnpm`.
- **Path Aliases:** Always use `@/` (mapped to `src/`) for cross-directory imports in both TypeScript and Sass (`@use "@/styles/tokens" as *`). Parent relative imports (`../`) are forbidden and enforced by ESLint (`no-restricted-imports`).
- **Styling:**
  - Never use inline `style={...}` attributes in TSX/MDX.
  - Use plain modular `.scss` files (do not use `.module.scss`).
  - Leverage shared Sass variables/mixins in `@/styles/_tokens.scss`, `@/styles/_mixins.scss`, and `@/styles/_labs.scss`.
- **Hooks:** Extract reusable stateful/effectful patterns into dedicated hooks under `src/hooks/` rather than duplicating logic inside components.
- **Formatting & Linting:** Double quotes, 2-space indentation, and trailing semicolons (`.prettierrc` + `eslint.config.js`). Run `pnpm format:check && pnpm lint && pnpm build` after changes.

## Content & Language Policy

- **Language Split:**
  - **Chinese:** Chapter prose (`*.mdx`), theorems, proofs, exercises, interactive lab copy, and user-facing UI labels.
  - **English:** Code comments, TypeScript/ESLint/tool configuration messages, and repository documentation (`README.md`, `AGENTS.md`).
- **Pedagogical Tone & Depth:**
  - Keep prose calm, clear, rigorous, and intuitive; subtle dry humor is welcome, while overly cutesy or forced lively phrasing should be avoided.
  - **Never use unnecessary defensive framing** (e.g., avoid "不是 A 而是 B" / "并非 A 而是 B"). State concepts directly.
  - **Keep math formulas readable and step-by-step:** Never cram many definitions, multiple matrices, or long multi-step derivations into a single overcrowded display equation line. Split multi-element definitions across lines (e.g., `aligned` or separate equations) and break derivations into numbered or aligned intermediate steps. For **multi-line** display blocks (such as `\begin{aligned}...\end{aligned}`), always place opening and closing `$$` on their own lines (with blank lines around them inside lists) so `remark-math` + KaTeX parse them reliably; short single-line `$$...$$` display equations are fine.
  - **MDX / CommonMark emphasis with Chinese punctuation:** Never leave trailing punctuation (`：`、`。`、`）`、`$`、`` ` ``) right inside `**...**` or `*...*` directly followed by Chinese/alphanumeric text (CommonMark flanking rules fail to close emphasis and render raw `**`). Put colons/periods/quotes outside the asterisks (e.g., `**术语**：说明`, `“**概念**”`), and insert a space outside `**...**` whenever its boundary character is punctuation/symbol adjacent to text (e.g., `**等价类（Equivalence Class）** 定义为`, `称为 **$k$-轮换**`).
  - **Three-layer scaffolding for theorems and proofs (non-math-major friendly):** Keep full undergraduate rigor, and bridge the gap between intuition and formal proof using three compact layers:
    1. _Before a major theorem/definition:_ Provide a brief motivation, geometric picture, or programming counterpart (2–4 sentences) so abstractions never appear out of thin air.
    2. _At the start of non-trivial `<Proof>` blocks:_ Include a concise **思路导航** (1–2 sentences) explaining _why_ the key trick or auxiliary construction is chosen (e.g., why take the minimal positive element, why square $aa'$, why introduce a probe polynomial).
    3. _During multi-step symbolic chains:_ Break long equality/equivalence chains into aligned intermediate steps with brief axiom labels, and add a tiny concrete warm-up (e.g., $n = 3$ or small numbers) whenever an abstract construction looks unmotivated.
  - Treat programming analogies, concrete engineering/algorithm code examples, and interactive sandboxes as intuition scaffolds, not substitutes for the mathematics. When illustrating algebraic interfaces or algorithms with code, use `<CodeTabs>` with `<CodeTab label="..." note="...">` children wrapping fenced Markdown code blocks (never raw JS template strings inside JSX attributes, which MDX strips leading indentation from) to offer multi-language perspectives where helpful — e.g. **TypeScript** (balanced mainstream baseline), **C++** (systems/engineering templates & `concepts`), and **Haskell** (academic type classes & algebraic data types). Cover serious undergraduate abstract algebra depth (definitions, formal theorems, collapsible `<Proof>` derivations, counterexamples).
  - **Collapsible mathematical history & real-world case studies (`<Aside>`):** Enrich chapters with collapsed-by-default `<Aside kind="history" title="...">` (math history & conceptual origin) and `<Aside kind="case" title="...">` (concrete engineering, security, puzzle, or cross-disciplinary case studies) so proofs stay vivid without interrupting the core derivation flow. Keep the collapsed `title` concise and scannable, and keep each chapter's `<Aside>` blocks focused (typically 1–3 per chapter) and tightly anchored to the theorem or definition immediately above — expanded prose does not need a rigid word-count cap, so take enough space to explain the story or mechanism clearly while avoiding off-topic essays or sprawling biographical trivia.
  - **Unified pedagogical blocks (`<Callout>` foundation + semantic wrappers + `<Ref id="..." />`):** `<Callout>` is the shared base for both static blocks (`<Axiom>`, `<Definition>`, `<Theorem>`, `<Proposition>`, `<Lemma>`, `<Corollary>`, `<Example>`, and direct `<Callout type="..." tag="..." title="...">`) and collapsible disclosures (`<Proof>`, `<Aside>`, `<ExerciseHint>`, `<ExerciseSolution>`). All string metadata props (`title`, `note`, `Quiz.question`, `QuizOption.label`, `CustomSelect` option `label`, and `<Ref>` popover titles) are parsed through `<InlineMarkdown>`, so write inline `$...$` LaTeX, `` `code` ``, and `**bold**` directly inside plain strings rather than widening props to `ReactNode` or using Unicode math fallbacks. For `<Quiz>`, compose declarative `<QuizOption label="..." correct>` children whose bodies are standard MDX (supporting `$...$` and `<Ref id="..." />`). For direct `<Callout>` blocks, pass a clean `tag` and `title` without emojis or leading `前缀：` text. For semantic math blocks and `<Exercise>`, pass `id` (for symbolic cross-references) and `title`; `num` is **automatically assigned sequentially per chapter and kind** at build time by `scripts/algebraRefsPlugin.ts`, so omit `num`. For `<Proof>`, omit `title` to display the default `展开完整推导` or pass a concise method subtitle (e.g. `<Proof title="对群阶 $|G|$ 施强归纳">`) without repeating `展开证明`. All cross-references must be written explicitly as `<Ref id="lagrange" />` (or `<Ref id="lagrange" sub="(2)" />` / `<Ref id="lagrange">自定义文案</Ref>`); the build fails fast on any unknown `<Ref id="..." />`, avoiding fragile plain-text regex matching.
  - **Structured `<Exercise>` subcomponents:** End every completed chapter with graded `<Exercise id="ex-..." difficulty="基础|进阶|挑战" title="...">` problems composed of declarative Markdown/LaTeX subcomponents — `<ExercisePrompt>`, `<ExerciseHint>`, and `<ExerciseSolution>` directly inside `<Exercise>` for single-part problems, or an optional shared `<ExercisePrompt>` followed by auto-numbered `<ExercisePart>` blocks (each containing its own `<ExercisePrompt>`, optional `<ExerciseHint>`, and `<ExerciseSolution>`) for multi-part problems so hints and solutions expand independently without spoilers.

## Git Workflow & Commit Convention

- **Commit Format:**
  - Title: `<type>: <short message>`, where `<type>` is one of `feat`, `chore`, `chapter`, `doc`, `refactor`, `fix`.
  - Body/description is optional; if included, keep it concise (1–3 sentences, no long walls of text).
  - Never add AI `Co-Authored-By` or AI attribution trailers to commit messages or PR descriptions.
- **Branching Strategy:**
  - Create a feature/chapter branch off `main` for development, then merge it back into `main`.
  - Local development merges directly into `main` without a PR workflow; external contributions merge via PR.

## Authoring a New Chapter

1. Write the chapter prose in `src/chapters/<chapter-id>/index.mdx` using Markdown, `$...$` / `$$...$$` LaTeX math, and fenced code blocks.
2. Use globally injected MDX components directly without importing: `<Aside>`, `<Callout>`, `<Axiom>`, `<Definition>`, `<Theorem>`, `<Proposition>`, `<Lemma>`, `<Corollary>`, `<Example>`, `<Proof>`, `<Exercise>`, `<ExercisePrompt>`, `<ExercisePart>`, `<ExerciseHint>`, `<ExerciseSolution>`, `<Quiz>`, `<QuizOption>`, `<LabBox>`, `<MathTex>`, `<CodeTabs>`, `<CodeTab>`, `<Ref>`.
3. Place chapter-specific interactive labs and `.scss` stylesheets in the same chapter folder, importing shared modules via `@/`.
4. Update the chapter's `status` from `"planned"` to `"ready"` in `src/data/chapters.ts`.
5. Verify with `pnpm format:check && pnpm lint && pnpm build`.
