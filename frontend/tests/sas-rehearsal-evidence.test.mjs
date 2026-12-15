import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { DEVNET_GENESIS } from '../../scripts/lib/devnet-network.mjs'
import { PROGRAM } from '../../scripts/lib/sas-passport.mjs'
const root=new URL('../../evidence/sas-devnet/49628630506/',import.meta.url)
const bytes=readFileSync(new URL('receipt.json',root))
const m=JSON.parse(readFileSync(new URL('manifest.json',root),'utf8'))
const r=JSON.parse(bytes.toString('utf8'))
const sha=b=>createHash('sha256').update(b).digest('hex')
test('historical run receipt exact bytes and provenance are pinned',()=>{
  assert.equal(m.schema,'onchainai/sas-rehearsal-evidence/v1')
  assert.equal(m.scope,'historical-unsigned-synthetic-simulation')
  assert.equal(m.source.repository,'Solizardking/onchainai')
  assert.equal(m.source.commit,'37adbe2d06fd045c1253793a796b8a6f1665ffb0')
  assert.equal(m.source.tree,'d48d9cd206f939813e4e1c7608154cc95eb6606f')
  assert.equal(m.source.workflow,'.github/workflows/sas-devnet-rehearsal.yml')
  assert.equal(m.source.runId,49628630506)
  assert.equal(m.source.jobId,152843269620)
  assert.equal(m.source.jobConclusion,'success')
  assert.equal(m.source.runUrl,'https://github.com/Solizardking/onchainai/actions/runs/49628630506')
  assert.equal(m.receipt.path,'receipt.json')
  assert.equal(bytes.length,1292)
  assert.equal(bytes.length,m.receipt.bytes)
  assert.equal(sha(bytes),'c3ac88f5ee28bd48cb3d0e88139355267bf7288d39a9fa8af8745ee1af6540a6')
  assert.equal(sha(bytes),m.receipt.sha256)
  const changed=Buffer.from(bytes);changed[0]^=1
  assert.notEqual(sha(changed),m.receipt.sha256)
})
test('simulation status, network, synthetic commitments and costs remain consistent',()=>{
  assert.equal(r.cluster,'devnet');assert.equal(r.genesisHash,DEVNET_GENESIS)
  assert.equal(r.program,PROGRAM);assert.equal(r.scope,'synthetic-rehearsal-only')
  assert.equal(r.status,'SIMULATED_COMMITMENT_MATCH');assert.equal(r.simulationError,null)
  assert.equal(r.observation.status,'COMMITMENT_MATCH')
  assert.equal(r.observation.scope,'read-only-commitment-observation')
  assert.equal(r.observation.expiry,String(r.expiry))
  assert.equal(r.passportSha256,sha('onchainai/synthetic-rehearsal/passport/v1'))
  assert.equal(r.requestSha256,sha('onchainai/synthetic-rehearsal/request/v1:'+r.issuer))
  assert.equal(new Set(r.accounts).size,3);assert.equal(r.accounts.length,3)
  assert.deepEqual(r.accountBytes,{credential:91,schema:161,attestation:245})
  assert.equal(r.transactionBytes,623);assert.equal(r.unitsConsumed,19533);assert.equal(r.slot,533448487)
  assert.ok(r.rentLamports.every(n=>Number.isSafeInteger(n)&&n>=0))
  assert.equal(r.rentLamports.length,3);assert.equal(r.feeLamports,5000)
  assert.equal(r.estimatedLamports,r.rentLamports.reduce((sum,n)=>sum+n,r.feeLamports))
  assert.equal(r.estimatedLamports,2273575)
  assert.ok(r.payerLamports>=r.estimatedLamports)
})
test('archived evidence does not elevate simulation to authorization',()=>{
  assert.equal(m.claims.simulationOnly,true)
  for(const k of ['independentlyReviewed','sourceAuthorAuthenticated','certified','executionAuthorized','actualOnchainCreation','signed','broadcast']) assert.equal(m.claims[k],false)
  for(const k of ['signed','broadcast','certified','executionAuthorized']) assert.equal(r[k],false)
  for(const k of ['certified','executionAuthorized']) assert.equal(r.observation[k],false)
})
