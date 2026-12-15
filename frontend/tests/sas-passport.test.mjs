import test from 'node:test'
import assert from 'node:assert/strict'
import { passportPayload,compareAccounts,CREDENTIAL_NAME,SCHEMA_NAME,FIELDS,LAYOUT } from '../../scripts/lib/sas-passport.mjs'
const buf=n=>Buffer.alloc(32,n)
const key=n=>({toBuffer:()=>buf(n),equals:other=>other.toBuffer().equals(buf(n))})
const cat=(...b)=>Buffer.concat(b)
const v=b=>{const n=Buffer.alloc(4);n.writeUInt32LE(b.length);return cat(n,b)}
const str=s=>Buffer.from(s)
const payload=passportPayload('a'.repeat(64),'b'.repeat(64))
const plan={issuer:key(1),program:key(2),credential:key(3),schema:key(4),nonce:key(5),payload}
const count=Buffer.from([1,0,0,0])
function snapshot({paused=0,expiry=0n,signer=6,owner=2,data=payload}={}) {
  const e=Buffer.alloc(8);e.writeBigInt64LE(expiry)
  const account=b=>({data:b,executable:false,owner:key(owner)})
  return [
    account(cat(Buffer.from([0]),buf(1),v(str(CREDENTIAL_NAME)),count,buf(6))),
    account(cat(Buffer.from([1]),buf(3),v(str(SCHEMA_NAME)),v(str('')),v(LAYOUT),v(cat(...FIELDS.map(f=>v(str(f))))),Buffer.from([paused,1]))),
    account(cat(Buffer.from([2]),buf(5),buf(3),buf(4),v(data),buf(signer),e,buf(0)))
  ]
}
test('exact two VecU8 commitments',()=>{
  assert.equal(payload.length,72)
  assert.equal(payload.readUInt32LE(0),32)
  assert.equal(payload.subarray(4,36).toString('hex'),'a'.repeat(64))
  assert.equal(payload.readUInt32LE(36),32)
  assert.throws(()=>passportPayload('invalid','b'.repeat(64)))
})
test('readback matches but never authorizes',()=>{
  assert.deepEqual(compareAccounts(plan,snapshot(),10),{scope:'read-only-commitment-observation',certified:false,executionAuthorized:false,status:'COMMITMENT_MATCH',expiry:'0'})
  assert.equal(compareAccounts(plan,[null,...snapshot().slice(1)],10).status,'MISSING_ACCOUNT')
})
test('owner, paused schema, signer, expiry, data and truncation fail closed',()=>{
  for(const options of [{owner:9},{paused:1},{signer:9},{expiry:10n},{data:Buffer.alloc(72)}])
    assert.equal(compareAccounts(plan,snapshot(options),10).status,'REJECTED')
  const bad=snapshot();bad[2].data=bad[2].data.subarray(0,100)
  assert.equal(compareAccounts(plan,bad,10).status,'REJECTED')
})
