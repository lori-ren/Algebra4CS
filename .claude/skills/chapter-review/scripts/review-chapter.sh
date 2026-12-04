#!/usr/bin/env bash
set -euo pipefail

# Strict read-only chapter reviewer backed by Codex CLI with:
# - Persistent session reuse across rounds (`codex exec resume <uuid>`) sending only diffs + modified files.
# - Lean prompts (avoids duplicating JSON schema and unrelated chapters metadata).
# - Optional `--scope prose|code|all` so large chapters can split prose vs. interactive labs cleanly.
# - Configurable `--effort low|medium|high` (default: medium) to balance depth and gateway timeouts.
#
# Usage:
#   Round 1:
#     review-chapter.sh --chapter <id-or-dir> --model <model-id> [--scope all|prose|code] [--effort medium] --round 1
#   Round k >= 2 (reuse same Codex session):
#     review-chapter.sh --chapter <id-or-dir> --model <model-id> [--scope all|prose|code] --round <k> --session <uuid> [--prev <json-path>]

usage() {
  cat <<'USAGE' >&2
Usage:
  review-chapter.sh --chapter <id-or-dir> --model <codex-model-id> [options]

Options:
  -c, --chapter <arg>      Chapter id (e.g. 02-groups-and-symmetry), numeric prefix (e.g. 02), or relative path
  -m, --model <model>      Codex model id to use (discover with list-codex-models.sh)
  -r, --round <n>          Review round number (default: 1)
  -s, --session <uuid>     Codex session ID from Round 1 (enables `codex exec resume` for Round >= 2)
  -p, --prev <path>        Previous round review JSON path (optional when resuming; fallback if starting fresh)
      --scope <scope>      Files to review: all | prose | code (default: all)
      --effort <level>     Codex reasoning effort override: low | medium | high (optional)
  -h, --help               Show this help message
USAGE
}

TARGET_ARG=""
MODEL=""
ROUND="1"
SESSION_ID=""
PREV_REVIEW=""
SCOPE="all"
EFFORT=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    -c|--chapter)
      TARGET_ARG="${2:-}"
      shift 2
      ;;
    -m|--model)
      MODEL="${2:-}"
      shift 2
      ;;
    -r|--round)
      ROUND="${2:-}"
      shift 2
      ;;
    -s|--session)
      SESSION_ID="${2:-}"
      shift 2
      ;;
    -p|--prev)
      PREV_REVIEW="${2:-}"
      shift 2
      ;;
    --scope)
      SCOPE="${2:-}"
      shift 2
      ;;
    --effort)
      EFFORT="${2:-}"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Error: unknown argument '$1'." >&2
      usage
      exit 2
      ;;
  esac
done

if [[ -z "${TARGET_ARG}" || -z "${MODEL}" ]]; then
  echo "Error: both --chapter and --model are required." >&2
  usage
  exit 2
fi

if ! [[ "${ROUND}" =~ ^[1-9][0-9]*$ ]]; then
  echo "Error: --round must be a positive integer." >&2
  exit 2
fi

if [[ "${SCOPE}" != "all" && "${SCOPE}" != "prose" && "${SCOPE}" != "code" ]]; then
  echo "Error: --scope must be one of: all, prose, code." >&2
  exit 2
fi

REPO_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SCHEMA_PATH="${SKILL_DIR}/review-schema.json"

# Resolve target chapter directory from id, numeric prefix, or relative path.
if [[ -d "${REPO_ROOT}/${TARGET_ARG}" ]]; then
  CHAPTER_REL="${TARGET_ARG#./}"
elif [[ -d "${REPO_ROOT}/src/chapters/${TARGET_ARG}" ]]; then
  CHAPTER_REL="src/chapters/${TARGET_ARG}"
else
  MATCH="$(find "${REPO_ROOT}/src/chapters" -mindepth 1 -maxdepth 1 -type d -name "${TARGET_ARG}*" | sort | head -n 1 || true)"
  if [[ -n "${MATCH}" ]]; then
    CHAPTER_REL="${MATCH#${REPO_ROOT}/}"
  else
    echo "Error: cannot resolve chapter directory for '${TARGET_ARG}'." >&2
    exit 1
  fi
fi

CHAPTER_DIR="${REPO_ROOT}/${CHAPTER_REL}"
if [[ ! -f "${CHAPTER_DIR}/index.mdx" ]]; then
  echo "Error: '${CHAPTER_REL}/index.mdx' not found." >&2
  exit 1
fi

# Isolate state per (chapter, scope) so concurrent prose/code reviews never collide.
STATE_KEY="$(printf '%s__%s' "${CHAPTER_REL}" "${SCOPE}" | tr '/ ' '__')"
STATE_ROOT="${TMPDIR:-/tmp}/algebra4cs-review-${STATE_KEY}"
mkdir -p "${STATE_ROOT}"

