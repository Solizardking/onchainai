import { parseReceipt, verifyReceipt, createReceipt } from './evidence.mjs'
import { INFERENCE_SCHEMA } from './inferenceReceipt.mjs'

const paths = new Set(['/api/ai/chat', '/api/nemo-clawd/chat', '/api/openrouter/chat'])
const hex = /^[0-9a-f]{64}$/
const encode = s => new TextEncoder().encode(s)
function exact(value, keys) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).sort().join(',') !== [...keys].sort().join(','))
    throw new Error('Unexpected receipt fields')
}
function label(value) {
  if (value === null || (typeof value === 'string' && value.length <= 256)) return value
  throw new Error('Invalid reported label')
}
function digest(value) {
  if (typeof value !== 'string' || !hex.test(value)) throw new Error('Invalid SHA-256 digest')
  return value
}
function orderedArtifact(value) {
  const {schema, algorithm, size, sha256} = parseReceipt(value)
  return {schema, algorithm, size, sha256}
}

export function parseInferenceEnvelope(envelope) {
  exact(envelope, ['record','receipt'])
  const r = envelope.record
  exact(r, ['schema','scope','endpoint','request','reply','reportedModel','reportedProvider','declaredManifestSha256'])
  if (r.schema !== INFERENCE_SCHEMA || r.scope !== 'unsigned-client-observation' || !paths.has(r.endpoint))
    throw new Error('Unsupported inference record')
  const record = {schema:r.schema, scope:r.scope, endpoint:r.endpoint,
    request:orderedArtifact(r.request), reply:orderedArtifact(r.reply),
    reportedModel:label(r.reportedModel), reportedProvider:label(r.reportedProvider),
    declaredManifestSha256:r.declaredManifestSha256 === null ? null : digest(r.declaredManifestSha256)}
  return {record, receipt:orderedArtifact(envelope.receipt)}
}

export async function verifyInferenceEnvelope(envelope, expectedDigest = null, crypto = globalThis.crypto) {
  if (expectedDigest !== null) digest(expectedDigest)
  const {record, receipt} = parseInferenceEnvelope(envelope)
  const actual = await createReceipt(encode(JSON.stringify(record)), crypto)
  const consistent = actual.size === receipt.size && actual.sha256 === receipt.sha256
  const referenceMatches = expectedDigest === null ? null : consistent && actual.sha256 === expectedDigest
  return {consistent, referenceMatches, computedSha256:actual.sha256, scope:'unsigned-integrity-only'}
}

// Caller supplies exact bytes; no normalization or upstream execution claim.
export async function verifyDisclosedBytes(envelope, requestBytes, replyBytes, crypto = globalThis.crypto) {
  const {record} = parseInferenceEnvelope(envelope)
  const {consistent} = await verifyInferenceEnvelope(envelope, null, crypto)
  if (!consistent) return {requestMatches:false, replyMatches:false}
  return {requestMatches:await verifyReceipt(requestBytes, record.request, crypto),
    replyMatches:await verifyReceipt(replyBytes, record.reply, crypto)}
}
