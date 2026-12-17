# Service Usage Operations Dashboard

## 1. Project overview

This project is a small full-stack operations dashboard designed for a service operations lead who wants a useful morning read in under ten minutes. It turns a JSON usage export into a portfolio summary, a service-specific view, a time-series trend, a ranked service comparison, and a short rule-based attention queue.

The implementation deliberately keeps the architecture simple: one Express API, one React/Vite client, and the provided JSON file as the only data source. There is no database, authentication layer, background worker, or unnecessary abstraction.

## 2. Current data note

The supplied workspace did not contain `service-usage.json` when this project was built. The dashboard therefore starts in an explicit source-missing/empty state instead of inventing records or pretending that metrics are meaningful. Add the provided file to the project root and refresh; no code changes are required.

Because the file was unavailable, the actual row count, exact schema, date formats, missing values, inconsistent values, and duplicate count cannot be truthfully reported in this README. Once the file is present, the API response exposes the cleaning result through `missing`, `rejected`, `duplicatesRemoved`, and `records`.

## 3. Technology stack

- Frontend: React 18 with Vite
- Backend: Node.js with Express
- Data: root-level `service-usage.json`
- Styling: plain CSS with responsive layout rules
- Tests: Node's built-in `node:test` runner
- Runtime coordination: `concurrently` for the one-command development workflow

## 4. Features

### Dashboard

- Total usage across the selected scope.
- Number of active services, defined as services whose cleaned total is greater than zero.
- Highest-usage service, with its total shown as supporting context.
- “All services” and service-specific filtering.
- Usage trend over time using a lightweight inline SVG chart.
- Ranked comparison of usage by service.
- Increasing/decreasing signals when the evidence supports a material change.
- Clear loading, empty, missing-file, parse-error, and API-error states.
- Responsive layout for narrower screens.

### Why these metrics

The three summary cards answer three operational questions quickly: how much usage exists, how broad the active footprint is, and where the largest concentration sits. The trend and comparison panels provide the context needed to avoid reading those cards in isolation.

Trend flags intentionally avoid unsupported conclusions. A service needs at least three observations and a 20% difference between its earlier and recent halves before it is shown as increasing or decreasing. The UI describes the measured change; it does not label the change as a root cause or incident.

## 5. Data handling and quality decisions

The data layer is in `server/data.js`, separate from the Express route handlers.

### Supported input shapes

The loader accepts a top-level array or an object containing either `data` or `records` as the array property.

The implementation recognizes common aliases:

- Service: `service`, `serviceName`, `name`, `product`, `application`
- Date: `date`, `day`, `timestamp`, `period`, `month`, `createdAt`
- Usage: `usage`, `value`, `count`, `requests`, `total`, `usageCount`

### Cleaning rules

1. Dates are parsed and normalized to `YYYY-MM-DD`.
2. Numeric strings are accepted; comma separators such as `"1,000"` are removed before conversion.
3. Rows without a non-empty service, valid date, or finite non-negative usage value are rejected.
4. Service names are trimmed to avoid whitespace-only inconsistencies.
5. Duplicate records are identified by case-insensitive `service + date` and collapsed with the last valid row winning. The number removed is returned as `duplicatesRemoved`.
6. Invalid JSON does not crash the server. It produces an explicit parse-error response with no metrics.
7. A missing source file does not crash the server. It produces an empty dashboard with `missing: true`.

These choices preserve a usable dashboard without silently treating malformed or ambiguous rows as zero. They also keep the original source file untouched.

## 6. Architecture

```text
service-usage.json
        |
        v
server/data.js  -> load -> clean -> deduplicate -> aggregate -> insights
        |
        v
server/index.js -> GET /api/dashboard
        |
        v
src/main.jsx    -> fetch state -> reusable cards/charts -> responsive UI
```

Important boundaries:

- `server/data.js` owns all data assumptions and calculations.
- `server/index.js` owns HTTP status codes, query parsing, CORS, and static serving.
- `src/main.jsx` owns view state and reusable presentation components.
- `src/styles.css` owns the visual system and responsive behavior.

## 7. API reference

### `GET /api/health`

Returns `{ "ok": true }`.

### `GET /api/dashboard`

Returns the cleaned dataset and all dashboard calculations for all services.

### `GET /api/dashboard?service=ServiceName`

Returns the same shape filtered to one exact cleaned service name. An unknown service returns HTTP `400` and includes the available service names.

The response includes `records`, `rejected`, `duplicatesRemoved`, `missing`, `services`, and a `metrics` object containing `totalUsage`, `activeServices`, `topService`, `services`, `trend`, `insights`, and `recordCount`.

## 8. Installation and development

Requirements: Node.js 18+ and npm.

```bash
git clone https://github.com/Harshita-26nitp/ID8_NXT.git
cd ID8_NXT
npm install
npm run dev
```

Open the client at `http://localhost:5173`. The API listens at `http://localhost:3001`.

The root-level command starts both processes:

```bash
npm run dev
```

Individual commands are also available:

```bash
npm run dev:server
npm run dev:client
```

For a production-style local check:

```bash
npm test
npm run build
npm start
```

`npm start` serves the built client from `dist` and exposes the API from the same Express process. During development, Vite serves the client separately.

## 9. Tests

Run `npm test` to use Node's built-in test runner. The tests cover meaningful data behavior: date normalization, comma-formatted number parsing, malformed-row rejection, duplicate handling, totals, service ranking, and a material increasing trend flag.

## 10. Verification performed

The completed project was verified with `npm install`, `npm test` (both tests passed), `npm run build` (Vite production build succeeded), the health endpoint, the dashboard endpoint, an unknown service filter returning HTTP `400`, and a browser check of the empty state, summary cards, filter, insights panel, trend panel, and service comparison panel.

## 11. Limitations and next improvements

The biggest current limitation is that the requested JSON file was not present during implementation, so the real schema could not be profiled and no dataset-backed screenshot or numeric result can be claimed.

With more time, I would add a date-range filter, a compact data-quality panel showing rejected-row reasons and duplicate counts, fixture-based API tests using the real supplied file, a date-gap indicator for missing observation periods, and browser-level tests for filtering and empty/error states.

## Short interview answer

**What did you build?** A full-stack React, Vite, Node, and Express operations dashboard that cleans service-usage JSON, calculates reliable metrics, supports service filtering, visualizes usage over time, compares services, and highlights evidence-based changes.

**What would you change with more time?** I would add date-range filtering, a visible data-quality breakdown, fixture-based tests against the real dataset, and browser-level tests for the main user flows. I would also validate the final thresholds with operations stakeholders.
