import { Suspense } from "react";
import { Navigate, useParams } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { useChapterNavigation } from "@/hooks/useChapters";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export function ChapterPage() {
  const { id } = useParams<{ id: string }>();
  const { current: chapter } = useChapterNavigation(id);

  useDocumentTitle(chapter ? `${chapter.num}. ${chapter.title} · Algebra4CS` : "Algebra4CS");

  if (!chapter) {
    return <Navigate to="/" replace />;
  }

  const Content = chapter.component;

  return (
    <Layout chapterId={chapter.id}>
      <Suspense fallback={<div className="loading-state">正在加载章节内容…</div>}>
        <Content />
      </Suspense>
    </Layout>
  );
}
