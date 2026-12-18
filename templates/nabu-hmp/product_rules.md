---
last_reviewed_at: null # Replace after review, e.g. 2026-12-12T10:00:00Z
description: Product requirements, responsible parties and verification steps.
---
# Product rules

No rules have been reviewed yet. Replace the example with approved rules and record the UTC review time, or point `product_rules` in the map to your existing authoritative file.

## EXP-001 — Example only, not an active rule

- **Responsible:** Reporting team
- **Applies to:** `report_export_flow` (illustrative)
- **Rule:** Accepting a request does not mean the export is ready. Report readiness only after publishing the complete, downloadable file.
- **Verification:** Pause the worker after acceptance. Confirm the API and interface both wait for publication before reporting readiness.
