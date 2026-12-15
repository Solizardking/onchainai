# Pinned-key reviewer response candidate

This offline, read-only verifier checks a candidate Ed25519 response to an
existing OnChainAI passport review request. It is not a live AXIOM/HADES API
contract, and no production reviewer keys are configured.

A response envelope contains exactly `record` and `signature`. The record
uses schema `onchainai/reviewer-response/v1` and the ordered fields emitted by
`canonicalResponse` in the public verifier: schema, role, requestSha256,
passportSha256, policySha256, verdict, issuedAt, expiresAt. The signature is
128 lowercase hexadecimal characters over the UTF-8 compact JSON of that
canonical record. Times are integer Unix seconds, with a maximum lifetime
of 24 hours and an exclusive expiry. No signature is created by the verifier.

Obtain the expected request and passport commitments, exact policy source,
reviewer role and trusted 32-byte raw Ed25519 public key through independently
authenticated channels. Never take the trusted key from the response itself.

```sh
node scripts/check-review-response.mjs response.json request.json EXPECTED_REQUEST_SHA EXPECTED_PASSPORT_SHA policy.lean AXIOM TRUSTED_RAW_PUBLIC_KEY_HEX
```

Exit 0 means the response signature, bindings and time window match the
supplied references. A signed FAIL or UNKNOWN can also return 0: inspect
reportedVerdict. Exit 1 means checks did not match; exit 2 means invalid
input or processing error. No exit authorizes certification or execution.
The caller must use a trustworthy clock. The verifier does not establish
reviewer independence, key ownership, revocation, actual proof validity,
or a live service's response semantics. Replay within the validity window
is possible; no state-changing operation uses this output.

Production intake requires approved endpoint, response schema, key rotation
and revocation policy, authenticated transport, independent review, and a
separate authorization gate. Tests use only ephemeral synthetic keys.
No private service implementation, real credentials, or transactions.
