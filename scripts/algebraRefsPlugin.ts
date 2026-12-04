import fs from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";

export type RefKind = "公理" | "定义" | "定理" | "命题" | "引理" | "推论" | "例" | "习题" | "证明";

export interface RefRouteMeta {
  key: string;
  anchorId: string;
  chapterId: string;
  chapterNum: string;
  defaultLabel: string;
  title: string;
}

export interface RefIndexData {
  routes: Record<string, RefRouteMeta>;
  bodies: Record<string, string>;
}

const SEMANTIC_BLOCKS: Record<string, { kind: RefKind }> = {
  Axiom: { kind: "公理" },
  Definition: { kind: "定义" },
  Theorem: { kind: "定理" },
  Proposition: { kind: "命题" },
  Lemma: { kind: "引理" },
  Corollary: { kind: "推论" },
  Example: { kind: "例" },
  Proof: { kind: "证明" },
};

const AUTO_NUMBERED_BLOCKS = new Set([
  "Definition",
  "Theorem",
  "Proposition",
  "Lemma",
  "Corollary",
  "Example",
  "Exercise",
]);

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function makeMathPlaceholder(tex: string, displayMode: boolean): string {
  const tag = displayMode ? "div" : "span";
  const cls = displayMode ? "ref-math-block" : "ref-math-inline";
  return `<${tag} class="${cls}" data-tex="${escapeHtml(tex.trim())}"></${tag}>`;
}

