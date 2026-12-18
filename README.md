# Nabu HMP

Nabu gives coding agents a project-specific operating manual and a map of workflows, past failures, research and open questions. It works with projects in any language. The CLI requires Node.js 20+ and npm.

## Quick start

### 1. Install and initialize Nabu

From your project root, run:

```sh
npm install nabu-hmp
npx nabu init
```

`npx nabu init` creates `nabu-hmp/` in the project root. Only the agent entry point lives outside that folder. Existing files are never overwritten.

```text
<project-root>/
├── AGENTS.md
└── nabu-hmp/
	├── nabu_map.yaml
	├── nabu_manual.md
	├── product_rules.md
	├── workflows/
	├── investigations/
	├── research/
	└── unknowns/
```

### 2. Connect your agent

**If you already have an `AGENTS.md`**, append this section to it. If `init` created `AGENTS.md`, skip this step.

```markdown
## Nabu HMP

For every nontrivial task, read `nabu-hmp/nabu_map.yaml` first, then read the
operating manual specified by its `manual` field. Resolve all mapped and
indexed paths relative to the directory containing this `AGENTS.md`.
Follow the manual's task routing, evidence and completion rules. If a
required reference is missing, report the gap rather than guessing.

For every assignment, complete the manual's applicable steps in the same
task without another prompt. Write required results, synchronize affected
records and indexes, verify the outputs and report their paths and any
unresolved work. Respect read-only and research-only limits. Do not
substitute a chat summary for a required file or claim completion if
required steps are blocked.

Follow the manual's regression testing policy. Before completing an
implementation, fix or refactor, create or update applicable tests and
run the affected project tests yourself. Record results and explain
missing or skipped coverage. Nabu's checks do not run project tests.

After workflow or registry edits and any required uncertainty review, run
`npx nabu sync` yourself from the project root, then run `npx nabu check`
as directed by the manual. Verify the results instead of asking the user
to run the commands. If execution is blocked, report the blocker and leave
the step incomplete. Skip both commands for research-only assignments.
Never run `sync` for read-only work.
```

If your agent uses a different instruction file, direct it to the project's `AGENTS.md`.

### 3. Verify the setup

```sh
npx nabu check
```

A new project should report zero workflows, investigations and uncertainties.

## How to operate with Nabu HMP

Give your AI agent a prompt in plain language. Describe the outcome you want and name the workflow if you know it. The examples below use a fictional project. You don't need special commands or a separate prompt to update the documentation.

### Assignment: change a workflow

> Update `registration_workflow`. Add a field labeled “Promo code” to the registration form. Save the referral code with the user's account so admins can use it to apply a lower management fee. Do not change the fee automatically.

The agent implements and tests the change, updates the workflow documentation, then synchronizes and checks the registry.

### Investigation: find out what went wrong

> Investigate why the registration flow did not send a welcome message. Report what you find before making any code changes.

The agent traces the failure and records confirmed findings in the investigation and its index. If it cannot confirm the cause, it explains what it checked and what evidence is missing.

### Research: evaluate a possible change

> Research whether we should switch our payment processor to Stripe. Compare costs, integration effort and migration risks with our current processor.

The agent saves a dated study with its findings, limitations and recommendation. It does not switch processors or change the documented workflow.

## What completes an assignment?

The agent follows the [operating manual](templates/nabu-hmp/nabu_manual.md) to identify all applicable deliverables, write them within the authorized scope, verify them and report the result. These steps belong to the original request. For combined assignments, the agent completes each applicable set of steps. The CLI checks structure; it does not run the agent or write its findings.

| Assignment | Expected documentation outcome |
| --- | --- |
| Research | Save the dated study, verify its freshness and return the path, findings and limits. Research alone writes only that study and never accesses the matrix. |
| Investigation | Preserve confirmed evidence, update the record and index together and check their agreement. If unconfirmed, report missing evidence. |
| Workflow creation or update | Write the verified process, synchronize its registry entry and validate the actual workflow ID. Documentation alone does not authorize code changes. |
| New process or material behavior change | Update the affected workflows, create or update regression tests, run affected suites and review matching uncertainties. |
| Bug fix | Reproduce the failure in a test, verify the correction and synchronize the investigation status. Preserve the failure history. |
| Refactor, UI, test or maintenance work | Run affected tests and report any behavioral differences. Correct stale references; version workflows only for material changes. |
| Authorized policy change | Record the decision and review its impact without assuming implementation. |
| Explanation, review or read-only task | Answer without writing files. |

