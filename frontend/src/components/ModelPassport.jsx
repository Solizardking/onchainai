import { useState } from 'react'
import { createPassport, verifyPassport } from '../lib/modelPassport.mjs'

export default function ModelPassport() {
  const [model,setModel] = useState('')
  const [inferences,setInferences] = useState('')
  const [external,setExternal] = useState('')
  const [existing,setExisting] = useState('')
  const [reference,setReference] = useState('')
  const [result,setResult] = useState(null)
  const [status,setStatus] = useState('')
  const [busy,setBusy] = useState(false)
  function change(setter,value) { setter(value);setResult(null);setStatus('') }
  async function run(verify) {
    setBusy(true);setStatus('');setResult(null)
    try {
      if (verify) {
        if (existing.length > 131072) throw new Error('Passport exceeds text limit')
        const checked = await verifyPassport(JSON.parse(existing),reference.trim() || null)
        setStatus(checked.consistent ? (checked.referenceMatches === null ? 'Self-consistent; no independent reference supplied.' : checked.referenceMatches ? 'Matches supplied reference digest.' : 'Reference digest mismatch.') : 'Passport commitment mismatch.')
      } else {
        if (model.length > 32768 || inferences.length > 131072) throw new Error('Input exceeds text limit')
        const ref = external.trim() ? {kind:'bitsolvm-external-artifact',sha256:external.trim()} : null
        setResult(await createPassport(JSON.parse(model),inferences.trim() ? JSON.parse(inferences) : [],ref))
        setStatus('Unsigned passport created locally.')
      }
    } catch (err) { setStatus(err.message) }
    finally { setBusy(false) }
  }
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(result,null,2)+'\n'],{type:'application/json'}))
    const a = document.createElement('a');a.href=url;a.download='onchainai-model-passport.json';a.click()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  const inputClass = 'mt-1 block w-full rounded border bg-background p-2 font-mono text-xs'
  return <section className="mx-auto max-w-4xl px-5 py-16">
    <p className="text-sm font-semibold tracking-widest text-[#9945FF]">ONCHAIN AI / PASSPORT</p>
    <h1 className="mt-3 text-4xl font-bold">Universal model passport</h1>
    <p className="mt-4 text-muted-foreground">Combine a model manifest and up to eight matching unsigned inference receipts. An optional external digest records a declaration, not proof of a Bitcoin or Solana anchor.</p>
    <div className="mt-8 space-y-4 rounded-xl border bg-card p-6">
      <label className="block">Model manifest JSON<textarea disabled={busy} rows={6} maxLength={32768} value={model} onChange={e=>change(setModel,e.target.value)} className={inputClass}/></label>
      <label className="block">Inference receipt array (optional)<textarea disabled={busy} rows={5} maxLength={131072} value={inferences} onChange={e=>change(setInferences,e.target.value)} className={inputClass} placeholder="[]" /></label>
      <label className="block">External BitSOLvm artifact SHA-256 (optional, unverified)<input disabled={busy} maxLength={64} value={external} onChange={e=>change(setExternal,e.target.value)} className={inputClass}/></label>
      <button disabled={busy || !model.trim()} onClick={()=>run(false)} className="rounded bg-[#9945FF] px-4 py-2 text-white disabled:opacity-50">Create passport</button>
      {result && <div className="space-y-3"><pre className="overflow-x-auto rounded bg-muted p-3 text-xs">{JSON.stringify(result,null,2)}</pre><button onClick={download} className="rounded border px-4 py-2">Download passport</button></div>}
    </div>
    <div className="mt-6 space-y-4 rounded-xl border bg-card p-6">
      <h2 className="text-xl font-semibold">Check an existing passport</h2>
      <label className="block">Passport JSON<textarea disabled={busy} rows={6} maxLength={131072} value={existing} onChange={e=>change(setExisting,e.target.value)} className={inputClass}/></label>
      <label className="block">Separately trusted passport SHA-256 (optional)<input disabled={busy} maxLength={64} value={reference} onChange={e=>change(setReference,e.target.value)} className={inputClass}/></label>
      <button disabled={busy || !existing.trim()} onClick={()=>run(true)} className="rounded border px-4 py-2 disabled:opacity-50">Check passport</button>
    </div>
    <p role="status" className="mt-4 text-sm">{busy ? 'Checking commitments…' : status}</p>
    <p className="mt-6 text-sm text-muted-foreground">Local metadata consistency only. Neither model weights, actual execution, author identity, external artifacts, chain finality nor AXIOM/HADES certification are verified.</p>
  </section>
}
