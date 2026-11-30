#!/usr/bin/env node
// Creates labels, milestones and issues from scripts/github/backlog/*.md, then links
// dependencies with GitHub's native "blocked by" relationships. Idempotent (matches by title).
// Usage: node scripts/github/create-issues.mjs <owner/repo> [--dry-run]
import { execFileSync } from 'node:child_process';
import { loadBacklog } from './backlog.mjs';

const repo = process.argv[2];
const dry = process.argv.includes('--dry-run');
if (!repo) throw new Error('usage: create-issues.mjs <owner/repo> [--dry-run]');

const gh = (args, input) =>
  dry && !args.includes('GET') && args[0] !== 'issue' && args[1] !== 'list'
    ? (console.log('[dry]', args.join(' ')), '')
    : execFileSync('gh', args, { encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe'] });
const api = (path, method = 'GET', body) =>
  JSON.parse(gh(['api', '-X', method, path, ...(body ? ['--input', '-'] : [])], body ? JSON.stringify(body) : undefined) || 'null');

const LABEL_COLORS = {
  'type:feature': '1D76DB', 'type:chore': 'C5DEF5', 'type:test': 'BFD4F2', 'type:docs': '0075CA',
  'type:spike': 'FBCA04', 'type:extension': 'D4C5F9', 'type:tracking': '5319E7', 'type:contract-change': 'B60205',
  'priority:P0': 'B60205', 'priority:P1': 'D93F0B', 'priority:P2': 'FBCA04',
  'complexity:S': 'C2E0C6', 'complexity:M': '7BC98A', 'complexity:L': '2DA44E',
  'good first issue': '7057FF', 'reserved:human': 'F9D0C4', claimed: '000000', agent: '5319E7',
  'needs-triage': 'D876E3', 'status:ready': '0E8A16', blocked: 'B60205',
};
const LABEL_DESC = {
  'reserved:human': 'Reservada para desarrolladores humanos (no delegar a subagentes sin autorización)',
  claimed: 'Reclamada por un subagente (ver comentario 🔒 Claim)',
  agent: 'Implementada por un subagente de IA',
  'status:ready': 'Dependencias satisfechas y libre (espejo del estado Ready del Project)',
  'needs-triage': 'Pendiente de clasificar por el orquestador',
  'type:contract-change': 'Cambio en interfaces compartidas (docs/INTERFACES.md / packages/contracts)',
};
const color = (l) => LABEL_COLORS[l] ?? (l.startsWith('area:') ? '0E8A16' : l.startsWith('wave:') ? 'EDEDED' : 'CCCCCC');

const MILESTONES = {
  'M0 · Fundaciones': 'Andamiaje, contratos, motor de planes, edición de configuración',
  'M1 · Core y adaptadores': 'Adaptadores Claude Code/Codex y servicios del core',
  'M2 · API': 'Servidor HTTP local',
  'M3 · Interfaz': 'SPA React',
  'M4 · Integración': 'Integración, E2E, documentación y release del MVP',
  Extensiones: 'Fuera del MVP',
};

const backlog = loadBacklog();

// 1. labels
const existingLabels = new Set(JSON.parse(gh(['label', 'list', '-R', repo, '--limit', '200', '--json', 'name'])).map((l) => l.name));
const wanted = new Set([...Object.keys(LABEL_COLORS), ...backlog.flatMap((i) => i.labels)]);
for (const l of wanted) {
  if (existingLabels.has(l)) continue;
  gh(['label', 'create', l, '-R', repo, '--color', color(l), ...(LABEL_DESC[l] ? ['--description', LABEL_DESC[l]] : [])]);
  console.log('label +', l);
}

// 2. milestones
const existingMs = new Map(api(`repos/${repo}/milestones?state=all&per_page=100`)?.map((m) => [m.title, m.number]) ?? []);
for (const [title, description] of Object.entries(MILESTONES)) {
  if (existingMs.has(title)) continue;
  const m = api(`repos/${repo}/milestones`, 'POST', { title, description });
  existingMs.set(title, m?.number);
  console.log('milestone +', title);
}

// 3. issues (in order so that GitHub numbers match backlog numbers on a fresh repo)
const existing = new Map(
  JSON.parse(gh(['issue', 'list', '-R', repo, '--state', 'all', '--limit', '500', '--json', 'number,title'])).map((i) => [i.title, i.number]),
);
const numberOf = new Map();
for (const issue of backlog) {
  let n = existing.get(issue.title);
  if (!n) {
    const labels = [...issue.labels, ...(issue.deps.length === 0 && !issue.labels.includes('type:tracking') && !issue.labels.includes('type:extension') ? ['status:ready'] : [])];
    const created = api(`repos/${repo}/issues`, 'POST', { title: issue.title, body: issue.body, labels, milestone: existingMs.get(issue.milestone) });
    n = created?.number;
    console.log(`issue #${n} ← backlog ${issue.num}: ${issue.title}`);
  }
  numberOf.set(issue.num, n);
  if (!dry && n !== issue.num) console.warn(`⚠️  numbering mismatch: backlog ${issue.num} → GitHub #${n}. Body references (#N) may be wrong.`);
}

// 4. native dependencies ("blocked by")
if (!dry) {
  const idOf = new Map();
  for (const [, n] of numberOf) idOf.set(n, api(`repos/${repo}/issues/${n}`).id);
  for (const issue of backlog) {
    const n = numberOf.get(issue.num);
    let current = [];
    try { current = api(`repos/${repo}/issues/${n}/dependencies/blocked_by`).map((x) => x.number); } catch { /* API unavailable */ }
    for (const d of issue.deps) {
      const dn = numberOf.get(d);
      if (current.includes(dn)) continue;
      try {
        api(`repos/${repo}/issues/${n}/dependencies/blocked_by`, 'POST', { issue_id: idOf.get(dn) });
        console.log(`#${n} blocked by #${dn}`);
      } catch (e) {
        console.warn(`could not link #${n} blocked by #${dn}: ${String(e.stderr || e.message).split('\n')[0]}`);
      }
    }
  }
}
console.log('done');
