# Nabu HMP operating manual

The human specifies the outcome, permitted changes and product decisions. The agent traces evidence, performs authorized work and reports the result. The map locates files; it does not authorize changes. Do not change your own instructions or product constraints to accommodate a proposed solution.

## 1. Choose the assignment by outcome

**Every assignment includes its own completion steps.** Identify the requested outcome and the applicable rows in §4 before starting. Include those steps in the task plan. Perform them before the final response without waiting for a separate request. A chat summary does not replace a required file.

Classify by intent, not keywords. Exploring options is research; diagnosing a discrepancy is investigation. Neither authorizes implementation. Documenting a process does not authorize changing it. Combine the obligations of all authorized outcomes, without duplicating records or checks. Respect narrower write limits. Clarify ambiguous authority before acting.

## 2. Retrieve in order before acting

Use the map's root-relative paths. Read each applicable rules file before its index or register. Select matching records rather than loading entire directories.

1. **Reward:** start with the workflow registry. Read matching reviewed workflows, including linked workspaces. Turn expected outcomes into acceptance checks. If no ID matches, look for an existing process that owns this behavior before selecting a new ID. For UI work, use applicable project UX patterns. For UI guidance, QA or element discovery, consult available UI maps before rescanning the application.
2. **Penalty:** use the investigation rules and index. Search by affected workflow IDs or, if unmapped, by title and identifier. Turn prior failures, unsafe assumptions and rejected fixes into regression checks. A fixed failure is history, not evidence of a current defect. No match is not proof of safety.
3. **Uncertainties:** only for material implementation or behavior changes, read the matrix rules and select matching active questions. Treat a change as material if it can affect observable behavior, persisted state, an external contract or correctness.
4. **Research:** only when explicitly requested or named, check the research rules and freshness before using a study. Neither studies nor open questions are reward or penalty signals.
5. **Product rules:** before asserting or changing product behavior, check mapped rules and applicable domain guidance. Trace entry points, defaults, dependencies, persisted changes, side effects, responses, exceptions and recovery. If UI and API behavior are coupled, inspect both sides before claiming end-to-end correctness. Report unavailable evidence and conflicts; never silently rewrite a requirement to match a defect.

Reward and penalty guide verification, not model training or numeric scoring. For example, a requirement to export each row once calls for comparing IDs, while a prior missing-page incident calls for testing one row beyond a full page.

## 3. Maintain workflows

Use a stable snake_case `workflow_name` for each process. A workflow Markdown file starts with YAML front matter containing `workflow_name` and `version`, followed by a title, trigger, ordered processing steps, outcomes, exceptions and evidence. Identify expected behavior separately from observed discrepancies.

Write the Markdown file beside the mapped workflow registry. Use a single `# Title` heading and a UTC version of `<workflow_name>_YYYY_MM_DD_HH_mm`. Advance the document version for material changes. A fix restoring the existing contract need not change its meaning or version.

In the registry's `workflows` mapping, use the same ID. Supply `kind: workflow` and maintain a nonempty ordered `steps` list yourself. When a document is outside the registry directory, also supply its project-relative `file`. Set `workspace` in front matter if needed; otherwise the existing registry value is kept, defaulting to `project` for new entries.

`npx nabu sync` derives `file`, `title`, `version` and `workspace` from the records and sets `schema_version` from the latest workflow version. It does not write Markdown, infer process steps, create IDs or revise investigation and uncertainty records.

## 4. Required completion steps by assignment

Use the mapped locations and the project's actual IDs. Register new workflows before linking them from investigations or the matrix. Apply the regression testing policy in §5 before finalizing records. Do not create unrelated records to satisfy a checklist.

