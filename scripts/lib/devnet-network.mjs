// Full cluster genesis hash, not the 32-character CAIP-2 reference.
// Source: https://edge.docs.solanalabs.com/clusters/available
export const DEVNET_RPC = 'https://api.devnet.solana.com'
export const DEVNET_GENESIS = 'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG'

export async function assertDevnet(connection) {
  const observed = await connection.getGenesisHash()
  if (observed !== DEVNET_GENESIS) {
    // Only log plausible public hashes; do not interpolate arbitrary RPC text.
    const safe = typeof observed === 'string' && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(observed)
      ? observed : 'invalid response'
    throw new Error(`Unexpected devnet genesis: expected ${DEVNET_GENESIS}; observed ${safe}`)
  }
  return observed
}
