// Offline plan and read-only account comparison; no wallet or transaction submission.
export const PROGRAM = '22zoJMtdu4tQc2PzL74ZUT7FrwgB1Udec8DdW4yw4BdG'
export const CREDENTIAL_NAME = 'ONCHAINAI-PASSPORT'
export const SCHEMA_NAME = 'MODEL-PASSPORT-V1'
export const VERSION = 1
export const FIELDS = ['passport_sha256','review_request_sha256']
export const LAYOUT = Buffer.from([13,13]) // SAS VecU8, VecU8
const hex = /^[0-9a-f]{64}$/
export function digest(value) {
  if (typeof value !== 'string' || !hex.test(value)) throw new Error('Expected lowercase SHA-256')
  return Buffer.from(value,'hex')
}
function u32(n) { const b=Buffer.alloc(4);b.writeUInt32LE(n);return b }
function vec(b) { return Buffer.concat([u32(b.length),b]) }
const utf = s => Buffer.from(s,'utf8')
export function passportPayload(passport,request) {
  return Buffer.concat([vec(digest(passport)),vec(digest(request))])
}
export function derivePlan(PublicKey,authority,passport,request) {
  const issuer = new PublicKey(authority)
  if (issuer.toBase58() !== authority) throw new Error('Canonical issuer address required')
  const program = new PublicKey(PROGRAM)
  const nonce = new PublicKey(digest(request))
  const [credential] = PublicKey.findProgramAddressSync([utf('credential'),issuer.toBuffer(),utf(CREDENTIAL_NAME)],program)
  const [schema] = PublicKey.findProgramAddressSync([utf('schema'),credential.toBuffer(),utf(SCHEMA_NAME),Buffer.from([VERSION])],program)
  const [attestation] = PublicKey.findProgramAddressSync([utf('attestation'),credential.toBuffer(),schema.toBuffer(),nonce.toBuffer()],program)
  return {issuer,program,nonce,credential,schema,attestation,payload:passportPayload(passport,request)}
}
function reader(data,discriminator) {
  if (!Buffer.isBuffer(data) || data.length > 65536 || data[0] !== discriminator) throw new Error('Invalid SAS account')
  let offset=1
  function take(n) {
    if (!Number.isSafeInteger(n) || n<0 || offset+n>data.length) throw new Error('Truncated SAS account')
    const b=data.subarray(offset,offset+n);offset+=n;return b
  }
  const count=()=>take(4).readUInt32LE()
  return {take,count,vec:()=>take(count()),finish:()=>{if(offset!==data.length)throw new Error('Unexpected account suffix')}}
}
export function compareAccounts(plan,accounts,now) {
  if (!Number.isSafeInteger(now) || now<0 || !Array.isArray(accounts) || accounts.length!==3) throw new Error('Invalid snapshot')
  const base={scope:'read-only-commitment-observation',certified:false,executionAuthorized:false}
  if (accounts.some(a=>a===null)) return {...base,status:'MISSING_ACCOUNT'}
  try {
    for(const a of accounts) if(a.executable || !a.owner.equals(plan.program)) throw new Error('Wrong SAS account owner')
    const [c,s,a]=accounts
    const cr=reader(c.data,0)
    if (!cr.take(32).equals(plan.issuer.toBuffer()) || !cr.vec().equals(utf(CREDENTIAL_NAME))) throw new Error('Credential mismatch')
    const n=cr.count()
    if(n>2048)throw new Error('Too many signers')
    const signers=Array.from({length:n},()=>cr.take(32))
    cr.finish()
    const sr=reader(s.data,1)
    if(!sr.take(32).equals(plan.credential.toBuffer()) || !sr.vec().equals(utf(SCHEMA_NAME))) throw new Error('Schema mismatch')
    sr.vec() // Description is mutable, not a commitment.
    if(!sr.vec().equals(LAYOUT) || !sr.vec().equals(Buffer.concat(FIELDS.map(f=>vec(utf(f)))))) throw new Error('Schema layout mismatch')
    if(sr.take(1)[0]!==0 || sr.take(1)[0]!==VERSION)throw new Error('Paused or wrong schema version')
    sr.finish()
    const ar=reader(a.data,2)
    if(!ar.take(32).equals(plan.nonce.toBuffer()) || !ar.take(32).equals(plan.credential.toBuffer()) || !ar.take(32).equals(plan.schema.toBuffer()) || !ar.vec().equals(plan.payload)) throw new Error('Attestation binding mismatch')
    const signer=ar.take(32)
    if(!signers.some(k=>k.equals(signer)))throw new Error('Signer not currently authorized')
    const expiry=ar.take(8).readBigInt64LE()
    if(expiry!==0n && expiry<=BigInt(now))throw new Error('Expired attestation')
    if(!ar.take(32).equals(Buffer.alloc(32)))throw new Error('Tokenized attestation outside scope')
    ar.finish()
    return {...base,status:'COMMITMENT_MATCH',expiry:expiry.toString()}
  } catch(error) { return {...base,status:'REJECTED',reason:error.message} }
}
