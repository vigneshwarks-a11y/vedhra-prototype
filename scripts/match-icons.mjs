// Dev tool: match Figma-exported icon SVGs to Hugeicons exports by path geometry.
// Usage: node scripts/match-icons.mjs <dir-of-svgs>
// Figma exports are scaled from the 24px grid; this rescales and compares path numbers.
import fs from 'node:fs';
import path from 'node:path';
import * as lib from '@hugeicons/core-free-icons';

const dir = process.argv[2];
const nums = (s) => (s.match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).map(Number);
const libSigs = Object.entries(lib)
  .filter(([k, v]) => k.endsWith('Icon') && Array.isArray(v))
  .map(([k, v]) => [k, v.filter((e) => e[1]?.d).map((e) => nums(e[1].d)).flat()]);

for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.svg'))) {
  const t = fs.readFileSync(path.join(dir, f), 'utf8');
  const w = Number(t.match(/viewBox="0 0 ([\d.]+)/)[1]);
  const ds = [...t.matchAll(/ d="([^"]+)"/g)].map((m) => nums(m[1])).flat().map((n) => (n * 24) / w);
  const best = [];
  for (const [k, sig] of libSigs) {
    if (!sig.length) continue;
    const n = Math.min(12, ds.length, sig.length);
    let e = 0;
    for (let i = 0; i < n; i++) e += Math.abs(ds[i] - sig[i]);
    best.push([e / n + (sig.length !== ds.length ? 0.5 : 0), k]);
  }
  best.sort((a, b) => a[0] - b[0]);
  console.log(f.padEnd(24), best.slice(0, 3).map(([e, k]) => `${k}(${e.toFixed(3)})`).join('  '));
}
