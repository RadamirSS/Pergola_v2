# Nuccia Tende demo on Vercel

The Next.js demo uses the tracked IC Tende 2023 catalogue with explicit demo labels.
The public calculator opens anonymously. It calculates locally using the unchanged
pricing engine and builds PDF files directly from saved proposal snapshots.

- Root directory: `vercel`, with source files outside the root included.
- Install command: `cd .. && npm ci`.
- Build command: `node build.mjs`.
- Framework: Next.js. Node: 24.x. Production branch: `main`.

Create a unique, random server-only `PERGOLA_DEMO_ADMIN_TOKEN` for this project.
`/admin` exchanges it for an expiring HttpOnly, Secure, SameSite cookie.
The authenticated session releases the key to unlock demo administration data
for that browser. Replacing the token invalidates sessions and access to old
encrypted admin records. Use a fresh browser profile for a new demonstration.

The guest archive, admin archive and admin settings live in separate scopes in
IndexedDB. Admin data is encrypted. The demo has no route that forwards API
requests to an external archive and does not read `ADMIN_TOKEN`,
`PERGOLA_BACKEND_URL`, `PERGOLA_BACKEND_TOKEN` or `PERGOLA_GATEWAY_TOKEN`.
The original Cloudflare/D1 source and gateway tests are retained for reference
and migration to a separately provisioned backend.

Use sample data. Browser storage is device-specific and can be cleared by its
owner. Documents carry a demo label and do not constitute a commercial offer.

Local Next.js build and run, from the repository root:

```sh
npm ci
node vercel/build.mjs
cd vercel
node ../node_modules/next/dist/bin/next start -H 127.0.0.1
```
