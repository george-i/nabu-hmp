---
last_reviewed_at: 2026-12-12T10:00:00Z
description: Fictional rules for reporting export status consistently in the API and interface.
---
# Report export rules

## EXP-001 — Acceptance does not mean readiness

- **Responsible:** Reporting team
- **Applies to:** `report_export_flow`
- **Rule:** The API and interface must not report readiness until the complete CSV is published and downloadable.
- **Verification:** Pause the worker after acceptance. Confirm neither surface shows Ready, then verify both report Ready after publication and download confirmation.
