/// <reference types="vite/client" />

declare module "*.mdx" {
  import type { ComponentType } from "react";
  import type { MDXComponents } from "mdx/types";
  const MDXContent: ComponentType<{ components?: MDXComponents }>;
  export default MDXContent;
}

declare module "virtual:algebra-ref-routes" {
  export interface AlgebraRefRouteMeta {
    key: string;
    anchorId: string;
    chapterId: string;
    chapterNum: string;
    defaultLabel: string;
    title: string;
  }
  export const REF_ROUTES: Record<string, AlgebraRefRouteMeta>;
}

declare module "virtual:algebra-ref-bodies" {
  export const REF_BODIES: Record<string, string>;
}
