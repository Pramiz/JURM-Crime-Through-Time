# JURM — Crime Through Time

React + Three.js interactive DAV research project. 

Run `npm ci` then `npm run dev`. Production: `npm run build`.

For Windows, double-click `START_JURM.bat` with Python 3 installed and keep the terminal open. The bundled `dist/` build means npm is not required for a local demo. See [project structure](docs/PROJECT_STRUCTURE.md) and [verification](docs/TESTING.md).

The bundled public-data snapshot includes UNODC homicide counts and rates via Our World in Data (1990–2024) and six distinct police-recorded offence categories from UNODC's July 2026 economic and violent offence spreadsheets. The timeline displays 2000–2026; years after 2024 are unavailable in the current snapshot. Use the indicator and year filters to change the globe, rankings and historical line chart. Hover over the trajectory for exact stored values; click, tap or use arrow keys on the focused chart to select a year. Rates are per 100,000; missing values are null. The six-category basket is calculated only for complete reporters, not all crimes; the homicide series is separate because it measures victims rather than offences.

Data source pages:
- https://ourworldindata.org/grapher/homicide-rate-unodc
- https://ourworldindata.org/grapher/homicides-unodc
- https://data.unodc.org/datareport/econ-corruption
- https://data.unodc.org/datareport/violent-offences

Data build: download the two OWID CSVs to public/data, download the two UNODC spreadsheets, install openpyxl, run `python scripts/prepare.py economic.xlsx violent.xlsx` (Linux ISO codes dataset required).

## Annual briefing and PDF
Select a year from 2000 to 2026, optionally filter a region, and use **Extract PDF** in Year summary to download a local PDF report. Each activity is summarized across its own reporting countries. The report includes the highest reported country, coverage, and any separately sourced national updates.

Additional coverage: WHO Mortality Database (2026) homicide deaths from Our World in Data, 2,279 country-year records in 118 countries (332 where the primary UNODC count is missing). WHO crude rates are computed from OWID population. WHO is a distinct indicator in the selector, not a substitute for UNODC. See https://ourworldindata.org/grapher/homicides-whomd and https://ourworldindata.org/grapher/population. Rebuild with `python scripts/prepare_supplement.py WHO.csv population.csv`. Supplementary national releases are stored with explicit source links, definitions and periods in `public/data/national-updates.json`; national releases are intentionally excluded from the internationally comparable rankings.

India: UNODC police-recorded six-category counts end after 2013 in the original snapshot. National records from NCRB/MHA cover murder, rape and robbery from 2006–2021, selected additional NCRB figures through 2024, and distinct CERT-In cyber incidents through 2025. The country case file includes source-linked national activity data and CSV export. 2025 national/jurisdictional reports remain in the PDF and country case files; they are not included in UNODC global rankings or six-category totals. The 2025 UNODC portal query returned no data rows on 8 Dec 2026.

### Extended national archives
India: NCRB historical national tables 2000–2015, Crime in India 2017/2019/2022/2024 tables (2016–2024), MHA releases and 2025 CERT-In incidents. Nepal: Police Mirror annual totals and detailed categories, Statistical Year Book 2023 table 19.5, and official Nepal Police gender-based violence fact sheets. Fiscal years are assigned to the Gregorian ending year, not mixed with calendar-year international indicators. Country case files offer CSV download of the compiled source-linked records. Missing observations are not estimated. INDIA 2026 has no verified full-year national report; Nepal 2026 is a full fiscal year, not a calendar year. National records are not merged into international rankings.

## Evaluation rubric — 30-mark mini project

| Criterion | Implementation and demonstration |
| --- | --- |
| Data import and preparation | Run `python scripts/prepare_analytics.py`. The script imports the bundled official-source snapshots, validates country/indicator/year/measurement keys and value domains, preserves true zero values, and creates `public/data/analytics-clean.csv` (tidy, observed rows) and `analytics-audit.json` (coverage and validation). Import the CSV into Python/pandas or Power BI. The international and national series remain separate. |
| Trend analysis | Timeline, country historical trajectory (select/hover exact yearly points), regional median line. Missing years are gaps; regional medians use available reporters, which can change over time. |
| Distribution analysis | Equal-width frequency histogram, median and mean, linear-interpolated quartiles, Tukey box plot and 1.5×IQR outliers. No outliers silently discarded. |
| Correlation analysis | Country-matched scatter plot, selectable X/Y variables and measurement, Pearson r, paired sample size, missing pairs excluded, descriptive strength/direction and noncausal interpretation. At least three observations and positive variance are needed. |
| Gestalt principles | Proximity: linked filters and metrics grouped. Similarity: consistent panel, colours and marks. Continuity: chronological line charts and navigation indicator. Closure: donut composition. Figure-ground: high-contrast marks and dark neutral surfaces. |
| Dashboard, interaction and documentation | Global year and region, independent analysis indicator and measurement, exact chart selection, country drill-down, smooth navigation, responsive design, downloadable annual PDF, clean CSV, validation report and source register. |

Academic note: the validation result verifies the exported snapshot's structure, not the completeness or accuracy of national crime reporting. The six-offence basket is derived only from complete observations and is not an additional raw CSV indicator. Missing combinations are counted against 248 countries/territories, 27 years, 8 indicators and 2 measures.

## Final export checks
- **Year summary:** Extract PDF for the selected year and region.
- **Rankings:** Export PDF or CSV for the selected year, region, indicator and count/rate metric, including explicitly missing records.
- **India and Nepal national case files:** Full 2000–2026 archives are downloadable as PDF or CSV, with source references and explicit missing years in the PDFs.
- **Analytics:** Download the clean CSV for Python/Power BI, validation PDF for presentation, or full validation JSON.
- Run `node scripts/test_exports.mjs` with Node.js and Poppler's `pdfinfo` and `pdftotext` on PATH to verify 36 generated PDFs, CSV row counts and file-download behavior.
