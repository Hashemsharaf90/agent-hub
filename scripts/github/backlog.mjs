// Parse scripts/github/backlog/*.md into issue objects. No dependencies.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = join(dirname(fileURLToPath(import.meta.url)), 'backlog');

export function loadBacklog() {
  const issues = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.md')).sort()) {
    const text = readFileSync(join(dir, f), 'utf8');
    for (const chunk of text.split(/^===ISSUE /m).slice(1)) {
      const [head, ...rest] = chunk.split(/^---$/m);
      const lines = head.trim().split('\n');
      const num = Number(lines[0].trim());
      const meta = {};
      for (const l of lines.slice(1)) {
        const i = l.indexOf(':');
        meta[l.slice(0, i).trim()] = l.slice(i + 1).trim();
      }
      const list = (s) => (s ? s.split(',').map((x) => x.trim()).filter(Boolean) : []);
      issues.push({
        num,
        title: meta.title,
        labels: list(meta.labels),
        milestone: meta.milestone,
        deps: list(meta.deps).map(Number),
        body: rest.join('---').trim(),
      });
    }
  }
  issues.sort((a, b) => a.num - b.num);
  return issues;
}

export const wave = (i) => {
  const l = i.labels.find((x) => x.startsWith('wave:'));
  return l ? Number(l.slice(5)) : null;
};

// Validation when run directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const issues = loadBacklog();
  const byNum = new Map(issues.map((i) => [i.num, i]));
  const errors = [];
  issues.forEach((i, idx) => {
    if (i.num !== idx + 1) errors.push(`numbering gap at ${i.num}`);
    for (const d of i.deps) {
      if (!byNum.has(d)) errors.push(`#${i.num} depends on missing #${d}`);
      else if (wave(i) !== null && wave(byNum.get(d)) !== null && wave(byNum.get(d)) >= wave(i))
        errors.push(`#${i.num} (wave ${wave(i)}) depends on #${d} (wave ${wave(byNum.get(d))})`);
    }
    for (const s of ['Objetivo', 'Contexto', 'Alcance', 'Fuera de alcance', 'Dependencias', 'Interfaces y archivos relevantes', 'Requisitos de implementación', 'Criterios de aceptación', 'Requisitos de testing'])
      if (!i.body.includes(`## ${s}\n`)) errors.push(`#${i.num} missing section ${s}`);
    // deps in body must match metadata
    const m = i.body.match(/## Dependencias\n([\s\S]*?)\n## /);
    const bodyDeps = new Set([...(m?.[1] ?? '').matchAll(/Depende de:[^\n]*/g)].flatMap((x) => [...x[0].matchAll(/#(\d+)/g)].map((y) => Number(y[1]))));
    for (const d of i.deps) if (!bodyDeps.has(d)) errors.push(`#${i.num} body missing dep #${d}`);
  });
  // cycle check
  const seen = new Set(), stack = new Set();
  const visit = (n) => { if (stack.has(n)) errors.push(`cycle at #${n}`); if (seen.has(n)) return; seen.add(n); stack.add(n); byNum.get(n).deps.forEach(visit); stack.delete(n); };
  issues.forEach((i) => visit(i.num));
  console.log(`${issues.length} issues; ${errors.length} errors`);
  errors.forEach((e) => console.log(' -', e));
  const waves = {};
  issues.forEach((i) => { const w = wave(i) ?? 'ext'; (waves[w] ??= []).push(i.num); });
  console.log(waves);
  process.exit(errors.length ? 1 : 0);
}
