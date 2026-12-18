import { readFileSync, statSync } from 'node:fs';
import { parse } from 'yaml';
import { mapPath, projectPath } from './project.js';
import { checkVersion, planWorkflows } from './workflows.js';

const active = ['open', 'blocked', 'under_review'];
const closed = ['resolved', 'superseded', 'accepted_risk'];
const incidentStates = ['open', 'fixed', 'partially_fixed', 'superseded', 'accepted_risk'];

function requireValue(condition, message) {
  if (!condition) throw new Error(message);
}

function mapping(value, label) {
  requireValue(value && typeof value === 'object' && !Array.isArray(value), `${label}: expected a mapping`);
  return value;
}

function fields(record, names, label) {
  for (const name of names) {
    requireValue(typeof record[name] === 'string' && record[name].trim(), `${label}: missing ${name}`);
  }
}

function workflowRefs(refs, workflows, label) {
  requireValue(Array.isArray(refs) && refs.length, `${label}: missing affected workflows`);
  for (const id of refs) requireValue(Object.hasOwn(workflows, id), `${label}: unknown workflow ${id}`);
  return [...refs].sort().join(',');
}

function checkRegressionCoverage(root, coverage, id) {
  if (coverage === 'n/a') return;
  const files = Array.isArray(coverage) ? coverage : [coverage];
  const label = `${id}: regression_coverage`;
  requireValue(files.length, `${label} cannot be an empty list`);
  for (const file of files) {
    requireValue(typeof file === 'string' && file.trim() && file !== 'n/a',
      `${label} must be a file path, a list of file paths or the scalar n/a`);
    const path = projectPath(root, file);
    requireValue(statSync(path, { throwIfNoEntry: false })?.isFile(), `${label} must reference an existing file: ${file}`);
  }
}

function checkMatrix(text, workflows) {
  const seen = new Set();
  for (const section of text.split(/^## /m).slice(1)) {
    const id = /^(UM-[A-Za-z0-9-]+):[ \t]+\S/.exec(section)?.[1];
    requireValue(id && !seen.has(id), `Invalid or duplicate matrix heading: ${section.split('\n')[0]}`);
    seen.add(id);
    const values = {};
    for (const [, key, value] of section.matchAll(/^- \*\*([^:]+):\*\*[ \t]+(.+)$/gm)) {
      values[key] = value.replaceAll('`', '').trim();
    }
    fields(values, ['Status', 'Classification', 'Priority', 'Scope', 'Exact unknown', 'Known evidence',
      'Risk if unresolved', 'Resolution condition', 'Owner / decision authority', 'Revalidation trigger', 'Resolution link'], id);
    const list = /^- \*\*Affected workflows:\*\*[ \t]*\n((?:[ \t]+- .+(?:\n|$))+)/m.exec(section)?.[1] ?? '';
    const refs = list.split('\n').filter(Boolean).map(line => line.trim().slice(2).replaceAll('`', '').trim());
    workflowRefs(refs, workflows, id);
    requireValue([...active, ...closed].includes(values.Status), `${id}: invalid status`);
    if (closed.includes(values.Status)) {
      requireValue(values['Resolution link'].toLowerCase() !== 'n/a', `${id}: closed entry requires a resolution link`);
    }
  }
  return seen.size;
}

function validateProject(root, requiredWorkflow) {
  function read(name) {
    return readFileSync(projectPath(root, name), 'utf8').replace(/\r\n/g, '\n');
  }
  function yaml(name, frontMatter = false) {
    const text = read(name);
    const data = frontMatter ? /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(text)?.[1] : text;
    requireValue(data, `${name}: missing YAML${frontMatter ? ' front matter' : ''}`);
    try {
      return mapping(parse(data), name);
    } catch (error) {
      throw new Error(`${name}: ${error.message}`);
    }
  }

  requireValue(read('AGENTS.md').includes(mapPath), `AGENTS.md must reference ${mapPath}`);
  const map = yaml(mapPath);
  requireValue(map.map_version === 1, 'Unsupported map_version');
  const knowledge = mapping(map.knowledge, 'knowledge');
  for (const key of ['workflows', 'investigations', 'research', 'uncertainties']) {
    fields(mapping(knowledge[key], key), ['when'], key);
  }
  const { workflows, investigations, research, uncertainties } = knowledge;
  requireValue(workflows.signal === 'reward' && investigations.signal === 'penalty', 'Invalid reward/penalty mapping');
  for (const path of [map.manual, map.product_rules, investigations.rules, research.rules, uncertainties.rules]) {
    requireValue(read(path).trim(), `Empty file: ${path}`);
  }
  requireValue(statSync(projectPath(root, research.directory)).isDirectory(), 'Missing research directory');

  const plan = planWorkflows(root, workflows.index);
  const processes = plan.workflows;
  for (const [id, workflow] of Object.entries(processes)) {
    if (Object.hasOwn(workflow, 'regression_coverage')) checkRegressionCoverage(root, workflow.regression_coverage, id);
  }
  if (requiredWorkflow !== undefined) {
    requireValue(Object.hasOwn(processes, requiredWorkflow), `${workflows.index}: required workflow ${requiredWorkflow} is not registered`);
  }

  const index = yaml(investigations.index);
  checkVersion(index.schema_version, 'investigations_index');
  const incidents = mapping(index.investigations, investigations.index);
  for (const [id, item] of Object.entries(incidents)) {
    fields(mapping(item, id), ['file', 'title', 'status'], id);
    const doc = yaml(item.file, true);
    fields(doc, ['current_behavior_verified_at', 'superseded_by', 'revalidation_required'], id);
    checkRegressionCoverage(root, doc.regression_coverage, id);
    requireValue(doc.current_behavior_verified_at.endsWith('Z') && Number.isFinite(Date.parse(doc.current_behavior_verified_at)), `${id}: invalid verification time`);
    requireValue(incidentStates.includes(item.status) && item.status === doc.status, `${id}: invalid or mismatched status`);
    requireValue(workflowRefs(item.affected_workflows, processes, id) === workflowRefs(doc.affected_workflows, processes, item.file), `${id}: affected workflows mismatch`);
  }
  const questions = checkMatrix(read(uncertainties.register), processes);
  const counts = `Checked ${Object.keys(processes).length} workflows, ${Object.keys(incidents).length} investigations, ${questions} uncertainties.`;
  return { plan, counts };
}

export function check(root, requiredWorkflow) {
  const { plan, counts } = validateProject(root, requiredWorkflow);
  if (plan.changes.length) {
    throw new Error(`${plan.changes.join('; ')}. Run npx nabu sync from the project root.`);
  }
  return requiredWorkflow ? `${counts} Verified registry entry: ${requiredWorkflow}.` : counts;
}

export function sync(root) {
  const { plan, counts } = validateProject(root);
  return `${plan.commit()}\n${counts}`;
}

