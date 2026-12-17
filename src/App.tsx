import "./App.css";
import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Header from "./Components/Header";
import PoseFigure from "./Components/PoseFigure";
import About from "./Pages/Home";
import Projects from "./Pages/Projects";

/* The notebook page drags in react-markdown and remark-gfm, which together are
   larger than the rest of the site. Split so the landing page never pays for
   them. */
const Notebook = lazy(() => import("./Pages/Notebook"));
const Victor = lazy(() => import("./Pages/Victor"));
const AgenticHoi = lazy(() => import("./Pages/AgenticHoi"));

/* `doc` widens the text track and drops the pose figure: a notebook is long
   and code-heavy, and a figure pinned to the last line of a 35-cell page is
   just a dot at the bottom of a long scroll. `figure={false}` drops the figure
   but keeps the prose width, so the text sits where it does on the home page.
   `footer={false}` drops the site-wide "Last updated" for pages that keep
   their own date. */
function Layout({
  children,
  doc = false,
  figure = !doc,
  footer = true,
}: {
  children: React.ReactNode;
  doc?: boolean;
  figure?: boolean;
  footer?: boolean;
}) {
  return (
    <div className={doc ? "App App--doc" : "App"}>
      <div className="col--text">
        <Header />
        <div className="main--section--container">{children}</div>
        {footer && <footer className="footer">Last updated: 12/2026</footer>}
      </div>
      {figure && (
        <aside className="col--figure">
          <PoseFigure />
        </aside>
      )}
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <Layout>
            <About />
            <Projects />
          </Layout>
        }
      />
      {/* The Writing list folded into Projects; old /blog links land home. */}
      <Route path="/blog" element={<Navigate to="/" replace />} />
      <Route
        path="/blog/victor"
        element={
          <Layout figure={false} footer={false}>
            <Suspense fallback={<div className="markdown-loading">Loading...</div>}>
              <Victor />
            </Suspense>
          </Layout>
        }
      />
      <Route
        path="/blog/agentic-hoi"
        element={
          <Layout doc footer={false}>
            <Suspense fallback={<div className="markdown-loading">Loading...</div>}>
              <AgenticHoi />
            </Suspense>
          </Layout>
        }
      />
      <Route
        path="/blog/qwen3-vl-video"
        element={
          <Layout doc>
            <Suspense fallback={<div className="markdown-loading">Loading notebook...</div>}>
              <Notebook />
            </Suspense>
          </Layout>
        }
      />
    </Routes>
  );
}

export default App;
