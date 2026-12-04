import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { MDXProvider } from "@mdx-js/react";
import { AppProvider } from "@/data/AppProvider";
import { mdxComponents } from "@/components/mdxComponents";
import { Layout } from "@/components/Layout";
import { HomePage } from "@/pages/HomePage";
import { ChapterPage } from "@/pages/ChapterPage";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

function HomeRoute() {
  useDocumentTitle("Algebra4CS · 写给程序员的抽象代数交互式教程");
  return (
    <Layout>
      <HomePage />
    </Layout>
  );
}

export function App() {
  return (
    <AppProvider>
      <MDXProvider components={mdxComponents}>
        <HashRouter>
          <Routes>
            <Route path="/" element={<HomeRoute />} />
            <Route path="/chapter/:id" element={<ChapterPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </HashRouter>
      </MDXProvider>
    </AppProvider>
  );
}
