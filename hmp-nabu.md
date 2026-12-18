# Nabu HMP — Framework blueprint

**HMP is the protocol. Nabu HMP is a file-based framework for putting it into practice.** HMP defines the responsibilities of human and machine participants. Nabu supplies the files and operating instructions an agent uses to carry out an assignment.

This first draft covers four kinds of engineering knowledge and the decisions that determine when to read or write each one. The paths and excerpts illustrate a fictional project that exports reports. They are examples of Nabu conventions, not requirements of HMP.

| Concept | Question it answers | Unit of knowledge |
| --- | --- | --- |
| Workflow | How does the process work today? | One versioned description per process |
| Investigation | What went wrong, and how can we tell whether it is fixed? | One record per distinct failure mode |
| Research | What options could we pursue, given what we know today? | One dated study per scoped question |
| Uncertainty | What material question remains unanswered, and what would settle it? | One identified entry in the Unknowns Matrix |

## Framework map for AI agents

After installing `nabu-hmp`, run `npx nabu init` at the project root. Nabu creates `nabu-hmp/` for the framework and keeps `AGENTS.md` at the root. If `AGENTS.md` already exists, add a direction to read `nabu-hmp/nabu_map.yaml` and its mapped manual. The map locates the **operating manual**, **product rules** and four kinds of knowledge. The manual explains how agents work; product rules define what the product must do. The map does not grant permission to write files.

### Initialized project layout

```text
<project-root>/
├── AGENTS.md                                  # Start here → nabu-hmp/nabu_map.yaml
└── nabu-hmp/
	├── nabu_map.yaml                          # Where to find rules, indexes and records
	├── nabu_manual.md                         # How to route tasks and apply signals (§§5–6)
	├── product_rules.md                       # Product-specific constraints and owners
	├── workflows/                             # §1 · Reward
	│   ├── workflow_schema.yaml               # workflow_name → file and ordered steps
	│   └── report-export-flow.md
	├── investigations/                        # §2 · Penalty
	│   ├── _investigation_rules.md
	│   ├── _investigations_index.yaml         # affected_workflows → matching records
	│   └── export-last-page-missing-2026-12-09.md
	├── research/                              # §3 · Explicitly requested studies
	│   ├── _research_rules.md
	│   └── export-pagination-2026-12-10.md
	└── unknowns/                              # §4 · Material implementation or behavior changes
		├── _unknowns_matrix_rules.md
		└── unknowns_matrix_list.md            # UM identifiers → sections in one register
```

### `nabu-hmp/nabu_map.yaml`

All paths are relative to the project root, including paths inside the indexes. The map points to stable locations, not individual examples. Adding a workflow or investigation changes its own index, not the framework map.

```yaml
map_version: 1
manual: nabu-hmp/nabu_manual.md
product_rules: nabu-hmp/product_rules.md
knowledge:
 workflows:
  when: nontrivial_task
  signal: reward
  index: nabu-hmp/workflows/workflow_schema.yaml
  select: workflows.<workflow_name>.file
 investigations:
  when: after_workflow_lookup
  signal: penalty
  rules: nabu-hmp/investigations/_investigation_rules.md
  index: nabu-hmp/investigations/_investigations_index.yaml
  match: affected_workflows
  fallback: title_or_identifier
  select: investigations.<investigation_id>.file
 research:
  when: research_requested_or_study_named
  rules: nabu-hmp/research/_research_rules.md
  directory: nabu-hmp/research/
  select: requested_topic_or_named_study
 uncertainties:
  when: material_implementation_or_behavior_change
  rules: nabu-hmp/unknowns/_unknowns_matrix_rules.md
  register: nabu-hmp/unknowns/unknowns_matrix_list.md
  match: [affected_workflows, endpoints, providers, source_paths]
  statuses: [open, blocked, under_review]
```

**How to follow the map:** Read the manual, classify the request, then follow §6. For each applicable branch, read its rules before its index or register. `select` describes how to locate a record; angle brackets stand for a key in the index. Read only matching records, not entire directories.

**Example lookup — “Why is row 101 missing?”** In the workflow registry, `workflows.report_export_flow.file` points to the expected export behavior. In the investigation index, `export_last_page_missing` lists `report_export_flow` under `affected_workflows`. Follow that entry's `file` to the reproduction. Diagnosis alone does not require a research study or a matrix lookup.

### Product integration template — `nabu-hmp/product_rules.md`

Use this file for requirements that must hold across the product's workflows. If the project already maintains an authoritative rules file, point `product_rules` to it instead of copying it. For example, Waldo would use `_docs/fintech_rules.md`.

