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

The Knip and jscpd ignore rules intentionally target generated/runtime-loaded assets and vendored engines so future reports focus on maintainable application code.
