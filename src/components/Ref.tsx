import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { REF_ROUTES } from "virtual:algebra-ref-routes";
import { renderKatexCached } from "@/utils/katexRender";
import { scrollToRefAnchor } from "@/hooks/useRefAnchorScroll";
import { InlineMarkdown } from "./InlineMarkdown";
import "./Ref.scss";

interface RefProps {
  id: string;
  sub?: string;
  children?: ReactNode;
}

const OPEN_DELAY_MS = 180;
const CLOSE_DELAY_MS = 180;
const POPOVER_WIDTH = 440;
const VIEWPORT_MARGIN = 12;
const GAP = 10;

let bodiesPromise: Promise<Record<string, string>> | null = null;
const previewHtmlCache = new Map<string, string>();

function loadRefBodies(): Promise<Record<string, string>> {
  if (!bodiesPromise) {
    bodiesPromise = import("virtual:algebra-ref-bodies").then((mod) => mod.REF_BODIES);
  }
  return bodiesPromise;
}

function decodeHtmlAttr(val: string): string {
  return val
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&");
}

function hydratePreviewHtml(anchorId: string, markup: string): string {
  const cached = previewHtmlCache.get(anchorId);
  if (cached !== undefined) return cached;

  const html = markup.replace(
    /<(div|span) class="ref-math-(block|inline)" data-tex="([^"]*)"><\/\1>/g,
    (_, _tag: string, mode: string, encodedTex: string) => {
      const isBlock = mode === "block";
      const rendered = renderKatexCached(decodeHtmlAttr(encodedTex), isBlock);
      return isBlock ? `<div class="ref-preview-math-block">${rendered}</div>` : rendered;
    }
  );
  previewHtmlCache.set(anchorId, html);
  return html;
}

// Declarative cross-reference link: `<Ref id="lagrange" />`, `<Ref id="lagrange" sub="(2)" />`,
// or `<Ref id="lagrange">custom</Ref>`. Preview bodies load lazily on first hover.
export function Ref({ id, sub, children }: RefProps) {
  const entry = REF_ROUTES[id];
  const navigate = useNavigate();
  const location = useLocation();
  const popoverId = useId();

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<"top" | "bottom">("bottom");
  const [previewHtml, setPreviewHtml] = useState<string>("");

  const clearTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const positionPopover = useCallback(() => {
    const trigger = triggerRef.current;
    const popover = popoverRef.current;
    if (!trigger || !popover) return;

    const rect = trigger.getBoundingClientRect();
    const width = Math.min(POPOVER_WIDTH, window.innerWidth - VIEWPORT_MARGIN * 2);
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const nextPlacement: "top" | "bottom" =
      spaceBelow >= 260 || spaceBelow >= spaceAbove ? "bottom" : "top";

    const rawLeft = rect.left + rect.width / 2 - width / 2;
    const left = Math.max(
      VIEWPORT_MARGIN,
      Math.min(rawLeft, window.innerWidth - VIEWPORT_MARGIN - width)
    );
    const top = nextPlacement === "bottom" ? rect.bottom + GAP : rect.top - GAP;

    popover.style.setProperty("--ref-popover-left", `${Math.round(left)}px`);
    popover.style.setProperty("--ref-popover-top", `${Math.round(top)}px`);
    setPlacement(nextPlacement);
  }, []);

  const scheduleOpen = useCallback(() => {
    clearTimers();
    // Begin prefetching the lazy bodies chunk immediately on hover intent.
    void loadRefBodies();
    openTimerRef.current = window.setTimeout(() => {
      setOpen(true);
    }, OPEN_DELAY_MS);
  }, [clearTimers]);

  const scheduleClose = useCallback(() => {
    clearTimers();
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
    }, CLOSE_DELAY_MS);
  }, [clearTimers]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  useEffect(() => {
    if (!open || !entry) return;
    let cancelled = false;
    loadRefBodies().then((bodies) => {
      if (cancelled) return;
      const markup = bodies[entry.anchorId] ?? "";
      setPreviewHtml(hydratePreviewHtml(entry.anchorId, markup));
    });
    return () => {
      cancelled = true;
    };
  }, [open, entry]);

  useLayoutEffect(() => {
    if (open) {
      positionPopover();
    }
  }, [open, previewHtml, positionPopover]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        !triggerRef.current?.contains(target) &&
        !popoverRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    const handleScrollOrResize = () => positionPopover();

    window.addEventListener("keydown", handleKey);
    window.addEventListener("pointerdown", handleOutside);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("pointerdown", handleOutside);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [open, positionPopover]);

  const displayText = children ?? (entry ? `${entry.defaultLabel}${sub ?? ""}` : id);

  if (!entry) {
    return <>{displayText}</>;
  }

  const currentChapterMatch = location.pathname.match(/^\/chapter\/([^/]+)/);
  const currentChapterId = currentChapterMatch?.[1] ?? "";
  const isSameChapter = currentChapterId === entry.chapterId;

  const jumpToTarget = () => {
    clearTimers();
    setOpen(false);
    if (isSameChapter) {
      scrollToRefAnchor(entry.anchorId);
    } else {
      navigate(`/chapter/${entry.chapterId}?ref=${encodeURIComponent(entry.anchorId)}`);
    }
  };

  const handleTriggerClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const isCoarsePointer =
      typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
    if (isCoarsePointer && !open) {
      e.preventDefault();
      clearTimers();
      void loadRefBodies();
      setOpen(true);
      return;
    }
    jumpToTarget();
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="ref-link"
        aria-describedby={open ? popoverId : undefined}
        onMouseEnter={scheduleOpen}
        onMouseLeave={scheduleClose}
        onFocus={scheduleOpen}
        onBlur={scheduleClose}
        onClick={handleTriggerClick}
      >
        {displayText}
      </button>

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            id={popoverId}
            role="tooltip"
            className={`ref-popover ref-popover--${placement}`}
            onMouseEnter={clearTimers}
            onMouseLeave={scheduleClose}
          >
            <div className="ref-popover-head">
              <span className="ref-popover-chapter">第 {entry.chapterNum} 章</span>
              <InlineMarkdown className="ref-popover-title" text={entry.title} />
            </div>
            <div
              className="ref-popover-body"
              dangerouslySetInnerHTML={{
                __html: previewHtml || '<p class="ref-popover-loading">正在加载预览…</p>',
              }}
            />
            <div className="ref-popover-foot">
              <button type="button" className="ref-popover-jump" onClick={jumpToTarget}>
                {isSameChapter ? "跳转至本页原文 →" : `跳转至第 ${entry.chapterNum} 章原文 →`}
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
