import { useMemo } from "react";
import { CHAPTERS, type ChapterMeta } from "@/data/chapters";

export interface ChapterGroup {
  part: string;
  items: ChapterMeta[];
}

export function useGroupedChapters(): ChapterGroup[] {
  return useMemo(() => {
    const groups: ChapterGroup[] = [];
    for (const chapter of CHAPTERS) {
      let existing = groups.find((g) => g.part === chapter.part);
      if (!existing) {
        existing = { part: chapter.part, items: [] };
        groups.push(existing);
      }
      existing.items.push(chapter);
    }
    return groups;
  }, []);
}

export function useChapterNavigation(chapterId?: string) {
  return useMemo(() => {
    const idx = chapterId ? CHAPTERS.findIndex((c) => c.id === chapterId) : -1;
    const current = idx >= 0 ? CHAPTERS[idx] : null;
    const prev = idx > 0 ? CHAPTERS[idx - 1] : null;
    const next = idx >= 0 && idx < CHAPTERS.length - 1 ? CHAPTERS[idx + 1] : null;
    return { current, prev, next };
  }, [chapterId]);
}
