import { open } from 'node:fs/promises'
import { webcrypto } from 'node:crypto'
import { verifyReviewerResponse } from '../frontend/src/lib/reviewResponse.mjs'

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
  const args = process.argv.slice(2)
  if (args.length !== 7) throw new Error('Usage: RESPONSE REQUEST EXPECTED_REQUEST_SHA EXPECTED_PASSPORT_SHA POLICY_FILE ROLE TRUSTED_RAW_PUBLIC_KEY_HEX')
  const [response,request,requestSha256,passportSha256,policy,role,publicKey] = args
  const result = await verifyReviewerResponse(await json(response),await json(request),
    {requestSha256,passportSha256},await bounded(policy,2097152),{role,publicKey},Math.floor(Date.now()/1000),webcrypto)
  console.log(JSON.stringify(result,null,2))
  if (!result.accepted) process.exitCode = 1
} catch (error) { console.error(error.message);process.exitCode=2 }
