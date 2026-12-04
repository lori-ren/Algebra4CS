import fs from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";

export type RefKind = "定义" | "定理" | "命题" | "引理" | "推论" | "例" | "习题" | "证明";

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

const KIND_SLUG: Record<RefKind, string> = {
  定义: "def",
  定理: "thm",
  命题: "prop",
  引理: "lem",
  推论: "cor",
  例: "ex",
  习题: "prob",
  证明: "proof",
};

const SEMANTIC_BLOCKS: Record<string, { kind: RefKind; icon: string }> = {
  Definition: { kind: "定义", icon: "📐" },
  Theorem: { kind: "定理", icon: "📜" },
  Proposition: { kind: "命题", icon: "📜" },
  Lemma: { kind: "引理", icon: "📜" },
  Corollary: { kind: "推论", icon: "📜" },
  Example: { kind: "例", icon: "🔎" },
  Proof: { kind: "证明", icon: "🧾" },
};

const TITLE_KEY_RE = /(定义|定理|命题|引理|推论|例)\s*(\d+\.\d+)/g;
export const INLINE_REF_RE =
  /(?:第\s*\d+\s*章\s*)?(定义|定理|命题|引理|推论|例|习题)\s*(\d+\.\d+)(?:\s*\(\d+\))*/g;

export function makeAnchorId(kind: RefKind, num: string): string {
  return `ref-${KIND_SLUG[kind]}-${num.replace(/\./g, "-")}`;
}