### Regression testing

The agent uses the project's own test tools to check both the intended change and the behavior that must stay the same. For a bug fix, it verifies the original failure before the fix when possible, then runs the test again afterward. An investigation alone identifies missing coverage without authorizing code changes. Research-only tasks do not require project tests unless explicitly requested.

The agent reports what ran, what passed or failed, and why any checks were skipped. It links tests through `regression_coverage` in workflow registry entries and investigation front matter. Use a project-relative file path, a list of paths or `n/a` for no automated coverage. Existing workflow entries without this field remain valid.

**`sync` and `check` verify that referenced files exist. They do not execute tests or prove that tests passed.**

**Existing installations:** Merge the manual and investigation rules from `node_modules/nabu-hmp/templates/nabu-hmp/` into your mapped files and update the Nabu section of `AGENTS.md` above. Re-running `init` preserves existing files.

## Commands

| Command | Effect |
| --- | --- |
| `npx nabu init [project-root]` | Initialize Nabu in the specified project or the current directory. Pass the project root, not the `nabu-hmp/` subfolder. |
| `npx nabu example <directory>` | Generate and check the fictional sample. Refuses a nonempty destination. |
| `npx nabu sync [project-root]` | Synchronize generated fields in the mapped workflow registry. Does not edit Markdown. |
| `npx nabu check [project-root] [--workflow <id>]` | Validate mapped files and optionally require a specific registered workflow. Defaults to the current directory. Exits nonzero on the first error. |
| `npx nabu --help` / `--version` | Display usage or the installed version. |

The `nabu-hmp` executable remains an alias for `nabu`.

## How the agent synchronizes workflow documentation

**No routine user action is required.** After editing workflows or their registry and completing any required uncertainty review, the agent runs these commands from the project root and verifies the results before reporting completion:

```sh
npx nabu sync
npx nabu check
```

This is an agent instruction, not a background file watcher. The agent needs permission to execute commands and write the registry. If the environment blocks execution, the agent reports the incomplete step. No project-specific npm scripts are needed.

The agent writes the Markdown and maintains the registry's process IDs, `kind` and ordered `steps`. For a new workflow, the agent adds those fields first. `sync` finds Markdown records beside the mapped registry by `workflow_name`, plus documents explicitly referenced elsewhere by their project-relative `file` paths.

| Generated field | Source |
| --- | --- |
| `version` | Markdown front matter, using `<workflow_name>_YYYY_MM_DD_HH_mm` in UTC |
| `title` | First `#` heading after the front matter |
| `file` | Project-relative document path |
| `workspace` | Front matter, then the existing registry value, then `project` |
| `schema_version` | Latest workflow timestamp, or the initial timestamp if no workflows exist |

`sync` preserves custom fields and leaves a current registry untouched. It reports missing or duplicate records, incomplete manual fields and invalid references rather than inventing or deleting entries. Only the mapped workflow registry is written, after validation succeeds. Review its diff before committing. `check` uses the same comparison but never writes. Both commands read the Unknowns Matrix; skip both for research-only tasks.

## Customize your project

Replace the inactive example in `nabu-hmp/product_rules.md` with reviewed constraints, owners and checks. If you already have a rules file, set `product_rules` in `nabu-hmp/nabu_map.yaml` to its project-root-relative path instead. Use forward slashes.

## What agents read

| Location under `nabu-hmp/` | Purpose |
| --- | --- |
| `nabu_map.yaml` | Maps the manual, product rules, indexes, selection criteria and register. |
| `nabu_manual.md` | Routes assignments, sets write boundaries and describes completion checks. |
| `workflows/` | Reviewed processes provide **reward** references for acceptance checks. |
| `investigations/` | Indexed failure history provides **penalty** references for regression checks. |
| `research/` | Dated studies are used only when requested or named. |
| `unknowns/` | The Unknowns Matrix tracks material questions and the evidence required to close them. |

## Try the example

After installation, run `npx nabu example ../nabu-demo` with a new or empty destination. Open the demo's `AGENTS.md` and ask “Why is row 101 missing?” The fictional workflow and investigation show how the agent connects an expected outcome to a prior failure. The demo contains documentation, not a running export service.