// Convert concise MDX/Markdown math prose into compact preview markup with data-tex placeholders.
// KaTeX runs lazily in the browser only when the user actually previews a reference.
function renderMarkdownPreviewMarkup(raw: string, resolveLabel: (id: string) => string): string {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  while (lines.length && lines[0].trim() === "") lines.shift();
  while (lines.length && lines[lines.length - 1].trim() === "") lines.pop();
  const minIndent = lines
    .filter((l) => l.trim().length > 0)
    .reduce((acc, l) => Math.min(acc, l.match(/^ */)?.[0].length ?? 0), Infinity);
  const dedented = lines
    .map((l) => (Number.isFinite(minIndent) ? l.slice(minIndent) : l))
    .join("\n");

  const tokens: string[] = [];
  const stash = (html: string) => {
    const id = `@@REFTOK${tokens.length}@@`;
    tokens.push(html);
    return id;
  };

  let text = dedented;

  // 1. Stash fenced code blocks (e.g. ASCII diagrams inside theorem blocks).
  text = text.replace(/```[^\n]*\n([\s\S]*?)```/g, (_, code: string) =>
    stash(`<pre class="ref-preview-pre">${escapeHtml(code.trimEnd())}</pre>`)
  );

  // 2. Stash display math $$...$$.
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, (_, tex: string) =>
    stash(makeMathPlaceholder(tex, true))
  );

  // 3. Stash inline <MathTex tex="..." /> if present.
  text = text.replace(
    /<MathTex\s+tex="([^"]+)"(?:\s+block(?:=\{true\})?)?\s*\/>/g,
    (full, tex: string) => stash(makeMathPlaceholder(tex, /\bblock\b/.test(full)))
  );

  // 4. Stash inline <Ref ... /> inside previews as plain text labels.
  text = text.replace(/<Ref\b([^>]*)\/>/g, (_, attrs: string) => {
    const idMatch = attrs.match(/\bid="([^"]+)"/);
    const subMatch = attrs.match(/\bsub="([^"]+)"/);
    const base = idMatch ? resolveLabel(idMatch[1]) : "";
    return stash(escapeHtml(`${base}${subMatch ? subMatch[1] : ""}`));
  });
  text = text.replace(/<Ref\b[^>]*>([\s\S]*?)<\/Ref>/g, (_, inner: string) =>
    stash(escapeHtml(inner.trim()))
  );

  // 5. Stash inline math $...$ (single line, non-empty).
  text = text.replace(/\$([^$\n]+?)\$/g, (_, tex: string) =>
    stash(makeMathPlaceholder(tex, false))
  );

  // 6. Stash inline code `...` and simple HTML tags.
  text = text.replace(/`([^`\n]+)`/g, (_, code: string) =>
    stash(`<code>${escapeHtml(code)}</code>`)
  );
  text = text.replace(/<code>([\s\S]*?)<\/code>/g, (_, code: string) =>
    stash(`<code>${escapeHtml(code)}</code>`)
  );
  text = text.replace(/<strong>([\s\S]*?)<\/strong>/g, (_, inner: string) =>
    stash(`<strong>${inner}</strong>`)
  );
  text = text.replace(/<br\s*\/?>/g, () => stash("<br />"));

  // 7. Escape remaining raw HTML characters.
  text = escapeHtml(text);

  // 8. Inline bold/italic Markdown.
  text = text.replace(/\*\*([^*\n]+?)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, "$1<em>$2</em>");

  // 9. Group lines into paragraphs and simple bullet / numbered lists.
  const outLines = text.split("\n");
  const blocks: string[] = [];
  let listTag: "ul" | "ol" | null = null;
  let listItems: string[] = [];
  let paraLines: string[] = [];

  const flushPara = () => {
    if (paraLines.length > 0) {
      blocks.push(`<p>${paraLines.join(" ")}</p>`);
      paraLines = [];
    }
  };
  const flushList = () => {
    if (listTag && listItems.length > 0) {
      blocks.push(
        `<${listTag}>${listItems.map((item) => `<li>${item}</li>`).join("")}</${listTag}>`
      );
      listTag = null;
      listItems = [];
    }
  };

  for (const rawLine of outLines) {
    const line = rawLine.trim();
    if (!line) {
      flushPara();
      flushList();
      continue;
    }
    const olMatch = line.match(/^\d+\.\s+(.*)$/);
    const ulMatch = line.match(/^-\s+(.*)$/);
    if (olMatch) {
      flushPara();
      if (listTag && listTag !== "ol") flushList();
      listTag = "ol";
      listItems.push(olMatch[1]);
    } else if (ulMatch) {
      flushPara();
      if (listTag && listTag !== "ul") flushList();
      listTag = "ul";
      listItems.push(ulMatch[1]);
    } else if (listTag && listItems.length > 0) {
      listItems[listItems.length - 1] += " " + line;
    } else {
      paraLines.push(line);
    }
  }
  flushPara();
  flushList();

  let html = blocks.join("");
  for (let pass = 0; pass < 3; pass++) {
    if (!html.includes("@@REFTOK")) break;
    html = html.replace(/@@REFTOK(\d+)@@/g, (_, idx: string) => tokens[Number(idx)] ?? "");
  }
  return html;
}

// Convert JSX <Exercise statement={<>...</>} /> fragment into compact preview markup.
function renderExerciseStatementMarkup(
  statementRaw: string,
  resolveLabel: (id: string) => string
): string {
  const tokens: string[] = [];
  const stash = (html: string) => {
    const id = `@@EXERTOK${tokens.length}@@`;
    tokens.push(html);
    return id;
  };

  let text = statementRaw.trim();
  if (text.startsWith("<>") && text.endsWith("</>")) {
    text = text.slice(2, -3).trim();
  }
  text = text.replace(/\{\s*"([^"]*)"\s*\}/g, "$1");

  text = text.replace(
    /<MathTex\s+tex="([^"]+)"(?:\s+block(?:=\{true\})?)?\s*\/>/g,
    (full, tex: string) => stash(makeMathPlaceholder(tex, /\bblock\b/.test(full)))
  );
  text = text.replace(/<Ref\b([^>]*)\/>/g, (_, attrs: string) => {
    const idMatch = attrs.match(/\bid="([^"]+)"/);
    const subMatch = attrs.match(/\bsub="([^"]+)"/);
    const base = idMatch ? resolveLabel(idMatch[1]) : "";
    return stash(escapeHtml(`${base}${subMatch ? subMatch[1] : ""}`));
  });
  text = text.replace(/<Ref\b[^>]*>([\s\S]*?)<\/Ref>/g, (_, inner: string) =>
    stash(escapeHtml(inner.trim()))
  );
  text = text.replace(/<br\s*\/?>/g, () => stash("<br />"));
  text = text.replace(/<strong>([\s\S]*?)<\/strong>/g, (_, inner: string) =>
    stash(`<strong>${escapeHtml(inner)}</strong>`)
  );
  text = text.replace(/<code>([\s\S]*?)<\/code>/g, (_, inner: string) =>
    stash(`<code>${escapeHtml(inner)}</code>`)
  );

  text = escapeHtml(text);
  for (let pass = 0; pass < 3; pass++) {
    if (!text.includes("@@EXERTOK")) break;
    text = text.replace(/@@EXERTOK(\d+)@@/g, (_, idx: string) => tokens[Number(idx)] ?? "");
  }
  return `<p>${text}</p>`;
}

// Extract balanced JSX prop value for `prop={...}` or `prop="..."`.
function extractJsxProp(tagText: string, propName: string): string | null {
  const re = new RegExp(`\\b${propName}\\s*=\\s*`);
  const m = re.exec(tagText);
  if (!m) return null;
  let i = m.index + m[0].length;
  if (tagText[i] === '"') {
    const end = tagText.indexOf('"', i + 1);
    return end === -1 ? null : tagText.slice(i + 1, end);
  }
  if (tagText[i] === "{") {
    let depth = 0;
    const start = i + 1;
    let inDoubleQuote = false;
    while (i < tagText.length) {
      const ch = tagText[i];
      if (ch === '"' && tagText[i - 1] !== "\\") {
        inDoubleQuote = !inDoubleQuote;
      } else if (!inDoubleQuote) {
        if (ch === "{") depth++;
        else if (ch === "}") {
          depth--;
          if (depth === 0) return tagText.slice(start, i);
        }
      }
      i++;
    }
  }
  return null;
}

function formatSemanticBlockTitle(kind: RefKind, num?: string, title?: string): string {
  const head = num ? `${kind} ${num}` : kind;
  return title ? `${head} ${title}` : head;
}

function parseChapterPrefix(chapterNum: string): string {
  return String(Number.parseInt(chapterNum, 10));
}

function extractChapterNumFromPath(filePath?: string): string | null {
  if (!filePath) return null;
  const normalized = filePath.replace(/\\/g, "/");
  const m = normalized.match(/\/chapters\/(\d{2})-[^/]+\//);
  return m ? m[1] : null;
}

function createAutoNumberer(chapterPrefix: string) {
  const counters: Record<string, number> = {};
  return (tagName: string, explicitNum?: string | null): string | undefined => {
    if (!AUTO_NUMBERED_BLOCKS.has(tagName)) return explicitNum ?? undefined;
    if (explicitNum) {
      const suffix = Number.parseInt(explicitNum.split(".")[1] ?? "", 10);
      if (Number.isFinite(suffix)) {
        counters[tagName] = Math.max(counters[tagName] ?? 0, suffix);
      }
      return explicitNum;
    }
    const next = (counters[tagName] ?? 0) + 1;
    counters[tagName] = next;
    return `${chapterPrefix}.${next}`;
  };
}

interface PendingBody {
  anchorId: string;
  kind: "markdown" | "exercise";
  raw: string;
}

export function buildRefIndex(chaptersDir: string): RefIndexData {
  const routes: Record<string, RefRouteMeta> = {};
  const bodies: Record<string, string> = {};
  if (!fs.existsSync(chaptersDir)) return { routes, bodies };

  const dirs = fs
    .readdirSync(chaptersDir)
    .filter((d) => /^\d{2}-/.test(d))
    .sort();

  const pendingBodies: PendingBody[] = [];

  for (const dir of dirs) {
    const mdxPath = path.join(chaptersDir, dir, "index.mdx");
    if (!fs.existsSync(mdxPath)) continue;
    const content = fs.readFileSync(mdxPath, "utf8");
    const chapterNum = dir.slice(0, 2);
    const resolveAutoNum = createAutoNumberer(parseChapterPrefix(chapterNum));

    // 1. Index semantic math blocks (<Axiom>, <Definition>, <Theorem>, <Proposition>, <Lemma>, <Corollary>, <Example>, <Proof id="...">).
    const blockNames = Object.keys(SEMANTIC_BLOCKS).join("|");
    const semanticRe = new RegExp(`<(${blockNames})\\b([^>]*)>([\\s\\S]*?)<\\/\\1>`, "g");
    for (const m of content.matchAll(semanticRe)) {
      const tagName = m[1];
      const attrs = m[2];
      const body = m[3];
      const spec = SEMANTIC_BLOCKS[tagName];

      const explicitId = extractJsxProp(attrs, "id") ?? undefined;
      const explicitNum = extractJsxProp(attrs, "num") ?? undefined;
      const num = resolveAutoNum(tagName, explicitNum);
      const rawTitle = extractJsxProp(attrs, "title") ?? undefined;

      if (!explicitId) continue;

      const anchorId = `ref-${explicitId}`;
      const defaultLabel = num
        ? `${spec.kind} ${num}`
        : rawTitle
          ? `${spec.kind} ${rawTitle}`
          : spec.kind;
      const title = formatSemanticBlockTitle(spec.kind, num, rawTitle);

      routes[explicitId] = {
        key: explicitId,
        anchorId,
        chapterId: dir,
        chapterNum,
        defaultLabel,
        title,
      };
      pendingBodies.push({ anchorId, kind: "markdown", raw: body });
    }

    // 2. Index <Exercise id="..." ...> blocks.
    const exStartRe = /<Exercise\b/g;
    for (const m of content.matchAll(exStartRe)) {
      let i = m.index! + m[0].length;
      let braceDepth = 0;
      let inDoubleQuote = false;
      while (i < content.length) {
        const ch = content[i];
        if (ch === '"' && content[i - 1] !== "\\") {
          inDoubleQuote = !inDoubleQuote;
        } else if (!inDoubleQuote) {
          if (ch === "{") braceDepth++;
          else if (ch === "}") braceDepth--;
          else if (ch === ">" && braceDepth === 0) break;
        }
        i++;
      }
      const openTag = content.slice(m.index!, i + 1);
      const explicitId = extractJsxProp(openTag, "id") ?? undefined;
      const explicitNum = extractJsxProp(openTag, "num") ?? undefined;
      const num = resolveAutoNum("Exercise", explicitNum);
      if (!explicitId) continue;

      const exTitle = extractJsxProp(openTag, "title") ?? "";
      const difficulty = extractJsxProp(openTag, "difficulty") ?? "";
      const statement = extractJsxProp(openTag, "statement") ?? "";

      const anchorId = `ref-${explicitId}`;
      const defaultLabel = num ? `习题 ${num}` : exTitle || explicitId;
      const title = exTitle
        ? `习题 ${num ?? ""}${difficulty ? `（${difficulty}）` : ""} ${exTitle}`
        : defaultLabel;

      routes[explicitId] = {
        key: explicitId,
        anchorId,
        chapterId: dir,
        chapterNum,
        defaultLabel,
        title,
      };
      pendingBodies.push({ anchorId, kind: "exercise", raw: statement });
    }
  }

  // Render preview bodies in a second pass so nested <Ref id="..." /> resolves to its real label.
  const resolveLabel = (id: string) => routes[id]?.defaultLabel ?? id;
  for (const item of pendingBodies) {
    bodies[item.anchorId] =
      item.kind === "exercise"
        ? renderExerciseStatementMarkup(item.raw, resolveLabel)
        : renderMarkdownPreviewMarkup(item.raw, resolveLabel);
  }

  return { routes, bodies };
}

export interface HastNode {
  type: string;
  tagName?: string;
  name?: string;
  value?: string;
  properties?: { className?: string | string[] };
  attributes?: Array<{ type: string; name: string; value: string | null }>;
  children?: HastNode[];
}

function getJsxStringAttr(node: HastNode, attrName: string): string | null {
  if (!Array.isArray(node.attributes)) return null;
  const attr = node.attributes.find((a) => a.type === "mdxJsxAttribute" && a.name === attrName);
  return typeof attr?.value === "string" ? attr.value : null;
}

function setJsxStringAttr(node: HastNode, attrName: string, value: string): void {
  if (!Array.isArray(node.attributes)) node.attributes = [];
  const existing = node.attributes.find((a) => a.type === "mdxJsxAttribute" && a.name === attrName);
  if (existing) existing.value = value;
  else node.attributes.push({ type: "mdxJsxAttribute", name: attrName, value });
}

// Rehype plugin: injects sequential auto-numbers onto semantic math blocks and <Exercise>,
// and validates that every explicit <Ref id="..." /> points to a registered target.
export function createRehypeCrossRefs(getValidKeys: () => Set<string>) {
  return function rehypeCrossRefs() {
    return (tree: HastNode, file?: { path?: string; history?: string[] }) => {
      const validKeys = getValidKeys();
      const filePath = file?.path ?? file?.history?.[0];
      const chapterNum = extractChapterNumFromPath(filePath);
      const resolveAutoNum = chapterNum ? createAutoNumberer(parseChapterPrefix(chapterNum)) : null;

      const visit = (node: HastNode) => {
        if (!node || typeof node !== "object") return;

        const isJsx = node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement";

        if (isJsx && node.name && AUTO_NUMBERED_BLOCKS.has(node.name) && resolveAutoNum) {
          const explicitNum = getJsxStringAttr(node, "num");
          const resolvedNum = resolveAutoNum(node.name, explicitNum);
          if (resolvedNum && !explicitNum) {
            setJsxStringAttr(node, "num", resolvedNum);
          }
        }

        if (isJsx && node.name === "Ref") {
          const refId = getJsxStringAttr(node, "id");
          if (refId && !validKeys.has(refId)) {
            throw new Error(
              `Unknown <Ref id="${refId}" /> in ${filePath ?? "MDX file"}. Add id="${refId}" to the target block.`
            );
          }
        }

        if (Array.isArray(node.children)) {
          for (const child of node.children) {
            visit(child);
          }
        }
      };

      visit(tree);
    };
  };
}

const ROUTES_VIRTUAL_ID = "virtual:algebra-ref-routes";
const RESOLVED_ROUTES_ID = "\0" + ROUTES_VIRTUAL_ID;
const BODIES_VIRTUAL_ID = "virtual:algebra-ref-bodies";
const RESOLVED_BODIES_ID = "\0" + BODIES_VIRTUAL_ID;

export function algebraRefsPlugin(chaptersDir: string): {
  plugin: Plugin;
  getValidKeys: () => Set<string>;
} {
  let cached: RefIndexData | null = null;

  const ensureData = () => {
    if (!cached) {
      cached = buildRefIndex(chaptersDir);
    }
    return cached;
  };

  const plugin: Plugin = {
    name: "algebra-refs-index",
    resolveId(id) {
      if (id === ROUTES_VIRTUAL_ID) return RESOLVED_ROUTES_ID;
      if (id === BODIES_VIRTUAL_ID) return RESOLVED_BODIES_ID;
      return null;
    },
    load(id) {
      if (id === RESOLVED_ROUTES_ID) {
        return `export const REF_ROUTES = ${JSON.stringify(ensureData().routes)};`;
      }
      if (id === RESOLVED_BODIES_ID) {
        return `export const REF_BODIES = ${JSON.stringify(ensureData().bodies)};`;
      }
      return null;
    },
    handleHotUpdate({ file, server }) {
      if (file.endsWith(".mdx") && file.startsWith(chaptersDir)) {
        cached = null;
        for (const vid of [RESOLVED_ROUTES_ID, RESOLVED_BODIES_ID]) {
          const mod = server.moduleGraph.getModuleById(vid);
          if (mod) server.moduleGraph.invalidateModule(mod);
        }
      }
    },
  };

  return {
    plugin,
    getValidKeys: () => new Set(Object.keys(ensureData().routes)),
  };
}
