import test from 'node:test'
import assert from 'node:assert/strict'
import { PublicKey } from '@solana/web3.js'
import { buildRehearsal } from './lib/sas-rehearsal.mjs'
import { derivePlan } from './lib/sas-passport.mjs'
// Public Ed25519 basepoint, synthetic only. No private key is generated or used.
const issuer=new PublicKey(Buffer.from('5866666666666666666666666666666666666666666666666666666666666666','hex')).toBase58()
const blockhash='11111111111111111111111111111111'
test('real SDK builds deterministic unsigned three-instruction message',()=>{
  const a=buildRehearsal(issuer,blockhash,1000), b=buildRehearsal(issuer,blockhash,1000)
  assert.deepEqual(a.transaction.serialize(),b.transaction.serialize())
  assert.deepEqual(a.instructions.map(i=>i.data[0]),[0,1,6])
  assert.deepEqual(a.instructions.map(i=>i.keys.length),[4,5,6])
  assert.equal(a.transaction.message.header.numRequiredSignatures,1)
  assert.ok(a.transaction.signatures.every(s=>s.every(x=>x===0)))
  assert.ok(a.transaction.serialize().length<=1232)
  assert.equal(a.sizes.attestation,245)
  assert.equal(a.instructions[2].data.readUInt32LE(33),72)
  assert.equal(a.instructions[2].data.readBigInt64LE(109),1000n)
  assert.ok(a.plan.attestation.equals(derivePlan(PublicKey,issuer,a.passport,a.request).attestation))
})
test('invalid issuer and expiry rejected',()=>{
  assert.throws(()=>buildRehearsal(blockhash,blockhash,1000))
  assert.throws(()=>buildRehearsal(issuer,blockhash,0))
})
