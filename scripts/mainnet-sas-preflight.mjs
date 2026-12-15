// Read-only mainnet registration preflight. Never creates a transaction or signs.
import { Connection, PublicKey, SystemProgram } from '@solana/web3.js'
import { PROGRAM,CREDENTIAL_NAME,SCHEMA_NAME,VERSION,FIELDS,LAYOUT } from './lib/sas-passport.mjs'
const RPC='https://api.mainnet-beta.solana.com'
const GENESIS='5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d'
const DESCRIPTION='Model passport digest commitments; not certification'
const utf=s=>Buffer.from(s,'utf8')
const size=s=>utf(s).length
try {
  const [issuerAddress,...extra]=process.argv.slice(2)
  if(!issuerAddress||extra.length)throw Error('Usage: node scripts/mainnet-sas-preflight.mjs MAINNET_ISSUER_PUBLIC_ADDRESS')
  const issuer=new PublicKey(issuerAddress)
  if(issuer.toBase58()!==issuerAddress||!PublicKey.isOnCurve(issuer.toBytes())||issuer.equals(SystemProgram.programId))
    throw Error('Canonical on-curve issuer public address required')
  const program=new PublicKey(PROGRAM)
  const [credential]=PublicKey.findProgramAddressSync([utf('credential'),issuer.toBuffer(),utf(CREDENTIAL_NAME)],program)
  const [schema]=PublicKey.findProgramAddressSync([utf('schema'),credential.toBuffer(),utf(SCHEMA_NAME),Buffer.from([VERSION])],program)
  const connection=new Connection(RPC,'finalized')
  if(await connection.getGenesisHash()!==GENESIS)throw Error('Unexpected mainnet genesis')
  const snapshot=await connection.getMultipleAccountsInfoAndContext([program,issuer,credential,schema],{commitment:'finalized'})
  const [programAccount,payer,credentialAccount,schemaAccount]=snapshot.value
  if(!programAccount?.executable)throw Error('Expected SAS program is not executable')
  const bytes={credential:1+32+4+size(CREDENTIAL_NAME)+4+32,
    schema:1+32+4+size(SCHEMA_NAME)+4+size(DESCRIPTION)+4+LAYOUT.length+4+FIELDS.reduce((n,f)=>n+4+size(f),0)+2}
  const rentLamports=await Promise.all(Object.values(bytes).map(n=>connection.getMinimumBalanceForRentExemption(n,'finalized')))
  const rentTotalLamports=rentLamports.reduce((a,b)=>a+b,0)
  const available=Boolean(payer&&!payer.executable&&payer.owner.equals(SystemProgram.programId)&&payer.data.length===0&&payer.lamports>=rentTotalLamports)
  const vacant=credentialAccount===null&&schemaAccount===null
  console.log(JSON.stringify({cluster:'mainnet',genesisHash:GENESIS,slot:snapshot.context.slot,program:PROGRAM,
    issuer:issuerAddress,credential:credential.toBase58(),schema:schema.toBase58(),credentialName:CREDENTIAL_NAME,
    schemaName:SCHEMA_NAME,schemaVersion:VERSION,description:DESCRIPTION,fields:FIELDS,layout:[...LAYOUT],
    accountBytes:bytes,rentLamports,rentTotalLamports,feeLamports:null,payerMeetsRentOnly:available,
    credentialExists:credentialAccount!==null,schemaExists:schemaAccount!==null,
    status:vacant&&available?'PREFLIGHT_ONLY':'PREFLIGHT_BLOCKED',signed:false,broadcast:false,
    certified:false,executionAuthorized:false},null,2))
  if(!vacant||!available)process.exitCode=1
} catch(error){console.error(error.message);process.exitCode=2}
