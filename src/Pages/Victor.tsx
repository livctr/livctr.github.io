import MarkdownRenderer from "../Components/MarkdownRenderer";

/* The source lives in public/, so the same file is also served as-is at
   /VICTOR.md as a plain file. */
export default function Victor() {
  return (
    <section className="main--section">
      <MarkdownRenderer filePath="/VICTOR.md" />
    </section>
  );
}
