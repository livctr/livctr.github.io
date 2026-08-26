import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Renders a .ipynb straight from its JSON, so a notebook reads as a page on
 * this site instead of sending people to GitHub. Deliberately not nbconvert:
 * that ships Jupyter's own theme, and the point here is that markdown cells
 * come out in the site's prose styles and code cells in one ink like
 * everything else.
 */

type Source = string | string[];

interface Output {
  output_type: string;
  name?: string;
  text?: Source;
  data?: Record<string, Source>;
  ename?: string;
  evalue?: string;
  traceback?: string[];
}

interface Cell {
  cell_type: string;
  source: Source;
  execution_count?: number | null;
  outputs?: Output[];
}

interface Notebook {
  cells: Cell[];
}

/** Notebook strings are stored either whole or split one-line-per-entry. */
const text = (s?: Source): string => (Array.isArray(s) ? s.join("") : s ?? "");

/** Tracebacks arrive with the terminal color codes still in them. */
const stripAnsi = (s: string): string => s.replace(/\x1b\[[0-9;]*m/g, "");

/**
 * The table of contents links to `<a id="hf1"></a>` tags sitting above the
 * headings. react-markdown drops raw HTML, so the ids are pulled out here and
 * re-emitted as real elements, which keeps those in-page jumps working.
 */
const ANCHOR = /<a\s+id="([^"]+)"\s*>\s*<\/a>/g;

function splitAnchors(source: string): { ids: string[]; body: string } {
  const ids = [...source.matchAll(ANCHOR)].map((m) => m[1]);
  return { ids, body: source.replace(ANCHOR, "").trimStart() };
}

function MarkdownCell({ source }: { source: string }) {
  const { ids, body } = splitAnchors(source);
  return (
    <div className="nb--markdown markdown-content">
      {ids.map((id) => (
        <span key={id} id={id} className="nb--anchor" />
      ))}
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{body}</ReactMarkdown>
    </div>
  );
}

function OutputBlock({ output }: { output: Output }) {
  if (output.output_type === "stream") {
    return <pre className="nb--output">{text(output.text)}</pre>;
  }

  if (output.output_type === "error") {
    const body = (output.traceback ?? []).map(stripAnsi).join("\n");
    return (
      <pre className="nb--output nb--output-error">
        {body || `${output.ename}: ${output.evalue}`}
      </pre>
    );
  }

  // execute_result and display_data: prefer a rendered image, fall back to the
  // plain-text form. Widget outputs (tqdm bars) only ever have the latter.
  const data = output.data ?? {};
  const png = data["image/png"];
  if (png) {
    return (
      <img
        className="nb--output-image"
        src={`data:image/png;base64,${text(png)}`}
        alt=""
      />
    );
  }
  const plain = text(data["text/plain"]);
  return plain ? <pre className="nb--output">{plain}</pre> : null;
}

function CodeCell({ cell }: { cell: Cell }) {
  const source = text(cell.source);
  const outputs = cell.outputs ?? [];
  if (!source.trim() && outputs.length === 0) return null;

  return (
    <div className="nb--code--cell">
      <div className="nb--prompt">
        {cell.execution_count == null ? "In [ ]" : `In [${cell.execution_count}]`}
      </div>
      <pre className="nb--source">
        <code>{source.replace(/\n$/, "")}</code>
      </pre>
      {outputs.map((output, i) => (
        <OutputBlock key={i} output={output} />
      ))}
    </div>
  );
}

export default function NotebookRenderer({ src }: { src: string }) {
  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    fetch(src)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load notebook (${res.status})`);
        return res.json();
      })
      .then((json: Notebook) => {
        if (live) setNotebook(json);
      })
      .catch((err: Error) => {
        if (live) setError(err.message);
      });
    return () => {
      live = false;
    };
  }, [src]);

  if (error) return <div className="markdown-error">Error: {error}</div>;
  if (!notebook) return <div className="markdown-loading">Loading notebook...</div>;

  return (
    <div className="nb">
      {notebook.cells.map((cell, i) =>
        cell.cell_type === "markdown" ? (
          <MarkdownCell key={i} source={text(cell.source)} />
        ) : (
          <CodeCell key={i} cell={cell} />
        )
      )}
    </div>
  );
}