SNAP_CUR="${STATE_ROOT}/snapshot-round-${ROUND}"
SNAP_PREV="${STATE_ROOT}/snapshot-round-$((ROUND - 1))"
rm -rf "${SNAP_CUR}"
mkdir -p "${SNAP_CUR}"

# Copy only in-scope files into the snapshot.
node -e '
const fs = require("fs");
const path = require("path");
const [chapterDir, snapCur, scope] = process.argv.slice(1);

function matchesScope(name) {
  const isProse = name.endsWith(".mdx") || name.endsWith(".md");
  if (scope === "prose") return isProse;
  if (scope === "code") return !isProse;
  return true;
}

const files = fs
  .readdirSync(chapterDir)
  .sort()
  .filter((name) => fs.statSync(path.join(chapterDir, name)).isFile() && matchesScope(name));

if (files.length === 0) {
  console.error(`Error: no files matched scope "${scope}" in ${chapterDir}.`);
  process.exit(1);
}

for (const name of files) {
  fs.copyFileSync(path.join(chapterDir, name), path.join(snapCur, name));
}
' "${CHAPTER_DIR}" "${SNAP_CUR}" "${SCOPE}"

PROMPT_FILE="${STATE_ROOT}/prompt-round-${ROUND}.txt"
RAW_OUT="${STATE_ROOT}/raw-round-${ROUND}.txt"
OUT_JSON="${STATE_ROOT}/review-round-${ROUND}.json"
CODEX_LOG="${STATE_ROOT}/codex-round-${ROUND}.log"

DIFF_FILE="${STATE_ROOT}/diff-round-${ROUND}.patch"
: > "${DIFF_FILE}"
if [[ "${ROUND}" -gt 1 && -d "${SNAP_PREV}" ]]; then
  diff -ruN "${SNAP_PREV}" "${SNAP_CUR}" > "${DIFF_FILE}" || true
fi

# Build lean prompt via Node.
# Note: --output-schema already enforces the JSON Schema at the API layer, so we avoid pasting the full schema verbatim.
node -e '
const fs = require("fs");
const path = require("path");

const [
  repoRoot,
  chapterRel,
  model,
  scope,
  roundStr,
  sessionId,
  prevJsonPath,
  snapPrev,
  snapCur,
  diffPath,
  promptFile,
] = process.argv.slice(1);

const round = Number(roundStr);
const isResume = round >= 2 && Boolean(sessionId);
const chapterId = path.basename(chapterRel);

function numbered(filePath) {
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  return lines.map((line, i) => `${String(i + 1).padStart(4, " ")} | ${line}`).join("\n");
}

// Extract compact chapter registry context (just id, num, title, status, summary for all chapters)
// rather than dumping the entire TypeScript file with imports.
function compactRegistry() {
  const regText = fs.readFileSync(path.join(repoRoot, "src/data/chapters.ts"), "utf8");
  const entryMatches = [...regText.matchAll(/id:\s*"([^"]+)"[\s\S]*?num:\s*"([^"]+)"[\s\S]*?title:\s*"([^"]+)"[\s\S]*?status:\s*"([^"]+)"[\s\S]*?summary:\s*"([^"]+)"/g)];
  if (entryMatches.length === 0) return "";
  return entryMatches
    .map((m) => {
      const marker = m[1] === chapterId ? " <-- TARGET" : "";
      return `- [${m[2]}] ${m[1]} (${m[4]}): ${m[3]} — ${m[5]}${marker}`;
    })
    .join("\n");
}

const inScopeNames = fs.readdirSync(snapCur).sort();

let prompt = "";

