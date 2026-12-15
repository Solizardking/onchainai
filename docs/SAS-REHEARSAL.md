# SAS unsigned devnet rehearsal

Run after the SDK workflow succeeds. Use only an explicitly approved dedicated
devnet system account with sufficient existing balance; never supply a keypair,
private key, production wallet or real passport. The script uses fixed synthetic
digest inputs, builds all three creation instructions in memory, and refuses
existing target accounts. It does not return a serialized transaction.

```sh
npm ci --ignore-scripts --no-audit --no-fund
node --test scripts/sas-rehearsal.test.mjs
node scripts/sas-rehearsal.mjs plan DEDICATED_DEVNET_ISSUER
node scripts/sas-rehearsal.mjs simulate DEDICATED_DEVNET_ISSUER
```

Plan is offline. Simulate uses only the fixed public devnet RPC and verifies
its reported genesis. It checks payer and target accounts, estimates rent and
fees in lamports, and simulates the single unsigned message with signature
verification disabled. A successful result must also match the three simulated
account byte layouts and finite expiry. Simulation is not a transaction,
deployment, actual signer authorization, attestation or certification.
No funds move; insufficient existing balance blocks simulation. The script
never requests an airdrop, signs or broadcasts. RPC responses are trusted for
the rehearsal only; deployed binary parity and actual chain readback remain
separate. The SDK CI uses no live RPC or user wallet.

The issuer is intentionally not selected by this repository. Live execution
requires explicit owner selection and review; mainnet deployment is not part
of this milestone.

## Manual GitHub Actions rehearsal

After the workflow is merged to the default branch, use Actions → SAS devnet
unsigned simulation → Run workflow and supply an approved devnet public address.
The input and simulation output may be visible in public run metadata and logs;
use a dedicated public rehearsal address only. No secret or signing key should
be supplied. The workflow has read-only repository permissions, no wallet
credentials, and invokes the existing simulation-only CLI with synthetic data.
A failed or incomplete simulation is not deployment evidence. There is no
scheduled or automatic network simulation.

## Network identity correction

Run 49627955055 failed before simulation because the code compared the RPC
full genesis hash against the shortened CAIP-2 reference. Both SAS CLIs now
share a strict full-hash check against
`EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG` (see
https://edge.docs.solanalabs.com/clusters/available). The actual RPC value
from the failed run was not logged. The corrected run will report the verified
hash on completed simulation results and bounded diagnostics on mismatch.
No fallback to mainnet or truncated prefix matching is allowed.

## Historical successful simulation

[Run 49628630506 evidence](../evidence/sas-devnet/49628630506/README.md) preserves the exact extracted JSON stdout and source/run manifest. It records the successful synthetic devnet simulation at slot 533448487: 19,533 compute units, 2,273,575 estimated lamports and three matching simulated account layouts. CI checks the receipt's digest and offline SDK correspondence for addresses and sizes. This is historical simulation evidence, not a signed receipt or deployed attestation. No production activation or certification is established.
