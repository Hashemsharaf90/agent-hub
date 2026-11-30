#!/usr/bin/env node
// Creates the "Agent Hub" GitHub Project (v2) with Status/Priority/Complexity/Component/Wave fields
// and adds every issue of the repo with its field values. Requires `gh auth refresh -s project`.
// Usage: node scripts/github/setup-project.mjs <owner/repo> [--number N | --title "Agent Hub"]
//   --number N   use an existing project (e.g. one created in the web UI)
//   --title T    find a project by title, or create it if it doesn't exist (default "Agent Hub")
import { execFileSync } from 'node:child_process';
import { loadBacklog, wave } from './backlog.mjs';

const repo = process.argv[2];
const flag = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const number = flag('--number');
const title = flag('--title') ?? 'Agent Hub';
if (!repo) throw new Error('usage: setup-project.mjs <owner/repo> [--number N | --title T]');
const owner = repo.split('/')[0];
const gh = (args) => execFileSync('gh', args, { encoding: 'utf8' });
const ghJson = (args) => JSON.parse(gh(args));
const gql = (query, vars = {}) =>
  ghJson(['api', 'graphql', '-f', `query=${query}`, ...Object.entries(vars).flatMap(([k, v]) => ['-F', `${k}=${v}`])]);

// 1. project (reuse if it exists)
let project = number
  ? ghJson(['project', 'view', number, '--owner', owner, '--format', 'json'])
  : ghJson(['project', 'list', '--owner', owner, '--format', 'json', '--limit', '100']).projects.find((p) => p.title === title);
if (!project && number) throw new Error(`project ${number} not found for ${owner}`);
if (!project) {
  project = ghJson(['project', 'create', '--owner', owner, '--title', title, '--format', 'json']);
  console.log('project created', project.url);
}
try { gh(['project', 'link', String(project.number), '--owner', owner, '--repo', repo]); } catch { /* already linked */ }

// 2. fields
const STATUS = ['Backlog', 'Ready', 'In Progress', 'In Review', 'Done'];
const SELECTS = {
  Priority: ['P0', 'P1', 'P2'],
  Complexity: ['S', 'M', 'L'],
  Component: ['infra', 'contracts', 'core', 'config-io', 'testkit', 'adapter-claude-code', 'adapter-codex', 'adapters', 'server', 'web', 'docs'],
  Wave: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'ext'],
};
const fieldsOf = () => ghJson(['project', 'field-list', String(project.number), '--owner', owner, '--format', 'json']).fields;
let fields = fieldsOf();
const norm = (s) => s.toLowerCase();

// Reuse the template's "Size" field for complexity when it already offers S/M/L.
const size = fields.find((f) => f.name === 'Size');
const COMPLEXITY_FIELD = size && ['S', 'M', 'L'].every((o) => size.options?.some((x) => x.name === o)) ? 'Size' : 'Complexity';
if (COMPLEXITY_FIELD === 'Size') delete SELECTS.Complexity;

// Status is built in: replace its options only if they differ (case-insensitive) from ours.
const status = fields.find((f) => f.name === 'Status');
const haveStatus = (status?.options ?? []).map((o) => o.name);
if (STATUS.map(norm).join() !== haveStatus.map(norm).join()) {
  if (ghJson(['project', 'item-list', String(project.number), '--owner', owner, '--format', 'json']).totalCount > 0)
    throw new Error(`Status options differ (${haveStatus.join('|')}) and the project has items; refusing to replace them.`);
  const opts = STATUS.map((n) => `{name:${JSON.stringify(n)},color:GRAY,description:""}`).join(',');
  gql(`mutation{updateProjectV2Field(input:{fieldId:${JSON.stringify(status.id)},singleSelectOptions:[${opts}]}){projectV2Field{... on ProjectV2SingleSelectField{id}}}}`);
  console.log('status options set');
}
for (const [name, options] of Object.entries(SELECTS)) {
  if (fields.some((f) => f.name === name)) continue;
  gh(['project', 'field-create', String(project.number), '--owner', owner, '--name', name, '--data-type', 'SINGLE_SELECT', '--single-select-options', options.join(',')]);
  console.log('field +', name);
}
if (!fields.some((f) => f.name === 'Blocked by')) {
  gh(['project', 'field-create', String(project.number), '--owner', owner, '--name', 'Blocked by', '--data-type', 'TEXT']);
}
fields = fieldsOf();
const F = Object.fromEntries(fields.map((f) => [f.name, f]));
const opt = (field, name) => {
  const id = F[field].options.find((o) => norm(o.name) === norm(name))?.id;
  if (!id) throw new Error(`option "${name}" not found in field ${field}`);
  return id;
};

// 3. items
const backlog = new Map(loadBacklog().map((i) => [i.title, i]));
const issues = ghJson(['issue', 'list', '-R', repo, '--state', 'all', '--limit', '500', '--json', 'number,title,url,state,labels']);
const items = ghJson(['project', 'item-list', String(project.number), '--owner', owner, '--format', 'json', '--limit', '500']).items;
const projectId = ghJson(['project', 'view', String(project.number), '--owner', owner, '--format', 'json']).id;
const closed = new Set(issues.filter((i) => i.state === 'CLOSED').map((i) => i.number));

for (const issue of issues.sort((a, b) => a.number - b.number)) {
  let item = items.find((it) => it.content?.number === issue.number);
  if (!item) item = ghJson(['project', 'item-add', String(project.number), '--owner', owner, '--url', issue.url, '--format', 'json']);
  const b = backlog.get(issue.title);
  const labels = issue.labels.map((l) => l.name);
  const set = (field, value) => {
    if (!value || !F[field]) return;
    const args = ['project', 'item-edit', '--id', item.id, '--project-id', projectId, '--field-id', F[field].id];
    if (F[field].type === 'ProjectV2SingleSelectField') args.push('--single-select-option-id', opt(field, value));
    else args.push('--text', value);
    gh(args);
  };
  const deps = b?.deps ?? [];
  const status = closed.has(issue.number) ? 'Done'
    : labels.includes('claimed') || labels.includes('agent') ? 'In Progress'
    : deps.every((d) => closed.has(d)) && !labels.includes('type:tracking') && !labels.includes('type:extension') ? 'Ready' : 'Backlog';
  set('Status', status);
  set('Priority', labels.find((l) => l.startsWith('priority:'))?.slice(9));
  set(COMPLEXITY_FIELD, labels.find((l) => l.startsWith('complexity:'))?.slice(11));
  set('Component', labels.find((l) => l.startsWith('area:'))?.slice(5));
  set('Wave', b ? String(wave(b) ?? 'ext') : undefined);
  set('Blocked by', deps.length ? deps.map((d) => `#${d}`).join(', ') : undefined);
  console.log(`#${issue.number} → ${status}`);
}
console.log('project:', project.url);
