# Unknowns Matrix rules

For material implementation or behavior changes, after reviewing workflows and investigations, select only `open`, `blocked` or `under_review` questions overlapping a workflow ID, endpoint, provider or source path. Research-only work must not access the register.

Reuse an existing question. Add a new `open` entry only if the missing evidence could change correctness, product semantics, recovery or verification. Do not record ordinary tasks or present an assumption as established behavior.

```markdown
## UM-<stable-id>: <concise question>

- **Status:** `open`
- **Classification:** `missing_evidence`
- **Priority:** `high`
- **Affected workflows:**
  - `<registered_workflow_name>`
- **Scope:** <endpoints, providers, paths or workspaces>
- **Exact unknown:** <testable question>
- **Known evidence:** <links to what has been verified>
- **Risk if unresolved:** <concrete consequence>
- **Resolution condition:** <specific evidence or decision needed>
- **Owner / decision authority:** <role or unassigned>
- **Revalidation trigger:** <condition or date>
- **Resolution link:** n/a
```

Before completion, assess each match against its resolution condition. Update its evidence, explain why it remains active, or close it with a link: `resolved` requires the stated evidence, `superseded` requires a replacement, and `accepted_risk` requires an intentional documented decision. Neither changed code nor a passing structure check suffices.
