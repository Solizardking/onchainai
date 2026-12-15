# SAS model passport devnet plan

A separate proposed credential and schema commit two 32-byte digests:
passport record SHA-256 and review request record SHA-256. They are encoded as
two SAS VecU8 fields. The request digest interpreted as a public key is the
nonce, not a wallet or signer. One credential/schema/request tuple maps to one
deterministic PDA. Re-issuing the same request does not create a new PDA.

Install the existing locked workspace dependencies with npm ci at the root.
Use an explicitly reviewed issuer address and separately trusted digests:

```sh
node scripts/sas-passport.mjs plan ISSUER_ADDRESS PASSPORT_SHA256 REVIEW_REQUEST_SHA256
node scripts/sas-passport.mjs observe ISSUER_ADDRESS PASSPORT_SHA256 REVIEW_REQUEST_SHA256
```

The first command is entirely offline. The second only reads the public devnet
RPC, checks its reported genesis and fetches all three accounts in one finalized
snapshot. It compares owners, discriminators, credential authority, schema
layout/version/status, nonce, exact digest bytes, current signer authorization,
expiry against snapshot block time, and non-tokenized status. It returns a
commitment observation, not a certification or proof of inference. Missing
accounts are not proof of revocation; historical revocation and current
authorization are distinct. A paused schema or removed signer is conservatively
rejected. RPC trust, deployed binary parity, schema creation, authenticated
AXIOM/HADES decisions, actual transaction assembly/simulation and independent
review remain separate gates.

The CLI never creates keys, signs, requests funds, creates accounts, or sends
transactions. No issuer/schema is assumed deployed. The plan accepts digest
references only; it does not verify the source evidence itself. Tests cover
synthetic payload/account layouts; actual PDA SDK integration and live devnet
readback require a separate rehearsal.

Sources: vendored SAS program state and PDA helpers; official Solana SAS
documentation: https://solana.com/developers/docs/tools/attestations.

For synthetic transaction assembly and simulation only, see [SAS rehearsal](SAS-REHEARSAL.md).
