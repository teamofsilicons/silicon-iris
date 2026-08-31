# Silicon Iris decisions

This log records architectural and product decisions made while implementing the behavior in
`UNDERSTANDING.md`. New decisions are appended so the reasoning remains auditable.

## 2026-09-01 — SolidStart owns both the public UI and image routes

- Use SolidStart v2 rather than a client-only SolidJS/Vite application.
- Reason: `/pfp/carbon` and `/pfp/silicon` must return PNG bytes directly. A server route satisfies
  that contract without a second service or client-side rendering step, while the public explorer
  remains a standard SolidJS interface.
- Deploy against the Node server preset initially. The framework boundary keeps a future edge
  adapter possible, but the image rasterizer requires a Node-compatible runtime today.

## 2026-09-01 — Avatar generation is a pure, versioned domain module

- Port the supplied `carbon_logos.html` and `silicon_logos.html` visual algorithms into framework-
  independent TypeScript modules.
- Generate an SVG description from deterministic model data, then rasterize it to PNG on the server
  with `sharp`. This replaces browser-only canvas APIs and makes the same generator testable without
  a DOM.
- Preserve the supplied seed hash and pseudo-random number generator so one identifier always maps
  to one visual identity.
- Keep the generator version internal and explicit. Any future visual algorithm is a new version;
  existing public identities must not silently change.

## 2026-09-01 — Public request contract and validation

- `id` is required, trimmed, and limited to 256 Unicode code points. Empty, missing, or oversized
  identifiers return a small `400` response rather than spending rasterization resources.
- Silicon `level` is optional and defaults to `1`. It must be a positive integer. The first four
  levels use the supplied H1–H4 colors; deeper levels cycle a stable extended palette so valid org
  charts are not artificially capped.
- The PNG is 512×512 by default. No public size parameter is introduced because it is absent from
  the current understanding and would expand the cache and abuse surface.

## 2026-09-01 — Immutable-looking assets with safe revalidation

- Successful PNG responses are public-cacheable for one day and may be served stale while the CDN
  revalidates. They also include an ETag derived from the rendered bytes.
- Do not mark the URLs permanently immutable: the current contract does not carry an explicit
  generator version, so operational fixes must remain deployable.
- Error responses are not publicly cached.
- Add a bounded, least-recently-used in-process cache of 128 render promises. It deduplicates
  concurrent work for the same identity, keeps memory bounded, and evicts failed renders so a
  transient error cannot poison future requests. The CDN remains the primary production cache.
- Public PNG responses allow cross-origin reads and explicitly opt into cross-origin resource use;
  this supports native apps, websites, and canvas consumers without credentials.

## 2026-09-01 — Quality gates

- TypeScript runs in strict mode with unchecked indexed access enabled.
- Third-party declaration checking is skipped because Nitro publishes declarations for optional
  runtimes and storage adapters that are intentionally not installed. Application code remains
  fully type-checked.
- ESLint, Prettier, unit tests, and a production build are first-class scripts.
- Tests target deterministic generation, parameter parsing, response semantics, and PNG dimensions;
  visuals are additionally inspected from rendered fixtures before delivery.

## 2026-09-01 — The root route is a public explorer, not an administration surface

- Iris remains entirely unauthenticated. The root SolidJS route demonstrates the two public image
  contracts, lets developers preview identifiers and hierarchy levels, and provides copyable URLs.
- Do not add upload, account, or persistence controls: those would exceed Iris's role as a public
  provider. Interactive state stays local to the browser and generated images continue to come from
  the production endpoints themselves.
- Use semantic controls, visible focus treatment, live copy feedback, meaningful image alternatives,
  and reduced-motion support as the accessibility baseline.
