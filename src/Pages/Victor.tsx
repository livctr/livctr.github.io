import MarkdownRenderer from "../Components/MarkdownRenderer";

/* The source lives in public/, so the same file is also served as-is at
   /VICTOR.md as a plain file. */
export default function Victor() {
  return (
    <section className="main--section">
      <nav className="content--nav">
        <a href="/" className="content--nav--link">← Home</a>
        <a
          href="/VICTOR.md"
          className="content--nav--link"
          target="_blank"
          rel="noopener noreferrer"
        >
          Raw ↗
        </a>
      </nav>
      <MarkdownRenderer filePath="/VICTOR.md" />
    </section>
  );
}
