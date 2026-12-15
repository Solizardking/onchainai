import { useState } from 'react'
import { verifyInferenceEnvelope } from '../lib/verifyInference.mjs'

export default function InferenceVerifier() {
  const [json, setJson] = useState('')
  const [reference, setReference] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function verify(e) {
    e.preventDefault()
    setBusy(true); setError(''); setResult(null)
    try {
      if (json.length > 32768) throw new Error('Receipt exceeds 32 KiB text limit')
      setResult(await verifyInferenceEnvelope(JSON.parse(json), reference.trim() || null))
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  return <section className="mt-8 rounded-xl border bg-card p-6">
    <h2 className="text-xl font-semibold">Check inference receipt</h2>
    <p className="mt-2 text-sm text-muted-foreground">Rebuild the canonical record locally. Supply a separately trusted digest if available.</p>
    <form onSubmit={verify} className="mt-4 space-y-4">
      <label className="block">Receipt JSON<textarea required disabled={busy} value={json} maxLength={32768} onChange={e=>{setJson(e.target.value);setResult(null);setError('')}} rows={7} className="mt-1 block w-full rounded border bg-background p-2 font-mono text-xs" /></label>
      <label className="block">Trusted reference SHA-256 (optional)<input disabled={busy} value={reference} maxLength={64} onChange={e=>{setReference(e.target.value);setResult(null);setError('')}} className="mt-1 block w-full rounded border bg-background p-2 font-mono text-xs" /></label>
      <button disabled={busy} className="rounded bg-[#9945FF] px-4 py-2 text-white disabled:opacity-50">Check receipt</button>
    </form>
    {error && <p role="alert" className="mt-3 text-sm">{error}</p>}
    {result && <div role="status" className="mt-4 space-y-2 text-sm">
      <p>{result.consistent ? 'Record digest matches the supplied envelope.' : 'Record digest mismatch.'}</p>
      <p>{result.referenceMatches === null ? 'No independent reference supplied.' : result.referenceMatches ? 'Matches supplied reference digest.' : 'Does not match supplied reference digest.'}</p>
      <p className="break-all font-mono text-xs">{result.computedSha256}</p>
      <p>Integrity only. No authenticated provider, model execution, formal certification or blockchain status established.</p>
    </div>}
  </section>
}
