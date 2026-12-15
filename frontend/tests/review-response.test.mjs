import test from 'node:test'
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { commitManifest } from '../src/lib/modelManifest.mjs'
import { createPassport } from '../src/lib/modelPassport.mjs'
import { createReviewRequest } from '../src/lib/reviewHandoff.mjs'
import { canonicalResponse,verifyReviewerResponse } from '../src/lib/reviewResponse.mjs'

const policy = new TextEncoder().encode('synthetic policy')
const now = 100000
const hex = b => Buffer.from(b).toString('hex')
async function fixture() {
  const m=await commitManifest({source:'huggingface',model:'owner/model',revision:'a'.repeat(40),artifact:'model.gguf',size:42,sha256:'b'.repeat(64),runtime:'runtime@v1'},webcrypto)
  const p=await createPassport(m,[],null,webcrypto)
  const q=await createReviewRequest(p,p.receipt.sha256,policy,'c'.repeat(40),webcrypto)
  const keys=await webcrypto.subtle.generateKey('Ed25519',true,['sign','verify'])
  const trust={role:'AXIOM',publicKey:hex(await webcrypto.subtle.exportKey('raw',keys.publicKey))}
  const references={requestSha256:q.receipt.sha256,passportSha256:p.receipt.sha256}
  const record={schema:'onchainai/reviewer-response/v1',role:'AXIOM',...references,
    policySha256:q.record.policy.source.sha256,verdict:'PASS',issuedAt:now-1,expiresAt:now+60}
  // Ephemeral synthetic test keys only.
  const sign=async r=>({record:r,signature:hex(await webcrypto.subtle.sign('Ed25519',keys.privateKey,new TextEncoder().encode(JSON.stringify(canonicalResponse(r)))))})
  return {q,trust,references,record,sign}
}
test('valid pinned-key response never grants certification',async()=>{
  const f=await fixture(), e=await f.sign(f.record)
  const r=await verifyReviewerResponse(e,f.q,f.references,policy,f.trust,now,webcrypto)
  assert.equal(r.accepted,true);assert.equal(r.reportedVerdict,'PASS')
  for(const k of ['independentlyReviewed','certified','executionAuthorized']) assert.equal(r[k],false)
})
test('mutated signature and mismatched trust, stale or future response fail closed',async()=>{
  const f=await fixture(), e=await f.sign(f.record)
  const verify=(value,trust=f.trust,time=now)=>verifyReviewerResponse(value,f.q,f.references,policy,trust,time,webcrypto)
  assert.equal((await verify({...e,record:{...e.record,verdict:'FAIL'}})).accepted,false)
  assert.equal((await verify(e,{...f.trust,role:'HADES'})).accepted,false)
  const other=await fixture()
  assert.equal((await verify(e,other.trust)).accepted,false)
  assert.equal((await verify(e,f.trust,now+60)).accepted,false)
  assert.equal((await verify(e,f.trust,now-2)).accepted,false)
})
test('valid signatures with wrong request or policy are rejected; extra claims invalid',async()=>{
  const f=await fixture()
  for(const change of [{requestSha256:'0'.repeat(64)},{policySha256:'0'.repeat(64)},{passportSha256:'0'.repeat(64)}]) {
    const e=await f.sign({...f.record,...change})
    const r=await verifyReviewerResponse(e,f.q,f.references,policy,f.trust,now,webcrypto)
    assert.equal(r.signatureValid,true);assert.equal(r.accepted,false);assert.equal(r.reportedVerdict,'UNKNOWN')
  }
  const e=await f.sign(f.record)
  await assert.rejects(verifyReviewerResponse({...e,record:{...e.record,certified:true}},f.q,f.references,policy,f.trust,now,webcrypto))
  assert.equal((await verifyReviewerResponse(e,f.q,f.references,new TextEncoder().encode('changed'),f.trust,now,webcrypto)).accepted,false)
})
