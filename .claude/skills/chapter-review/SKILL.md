---
name: chapter-review
description: Iteratively review and refine an Algebra4CS chapter using a user-selected Codex model in strict read-only referee mode, reusing the same Codex session across rounds and applying fixes until Codex reports zero remaining issues (PASS). Use when the user asks to review, audit, or polish chapters to convergence.
argument-hint: "<chapter-id or path> [--model <codex-model-id>]"
allowed-tools: Bash, Read, Edit, Write, AskUserQuestion
---

# Chapter Review Skill (Codex Persistent-Session Read-Only Referee + Author Fix Loop)

Use this skill to run a strict **Codex review → Claude fix → Codex resume re-review** convergence loop on one or more Algebra4CS chapters until Codex finds zero remaining issues (`verdict: "PASS"`).

## Role Separation & Hard Constraints

1. **Codex reviewer is strictly read-only:** Every Codex invocation runs through `.claude/skills/chapter-review/scripts/review-chapter.sh` with `read-only` sandbox and inline file contents (zero tool/shell execution required by Codex). Codex NEVER modifies any file; it only produces structured critique JSON.
2. **Reuse the same Codex session across rounds:**
   - Round 1 creates a persistent Codex session and prints `CODEX_SESSION_ID=<uuid>` and `REVIEW_JSON_PATH=<path>` on stderr.
   - Round $k \ge 2$ passes `--session <uuid>` to invoke `codex exec resume <uuid>`, sending **only the unified diff and updated line-numbered files** since Round $k - 1$. This preserves full prior review context and avoids redundant re-reading of unchanged files.
3. **Claude applies the fixes between rounds:** After reading Codex's structured critique, Claude verifies and fixes the defects in the chapter files, runs `pnpm format && pnpm lint && pnpm build`, and resumes the same Codex session for Round $k + 1$.
4. **Never hardcode the reviewer model:**
   - First discover available Codex models via `.claude/skills/chapter-review/scripts/list-codex-models.sh`.
   - If the caller did NOT pass `--model <id>` (or passed an unknown slug), prompt the user to select from the discovered models via `AskUserQuestion`.
5. **Always run Codex reviews in the background & split large chapters:**
   - Launch every `review-chapter.sh` invocation with `run_in_background: true` on the `Bash` tool.
   - When reviewing multiple chapters at once, run them concurrently in parallel background tasks.
   - If a chapter directory exceeds ~45 KB total (e.g., long `index.mdx` plus multiple interactive labs), split Round 1 into two parallel background sessions using `--scope prose` and `--scope code` to keep each reasoning pass fast and avoid upstream gateway idle timeouts. Each scope keeps its own `CODEX_SESSION_ID` and converges independently.

## Workflow

### Step 1 — Discover Models & Confirm Target

1. Run:
   ```bash
   bash .claude/skills/chapter-review/scripts/list-codex-models.sh
   ```
2. Resolve target chapter(s) from `$ARGUMENTS` (e.g., `00`, `02-groups-and-symmetry`, or multiple chapters). If omitted, inspect `src/data/chapters.ts` and ask the user.
3. Confirm the Codex model ID via `AskUserQuestion` if not explicitly passed via `--model <id>`.

### Step 2 — Iterative Review → Fix → Resume Re-Review Loop (Max 5 Rounds per Scope)

If the local machine requires an HTTP/HTTPS proxy (e.g. from local memory or environment), pass it via command env (`HTTPS_PROXY=... HTTP_PROXY=...`) without modifying repository files.

For each target chapter (or `(chapter, scope)` pair when split):

1. **Launch Round 1 Codex review in the background (`run_in_background: true`):**

   ```bash
   bash .claude/skills/chapter-review/scripts/review-chapter.sh \
     --chapter "<chapter-arg>" \
     --model "<model-id>" \
     --scope "<all|prose|code>" \
     --round 1
   ```

   (Optional: pass `--effort low|medium|high` if needed.)
   When it completes, read its output file and capture both `CODEX_SESSION_ID=<uuid>` and `REVIEW_JSON_PATH=<path>`.

2. **Check Convergence & Apply Fixes:**
   - If `verdict === "PASS"` and `issues.length === 0`: this scope has **converged**! Stop looping for it.
   - If `issues.length > 0` and $k < 5$:
     1. Inspect every reported issue against the actual chapter files.
     2. Fix all verified `blocking`, `major`, and `minor` issues directly in the chapter files (following `AGENTS.md`: `@/` imports, plain `.scss`, English code comments, Chinese prose, zero defensive phrasing, and readable multi-line/step-by-step math formatting).
     3. Run `pnpm format && pnpm lint && pnpm build` to ensure zero lint/type/build errors.
     4. Immediately launch Round $k + 1$ in the background **reusing the same `CODEX_SESSION_ID`**:
        ```bash
        bash .claude/skills/chapter-review/scripts/review-chapter.sh \
          --chapter "<chapter-arg>" \
          --model "<model-id>" \
          --scope "<all|prose|code>" \
          --round <k+1> \
          --session "<codex-session-id>" \
          --prev "<round-k-json-path>"
        ```
   - Do NOT poll output files or sleep while waiting; react immediately when completion notifications arrive.
   - If still not `"PASS"` at Round 5, stop and escalate the remaining items to the user.

### Step 3 — Final Convergence Report

Once all target chapters converge, present a concise Chinese summary covering:

1. **收敛总览**：每章使用的 Codex 模型 ID、Session ID、总轮次、最终 `verdict` 与五维评分。
2. **逐轮修复记录**：每轮 Codex 指出的问题以及实际完成的修改。
3. **验证结果**：`pnpm format:check && pnpm lint && pnpm build` 通过状态。
