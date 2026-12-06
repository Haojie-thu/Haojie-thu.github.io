# Haojie Zhang — Personal Academic Website (`ChinaZHJ.github.io`)

Minimalist, bilingual (EN / 中文), zero-build static academic homepage designed for GitHub Pages, inspired by the clean editorial notebook aesthetic of `luozichen.github.io`.

## Structure

- `index.html` — Home page (bio, links, hairline section showcase)
- `research.html` — Research overview (CSHINE nn/pp femtoscopy, 3D π−–π− RL source imaging, CEE-MWDC, Short-Range Correlations)
- `publications.html` — Peer-reviewed papers (PRC 2026, EPJA 2024) with DOI/arXiv links and one-click BibTeX copy
- `projects.html` — Open-source repositories (`MWDC_alignment`), Zynq-7010 muon TDC, and nuclear physics analysis pipelines
- `assets/site.css` — Self-contained light/dark warm-paper stylesheet
- `assets/site.js` — Theme toggle, bilingual EN/中文 switch, scroll reveal, and BibTeX copy

## Local Preview

```bash
python3 -m http.server 8000
# Open http://localhost:8000
```

## Deploy to GitHub Pages

1. Create a public repository named **`ChinaZHJ.github.io`** under your GitHub account `ChinaZHJ`.
2. Push this directory to the `main` branch:
   ```bash
   git init -b main
   git add .
   git commit -m "Initial academic homepage"
   git remote add origin https://github.com/ChinaZHJ/ChinaZHJ.github.io.git
   git push -u origin main
   ```
3. In GitHub repository **Settings → Pages**, ensure **Source** is set to `Deploy from a branch` (`main` / `/ (root)`). Your site will be live at `https://chinazhj.github.io/`.
