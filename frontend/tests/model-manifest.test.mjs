import test from 'node:test'
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { buildManifest, commitManifest } from '../src/lib/modelManifest.mjs'
import { selectProvider, readAddress } from '../src/lib/walletIdentity.mjs'

const input = {source:'huggingface', model:'owner/model', revision:'a'.repeat(40), artifact:'model.gguf', size:4223361792, sha256:'b'.repeat(64), runtime:'llama.cpp@v1'}
test('canonical manifest stable across input order, digest binds revision and artifact', async () => {
  const first = await commitManifest(input, webcrypto)
  const second = await commitManifest(Object.fromEntries(Object.entries(input).reverse()), webcrypto)
  assert.deepEqual(first, second)
  for (const mutation of [{revision:'c'.repeat(40)}, {sha256:'c'.repeat(64)}, {size:1}, {runtime:'llama.cpp@v2'}]) {
    assert.notEqual((await commitManifest({...input,...mutation},webcrypto)).receipt.sha256, first.receipt.sha256)
  }
})
test('reject mutable and invalid inputs, accept pinned Ollama metadata', () => {
  for (const change of [{revision:'main'}, {artifact:'../model.gguf'}, {sha256:'unknown'}, {size:0}, {size:1.2}, {runtime:''}, {source:'unknown'}]) assert.throws(()=>buildManifest({...input,...change}))
  assert.equal(buildManifest({...input, source:'ollama', model:'owner/model:latest', revision:'sha256:'+'a'.repeat(64)}).source, 'ollama')
})
test('wallet discovery and address parsing do not request signatures', () => {
  const provider = {connect(){}, disconnect(){}, on(){}, removeListener(){}}
  assert.equal(selectProvider({phantom:{solana:provider}}),provider)
  assert.equal(selectProvider({solflare:provider}),provider)
  assert.equal(selectProvider({solana:provider}),null)
  assert.equal(readAddress({toBase58:()=> '1'.repeat(32)}),'1'.repeat(32))
  assert.equal(readAddress({toBase58:()=> '1'.repeat(33)}),'')
  assert.equal(readAddress({toBase58:()=> '0'.repeat(32)}),'')
  assert.equal(readAddress(null),'')
})