```markdown
---
last_reviewed_at: 2026-12-12T10:00:00Z
description: Rules for reporting export status consistently in the API and the user interface.
---
# Report export rules

## EXP-001 — Accepting a request does not mean the export is ready

- **Responsible:** Reporting team
- **Applies to:** `report_export_flow`
- **Rule:** The API and interface must not report an export as ready until
  the worker has published the complete CSV and confirmed it is available for download.
- **Verification:** Pause the worker after it accepts the request. Neither surface
  should show “Ready”. Resume it and verify both report “Ready” only after publication.
```

**To reuse:** Replace the description and example with the product's own rule, responsible party, workflow IDs and verification steps. Set `last_reviewed_at` to the UTC time of the last review of the file's rules, not the time the template was copied. Repeat the rule section for each additional constraint.

## 1. Workflows

A workflow describes a process from its trigger to its observable outcome. It can cross several files, services or repositories. The **workflow** describes the system; the **assignment** describes what the agent is being asked to do about it.

### File structure

```text
nabu-hmp/workflows/
├── workflow_schema.yaml       # Registry: stable IDs, versions, paths and ordered steps
└── report-export-flow.md      # One reviewed process description
```

**Excerpt — `workflow_schema.yaml`**

```yaml
schema_version: workflow_schema_2026_12_08_09_00
reward_signal: reviewed_workflow_reference
penalty_signal: reviewed_investigation_red_flag
workflows:
 report_export_flow:
  version: report_export_flow_2026_12_08_09_00
  kind: workflow
  workspace: api
  file: nabu-hmp/workflows/report-export-flow.md
  title: Report export
  steps: [accept_request, read_pages, publish_csv]
  regression_coverage: tests/export-last-page.test.js
```

**Excerpt — `report-export-flow.md`**

```markdown
---
workflow_name: report_export_flow
version: report_export_flow_2026_12_08_09_00
---
# Report export

## Trigger
A user requests a CSV of the filtered report.

## Processing and outcome
The export worker reads matching rows in pages of 100 and publishes one CSV.
For a fixed dataset, the file should contain every matching row exactly once.
```

**Create or update?** Search by process, not just filename. If the same process exists, preserve its `workflow_name` and update the description and registry together. Bump the version on material changes. Create a new ID only for a distinct process whose behavior can be established. Do not document a proposed design as current behavior.

**Who writes what?** The agent writes the workflow Markdown, its version and heading. It supplies the registry key, `kind` and ordered `steps`. `npx nabu sync` matches the document by ID and updates the registry's file path, title, version and workspace. The workspace comes from front matter, the existing entry or the default `project`, in that order. The newest document version supplies the schema timestamp. An empty registry keeps its initial timestamp.

## 2. Investigations

An investigation preserves evidence of a failure, unsafe assumption, provider edge case or rejected fix. It describes the exception to the expected behavior without rewriting the workflow to make the failure look intentional.

### File structure

```text
nabu-hmp/investigations/
├── _investigation_rules.md                # Selection, evidence and status rules
├── _investigations_index.yaml             # Stable key → file, title, status, workflow IDs
└── export-last-page-missing-2026-12-09.md # Incident evidence and verification history
```

**Excerpt — `export-last-page-missing-2026-12-09.md`**

```markdown
---
status: open
current_behavior_verified_at: 2026-12-09T14:10:00Z
affected_workflows: [report_export_flow]
superseded_by: n/a
regression_coverage: tests/export-last-page.test.js
revalidation_required: Recheck when the page termination condition changes.
---
# Export omits the last partial page

## Reproduction
Export 101 matching rows without changing the dataset. The CSV contains 100.

## Evidence
The worker receives the final row but exits before writing the partial page.
```

**Create or update?** Match the failure mode, not just the symptom. Extend the existing record for the same failure; create a record and index entry for a distinct one. Mirror status and affected workflows in the index. Mark `fixed` only after verifying the correction. Preserve the original evidence for future regression checks.

## 3. Research

Research explores a question at a particular point in time. A recommendation is neither a decision to implement it nor evidence of an incident.

### File structure

```text
nabu-hmp/research/
├── _research_rules.md                  # Scope, permitted use and freshness rules
└── export-pagination-2026-12-10.md      # Dated question, options, evidence and limits
```

**Excerpt — `export-pagination-2026-12-10.md`**

```markdown
# Which pagination strategy suits large exports?

Research timestamp: 2026-12-10T10:00:00Z
Workflow reviewed: report_export_flow
Schema reviewed: workflow_schema_2026_12_08_09_00

## Options
Compare offset pagination with a cursor based on a stable row identifier.

## Recommendation and limits
Benchmark both approaches on the same dataset. Neither approach alone
defines which rows belong in an export while the dataset is changing.
```

**When to use it:** Read the rules first. Consult a study only when research is requested or the user names it. Its timestamp must be later than the current workflow schema timestamp. Otherwise, recheck the workflows and refresh the study before relying on it. A research-only assignment writes only the scoped study and does not read or change the Unknowns Matrix.

