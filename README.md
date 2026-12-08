# Atlas ledger proofs

Daily, hash-chained fingerprints of the [Quantica Atlas](https://atlas.quanlab.ca) point-in-time ledger: every quantified supply-chain fact Atlas has stored (customer shares, sales amounts, revenue, cost of revenue, capex, exchange rates), each with the date its source became public and the moment Atlas recorded it.

This repository holds **hashes only, no data**. It exists so that anyone can check, independently of Atlas, that a fact Atlas shows was already in its ledger on a given day, and that past days have not been rewritten.

## How it works

- Every fact has an id: the first 32 hex characters of `sha256(JSON.stringify([key, value, unit, method, source, doc_id, published_at]))`, where `key` is `kind|company_id|supplier_id|customer_id|metric|denominator|period_start|period_end`.
- Each day Atlas takes a snapshot: `digest` = sha256 of all fact ids, sorted and joined with `\n`; `chain` = sha256(`prev_chain` + `|` + `day` + `|` + `digest`).
- `snapshots/YYYY-MM-DD.json` holds that day's digest, chain and the ids added since the previous day. Joining all the deltas up to a day rebuilds that day's full set of ids.
- A GitHub Action copies the new snapshot every day at 06:17 UTC from `https://atlas.quanlab.ca/ledger/proofs/`, refuses to overwrite a published day, verifies the whole chain, and commits. If Atlas ever reported a different hash for a past day, the Action fails in public.

## Verify it yourself

```
git clone https://github.com/Daviddd2007/atlas-ledger-proofs
cd atlas-ledger-proofs
node verify.mjs                 # recompute every digest and the chain
node verify.mjs <fact-id>       # first day a fact id appears
node verify.mjs fact.json       # compute the id of a fact Atlas showed you, then look it up
```

Node 18 or newer, no dependencies.

**On timestamps.** A git commit date is written by whoever makes the commit, so this repository's dates alone are not proof. The independent record is GitHub's own log of each push, which is public and archived by third parties such as [GH Archive](https://www.gharchive.org). Because every day's chain value depends on all earlier days, rewriting any past day would change every later hash and contradict those records.

---

## 中文说明

这个仓库每天自动保存 Atlas 时点数据账本的"指纹"（哈希值），**只有哈希，没有任何数据**。用途是让任何人都能不依赖 Atlas、独立核实两件事：Atlas 展示的某条数据，在某一天之前确实已经存在账本里；过去的记录没有被改写。

- 每条数据有一个 id，由它的内容算出来，内容改一个字 id 就不同。
- 每天的快照包含当天全部 id 的哈希，并且和前一天的哈希串成一条链。改动任何一天，之后每一天的哈希都会对不上。
- GitHub Action 每天 06:17（UTC）自动从 Atlas 抓取当天快照，先核对整条链再提交；如果 Atlas 对过去某天给出的哈希变了，Action 会公开报错。
- 核验方法见上方英文部分，运行 `node verify.mjs` 即可。
