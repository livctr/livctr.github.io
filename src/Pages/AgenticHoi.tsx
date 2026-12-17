import type { Components } from "react-markdown";
import GitHubLink from "../Components/GitHubLink";
import MarkdownRenderer from "../Components/MarkdownRenderer";
import ResultsEmbed from "../Components/ResultsEmbed";

/* The text lives in public/, so it is also served as-is at
   /projects/agentic-hoi.md. A markdown image that points at an .mp4 plays as a
   muted, looping video, with the .jpg of the same name as its poster; one that
   points at the static results site (/projects/hoigenbench/) embeds it in place,
   wider than the text and with a full-screen button (ResultsEmbed).
   The title, date and repo link live here, above the text. */
const components: Components = {
  img: ({ src, alt }) => {
    const s = typeof src === "string" ? src : "";
    if (s.endsWith(".mp4")) {
      return (
        <video
          src={s}
          poster={s.replace(/\.mp4$/, ".jpg")}
          aria-label={alt ?? undefined}
          controls
          muted
          loop
          playsInline
          preload="metadata"
        />
      );
    }
    if (s.startsWith("/projects/hoigenbench/")) {
      return <ResultsEmbed src={s} title={alt ?? "Results"} />;
    }
    return <img src={s} alt={alt ?? ""} loading="lazy" />;
  },
};

export default function AgenticHoi() {
  return (
    <section className="main--section">
      <h1 className="post--title">Agentic human motion and interaction generation</h1>
      <p className="post--date">December 2026</p>
      <GitHubLink href="https://github.com/livctr/hoigenbench" label="livctr/hoigenbench" />
      <MarkdownRenderer filePath="/projects/agentic-hoi.md" components={components} />
    </section>
  );
}
