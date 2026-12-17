# Code-quality checks

Run these from `app/`:

```powershell
npx knip
npx vite-bundle-visualizer
npx react-scan init
npx jscpd .
npx madge --circular --extensions mjs,js .
```

## Findings

- `npm test`: passing (1 test, 0 failures).
- Knip: runtime-loaded browser bundles and vendor engines are intentionally excluded in `knip.json`. The exported admin/devotional catalogs are module APIs, not dead code.
- Vite Bundle Visualizer: not applicable. This repository's main app is a Node HTTP server serving static assets; it has no Vite configuration or Vite build output.
- React Scan: not applicable. The frontend is vanilla browser JavaScript, not React.
- jscpd: no duplicate JavaScript detected. Vendored lockfile duplication is excluded in `.jscpd.json`.
- Madge: no circular dependencies found across the 17 JavaScript modules analyzed.

## Repository-type mapping

The repository is a Node.js HTTP server with a vanilla JavaScript browser client, not a React/Vite application.

| Requested check | Applicability | Replacement or result |
|---|---|---|
| `npx knip` | Applicable | Run with `knip.json`; runtime-loaded assets are excluded. |
| `npx vite-bundle-visualizer` | Not applicable | No Vite config or Vite bundle exists. Use the live static-asset smoke test and Node syntax checks. |
| `npx react-scan init` | Not applicable | No React runtime or React component tree exists. Use browser smoke tests and the existing Node integration tests. |
| `npx jscpd` | Applicable | Run with `.jscpd.json`; no duplicate JavaScript was found. |
| `npx madge --circular` | Applicable | No circular dependency was found. |

## App verification performed

- `node --check` passed for every application `.mjs`/`.js` module outside generated assets.
- `npm test` passed: 1 test, 0 failures.
- Live server smoke test passed on a temporary port: `/`, `/style.css`, `/ui.js`, and `/api/catalog` returned HTTP 200.
- Security header smoke test passed: responses included `X-Content-Type-Options: nosniff`.
- The live process was stopped after verification; no repository data was changed by the smoke test.

The Knip and jscpd ignore rules intentionally target generated/runtime-loaded assets and vendored engines so future reports focus on maintainable application code.
