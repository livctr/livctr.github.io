import GitHubLink from "../Components/GitHubLink";
import NotebookRenderer from "../Components/NotebookRenderer";

export default function Notebook() {
  return (
    <section className="main--section nb--page">
      <GitHubLink
        href="https://github.com/livctr/qwen3-video-inference/blob/main/video_inference_qwen3_guide.ipynb"
        label="livctr/qwen3-video-inference"
      />
      <NotebookRenderer src="/notebooks/qwen3-vl-video-guide.ipynb" />
    </section>
  );
}
