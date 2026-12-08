# Repository structure

| Path | Purpose |
|---|---|
| `src/` | React components, globe, scrolling, statistical analysis, PDF and CSV exports, styles |
| `public/data/` | Bundled source snapshots, cleaned analytical CSV, validation audit, national records |
| `public/jurm-mark.svg` | Original magnifying-glass brand asset |
| `scripts/` | Python data-preparation utilities and JavaScript regression tests |
| `dist/` | Prebuilt offline-ready website for the Windows/Python launch script |
| `docs/` | Submission and repository documentation |
| `START_JURM.bat`, `start_jurm.py` | Local Windows launch and Python HTTP server |
| `index.html`, `package.json`, `package-lock.json` | Vite entry point and reproducible dependencies |
| `README.md` | Run instructions, data sources, methodology and DAV evaluation criteria |

The source and build are from the finalized verified revision. The prebuilt output is included deliberately so a Python-only localhost demonstration works without installing Node packages. Generated dependency folders, secrets and hosting-specific account metadata are excluded.
