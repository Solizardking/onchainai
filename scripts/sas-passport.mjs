import { Connection, PublicKey } from '@solana/web3.js'
import { PROGRAM,CREDENTIAL_NAME,SCHEMA_NAME,VERSION,FIELDS,LAYOUT,derivePlan,compareAccounts } from './lib/sas-passport.mjs'
try {
  const [mode,issuer,passport,request,...extra]=process.argv.slice(2)
  if(!['plan','observe'].includes(mode)||!issuer||!passport||!request||extra.length)
    throw new Error('Usage: node scripts/sas-passport.mjs plan|observe ISSUER_ADDRESS PASSPORT_SHA256 REVIEW_REQUEST_SHA256')
  const p=derivePlan(PublicKey,issuer,passport,request)
  const output={cluster:'devnet',program:PROGRAM,credentialName:CREDENTIAL_NAME,schemaName:SCHEMA_NAME,
    schemaVersion:VERSION,fields:FIELDS,layout:[...LAYOUT],issuer,credential:p.credential.toBase58(),
    schema:p.schema.toBase58(),nonce:p.nonce.toBase58(),attestation:p.attestation.toBase58(),
    payloadHex:p.payload.toString('hex'),passportSha256:passport,reviewRequestSha256:request,
    certified:false,executionAuthorized:false}
  if(mode==='plan')console.log(JSON.stringify({...output,status:'OFFLINE_PLAN_ONLY'},null,2))
  else {
    const connection=new Connection('https://api.devnet.solana.com','finalized')
    if(await connection.getGenesisHash()!=='EtWTRABZaYq6iMfeYKouRu166VU2xqa1')throw new Error('Unexpected devnet genesis')
    const snapshot=await connection.getMultipleAccountsInfoAndContext([p.credential,p.schema,p.attestation],{commitment:'finalized'})
    const timestamp=await connection.getBlockTime(snapshot.context.slot)
    if(timestamp===null)throw new Error('Snapshot block time unavailable')
    const result=compareAccounts(p,snapshot.value,timestamp)
    console.log(JSON.stringify({...output,slot:snapshot.context.slot,blockTime:timestamp,...result},null,2))
    if(result.status!=='COMMITMENT_MATCH')process.exitCode=1
  }
} catch(error) { console.error(error.message);process.exitCode=2 }
