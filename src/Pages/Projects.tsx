export default function Projects() {
  return (
    <section id="projects" className="projects--section main--section">
      <h2 className="section--label">Projects</h2>
      <p>
        <strong>
          <a href="https://ai-paper-explorer.xyz/">AI Research Explorer</a>.
        </strong>{" "}
        This is what happens when you ask AI to cluster the top cited papers in ML.
      </p>
      <p>
        <strong>
          <a href="https://open-vsx.org/extension/livctr/shortcuts-helper">
            VSCode Shortcut Buddy
          </a>
          .
        </strong>{" "}
        Learn VSCode keyboard shortcuts if you still use them.
      </p>
      <p>
        <strong>
          <a href="https://github.com/livctr/my_setup">my_setup</a>.
        </strong>{" "}
        Working reference for HPC clusters &mdash; SLURM, environments, and
        distributed jobs &mdash; aimed at NYU students on Big Purple and Torch
        (formerly Greene). It's probably easier to just ask AI or Claude now.
      </p>
    </section>
  );
}
