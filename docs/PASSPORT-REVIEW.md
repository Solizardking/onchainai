# AXIOM / HADES review handoff candidate

This public, offline format is an unsigned request for review, not an implementation
of AXIOM or HADES admission. No private implementation is included.

## Prepare

Use the independently obtained passport record SHA-256, not merely the digest
inside the same untrusted file. Obtain the exact policy source bytes from a
reviewed Git revision, for example:

```sh
git show REVISION:formal/OnchainAIEvidence.lean > policy.lean
node scripts/review-handoff.mjs create passport.json EXPECTED_PASSPORT_SHA policy.lean REVISION > review.json
```

The declared revision is a metadata claim; the CLI does not establish Git
provenance. The request digest is the SHA-256 of the canonical compact JSON
record, not the pretty-printed envelope. Transfer the reference digest over a
separately trusted channel after human review. Do not publish private material
or raw inference inputs. The passport includes declared model metadata and
hashed inference observations; hashes do not guarantee confidentiality.

## Independently check

```sh
node scripts/review-handoff.mjs check review.json EXPECTED_REQUEST_SHA EXPECTED_PASSPORT_SHA policy.lean
```

The checker recomputes the passport, source commitment and request commitment.
Exit 0 means requested integrity checks match; 1 indicates a mismatch; 2
indicates malformed input or failed prerequisite. It always reports UNKNOWN,
unauthenticated, not independently reviewed, uncertified, and execution
unauthorized. It never checks chain state or performs external submissions.

## Remaining review gates

- Reviewer obtains source and policy bytes independently and checks revision.
- Reviewer replays the Lean kernel and records exact toolchain and axiom report.
- Reviewer separately authenticates evidence authors and evaluates applicable
  implementation refinement, weight integrity and actual inference execution.
- AXIOM and HADES maintainers explicitly approve an intake contract and issue
  independently authenticated, scope-limited review results.
- Any SAS write requires a separate approved transaction and chain readback.

No approval, live intake, proof of inference or certification is implied by
this request format.
