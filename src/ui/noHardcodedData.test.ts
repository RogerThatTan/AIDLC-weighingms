import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const srcRoot = path.join(process.cwd(), 'src');

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (/\.(tsx|ts)$/.test(name) && !name.endsWith('.test.ts')) out.push(p);
  }
  return out;
}

describe('NFR-05 — no hard-coded scenario data in UI sources', () => {
  it('does not embed batch queue arrays or Yellow RGB magic band in components', () => {
    const files = walk(srcRoot);
    const offenders: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      if (/const\s+batches\s*=\s*\[/.test(text)) offenders.push(`${file}: batches array`);
      if (/93\.5\s*[–-]\s*94\.5/.test(text)) offenders.push(`${file}: hard-coded Yellow band`);
      if (/target:\s*94(?:\.0)?\s*,\s*[\s\S]{0,40}tolerance:\s*0\.5/.test(text)) {
        offenders.push(`${file}: hard-coded Yellow tolerance`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
