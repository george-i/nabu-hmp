import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse, stringify } from 'yaml';

const cli = fileURLToPath(new URL('../bin/nabu-hmp.js', import.meta.url));

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'nabu hmp-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const path = name => join(root, name);
  const read = name => readFileSync(path(name), 'utf8');
  const write = (name, text) => writeFileSync(path(name), text);
  function run(command, exit = 0, ...args) {
    const result = spawnSync(process.execPath, [cli, command, root, ...args], { encoding: 'utf8', cwd: root });
    assert.equal(result.status, exit, result.stderr || result.stdout);
    return result.stdout + result.stderr;
  }
  return { root, path, read, write, run };
}

test('init uses blank indexes and re-running preserves edits', t => {
  const { root, run, read, write } = fixture(t);
  assert.match(run('init'), /Nabu initialized in .*nabu-hmp/);
  assert.deepEqual(readdirSync(root).sort(), ['AGENTS.md', 'nabu-hmp']);
  assert.match(run('check'), /0 workflows, 0 investigations, 0 uncertainties/);
  const map = parse(read('nabu-hmp/nabu_map.yaml'));
  const original = read(map.knowledge.workflows.index);
  assert.match(original, /workflow_schema_\d{4}(_\d{2}){4}/);
  assert.match(run('sync'), /Already synchronized/);
  write(map.product_rules, '# Local rules');
  assert.match(run('init'), /created 0 files/);
  assert.equal(read(map.product_rules), '# Local rules');
  assert.equal(read(map.knowledge.workflows.index), original);
});