if (!isResume) {
  const filesDump = inScopeNames
    .map((name) => {
      const rel = path.join(chapterRel, name);
      return `===== FILE: ${rel} =====\n${numbered(path.join(snapCur, name))}\n===== END FILE: ${rel} =====`;
    })
    .join("\n\n");

  const scopeGuidance =
    scope === "prose"
      ? "Review Scope: PROSE ONLY (index.mdx — focus on math rigor, proofs, worked examples, counterexamples, exercises/solutions, inline code snippets, and style/conventions)."
      : scope === "code"
        ? "Review Scope: INTERACTIVE LABS & CODE ONLY (*.tsx, *.ts, *.scss — focus on mathematical faithfulness of algorithms/UI, edge cases, @/ imports, plain .scss without inline styles, English code comments, and Chinese user-facing copy)."
        : "Review Scope: FULL CHAPTER (index.mdx + all interactive lab code and SCSS files).";

  const prevBlock =
    round === 1
      ? `This is Round 1 (initial audit): set "round": 1, "previous_issues_status": [], and assign sequential IDs R1-1, R1-2...`
      : prevJsonPath && fs.existsSync(prevJsonPath)
        ? `This is Round ${round} (re-audit after author edits). Verify every prior issue in "previous_issues_status" ("fixed"|"partially-fixed"|"unfixed"), re-include unfixed ones, and add any regressions with IDs R${round}-1...\nPrevious JSON:\n${fs.readFileSync(prevJsonPath, "utf8").trim()}`
        : "";

  prompt = `You are a strict undergraduate abstract algebra textbook referee and senior software engineer reviewing Algebra4CS.

RULES:
- DO NOT call any shell command or tool. All target files are provided inline with exact line numbers.
- Strictly read-only. Output ONLY a single raw JSON object (no markdown fences) with EXACT top-level keys:
  {"chapter":"${chapterRel}","round":${round},"verdict":"PASS"|"REVISE","summary":"...","scores":{"mathematical_rigor":1-10,"pedagogical_clarity":1-10,"programming_scaffolding":1-10,"exercise_quality":1-10,"style_and_conventions":1-10},"previous_issues_status":[{"id":"...","status":"fixed"|"partially-fixed"|"unfixed","note":"..."}],"issues":[{"id":"...","severity":"blocking"|"major"|"minor","category":"math-correctness"|"proof-gap"|"pedagogy-depth"|"example-or-counterexample"|"exercise-solution"|"interactive-lab-or-code"|"style-and-conventions","location":"file:line","problem":"...","suggestion":"..."}],"strengths":["..."]}
- Write all text values in concise Chinese.
- Set "verdict": "PASS" ONLY when "issues" is [] (zero blocking/major/minor issues); otherwise "REVISE".
- Always include exact repo-relative file paths and line numbers in "location".

Target: ${chapterRel} | Scope: ${scope} | Round: ${round} | Model: ${model}
${scopeGuidance}

Project Conventions (from AGENTS.md):
- Language: Chinese for chapter prose, exercises, and user-facing UI labels; English for code comments.
- Tone: calm, rigorous, intuitive, optional subtle dry humor; strictly NO unnecessary defensive phrasing ("不是...而是...", "并非...而是...", "不再...而是...").
- Math Formatting: never cram multiple matrices, many relations, or long multi-step derivations into a single overcrowded display line; use aligned multi-line layouts or step-by-step derivations, and place $$ on its own lines for multi-line \\begin{aligned} blocks (short single-line $$...$$ equations are fine).
- MDX Emphasis Safety (CommonMark + CJK): never put trailing ：/。 or quotes inside **...**/*...* adjacent to CJK/alphanumeric text (e.g., write "**术语**：说明" instead of "**术语：**说明", and add spaces outside **...** when starting/ending with punctuation or $ adjacent to text) so raw asterisks never leak into rendered output.
- Depth & Scaffolding: serious undergraduate abstract algebra rigor (definitions, worked examples, counterexamples, proofs, graded <Exercise> 基础/进阶/挑战 with hints & solutions), paired with clear motivation before major theorems and brief proof-strategy signposts ("思路导航") inside non-trivial proofs so programmers without math-major training can follow why key constructions work.
- Code & Styling: @/ alias for cross-directory imports (no ../), plain .scss (no .module.scss, no inline style={...}), mathematically accurate algorithms/edge cases.

Course Outline Context:
${compactRegistry()}

${prevBlock}

Source Files (exact line numbers):

${filesDump}
`;
} else {
  const diffText = fs.existsSync(diffPath) ? fs.readFileSync(diffPath, "utf8").trim() : "";

  const changedBlocks = [];
  for (const name of inScopeNames) {
    const curFile = path.join(snapCur, name);
    const prevFile = path.join(snapPrev, name);
    const curContent = fs.readFileSync(curFile, "utf8");
    const prevContent = fs.existsSync(prevFile) ? fs.readFileSync(prevFile, "utf8") : null;
    if (curContent !== prevContent) {
      const rel = path.join(chapterRel, name);
      changedBlocks.push(`===== UPDATED FILE: ${rel} =====\n${numbered(curFile)}\n===== END FILE: ${rel} =====`);
    }
  }

  const changedDump =
    changedBlocks.length > 0
      ? changedBlocks.join("\n\n")
      : "(No in-scope files changed since the previous round.)";

  prompt = `Review Round ${round} (resuming the same session after author revisions).
Target: ${chapterRel} | Scope: ${scope}

RULES:
- DO NOT call any shell command or tool. Diff and updated files are inline below.
- Strictly read-only. Output ONLY a single raw JSON object (no markdown fences) with EXACT top-level keys:
  {"chapter":"${chapterRel}","round":${round},"verdict":"PASS"|"REVISE","summary":"...","scores":{"mathematical_rigor":1-10,"pedagogical_clarity":1-10,"programming_scaffolding":1-10,"exercise_quality":1-10,"style_and_conventions":1-10},"previous_issues_status":[{"id":"...","status":"fixed"|"partially-fixed"|"unfixed","note":"..."}],"issues":[{"id":"...","severity":"blocking"|"major"|"minor","category":"math-correctness"|"proof-gap"|"pedagogy-depth"|"example-or-counterexample"|"exercise-solution"|"interactive-lab-or-code"|"style-and-conventions","location":"file:line","problem":"...","suggestion":"..."}],"strengths":["..."]}
- Write all text values in concise Chinese.
- Verify every issue from Round ${round - 1} in "previous_issues_status" ("fixed"|"partially-fixed"|"unfixed").
- Re-include any unfixed/partially-fixed issue in "issues", and report any genuine regression introduced by the edits (IDs R${round}-1...).
- Do NOT invent nitpicks to prolong the loop: if all prior issues are genuinely fixed and no real defects remain, return "issues": [] and "verdict": "PASS".

Unified Diff (Round ${round - 1} -> Round ${round}):
\`\`\`diff
${diffText || "(empty diff)"}
\`\`\`

Updated File Contents (unchanged files remain identical to earlier turns):

${changedDump}
`;
}

