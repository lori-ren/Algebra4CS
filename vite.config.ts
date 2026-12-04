import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import mdx from "@mdx-js/rollup";
import katex from "katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeSlug from "rehype-slug";
import {
  algebraRefsPlugin,
  createRehypeCrossRefs,
  type HastNode,
} from "./scripts/algebraRefsPlugin";

function getTextContent(node: HastNode): string {
  if (node.type === "text") return node.value ?? "";
  if (!Array.isArray(node.children)) return "";
  return node.children.map(getTextContent).join("");
}

function hasClassName(node: HastNode, target: string): boolean {
  const cls = node.properties?.className;
  if (Array.isArray(cls)) return cls.includes(target);
  if (typeof cls === "string") return cls.split(/\s+/).includes(target);
  return false;
}

// Build-time math validation & compact transform:
// 1. Validate every LaTeX formula with KaTeX at build time (fails fast on syntax errors).
// 2. Emit compact <MathTex tex="..." /> calls instead of expanding every formula into dozens
//    of React VDOM spans (cutting chapter JS bundles by ~90% and VDOM nodes by ~95%).
function rehypeCompactMath() {
  const validateTex = (tex: string, displayMode: boolean) => {
    katex.renderToString(tex, { displayMode, throwOnError: true, strict: "ignore" });
  };

  const makeMathNode = (tex: string, displayMode: boolean) =>
    ({
      type: displayMode ? "mdxJsxFlowElement" : "mdxJsxTextElement",
      name: "MathTex",
      attributes: [
        { type: "mdxJsxAttribute", name: "tex", value: tex },
        ...(displayMode ? [{ type: "mdxJsxAttribute", name: "block", value: null }] : []),
      ],
      children: [],
    }) as unknown as HastNode;

  const visit = (node: HastNode, parent: HastNode | null, index: number | null) => {
    if (!node || typeof node !== "object") return;

    if (node.type === "element" && node.tagName === "pre" && Array.isArray(node.children)) {
      const onlyCode =
        node.children.length === 1 &&
        node.children[0].type === "element" &&
        node.children[0].tagName === "code" &&
        hasClassName(node.children[0], "language-math") &&
        hasClassName(node.children[0], "math-display");
      if (onlyCode && parent && Array.isArray(parent.children) && index !== null) {
        const tex = getTextContent(node.children[0]).trim();
        validateTex(tex, true);
        parent.children[index] = makeMathNode(tex, true);
        return;
      }
    }

    if (
      node.type === "element" &&
      node.tagName === "code" &&
      hasClassName(node, "language-math") &&
      parent &&
      Array.isArray(parent.children) &&
      index !== null
    ) {
      const displayMode = hasClassName(node, "math-display");
      const tex = getTextContent(node).trim();
      validateTex(tex, displayMode);
      parent.children[index] = makeMathNode(tex, displayMode);
      return;
    }

    if (Array.isArray(node.children)) {
      for (let i = 0; i < node.children.length; i++) {
        visit(node.children[i], node, i);
      }
    }
  };

  return (tree: HastNode) => {
    visit(tree, null, null);
  };
}

const chaptersDir = fileURLToPath(new URL("./src/chapters", import.meta.url));
const algebraRefs = algebraRefsPlugin(chaptersDir);
const rehypeCrossRefs = createRehypeCrossRefs(algebraRefs.getValidKeys);

export default defineConfig({
  base: "./",
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  plugins: [
    algebraRefs.plugin,
    {
      enforce: "pre",
      ...mdx({
        providerImportSource: "@mdx-js/react",
        remarkPlugins: [remarkGfm, remarkMath],
        rehypePlugins: [rehypeSlug, rehypeCompactMath, rehypeCrossRefs],
      }),
    },
    react({ include: /\.(jsx|js|mdx|md|tsx|ts)$/ }),
  ],
});