test('init installs completion instructions for each assignment type', t => {
  const { run, read } = fixture(t);
  run('init');
  const map = parse(read('nabu-hmp/nabu_map.yaml'));
  const manual = read(map.manual);
  assert.match(read('AGENTS.md'), /For every assignment/);
  assert.match(read('AGENTS.md'), /regression testing policy/);
  assert.match(manual, /## 5\. Regression testing policy/);
  assert.match(manual, /Neither `npx nabu sync` nor `npx nabu check` executes project tests/);
  assert.match(read(map.knowledge.investigations.rules), /## Regression evidence/);
  const completion = manual.split('## 4. Required completion steps by assignment')[1];
  assert.ok(completion);
  for (const type of ['Research', 'Investigation', 'Workflow creation or update', 'Feature or behavior change',
    'Bug fix', 'Material uncertainty review', 'Refactoring, UI, QA, tests or maintenance',
    'Authorized policy change', 'Explanation, review or read-only work']) {
    assert.ok(completion.includes(`| ${type} |`), `Missing completion instructions: ${type}`);
  }
});

test('regression coverage accepts file paths and lists without executing them', t => {
  const { run, read, write } = fixture(t);
  run('example');
  const index = 'nabu-hmp/workflows/workflow_schema.yaml';
  const record = 'nabu-hmp/investigations/export-last-page-missing-2026-12-09.md';
  const registry = parse(read(index));
  const paths = ['first.test.js', 'second test.js'];
  for (const file of paths) write(file, 'throw new Error("Not a CLI command");');
  const entry = registry.workflows.report_export_flow;
  entry.regression_coverage = paths;
  entry.title = 'Stale title';
  write(index, stringify(registry));
  const original = read(record);
  write(record, original.replace('regression_coverage: n/a', 'regression_coverage: first.test.js'));
  run('sync');
  assert.deepEqual(parse(read(index)).workflows.report_export_flow.regression_coverage, paths);
  run('check');
  write(record, original.replace('regression_coverage: n/a', `regression_coverage: ${JSON.stringify(paths)}`));
  run('check');
});

for (const [location, coverage, expected] of [
  ['workflow', 'missing.test.js', /regression_coverage.*missing\.test\.js/],
  ['investigation', ['existing.test.js', 'missing.test.js'], /regression_coverage.*missing\.test\.js/],
  ['investigation', 'nabu-hmp/workflows', /regression_coverage.*workflows/],
  ['workflow', '../outside.test.js', /Invalid project path/],
  ['workflow', [], /regression_coverage/],
  ['investigation', ['n/a'], /regression_coverage/],
  ['investigation', null, /regression_coverage/]
]) {
  test(`invalid ${location} regression coverage ${JSON.stringify(coverage)} blocks check and sync`, t => {
    const { run, read, write } = fixture(t);
    run('example');
    write('existing.test.js', '// Fixture');
    const index = 'nabu-hmp/workflows/workflow_schema.yaml';
    const registry = parse(read(index));
    registry.workflows.report_export_flow.title = 'Stale title';
    if (location === 'workflow') registry.workflows.report_export_flow.regression_coverage = coverage;
    else {
      const file = 'nabu-hmp/investigations/export-last-page-missing-2026-12-09.md';
      write(file, read(file).replace('regression_coverage: n/a', `regression_coverage: ${JSON.stringify(coverage)}`));
    }
    write(index, stringify(registry));
    const before = read(index);
    for (const command of ['check', 'sync']) {
      assert.match(run(command, 1), expected);
      assert.equal(read(index), before);
    }
  });
}

test('a required workflow must have a matching document and index entry', t => {
  const { run, read, write } = fixture(t);
  run('init');
  const id = 'fixture_flow';
  const version = `${id}_2026_12_12_12_00`;
  const file = 'nabu-hmp/workflows/fixture-flow.md';
  const map = parse(read('nabu-hmp/nabu_map.yaml'));
  const index = map.knowledge.workflows.index;
  const registry = parse(read(index));
  assert.ok(run('check', 1, '--workflow', id).includes(`required workflow ${id} is not registered`));
  write(file, `---\nworkflow_name: ${id}\nversion: ${version}\n---\n# Test fixture\nProcess the input.\n`);
  assert.match(run('check', 1), /workflow document missing from/);
  assert.match(run('sync', 1), /Add fixture_flow with kind and steps/);
  registry.workflows[id] = { kind: 'workflow', workspace: 'test', steps: ['process_input'] };
  write(index, stringify(registry));
  assert.match(run('check', 1), /npx nabu sync/);
  run('sync');
  const synced = parse(read(index));
  assert.equal(synced.schema_version, 'workflow_schema_2026_12_12_12_00');
  assert.deepEqual(synced.workflows[id], { ...registry.workflows[id], version, file, title: 'Test fixture' });
  assert.ok(run('check', 0, '--workflow', id).includes(`Verified registry entry: ${id}`));
  assert.match(run('check', 1, '--workflow', 'other_flow'), /required workflow other_flow is not registered/);
});

test('sync follows the mapped index, preserves manual data and does not rewrite a clean file', t => {
  const { run, read, write, path } = fixture(t);
  run('example');
  const mapFile = 'nabu-hmp/nabu_map.yaml';
  const map = parse(read(mapFile));
  const index = 'custom/index.yaml';
  renameSync(path('nabu-hmp/workflows'), path('custom'));
  renameSync(path('custom/workflow_schema.yaml'), path(index));
  map.knowledge.workflows.index = index;
  write(mapFile, stringify(map));
  const registry = parse(read(index));
  registry.extension = { keep: true };
  const entry = registry.workflows.report_export_flow;
  entry.owner = 'team';
  entry.kind = 'custom';
  registry.workflows.second = { kind: 'workflow', steps: ['start'] };
  write(index, '# keep this note\r\n' + stringify(registry).replaceAll('\n', '\r\n'));
  const moved = 'custom/moved.md';
  renameSync(path('custom/report-export-flow.md'), path(moved));
  const markdown = read(moved).replace('2026_12_08_09_00', '2026_12_11_10_30\nworkspace: web').replace('# Report export', '# Updated title');
  write(moved, markdown);
  write('custom/second.md', '---\nworkflow_name: second\nversion: second_2026_12_09_09_00\n---\n# Second\n');
  const stale = read(index);
  assert.match(run('check', 1), /title mismatch/);
  assert.equal(read(index), stale);
  assert.match(run('sync'), /Updated custom\/index.yaml/);
  const result = read(index);
  assert.match(result, /# keep this note\r\n/);
  const updated = parse(result);
  assert.deepEqual(updated.extension, registry.extension);
  assert.equal(updated.schema_version, 'workflow_schema_2026_12_11_10_30');
  assert.equal(updated.workflows.second.workspace, 'project');
  assert.deepEqual(updated.workflows.report_export_flow, { ...entry, file: moved, title: 'Updated title', workspace: 'web', version: 'report_export_flow_2026_12_11_10_30' });
  assert.equal(read(moved), markdown);
  assert.match(run('sync'), /Already synchronized/);
  assert.equal(read(index), result);
  run('check');
});

for (const [reason, message] of [
  ['duplicate', /Duplicate workflow_name/], ['missing', /no matching workflow document/],
  ['steps', /steps list/], ['kind', /missing kind/], ['version', /invalid date/],
  ['heading', /top-level Markdown heading/], ['matrix', /unknown workflow/], ['incident', /mismatched status/]
]) {
  test(`sync does not write on ${reason} error`, t => {
    const { run, path, read, write } = fixture(t);
    run('example');
    const index = 'nabu-hmp/workflows/workflow_schema.yaml';
    const registry = parse(read(index));
    const entry = registry.workflows.report_export_flow;
    entry.title = 'Outdated';
    if (reason === 'kind') delete entry.kind;
    if (reason === 'steps') entry.steps = [];
    write(index, stringify(registry));
    const original = read(index);
    const file = entry.file;
    const matrix = 'nabu-hmp/unknowns/unknowns_matrix_list.md';
    const incidents = 'nabu-hmp/investigations/_investigations_index.yaml';
    if (reason === 'duplicate') write('nabu-hmp/workflows/copy.md', read(file));
    if (reason === 'missing') rmSync(path(file));
    if (reason === 'heading') write(file, read(file).replace('# Report export', '## Report export'));
    if (reason === 'version') write(file, read(file).replace('2026_12_08', '2026_02_31'));
    if (reason === 'matrix') write(matrix, read(matrix).replace('report_export_flow', 'unknown_flow'));
    if (reason === 'incident') write(incidents, read(incidents).replace('status: open', 'status: fixed'));
    assert.match(run('sync', 1), message);
    assert.equal(read(index), original);
  });
}

test('init leaves an existing documentation directory untouched', t => {
  const { run, path, read, write } = fixture(t);
  mkdirSync(path('_docs'));
  write('_docs/nabu_map.yaml', 'existing project file');
  run('init');
  run('check');
  assert.deepEqual(readdirSync(path('_docs')), ['nabu_map.yaml']);
  assert.equal(read('_docs/nabu_map.yaml'), 'existing project file');
});

test('existing agent instructions are never replaced and missing routing is actionable', t => {
  const { run, read, write } = fixture(t);
  write('AGENTS.md', '# Existing guidance');
  assert.match(run('init'), /Ensure AGENTS.md/);
  assert.equal(read('AGENTS.md'), '# Existing guidance');
  assert.match(run('check', 1), /AGENTS.md must reference/);
  write('AGENTS.md', read('AGENTS.md') + '\nRead nabu-hmp/nabu_map.yaml and the mapped manual.');
  run('check');
});

test('custom product rules can be mapped to an existing document', t => {
  const { run, path, read, write } = fixture(t);
  run('init');
  renameSync(path('nabu-hmp/product_rules.md'), path('local.md'));
  assert.match(run('check', 1), /product_rules.md/);
  write('nabu-hmp/nabu_map.yaml', read('nabu-hmp/nabu_map.yaml').replace('nabu-hmp/product_rules.md', 'local.md'));
  run('check');
});

test('example contains linked records and refuses to mix with a populated project', t => {
  const { run, read } = fixture(t);
  assert.match(run('example'), /1 workflows, 1 investigations, 1 uncertainties/);
  assert.match(read('nabu-hmp/research/export-pagination-2026-12-10.md'), /Research timestamp:/);
  assert.match(run('example', 1), /empty directory/);
  run('check');
});

test('invalid command creates no files', t => {
  const { run, root } = fixture(t);
  run('invalid', 1);
  assert.deepEqual(readdirSync(root), []);
});

for (const [file, before, after, error] of [
  ['nabu_map.yaml', 'nabu-hmp/product_rules.md', '../outside.md', /Invalid project path/],
  ['workflows/report-export-flow.md', '2026_12_08', '2026_12_09', /version mismatch/],
  ['investigations/_investigations_index.yaml', 'status: open', 'status: fixed', /mismatched status/],
  ['unknowns/unknowns_matrix_list.md', 'report_export_flow', 'missing_flow', /unknown workflow/],
  ['unknowns/unknowns_matrix_list.md', '`open`', '`resolved`', /resolution link/]
]) {
  test(`check rejects ${after} in ${file} without modifying it`, t => {
    const { run, read, write } = fixture(t);
    run('example');
    const name = `nabu-hmp/${file}`;
    const changed = read(name).replace(before, after);
    write(name, changed);
    assert.match(run('check', 1), error);
    assert.equal(read(name), changed);
  });
}