fs.writeFileSync(promptFile, prompt, "utf8");
' "${REPO_ROOT}" "${CHAPTER_REL}" "${MODEL}" "${SCOPE}" "${ROUND}" "${SESSION_ID}" "${PREV_REVIEW}" "${SNAP_PREV}" "${SNAP_CUR}" "${DIFF_FILE}" "${PROMPT_FILE}"

EXTRA_ARGS=()
if [[ -n "${EFFORT}" ]]; then
  EXTRA_ARGS+=(-c "model_reasoning_effort=\"${EFFORT}\"")
fi

# Execute Codex in read-only mode:
# - Round 1 (or fresh): create a persistent session so Round >= 2 can resume it.
# - Round >= 2 with --session: resume the exact same Codex session.
if [[ "${ROUND}" -ge 2 && -n "${SESSION_ID}" ]]; then
  codex exec resume \
    -m "${MODEL}" \
    -c 'sandbox_mode="read-only"' \
    ${EXTRA_ARGS[@]+"${EXTRA_ARGS[@]}"} \
    --output-schema "${SCHEMA_PATH}" \
    -o "${RAW_OUT}" \
    "${SESSION_ID}" \
    - < "${PROMPT_FILE}" > "${CODEX_LOG}" 2>&1
  ACTIVE_SESSION_ID="${SESSION_ID}"
else
  codex exec \
    -m "${MODEL}" \
    -s read-only \
    -C "${REPO_ROOT}" \
    ${EXTRA_ARGS[@]+"${EXTRA_ARGS[@]}"} \
    --output-schema "${SCHEMA_PATH}" \
    -o "${RAW_OUT}" \
    - < "${PROMPT_FILE}" > "${CODEX_LOG}" 2>&1
  ACTIVE_SESSION_ID="$(grep -Eo 'session id: [0-9a-f-]+' "${CODEX_LOG}" | head -n 1 | awk '{print $3}' || true)"
fi

# Extract and validate clean JSON from Codex output.
node -e '
const fs = require("fs");
const [rawPath, outPath] = process.argv.slice(1);
let text = fs.readFileSync(rawPath, "utf8").trim();
text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
const first = text.indexOf("{");
const last = text.lastIndexOf("}");
if (first === -1 || last === -1) {
  console.error("Error: Codex output did not contain a JSON object.");
  process.exit(1);
}
const obj = JSON.parse(text.slice(first, last + 1));
const required = ["chapter", "round", "verdict", "summary", "scores", "previous_issues_status", "issues", "strengths"];
for (const key of required) {
  if (!(key in obj)) {
    console.error(`Error: Codex review JSON missing required key "${key}".`);
    process.exit(1);
  }
}
fs.writeFileSync(outPath, JSON.stringify(obj, null, 2) + "\n", "utf8");
' "${RAW_OUT}" "${OUT_JSON}"

cat "${OUT_JSON}"
echo "REVIEW_JSON_PATH=${OUT_JSON}" >&2
if [[ -n "${ACTIVE_SESSION_ID}" ]]; then
  echo "CODEX_SESSION_ID=${ACTIVE_SESSION_ID}" >&2
fi