export function extractKeysFromCalloutTitle(title: string): Array<{ kind: RefKind; num: string }> {
  const results: Array<{ kind: RefKind; num: string }> = [];
  for (const m of title.matchAll(TITLE_KEY_RE)) {
    results.push({ kind: m[1] as RefKind, num: m[2] });
  }
  return results;
}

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
function renderMarkdownPreviewMarkup(raw: string): string {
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
    /<MathTex\s+tex="([^"]+)"(?:\s+(?:block|display)(?:=\{true\})?)?\s*\/>/g,
    (full, tex: string) => {
      const isBlock = /\b(?:block|display)\b/.test(full);
      return stash(makeMathPlaceholder(tex, isBlock));
    }
  );

  // 4. Stash inline <Ref ... /> inside previews as plain text labels.
  text = text.replace(/<Ref\b([^>]*)\/>/g, (_, attrs: string) => {
    const labelMatch = attrs.match(/\blabel="([^"]+)"/) ?? attrs.match(/\bid="([^"]+)"/);
    return stash(escapeHtml(labelMatch ? labelMatch[1] : ""));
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
function renderExerciseStatementMarkup(statementRaw: string): string {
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
    /<MathTex\s+tex="([^"]+)"(?:\s+(?:block|display)(?:=\{true\})?)?\s*\/>/g,
    (full, tex: string) => {
      const isBlock = /\b(?:block|display)\b/.test(full);
      return stash(makeMathPlaceholder(tex, isBlock));
    }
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

function formatTitlePlain(rawTitle: string): string {
  return rawTitle.replace(/\$([^$]+)\$/g, (_, tex: string) =>
    tex.replace(/\\mathbb\{([A-Z])\}/g, "$1").replace(/[{}]/g, "")
  );
}

function formatSemanticBlockTitle(kind: RefKind, icon: string, num?: string, title?: string) {
  const head = num ? `${icon} ${kind} ${num}` : `${icon} ${kind}`;
  if (!title) return head;
  if (kind === "例") return `${head}：${title}`;
  return `${head}（${title}）`;
}

export function buildRefIndex(chaptersDir: string): RefIndexData {
  const routes: Record<string, RefRouteMeta> = {};
  const bodies: Record<string, string> = {};
  if (!fs.existsSync(chaptersDir)) return { routes, bodies };

  const dirs = fs
    .readdirSync(chaptersDir)
    .filter((d) => /^\d{2}-/.test(d))
    .sort();

  const registerEntry = (
    keys: string[],
    anchorId: string,
    chapterId: string,
    chapterNum: string,
    defaultLabel: string,
    title: string,
    bodyMarkup: string
  ) => {
    bodies[anchorId] = bodyMarkup;
    for (const key of keys) {
      routes[key] = {
        key,
        anchorId,
        chapterId,
        chapterNum,
        defaultLabel,
        title,
      };
    }
  };

  for (const dir of dirs) {
    const mdxPath = path.join(chaptersDir, dir, "index.mdx");
    if (!fs.existsSync(mdxPath)) continue;
    const content = fs.readFileSync(mdxPath, "utf8");
    const chapterNum = dir.slice(0, 2);

    // 1. Index self-registering semantic components: <Definition>, <Theorem>, <Proposition>, <Lemma>, <Corollary>, <Example>, <Proof id="...">
    const blockNames = Object.keys(SEMANTIC_BLOCKS).join("|");
    const semanticRe = new RegExp(`<(${blockNames})\\b([^>]*)>([\\s\\S]*?)<\\/\\1>`, "g");
    for (const m of content.matchAll(semanticRe)) {
      const tagName = m[1];
      const attrs = m[2];
      const body = m[3];
      const spec = SEMANTIC_BLOCKS[tagName];

      const explicitId = extractJsxProp(attrs, "id") ?? undefined;
      const num = extractJsxProp(attrs, "num") ?? undefined;
      const rawTitle = extractJsxProp(attrs, "title") ?? undefined;

      // Proofs only register when an explicit `id` is provided so anonymous proofs don't clutter the index.
      if (tagName === "Proof" && !explicitId) continue;
      if (!explicitId && !num) continue;

      const anchorId = explicitId ? `ref-${explicitId}` : makeAnchorId(spec.kind, num!);
      const defaultLabel = num
        ? `${spec.kind} ${num}`
        : rawTitle
          ? `${spec.kind}（${formatTitlePlain(rawTitle)}）`
          : spec.kind;
      const cleanTitle = formatTitlePlain(
        formatSemanticBlockTitle(spec.kind, spec.icon, num, rawTitle)
      );
      const bodyMarkup = renderMarkdownPreviewMarkup(body);

      const keys: string[] = [];
      if (explicitId) keys.push(explicitId);
      if (num) keys.push(`${spec.kind} ${num}`);
      registerEntry(keys, anchorId, dir, chapterNum, defaultLabel, cleanTitle, bodyMarkup);
    }

    // 2. Index legacy/general <Callout ... title="...">...</Callout> blocks with explicit `id` or numbered titles.
    const calloutRe = /<Callout\b([^>]*)>([\s\S]*?)<\/Callout>/g;
    for (const m of content.matchAll(calloutRe)) {
      const attrs = m[1];
      const body = m[2];
      const explicitId = extractJsxProp(attrs, "id") ?? undefined;
      const rawTitle = extractJsxProp(attrs, "title") ?? "";
      const extracted = rawTitle ? extractKeysFromCalloutTitle(rawTitle) : [];
      if (!explicitId && extracted.length === 0) continue;

      const anchorId = explicitId
        ? `ref-${explicitId}`
        : makeAnchorId(extracted[0].kind, extracted[0].num);
      const bodyMarkup = renderMarkdownPreviewMarkup(body);
      const cleanTitle = formatTitlePlain(rawTitle);

      bodies[anchorId] = bodyMarkup;
      if (explicitId) {
        routes[explicitId] = {
          key: explicitId,
          anchorId,
          chapterId: dir,
          chapterNum,
          defaultLabel:
            extracted.length > 0 ? `${extracted[0].kind} ${extracted[0].num}` : cleanTitle,
          title: cleanTitle,
        };
      }
      for (const { kind, num } of extracted) {
        const key = `${kind} ${num}`;
        routes[key] = {
          key,
          anchorId,
          chapterId: dir,
          chapterNum,
          defaultLabel: key,
          title: cleanTitle,
        };
      }
    }

    // 3. Index <Exercise num="X.Y" id="..." title="..." statement={...}> blocks.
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
      const num = extractJsxProp(openTag, "num");
      const explicitId = extractJsxProp(openTag, "id") ?? undefined;
      if (!num && !explicitId) continue;
      const exTitle = extractJsxProp(openTag, "title") ?? "";
      const difficulty = extractJsxProp(openTag, "difficulty") ?? "";
      const statement = extractJsxProp(openTag, "statement") ?? "";

      const anchorId = explicitId ? `ref-${explicitId}` : makeAnchorId("习题", num!);
      const defaultLabel = num ? `习题 ${num}` : exTitle || explicitId!;
      const labelTitle = exTitle
        ? `✏️ 习题 ${num ?? ""}${difficulty ? `（${difficulty}）` : ""}：${exTitle}`
        : `✏️ ${defaultLabel}`;

      const keys: string[] = [];
      if (explicitId) keys.push(explicitId);
      if (num) keys.push(`习题 ${num}`);
      registerEntry(
        keys,
        anchorId,
        dir,
        chapterNum,
        defaultLabel,
        labelTitle,
        renderExerciseStatementMarkup(statement)
      );
    }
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

const SKIP_TAGS = new Set(["code", "pre", "a", "h1", "h2", "h3", "h4", "script", "style"]);
const SKIP_JSX = new Set(["MathTex", "CodeBlock", "CodeTabs", "CodeTab", "Ref"]);

// Rehype plugin: injects anchor IDs on numbered <Callout> / <Exercise> blocks and transforms
// natural-language references (e.g. "引理 3.1(3)", "第 2 章命题 2.2") into <Ref id="..." label="..." />.
export function createRehypeCrossRefs(getValidKeys: () => Set<string>) {
  return function rehypeCrossRefs() {
    return (tree: HastNode) => {
      const validKeys = getValidKeys();

      const visit = (node: HastNode, skipRefs: boolean, selfKeys: Set<string>) => {
        if (!node || typeof node !== "object") return;

        let nextSelfKeys = selfKeys;
        const isJsx = node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement";

        if (isJsx && node.name && node.name in SEMANTIC_BLOCKS) {
          const spec = SEMANTIC_BLOCKS[node.name];
          const explicitId = getJsxStringAttr(node, "id");
          const num = getJsxStringAttr(node, "num");
          if (explicitId || num) {
            nextSelfKeys = new Set(selfKeys);
            if (explicitId) nextSelfKeys.add(explicitId);
            if (num) nextSelfKeys.add(`${spec.kind} ${num}`);
          }
        }

        if (isJsx && node.name === "Callout") {
          const explicitId = getJsxStringAttr(node, "id");
          const title = getJsxStringAttr(node, "title");
          const keys = title ? extractKeysFromCalloutTitle(title) : [];
          if (explicitId) {
            setJsxStringAttr(node, "id", `ref-${explicitId}`);
            nextSelfKeys = new Set(selfKeys);
            nextSelfKeys.add(explicitId);
            for (const k of keys) nextSelfKeys.add(`${k.kind} ${k.num}`);
          } else if (keys.length > 0) {
            setJsxStringAttr(node, "id", makeAnchorId(keys[0].kind, keys[0].num));
            nextSelfKeys = new Set(selfKeys);
            for (const k of keys) nextSelfKeys.add(`${k.kind} ${k.num}`);
          }
        }

        if (isJsx && node.name === "Exercise") {
          const explicitId = getJsxStringAttr(node, "id");
          const num = getJsxStringAttr(node, "num");
          if (explicitId) {
            setJsxStringAttr(node, "id", `ref-${explicitId}`);
            nextSelfKeys = new Set(selfKeys);
            nextSelfKeys.add(explicitId);
            if (num) nextSelfKeys.add(`习题 ${num}`);
          } else if (num) {
            setJsxStringAttr(node, "id", makeAnchorId("习题", num));
            nextSelfKeys = new Set(selfKeys);
            nextSelfKeys.add(`习题 ${num}`);
          }
        }

        const nextSkip =
          skipRefs ||
          (node.type === "element" && !!node.tagName && SKIP_TAGS.has(node.tagName)) ||
          (isJsx && !!node.name && SKIP_JSX.has(node.name));

        if (!Array.isArray(node.children)) return;

        const nextChildren: HastNode[] = [];
        for (const child of node.children) {
          if (!nextSkip && child.type === "text" && typeof child.value === "string") {
            const text = child.value;
            let lastIdx = 0;
            let matchedAny = false;

            for (const m of text.matchAll(INLINE_REF_RE)) {
              const fullMatch = m[0];
              const kind = m[1] as RefKind;
              const num = m[2];
              const key = `${kind} ${num}`;
              if (!validKeys.has(key) || nextSelfKeys.has(key)) continue;

              matchedAny = true;
              const start = m.index!;
              if (start > lastIdx) {
                nextChildren.push({ type: "text", value: text.slice(lastIdx, start) });
              }
              nextChildren.push({
                type: "mdxJsxTextElement",
                name: "Ref",
                attributes: [
                  { type: "mdxJsxAttribute", name: "id", value: key },
                  { type: "mdxJsxAttribute", name: "label", value: fullMatch },
                ],
                children: [],
              });
              lastIdx = start + fullMatch.length;
            }

            if (matchedAny) {
              if (lastIdx < text.length) {
                nextChildren.push({ type: "text", value: text.slice(lastIdx) });
              }
              continue;
            }
          }

          visit(child, nextSkip, nextSelfKeys);
          nextChildren.push(child);
        }

        node.children = nextChildren;
      };

      visit(tree, false, new Set());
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
