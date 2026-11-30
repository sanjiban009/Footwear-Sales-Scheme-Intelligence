# Footwear Sales Scheme Intelligence

An offline, navy-blue portfolio dashboard for evaluating promotions in the Indian footwear industry. Follow profit and pair lift through the year, rank schemes by incremental contribution, and see an accountable next step for each offer.

<img width="1440" height="1285" alt="01-fytd-overview" src="https://github.com/user-attachments/assets/ecafbf8c-e474-482d-a45f-22bbab0e9311" />


## Run the dashboard

Open `index.html` locally or publish the extracted files from the repository root with GitHub Pages. The dashboard requires a modern browser and has no runtime dependencies. Use the left navigation to switch between the overview, scheme scorecard, and state performance.

## Coverage and measurement

- Four Indian fiscal years from FY 2022–23 to FY 2025–26, with no FY 2026–27 or calendar 2027 records. The default view compares Apr–Nov 2025 with Apr–Nov 2024.
- 5,760 synthetic rows at fiscal month × scheme × state or UT grain. Includes ten schemes, 11 states, Delhi, four regions and three channels. Geography, channel, year and cutoff filters apply to both periods.
- All monetary values are INR excluding GST. Net pair lift compares retained promotional pairs with an estimated no-promotion baseline. Incremental contribution subtracts discounts, activation, and incremental channel and returns costs from the margin on incremental pairs. ROI divides incremental contribution by total scheme spend.
- The model suggests Pause, Review returns, Scale, or Refine from configurable demo rules in `dashboard.js`. In real trading, validate the expected baseline against a comparable holdout and confirm combined effects before scaling overlapping schemes.
- The workbook `data/Footwear_Scheme_Dataset.xlsx` contains the fact table and definitions. Export filtered actual-period facts from the UI. Run `python generate_data.py` with `openpyxl` installed to reproduce the workbook and offline browser data from the same seed.

## State and UT coverage

| Region | Markets |
| --- | --- |
| North | Delhi, Punjab, Rajasthan, Uttar Pradesh |
| East | Odisha, West Bengal |
| West | Gujarat, Maharashtra |
| South | Karnataka, Kerala, Tamil Nadu, Telangana |

All promotion terms and results are fictional. State names identify demo markets and the market demand factors are synthetic assumptions.

<img width="1440" height="1285" alt="04-west-bengal" src="https://github.com/user-attachments/assets/a5215836-ef5e-4095-a09b-3faca466c242" />
<img width="1440" height="1125" alt="03-state-performance" src="https://github.com/user-attachments/assets/529e88af-dacc-4b76-b4dd-9e808ccb8f03" />
<img width="1440" height="1100" alt="02-scheme-scorecard" src="https://github.com/user-attachments/assets/b57ad1ac-0615-4a75-8d6d-6ca8d86bb9e5" />
