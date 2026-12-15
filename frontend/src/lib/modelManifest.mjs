import { createReceipt } from './evidence.mjs'
export const MODEL_SCHEMA = 'onchainai/model-manifest/v1'
const hex = /^[0-9a-f]{64}$/
const repo = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,95}\/[A-Za-z0-9][A-Za-z0-9_.-]{0,95}$/
const ollama = /^[A-Za-z0-9][A-Za-z0-9_.\/-]{0,190}:[A-Za-z0-9][A-Za-z0-9_.-]{0,95}$/

export function buildManifest(input) {
  const { source, model, revision, artifact, size, sha256, runtime } = input
  if (source !== 'huggingface' && source !== 'ollama') throw new Error('Unsupported source')
  if (typeof model !== 'string' || !(source === 'huggingface' ? repo : ollama).test(model)) throw new Error('Invalid model identifier')
  if (typeof revision !== 'string' || !(source === 'huggingface' ? /^[0-9a-f]{40}$/ : /^sha256:[0-9a-f]{64}$/).test(revision)) throw new Error('A pinned commit or manifest digest is required')
  if (typeof artifact !== 'string' || !/^[A-Za-z0-9_.\/-]{1,256}$/.test(artifact) || artifact.split('/').some(p => !p || p === '.' || p === '..')) throw new Error('Invalid relative artifact path')
  if (!Number.isSafeInteger(size) || size <= 0 || typeof sha256 !== 'string' || !hex.test(sha256)) throw new Error('Positive byte size and lowercase SHA-256 required')
  if (typeof runtime !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:+@/-]{0,127}$/.test(runtime)) throw new Error('Runtime name and version required')
  return { schema: MODEL_SCHEMA, source, model, revision, artifact, size, sha256, runtime }
}

export async function commitManifest(input, crypto = globalThis.crypto) {
  const manifest = buildManifest(input)
  const canonical = JSON.stringify(manifest)
  return { manifest, receipt: await createReceipt(new TextEncoder().encode(canonical), crypto) }
}
