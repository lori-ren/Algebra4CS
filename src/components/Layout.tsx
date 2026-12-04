import { useRef, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { AboutModal } from "@/components/AboutModal";
import { useAppState } from "@/hooks/useAppState";
import { useArticleToc } from "@/hooks/useArticleToc";
import { useChapterNavigation, useGroupedChapters } from "@/hooks/useChapters";
import { useDisclosure } from "@/hooks/useDisclosure";
import { useRefAnchorScroll } from "@/hooks/useRefAnchorScroll";
import { useScrollToTop } from "@/hooks/useScrollToTop";
import "./Layout.scss";

interface LayoutProps {
  chapterId?: string;
  children: ReactNode;
}

function SunIcon() {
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
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  );
}

function MoonIcon() {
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
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function CollapseSidebarIcon() {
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
      <path d="m11 17-5-5 5-5" />
      <path d="m18 17-5-5 5-5" />
    </svg>
  );
}

function MenuIcon() {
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
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h16" />
    </svg>
  );
}

function InfoIcon() {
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
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  );
}

export function Layout({ chapterId, children }: LayoutProps) {
  const { theme, toggleTheme, completed, toggleComplete, sidebarCollapsed, toggleSidebar } =
    useAppState();
  const mobileMenu = useDisclosure(false);
  const aboutModal = useDisclosure(false);
  const articleRef = useRef<HTMLElement>(null);
  const location = useLocation();

  useScrollToTop();
  useRefAnchorScroll();
  const headings = useArticleToc(articleRef, `${location.pathname}:${chapterId ?? "home"}`);
  const parts = useGroupedChapters();
  const {
    current: currentChapter,
    prev: prevChapter,
    next: nextChapter,
  } = useChapterNavigation(chapterId);

  const isDone = chapterId ? completed.has(chapterId) : false;

  return (
    <>
      <div
        className={`sidebar-backdrop ${mobileMenu.isOpen ? "open" : ""}`}
        onClick={mobileMenu.close}
      />
      <div className={`layout ${sidebarCollapsed ? "layout--sidebar-collapsed" : ""}`}>
        <aside
          id="course-sidebar"
          className={`sidebar ${mobileMenu.isOpen ? "open" : ""}`}
          aria-label="侧边导航栏"
        >
          <div className="sidebar-header">
            <Link className="brand" to="/" onClick={mobileMenu.close}>
              <span className="brand-badge">G*</span>
              <span>Algebra4CS</span>
            </Link>
            <div className="sidebar-actions">
              <button
                className="icon-btn icon-btn--square"
                type="button"
                onClick={toggleTheme}
                title={theme === "dark" ? "切换至浅色模式" : "切换至深色模式"}
                aria-label={theme === "dark" ? "切换至浅色模式" : "切换至深色模式"}
              >
                {theme === "dark" ? <SunIcon /> : <MoonIcon />}
              </button>
              <button
                className="icon-btn icon-btn--square sidebar-collapse-btn"
                type="button"
                onClick={toggleSidebar}
                title="收起左侧导航栏"
                aria-label="收起左侧导航栏"
                aria-controls="course-sidebar"
                aria-expanded={!sidebarCollapsed}
              >
                <CollapseSidebarIcon />
              </button>
            </div>
          </div>

          <nav className="sidebar-nav" aria-label="课程章节导航">
            <Link
              className={`nav-item ${!chapterId ? "active" : ""}`}
              to="/"
              onClick={mobileMenu.close}
            >
              <span className="nav-num">⌂</span>
              <span>课程总览与地图</span>
            </Link>

            {parts.map((group) => (
              <div key={group.part}>
                <div className="nav-section-title">{group.part}</div>
                {group.items.map((ch) => {
                  const active = ch.id === chapterId;
                  const chDone = completed.has(ch.id);
                  return (
                    <Link
                      key={ch.id}
                      className={`nav-item ${active ? "active" : ""}`}
                      to={`/chapter/${ch.id}`}
                      onClick={mobileMenu.close}
                    >
                      <span className="nav-num">{ch.num}</span>
                      <span>{ch.short}</span>
                      {chDone ? (
                        <span className="nav-status done">✓ 已读</span>
                      ) : ch.status === "planned" ? (
                        <span className="nav-status planned">规划中</span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="sidebar-footer">
            <span>程序员的抽象代数</span>
            <button
              type="button"
              className="icon-btn icon-btn--square sidebar-about-btn"
              onClick={aboutModal.open}
              title="关于本教程与许可信息"
              aria-label="关于本教程与许可信息"
            >
              <InfoIcon />
            </button>
          </div>
        </aside>

        {sidebarCollapsed && (
          <div className="sidebar-expand-dock">
            <button
              className="icon-btn sidebar-expand-btn"
              type="button"
              onClick={toggleSidebar}
              title="展开左侧导航栏"
              aria-label="展开左侧导航栏"
              aria-controls="course-sidebar"
              aria-expanded={false}
            >
              <MenuIcon />
              <span>目录</span>
            </button>
            <button
              className="icon-btn icon-btn--square"
              type="button"
              onClick={toggleTheme}
              title={theme === "dark" ? "切换至浅色模式" : "切换至深色模式"}
              aria-label={theme === "dark" ? "切换至浅色模式" : "切换至深色模式"}
            >
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            </button>
          </div>
        )}

        <div className="main">
          <header className="mobile-bar">
            <button className="icon-btn" type="button" onClick={mobileMenu.toggle}>
              <MenuIcon />
              <span>章节目录</span>
            </button>
            <Link className="brand brand--compact" to="/">
              Algebra4CS
            </Link>
            <button className="icon-btn" type="button" onClick={toggleTheme}>
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
              <span>{theme === "dark" ? "浅色" : "深色"}</span>
            </button>
          </header>

          <div className="content-grid">
            <main className="article" ref={articleRef}>
              {currentChapter && (
                <div className="chapter-kicker">
                  CHAPTER {currentChapter.num} · {currentChapter.part.toUpperCase()}
                  {currentChapter.status === "planned" ? " · 规划中" : ""}
                </div>
              )}

              {children}

              {currentChapter && (
                <footer className="chapter-footer">
                  <div className="complete-row">
                    <div>
                      <strong>阅读状态</strong>
                      <div className="complete-hint">
                        {isDone
                          ? "本章已记录为已完成，进度保存在本地浏览器中。"
                          : "阅读与实验完成后，可在此更新本章进度。"}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`btn ${isDone ? "btn-primary" : ""}`}
                      onClick={() => toggleComplete(currentChapter.id)}
                    >
                      {isDone ? "✓ 已完成本章" : "标记为已学完"}
                    </button>
                  </div>

                  <div className="pager">
                    {prevChapter ? (
                      <Link className="pager-link" to={`/chapter/${prevChapter.id}`}>
                        <span className="pager-dir">← 上一章</span>
                        <span className="pager-title">
                          {prevChapter.num}. {prevChapter.short}
                        </span>
                      </Link>
                    ) : (
                      <Link className="pager-link" to="/">
                        <span className="pager-dir">← 返回</span>
                        <span className="pager-title">课程总览与路线图</span>
                      </Link>
                    )}

                    {nextChapter ? (
                      <Link className="pager-link next" to={`/chapter/${nextChapter.id}`}>
                        <span className="pager-dir">下一章 →</span>
                        <span className="pager-title">
                          {nextChapter.num}. {nextChapter.short}
                        </span>
                      </Link>
                    ) : (
                      <Link className="pager-link next" to="/">
                        <span className="pager-dir">返回总览 →</span>
                        <span className="pager-title">课程首页</span>
                      </Link>
                    )}
                  </div>
                </footer>
              )}
            </main>

            {headings.length > 0 && (
              <aside className="toc" aria-label="本页目录">
                <div className="toc-title">本页目录</div>
                <ul>
                  {headings.map((h) => (
                    <li key={h.id} className={h.level === 3 ? "toc-h3" : ""}>
                      <a
                        href={`#${h.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          document.getElementById(h.id)?.scrollIntoView({ behavior: "smooth" });
                        }}
                      >
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </aside>
            )}
          </div>
        </div>
      </div>
      <AboutModal isOpen={aboutModal.isOpen} onClose={aboutModal.close} />
    </>
  );
}
