const posts = [
  {
    title: "Qwen3-VL Video Pre-Processing Guide",
    date: "March 11, 2026",
    description:
      "Reference for video pre-processing (frame sampling and resizing) when running inference with Qwen3-VL and Qwen3.5-VL, covering both HuggingFace Transformers and vLLM. The full Jupyter notebook, rendered here.",
    href: "/blog/qwen3-vl-video",
    external: false,
  },
];

export default function Blog() {
  return (
    <section id="blog" className="main--section blog--list--section">
      <nav className="content--nav">
        <a href="/" className="content--nav--link">← Home</a>
      </nav>
      <h1 className="blog--list--heading">Writing</h1>
      <ul className="blog--list">
        {posts.map((post) => (
          <li key={post.href} className="blog--list--item">
            <div className="blog--list--meta">
              <a
                href={post.href}
                className="blog--list--title"
                {...(post.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                {post.title}
              </a>
              <span className="blog--list--date">{post.date}</span>
            </div>
            <p className="blog--list--desc">{post.description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
