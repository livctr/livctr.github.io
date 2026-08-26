import "./App.css";
import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import Header from "./Components/Header";
import PoseFigure from "./Components/PoseFigure";
import About from "./Pages/Home";
import Projects from "./Pages/Projects";
import Blog from "./Pages/Blog";

/* The notebook page drags in react-markdown and remark-gfm, which together are
   larger than the rest of the site. Split so the landing page never pays for
   them. */
const Notebook = lazy(() => import("./Pages/Notebook"));

/* `doc` widens the text track and drops the pose figure: a notebook is long
   and code-heavy, and a figure pinned to the last line of a 35-cell page is
   just a dot at the bottom of a long scroll. */
function Layout({
  children,
  doc = false,
}: {
  children: React.ReactNode;
  doc?: boolean;
}) {
  return (
    <div className={doc ? "App App--doc" : "App"}>
      <div className="col--text">
        <Header />
        <div className="main--section--container">{children}</div>
        <footer className="footer">Last updated: 08/2026</footer>
      </div>
      {!doc && (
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
      <Route
        path="/blog"
        element={
          <Layout>
            <Blog />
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
