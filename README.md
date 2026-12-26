# strtly.com

The site at [strtly.com](https://strtly.com). Astro, static, no framework in the browser.

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # types, then static files in dist/
```

Every push to `main` builds the site and puts it on the branch `gh-pages`, which GitHub Pages serves.

- `src/pages/`: the pages. `src/styles/site.css`: colours, type and what all pages share.
- `public/tools/md2pdf/`: the Markdown to PDF tool. One file, shown inside `/md2pdf/`.
- `art/rise.py`: draws the picture on the first page in Blender. `blender -b -P art/rise.py -- out.png wide 2400 72`, or `tall 1080 72` for phones. Saved as WebP with alpha in `public/img/`.
- The old articles and calculators are only on `gh-pages`. They keep their addresses because the deploy adds files and never deletes any.
