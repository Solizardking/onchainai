import { open } from 'node:fs/promises'
import { webcrypto } from 'node:crypto'
import { createReviewRequest, verifyReviewRequest } from '../frontend/src/lib/reviewHandoff.mjs'

async function bounded(path,max) {
  const h = await open(path,'r')
  try {
    const stat = await h.stat()
    if (!stat.isFile() || stat.size > max) throw new Error('Invalid or oversized input file')
    const buffer = Buffer.alloc(max+1)
    let total = 0
    while (total < buffer.length) {
      const {bytesRead} = await h.read(buffer,total,buffer.length-total,null)
      if (!bytesRead) break
      total += bytesRead
    }
    if (total > max) throw new Error('Input exceeds size limit')
    return buffer.subarray(0,total)
  } finally { await h.close() }
}
const json = async path => JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await bounded(path,262144)))
try {
  const [mode,...args] = process.argv.slice(2)
  if (mode === 'create' && args.length === 4) {
    const [passport,expected,policy,commit] = args
    console.log(JSON.stringify(await createReviewRequest(await json(passport),expected,await bounded(policy,2097152),commit,webcrypto),null,2))
  } else if (mode === 'check' && args.length === 4) {
    const [request,expected,passportDigest,policy] = args
    const result = await verifyReviewRequest(await json(request),expected,passportDigest,await bounded(policy,2097152),webcrypto)
    console.log(JSON.stringify(result,null,2))
    if (!result.requestMatches || !result.policyMatches) process.exitCode = 1
  } else throw new Error('Usage: create PASSPORT EXPECTED_PASSPORT_SHA POLICY_FILE DECLARED_COMMIT | check REQUEST EXPECTED_REQUEST_SHA EXPECTED_PASSPORT_SHA POLICY_FILE')
} catch (error) { console.error(error.message);process.exitCode=2 }
