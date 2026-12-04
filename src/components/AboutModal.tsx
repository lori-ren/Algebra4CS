import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { CodeBlock } from "@/components/CodeBlock";
import "./AboutModal.scss";

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ABOUT_SNIPPET = `{- |
Module      : Algebra4CS.About
Description : 程序员的抽象代数交互式教程
              集合论 -> 幺半群 -> 群 -> 环与域 -> 伽罗瓦理论 -> 范畴论与函数式抽象
              严谨本科级证明 · 交互式可视化实验 · TS / C++20 / Haskell 多语言对照
-}
data License = DualLicense
  { codeLicense    :: String
  , contentLicense :: String
  } deriving (Show, Eq)

data Course = Course
  { title      :: String
  , author     :: String
  , repository :: String
  , chapters   :: Int
  , license    :: License
  , stack      :: [String]
  } deriving (Show, Eq)

algebra4cs :: Course
algebra4cs = Course
  { title      = "Algebra4CS — 程序员的抽象代数"
  , author     = "Lori Ren (lori-ren)"
  , repository = "https://github.com/lori-ren/Algebra4CS"
  , chapters   = 15
  , license    = DualLicense "Apache-2.0" "CC BY-NC-SA 4.0"
  , stack      = ["Vite", "React 19", "TypeScript", "MDX", "Sass", "Offline KaTeX"]
  }`;

function CloseIcon() {
  return (
    <svg
      className="icon-svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

// Accessible modal displaying course metadata, dual license notice, and repository links in a code block.
export function AboutModal({ isOpen, onClose }: AboutModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="about-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="about-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-dialog-title"
      >
        <div className="about-header">
          <div className="about-title-group">
            <span className="brand-badge">G*</span>
            <div>
              <h2 id="about-dialog-title" className="about-title">
                关于 Algebra4CS
              </h2>
              <div className="about-subtitle">程序员的抽象代数 · 开源交互式教材</div>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="icon-btn icon-btn--square"
            onClick={onClose}
            title="关闭弹窗"
            aria-label="关闭关于弹窗"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="about-body">
          <CodeBlock
            code={ABOUT_SNIPPET}
            language="haskell"
            title="About.hs · 教程说明与许可信息"
          />

          <div className="about-links">
            <a
              className="btn btn-sm"
              href="https://github.com/lori-ren/Algebra4CS"
              target="_blank"
              rel="noreferrer"
            >
              GitHub 仓库
            </a>
            <a
              className="btn btn-sm"
              href="https://github.com/lori-ren/Algebra4CS/blob/main/LICENSE"
              target="_blank"
              rel="noreferrer"
            >
              代码许可：Apache-2.0
            </a>
            <a
              className="btn btn-sm"
              href="https://github.com/lori-ren/Algebra4CS/blob/main/LICENSE-CONTENT"
              target="_blank"
              rel="noreferrer"
            >
              正文许可：CC BY-NC-SA 4.0
            </a>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
