# Model passport mainnet release candidate

Scope: generic model artifact provenance and digest references only. No
biological schema changes, model execution claims, or certification claims.

The [devnet rehearsal log record](../evidence/sas/devnet-49628630506.json)
transcribes run [49628630506](https://github.com/Solizardking/onchainai/actions/runs/49628630506)
at exact source commit `37adbe2d06fd045c1253793a796b8a6f1665ffb0`. The payer balance was intentionally omitted.
This is an unsigned log record, not an independently authenticated attestation.
The simulation returned 19,533 compute units, 2,273,575 estimated lamports and
three matching simulated account layouts. No persistent devnet accounts were
created by the run. The estimate is not a mainnet quote.

## Registration preflight

SAS is already deployed on Solana mainnet. The intended first registration is
the new credential and schema only, with no synthetic attestation or real
passport issued. The existing devnet CLI stays devnet-only. The separate
mainnet preflight has no transaction construction, signing or broadcast code.

```sh
npm ci --ignore-scripts --no-audit --no-fund
node scripts/mainnet-sas-preflight.mjs MAINNET_ISSUER_PUBLIC_ADDRESS
```

Use an explicitly approved production authority; do not assume the devnet
issuer is authorized for mainnet. Output includes the proposed PDAs, strict
network genesis, program executable observation, account occupancy and rent
estimate for a single authorized signer. The preflight checks a system payer
against rent only. Transaction fees, exact message review, approved custody
and signature are separate requirements. Existing accounts block this
first-registration path rather than being overwritten. Output is not a
deployment authorization. Executable existence is not deployed binary parity.

## Release gates

1. Merge and pass CI for this release candidate.
2. Confirm the intended mainnet authority and authorized signer policy.
3. Independently verify the deployed SAS program identity and ABI, run the
   read-only preflight, and review the exact rent plus fee budget.
4. Prepare and independently review the exact credential/schema registration
   message and simulate it before signing. Obtain explicit owner approval
   for that message, authority and maximum cost.
5. Owner signs using their custody workflow; confirm finalized successful
   execution and independently read back the credential and schema bytes.
6. Register real, reviewed artifact commitments separately. No synthetic
   passport is issued on mainnet and no AXIOM/HADES claim is made without
   independently authenticated review evidence.

Current status: **not deployed**. Mainnet fees, payer, account vacancy,
deployed ABI parity, independent review and signing are not established.
The preflight only observes the fixed mainnet RPC and never spends funds.

References:
- https://solana.com/developers/docs/tools/attestations/quickstart/installation
- https://beta.docs.solanalabs.com/clusters/available
