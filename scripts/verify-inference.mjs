import { open } from 'node:fs/promises'
import { webcrypto } from 'node:crypto'
import { verifyInferenceEnvelope, verifyDisclosedBytes } from '../frontend/src/lib/verifyInference.mjs'

async function bounded(path, max) {
  const handle = await open(path, 'r')
  try {
    const info = await handle.stat()
    if (!info.isFile() || info.size > max) throw new Error('Invalid or oversized file')
    const bytes = Buffer.alloc(max + 1)
    let total = 0
    while (total < bytes.length) {
      const {bytesRead} = await handle.read(bytes, total, bytes.length - total, null)
      if (!bytesRead) break
      total += bytesRead
    }
    if (total > max) throw new Error('File exceeds size limit')
    return bytes.subarray(0,total)
  } finally { await handle.close() }
}

try {
  const [file, expected, request, reply, ...extra] = process.argv.slice(2)
  if (!file || extra.length || Boolean(request) !== Boolean(reply))
    throw new Error('Usage: node scripts/verify-inference.mjs RECEIPT [EXPECTED_SHA256|-] [REQUEST_BYTES REPLY_BYTES]')
  const envelope = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await bounded(file,32768)))
  const result = await verifyInferenceEnvelope(envelope, expected && expected !== '-' ? expected : null, webcrypto)
  const disclosed = request ? await verifyDisclosedBytes(envelope, await bounded(request,2097152), await bounded(reply,2097152), webcrypto) : null
  console.log(JSON.stringify({...result, disclosed},null,2))
  if (!result.consistent || result.referenceMatches === false || (disclosed && (!disclosed.requestMatches || !disclosed.replyMatches))) process.exitCode = 1
} catch (error) {
  console.error(error.message)
  process.exitCode = 2
}
