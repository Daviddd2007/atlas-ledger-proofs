// Verify the chain, and optionally when a fact first appeared.
//   node verify.mjs                     check every day's digest and chain
//   node verify.mjs <fact-id>           first day this id appears
//   node verify.mjs fact.json           compute the id of a fact from Atlas's API (/api/v1/ledger/...) and look it up
import fs from 'node:fs';
import { loadSnapshots, verifyChain, factId } from './lib.mjs';

const snaps = loadSnapshots();
const { problems, firstSeen, count, last } = verifyChain(snaps);
if (problems.length) { console.log('FAILED\n' + problems.join('\n')); process.exit(1); }
console.log(`OK: ${snaps.length} daily snapshots, ${count} facts, latest ${last?.day}, chain ${last?.chain}`);
const arg = process.argv[2];
if (arg) {
  const id = /^[0-9a-f]{32}$/.test(arg) ? arg : factId(JSON.parse(fs.readFileSync(arg, 'utf8')));
  console.log(firstSeen.has(id) ? `Fact ${id} was in the ledger by ${firstSeen.get(id)}.` : `Fact ${id} is not in any published snapshot.`);
}
