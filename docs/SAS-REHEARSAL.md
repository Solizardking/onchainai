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