## 4. Uncertainties — the Unknowns Matrix

An uncertainty is a specific unanswered question that could materially change an implementation or its verification. The **Unknowns Matrix** is the shared register of those questions, not a backlog of improvements.

### File structure

```text
nabu-hmp/unknowns/
├── _unknowns_matrix_rules.md    # Materiality, selection and closure rules
└── unknowns_matrix_list.md      # One section per stable UM identifier
```

**Excerpt — `unknowns_matrix_list.md`**

```markdown
## UM-export-snapshot: Which rows belong in a running export?

- **Status:** `open`
- **Classification:** `product_decision`
- **Priority:** `high`
- **Affected workflows:**
  - `report_export_flow`
- **Scope:** API export worker, `src/export-worker.js`
- **Exact unknown:** Should rows added after the export starts appear in its CSV?
- **Known evidence:** `nabu-hmp/workflows/report-export-flow.md` covers fixed datasets only.
- **Risk if unresolved:** Two implementations could produce different valid-looking reports.
- **Resolution condition:** The product owner documents the inclusion cutoff and an example.
- **Owner / decision authority:** Product owner
- **Revalidation trigger:** A change to export consistency requirements
- **Resolution link:** n/a
```

**Create or update?** During a material implementation or behavior change, match active entries by workflow, endpoint, provider or source path. Update a matching question rather than duplicating it. Open a new entry only for a material gap. Resolve it only when the stated condition is met and link the evidence. A passing fixed-dataset test cannot answer the product question above.

## 5. Reward and penalty system

Nabu uses **reward** and **penalty** to tell an agent how to use what it retrieves. A reward identifies behavior worth preserving. A penalty identifies a failure to guard against. These are instructions for reasoning and verification, not points awarded to an agent or signals used to train a model.

| Signal | Source | What the agent does |
| --- | --- | --- |
| **Reward** | Reviewed workflows and applicable approved examples, such as UI patterns | Identify the expected outcome and turn it into an acceptance check. |
| **Penalty** | Relevant indexed investigations, including verified failures, unsafe assumptions and rejected fixes | Identify the conditions that exposed the problem. Check whether the proposed approach repeats it and derive a regression check. |

Research and uncertainties carry neither signal by default. A recommendation is not an approved example, and an unanswered question is not a confirmed failure.

### How the files connect

The workflow registry declares the signals. The agent looks up the workflow first, then uses its stable ID to select investigations through `affected_workflows`. No separate reward or penalty files are needed.

**Excerpt — `_investigations_index.yaml`**

```yaml
investigations:
 export_last_page_missing:
  file: nabu-hmp/investigations/export-last-page-missing-2026-12-09.md
  title: Export omits the last partial page
  status: open
  affected_workflows: [report_export_flow]
```

### Applying both signals to one decision

For `report_export_flow`, the **reward** says every matching row must appear exactly once. The **penalty** explains why checking only full pages can miss a defect. With a page size of 100, compare the exported row IDs with the expected IDs for both 100 and 101 rows. A count alone could hide a missing row replaced by a duplicate.

If the workflow says 101 rows should be exported but the current run produces 100, report the discrepancy. Do not rewrite the expected outcome to match the defect. Once a correction is verified, mark the investigation `fixed` and keep its regression check. Future agents should test for recurrence without assuming the defect is still active.

### Regression testing policy

Before reporting a change complete, the agent must verify the intended result and check for unintended changes to existing behavior. Reviewed workflows define the behavior to protect. Investigations supply known failure scenarios.

- **Feature or behavior change:** create or update tests for the affected outcomes and run them alongside relevant existing tests.
- **Bug fix:** reproduce the failure with a new or existing test, confirm the failure before the fix when possible, then run it again after the fix and check related behavior.
- **Refactor or maintenance:** run affected suites to verify that behavior is preserved.
- **Investigation only:** identify gaps and document repeatable scenarios without changing code or tests unless authorized.
- **Research, documentation or read-only work:** do not run project regression tests by default. Respect explicit requests and permissions.

The workflow registry and investigation front matter use `regression_coverage` to identify the same project test where appropriate. The paths above illustrate a project with a real test suite. Use one project-relative file path, a nonempty list of paths or `n/a` if no automated test exists. The field is required on investigations and optional on existing workflow entries. `sync` preserves these references. Both `sync` and `check` reject missing referenced files but do not execute them.

The agent runs the project's test commands, records verification evidence in affected records and reports the command, scenarios and results. For missing or skipped tests, explain why, what remains at risk and how to verify it. Report manual evidence separately. Track material test gaps in the Unknowns Matrix during material changes. A required check that failed or could not run leaves verification incomplete.

## 6. Agent decision tree

**Route by the outcome the human requests, not by the verb alone.** “Investigate pagination options” asks for research. “Investigate why row 101 is missing” asks for a diagnosis. Neither request authorizes a code change.

