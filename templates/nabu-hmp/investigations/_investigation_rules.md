# Investigation rules

Read the mapped index first. Match `affected_workflows` against the selected workflow IDs, or search titles and stable identifiers if the task is unmapped. Open only relevant records. A `fixed` record remains regression context.

Record a verified incident, unsafe assumption, external edge case or rejected fix, not a speculative risk. Extend the same failure mode; create a distinct record for a different cause. If a workflow is not yet registered, report the gap and obtain authority to document it rather than inventing a reference.

Each Markdown record starts with YAML front matter:

```yaml
---
status: open
current_behavior_verified_at: <UTC verification timestamp>
affected_workflows: [<registered_workflow_name>]
superseded_by: n/a
regression_coverage: n/a
revalidation_required: n/a
---
```

Preserve the observed outcome, reproduction, evidence, cause, rejected approaches and verification history. Replace `n/a` with the replacement path or revalidation condition when applicable.

## Regression evidence

Follow the manual's regression testing policy. Set `regression_coverage` to the project-relative test file or a nonempty list of files protecting against this failure. Reference the corresponding tests in the affected workflow entries. If no automated test exists, use `n/a` and explain the coverage gap and reproduction steps in the record. Diagnosis alone does not authorize new tests.

Record the verification time, expected and observed outcomes, command or manual steps, results before and after a correction when available, and any remaining gaps. A file reference alone does not verify a fix. Preserve the scenario after correction.

## Index and status

In `investigations`, use a stable snake_case key with root-relative `file`, `title`, `status` and all `affected_workflows`. Synchronize changes with the record in the same task. Update the index version using `investigations_index_YYYY_MM_DD_HH_mm` in UTC.

Use `open` for a confirmed unresolved issue, `partially_fixed` for a verified incomplete correction, `fixed` only after verifying the correction, `superseded` with a replacement, or `accepted_risk` for a documented decision. Record the latest verification time, not the original incident date.
