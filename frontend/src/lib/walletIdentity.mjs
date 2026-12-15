// Only discover injected providers; never request signatures or transactions.
export function selectProvider(browser) {
  const candidates = [browser?.phantom?.solana, browser?.solflare]
  return candidates.find(p => p && typeof p.connect === 'function' &&
    typeof p.disconnect === 'function' && typeof p.on === 'function' &&
    typeof p.removeListener === 'function') || null
}

export function readAddress(key) {
  const value = key?.toBase58?.()
  if (typeof value !== 'string' || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value)) return ''
  const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
  let n = 0n
  for (const char of value) n = n * 58n + BigInt(alphabet.indexOf(char))
  let count = 0
  while (n > 0n) { count++; n >>= 8n }
  return count + (value.match(/^1*/)[0].length) === 32 ? value : ''
}
