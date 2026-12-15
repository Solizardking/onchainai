import test from 'node:test'
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { commitManifest } from '../src/lib/modelManifest.mjs'
import { createInferenceReceipt } from '../src/lib/inferenceReceipt.mjs'
import { createPassport, verifyPassport } from '../src/lib/modelPassport.mjs'
const input = {source:'huggingface',model:'owner/model',revision:'a'.repeat(40),artifact:'model.gguf',size:4223361792,sha256:'b'.repeat(64),runtime:'llama.cpp@v1'}
const makeModel = () => commitManifest(input,webcrypto)
const makeInference = (m,reply='result') => createInferenceReceipt('/api/ai/chat','{}',{reply,model:'reported',provider:'provider'},{manifestDigest:m.receipt.sha256},webcrypto)
const external = {kind:'bitsolvm-external-artifact',sha256:'c'.repeat(64)}
test('deterministic portable passport and independent digest comparison',async()=>{
  const m=await makeModel(), a=await makeInference(m), b=await makeInference(m,'other')
  const p=await createPassport(m,[a,b],external,webcrypto)
  assert.deepEqual(p,await createPassport(m,[b,a],external,webcrypto))
  assert.deepEqual(await verifyPassport(p,p.receipt.sha256,webcrypto),{consistent:true,referenceMatches:true,computedSha256:p.receipt.sha256,externalVerified:false,certified:false})
  assert.equal((await verifyPassport(p,null,webcrypto)).referenceMatches,null)
  assert.equal((await verifyPassport(p,'0'.repeat(64),webcrypto)).referenceMatches,false)
})
test('reject unrelated or duplicate inference, altered model and extra claims',async()=>{
  const m=await makeModel(), a=await makeInference(m)
  const other=await commitManifest({...input,revision:'d'.repeat(40)},webcrypto)
  await assert.rejects(createPassport(other,[a],null,webcrypto))
  await assert.rejects(createPassport(m,[a,a],null,webcrypto))
  await assert.rejects(createPassport({...m,manifest:{...m.manifest,size:1}},[],null,webcrypto))
  await assert.rejects(createPassport(m,[{...a,record:{...a.record,reportedModel:'changed'}}],null,webcrypto))
  await assert.rejects(createPassport(m,[],{...external,anchored:true},webcrypto))
  await assert.rejects(createPassport(m,Array(9).fill(a),null,webcrypto))
})
test('external reference mutation changes digest and is never verified',async()=>{
  const m=await makeModel(), p=await createPassport(m,[],external,webcrypto)
  const changed={...p,record:{...p.record,external:{...external,sha256:'e'.repeat(64)}}}
  assert.equal((await verifyPassport(changed,null,webcrypto)).consistent,false)
  await assert.rejects(verifyPassport({...p,record:{...p.record,certified:true}},null,webcrypto))
})
