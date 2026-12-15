import { useState } from 'react'
import InferenceVerifier from './InferenceVerifier'
import { createReceipt, verifyReceipt, MAX_BYTES } from '../lib/evidence.mjs'

export default function EvidenceWorkbench() {
  const [file, setFile] = useState(null)
  const [expected, setExpected] = useState('')
  const [receipt, setReceipt] = useState(null)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(verify) {
    if (!file || busy) return
    setBusy(true)
    setReceipt(null)
    setStatus('')
    try {
      if (file.size > MAX_BYTES) throw new Error('Choose a file no larger than 2 MiB')
      const bytes = new Uint8Array(await file.arrayBuffer())
      if (verify) {
        if (expected.length > 4096) throw new Error('Receipt is too large')
        const match = await verifyReceipt(bytes, JSON.parse(expected))
        setStatus(match ? 'MATCH — artifact bytes agree with the supplied receipt.' : 'MISMATCH — artifact bytes do not agree with the supplied receipt.')
      } else {
        setReceipt(await createReceipt(bytes))
        setStatus('Local integrity receipt created.')
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Unable to process artifact')
    } finally {
      setBusy(false)
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(receipt, null, 2) + '\n'], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'onchainai-artifact-receipt.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <section className="mx-auto max-w-4xl px-5 py-16">
      <p className="text-sm font-semibold tracking-widest text-[#9945FF]">ONCHAIN AI / EVIDENCE</p>
      <h1 className="mt-3 text-4xl font-bold">Artifact evidence workbench</h1>
      <p className="mt-4 text-muted-foreground">Create and independently compare SHA-256 commitments for model manifests, research documents and proof receipts. Files are processed locally by your browser, not uploaded.</p>
      <div className="mt-8 rounded-xl border bg-card p-6 space-y-5">
        <label className="block font-medium">Artifact file (up to 2 MiB)
          <input type="file" disabled={busy} className="mt-2 block w-full text-sm" onChange={e => { setFile(e.target.files?.[0] || null); setReceipt(null); setStatus('') }} />
        </label>
        <button disabled={!file || busy} onClick={() => run(false)} className="rounded-md bg-[#9945FF] px-4 py-2 font-semibold text-white disabled:opacity-50">Create local receipt</button>
        {receipt && <div className="space-y-3">
          <pre className="overflow-x-auto rounded-lg bg-muted p-4 text-xs">{JSON.stringify(receipt, null, 2)}</pre>
          <button onClick={download} className="rounded-md border px-4 py-2">Download receipt</button>
        </div>}
        <label className="block font-medium">Existing receipt JSON
          <textarea value={expected} maxLength={4096} disabled={busy} onChange={e => { setExpected(e.target.value); setStatus(''); setReceipt(null) }} rows={5} className="mt-2 block w-full rounded-md border bg-background p-3 font-mono text-xs" placeholder="Paste a v1 receipt here" />
        </label>
        <button disabled={!file || !expected.trim() || busy} onClick={() => run(true)} className="rounded-md border px-4 py-2 font-semibold disabled:opacity-50">Compare artifact</button>
        <p role="status" aria-live="polite" className="break-words text-sm">{busy ? 'Hashing artifact…' : status}</p>
      </div>
      <p className="mt-6 text-sm text-muted-foreground">Scope: local byte integrity only. A matching hash does not prove authorship, model execution, scientific validity, Lean correctness, or an on-chain attestation. No wallet, signature, transaction or paid API is required.</p>
      <InferenceVerifier />
    </section>
  )
}
