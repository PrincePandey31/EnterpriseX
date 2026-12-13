# EnterpriseX architecture

```mermaid
flowchart TD
  Browser --> TLS[Caddy or Tailscale HTTPS]
  TLS --> Gateway[Nginx gateway]
  Gateway --> Web[Next.js]
  Gateway --> API[Express / JWT / RBAC]
  Gateway --> Docs[Static API contracts]
  API --> DB[(PostgreSQL + pgvector)]
  API --> Py[FastAPI processing]
  Py -. optional synthetic only .-> Gemini[Hosted embeddings]
  API -. optional synthetic only .-> Model[Hosted chat]
  Worker[BullMQ worker] --> DB
  Worker --> Redis[(Redis)]
```

Express owns business records, authorization and posting; FastAPI accepts scoped input over a service-token boundary and performs calculation/embedding only. Redis is a queue, not the source of truth. PostgreSQL outbox persists committed events; sandbox delivery is transactional. The internal data network has no published ports in normal deployment. Docker CI may use a separate loopback mapping. Nginx limits body sizes, supports streamed NDJSON and serves API docs. Public demo should use mock AI; use only synthetic data. Caddy/Tailscale add a proxy hop; Nginx currently discards inbound forwarded IPs, so rate limits may be shared across clients (conservative; not a per-user production limit).

## Data model (logical subset)
```mermaid
erDiagram
 ORGANIZATIONS ||--o{ BRANCHES : contains
 ORGANIZATIONS ||--o{ MEMBERSHIPS : assigns
 USERS ||--o{ MEMBERSHIPS : joins
 MEMBERSHIPS ||--o{ SESSIONS : authenticates
 BRANCHES ||--o{ DEPARTMENTS : contains
 BRANCHES ||--o{ WAREHOUSES : contains
 VENDORS ||--o{ PURCHASE_ORDERS : supplies
 PURCHASE_ORDERS ||--o{ PURCHASE_LINES : contains
 PURCHASE_ORDERS ||--o{ APPROVALS : requires
 PURCHASE_ORDERS ||--o| GOODS_RECEIPTS : receives
 GOODS_RECEIPTS ||--o{ RECEIPT_LINES : contains
 PRODUCTS ||--o{ STOCK_MOVEMENTS : tracks
 WAREHOUSES ||--o{ STOCK_MOVEMENTS : stores
 CUSTOMERS ||--o{ SALES_ORDERS : places
 SALES_ORDERS ||--o{ SALES_LINES : contains
 PURCHASE_ORDERS |o--o| INVOICES : billed
 SALES_ORDERS |o--o| INVOICES : billed
 INVOICES ||--o{ PAYMENTS : settles
 FINANCIAL_PERIODS ||--o{ JOURNAL_ENTRIES : includes
 JOURNAL_ENTRIES ||--o{ JOURNAL_LINES : contains
 ACCOUNTS ||--o{ JOURNAL_LINES : posts
 ORGANIZATIONS ||--o{ KNOWLEDGE_DOCUMENTS : owns
 KNOWLEDGE_DOCUMENTS ||--o{ KNOWLEDGE_CHUNKS : chunks
 KNOWLEDGE_CHUNKS ||--o| KNOWLEDGE_HOSTED_CHUNKS : indexes
 ORGANIZATIONS ||--o{ WORKFLOW_AGENT_RUNS : checkpoints
 ORGANIZATIONS ||--o{ WORKFLOW_OUTBOX : queues
 WORKFLOW_OUTBOX ||--o{ WORKFLOW_WORKER_EVENTS : attempts
```
All tenant-owned foreign keys include org_id where implemented; authorization further checks branch, department, warehouse or ownership. Diagram is logical, not an exhaustive schema. Migrations 001–004 are authoritative.

## Agent sequence
```mermaid
sequenceDiagram
 actor U as Warehouse operator
 participant A as Express API
 participant D as PostgreSQL
 U->>A: Inspect authorized purchase
 A->>D: Scoped order read
 U->>A: Propose receipt with UUID key
 A->>D: Persist AWAITING_APPROVAL
 A-->>U: Proposed steps and quantities
 U->>A: Approve or reject
 A->>D: Lock checkpoint; revalidate scope
 alt approved and valid
 A->>D: Receipt, stock, balanced journal, outbox in transaction
 else rejected or failed
 A->>D: Record terminal state; no partial posting
 end
 A-->>U: Stored outcome
```
