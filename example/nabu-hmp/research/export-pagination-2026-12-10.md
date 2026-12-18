# Which pagination strategy suits large exports?

Research timestamp: 2026-12-10T10:00:00Z

Workflow reviewed: report_export_flow

Schema reviewed: workflow_schema_2026_12_08_09_00

## Options and limitations

The workflow specifies a page size of 100 but does not define snapshot semantics. Compare offset pagination with a stable row cursor. Benchmark both against the same dataset before choosing. Neither strategy determines whether concurrent inserts belong in the export.
