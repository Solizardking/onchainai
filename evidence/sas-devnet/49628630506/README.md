# SAS devnet rehearsal evidence — run 49628630506

The JSON receipt is the actual logged simulation stdout, with GitHub's per-line timestamp prefixes removed and a final LF. The manifest records the checked-out source commit, tree, workflow run and job, and SHA-256 of these extracted bytes. The successful job was inspected through the GitHub connector. This is not a hash of the original full log, a signature from GitHub, or independently authenticated evidence.

- Source: [37adbe2d06fd045c1253793a796b8a6f1665ffb0](https://github.com/Solizardking/onchainai/commit/37adbe2d06fd045c1253793a796b8a6f1665ffb0)
- [Workflow run](https://github.com/Solizardking/onchainai/actions/runs/49628630506) · [Job](https://github.com/Solizardking/onchainai/actions/runs/49628630506/job/152843269620)
- Result: SIMULATED_COMMITMENT_MATCH; three simulated accounts; 19,533 compute units; estimated 2,273,575 lamports including 5,000 fee lamports.
- The complete public stdout includes the approved public issuer address and its observed devnet balance. No private key or real model data is included.

From the repository root, run `node --test frontend/tests/sas-rehearsal-evidence.test.mjs` for offline receipt integrity and invariant checks. After locked dependencies are installed, `node --test scripts/sas-rehearsal.test.mjs` also checks SDK-derived addresses and size against this historical receipt. The SDK check uses a placeholder blockhash; it does not recreate the exact simulated transaction or replay RPC execution. The digest is an integrity pin, not authentication, and cannot prevent an authorized editor from changing all pins together. Review the original run independently.

Simulation only. No accounts were actually created, no transaction was signed or broadcast, and no rent or fees were paid. AXIOM/HADES certification, deployed executable correspondence, authenticated review and mainnet authorization remain unestablished.
