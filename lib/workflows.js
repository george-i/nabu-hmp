import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { posix } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { parse, parseDocument } from 'yaml';
import { projectPath } from './project.js';

const validId = /^[a-z][a-z0-9_]*$/;
const text = value => typeof value === 'string' && value.trim().length > 0;

export function checkVersion(value, id) {
  const stamp = String(value).slice(id.length + 1);
  if (!String(value).startsWith(`${id}_`) || !/^\d{4}(_\d{2}){4}$/.test(stamp)) {
    throw new Error(`${id}: invalid version ${value}`);
  }
  const [year, month, day, hour, minute] = stamp.split('_');
  const iso = `${year}-${month}-${day}T${hour}:${minute}:00.000Z`;
  if (!Number.isFinite(Date.parse(iso)) || new Date(iso).toISOString() !== iso) {
    throw new Error(`${id}: invalid date ${stamp}`);
  }
  return stamp;
}

function readWorkflow(root, file, indexed) {
  const source = readFileSync(projectPath(root, file), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const header = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(source);
  // Ignore ordinary notes sharing the registry directory, not malformed workflow records.
  if (!header) {
    if (!indexed && !/^---\n[\s\S]*?^workflow_name\s*:/m.test(source)) return;
    throw new Error(`${file}: missing YAML front matter`);
  }
  let data;
  try {
    data = parse(header[1]);
  } catch (error) {
    throw new Error(`${file}: ${error.message}`);
  }
  if (!indexed && !Object.hasOwn(data ?? {}, 'workflow_name')) return;
  const id = data?.workflow_name;
  if (!text(id) || !validId.test(id)) throw new Error(`${file}: invalid workflow_name`);
  const stamp = checkVersion(data.version, id);
  const title = /^#[ \t]+(.+)$/m.exec(source.slice(header[0].length))?.[1].trim();
  if (!title) throw new Error(`${file}: missing top-level Markdown heading`);
  return { id, stamp, title, file, version: data.version, workspace: data.workspace };
}

export function planWorkflows(root, index) {
  const target = projectPath(root, index);
  const original = readFileSync(target, 'utf8');
  const document = parseDocument(original);
  if (document.errors.length) throw new Error(`${index}: ${document.errors[0].message}`);
  const registry = document.toJS();
  const workflows = registry?.workflows;
  if (!workflows || typeof workflows !== 'object' || Array.isArray(workflows)) {
    throw new Error(`${index}: expected a workflows mapping`);
  }

  const folder = posix.dirname(index);
  const entries = readdirSync(folder === '.' ? root : projectPath(root, folder), { withFileTypes: true });
  const candidates = new Set(entries.filter(e => e.isFile() && e.name.endsWith('.md')).map(e => posix.join(folder, e.name)));
  const indexed = new Set();
  for (const [id, item] of Object.entries(workflows)) {
    if (!validId.test(id)) throw new Error(`Invalid workflow ID: ${id}`);
    if (!text(item?.kind)) throw new Error(`${id}: missing kind in ${index}`);
    if (!Array.isArray(item.steps) || !item.steps.length || !item.steps.every(text)) {
      throw new Error(`${id}: expected a nonempty steps list in ${index}`);
    }
    // Also support explicitly indexed documents outside the registry directory.
    if (item.file != null) {
      const path = projectPath(root, item.file);
      if (!item.file.endsWith('.md')) throw new Error(`${id}: expected a Markdown file`);
      indexed.add(item.file);
      if (existsSync(path)) candidates.add(item.file);
    }
  }

  const docs = new Map();
  let latest = '';
  for (const file of [...candidates].sort()) {
    const doc = readWorkflow(root, file, indexed.has(file));
    if (!doc) continue;
    if (docs.has(doc.id)) throw new Error(`Duplicate workflow_name ${doc.id}: ${docs.get(doc.id).file} and ${file}`);
    if (!Object.hasOwn(workflows, doc.id)) {
      throw new Error(`${file}: workflow document missing from ${index}. Add ${doc.id} with kind and steps first.`);
    }
    docs.set(doc.id, doc);
    if (doc.stamp > latest) latest = doc.stamp;
  }

  // Change only generated fields. Keep manual steps, extensions and YAML comments.
  const changes = [];
  for (const [id, item] of Object.entries(workflows)) {
    const doc = docs.get(id);
    if (!doc) throw new Error(`${index}: no matching workflow document for ${id}`);
    const workspace = doc.workspace ?? item.workspace ?? 'project';
    if (!text(workspace)) throw new Error(`${doc.file}: invalid workspace`);
    const derived = { version: doc.version, file: doc.file, title: doc.title, workspace };
    for (const [key, value] of Object.entries(derived)) {
      if (item[key] === value) continue;
      document.setIn(['workflows', id, key], value);
      item[key] = value;
      changes.push(`${id}: ${key} mismatch`);
    }
  }
  if (!latest) checkVersion(registry.schema_version, 'workflow_schema');
  else if (registry.schema_version !== `workflow_schema_${latest}`) {
    registry.schema_version = `workflow_schema_${latest}`;
    document.set('schema_version', registry.schema_version);
    changes.push('schema_version mismatch');
  }

  function commit() {
    if (!changes.length) return `Already synchronized: ${index}`;
    let output = document.toString({ lineWidth: 0 });
    if (original.includes('\r\n')) output = output.replace(/\r?\n/g, '\r\n');
    if (!isDeepStrictEqual(parse(output), registry)) throw new Error(`${index}: cannot safely serialize changes`);
    if (readFileSync(target, 'utf8') !== original) throw new Error(`${index} changed during sync; retry`);
    const temp = `${target}.${randomUUID()}.tmp`;
    try {
      writeFileSync(temp, output, { flag: 'wx', mode: statSync(target).mode });
      renameSync(temp, target);
    } finally {
      rmSync(temp, { force: true });
    }
    return `Updated ${index}: ${changes.length} metadata fields.`;
  }
  return { workflows, changes, commit };
}
