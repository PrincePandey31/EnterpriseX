# Phase 1 – Assessments 01 and 02

## Design

Browser -> Next.js same-origin rewrite -> Express API -> domain catalog / AI provider adapter. Each module supplies its own fixture view and allowed roles. Express validates requests and enforces demo module restrictions. The provider receives only the current module's authorized rows; citations must resolve to supplied record IDs. A versioned prompt, bounded tokens, timeouts, retry, rate limit and request metadata establish the AI service boundary. The frontend uses React Query to separate cached data by role/module, and keeps assistant history only for the active view. It renders all AI output as text.

## Assessment 01 evidence

Demonstrate each role, filtering, loading/error states, responsive dashboard, assistant progress/cancel and feedback. Capture screenshots and actual frontend test output. Record live-provider evidence only if actually tested.

## Assessment 02 evidence

Demonstrate module list and data endpoint with a permitted role, forbidden module response (403), invalid AI payload (400), successful mock response and simulated provider failure. Capture test output. Show request IDs and sanitized audit metadata. Try disabling AI and confirm module GET remains available.

## Limitations / follow-up

The catalog is fixture-backed, not persistent. Demo roles are selected by the caller; real authentication, tenant/resource scope and approval limits must be added in Phase 2 before exposure. No write endpoints, real invoice calculations, vector retrieval, agent workflows or financial integrity claims yet. The mock adapter returns a fixed summary, not semantic Q&A. Source ID validation does not prove hosted model claims are true. Correction text is not stored, so feedback review needs further work. Dependency install, full builds and live provider calls need local verification. Assessment completion requires working implementation plus actual evidence and later integration of business behavior; do not mark both assessments fully complete based on the scaffold alone.
