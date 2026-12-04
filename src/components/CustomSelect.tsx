import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { InlineMarkdown } from "./InlineMarkdown";
import "./CustomSelect.scss";

export interface SelectOption<T extends string | number = string> {
  value: T;
  label: string;
}

interface CustomSelectProps<T extends string | number> {
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={`cselect-chevron ${open ? "is-open" : ""}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      className="cselect-check"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

// Accessible, theme-matched custom dropdown menu with full keyboard navigation and portal positioning.
export function CustomSelect<T extends string | number>({
  value,
  options,
  onChange,
  ariaLabel,
  className = "",
}: CustomSelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const selectedIdx = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const selectedOption = options[selectedIdx];

  const closeMenu = useCallback(() => {
    setIsOpen(false);
  }, []);

  const openMenu = useCallback(() => {
    setHighlightedIdx(selectedIdx);
    setIsOpen(true);
  }, [selectedIdx]);

  const commitSelection = useCallback(
    (idx: number) => {
      const opt = options[idx];
      if (!opt) return;
      onChange(opt.value);
      setIsOpen(false);
      triggerRef.current?.focus();
    },
    [onChange, options]
  );

  // Position the portal menu via CSS custom properties (avoids JSX inline style attributes)
  const updateMenuPosition = useCallback(() => {
    const trigger = triggerRef.current;
    const menu = menuRef.current;
    if (!trigger || !menu) return;

    const rect = trigger.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const margin = 10;
    const gap = 6;
    const minWidth = Math.max(rect.width, 140);
    const maxAllowedHeight = 280;

    menu.style.setProperty("--cselect-min-w", `${Math.round(minWidth)}px`);

    const menuHeight = Math.min(menu.scrollHeight || 180, maxAllowedHeight);
    const spaceBelow = viewportH - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const placeAbove = spaceBelow < Math.min(menuHeight + gap, 180) && spaceAbove > spaceBelow;

    const availHeight = Math.max(
      110,
      Math.min(maxAllowedHeight, (placeAbove ? spaceAbove : spaceBelow) - gap)
    );
    const top = placeAbove
      ? Math.max(margin, rect.top - gap - Math.min(menuHeight, availHeight))
      : rect.bottom + gap;

    const menuWidth = Math.max(minWidth, menu.offsetWidth || minWidth);
    let left = rect.left;
    if (left + menuWidth > viewportW - margin) {
      left = Math.max(margin, viewportW - margin - menuWidth);
    }

    menu.style.setProperty("--cselect-left", `${Math.round(left)}px`);
    menu.style.setProperty("--cselect-top", `${Math.round(top)}px`);
    menu.style.setProperty("--cselect-max-h", `${Math.round(availHeight)}px`);
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updateMenuPosition();
    const activeEl = menuRef.current?.querySelector<HTMLElement>(".cselect-option.is-selected");
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [isOpen, updateMenuPosition]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (target && !triggerRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        closeMenu();
      }
    };

    const handleScrollOrResize = () => updateMenuPosition();

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("scroll", handleScrollOrResize, true);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize, true);
    };
  }, [isOpen, closeMenu, updateMenuPosition]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isOpen) {
        openMenu();
      } else {
        setHighlightedIdx((prev) => (prev + 1) % options.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!isOpen) {
        openMenu();
      } else {
        setHighlightedIdx((prev) => (prev - 1 + options.length) % options.length);
      }
    } else if (e.key === "Home" && isOpen) {
      e.preventDefault();
      setHighlightedIdx(0);
    } else if (e.key === "End" && isOpen) {
      e.preventDefault();
      setHighlightedIdx(options.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (isOpen) {
        commitSelection(highlightedIdx);
      } else {
        openMenu();
      }
    } else if (e.key === "Escape" && isOpen) {
      e.preventDefault();
      closeMenu();
    } else if (e.key === "Tab" && isOpen) {
      closeMenu();
    }
  };

  return (
    <span className={`cselect ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        className={`cselect-trigger ${isOpen ? "is-open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        aria-label={ariaLabel}
        onClick={() => (isOpen ? closeMenu() : openMenu())}
        onKeyDown={handleKeyDown}
      >
        <InlineMarkdown className="cselect-value" text={selectedOption?.label ?? ""} />
        <ChevronIcon open={isOpen} />
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            className="cselect-menu"
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === highlightedIdx;
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`cselect-option ${isSelected ? "is-selected" : ""} ${isHighlighted ? "is-highlighted" : ""}`}
                  onMouseEnter={() => setHighlightedIdx(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    commitSelection(idx);
                  }}
                >
                  <InlineMarkdown className="cselect-option-label" text={opt.label} />
                  {isSelected && <CheckIcon />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </span>
  );
}
