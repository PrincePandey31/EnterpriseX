# EnterpriseX – Integrated Enterprise Resource Planning System

## Project Overview

EnterpriseX is a full-stack, AI-enabled Enterprise Resource Planning (ERP) platform developed to integrate finance, procurement, inventory, vendor management, sales, invoicing, payments and business reporting into a centralized application.

The main objective of this project is to simplify enterprise operations while maintaining consistency between financial records, inventory movements and business transactions.

EnterpriseX combines modern web development, secure backend architecture, relational database management, Python-based financial processing, artificial intelligence, background job processing and containerized deployment.

The project was developed in eight phases covering fifteen technical hands-on assessments, from initial architecture to operational resilience and incident recovery.

---

## Project Links

| Resource | Link |
|---|---|
| GitHub Repository | [EnterpriseX](https://github.com/PrincePandey31/EnterpriseX) |
| Configured Public Demo | [EnterpriseX Application](https://laptop-gkpsj33c.tail744475.ts.net:10000) |
| API Documentation | [API Reference](https://laptop-gkpsj33c.tail744475.ts.net:10000/api-docs/) |
| CI/CD Pipeline | [GitHub Actions](https://github.com/PrincePandey31/EnterpriseX/actions) |
| Local Application | http://localhost:8080 |

The public demonstration uses Tailscale Funnel and requires the host machine, Docker and Tailscale to remain running. Public availability must be verified before demonstration.

---

## Table of Contents

- Project Objectives
- Key Features
- Technology Stack
- System Architecture
- User Roles
- Core ERP Modules
- Business Workflows
- AI and Agentic Engineering
- Database Architecture
- Project Structure
- Installation and Setup
- Environment Configuration
- Demo Accounts
- API Documentation
- Testing and Quality Assurance
- Security
- Docker Infrastructure
- CI/CD Pipeline
- Deployment
- Monitoring and Recovery
- Development Phases
- Limitations
- Future Enhancements
- Author

---

## Project Objectives

- Build an integrated enterprise management platform.
- Maintain consistency across finance, inventory, procurement and sales.
- Implement secure authentication and role-based authorization.
- Support purchase-to-pay and order-to-cash workflows.
- Automate double-entry accounting records.
- Prevent duplicate financial and inventory transactions.
- Provide business analytics and reporting.
- Integrate AI-assisted enterprise operations.
- Implement controlled agentic workflows with human approval.
- Build a reproducible Docker-based infrastructure.
- Establish automated testing and CI/CD quality gates.
- Demonstrate incident detection, rollback and recovery.

---

## Key Features

### Enterprise Management

- Centralized ERP dashboard.
- Permission-aware navigation.
- Multi-organization data isolation.
- Branch and department management.
- Warehouse-level authorization.
- Vendor and customer records.
- Purchase order management.
- Sales order management.
- Approval management.
- Inventory and stock movements.
- Invoice matching.
- Simulated financial payments.
- Business analytics and reporting.

### Financial Management

- Chart of accounts.
- Double-entry accounting.
- Journal entry validation.
- Financial period management.
- Configurable tax calculations.
- Financial reconciliation.
- Inventory valuation.
- Financial CSV exports.
- Automatic accounting journal posting.
- Transaction consistency verification.

### Artificial Intelligence

- Context-aware ERP assistant.
- Configurable Gemini API integration.
- Retrieval-Augmented Generation.
- PostgreSQL vector storage using pgvector.
- Document ingestion and chunking.
- Hosted embedding support.
- Deterministic mock AI provider.
- Source-grounded responses.
- Stateful agent workflows.
- Human approval checkpoints.
- AI evaluation and fallback mechanisms.

### Infrastructure and Reliability

- Dockerized application services.
- Redis and BullMQ background jobs.
- Nginx reverse proxy.
- Private database networking.
- Persistent database volumes.
- Health and readiness endpoints.
- Database backup and restoration.
- Operational monitoring.
- Automated incident simulation.
- GitHub Actions CI/CD.

---

## Technology Stack

| Category | Technology |
|---|---|
| Frontend | Next.js, React |
| Programming Languages | TypeScript, JavaScript, Python |
| UI Framework | Tailwind CSS |
| Backend | Node.js, Express.js |
| REST APIs | Express REST API |
| Python Service | FastAPI, Pydantic |
| Database | PostgreSQL |
| Database Access | node-postgres |
| Database Migrations | Versioned SQL migrations |
| Vector Storage | pgvector |
| Caching and Queues | Redis |
| Background Processing | BullMQ |
| Authentication | JWT |
| Password Security | scrypt |
| Authorization | RBAC and resource-level permissions |
| Input Validation | Zod, Pydantic |
| AI Provider | Google Gemini API |
| AI Testing | Deterministic mock provider |
| Agent Orchestration | Custom stateful workflow engine |
| JavaScript Testing | Vitest, Node.js Test Runner |
| API Testing | Supertest |
| Python Testing | pytest, HTTPX |
| Browser Testing | Playwright |
| API Documentation | OpenAPI, Swagger, Postman |
| Reverse Proxy | Nginx |
| HTTPS Infrastructure | Tailscale Funnel, Caddy configuration |
| Containerization | Docker, Docker Compose |
| Version Control | Git, GitHub |
| CI/CD | GitHub Actions |
| Development Environment | Visual Studio Code, PowerShell |

No local large language model or Ollama installation is required.

---

## System Architecture

EnterpriseX follows a modular service-oriented architecture. The frontend, primary backend, Python processing service and background worker have separate responsibilities.

```mermaid
flowchart TD
    U[Business Users] --> G[Nginx Gateway]

    G --> F[Next.js Frontend]
    G --> A[Express REST API]

    A --> AUTH[Authentication and Authorization]
    A --> ERP[ERP Business Modules]
    A --> AGENT[Agent Workflow Engine]

    AUTH --> DB[(PostgreSQL)]
    ERP --> DB
    AGENT --> DB

    A --> P[Python FastAPI Service]
    P --> FIN[Financial Processing]
    P --> EMB[Embedding Processing]

    A -. Optional .-> AI[Gemini API]
    EMB -. Optional .-> AI

    DB --> VECTOR[pgvector Storage]

    DB --> OUTBOX[Transactional Outbox]
    OUTBOX --> W[BullMQ Worker]
    W <--> R[(Redis)]
    W --> DB
    W --> INT[Sandbox Integrations]
```

### Frontend Layer

The frontend provides responsive dashboards for different business users. It communicates with the backend through authenticated REST APIs and displays information according to the user's permissions.

### Backend Layer

The Express backend is responsible for authentication, authorization, business rules, transaction management, financial posting, inventory consistency and API validation.

### Python Processing Layer

FastAPI provides financial calculations, reconciliation, reporting support, document processing and embedding generation.

### Database Layer

PostgreSQL acts as the authoritative system of record. Financial and operational data are stored using relational constraints and transactional operations.

### Background Processing Layer

Redis and BullMQ support asynchronous integration processing. PostgreSQL stores durable integration events so they remain recoverable even if Redis becomes unavailable.

---

## User Roles and Permissions

| Role | Responsibilities |
|---|---|
| ERP Administrator | System administration and access to all authorized modules |
| Finance Officer | Journals, invoices, financial reports and simulated payments |
| Procurement Officer | Vendors and purchase order management |
| Warehouse Operator | Goods receipt, inventory and stock movements |
| Sales User | Customers, sales orders and sales operations |
| Department Manager | Departmental approvals and business reporting |
| Isolated Organization Administrator | Demonstrates organization-level data isolation |

Authorization is enforced on the backend instead of relying only on frontend restrictions.

The authorization system considers:

- Organization membership.
- Branch access.
- Department access.
- Warehouse permissions.
- Module permissions.
- Financial approval limits.
- Resource ownership.
- Agent tool permissions.

---

## Core ERP Modules

### 1. Executive Dashboard

The executive dashboard provides a consolidated view of enterprise activities.

It includes procurement summaries, sales performance, inventory information, financial indicators and approval status according to the authenticated user's access.

### 2. Procurement Management

The procurement module manages vendor relationships and purchasing operations.

Features include:

- Vendor records.
- Purchase order records.
- Purchase order line items.
- Purchase approval workflows.
- Financial approval limits.
- Goods receipt.
- Vendor invoice matching.
- Procurement reporting.

### 3. Vendor Management

The vendor module maintains synthetic supplier information and purchasing relationships.

Vendor integrations include a controlled sandbox API for demonstrating external system communication.

### 4. Inventory Management

The inventory module records stock movements associated with purchasing and sales operations.

Features include:

- Product records.
- Warehouse-level stock.
- Goods receipt.
- Stock ledger.
- Sales fulfillment.
- Insufficient stock prevention.
- Moving weighted-average valuation.
- Inventory reconciliation.

### 5. Sales Management

The sales module supports customer records, sales orders, fulfillment, invoicing and simulated collections.

Sales transactions are connected with inventory and financial records.

### 6. Finance Management

The finance module provides financial processing and accounting operations.

Features include:

- Chart of accounts.
- Financial periods.
- Accounting journals.
- Debit and credit validation.
- Accounts payable.
- Accounts receivable.
- Invoice posting.
- Simulated payments and collections.
- Tax calculations.
- Financial reconciliation.

### 7. Approval Management

Approval workflows enforce role-based permissions and financial approval limits.

For example, a department manager with an approval limit of INR 50,000 can approve an eligible INR 24,000 purchase order but cannot approve an INR 60,000 purchase order.

### 8. Reporting and Analytics

The reporting module provides consolidated business information across finance, inventory, procurement and sales.

Reports are restricted according to organization and resource permissions. Financial reports can also be exported in CSV format.

### 9. Audit and Integration Management

Important business operations produce audit records that support traceability and incident investigation.

Integration events can be queued, processed asynchronously, retried and recovered through controlled operational procedures.

---

## Business Workflows

### Purchase-to-Pay Workflow

Purchase-to-pay is the principal business workflow implemented in EnterpriseX.

```mermaid
flowchart TD
    A[Purchase Order] --> B[Manager Approval]
    B --> C{Approval Allowed?}

    C -->|No| D[Reject Request]
    C -->|Yes| E[Approved Purchase Order]

    E --> F[Goods Receipt]
    F --> G[Update Stock Ledger]
    F --> H[Post Receipt Journal]

    G --> I[Vendor Invoice Matching]
    H --> I

    I --> J{Invoice Valid?}

    J -->|No| K[Reject Invoice]
    J -->|Yes| L[Post Vendor Invoice]

    L --> M[Accounts Payable]
    M --> N[Simulated Payment]
    N --> O[Financial Settlement]
    O --> P[Audit History]
```

The workflow connects procurement, inventory and accounting records.

Related changes within each transaction stage are committed together. If a stage fails, its incomplete database changes are rolled back.

Duplicate requests are controlled through idempotency checks, database constraints and transaction locking.

### Example Accounting Entries

For a purchase order valued at INR 24,000:

| Transaction | Debit Account | Credit Account | Amount |
|---|---|---|---:|
| Goods Receipt | Inventory | Receipt Accrual | INR 24,000 |
| Vendor Invoice | Receipt Accrual | Accounts Payable | INR 24,000 |
| Simulated Payment | Accounts Payable | Cash | INR 24,000 |

Every posted journal must contain equal debit and credit totals.

### Order-to-Cash Workflow

```mermaid
flowchart TD
    A[Sales Order] --> B[Order Confirmation]
    B --> C[Inventory Availability]
    C --> D{Sufficient Stock?}

    D -->|No| E[Reject Fulfillment]
    D -->|Yes| F[Goods Fulfillment]

    F --> G[Stock Movement]
    G --> H[Cost of Goods Sold]
    H --> I[Sales Invoice]
    I --> J[Accounts Receivable]
    J --> K[Simulated Collection]
    K --> L[Financial Settlement]
```

The system prevents fulfillment when sufficient stock is unavailable and maintains accounting consistency during supported sales operations.

---

## Inventory Valuation

EnterpriseX uses the moving weighted-average method for inventory valuation.

The weighted-average unit cost is calculated using the existing inventory value, incoming inventory value and total available quantity.

```text
Weighted Average Cost =

(Existing Quantity × Existing Unit Cost
 + Incoming Quantity × Incoming Unit Cost)
/
(Existing Quantity + Incoming Quantity)
```

This method allows the system to update inventory costs after goods receipt and calculate inventory-related accounting values during sales fulfillment.

Financial amounts are represented using integer minor units where appropriate to reduce floating-point calculation errors.

---

## AI and Agentic Engineering

EnterpriseX integrates artificial intelligence to support business users without making critical ERP operations dependent on a model provider.

### ERP AI Assistant

The assistant helps users understand authorized business information and provides contextual responses.

Supported capabilities include:

- Enterprise information assistance.
- Procurement and finance-related queries.
- Authorized business record retrieval.
- Source references.
- Structured AI response validation.
- User feedback.
- Provider failure handling.

### Retrieval-Augmented Generation

The retrieval system uses PostgreSQL and pgvector.

```mermaid
flowchart TD
    A[Authorized User Question] --> B[Permission Validation]
    B --> C[Query Embedding]
    C --> D[Vector Similarity Search]
    D --> E[Authorized Document Chunks]
    E --> F[Context Construction]
    F --> G[AI Provider or Mock Provider]
    G --> H[Output and Citation Validation]
    H --> I[User Response]
```

The knowledge pipeline includes:

- Document normalization.
- Text chunking.
- Embedding generation.
- Embedding version management.
- Tenant-scoped retrieval.
- Source validation.
- Hosted retrieval fallback.

Hosted embeddings use a configurable model supporting 768-dimensional vectors.

### AI Provider Configuration

EnterpriseX supports two primary operating modes:

| Mode | Description |
|---|---|
| Mock Provider | Deterministic responses for development, testing and demonstration |
| Gemini Provider | Optional hosted AI generation and embedding processing |

The mock provider allows core application development without API costs or local model downloads.

Hosted Gemini availability depends on the configured model, API credentials and available quota.

### Stateful Agent Workflow

The agent workflow uses explicit states and controlled tool execution.

```mermaid
stateDiagram-v2
    [*] --> Planning
    Planning --> Validation
    Validation --> AwaitingApproval
    Validation --> Failed

    AwaitingApproval --> Approved
    AwaitingApproval --> Rejected

    Approved --> Executing
    Executing --> Completed
    Executing --> Failed

    Completed --> [*]
    Failed --> [*]
    Rejected --> [*]
```

Before executing a consequential action, the agent validates the request, verifies permissions and requires human approval.

The workflow supports persisted checkpoints, rejection handling and duplicate action prevention.

### Agent Tools

The controlled tool interface includes capabilities such as:

- Inspecting purchase orders.
- Proposing goods receipt.
- Validating transaction data.
- Executing approved workflow actions.

The agent does not have unrestricted access to SQL, shell commands or arbitrary external systems.

### AI Security

AI-specific protections include:

- Tenant-aware retrieval.
- Tool allowlists.
- Input and output validation.
- Prompt injection checks.
- Source citation validation.
- Human approval for consequential actions.
- Provider timeouts.
- Bounded retry behavior.
- Configurable AI feature flags.
- Sensitive information minimization.

---

## Database Architecture

EnterpriseX uses PostgreSQL with versioned SQL migrations and parameterized database queries.

### Main Data Entities

| Entity | Purpose |
|---|---|
| Organizations | Tenant isolation |
| Users | Authentication and user management |
| Sessions | Refresh sessions and revocation |
| Branches | Organizational branch records |
| Departments | Departmental authorization |
| Warehouses | Inventory locations |
| Vendors | Supplier information |
| Customers | Customer information |
| Products | Product catalog |
| Purchase Orders | Procurement transactions |
| Purchase Lines | Purchase order products and quantities |
| Goods Receipts | Incoming inventory |
| Stock Movements | Inventory transaction history |
| Sales Orders | Sales transactions |
| Sales Lines | Sales order products and quantities |
| Invoices | Billing and invoice records |
| Payments | Simulated financial settlement |
| Accounts | Chart of accounts |
| Journal Entries | Financial transactions |
| Financial Periods | Accounting period controls |
| Approvals | Business approval records |
| Knowledge Documents | AI knowledge sources |
| Document Chunks | Retrieval data and embeddings |
| Workflow Outbox | Durable integration events |
| Audit Records | Operational history |

### Database Migrations

```text
apps/backend/db/migrations/
├── 001_erp.sql
├── 002_hosted_retrieval.sql
├── 003_workflow.sql
└── 004_outbox_worker.sql
```

Migration checksums are stored in PostgreSQL to prevent accidental modification of previously applied migrations.

Database integrity is maintained through constraints, transactions, locking, parameterized queries and explicit workflow validation.

---

## Project Structure

```text
EnterpriseX/
│
├── apps/
│   ├── backend/
│   │   ├── db/
│   │   │   ├── migrations/
│   │   │   ├── migrate.js
│   │   │   ├── seed.js
│   │   │   ├── reindex-hosted.js
│   │   │   └── worker-smoke.js
│   │   ├── src/
│   │   │   ├── modules/
│   │   │   ├── config.js
│   │   │   └── worker.js
│   │   ├── test/
│   │   └── package.json
│   │
│   └── frontend/
│       ├── app/
│       ├── test/
│       └── package.json
│
├── services/
│   └── erp-processing/
│       ├── main.py
│       ├── knowledge.py
│       ├── benchmark.py
│       ├── tests/
│       └── requirements.txt
│
├── deploy/
│   ├── Dockerfile.node
│   ├── Dockerfile.processing
│   ├── nginx.conf
│   ├── nginx.phase7.conf
│   └── Caddyfile
│
├── scripts/
│   ├── phase5/
│   ├── phase6/
│   ├── phase7/
│   └── phase8/
│
├── docs/
│   ├── api/
│   ├── architecture/
│   ├── assessments/
│   ├── evidence/
│   ├── runbooks/
│   └── submission-checklist.md
│
├── artifacts/
├── backups/
│
├── .github/
│   ├── workflows/
│   │   └── quality.yml
│   └── CODEOWNERS
│
├── compose.yml
├── compose.phase2.yml
├── compose.phase7.yml
├── compose.ci.yml
├── compose.swagger.yml
├── compose.tls.yml
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

Runtime artifacts, environment files and database backups are generated locally and should not be committed to GitHub.

---

## Installation and Setup

### Prerequisites

Install the following software:

- Node.js 22 or newer.
- Python 3.10 or newer.
- Git.
- Docker Desktop or Docker Engine.
- Docker Compose.
- Visual Studio Code.

Python 3.11 or 3.12 is recommended for local development.

Ollama, GPU-based inference and local AI models are not required.

### Step 1: Clone the Repository

```powershell
git clone https://github.com/PrincePandey31/EnterpriseX.git

cd EnterpriseX

code .
```

For systems with limited C-drive storage:

```powershell
cd P:\

git clone https://github.com/PrincePandey31/EnterpriseX.git

cd EnterpriseX
```

### Step 2: Install Dependencies

```powershell
npm ci
```

To store the npm cache inside the project:

```powershell
npm ci --cache ".npm-cache"
```

### Step 3: Configure Environment Files

Create the required environment files using the repository examples and phase setup documentation.

```text
.env.phase2
apps/backend/.env
apps/frontend/.env.local
services/erp-processing/.env
```

Generate unique database credentials, JWT secrets and processing service tokens before starting the application.

---

## Environment Configuration

### Database Configuration

File: `.env.phase2`

```env
ERP_DB_PASSWORD=REPLACE_WITH_RANDOM_HEX_PASSWORD
```

Use the same database password in the backend database connection URL.

### Backend Configuration

File: `apps/backend/.env`

```env
PORT=5000
HOST=127.0.0.1
NODE_ENV=development

DATABASE_URL=postgresql://enterprisex:YOUR_DB_PASSWORD@127.0.0.1:5546/enterprisex

JWT_SECRET=YOUR_RANDOM_JWT_SECRET
DEMO_MODE=false
DEMO_PASSWORD=YOUR_PRIVATE_DEMO_PASSWORD

WEB_ORIGIN=http://localhost:8080
SECURE_COOKIES=false

PROCESSING_URL=http://127.0.0.1:8015
PROCESSING_TOKEN=YOUR_RANDOM_PROCESSING_TOKEN

AI_ENABLED=true
AI_PROVIDER=mock
AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
AI_MODEL=
AI_API_KEY=
AI_TIMEOUT_MS=10000
AI_MAX_TOKENS=500

HOSTED_RETRIEVAL=false
ALLOW_SYNTHETIC_HOSTED_INDEX=false
```

### Python Service Configuration

File: `services/erp-processing/.env`

```env
PROCESSING_TOKEN=YOUR_RANDOM_PROCESSING_TOKEN

EMBED_PROVIDER=mock
EMBED_MODEL=
EMBED_API_KEY=
```

The processing token must match the token configured in the backend.

### Optional Gemini Configuration

To enable hosted AI generation, obtain an API key from [Google AI Studio](https://aistudio.google.com/apikey).

Update the backend environment:

```env
AI_ENABLED=true
AI_PROVIDER=openai-compatible
AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
AI_MODEL=YOUR_AVAILABLE_GEMINI_MODEL
AI_API_KEY=YOUR_GEMINI_API_KEY
```

For hosted embeddings:

```env
EMBED_PROVIDER=gemini
EMBED_MODEL=gemini-embedding-001
EMBED_API_KEY=YOUR_GEMINI_API_KEY
```

Use this embedding model only if it remains available for the configured API account and supports the required dimensions.

Enable hosted retrieval in the backend:

```env
ALLOW_SYNTHETIC_HOSTED_INDEX=true
HOSTED_RETRIEVAL=true
HOSTED_EMBED_VERSION=gemini:gemini-embedding-001:768:v1
```

With the local database and Python processing service running:

```powershell
npm run ai:reindex
```

Hosted indexing must only be performed on authorized synthetic demonstration data.

Never commit actual environment files, passwords, JWT secrets or API keys.

---

## Running EnterpriseX with Docker

Docker Compose is the recommended method for running the complete application.

### Validate Configuration

```powershell
docker compose `
  --env-file .env.phase2 `
  -f compose.yml `
  -f compose.phase7.yml `
  config --quiet
```

### Build Application Images

```powershell
docker compose `
  --env-file .env.phase2 `
  -f compose.yml `
  -f compose.phase7.yml `
  --parallel 1 build
```

### Start Application

```powershell
docker compose `
  --env-file .env.phase2 `
  -f compose.yml `
  -f compose.phase7.yml `
  up -d --wait
```

### Check Container Status

```powershell
docker compose `
  --env-file .env.phase2 `
  -f compose.yml `
  -f compose.phase7.yml `
  ps -a
```

### Seed Demo Data

For a local synthetic development environment:

```powershell
docker compose `
  --env-file .env.phase2 `
  -f compose.yml `
  -f compose.phase7.yml `
  exec -T api node apps/backend/db/seed.js
```

The seed operation creates initial demonstration records. Existing passwords and completed business transactions are not automatically reset.

### Open Application

```text
http://localhost:8080
```

---

## Running in Local Development Mode

Stop the full Docker application before switching to host-based development. Preserve all database volumes.

### Start PostgreSQL

```powershell
docker compose `
  --env-file .env.phase2 `
  -f compose.phase2.yml `
  up -d --wait
```

### Apply Migrations

```powershell
npm run db:migrate
```

### Seed Database

```powershell
npm run db:seed
```

### Start Python Processing Service

```powershell
cd services/erp-processing

python -m venv .venv

.\.venv\Scripts\python.exe -m pip install -r requirements.txt

.\.venv\Scripts\python.exe -m uvicorn main:app `
  --host 127.0.0.1 `
  --port 8015
```

### Start Backend

Open a separate terminal from the project root:

```powershell
npm run dev:api
```

### Start Frontend

Open another terminal:

```powershell
npm run dev:web
```

For direct frontend development, configure the backend web origin to match `http://localhost:3000`.

### Development URLs

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend | http://localhost:5000 |
| Python Service | http://localhost:8015 |
| FastAPI Documentation | http://localhost:8015/docs |
| PostgreSQL | 127.0.0.1:5546 |
| Docker Gateway | http://localhost:8080 |

---

## Demo Accounts

The application includes seven synthetic demonstration accounts.

| Role | Email |
|---|---|
| ERP Administrator | admin@enterprisex.example |
| Finance Officer | finance@enterprisex.example |
| Procurement Officer | procurement@enterprisex.example |
| Warehouse Operator | warehouse@enterprisex.example |
| Sales User | sales@enterprisex.example |
| Department Manager | manager@enterprisex.example |
| Isolated Organization Administrator | isolated@enterprisex.example |

### Demo Password

The initial demo password is configured through the `DEMO_PASSWORD` environment variable.

Authorized assessment reviewers can obtain the demonstration credentials privately from the project author.

The shared local password should not be published in this repository. Public demonstrations should use unique, restricted credentials.

### Demo Business Records

The synthetic demonstration database supports:

- Vendor records.
- Customer records.
- Product records.
- Warehouses.
- Purchase orders.
- Sales orders.
- Invoices.
- Approval requests.
- Financial accounts.
- Knowledge documents.

### Example Demonstration

1. Sign in as the department manager.
2. Review purchase order PO-001.
3. Approve the eligible purchase order.
4. Sign in as the warehouse operator.
5. Complete goods receipt.
6. Verify inventory changes.
7. Sign in as the finance officer.
8. Match and post the vendor invoice.
9. Process a simulated payment.
10. Verify the accounting journal and audit records.

Use an unprocessed demonstration order when repeating this workflow.

---

## API Documentation

EnterpriseX provides versioned REST APIs with OpenAPI documentation and a Postman collection.

### Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/auth/login` | User authentication |
| POST | `/api/v1/auth/refresh` | Refresh access session |
| POST | `/api/v1/auth/logout` | Revoke session |
| GET | `/api/v1/auth/me` | Current authenticated user |

### ERP APIs

| Method | Endpoint |
|---|---|
| GET | `/api/v1/modules` |
| GET | `/api/v1/modules/{module}` |
| GET | `/api/v1/reports/{module}` |
| POST | `/api/v1/finance/calculate/{kind}` |
| POST | `/api/v1/approvals/{id}/approve` |
| GET | `/api/v1/workflow` |
| POST | `/api/v1/workflow/action` |

### AI and Agent APIs

| Method | Endpoint |
|---|---|
| POST | `/api/v1/ai/ask` |
| POST | `/api/v1/ai/feedback` |
| POST | `/api/v1/workflow/agent` |
| POST | `/api/v1/workflow/agent/{id}/decision` |
| GET | `/api/v1/workflow/tools` |
| POST | `/api/v1/workflow/tools/inspect_purchase` |
| POST | `/api/v1/workflow/tools/propose_receipt` |

### Integration APIs

| Method | Endpoint |
|---|---|
| GET | `/api/v1/integrations` |
| POST | `/api/v1/integrations/outbox/{id}` |
| GET | `/api/v1/integrations/documents` |
| POST | `/api/v1/integrations/documents` |
| GET | `/api/v1/integrations/documents/{id}` |
| GET | `/api/v1/integrations/vendor-mock` |
| POST | `/api/v1/integrations/accounting/preview` |
| GET | `/api/v1/integrations/accounting/export` |

### Health APIs

| Method | Endpoint |
|---|---|
| GET | `/health` |
| GET | `/ready` |

### OpenAPI and Postman

```text
docs/api/openapi.json
docs/api/EnterpriseX.postman_collection.json
docs/api/agent-tools.json
```

The browser-based API reference is available at:

```text
http://localhost:8080/api-docs/
```

Optional Swagger UI:

```powershell
docker compose `
  --env-file .env.phase2 `
  -f compose.yml `
  -f compose.phase7.yml `
  -f compose.swagger.yml `
  up -d swagger
```

```text
http://localhost:8086
```

---

## Background Job Processing

EnterpriseX uses Redis and BullMQ for asynchronous integration processing.

```mermaid
flowchart LR
    A[Business Transaction] --> B[PostgreSQL Outbox]
    B --> C[BullMQ Queue]
    C --> D[Background Worker]
    D --> E{Processing Result}
    E -->|Success| F[Delivered]
    E -->|Failure| G[Bounded Retry]
    G --> D
    G --> H[Failed Event]
    H --> I[Controlled Recovery]
```

Features include:

- Durable event storage.
- Stable queue identifiers.
- Duplicate delivery protection for sandbox integrations.
- Bounded retry attempts.
- Failed event tracking.
- Worker audit records.
- Recovery after Redis interruption.

PostgreSQL remains the authoritative source for committed integration events.

---

## Docker Infrastructure

| Container | Responsibility |
|---|---|
| PostgreSQL | Database and vector storage |
| Redis | Queue and background processing |
| Migration | Apply SQL migrations |
| API | Express business backend |
| Processing | Python FastAPI |
| Worker | BullMQ background jobs |
| Frontend | Next.js application |
| Gateway | Nginx reverse proxy |

The infrastructure includes persistent storage, service dependency checks, health monitoring, private networks, resource limits and bounded container logs.

The standard Docker configuration exposes the gateway through local port 8080 while keeping internal database and service ports private.

---

## Testing and Quality Assurance

EnterpriseX includes automated tests across its business modules and infrastructure.

### Unit Tests

```powershell
npm run test:unit:all
```

### Phase-Specific Tests

```powershell
npm run test:core

npm run test:phase3

npm run test:phase4

npm run test:phase5

npm run test:phase7

npm run test:phase8
```

### API and Frontend Tests

```powershell
npm test
```

### Database Integration Tests

These tests require the local database configuration with port 5546 available. Run them against synthetic data only.

```powershell
npm run test:db

npm run test:workflow:db
```

### TypeScript Validation

```powershell
npm run typecheck
```

### Production Build

```powershell
npm run build
```

### Python Tests

```powershell
cd services/erp-processing

.\.venv\Scripts\python.exe -m pytest tests -q
```

### Browser Testing

```powershell
npx playwright install chromium

npm run test:e2e
```

The local browser installation is optional because GitHub Actions can execute browser tests on its hosted runner.

### AI Evaluation

```powershell
npm run ai:evaluate
```

The deterministic evaluation suite covers:

- Authorized source grounding.
- Invalid source references.
- Missing evidence.
- Conflicting records.
- Unauthorized data access.
- Provider failure handling.
- Structured output validation.
- Tool permission enforcement.
- Human approval requirements.
- Repeated action prevention.

Deterministic evaluation results do not represent live Gemini model accuracy.

### Security Tests

```powershell
npm run security:check

npm audit --audit-level=high
```

### Test Evidence

Test reports and assessment evidence are maintained in:

```text
docs/evidence/
artifacts/phase6/
artifacts/phase8/
```

Live integration and deployment results must be verified before reporting them as successful.

---

## Security Implementation

Security is an important part of the EnterpriseX architecture.

The project implements:

- JWT-based authentication.
- Refresh session rotation.
- Session revocation.
- Secure password hashing.
- Role-based access control.
- Organization-level data isolation.
- Resource-level authorization.
- Server-side input validation.
- Parameterized SQL queries.
- Request rate limiting.
- Origin validation.
- Secure cookie configuration.
- Audit history.
- AI tool allowlists.
- Prompt injection defenses.
- Environment-based secret management.
- Private database networking.
- HTTPS deployment support.

Financial and inventory operations use database transactions to reduce the risk of inconsistent records.

Sensitive information must never be stored in public source control.

---

## CI/CD Pipeline

EnterpriseX uses GitHub Actions to automate application verification.

Workflow configuration:

```text
.github/workflows/quality.yml
```

```mermaid
flowchart TD
    A[Git Push or Pull Request] --> B[Dependency Installation]
    B --> C[Unit Tests]
    B --> D[Security Checks]
    B --> E[Python Tests]
    B --> F[AI Evaluation]
    B --> G[TypeScript Validation]

    C --> H[Quality Gate]
    D --> H
    E --> H
    F --> H
    G --> H

    H --> I[Production Build]
    I --> J[Docker Integration]
    J --> K[Database Tests]
    J --> L[Worker Tests]
    J --> M[Browser Tests]

    K --> N[Test Evidence]
    L --> N
    M --> N
```

The pipeline is designed to validate application correctness, dependency security, database integration and end-to-end behavior.

GitHub Actions results are available in the repository's Actions section.

Branch protection, required reviews and release approval must be configured in GitHub repository settings.

---

## Deployment

EnterpriseX supports local containerized execution, temporary HTTPS demonstration and a separate cloud VM deployment configuration.

### Tailscale Funnel Deployment

Before exposing the application publicly, use synthetic data and replace shared administrative passwords with unique credentials.

Check existing tunnels:

```powershell
tailscale funnel status
```

Configure the public origin using an available supported HTTPS port:

```powershell
$dns = (tailscale status --json |
    ConvertFrom-Json).Self.DNSName.TrimEnd('.')

$url = "https://${dns}:10000"

$env:ERP_WEB_ORIGIN = $url
$env:ERP_SECURE_COOKIES = "true"
$env:ERP_NODE_ENV = "production"
$env:ERP_AI_PROVIDER = "mock"
$env:ERP_EMBED_PROVIDER = "mock"
$env:ERP_HOSTED_RETRIEVAL = "false"
```

Recreate the required services:

```powershell
docker compose `
  --env-file .env.phase2 `
  -f compose.yml `
  -f compose.phase7.yml `
  up -d --force-recreate --wait api gateway
```

Enable the tunnel if port 10000 is available:

```powershell
tailscale funnel --bg --https=10000 8080
```

Verify deployment:

```powershell
tailscale funnel status

curl.exe -i "$url/health"

curl.exe -i "$url/ready"
```

Configured EnterpriseX demonstration URL:

https://laptop-gkpsj33c.tail744475.ts.net:10000

The URL is only accessible while the host machine, Docker services and Tailscale Funnel are active.

### Cloud Deployment

A separate Caddy-based HTTPS configuration is included for cloud VM deployment.

```text
compose.tls.yml
deploy/Caddyfile
```

Independent cloud hosting requires a provisioned VM, configured DNS, secure environment files and verified network settings.

---

## Monitoring and Observability

Operational status can be checked using:

```powershell
npm run ops:status
```

The monitoring system reports available information about:

- Application health.
- Database readiness.
- AI requests.
- AI provider errors.
- Average AI latency.
- Reported token usage.
- AI fallback frequency.
- Pending integration events.
- Failed integration events.
- Agent workflow states.

Application and container logs support debugging and incident investigation.

Monitoring is currently operator-triggered rather than a continuous external alerting platform.

---

## Database Backup and Recovery

### Create Backup

```powershell
npm run ops:backup
```

Backups are stored in:

```text
backups/
```

The backup process creates a PostgreSQL archive with a SHA-256 checksum for integrity verification.

### Verify Restoration

```powershell
$backup = Get-ChildItem .\backups\*.dump |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1

npm run ops:restore-check -- "$($backup.FullName)"
```

The restoration drill uses a temporary database and verifies selected database constraints and financial consistency.

Database backups must not be committed to GitHub because they contain business records and authentication-related data.

---

## Incident Simulation and Operational Resilience

The final development phase introduces controlled failure scenarios and financial consistency verification.

### Integrity Checks

```powershell
npm run ops:integrity
```

The integrity checker verifies selected conditions related to:

- Unbalanced accounting journals.
- Negative inventory.
- Purchase order totals.
- Sales order totals.
- Goods receipt consistency.
- Stock movement consistency.
- Duplicate invoices.
- Payment consistency.
- Incomplete workflow requests.

### Incident Drill

```powershell
npm run ops:incident-drill
```

The incident drill creates an isolated synthetic database to test failure and recovery behavior without modifying the existing demonstration database.

### Incident Scenarios

| Scenario | Expected System Behavior |
|---|---|
| Ledger imbalance | Reject invalid accounting posting |
| Duplicate invoice | Prevent repeated posting |
| Insufficient inventory | Reject fulfillment |
| Closed financial period | Reject financial transaction |
| Partial workflow failure | Roll back incomplete changes |
| Unauthorized agent action | Deny execution |
| Integration failure | Apply bounded retries |
| AI provider outage | Fall back or fail safely |
| Inconsistent inventory | Detect reconciliation issue |
| Recovery verification | Confirm selected data invariants |

Generated reports are available in:

```text
artifacts/phase8/
```

The incident scenarios are controlled simulations rather than real production incidents.

---

## Development Phases

EnterpriseX was developed through eight structured phases covering fifteen mandatory assessments.

| Phase | Development Scope | Assessments |
|---|---|---|
| Phase 1 | Project initialization, frontend and backend architecture | 01–02 |
| Phase 2 | Database design, authentication and authorization | 03–04 |
| Phase 3 | Python financial processing, reporting and AI retrieval | 05–06 |
| Phase 4 | Business workflow engine, integrations and agentic AI | 07–08 |
| Phase 5 | Docker infrastructure and Git governance | 09–10 |
| Phase 6 | CI/CD, end-to-end testing and AI evaluation | 11–12 |
| Phase 7 | API documentation, monitoring and deployment | 13–14 |
| Phase 8 | Incident simulation and final capstone | 15 |

All eight development packages contain implementation code and supporting documentation.

Assessment completion requires successful local execution, verified evidence and technical review.

---

## Technical Assessments

| Assessment | Topic |
|---|---|
| 01 | ERP Frontend Architecture |
| 02 | ERP Backend Architecture |
| 03 | ERP Database Design |
| 04 | ERP Authorization |
| 05 | Python Finance Processing |
| 06 | FastAPI Business Reporting |
| 07 | Cross-Module Workflow Engine |
| 08 | ERP Integrations |
| 09 | Docker ERP Infrastructure |
| 10 | Git and Domain Governance |
| 11 | ERP CI/CD |
| 12 | ERP End-to-End Testing |
| 13 | ERP API Documentation |
| 14 | ERP Deployment |
| 15 | ERP Incident Simulation |

Assessment-specific documentation is available inside `docs/assessments/`.

---

## Git Workflow

The project follows feature-based development.

Example:

```powershell
git switch -c feature/new-erp-module

git add .

git commit -m "Implement new ERP module"

git push -u origin feature/new-erp-module
```

Before committing changes:

```powershell
git status

git diff --cached --stat

npm run security:check
```

Environment files, database backups, generated dependency folders and private credentials should remain excluded from source control.

---

## Troubleshooting

| Problem | Possible Solution |
|---|---|
| Database connection refused | Start PostgreSQL and verify the required port |
| Migration checksum mismatch | Restore the original migration without changing its recorded checksum |
| Port already in use | Check for an existing application process |
| Sign-in failed | Verify demo credentials, backend readiness and configured origin |
| Untrusted origin | Match WEB_ORIGIN with the actual frontend URL |
| Gemini configuration missing | Verify model name and API key in the correct environment file |
| Hosted indexing failed | Check FastAPI readiness, provider access and service token |
| Docker gateway unavailable | Inspect container health and gateway logs |
| Public URL unavailable | Verify Tailscale Funnel and host availability |
| GitHub Actions failure | Inspect the first failing workflow step |
| Insufficient disk space | Move supported caches and Docker storage to another drive |

Avoid deleting persistent database volumes or modifying previously applied migration files while troubleshooting.

---

## Known Limitations

EnterpriseX is an educational ERP implementation designed around synthetic business records.

Current limitations include:

- Business workflows primarily use seeded demonstration orders.
- Partial order fulfillment is not implemented.
- Real financial payment processing is not supported.
- Email and vendor integrations use sandbox implementations.
- The controlled tool interface is not a complete MCP server.
- AI evaluation primarily uses deterministic fixtures.
- Hosted Gemini functionality depends on external provider availability.
- Tax calculations are configurable simulations.
- Operational monitoring is primarily on demand.
- Some OpenAPI response schemas require further expansion.
- Tailscale deployment depends on the host machine remaining online.
- Live integration, CI/CD and deployment evidence require independent verification.

The application is not certified for production accounting, taxation or regulatory compliance.

---

## Future Enhancements

- Complete purchase and sales order creation interfaces.
- Partial goods receipt and partial fulfillment.
- Multi-currency accounting.
- Advanced financial statements.
- Automated tax policy management.
- Real payment gateway sandbox integration.
- Advanced demand forecasting.
- AI-assisted vendor recommendations.
- Inventory replenishment forecasting.
- Full MCP server integration.
- Continuous monitoring and alerting.
- Automated independent cloud deployment.
- Enterprise single sign-on.
- Advanced reporting dashboards.
- Mobile application support.

---

## Learning Outcomes

Through the development of EnterpriseX, I worked with full-stack development, backend architecture, relational database design, financial transaction consistency, authentication, authorization, artificial intelligence and containerized infrastructure.

This project helped me understand how different enterprise modules interact and why transaction safety, permission boundaries, automated testing and operational recovery are important in complex software systems.

It also provided practical experience with secure AI integration, retrieval-based applications, controlled agentic workflows, asynchronous job processing and CI/CD pipelines.

---

## Author

**Prince Pandey**

B.Tech – Computer Science and Engineering (Artificial Intelligence)

Medi-Caps University, Indore

GitHub: [PrincePandey31](https://github.com/PrincePandey31)

---

## Acknowledgement

This project was developed as part of the Orion LMS Technical Hands-on Project Assessment, focusing on advanced software engineering, enterprise application development, artificial intelligence and operational reliability.

---

## Conclusion

EnterpriseX demonstrates the integration of finance, procurement, inventory, sales and reporting into a centralized enterprise platform.

The project combines modular application development, secure business workflows, financial consistency, AI-assisted operations, automated testing and containerized infrastructure.

Its architecture emphasizes maintainability, authorization, transaction integrity and controlled failure recovery while providing a foundation for further enterprise-level development.

---

**EnterpriseX | Integrated Finance, Procurement, Inventory and Sales ERP**

Developed by Prince Pandey.
