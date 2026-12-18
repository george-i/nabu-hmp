---
status: open
current_behavior_verified_at: 2026-12-09T14:10:00Z
affected_workflows: [report_export_flow]
superseded_by: n/a
regression_coverage: n/a
revalidation_required: Recheck when the page termination condition changes.
---
# Export omits the last partial page

## Reproduction and evidence

In this fictional case, an export of 101 fixed rows produces 100. The worker receives the last row but exits before writing the partial page.

## Regression scenario

Compare exported IDs with expected IDs for 100 and 101 rows, including duplicate checks. Leave this record open until the correction is verified.

**Coverage gap:** This documentation-only demo has no export worker or test suite. No test was run. In a working project, add this case to the export suite, link its file from the workflow and investigation, and record the results before and after the fix.
