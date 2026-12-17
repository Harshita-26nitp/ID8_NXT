# Service Usage Operations Dashboard

A small full-stack operations dashboard for understanding service usage each morning. The frontend is React/Vite; the backend is Node/Express; the source of truth is a root-level `service-usage.json` file.

## Current data note

The supplied workspace did not contain `service-usage.json` when this project was built. The application therefore starts in an explicit empty/source-missing state rather than inventing records. Add the provided file to the project root and refresh; no code changes are required.

When present, the loader accepts a top-level array, `{ "data": [...] }`, or `{ "records": [...] }`. It looks for common field aliases for service, date, and usage. Valid dates are normalized to `YYYY-MM-DD`; numeric strings and comma separators are accepted for usage. Rows missing a service, parseable date, or non-negative numeric usage are rejected. Duplicate `service + date` rows are collapsed with the last value winning. These choices keep bad rows from corrupting totals while making the cleaning impact visible in the API response.

## Features

- Summary cards for total usage, active services, and highest-usage service.
- Service filter that updates all metrics and visualizations.
- SVG usage trend and ranked service comparison without a chart dependency.
- Evidence-led trend flags: at least three observations and a 20% change between the earlier and recent halves.
- Loading, empty, missing-source, parse-error, invalid-filter, and responsive states.
- Two server-side tests for cleaning and aggregation.

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. The API runs at `http://localhost:3001`.

For a production-style check:

```bash
npm test
npm run build
npm start
```

## API

- `GET /api/health` — liveness check.
- `GET /api/dashboard` — cleaned records, available services, data-quality metadata, and all dashboard metrics.
- `GET /api/dashboard?service=ServiceName` — the same response filtered to one service. Unknown filters return `400` with the available services.

## Architecture

`server/data.js` owns file loading, cleaning, normalization, deduplication, aggregation, and trend analysis. `server/index.js` is intentionally thin and only handles HTTP concerns. `src/main.jsx` owns API state and composition; reusable metric, chart, and bar components keep the view readable. CSS is colocated in `src/styles.css`.

## Tests

`npm test` runs Node's built-in test runner. The tests cover malformed rows/date normalization, duplicate handling, totals, service ranking, and a material trend flag.

## Data-quality findings

Because the requested file was absent from the accessible workspace, the actual record count, exact schema, date formats, missing values, inconsistent values, and duplicate count cannot be truthfully reported yet. The runtime exposes `missing`, `rejected`, and `duplicatesRemoved` so those findings can be inspected once the file is supplied.

## With more time

I would add a date-range control and a small data-quality panel showing rejected-row reasons and duplicate counts directly in the dashboard, once the real file is available to validate the edge cases against.
