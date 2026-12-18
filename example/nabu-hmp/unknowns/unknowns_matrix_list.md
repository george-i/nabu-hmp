# Unknowns Matrix

## UM-export-snapshot: Which rows belong in a running export?

- **Status:** `open`
- **Classification:** `product_decision`
- **Priority:** `high`
- **Affected workflows:**
  - `report_export_flow`
- **Scope:** API export worker
- **Exact unknown:** Should rows added after the export starts appear in its CSV?
- **Known evidence:** `nabu-hmp/workflows/report-export-flow.md` covers fixed datasets only.
- **Risk if unresolved:** Two implementations could produce different valid-looking reports.
- **Resolution condition:** The product owner documents the inclusion cutoff and an example.
- **Owner / decision authority:** Product owner
- **Revalidation trigger:** A change to export consistency requirements
- **Resolution link:** n/a
