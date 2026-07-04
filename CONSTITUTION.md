# The AI Sovereignty Constitution

### Biological Intelligence Protocol / On-Chain AI

## Preamble

This protocol exists to put working AI in the hands of an end user with zero
friction — no API key, no signup, no credit card — while ensuring that
whoever operates it, from a single researcher to an institution running it
at scale, never has to trade their future choices for that convenience.

The default inference backend of this project is a free, no-auth, 26-model
router (`zkrouter`, 110 models total, ZK privacy receipts on every response,
optional x402 upgrade for premium models). That is a technical detail. What
it represents is a principle: **inference should be available by default,
and dependency should always be a choice, never a precondition.** Everything
below explains why that distinction matters and how this codebase is built
to honor it.

This constitution is not a licensing document and not a legal instrument.
It is a statement of engineering values that governs how this protocol is
designed, extended, and defended against its own future contributors.

---

## Article I — Sovereignty Is the Precondition for Choice

Your AI sovereignty dictates your institution's future. Sovereignty is the
precondition for choice. Relinquishing sovereignty transfers the future
choices of your institution to others, who are likely to exploit it for
their gain and your loss.

**In this codebase:** the default inference path (`zkrouter/auto`) requires
no account with any single vendor. Nothing in the core pipeline — DNA
generation, document analysis, value assessment, the chat bot — is wired to
require a paid, single-source dependency to function. Paid providers
(OpenAI, Google) are optional upgrades, wired in as fallbacks behind the
free default, never as the only path. Anyone forking this repository keeps
the ability to run it, unmodified, on day one.

## Article II — Data Retention Is Your Treasure

Data retention is your treasure. Transfer it at your own peril. Your ability
to win is dictated by your ability to recognize and use your unique edges,
and you keep winning by compounding the underlying data to generate new
insights. Transferring that data hands over access to your pre-existing
winning plays and yields the means of production for new ones.

**In this codebase:** submissions, attestations, inference requests, and
value assessments are persisted in a database this protocol controls
(SQLite locally, Postgres in production) — not silently forwarded to a
third party as a side effect of calling a model. ZK privacy receipts attach
to every free-router response so that what was sent and what came back can
be verified without having to trust an opaque intermediary's retention
policy. When you extend this system, keep write paths pointed at
infrastructure you own, and treat any new third-party integration that
wants a copy of your data as a cost, not a convenience.

## Article III — Tokenmaxxing Hijacks Value Orientation

Tokenmaxxing hijacks your value orientation and decreases your
institutional fortitude and intelligence. The pursuit of high token usage
incentivizes disposable scripts over robust software — with the addictive
feeling of false progress. There is a reason why those selling tokens
refuse to charge based on value.

**In this codebase:** `zkrouter/auto` is chosen specifically because it
routes each query to the cheapest adequate model rather than the most
expensive one. Optimize this protocol for correct, maintainable outcomes —
attestations that verify, analyses that are reproducible, a bot that
answers the question asked — not for maximizing calls to a metered API.
If a feature can be done with a smaller model, a cache, or a deterministic
function instead of a model call, prefer that. Token volume is not a
success metric anywhere in this repository.

## Article IV — Controlling Your Weights Is Controlling Your Fate

Controlling your weights is controlling your fate. Weights are the
distilled form of hard-won, accumulated institutional knowledge. If you let
others control your weights, you are allowing them to migrate the alpha of
your business to theirs.

**In this codebase:** the router architecture is intentionally
provider-agnostic — `ZKRouterClient` and `AIIntegrationService` both accept
a `base_url` and `model` at the boundary, so the underlying model (free,
paid, or self-hosted) is a configuration value, not a hardcoded dependency.
As this protocol matures, any proprietary scoring logic, fine-tuning data,
or prompt engineering that constitutes real institutional knowledge belongs
in this repository, in the open, versioned — not laundered through a
vendor's fine-tuning dashboard where it becomes leverage for someone else's
roadmap.

## Article V — Sovereignty and Alpha Are Not in Tension

There is no contradiction between sovereignty and alpha. The architecture
that maximally preserves sovereignty is one that enables institutions to
own their tribal knowledge, and to compound it as alpha.

**In this codebase:** the free, no-auth default and the optional
paid/x402 upgrade path exist side by side by design. Choosing sovereignty
(the free router, self-hosted data, open weights configuration) costs
nothing in capability — every code path that works with a paid model works
identically with the free one, differing only in the `model` string passed
at the boundary. Treat "sovereign" and "capable" as the same requirement,
not a tradeoff to negotiate away under deadline pressure.

## Article VI — Do Not Let the Technical Be Politicized

Politicizing the technical issues involving sovereignty is what your
adversary wants. Techno-politicization is the wellspring of false
sovereignty. Techno-politicization drives decisions that seem to reduce
dependency, but ultimately limit agency — especially on the battlefield in
the West.

**In this codebase:** provider and model choices are made on measurable
grounds — availability, cost, latency, verifiability of output (ZK receipt
present or absent) — and recorded as such in `metadata.provider` and
`metadata.model` on every analysis result. Do not add or remove a backend
because of who makes it; add or remove it because it does or doesn't do the
job, and be able to point to the evidence.

## Article VII — Real Expertise Is Existential

Allowing politics or favoritism to determine your technical decisions
rewards whoever is best at politics, not whoever is right. Listen to those
closest to the problems, not those speaking most compellingly about them.

**In this codebase:** when a fallback fires (the free router is
unreachable, a response fails to parse, a model returns malformed JSON) the
code logs the concrete failure and degrades to a documented fallback
value — it does not paper over the failure with a more confident-sounding
default. Anyone changing this system should be someone who has read the
failure path, not just the happy path in the demo.

## Article VIII — Learn From What Has Actually Delivered

Learn from institutions that are winning or that have consistently
delivered. Institutions facing existential threats do not have the luxury
of making technical decisions based on political preferences.

**In this codebase:** the default backend was chosen because it was
verified working — 26 free-tier models confirmed reachable, no-auth
confirmed, as of the date recorded in this repository's history — not
because of who built it. Re-verify before you rely on a claim. Update this
document's assumptions when reality changes; do not let a stale claim of
"it works" survive past the point where it stopped being true.

## Article IX — A Track Record of Correctness Is the Only Signal

Only listen to institutions, countries, and people who have a proven record
of being right. A track record of correctness is the best and only signal
for future correctness. Judging something as right or wrong based on who
you like is exceedingly misguided.

**In this codebase:** every inference path that matters is built to leave
evidence — attestation PDAs on Solana, ZK receipts from the router, model
and provider fields on every stored result — precisely so that correctness
claims are checkable after the fact rather than taken on reputation. Extend
this protocol so that its own track record stays inspectable: prefer
verifiable outputs over impressive-sounding ones, every time.

---

## Closing

None of this is aspirational. It is why the default backend in this
repository requires nothing from the end user, why fallbacks are explicit
and logged rather than silent, and why the data this protocol produces is
stored where the protocol's own operator controls it. Sovereignty here is
not a slogan — it is the specific, boring, load-bearing engineering
decision to make the free path the default path, and the paid path an
upgrade you opt into with open eyes.
