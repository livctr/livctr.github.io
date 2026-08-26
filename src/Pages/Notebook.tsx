import NotebookRenderer from "../Components/NotebookRenderer";

export default function Notebook() {
  return (
    <section className="main--section nb--page">
      <nav className="content--nav">
        <a href="/" className="content--nav--link">← Home</a>
        <a href="/blog" className="content--nav--link">← Writing</a>
        <a
          href="https://github.com/livctr/qwen3-video-inference/blob/main/video_inference_qwen3_guide.ipynb"
          className="content--nav--link"
          target="_blank"
          rel="noopener noreferrer"
        >
          Notebook on GitHub ↗
        </a>
      </nav>
      <NotebookRenderer src="/notebooks/qwen3-vl-video-guide.ipynb" />
    </section>
  );
}
