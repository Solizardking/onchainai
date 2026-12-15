import test from 'node:test'
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { createReceipt, verifyReceipt, parseReceipt, MAX_BYTES } from '../src/lib/evidence.mjs'

const bytes = s => new TextEncoder().encode(s)
test('known SHA-256 vector and round trip', async () => {
  const receipt = await createReceipt(bytes('abc'), webcrypto)
  assert.equal(receipt.sha256, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  assert.equal(receipt.size, 3)
  assert.equal(await verifyReceipt(bytes('abc'), JSON.parse(JSON.stringify(receipt)), webcrypto), true)
  assert.equal(await verifyReceipt(bytes('abd'), receipt, webcrypto), false)
  assert.equal(await verifyReceipt(bytes('abc '), receipt, webcrypto), false)
})
test('empty bytes and binary input', async () => {
  const empty = await createReceipt(bytes(''), webcrypto)
  assert.equal(empty.sha256, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
  const data = new Uint8Array([0, 255, 1])
  assert.equal(await verifyReceipt(data, await createReceipt(data, webcrypto), webcrypto), true)
})
test('reject malformed and over-limit receipts', async () => {
  const receipt = await createReceipt(bytes('abc'), webcrypto)
  for (const bad of [null, [], {...receipt, schema:'v2'}, {...receipt, algorithm:'md5'},
    {...receipt, size:-1}, {...receipt, size:MAX_BYTES+1}, {...receipt, sha256:'bad'},
    {...receipt, certified:true}]) assert.throws(() => parseReceipt(bad))
  await assert.rejects(createReceipt(new Uint8Array(MAX_BYTES+1), webcrypto))
  await assert.rejects(createReceipt(bytes('abc'), {}))
})
