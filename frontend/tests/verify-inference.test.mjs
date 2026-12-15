import test from 'node:test'
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { createInferenceReceipt } from '../src/lib/inferenceReceipt.mjs'
import { verifyInferenceEnvelope, verifyDisclosedBytes } from '../src/lib/verifyInference.mjs'
const body = '{"message":"hello"}'
const data = {reply:'world',model:'m',provider:'p'}
const make = () => createInferenceReceipt('/api/ai/chat',body,data,null,webcrypto)
const bytes = s => new TextEncoder().encode(s)

test('self consistency, independent digest and canonical field order', async () => {
  const e = await make()
  assert.equal((await verifyInferenceEnvelope(e,null,webcrypto)).referenceMatches,null)
  const reversed = Object.fromEntries(Object.entries(e.record).reverse())
  const result = await verifyInferenceEnvelope({...e,record:reversed},e.receipt.sha256,webcrypto)
  assert.equal(result.consistent,true)
  assert.equal(result.referenceMatches,true)
  assert.equal((await verifyInferenceEnvelope(e,'0'.repeat(64),webcrypto)).referenceMatches,false)
})
test('record mutations, malformed envelopes and false certification rejected', async () => {
  const e = await make()
  assert.equal((await verifyInferenceEnvelope({...e,record:{...e.record,reportedModel:'other'}},null,webcrypto)).consistent,false)
  for (const r of [{...e.record,certified:true},{...e.record,scope:'verified'},{...e.record,reportedModel:undefined},{...e.record,reply:{...e.record.reply,algorithm:'md5'}}])
    await assert.rejects(verifyInferenceEnvelope({...e,record:r},null,webcrypto))
  await assert.rejects(verifyInferenceEnvelope({...e,verified:true},null,webcrypto))
})
test('exact disclosed bytes checked; a rehashed replacement fails trusted reference', async () => {
  const e = await make()
  assert.deepEqual(await verifyDisclosedBytes(e,bytes(body),bytes(data.reply),webcrypto),{requestMatches:true,replyMatches:true})
  assert.deepEqual(await verifyDisclosedBytes(e,bytes(body+' '),bytes(data.reply),webcrypto),{requestMatches:false,replyMatches:true})
  const replacement = await createInferenceReceipt('/api/ai/chat',body,{...data,reply:'changed'},null,webcrypto)
  assert.equal((await verifyInferenceEnvelope(replacement,e.receipt.sha256,webcrypto)).referenceMatches,false)
})
