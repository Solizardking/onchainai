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

import { readFileSync } from 'node:fs'
test('historical receipt matches offline SDK-derived addresses and sizes',()=>{
  const r=JSON.parse(readFileSync(new URL('../evidence/sas-devnet/49628630506/receipt.json',import.meta.url),'utf8'))
  const built=buildRehearsal(r.issuer,blockhash,r.expiry)
  assert.deepEqual([built.plan.credential,built.plan.schema,built.plan.attestation].map(k=>k.toBase58()),r.accounts)
  assert.equal(built.plan.program.toBase58(),r.program)
  assert.equal(built.passport,r.passportSha256);assert.equal(built.request,r.requestSha256)
  assert.deepEqual(built.sizes,r.accountBytes)
  assert.equal(built.transaction.serialize().length,r.transactionBytes)
  assert.ok(built.transaction.signatures.every(s=>s.every(x=>x===0)))
})
