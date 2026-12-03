# Pergola v2 progress

## Baseline

- Imported the tracked source tree from Pergola v1 `6eb43ff3a6dfede8b28df8f0771685757ab8a87a`.
- Existing Vercel production deployment failed before build because `vercel/` was missing. Automatic builds are temporarily paused while the demo data boundary is implemented.
- Pending: Nuccia Tende branding, isolated quote storage, regression checks, production rollout and anonymous browser verification.


## Branding

- Replaced IC Tende visual branding with the original 600 × 355 PNG from the Nuccia Tende website, a charcoal and awning-yellow theme, mobile layouts and a branded demo PDF template.
- Demo prices are attributed to the IC Tende 2023 catalogue with explicit offer disclaimers.
- Italian is the initial locale. English and Russian are retained.

## Data isolation and verification

- The Vercel entrypoint has no upstream proxy. Browser-local IndexedDB keeps guest and encrypted admin demo data in separate scopes. Vercel refused creation of the proposed private Blob store (HTTP 403), so the demo archive and settings are intentionally device-specific.
- Vercel admin access is backed by a dedicated `PERGOLA_DEMO_ADMIN_TOKEN`. Legacy backend credentials are unused. The Cloudflare edition has been detached from the v1 project ID.
- The pricing source and catalogue are byte-identical to v1. A differential run reproduced 17,596 results across all 133 products, including sizes, finishes, options, quantity, VAT, discount, installation and delivery.
- Vercel deployment and anonymous browser verification are pending.
