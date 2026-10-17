# Field Notes — jackie-cqz.github.io

An English-language technical blog about AI agents, memory, and developer tools. It uses the GitHub handle as its public identity. The homepage leads with writing; contributions and the two personal projects live on the About page.

## Write a note

1. Add a Markdown file to `content/posts/`.
2. Start with JSON front matter enclosed by lines containing `---`. Use an existing note as a template. Required fields: `slug`, `title`, `date` (`YYYY-MM-DD`), `topic`, and `summary`. For a source-based note, also supply `source` (a public HTTPS URL) and `sourceLabel`.
3. Run `node scripts/build.mjs` from this directory. This regenerates the homepage, archive, article pages, RSS, sitemap, and 404 page.
4. Preview the result with `python -m http.server 4174 --bind 127.0.0.1` and open `http://127.0.0.1:4174`.
5. Commit the Markdown source and generated files together. GitHub Pages serves the root of `main`.

Node.js 20+ is sufficient; there are no package dependencies or remote assets. The small Markdown renderer supports paragraphs, second/third-level headings, unordered lists, fenced code, inline code, bold text, and HTTPS links. Raw HTML is escaped. The initial notes use public GitHub PRs as sources. They are source-based engineering notes, not claims that their original code has been revalidated for publication.

## Layout and behavior

- `scripts/build.mjs`: shared page templates, source validation, Markdown renderer, and feed generation.
- `styles.css`: responsive reading layouts, light/dark themes, and print styles.
- `script.js`: local search, topic filtering, theme preferences, and code-copy controls.
- `index.html`, `archive.html`, `about.html`, `posts/*/index.html`: generated, complete HTML. Reading and navigation work without JavaScript.
- `subscribe.html`: visitor-facing RSS guide with a copyable feed address; visible RSS links go here.
- `feed.xml`, `sitemap.xml`, `robots.txt`, `404.html`: generated discovery and fallback files. Feed autodiscovery still points directly to the XML.

Search matches article titles, summaries, topics, and body text locally. Search and topic selection are reflected in the URL. The RSS feed includes each note's summary and permanent URL. Theme preferences reuse the prior site's `portfolio-theme` key. There are no analytics, comment accounts, external fonts, or tracking scripts.

The source notes are based on PowerContext #1752 and DeepSeek-Reasonix #8097/#7210. Their publication date is the date the notes were written, separate from the upstream PR merge date. No personal contact information or legal name is included. Historical Git commits and external profile information are unchanged.

Licensed under the repository's existing AGPL-3.0 license; see `LICENSE`.
