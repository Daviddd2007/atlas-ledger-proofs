// Run daily by GitHub Actions: copy new snapshots from Atlas, refuse to overwrite history, verify the whole chain.
import fs from 'node:fs';
import path from 'node:path';
import { DIR, loadSnapshots, verifyChain } from './lib.mjs';

const BASE = process.env.ATLAS_PROOFS || 'https://atlas.quanlab.ca/ledger/proofs/';
const get = async u => { const r = await fetch(u, { headers: { Accept: 'application/json', 'User-Agent': 'atlas-ledger-proofs (GitHub Actions)' } }); if (!r.ok) throw new Error(`${r.status} ${u}`); return r.json(); };

fs.mkdirSync(DIR, { recursive: true });
const have = new Map(loadSnapshots().map(s => [s.day, s]));
const index = await get(BASE + 'index.json');
let added = 0;
for (const s of index.snapshots) {
  const old = have.get(s.day);
  if (old) {
    if (old.digest !== s.digest || old.chain !== s.chain) { console.error(`History changed for ${s.day}: published ${old.chain}, Atlas now says ${s.chain}`); process.exit(1); }
    continue;
  }
  const full = await get(BASE + s.day + '.json');
  const keep = { day: full.day, fact_count: full.fact_count, added: full.added, digest: full.digest, prev_chain: full.prev_chain, chain: full.chain,
    created_at: full.created_at, added_ids: [...full.added_ids].sort() };
  fs.writeFileSync(path.join(DIR, s.day + '.json'), JSON.stringify(keep, null, 0) + '\n');
  added++;
}
const { problems, count, last } = verifyChain(loadSnapshots());
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
const rows = loadSnapshots().reverse().map(s => `| ${s.day} | ${s.fact_count.toLocaleString('en-US')} | ${s.added.toLocaleString('en-US')} | \`${s.chain}\` |`);
fs.writeFileSync('CHAIN.md', `# Chain\n\nLatest: **${last.day}**, ${count.toLocaleString('en-US')} facts, chain \`${last.chain}\`\n\n| Day | Facts | Added | Chain |\n|---|---:|---:|---|\n${rows.join('\n')}\n`);
console.log(`${added} new snapshot(s); chain verified through ${last.day} (${count} facts).`);
