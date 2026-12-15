import test from 'node:test'
import assert from 'node:assert/strict'
import { DEVNET_RPC, DEVNET_GENESIS, assertDevnet } from '../../scripts/lib/devnet-network.mjs'
const rpc = value => ({getGenesisHash:async()=>value})
test('exact full devnet genesis accepted',async()=>{
  assert.equal(DEVNET_RPC,'https://api.devnet.solana.com')
  assert.equal(DEVNET_GENESIS,'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG')
  assert.equal(await assertDevnet(rpc(DEVNET_GENESIS)),DEVNET_GENESIS)
})
test('truncated chain reference and other clusters rejected',async()=>{
  for(const hash of ['EtWTRABZaYq6iMfeYKouRu166VU2xqa1','5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d','4uhcVJyU9pJkvQyS88uRDiswHXSCkY3zQawwpjk2NsNY'])
    await assert.rejects(assertDevnet(rpc(hash)),/Unexpected devnet genesis/)
})
test('invalid and unavailable RPC responses fail closed',async()=>{
  await assert.rejects(assertDevnet(rpc('bad\nlog')), /observed invalid response/)
  await assert.rejects(assertDevnet(rpc(null)), /observed invalid response/)
  await assert.rejects(assertDevnet({getGenesisHash:async()=>{throw Error('RPC unavailable')}}),/RPC unavailable/)
})
