import type { ReactNode } from "react";

/* Newest first. Dates are when each project first went up (repo created or
   first release), not its last update. */
const projects: { date: string; name: string; href: string; desc: ReactNode }[] = [
  {
    date: "Dec 2026",
    name: "Agentic human motion and interaction generation",
    href: "/blog/agentic-hoi",
    desc: "This is what happens when you ask an LLM to generate physically plausible human-object interactions for 100 activities of daily living.",
  },
  {
    date: "Mar 2026",
    name: "Qwen3-VL Video Pre-Processing Guide",
    href: "/blog/qwen3-vl-video",
    desc: "Video inference with Qwen3-VL in HuggingFace Transformers and vLLM.",
  },
  {
    date: "Nov 2025",
    name: "VSCode Shortcut Buddy",
    href: "https://open-vsx.org/extension/livctr/shortcuts-helper",
    desc: "Learn VSCode keyboard shortcuts if you still use them.",
  },
  {
    date: "Feb 2025",
    name: "AI Research Explorer",
    href: "https://ai-paper-explorer.xyz/",
    desc: "This is what happens when you ask AI to cluster the top cited papers in ML. Unfortunately down due to expired Google Cloud credits.",
  },
  {
    date: "Oct 2024",
    name: "my_setup",
    href: "https://github.com/livctr/my_setup",
    desc: (
      <>
        Working reference for HPC clusters &mdash; SLURM, environments, and
        distributed jobs &mdash; aimed at NYU students on Big Purple and Torch
        (formerly Greene). It's probably easier to just ask AI or Claude now.
      </>
    ),
  },
];

export default function Projects() {
  return (
    <section id="projects" className="projects--section main--section">
      <h2 className="section--label">Misc.</h2>
      {projects.map((p) => (
        <div key={p.href} className="project">
          <span className="project--date">{p.date}</span>
          <p>
            <strong>
              <a href={p.href}>{p.name}</a>.
            </strong>{" "}
            {p.desc}
          </p>
        </div>
      ))}
    </section>
  );
}
