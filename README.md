# agnav — markdown portfolio

This is a plain HTML, CSS and JavaScript site. It has no runtime server
dependency. GitHub Actions uses Node.js to generate a small post index at
deployment time, then publishes the result to GitHub Pages.

## Open the site

- **GitHub Pages:** push to `main` or `master`. In the repository settings, set Pages'
  build and deployment source to **GitHub Actions**. The included workflow
  builds the post index and deploys the site, including direct post links.
- **Local preview:** install Node.js, then run `npm run preview` from the
  project folder and open `http://localhost:4173`. This is only a local preview;
  the deployed GitHub Pages site is still static.

## Add a post

Create a markdown file such as
`content/posts/2027-01-12-a-useful-title.md`:

```md
---
title: A useful title
description: A short summary for the home page.
date: 2027-01-12
---

## First section

Write the post in Markdown.
```

The GitHub Pages workflow discovers new `.md` posts and rebuilds
`content/index.json` automatically on every deployment. The local preview
rebuilds it when started, too. You only need to add the Markdown file and push.
For a right-side thumbnail in the writing list and a cover above the post's
first section, put an image in `assets/images/` and add
`image: assets/images/your-image.jpg` to the post's frontmatter.
Add a YAML array to show skill badges at the bottom of an article. Grouped
arrays render as subsections:

```yaml
skills:
  - Backend:
      - TypeScript
      - PostgreSQL
  - Cloud:
      - AWS Lambda
```

The About page at `/` is rendered from `content/about.md`. The writing index
is at `/writing`; edit `content/home.md` for its heading and subheading. The renderer supports headings,
paragraphs, links, emphasis, lists, quotes, code blocks and tables.
The `/typography` page shows the font hierarchy used by the site.

The About page's work experience uses one `Company | Role | Dates` line per
entry inside an `:::experience` block. Optional fourth and fifth fields add a
post route and logo path, such as
`Diarchgo | Backend Engineer | June 2026 – October 2026 | /posts/post-slug | assets/images/diarchgo-logo.webp`.
