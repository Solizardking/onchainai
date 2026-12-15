import { createPassport, verifyPassport } from './modelPassport.mjs'
import { createReceipt, parseReceipt, verifyReceipt } from './evidence.mjs'

const SCHEMA = 'onchainai/passport-review-request/v1'
const hex = /^[0-9a-f]{64}$/
const commit = /^[0-9a-f]{40}$/
const encode = s => new TextEncoder().encode(s)
function exact(value, keys) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).length !== keys.length || !keys.every(k => Object.hasOwn(value,k)))
    throw new Error('Unexpected review request fields')
}
function digest(value) {
  if (typeof value !== 'string' || !hex.test(value)) throw new Error('Separately supplied SHA-256 required')
  return value
}
function revision(value) {
  if (typeof value !== 'string' || !commit.test(value)) throw new Error('Declared source commit required')
  return value
}

export async function createReviewRequest(passport, expectedPassport, policyBytes, sourceCommit, crypto = globalThis.crypto) {
  digest(expectedPassport)
  revision(sourceCommit)
  const checked = await verifyPassport(passport, expectedPassport, crypto)
  if (!checked.consistent || checked.referenceMatches !== true) throw new Error('Passport does not match supplied reference')
  const {model,inferences,external} = passport.record
  const canonical = await createPassport(model,inferences,external,crypto)
  if (!(policyBytes instanceof Uint8Array) || !policyBytes.length) throw new Error('Policy source bytes required')
  const record = {schema:SCHEMA,scope:'unsigned-review-request',passport:canonical,
    policy:{path:'formal/OnchainAIEvidence.lean',declaredSourceCommit:sourceCommit,source:await createReceipt(policyBytes,crypto)}}
  return {record,receipt:await createReceipt(encode(JSON.stringify(record)),crypto)}
}

export async function verifyReviewRequest(envelope, expectedRequest, expectedPassport, policyBytes, crypto = globalThis.crypto) {
  digest(expectedRequest)
  digest(expectedPassport)
  exact(envelope,['record','receipt'])
  const r = envelope.record
  exact(r,['schema','scope','passport','policy'])
  exact(r.policy,['path','declaredSourceCommit','source'])
  if (r.schema !== SCHEMA || r.scope !== 'unsigned-review-request' ||
      r.policy.path !== 'formal/OnchainAIEvidence.lean') throw new Error('Unsupported review request')
  const supplied = parseReceipt(envelope.receipt)
  exact(r.policy.source,['schema','algorithm','size','sha256'])
  const policyMatches = await verifyReceipt(policyBytes,r.policy.source,crypto)
  const rebuilt = await createReviewRequest(r.passport,expectedPassport,policyBytes,r.policy.declaredSourceCommit,crypto)
  const requestMatches = policyMatches && supplied.size === rebuilt.receipt.size &&
    supplied.sha256 === rebuilt.receipt.sha256 && rebuilt.receipt.sha256 === expectedRequest
  return {requestMatches,policyMatches,computedSha256:rebuilt.receipt.sha256,
    scope:'integrity-only',verdict:'UNKNOWN',authenticated:false,independentlyReviewed:false,
    certified:false,executionAuthorized:false}
}
