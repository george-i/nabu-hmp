#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { check, sync } from '../lib/check.js';
import { initialize, mapPath } from '../lib/project.js';

const usage = `Nabu HMP
  nabu init [directory]     Initialize Nabu in <project-root>/nabu-hmp/ without overwriting files
  nabu example <directory>  Create a fictional project in a new or empty directory
  nabu sync [directory]     Update workflow registry metadata from Markdown documents
  nabu check [directory] [--workflow <id>]
                            Check mapped records and optionally require a workflow ID
  nabu --version            Print the package version`;

function main([command, ...args]) {
  if (!command || ['help', '--help', '-h'].includes(command)) return console.log(usage);
  if (command === '--version' || command === '-v') {
    return console.log(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version);
  }
  if (command === 'check') {
    const { positionals, values } = parseArgs({ args, allowPositionals: true, options: { workflow: { type: 'string' } } });
    if (positionals.length > 1 || values.workflow === '') throw new Error(usage);
    return console.log(check(resolve(positionals[0] ?? '.'), values.workflow));
  }
  const [directory] = args;
  if (!['init', 'example', 'sync'].includes(command) || args.length > 1 || directory?.startsWith('-') ||
      (command === 'example' && !directory)) throw new Error(usage);

  const root = resolve(directory ?? '.');
  if (command === 'sync') return console.log(sync(root));

  const { created, preserved } = initialize(root, command === 'example');
  console.log(`Nabu initialized in ${resolve(root, 'nabu-hmp')}: created ${created} files; preserved ${preserved.length}.`);
  if (preserved.length) console.log(`Unchanged: ${preserved.join(', ')}`);
  if (preserved.includes('AGENTS.md')) {
    console.log(`Ensure AGENTS.md directs agents to ${mapPath} and its mapped manual.`);
  }
  if (command === 'example') console.log(check(root));
  else console.log(`Review product_rules in ${mapPath}, then run npx nabu check from the project root.`);
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(`Nabu: ${error.message}`);
  process.exitCode = 1;
}
