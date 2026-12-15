import { commitManifest, MODEL_SCHEMA } from './modelManifest.mjs'
import { createReceipt, parseReceipt } from './evidence.mjs'
import { parseInferenceEnvelope, verifyInferenceEnvelope } from './verifyInference.mjs'

export const PASSPORT_SCHEMA = 'onchainai/model-passport/v1'
export const MAX_INFERENCES = 8
const hex = /^[0-9a-f]{64}$/
const encode = s => new TextEncoder().encode(s)
function exact(value, keys) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).length !== keys.length || !keys.every(k => Object.hasOwn(value,k)))
    throw new Error('Unexpected passport fields')
}
function digest(value) {
  if (typeof value !== 'string' || !hex.test(value)) throw new Error('Expected lowercase SHA-256')
  return value
}
function orderedReceipt(value) {
  exact(value,['schema','algorithm','size','sha256'])
  const {schema,algorithm,size,sha256} = parseReceipt(value)
  return {schema,algorithm,size,sha256}
}
function sameReceipt(a,b) {
  return a.schema === b.schema && a.algorithm === b.algorithm && a.size === b.size && a.sha256 === b.sha256
}
async function checkedManifest(envelope, crypto) {
  exact(envelope,['manifest','receipt'])
  exact(envelope.manifest,['schema','source','model','revision','artifact','size','sha256','runtime'])
  if (envelope.manifest.schema !== MODEL_SCHEMA) throw new Error('Unsupported model manifest')
  const supplied = orderedReceipt(envelope.receipt)
  const rebuilt = await commitManifest(envelope.manifest,crypto)
  if (!sameReceipt(supplied,rebuilt.receipt)) throw new Error('Model manifest commitment mismatch')
  return rebuilt
}
function externalReference(reference) {
  if (reference === null) return null
  exact(reference,['kind','sha256'])
  if (reference.kind !== 'bitsolvm-external-artifact') throw new Error('Unsupported external reference')
  return {kind:reference.kind,sha256:digest(reference.sha256)}
}

// This is a public, generic metadata link, not a BitSOLvm proof parser.
export async function createPassport(model, inferences = [], external = null, crypto = globalThis.crypto) {
  if (!Array.isArray(inferences) || inferences.length > MAX_INFERENCES) throw new Error('Too many inference receipts')
  const manifest = await checkedManifest(model,crypto)
  const checked = []
  const seen = new Set()
  for (const item of inferences) {
    const canonical = parseInferenceEnvelope(item)
    const result = await verifyInferenceEnvelope(canonical,null,crypto)
    if (!result.consistent) throw new Error('Inference receipt commitment mismatch')
    if (canonical.record.declaredManifestSha256 !== manifest.receipt.sha256) throw new Error('Inference declaration does not match model manifest')
    if (seen.has(result.computedSha256)) throw new Error('Duplicate inference receipt')
    seen.add(result.computedSha256)
    checked.push(canonical)
  }
  checked.sort((a,b) => a.receipt.sha256 < b.receipt.sha256 ? -1 : a.receipt.sha256 > b.receipt.sha256 ? 1 : 0)
  const record = {schema:PASSPORT_SCHEMA,scope:'unsigned-metadata-only',model:manifest,
    inferences:checked,external:externalReference(external)}
  return {record,receipt:await createReceipt(encode(JSON.stringify(record)),crypto)}
}

export async function verifyPassport(envelope, reference = null, crypto = globalThis.crypto) {
  exact(envelope,['record','receipt'])
  const r = envelope.record
  exact(r,['schema','scope','model','inferences','external'])
  if (r.schema !== PASSPORT_SCHEMA || r.scope !== 'unsigned-metadata-only') throw new Error('Unsupported passport')
  if (reference !== null) digest(reference)
  const supplied = orderedReceipt(envelope.receipt)
  const rebuilt = await createPassport(r.model,r.inferences,r.external,crypto)
  const consistent = sameReceipt(supplied,rebuilt.receipt)
  return {consistent,referenceMatches:reference === null ? null : consistent && rebuilt.receipt.sha256 === reference,
    computedSha256:rebuilt.receipt.sha256,externalVerified:false,certified:false}
}
