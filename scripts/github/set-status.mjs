#!/usr/bin/env node
// Set the Project status of one or more issues.
// Usage: node scripts/github/set-status.mjs <status> <issue>... [--project 2] [--owner nahuelcostac]
// status: Backlog | Ready | "In progress" | "In review" | Done (case-insensitive)
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf(n); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const project = flag('--project', '2');
const owner = flag('--owner', 'nahuelcostac');
const [status, ...nums] = args;
if (!status || !nums.length) throw new Error('usage: set-status.mjs <status> <issue>...');
const gh = (a) => JSON.parse(execFileSync('gh', a, { encoding: 'utf8', maxBuffer: 5e7 }));
const field = gh(['project', 'field-list', project, '--owner', owner, '--format', 'json']).fields.find((f) => f.name === 'Status');
const option = field.options.find((o) => o.name.toLowerCase() === status.toLowerCase());
if (!option) throw new Error(`unknown status "${status}"; options: ${field.options.map((o) => o.name).join(', ')}`);
const projectId = gh(['project', 'view', project, '--owner', owner, '--format', 'json']).id;
const items = gh(['project', 'item-list', project, '--owner', owner, '--format', 'json', '--limit', '500']).items;
for (const n of nums.map(Number)) {
  const item = items.find((i) => i.content?.number === n);
  if (!item) { console.error(`#${n} not in project`); process.exitCode = 1; continue; }
  execFileSync('gh', ['project', 'item-edit', '--id', item.id, '--project-id', projectId, '--field-id', field.id, '--single-select-option-id', option.id]);
  console.log(`#${n} → ${option.name}`);
}
