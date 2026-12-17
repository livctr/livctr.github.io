# VICTOR.md

This Markdown file is aimed mainly towards college and high school students. Last updated: 12/2026.

## Computer use

- [Wispr Flow](https://wisprflow.ai/): Talk to your computer fast.
- [The Missing Semester](https://missing.csail.mit.edu/): Navigate your computer fast.
- [Git](https://learngitbranching.js.org/?locale=en_US): Safety net for when you go too fast.

## Pre-training

- [Deep Learning Specialization](https://www.coursera.org/specializations/deep-learning): Become a machine learning beginner.
- [Linear Algebra](https://math.mit.edu/~gs/linearalgebra/): Add and multiply a bunch of numbers quickly.
- Probability: Can skip for now. This is important for more traditional ML methods like regression/classification, kNN, trees, etc. Also good if you're interested in uncertainty quantification. However, I've found that university courses generally cover this to the extent you need.
- Python. Rust is an alternative that is much faster and may replace Python eventually. Still, most visualization (matplotlib, seaborn), data analysis (numpy, pandas), and training and inference stacks (transformers, LlamaFactory, vLLM) today are either written in Python or play very nicely with Python.

## Domain-specific mid-training
- Use university catalogs to figure out what counts as "fundamental knowledge" vs. specialized knowledge. Make sure your fundamentals are very strong. I did [Caltech's EE intelligent systems track](https://catalog.caltech.edu/current/information-for-undergraduate-students/graduation-requirements-all-options/electrical-engineering-option-ee/#ee-intelligent-systems-track-requirements).
- [Computer Vision: Algorithms and Applications](https://szeliski.org/Book/): Highly recommend for learning computer vision.
- [Reinforcement Learning: An Introduction](http://incompleteideas.net/book/RLbook2020.pdf): I found this a bit difficult to understand. Frankly, I think chapters 1-4 and chapter 13 are enough for getting the gist of things. The RL here is more geared towards control problems rather than the RL post-training for LLMs. Nevertheless, the book provides a solid way to conceptualize RL.
- Learning cloud (AWS or Google Cloud) is very useful.
- Many other things: Use search or ask an LLM for "course recommendations for <topic>." Generally, LLMs have high recall and low precision, so you can use that as a starting point.

## Post-training

Self-directed! LLMs are quite good at summarizing information and pointing you to relevant research papers. Tell them to use search. In my experience, even after using search, conclusions may be 6-12 months behind.

## MCPs (news sources)

Apps can connect to an LLM through the Model Context Protocol (MCP), a standard way for an app to tell the LLM what it can do and how to use it.

An LLM can be connected to many apps this way (Google Drive, Calendar, etc). In the same way, we're connected to the world through many news outlets (admittedly, the analogy is a bit loose). Here are some I like:
- [The Batch](https://www.deeplearning.ai/the-batch/): These are written by Andrew Ng and are fun to read.
- [Cameron Wolfe's newsletter](https://cameronrwolfe.substack.com/): I've personally read [rubric-based rewards for RL](https://cameronrwolfe.substack.com/p/rubric-rl) in-depth and it was very high-quality.
- [TLDR](https://tldr.tech/): Daily news updates. More useful after gaining an in-depth understanding of fundamentals.
- [X](https://x.com/): A lower-quality information source. Take most things with a grain of salt. Maybe 1 in 10 posts is useful.
