# Final verification

- Production Vite build: passed.
- Statistical calculations and globe-motion math regression tests: passed.
- Export regression script: 36 PDFs (including each annual year from 2000 to 2026), CSV rows, JSON audit, and download metadata passed.
- Browser click tests: annual PDF, ranking PDF and CSV, India and Nepal national PDF and CSV, clean CSV, validation PDF and JSON succeeded.
- Data audit: 33,817 observed international data values; 0 duplicate keys; 0 invalid values; 73,319 missing combinations across 248 territories, 27 years, eight indicators and two measures. Missing data is not zero.
- International series end in 2024 in the included snapshot. National reporting remains separate, including Nepal's fiscal year ending 2026.

## Reproduce checks

```sh
npm ci
node scripts/test_statistics.mjs
node scripts/test_globe_motion.mjs
node scripts/test_exports.mjs
npm run build
```

The export test requires Poppler's pdfinfo and pdftotext commands. These commands are not required to run the website itself.
