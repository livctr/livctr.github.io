function Header() {
  return (
    <header className="header">
      <h1 className="header--name">
        <a href="/" className="header--home">Victor Li</a>
      </h1>
      <p className="header--affiliation">ML PhD @ NYU Data Science</p>
      <p className="header--links">
        <a href="mailto:vhl2022@nyu.edu">Email</a>
        <a
          href="https://github.com/livctr"
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub
        </a>
        <a
          href="https://scholar.google.com/citations?hl=en&user=wiZHFH4AAAAJ"
          target="_blank"
          rel="noopener noreferrer"
        >
          Google Scholar
        </a>
        <a
          href="https://www.linkedin.com/in/livctr/"
          target="_blank"
          rel="noopener noreferrer"
        >
          LinkedIn
        </a>
        <a href="/blog/victor">VICTOR.md</a>
      </p>
    </header>
  );
}

export default Header;
