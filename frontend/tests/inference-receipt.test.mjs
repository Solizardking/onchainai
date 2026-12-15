import test from 'node:test'
import assert from 'node:assert/strict'
import { webcrypto, createHash } from 'node:crypto'
import { createInferenceReceipt, attachLocalEvidence } from '../src/lib/inferenceReceipt.mjs'
const path = '/api/ai/chat'
const body = JSON.stringify({message:'private prompt', history:[]})
const data = {reply:'private answer', model:'model-v1', provider:'router'}
const capture = {manifestDigest:'a'.repeat(64)}
const hash = s => createHash('sha256').update(s).digest('hex')
test('exact serialized request and reply commitments, no plaintext', async () => {
  const result = await createInferenceReceipt(path,body,data,capture,webcrypto)
  assert.equal(result.record.request.sha256,hash(body))
  assert.equal(result.record.reply.sha256,hash(data.reply))
  assert.equal(result.receipt.sha256,hash(JSON.stringify(result.record)))
  assert.equal(result.record.scope,'unsigned-client-observation')
  assert.doesNotMatch(JSON.stringify(result),/private prompt|private answer/)
  assert.deepEqual(result,await createInferenceReceipt(path,body,data,capture,webcrypto))
})
test('mutations change record commitment', async () => {
  const original = await createInferenceReceipt(path,body,data,capture,webcrypto)
  for (const args of [[path,body+' ',data,capture],[path,body,{...data,reply:'changed'},capture],
    [path,body,{...data,model:'other'},capture],[path,body,data,{manifestDigest:'b'.repeat(64)}],
    ['/api/nemo-clawd/chat',body,data,capture]]) {
    assert.notEqual((await createInferenceReceipt(...args,webcrypto)).receipt.sha256,original.receipt.sha256)
  }
})
test('opt-in, invalid input, and provider-spoofed local metadata', async () => {
  const spoof = {...data,localEvidence:{certified:true},localEvidenceError:'fake'}
  const disabled = await attachLocalEvidence(spoof,path,body,null,webcrypto)
  assert.equal(disabled.localEvidence,null)
  assert.equal(disabled.localEvidenceError,null)
  const failed = await attachLocalEvidence(spoof,path,body,capture,{})
  assert.equal(failed.reply,data.reply)
  assert.equal(failed.localEvidence,null)
  assert.ok(failed.localEvidenceError)
  await assert.rejects(createInferenceReceipt(path,body,data,{manifestDigest:'bad'},webcrypto))
  await assert.rejects(createInferenceReceipt('/unknown',body,data,capture,webcrypto))
  await assert.rejects(createInferenceReceipt(path,body,{reply:4},capture,webcrypto))
})
