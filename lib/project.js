import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const mapPath = 'nabu-hmp/nabu_map.yaml';

// Mapped paths always use project-relative forward slashes, including on Windows.
export function projectPath(root, name) {
  if (typeof name !== 'string' || !name || /[:\\]/.test(name)) {
    throw new Error(`Expected a project-relative path, got ${name}`);
  }
  let target = root;
  for (const part of name.replace(/\/$/, '').split('/')) {
    if (!part || part === '.' || part === '..') throw new Error(`Invalid project path: ${name}`);
    target = join(target, part);
    if (lstatSync(target, { throwIfNoEntry: false })?.isSymbolicLink()) {
      throw new Error(`Refusing to follow a symbolic link: ${target}`);
    }
  }
  return target;
}

function collect(folder, files, prefix = '') {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const name = prefix + entry.name;
    const source = join(folder, entry.name);
    if (entry.isDirectory()) collect(source, files, `${name}/`);
    else if (entry.isFile()) files.set(name, source);
  }
}

export function initialize(root, example = false) {
  mkdirSync(root, { recursive: true });
  if (example && readdirSync(root).length) throw new Error('The example requires an empty directory.');

  const files = new Map();
  collect(fileURLToPath(new URL('../templates/', import.meta.url)), files);
  if (example) collect(fileURLToPath(new URL('../example/', import.meta.url)), files);

  const stamp = new Date().toISOString().slice(0, 16).replace(/[-T:]/g, '_');
  const plan = [];
  const preserved = [];
  for (const [name, source] of files) {
    const target = projectPath(root, name);
    const existing = lstatSync(target, { throwIfNoEntry: false });
    if (existing) {
      if (!existing.isFile()) throw new Error(`Expected a file: ${target}`);
      preserved.push(name);
    } else {
      plan.push([target, readFileSync(source, 'utf8').replaceAll('{{UTC_MINUTE}}', stamp)]);
    }
  }
  for (const [target, content] of plan) {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content, { flag: 'wx' });
  }
  return { created: plan.length, preserved };
}
