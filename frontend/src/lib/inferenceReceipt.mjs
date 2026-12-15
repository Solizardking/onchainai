import { createReceipt } from './evidence.mjs'
export const INFERENCE_SCHEMA = 'onchainai/inference-receipt/v1'
const routes = new Set(['/api/ai/chat', '/api/nemo-clawd/chat', '/api/openrouter/chat'])
const hex = /^[0-9a-f]{64}$/
const encode = s => new TextEncoder().encode(s)
function label(value) {
  if (value == null) return null
  if (typeof value !== 'string' || value.length > 256) throw new Error('Invalid provider metadata')
  return value
}

export async function createInferenceReceipt(endpoint, body, data, capture, crypto = globalThis.crypto) {
  if (!routes.has(endpoint) || typeof body !== 'string' || typeof data?.reply !== 'string')
    throw new Error('Invalid chat result')
  const declaredManifestSha256 = capture?.manifestDigest ?? null
  if (declaredManifestSha256 !== null && (typeof declaredManifestSha256 !== 'string' || !hex.test(declaredManifestSha256)))
    throw new Error('Invalid declared manifest digest')
  const request = await createReceipt(encode(body), crypto)
  const reply = await createReceipt(encode(data.reply), crypto)
  const record = { schema: INFERENCE_SCHEMA, scope: 'unsigned-client-observation',
    endpoint, request, reply, reportedModel: label(data.model),
    reportedProvider: label(data.provider), declaredManifestSha256 }
  return { record, receipt: await createReceipt(encode(JSON.stringify(record)), crypto) }
}

// Always overwrite similarly named server properties. Receipt failure does not discard the reply.
export async function attachLocalEvidence(data, endpoint, body, capture, crypto = globalThis.crypto) {
  if (!data || typeof data.reply !== 'string') throw new Error('Invalid chat response')
  const response = { ...data, localEvidence: null, localEvidenceError: null }
  if (capture) {
    try { response.localEvidence = await createInferenceReceipt(endpoint, body, data, capture, crypto) }
    catch { response.localEvidenceError = 'Unable to create local commitment (invalid metadata, size limit or secure context).' }
  }
  return response
}

export function downloadInferenceReceipt(receipt) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(receipt, null, 2) + '\n'], {type:'application/json'}))
  const a = document.createElement('a')
  a.href = url
  a.download = 'onchainai-inference-receipt.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
