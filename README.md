# Silicon Iris

Silicon Iris is the unauthenticated public identity-asset provider for Team of Silicons. It exposes
deterministic PNG profile pictures for Carbon and Silicon identifiers and a SolidJS explorer.

## Public endpoints

```text
GET /pfp/carbon?id={carbon_id}
GET /pfp/silicon?id={silicon_id}&level={level}
```

Both endpoints return a 512×512 `image/png` response. `id` is required. Silicon `level` defaults to
`1` and must be a positive integer.

## Local development

Requires Node.js 24 or newer.

```bash
npm install
npm run dev
```

Quality checks:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Product behavior is defined in `UNDERSTANDING.md`; implementation choices are recorded in
`decisions.md`.
