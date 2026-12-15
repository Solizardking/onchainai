import test from 'node:test'
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { commitManifest } from '../src/lib/modelManifest.mjs'
import { createPassport } from '../src/lib/modelPassport.mjs'
import { createReviewRequest, verifyReviewRequest } from '../src/lib/reviewHandoff.mjs'

const bytes = s => new TextEncoder().encode(s)
const policy = bytes('synthetic policy bytes')
const commit = 'c'.repeat(40)
const make = async () => createPassport(await commitManifest({source:'huggingface',model:'owner/model',revision:'a'.repeat(40),artifact:'model.gguf',size:42,sha256:'b'.repeat(64),runtime:'runtime@v1'},webcrypto),[],null,webcrypto)

test('deterministic handoff and integrity-only result',async()=>{
  const p=await make(), e=await createReviewRequest(p,p.receipt.sha256,policy,commit,webcrypto)
  assert.deepEqual(e,await createReviewRequest(p,p.receipt.sha256,policy,commit,webcrypto))
  const result=await verifyReviewRequest(e,e.receipt.sha256,p.receipt.sha256,policy,webcrypto)
  assert.equal(result.requestMatches,true)
  assert.equal(result.policyMatches,true)
  assert.equal(result.verdict,'UNKNOWN')
  for(const key of ['authenticated','independentlyReviewed','certified','executionAuthorized']) assert.equal(result[key],false)
})
test('reject missing or wrong references and malformed claims',async()=>{
  const p=await make(), e=await createReviewRequest(p,p.receipt.sha256,policy,commit,webcrypto)
  await assert.rejects(createReviewRequest(p,null,policy,commit,webcrypto))
  await assert.rejects(createReviewRequest(p,'0'.repeat(64),policy,commit,webcrypto))
  await assert.rejects(createReviewRequest(p,p.receipt.sha256,policy,'main',webcrypto))
  await assert.rejects(verifyReviewRequest({...e,record:{...e.record,certified:true}},e.receipt.sha256,p.receipt.sha256,policy,webcrypto))
  assert.equal((await verifyReviewRequest(e,'0'.repeat(64),p.receipt.sha256,policy,webcrypto)).requestMatches,false)
})
test('policy mutation and declared revision mutation fail reference check',async()=>{
  const p=await make(), e=await createReviewRequest(p,p.receipt.sha256,policy,commit,webcrypto)
  const altered=await verifyReviewRequest(e,e.receipt.sha256,p.receipt.sha256,bytes('different'),webcrypto)
  assert.equal(altered.policyMatches,false);assert.equal(altered.requestMatches,false)
  const changed={...e,record:{...e.record,policy:{...e.record.policy,declaredSourceCommit:'d'.repeat(40)}}}
  assert.equal((await verifyReviewRequest(changed,e.receipt.sha256,p.receipt.sha256,policy,webcrypto)).requestMatches,false)
})
