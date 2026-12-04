# Original-interface functional repair, stage 1

Baseline: original archive commit `aedfc3bc8ea30720f1e338be87e4a738d42bcbcf`. No premium redesign source or branding is used. CSS, Tailwind theme, homepage hero and navbar are unchanged. The only UI adjustments support actual functional corrections and recognizable WhatsApp branding. All work is local until separately reviewed and published.

## Coverage of the agreed 36 technical findings

| ID | Finding | Stage 1 status |
|---|---|---|
| 1 | Duplicate order from WhatsApp copy | Fixed in source: share stored receipt only |
| 2 | False quotation success | Fixed in source: require successful API response and ID |
| 3 | False contact confirmation | Fixed network failure handling |
| 4 | Stale catalogue fallback | Replaced hard-coded fallback with loading/error/empty states |
| 5 | Conditional React hooks | Fixed, product detail modal keyed by product |
| 6 | Quotation product selection | Synchronize chosen product and valid choice |
| 7 | Incorrect media assignment feedback | Verify assignment response |
| 8 | Stale checkout confirmation price | Use saved server totals and line prices for receipt/share |
| 9 | Delivery address validation | Server/client required for delivery |
| 10 | Telephone validation | Require 7–15 digits, still not country-specific verification |
| 11 | Inactive products | Protected complete admin list and publish/hide action |
| 12 | Error handling | Improved admin fetch/write and public form errors; remaining browser and failure-path testing needed |
| 13 | Idempotency | UUID request key and persisted fingerprint; same in-page retry returns same order. Cross-session recovery and deletion behavior need review |
| 14 | Password-change token invalidation | Compare credential version; existing tokens invalidated on upgrade |
| 15 | Logout revocation | Server-side sessions and logout endpoint |
| 16 | Referenced media deletion | Reject deletion when assigned to a product |
| 17 | Admin audit trail | New audit table and protected endpoint for recent mutations; filesystem writes cannot be atomic with SQLite |
| 18 | Database integrity and relationships | Pending business/data model decisions; not inventing payment/quote schema |
| 19 | Migration management | Add versioned additive migrations 1 and 2; existing base schema remains startup initialized |
| 20 | Durable notification retries | Pending; no change to production alerts |
| 21 | Customer data protection | Backup guidance below; retention and role/access policy require owner confirmation |
| 22 | Database persistence | Existing DATA_DIR retained; production configuration must be verified |
| 23 | Media persistence | Preserve local uploads; hosting storage configuration must be verified |
| 24 | Backup/restore | Local offline snapshot helper; scheduled backup, offsite copy and restore drill pending |
| 25 | Regression tests | Isolated API suite added; full execution pending locally, frontend tests pending |
| 26 | Deployment verification | GitHub Actions build/test workflow added; branch protection and actual deployment gate require owner setup |
| 27 | README version inconsistency | Corrected Node and Vite versions |
| 28 | Production monitoring | Pending structured logging/monitoring and access configuration |
| 29 | Performance | Pending browser baseline and asset measurement; existing visual design unchanged |
| 30 | Client-side rendering SEO | Pending measured crawl and indexing assessment |
| 31 | XML sitemap | Pending stable public URLs and official origin |
| 32 | robots.txt | Added basic crawler rules |
| 33 | Product-specific public URLs | Pending routing implementation preserving UI |
| 34 | Page-specific metadata | Pending routing and server-rendered metadata |
| 35 | Structured data | Pending verified product/service data and route work |
| 36 | Professional domain | Owner must choose/own domain and configure DNS/HTTPS; no automatic changes |

## Verification and operations
- Use Node 24, `npm ci`, `npm run build`, `npm test` on a clean copy. Tests create a temporary DB and explicitly disable external notifications. Browser checks: order once, share copy without extra order, retry same failed request, stale price confirmation, quote selection, quote/contact failed network, hidden catalogue product, admin upload error, logout, password change.
- Before testing real records, stop server. `node scripts/backup-local.js` creates an SQLite consistent snapshot plus uploads under the user's home directory. Do not commit the result; it includes sensitive customer and admin records. Use filesystem/account access controls and encrypted offsite storage. Restore only with application stopped after verifying backup contents in a disposable local workspace. Restore `lutwama.db` and `uploads` to matching directories; preserve originals, do not mix old WAL/SHM files with restored DB.
- `DATA_DIR` is supported by the original project. Confirm production database, token secret and uploads all reside on persistent storage. Verify restart, redeploy, and restore behavior in a non-production copy. Don't copy production secrets into development.
- Check actual retention, customer privacy notice and access rules with the company owner. No production infrastructure or DNS was changed.
- Financial reporting now labels non-cancelled order value as order value rather than cash received. This is not an accounting or payment module.
- This stage is not a claim of completion of all 36 items. No dependency changes or interface redesign are included. Full build, API tests and browser testing must pass before publication. Existing login tokens will need fresh login. Order API now requires request_id for new requests, so deploy matching frontend/backend together only after compatibility tests.