| Assignment | Write or deliver | Verify before reporting |
| --- | --- | --- |
| Research | Create or refresh the scoped study. Write the question, UTC research time, workflows and schema reviewed, evidence, findings, limitations and recommendations. | Read back the study and check freshness against the current schema. Report the path and conclusions. Research alone writes only the study; do not access the matrix or run `sync` or `check`. |
| Investigation | For a confirmed incident, unsafe assumption, external edge case or rejected fix, create or update the record and its index entry. Preserve observations, reproduction, source trace, historical evidence, current disposition and verification time. | Match the record's path, title, status and affected workflow IDs to the index. If unconfirmed, report checks performed and missing evidence rather than inventing a failure or cause. |
| Workflow creation or update | Write the verified process and synchronize the registry per §3. Reuse an existing ID for the same process. Record linked workspaces, exceptions and evidence. | Compare the document to the traced behavior. Confirm the ID, version, file, title and steps agree with the registry. Do not change application code for documentation-only work. |
| Feature or behavior change | Apply the workflow steps to every new or materially changed process. Maintain tests and coverage links per §5. Apply investigation steps for confirmed failures and uncertainty steps for material changes. | Verify acceptance, regression and failure cases across affected workspaces. Distinguish observed behavior from unverified expectations. |
| Bug fix | Apply investigation steps, preserve the original reproduction and add regression coverage per §5. Update a workflow only if its documented behavior or evidence changes. | Re-run the reproduction. Mark `fixed` only for a verified correction and mirror the status in the index. Keep an accurate unresolved or partial status otherwise. |
| Material uncertainty review | During material implementation or behavior changes, open a linked entry for each new material gap. Review each matching active entry and update, resolve, supersede or explicitly leave it active. | Compare evidence against each resolution condition before validation. Link closure evidence or explain the remaining gap. Documentation edits alone do not authorize matrix lifecycle changes. |
| Refactoring, UI, QA, tests or maintenance | Record test outcomes in the requested deliverable. Refresh stale paths, UI references and coverage links within scope. Apply behavior-change steps if the contract changed intentionally. | Verify parity or report unintended differences. Do not bump workflow versions merely because code moved. |
| Authorized policy change | Record the decision, scope, responsible party, verification criteria and review time in the mapped rules. | Check affected workflows for conflicts. Do not claim that a decision alone changed runtime behavior. |
| Explanation, review or read-only work | Return findings, references and limitations in the response. Do not edit files. | Separate evidence from inference and identify any follow-up requiring write authority. |

## 5. Regression testing policy

**Before reporting a software change complete, verify the intended result and check that existing behavior still works.** Use the affected workflows to identify what must continue to work and the investigation history to identify failures that must not recur. Inspect the project's test instructions, existing suites and fixtures before choosing commands.

| Assignment | Required action |
| --- | --- |
| New feature | Add tests for the new behavior, relevant boundaries and failure cases. Run them and the affected existing tests. |
| Behavior change | Update tests for the approved change, cover gaps and run the affected suites, including dependent workspaces. Preserve assertions for behavior that must not change. |
| Bug fix | Add or reuse a test that reproduces the original failure. Where possible, confirm it fails for the expected reason before the fix and passes afterward. Run related tests as well. Explain any missing baseline. |
| Refactor, maintenance or test change | Run affected tests to verify preserved behavior. Compare before and after where possible. Add coverage for uncovered risks within scope. |
| Investigation only | Identify relevant tests and gaps. Record a repeatable scenario with inputs, expected and observed outcomes. Do not change tests or code without authorization. |
| Research, documentation or read-only review only | No project regression run by default. Run tests only if explicitly requested and permitted. Respect all write limits. |

**Execution.** Run the project's own permitted test commands yourself. Check exit status and test results, including skips and whether the intended cases actually ran. Investigate failures; do not weaken assertions or silently skip failures to obtain a pass. Neither `npx nabu sync` nor `npx nabu check` executes project tests.

**Traceability.** Link test files using `regression_coverage` on the affected workflow registry entry and, for a documented failure, in the investigation front matter. `affected_workflows` connects that investigation to the workflow IDs. Use one project-root-relative file path, a nonempty YAML list of paths, or `n/a` when no automated coverage exists. Never invent paths. Keep existing links current; coverage-only changes do not require a behavior version bump.

**Evidence.** Report the affected workflow IDs, scenarios, test paths, commands and outcomes (passed, failed, skipped or not run). Record the verification date, result and remaining gaps in the related investigation or workflow evidence when creating or updating that record. Do not create an incident merely to log a test run.

**Missing verification.** Explain why any applicable test could not be created, updated or run, the risk left uncovered and what would complete verification. Where possible, record a repeatable manual check and its actual result separately. For material implementation work, record material unresolved test gaps in the matrix under `test_gap`. Never claim a pass for an unrun test, mark an unverified fix `fixed` or claim full completion while required checks remain blocked or failing.

## 6. Validate and report

The agent runs the applicable commands itself before responding. Do not hand them off to the user as routine next steps. Use the project's installed CLI, respect execution permissions and verify each command's exit status. If execution is unavailable or denied, report the unfinished step and the reason.

1. Read back each required output and check its references. For material changes, finish the uncertainty review before either CLI command. Skip both commands for research-only tasks because both read the matrix.
2. After workflow or registry edits, run `npx nabu sync` once from the project root. Review the registry diff. If synchronization fails, correct the reported inputs within scope and retry. Do not run `sync` for read-only tasks.
3. Run `npx nabu check --workflow <actual_id>` for each affected workflow. For other index or register changes, run `npx nabu check`. This is a read-only structural check, not evidence of behavioral correctness.
4. Return the result, paths and IDs of written records, relevant checks and their outcomes, and unresolved questions or side effects. If no files were due, give the requested answer without manufacturing edits. If a required deliverable or check is blocked, missing or failed, identify it explicitly and do not claim full completion.
