---
workflow_name: report_export_flow
version: report_export_flow_2026_12_08_09_00
---
# Report export

## Trigger and processing

1. A user requests a CSV of a filtered report. Accept the request without claiming readiness.
2. The worker reads matching rows in pages of 100.
3. Publish the CSV and confirm download availability before marking it ready (EXP-001).

## Expected outcome

For a fixed dataset the CSV should contain every matching row exactly once. Compare row IDs, not just counts. Look up `export_last_page_missing` in the investigation index for an observed exception.

