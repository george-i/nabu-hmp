# Nabu HMP

Use this directory as the project root. For nontrivial tasks, read `nabu-hmp/nabu_map.yaml`, then the file under `manual`. Resolve all mapped and indexed paths from this root. Follow the manual's task routing, evidence and completion rules. If a required reference is missing, report the gap rather than inventing its contents.

For every assignment, complete the manual's applicable steps in the same task without another prompt. Write required results, synchronize affected records and indexes, verify the outputs and report their paths and any unresolved work. Respect read-only and research-only limits. Do not substitute a chat summary for a required file or claim completion if required steps are blocked.

Follow the manual's regression testing policy. Before completing an implementation, fix or refactor, create or update applicable tests and run the affected project tests yourself. Record results and explain missing or skipped coverage. Nabu's documentation checks do not run project tests.

After workflow or registry edits and any required uncertainty review, run `npx nabu sync` yourself from the project root, then run `npx nabu check` as directed by the manual. Verify the results instead of asking the user to run the commands. If execution is blocked, report the blocker and leave the step incomplete. Skip both commands for research-only assignments. Never run `sync` for read-only work.

