# 🧬 Biological Intelligence: The Agentic Bridge for On-Chain Evolution

[![Solana](https://img.shields.io/badge/Blockchain-Solana-00FFA3?logo=solana&logoColor=white)](https://solana.com)
[![NVIDIA Evo2](https://img.shields.io/badge/AI-NVIDIA_Evo2--40b-76B900?logo=nvidia&logoColor=white)](https://build.nvidia.com)
[![Storage](https://img.shields.io/badge/Storage-Cloudflare_R2-F38020?logo=cloudflare&logoColor=white)](https://www.cloudflare.com/products/r2/)
[![License](https://img.shields.io/badge/Protocol-Open_Science-blue)](LICENSE)

## Revival milestone: artifact evidence

The [evidence workbench](/frontend/src/components/EvidenceWorkbench.jsx) at `/evidence`
creates and compares SHA-256 receipts for arbitrary local files up to 2 MiB.
It uses browser Web Crypto and does not upload artifact bytes, require a wallet,
or request a transaction. A matching receipt establishes only byte integrity,
not authorship, inference correctness, scientific validity, or chain finality.

Run the dependency-free regression tests with Node 22:
`node --test frontend/tests/*.test.mjs`.
The Flask process liveness endpoint is `GET /api/health`; it is not a readiness
check for model providers or chain services. The header supports explicitly initiated, address-only Phantom/Solflare wallet connections; no signatures or transactions are requested. This is not authenticated identity. AXIOM, HADES and on-chain receipt admission
are future integration milestones, not active certifications.

## Model provenance

Open `/model-manifest` to commit a Hugging Face model pinned to a 40-character
repository commit, or an Ollama model pinned to its manifest digest. The v1
manifest records source, model, revision, relative artifact path, byte length,
user-supplied SHA-256 and runtime identifier. The receipt hashes UTF-8 compact
JSON with the fixed field order emitted by the builder, not the pretty-printed
download envelope. No remote weights are fetched, validated or registered.
The wallet connector is independent of this unsigned local artifact.
No SAS attestation, authenticated identity, inference proof or certification is
claimed by this milestone.

## Chat inference receipts

In `/chat`, opt in before sending to create an unsigned local observation for a successful
Nemo Clawd, zkrouter or OpenRouter reply. The record commits to the UTF-8 JSON request body
exactly as serialized by the browser and the UTF-8 reply string, endpoint, provider-reported
model/provider labels and an optional user-declared model manifest SHA-256.
The outer receipt hashes the compact JSON record in builder field order.
It does not include raw request or response text. Hashes are not encryption and may permit
guessing predictable inputs. Both text commitments are limited to 2 MiB.
The request body is not necessarily the final upstream model input; provider labels and
declared model commitments are not independently checked. Nothing is signed, submitted
on-chain, or automatically stored beyond the current chat session. No inference correctness,
authorship, SAS attestation or AXIOM/HADES certification is established.

## Independent receipt checking and Lean policy candidate

The `/evidence` page checks v1 inference envelopes by rebuilding the canonical
record in fixed field order and recomputing its SHA-256. It can separately
compare a user-provided trusted digest. A self-consistent envelope alone is not
authenticated evidence.

Offline CLI (Node 22, no dependencies):
`node scripts/verify-inference.mjs receipt.json EXPECTED_SHA256`.
Use `-` instead of the reference if none is available. Optionally append two
files with exact request and reply bytes to check their commitments.
Exit 0 indicates requested integrity checks match, 1 a mismatch, 2 invalid input.
No successful exit implies certification or authenticated provenance.

`formal/OnchainAIEvidence.lean` specifies abstract Boolean admission and
certification gates, with six theorem declarations and axiom-report commands.
Run `lake env lean formal/OnchainAIEvidence.lean` using the pinned toolchain.
It is not a proof of SHA-256, JSON decoding, JS implementation refinement,
model execution, or AXIOM/HADES integration. Kernel CI must pass before
claiming the abstract policy is checked.

## Universal model passport

Open `/model-passport` with a v1 model manifest and an optional JSON array of up
to eight inference envelopes. The builder recomputes each commitment and rejects
duplicates or inference declarations that do not match the manifest digest.
Inference entries are sorted by digest before committing compact UTF-8 JSON
in builder field order. The optional external BitSOLvm artifact reference is a
user-declared SHA-256 of external bytes; it is not a BitSOLvm model ID, Merkle
proof, chain locator or attestation. No private Core code or fixtures are included.

The checker separates internal consistency from a separately supplied reference
digest. Neither establishes authorship, model execution, external artifact
availability or certification. The original Lean CI configuration failed before
kernel execution due to a missing Lake manifest; the corrected workflow must pass
before asserting the abstract policy is kernel-checked.

## Passport review handoff

See [review request format](docs/PASSPORT-REVIEW.md) for an offline, unsigned
handoff candidate. It requires a separately supplied passport digest and
commits the exact supplied Lean policy source bytes and declared Git revision.
The checker requires independently supplied request and passport references.
It never authenticates, certifies, submits, or authorizes execution.

The PR #11 Lean workflow passed on Lean 4.19.0, and its six abstract-policy
theorems reported no axioms. This is not executable refinement or AXIOM/HADES
certification.

## Pinned-key reviewer response

See [review response candidate](docs/REVIEW-RESPONSE.md) for offline
Ed25519 checking against a separately supplied reviewer public key, request
and passport digests, exact policy source, role and expiry. The result
reports a signed claim only; independent review, certification and execution
authorization always remain false. No production keys or live service
endpoint are configured.

## SAS passport devnet plan

See [SAS passport plan](docs/SAS-PASSPORT.md) for deterministic addresses and
read-only devnet account comparison. The proposed schema binds two digest
references without publishing raw model or inference data. No schema or
attestation has been created, and no transaction or execution is authorized.

## Unsigned SAS rehearsal

See [rehearsal instructions](docs/SAS-REHEARSAL.md) for a synthetic,
simulation-only credential/schema/attestation workflow with offline SDK tests.
No issuer or actual deployment is assumed.

## 🌌 The Vision

The **Biological Intelligence Protocol** is a revolutionary decentralized infrastructure that bridges high-performance **Biological Foundation Models (BFMs)** with the **Solana Blockchain**. By leveraging advanced AI, the protocol enables the generation, analysis, and immutable attestation of synthetic biological data—paving the way for autonomous life simulations, decentralized drug discovery, and verifiable genetic intelligence.

This isn't just a dApp; it's a **Biological Proof-of-Work** system where AI-generated genetic sequences are scored for biological utility and permanently anchored to the blockchain using the `$clawd` token.

---

## 🚀 Revolutionary Core Features

### 🤖 0. Zero-Config AI Bot (Default: Free, No-Auth Router)
Every AI feature in this protocol — the chat bot, document analysis, value
assessment — runs out of the box with **no API key, no signup, and no
credit card**. The default inference backend is [`zkrouter`](https://clawdrouter-zk.fly.dev),
a free-model router:
- **110 total models, 26 on the free tier** (verified 2026-07-03).
- **No API key required**: local-auth mode accepts any non-empty bearer token.
- **`zkrouter/auto`** picks the best cheap model per query automatically.
- **ZK privacy receipts** are attached to every response for verifiability.
- **Optional x402 paid upgrade** unlocks premium models — never required.
- OpenAI/Google keys, if set, are used only as an optional fallback.

Try it immediately at `POST /api/ai/chat` or the `/chat` page in the frontend.
See [`CONSTITUTION.md`](./CONSTITUTION.md) for the principles behind why the
free, sovereign path is the default and every paid path is opt-in.

### 🧠 1. Live NVIDIA NGC Inference (Evo2-40b)
Powered by the state-of-the-art **Evo2-40b** model, the protocol performs real-time nucleotide sequence "hallucinations." 
- **Predictive Sequencing**: Generates biologically plausible continuations of genetic seeds.
- **Deep Context**: Leverages 40 billion parameters trained on the entire genomic diversity of life.

### 🔬 2. Real-Time Agentic Bioinformatics
Every sequence generated is processed by an agentic pipeline that performs live scoring:
- **PAM Site Detection**: Real-time search for `NGG` protospacer adjacent motifs to verify CRISPR-Cas9 compatibility.
- **TATA-Box Motifs**: Programmatic identification of probable promoter sequences.
- **GC Content Analysis**: Precision calculation of thermal stability metrics.
- **Utility Scoring**: A weighted algorithm assessing the synthetic viability of the sequence.

### 🛡️ 3. Solana Attestation Service (SAS) Integration
We utilize the **Solana Attestation Service** to create an immutable link between AI inference and on-chain state.
- **Verifiable Proofs**: Every generation derives a unique **Attestation PDA**.
- **Schema-Based Truth**: Biological metrics are anchored against a standardized on-chain schema.
- **Revocable Credentials**: Advanced credential management for verified research contributors.

### ☁️ 4. Distributed Document Gallery (Cloudflare R2)
Protocol documentation and mission-critical whitepapers are hosted on **Cloudflare R2**, ensuring:
- **Censorship Resistance**: Distributed object storage for decentralized science (DeSci).
- **Global Availability**: S3-compatible documented assets served with high-performance edge delivery.

---

## 🛠️ The Agentic Pipeline

1.  **Generation**: User provides a genetic seed (e.g., `ACTGACTGACTGACTG`). The NVIDIA Evo2-40b model predicts the next 150 base pairs.
2.  **Scoring**: The Biological Agent analyzes the sequence for CRISPR potential and promoter strength.
3.  **Blockchain Sync**: Proof-of-Generation is broadcast to the Solana Devnet.
4.  **SAS Attestation**: The system derives an on-chain Attestation proof, permanently recording the biological validity of the result.

---

## 📦 Project Structure

```bash
├── backend/                # Flask API (Python)
│   ├── src/routes/data.py   # Biological Data Logic
│   └── main.py             # Server Entry Point
├── frontend/               # Protocol Frontend (React + Vite)
│   └── src/
│       ├── sas-client/     # Custom Solana Attestation Service Client
│       ├── components/     # Premium Cyberpunk UI Components
│       └── services/       # AI & Attestation Service Layer
└── docs/                   # Protocol Documentation
```

---

## ⚡ Quick Start

### 1. Prerequisite Configuration
The AI bot and document analysis work with **zero configuration** — the
default `zkrouter` backend needs no key. Optionally, create a `.env` in the
`backend/` directory (see `backend/.env.example`) to add DNA generation or
paid-model fallbacks:
```env
NVIDIA_API_KEY=nvapi-... # Your NGC API Key (only needed for /generate-dna)
SOLANA_RPC_URL=https://api.devnet.solana.com
CLOUDFLARE_S3_API_URL=https://...r2.dev
# OPENAI_API_KEY=sk-...   # optional fallback, not required
```

### 2. Launch the Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python main.py
```

### 3. Launch the Agentic Bridge
```bash
cd frontend
npm install
npm run dev
```

---

## 🧬 Why This Matters (The Revolution)

Traditional bioinformatics is siloed. Biological data is often unverified, and AI research is detached from execution. 

The **Biological Intelligence Protocol** solves this by:
1.  **DeSci (Decentralized Science)**: Open-sourcing the generation of genetic intelligence.
2.  **Immutability**: Ensuring that AI "hallucinations" in biology are tracked, hashed, and attested on-chain to prevent data poisoning.
3.  **Autonomous Life**: Providing the foundational "genetic code" for future TEE-secured AI agents that live and evolve on the blockchain using the `$clawd` utility token.

**We are writing the source code for the future of synthetic life.**

---

<div align="center">
  <p><i>A project built for the intersection of AGI, Biology, and Solana.</i></p>
</div>
