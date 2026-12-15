import { Connection, PublicKey, SystemProgram } from '@solana/web3.js'
import { buildRehearsal } from './lib/sas-rehearsal.mjs'
import { compareAccounts } from './lib/sas-passport.mjs'
const RPC='https://api.devnet.solana.com'
const GENESIS='EtWTRABZaYq6iMfeYKouRu166VU2xqa1'
try {
  const [mode,issuer,...extra]=process.argv.slice(2)
  if(!['plan','simulate'].includes(mode)||!issuer||extra.length)throw new Error('Usage: node scripts/sas-rehearsal.mjs plan|simulate DEDICATED_DEVNET_ISSUER')
  // Placeholder blockhash is used only for local sizing and never sent to RPC.
  let r=buildRehearsal(issuer,'11111111111111111111111111111111',1)
  const addresses=[r.plan.credential,r.plan.schema,r.plan.attestation]
  const summary={cluster:'devnet',scope:'synthetic-rehearsal-only',issuer,program:r.plan.program.toBase58(),
    accounts:addresses.map(a=>a.toBase58()),passportSha256:r.passport,requestSha256:r.request,
    accountBytes:r.sizes,transactionBytes:r.transaction.serialize().length,
    signed:false,broadcast:false,certified:false,executionAuthorized:false}
  if(mode==='plan')console.log(JSON.stringify({...summary,status:'OFFLINE_PLAN_ONLY'},null,2))
  else {
    const connection=new Connection(RPC,'finalized')
    if(await connection.getGenesisHash()!==GENESIS)throw new Error('Unexpected devnet genesis')
    const snapshot=await connection.getMultipleAccountsInfoAndContext([r.plan.issuer,r.plan.program,...addresses],{commitment:'finalized'})
    const [payer,program,...existing]=snapshot.value
    if(!payer||payer.executable||!payer.owner.equals(SystemProgram.programId)||payer.data.length!==0)throw new Error('Dedicated funded system account required')
    if(!program?.executable)throw new Error('SAS program not executable at devnet address')
    if(existing.some(a=>a!==null))throw new Error('Synthetic rehearsal PDAs must all be absent; no existing account changes are planned')
    const slot=snapshot.context.slot
    const time=await connection.getBlockTime(slot)
    if(time===null)throw new Error('Snapshot block time unavailable')
    const latest=await connection.getLatestBlockhash({commitment:'finalized',minContextSlot:slot})
    r=buildRehearsal(issuer,latest.blockhash,time+600)
    const rents=await Promise.all(Object.values(r.sizes).map(n=>connection.getMinimumBalanceForRentExemption(n,'finalized')))
    const fee=(await connection.getFeeForMessage(r.transaction.message,'finalized')).value
    if(fee===null)throw new Error('Fee estimate unavailable')
    const estimatedLamports=rents.reduce((a,b)=>a+b,fee)
    const cost={estimatedLamports,rentLamports:rents,feeLamports:fee,payerLamports:payer.lamports}
    if(payer.lamports<estimatedLamports) {
      console.log(JSON.stringify({...summary,...cost,status:'INSUFFICIENT_SIMULATION_BALANCE'},null,2));process.exitCode=1
    } else {
      if(r.transaction.signatures.some(s=>s.some(b=>b!==0)))throw new Error('Unexpected signature')
      const result=await connection.simulateTransaction(r.transaction,{sigVerify:false,replaceRecentBlockhash:true,commitment:'finalized',minContextSlot:slot,
        accounts:{encoding:'base64',addresses:addresses.map(a=>a.toBase58())}})
      let observation=null
      if(result.value.err===null&&Array.isArray(result.value.accounts)&&result.value.accounts.length===3) {
        const accounts=result.value.accounts.map(a=>{
          if(a===null)return null
          if(!Array.isArray(a.data)||a.data[1]!=='base64')throw new Error('Unexpected simulated account encoding')
          return {data:Buffer.from(a.data[0],'base64'),owner:new PublicKey(a.owner),executable:a.executable}
        })
        const simulatedTime=await connection.getBlockTime(result.context.slot)
        if(simulatedTime!==null)observation=compareAccounts(r.plan,accounts,simulatedTime)
      }
      const success=result.value.err===null&&observation?.status==='COMMITMENT_MATCH'
      console.log(JSON.stringify({...summary,...cost,slot:result.context.slot,expiry:r.expiry,unitsConsumed:result.value.unitsConsumed??null,
        simulationError:result.value.err,observation,status:success?'SIMULATED_COMMITMENT_MATCH':'SIMULATION_NOT_VERIFIED'},null,2))
      if(!success)process.exitCode=1
    }
  }
} catch(error) { console.error(error.message);process.exitCode=2 }
