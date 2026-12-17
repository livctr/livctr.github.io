import { useEffect, useRef, useState } from "react";

type FsDocument = Document & {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
};
type FsElement = HTMLElement & { webkitRequestFullscreen?: () => void };

/* The results site inside its post. On wide screens the frame is wider than
   the text, so the site gets its full layout (task list beside the task).
   "Full screen" puts the frame and this bar in full screen together, so the
   way out stays on screen; where the browser cannot (iPhone Safari), only the
   new-tab link shows. Spans, not divs: react-markdown wraps images, and so
   this, in a <p>. */
export default function ResultsEmbed({ src, title }: { src: string; title: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [full, setFull] = useState(false);
  const doc = typeof document === "undefined" ? undefined : (document as FsDocument);
  const canFull = !!(doc && (doc.fullscreenEnabled || doc.webkitFullscreenEnabled));

  useEffect(() => {
    const d = document as FsDocument;
    const sync = () =>
      setFull(!!ref.current && (d.fullscreenElement ?? d.webkitFullscreenElement) === ref.current);
    d.addEventListener("fullscreenchange", sync);
    d.addEventListener("webkitfullscreenchange", sync);
    return () => {
      d.removeEventListener("fullscreenchange", sync);
      d.removeEventListener("webkitfullscreenchange", sync);
    };
  }, []);

  const toggle = () => {
    const d = document as FsDocument;
    const el = ref.current as FsElement | null;
    if (!el) return;
    if (full) {
      if (d.exitFullscreen) void d.exitFullscreen().catch(() => {});
      else d.webkitExitFullscreen?.();
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => window.open(src, "_blank", "noopener"));
    } else {
      el.webkitRequestFullscreen?.();
    }
  };

  return (
    <span ref={ref} className="results-figure">
      <iframe className="results-embed" src={src} title={title} loading="lazy" />
      <span className="results-bar">
        {canFull && (
          <button type="button" className="results-btn" onClick={toggle}>
            {full ? "Exit full screen" : "Full screen"}
          </button>
        )}
        <a href={src} target="_blank" rel="noopener">
          Open in new tab&nbsp;&#8599;
        </a>
      </span>
    </span>
  );
}
