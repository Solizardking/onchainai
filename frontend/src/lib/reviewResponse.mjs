import { verifyReviewRequest } from './reviewHandoff.mjs'

const SCHEMA = 'onchainai/reviewer-response/v1'
const hex = /^[0-9a-f]{64}$/
const encode = s => new TextEncoder().encode(s)
const MAX_LIFETIME = 86400
function exact(value,keys) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
    Object.keys(value).length !== keys.length || !keys.every(k => Object.hasOwn(value,k)))
    throw new Error('Unexpected reviewer response fields')
}
function digest(value) {
  if (typeof value !== 'string' || !hex.test(value)) throw new Error('Expected lowercase SHA-256 or raw public key')
  return value
}
function bytes(value) {
  return Uint8Array.from(value.match(/../g), h => parseInt(h,16))
}
function role(value) {
  if (value !== 'AXIOM' && value !== 'HADES') throw new Error('Unsupported reviewer role')
  return value
}
export function canonicalResponse(value) {
  exact(value,['schema','role','requestSha256','passportSha256','policySha256','verdict','issuedAt','expiresAt'])
  if (value.schema !== SCHEMA) throw new Error('Unsupported response schema')
  if (!['PASS','FAIL','UNKNOWN'].includes(value.verdict)) throw new Error('Unsupported reported verdict')
  const {issuedAt,expiresAt} = value
  if (!Number.isSafeInteger(issuedAt) || issuedAt < 0 || !Number.isSafeInteger(expiresAt) ||
    expiresAt <= issuedAt || expiresAt-issuedAt > MAX_LIFETIME) throw new Error('Invalid response lifetime')
  return {schema:SCHEMA,role:role(value.role),requestSha256:digest(value.requestSha256),
    passportSha256:digest(value.passportSha256),policySha256:digest(value.policySha256),
    verdict:value.verdict,issuedAt,expiresAt}
}

// Only verify; production signing and trust provisioning are outside this module.
export async function verifyReviewerResponse(envelope, request, references, policyBytes, trust, now, crypto = globalThis.crypto) {
  exact(envelope,['record','signature'])
  exact(references,['requestSha256','passportSha256'])
  exact(trust,['role','publicKey'])
  if (!Number.isSafeInteger(now) || now < 0) throw new Error('Explicit current Unix seconds required')
  const record = canonicalResponse(envelope.record)
  const publicKey = digest(trust.publicKey)
  const expectedRole = role(trust.role)
  if (typeof envelope.signature !== 'string' || !/^[0-9a-f]{128}$/.test(envelope.signature))
    throw new Error('Invalid Ed25519 signature encoding')
  const checked = await verifyReviewRequest(request,references.requestSha256,references.passportSha256,policyBytes,crypto)
  const bindingsMatch = checked.requestMatches && checked.policyMatches &&
    record.requestSha256 === references.requestSha256 &&
    record.passportSha256 === references.passportSha256 &&
    record.policySha256 === request.record.policy.source.sha256 &&
    record.role === expectedRole
  const fresh = record.issuedAt <= now && now < record.expiresAt
  const key = await crypto.subtle.importKey('raw',bytes(publicKey),{name:'Ed25519'},false,['verify'])
  const signatureValid = await crypto.subtle.verify('Ed25519',key,bytes(envelope.signature),encode(JSON.stringify(record)))
  const accepted = bindingsMatch && fresh && signatureValid
  return {bindingsMatch,fresh,signatureValid,accepted,reportedVerdict:accepted ? record.verdict : 'UNKNOWN',
    scope:'pinned-key-response-only',independentlyReviewed:false,certified:false,executionAuthorized:false}
}
