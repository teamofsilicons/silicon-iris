# Silicon Iris

Silicon Iris is the unauthenticated public identity-asset provider for Team of Silicons. It exposes
deterministic PNG profile pictures for Carbon and Silicon identifiers and a SolidJS explorer.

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
