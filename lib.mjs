// Shared by publish.mjs and verify.mjs. Node 18+, no dependencies.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const DIR = path.join(path.dirname(new URL(import.meta.url).pathname), 'snapshots');
export const sha256 = s => crypto.createHash('sha256').update(s).digest('hex');

// How Atlas derives a fact's id from its content (see README).
export const factKey = f => [f.kind, f.company_id || '', f.supplier_id || '', f.customer_id || '', f.metric, f.denominator || '',
  f.period_start || '', f.period_end || ''].join('|');
export const factId = f => sha256(JSON.stringify([factKey(f), f.value ?? null, f.unit || null, f.method, f.source, f.doc_id || null, f.published_at])).slice(0, 32);

export function loadSnapshots() {
  if (!fs.existsSync(DIR)) return [];
  return fs.readdirSync(DIR).filter(n => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort().map(n => JSON.parse(fs.readFileSync(path.join(DIR, n), 'utf8')));
}

// Rebuild every day's full id set from the published deltas and recompute digest and chain.
export function verifyChain(snaps) {
  const ids = new Set(), problems = [], firstSeen = new Map();
  let prevChain = '';
  for (const s of snaps) {
    for (const id of s.added_ids) { if (!ids.has(id)) firstSeen.set(id, s.day); ids.add(id); }
    const digest = sha256([...ids].sort().join('\n'));
    const chain = sha256(prevChain + '|' + s.day + '|' + digest);
    if (ids.size !== s.fact_count) problems.push(`${s.day}: ${ids.size} ids rebuilt, snapshot says ${s.fact_count}`);
    if (digest !== s.digest) problems.push(`${s.day}: digest mismatch`);
    if ((s.prev_chain || '') !== prevChain) problems.push(`${s.day}: prev_chain does not match the previous day`);
    if (chain !== s.chain) problems.push(`${s.day}: chain mismatch`);
    prevChain = s.chain;
  }
  return { problems, firstSeen, count: ids.size, last: snaps.at(-1) };
}
