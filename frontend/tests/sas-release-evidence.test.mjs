import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { DEVNET_GENESIS } from '../../scripts/lib/devnet-network.mjs'
test('recorded devnet log retains simulation-only semantics and cost arithmetic',async()=>{
  const e=JSON.parse(await readFile(new URL('../../evidence/sas/devnet-49628630506.json',import.meta.url),'utf8'))
  assert.equal(e.source.commit,'37adbe2d06fd045c1253793a796b8a6f1665ffb0')
  assert.equal(e.source.runId,49628630506)
  const r=e.result
  assert.equal(r.genesisHash,DEVNET_GENESIS)
  assert.equal(r.scope,'synthetic-rehearsal-only')
  assert.equal(r.status,'SIMULATED_COMMITMENT_MATCH')
  assert.equal(r.observation.status,'COMMITMENT_MATCH')
  assert.equal(r.simulationError,null)
  assert.equal(r.accounts.length,3)
  assert.equal(r.rentLamports.reduce((a,b)=>a+b,r.feeLamports),r.estimatedLamports)
  for(const k of ['signed','broadcast','certified','executionAuthorized'])assert.equal(r[k],false)
  assert.equal(Object.hasOwn(r,'payerLamports'),false)
})