### A. Select the assignment

```text
Receive the request. Identify the intended outcome and permitted changes.
│
├─ Explain or review current behavior only?
│  └─ Trace the workflow and evidence → answer without changing files.
│
├─ Explore options, feasibility or trade-offs?
│  └─ Research → create or refresh only the scoped study, verify it and return findings.
│
├─ Document an established process?
│  ├─ Same process already registered → update the workflow and registry.
│  ├─ Distinct, verified process → create the workflow and register it.
│  └─ Behavior not established → report the evidence gap; do not invent steps.
│
├─ Diagnose a reported discrepancy?
│  ├─ Confirmed red flag → update the matching investigation or create one.
│  └─ Insufficient evidence → report what was checked and what is missing.
│
├─ Implement a feature or fix a failure?
│  ├─ Newly implemented process → create the workflow and register its ID.
│  ├─ Changed process → update affected workflows, versions and registry.
│  └─ Restored existing contract → preserve the contract and verify the fix.
│
├─ Refactor, maintain infrastructure or change UI or tests?
│  └─ Check behavioral impact; apply the change rules or correct only stale references.
│
└─ Unclear whether a change is authorized?
   └─ Ask the human to clarify before making that change.
```

For a combined request, follow each authorized branch. “Diagnose and fix” includes both diagnosis and implementation. **Every branch includes its own completion steps in the same task**, without a second prompt. Reading a record alone never grants permission to change it. Respect explicit read-only limits and report any blocked obligations.

### B. Gather evidence before acting on the selected branch

1. **Reward first — what should hold?** Start with `workflow_schema.yaml`. Read matching workflows, including linked processes across workspaces, and identify the acceptance checks. If none matches, trace the process before deciding whether it needs a new ID.
2. **Penalty second — what could go wrong?** Read the investigation rules, then the index. Select relevant records by workflow ID, or by title and identifier if no workflow matches. Derive regression checks from applicable failure modes. No match means no recorded precedent, not proof of safety.
3. For material implementation or behavior changes only, read the matrix rules and select overlapping `open`, `blocked` or `under_review` entries. Apply the research rules separately when a study is requested or named.
4. Before changing or asserting product behavior, read the file mapped by `product_rules`. Check the applicable rules against the workflow, source, tests or observations. If they conflict, report the discrepancy and ask the responsible person for any decision needed. Do not silently change the rule to match the implementation.

### C. Complete each selected assignment

Identify the required outputs when planning the task. Before responding, write and verify each applicable output. A summary in chat does not replace a required file.

| Assignment | Required completion steps |
| --- | --- |
| Research | Write or refresh the scoped study with evidence, findings, limits and timestamp. Check freshness and return the path and conclusions. No matrix access or full CLI check for research alone. |
| Investigation | Record a confirmed failure, its evidence and current disposition. Synchronize the index and verify the linked workflow IDs, status and file. If unconfirmed, report the evidence gap. |
| Workflow documentation | Create or update the verified workflow, synchronize its registry entry and validate its actual ID. Preserve existing identity and advance versions for material changes. |
| Implementation or fix | Apply the steps for each affected workflow and investigation, verify expected and regression cases, and reconcile material uncertainties before validation. |
| Maintenance, UI, QA or tests | Verify impact, update stale references and report coverage. Apply behavior-change steps when appropriate. |
| Authorized policy change | Preserve the decision, owner, scope and review time. Report conflicts with observed behavior. |
| Explanation or read-only review | Return supported findings and limitations without modifying files. |

Report the result, written paths and IDs, checks and remaining questions. If a required step could not be completed, identify it rather than claiming success.

### D. Reconcile after a material change

Compare the result against both the expected outcome and the applicable regression cases. Report any checks that could not be run. The following decisions are independent; one assignment can affect several records.

```text
What did verification establish?
├─ New or materially changed process → create or version the workflow and sync its registry.
├─ Verified failure or correction → update the investigation and its index together.
├─ New material question → open a matrix entry with a resolution condition.
└─ Existing question → resolve with evidence, update, supersede, or explain why it stays open.
```

Finish applicable matrix decisions first. After workflow or registry edits, run `npx nabu sync`, review the registry diff, then run `npx nabu check --workflow <actual_id>` for each affected process. Both commands read the matrix, so neither applies to research-only work. Only `sync` writes the workflow registry. A setup check can pass with an empty registry; naming the workflow requires it to exist. Report what was verified, which records changed or why none applied, and what remains unresolved. Do not report full completion if required records or checks are missing. Structural validation cannot prove the documentation matches the implementation.


**Example:** Fixing the missing 101st row restores the documented behavior. A passing reproduction can close the investigation without changing the workflow's meaning. It does not settle which rows belong in an export during concurrent edits, so `UM-export-snapshot` stays open pending the product decision.
