# TAKARAN R1.3 — local validation candidate
**NO-GO production. NOURISH HOLD. Do not merge or deploy this branch.**
Baseline: 17341e85eb523fc0296fea2fce5647768134e2b2. This branch is an explicitly authorized, isolated source checkpoint.
- The candidate intentionally refuses the production Supabase host; shipping it as-is disables cloud account mode.
- Live provider routes remain hard held. Fixture bytes exercise provider-neutral contracts; they are not real image recognition or OCR.
- Draft-only SQL 004–007: do not run in production; backup/rollback and hosted authorization tests are not certified.
- Local manual draft and photo reference work without provider requests; image data is not persisted in journal. Labels use zero buffer, unknown macros remain null.
- Candidate preserves the catalog, package manifest and lock. 46,465 raw records are not an approved canonical count; target 100,000 remains.
- Local checks: npm ci from existing lock, npm run typecheck, npm test, npm run build; node --experimental-transform-types --test tests/*.node.mjs tests/*.node.test.mjs.
- PostgreSQL WASM harness tests/r13-quota.pg.mjs: install PGlite 0.6.4 separately and set R13_PGLITE_MODULE to its local dist/index.js; no hosted connection.
- Current checks: 189 Vitest, 70 Node, 11 SQL leaves, 11 browser scenarios passed; separate QA and production compatibility gate remain required.
