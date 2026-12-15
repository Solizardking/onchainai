// Local integrity receipts, not signatures, attestations or inference proofs.
export const SCHEMA = 'onchainai/artifact-receipt/v1'
export const MAX_BYTES = 2 * 1024 * 1024

export async function createReceipt(bytes, crypto = globalThis.crypto) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength > MAX_BYTES)
    throw new Error('Expected at most 2 MiB of artifact bytes')
  if (!crypto?.subtle) throw new Error('Web Crypto requires a secure context (HTTPS or localhost)')
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return { schema: SCHEMA, algorithm: 'sha256', size: bytes.byteLength,
    sha256: Array.from(hash, b => b.toString(16).padStart(2, '0')).join('') }
}

export function parseReceipt(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).sort().join(',') !== 'algorithm,schema,sha256,size' ||
      value.schema !== SCHEMA || value.algorithm !== 'sha256' ||
      !Number.isSafeInteger(value.size) || value.size < 0 || value.size > MAX_BYTES ||
      typeof value.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(value.sha256))
    throw new Error('Invalid v1 artifact receipt')
  return value
}

export async function verifyReceipt(bytes, receipt, crypto = globalThis.crypto) {
  const expected = parseReceipt(receipt)
  const actual = await createReceipt(bytes, crypto)
  return actual.size === expected.size && actual.sha256 === expected.sha256
}
