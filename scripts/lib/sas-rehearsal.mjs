import { PublicKey, SystemProgram, TransactionInstruction, TransactionMessage, VersionedTransaction } from '@solana/web3.js'
import { createHash } from 'node:crypto'
import { derivePlan, CREDENTIAL_NAME, SCHEMA_NAME, FIELDS, LAYOUT } from './sas-passport.mjs'

const utf = s => Buffer.from(s,'utf8')
const u32 = n => { const b=Buffer.alloc(4);b.writeUInt32LE(n);return b }
const vec = b => Buffer.concat([u32(b.length),b])
const hash = s => createHash('sha256').update(s).digest('hex')
export const DESCRIPTION = 'Synthetic unsigned OnChainAI passport rehearsal'
export function buildRehearsal(issuerAddress,blockhash,expiry) {
  if (!Number.isSafeInteger(expiry) || expiry<=0) throw new Error('Finite positive expiry required')
  const issuer=new PublicKey(issuerAddress)
  if (issuer.toBase58()!==issuerAddress || !PublicKey.isOnCurve(issuer.toBytes()) || issuer.equals(SystemProgram.programId))
    throw new Error('Canonical on-curve dedicated devnet issuer required')
  const passport=hash('onchainai/synthetic-rehearsal/passport/v1')
  const request=hash('onchainai/synthetic-rehearsal/request/v1:'+issuerAddress)
  const plan=derivePlan(PublicKey,issuerAddress,passport,request)
  const meta=(pubkey,isSigner=false,isWritable=false)=>({pubkey,isSigner,isWritable})
  const payer=meta(issuer,true,true), authority=meta(issuer,true,false), system=meta(SystemProgram.programId)
  const fields=Buffer.concat(FIELDS.map(f=>vec(utf(f))))
  const end=Buffer.alloc(8);end.writeBigInt64LE(BigInt(expiry))
  const ix=(keys,data)=>new TransactionInstruction({programId:plan.program,keys,data})
  const instructions=[
    ix([payer,meta(plan.credential,false,true),authority,system],
      Buffer.concat([Buffer.from([0]),vec(utf(CREDENTIAL_NAME)),u32(1),issuer.toBuffer()])),
    ix([payer,authority,meta(plan.credential),meta(plan.schema,false,true),system],
      Buffer.concat([Buffer.from([1]),vec(utf(SCHEMA_NAME)),vec(utf(DESCRIPTION)),vec(LAYOUT),u32(FIELDS.length),fields])),
    ix([payer,authority,meta(plan.credential),meta(plan.schema),meta(plan.attestation,false,true),system],
      Buffer.concat([Buffer.from([6]),plan.nonce.toBuffer(),vec(plan.payload),end]))
  ]
  const sizes={
    credential:1+32+4+utf(CREDENTIAL_NAME).length+4+32,
    schema:1+32+4+utf(SCHEMA_NAME).length+4+utf(DESCRIPTION).length+4+LAYOUT.length+4+fields.length+2,
    attestation:1+32*3+4+plan.payload.length+32+8+32
  }
  const message=new TransactionMessage({payerKey:issuer,recentBlockhash:blockhash,instructions}).compileToV0Message()
  const transaction=new VersionedTransaction(message)
  if(transaction.signatures.some(s=>s.some(b=>b!==0)))throw new Error('Unexpected signature')
  if(transaction.serialize().length>1232)throw new Error('Transaction exceeds packet size')
  return {plan,passport,request,instructions,sizes,transaction,expiry}
}
