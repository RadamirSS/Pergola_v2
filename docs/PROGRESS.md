# Pergola v2 progress

## Baseline

- Imported the tracked source tree from Pergola v1 `6eb43ff3a6dfede8b28df8f0771685757ab8a87a`.
- Existing Vercel production deployment failed before build because `vercel/` was missing. Automatic builds are temporarily paused while the demo data boundary is implemented.
- Pending: Nuccia Tende branding, isolated quote storage, regression checks, production rollout and anonymous browser verification.


## Branding

- Replaced IC Tende visual branding with the Nuccia Tende identity. The official website PNG is in the footer. The header, favicon and PDF use a vector redraw of the sun-and-awning NT mark from the customer reference. The reference also sets the burgundy, warm-white and yellow palette.
- Demo prices are attributed to the IC Tende 2023 catalogue with explicit offer disclaimers.
- Italian is the initial locale. English and Russian are retained.

## Data isolation and verification

- The Vercel entrypoint has no upstream proxy. Browser-local IndexedDB keeps guest and encrypted admin demo data in separate scopes. Vercel refused creation of the proposed private Blob store (HTTP 403), so the demo archive and settings are intentionally device-specific.
- Vercel admin access is backed by a dedicated `PERGOLA_DEMO_ADMIN_TOKEN`. Legacy backend credentials are unused. The Cloudflare edition has been detached from the v1 project ID.
- The pricing source and catalogue are byte-identical to v1. A differential run reproduced 17,596 results across all 133 products, including sizes, finishes, options, quantity, VAT, discount, installation and delivery.
- Vercel deployment and anonymous browser verification are pending.

## Release candidate

- Installed locked dependencies with Node 24, passed TypeScript and 22 unit tests, ran ESLint with zero errors, and built both the inherited Cloudflare edition and the Vercel Next.js edition.
- Refined colours and logo against both original design references, added self-hosted Latin and Cyrillic font subsets, and preserved guest quote cancellation within the guest archive.
- Prepared the existing Vercel project for the `vercel` root and verified that its production domain is assigned.

## Local acceptance

- Tested the production build in Chromium at 1440 × 900, 768 × 1024 and 390 × 844. Model changes, dimensions, options, totals, all three locales, saved quote reload and cancellation passed.
- Italian and Russian PDFs downloaded and had the proper title, total, demo disclaimer and catalogue attribution.
- Admin login protection, VAT, discounts, installation, delivery, settings, product review, catalogue import/export, issuance, internal confirmation and separate guest archive passed.
- No unexpected browser console, HTTP or asset errors in the acceptance paths.

## Production acceptance — 3 December 2026

- Production was built from GitHub main and reached `READY`. The [public domain](https://pergola-v2.vercel.app) served the application without a GitHub, Vercel or ChatGPT session.
- The full browser acceptance passed on the public domain at all three viewport sizes, including reload-safe archive, guest and admin separation, administrative functions and downloaded Italian/Russian PDFs. All 102 catalogue image URLs returned HTTP 200.
- Anonymous admin session requests returned HTTP 401. The legacy archive proxy URL returned HTTP 404. The v1 main branch still points to the original source SHA.
- Screenshots: `pergola-v2-desktop.png` and `pergola-v2-mobile.png`, captured on the public domain. The production record below is the tested build preceding this journal-only update.
- [Tested Vercel production build](https://vercel.com/radamirs-projects-fe4c51cc/pergola-v2/EcitdXTnwb7NonUo5oTd3Km38EuL), source commit `75d739bf14755a1dfa014a75e4dcd5dd509c9941`.
