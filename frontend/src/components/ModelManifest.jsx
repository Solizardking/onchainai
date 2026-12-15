import { useState } from 'react'
import { Link } from 'react-router-dom'
import { commitManifest } from '../lib/modelManifest.mjs'
const fields = [
  ['model', 'Model identifier'], ['revision', 'Pinned revision / digest'],
  ['artifact', 'Relative artifact path'], ['size', 'Artifact size in bytes'],
  ['sha256', 'Artifact SHA-256'], ['runtime', 'Runtime name/version']
]

export default function ModelManifest() {
  const [input, setInput] = useState({ source: 'huggingface', model: '', revision: '', artifact: '', size: '', sha256: '', runtime: '' })
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  function change(key, value) {
    setInput(prev => ({ ...prev, [key]: value }))
    setResult(null)
    setError('')
  }
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setResult(null)
    try {
      if (!/^[1-9][0-9]*$/.test(input.size)) throw new Error('Size must be a positive integer')
      setResult(await commitManifest({ ...input, size: Number(input.size) }))
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2) + '\n'], {type:'application/json'}))
    const a = document.createElement('a')
    a.href = url
    a.download = 'onchainai-model-manifest.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <section className="mx-auto max-w-3xl px-5 py-16">
    <p className="text-sm font-semibold tracking-widest text-[#9945FF]">ONCHAIN AI / MODELS</p>
    <h1 className="mt-3 text-4xl font-bold">Model provenance manifest</h1>
    <p className="mt-4 text-muted-foreground">Commit a pinned model artifact and runtime to a portable SHA-256 receipt. Enter independently obtained hashes; this tool does not fetch or verify model weights.</p>
    <form onSubmit={submit} className="mt-8 space-y-4 rounded-xl border bg-card p-6">
      <label className="block">Source<select disabled={busy} value={input.source} onChange={e => change('source', e.target.value)} className="mt-1 block w-full rounded border bg-background p-2"><option value="huggingface">Hugging Face</option><option value="ollama">Ollama</option></select></label>
      <p className="text-sm text-muted-foreground">{input.source === 'huggingface' ? 'Use owner/repo and a 40-character commit SHA.' : 'Use a named model with tag and sha256: followed by the manifest digest.'}</p>
      {fields.map(([key, label]) => <label key={key} className="block">{label}<input required disabled={busy} value={input[key]} maxLength={256} onChange={e => change(key, e.target.value)} className="mt-1 block w-full rounded border bg-background p-2 font-mono text-sm" /></label>)}
      <button disabled={busy} className="rounded bg-[#9945FF] px-4 py-2 font-semibold text-white disabled:opacity-50">Create local manifest</button>
      {error && <p role="alert">{error}</p>}
    </form>
    {result && <div className="mt-6 space-y-3"><pre className="overflow-x-auto rounded bg-muted p-4 text-xs">{JSON.stringify(result, null, 2)}</pre><button onClick={download} className="rounded border px-4 py-2">Download manifest</button></div>}
    <Link to="/model-passport" className="mt-6 inline-block underline">Open universal model passport</Link>
    <p className="mt-6 text-sm text-muted-foreground">Unverified metadata commitment only. Not a signed claim, registered model, verified weight file, formal proof or on-chain attestation.</p>
  </section>
}
