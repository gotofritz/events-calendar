# **Continuous Web Scraping Calendar Application Roadmap (Unified, Revised)**

## **Problem Statement**

Build a **distributed calendar application** that continuously scrapes events from 20+ public web sources, normalizes evolving schemas, deduplicates updates over time, and delivers real-time incremental updates to a reactive web interface.

### **Key Requirements**

- Reliable, continuous ingestion from heterogeneous sources
- Tolerance for schema drift and site breakage
- Stable canonical event identity across updates
- Low-latency incremental delivery to frontend
- Shared validation logic without frontend fragility
- "Kill switch" to stop all scraping and just view / edit collected data via the Svelte UI

---

## **High-Level Architecture**

```
[Svelte SPA] ←→ [Starlette API] ←→ [Configuration DB / Postgres]
        │
        ▼
[Prefect Orchestrator] → [Scraper Workers]
        │
        ▼
[Raw Event Store] → [dlt Normalization + Deduplication] → [Canonical Events Store]
        │
        ▼
[Change Feed] → [SSE API] → [Svelte SPA]
```

**Key Additions / Changes:**

- **Configuration DB** stores dynamic scraper definitions (URL, selectors, frequency, tags, enabled flag, versioning)
- **Svelte SPA** can edit scraper configurations via API
- Prefect flows read the latest configs at run-time instead of relying on static YAML files
- Scraper workers are fully **config-driven**

---

## **Component Overview**

```
                    ┌─────────────────────────┐
                    │      Svelte SPA         │
                    │  - Display events       │
                    │  - Edit scraper configs │
                    └─────────┬──────────────┘
                              │
                  Config CRUD │ GET/POST/PUT/DELETE
                              ▼
                    ┌─────────────────────────┐
                    │    Starlette API        │
                    │  - Snapshot API         │
                    │  - Incremental SSE      │
                    │  - Config management    │
                    │  - msgspec validation   │
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │ Configuration DB /     │
                    │ Postgres table          │
                    │  - Scraper definitions │
                    │  - Versioning / audit  │
                    └─────────┬──────────────┘
                              │
            Prefect reads configs at run-time
                              ▼
                    ┌─────────────────────────┐
                    │  Prefect Orchestrator   │
                    │  - Schedule scraper runs│
                    │  - Concurrency & retries│
                    │  - Read latest configs  │
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │   Scraper Workers       │
                    │  - HTTP / Playwright    │
                    │  - Dynamic config-driven│
                    │  - Rate-limited         │
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │   Raw Event Store       │
                    │  - Append-only          │
                    │  - Replayable           │
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │  dlt Normalization +    │
                    │  Deduplication          │
                    │  - Canonical events     │
                    │  - Versioning           │
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │ Canonical Events Store  │
                    │        Postgres         │
                    └─────────┬──────────────┘
                              │
                    ┌─────────┴──────────────┐
                    │  Change Feed / SSE API  │
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │      Svelte SPA         │
                    │ - Incremental updates   │
                    │ - Reactive calendar UI  │
                    └─────────────────────────┘

```

### **Key Architectural Decisions**

- Scraping, normalization, and serving are explicitly decoupled
- Raw scraped data is stored before transformation
- Canonical events are versioned, not overwritten
- Frontend consumes snapshots plus incremental updates, not raw DB reads

---

## **Component Roles**

| Component       | Role                                                             |
| --------------- | ---------------------------------------------------------------- |
| Prefect         | Scheduling, retries, concurrency control, failure classification |
| Scrapers        | Extract raw event data with minimal logic                        |
| Raw Event Store | Preserve original scraped payloads for replay and audit          |
| dlt             | Normalize schemas, deduplicate, version events                   |
| Postgres        | Store canonical events, history, metadata                        |
| Change Feed     | Emit small event deltas on canonical changes                     |
| Starlette       | Versioned API, snapshot queries, SSE transport                   |
| Svelte SPA      | Reactive calendar UI with incremental updates                    |

---

## **Component Descriptions**

### **Prefect Orchestrator**

**Primary Responsibility:**
Coordinate, schedule, and supervise scraping workflows.

**Key Duties:**

- Schedule scrapers on fixed intervals or event-driven triggers
- Control concurrency and rate limits per source or domain
- Classify failures (transient vs structural)
- Retry transient failures with backoff
- Surface scraper health, latency, and failure trends

**Explicitly Not Responsible For:**

- Data normalization
- Schema validation
- Deduplication

Prefect is concerned with _execution correctness_, not data correctness.

---

### **Scraper Workers (HTTP / Playwright)**

**Primary Responsibility:**
Extract raw event-related data from external websites as observed.

**Key Duties:**

- Fetch and navigate pages
- Handle pagination and interaction
- Extract raw fields and metadata
- Emit diagnostic signals (HTTP errors, DOM mismatches)

**Operational Characteristics:**

- Tiered approach (HTTP first, Playwright only when required)
- Proxy rotation and rate limiting enforced
- Minimal transformation logic

**Explicitly Not Responsible For:**

- Normalizing schemas
- Deduplicating events
- Validating business rules

Scrapers are intentionally _dumb and disposable_.

---

### **Raw Event Store**

**Primary Responsibility:**
Persist scraped data exactly as received for replay, audit, and recovery.

**Key Duties:**

- Store append-only raw payloads
- Preserve source context and timestamps
- Support offline replay and regression testing
- Provide a forensic trail for debugging scraper failures

**Characteristics:**

- Minimal schema
- Retention-based cleanup
- Not queried by frontend or API

This layer exists to **absorb scraper unreliability** without data loss.

---

### **Postgres Database**

**Primary Responsibility:**
Durable storage of canonical events, history, and metadata.

**Key Duties:**

- Store current canonical events
- Retain historical versions for audit and rollback
- Track schema versions, sources
- Serve optimized read paths for API queries

**Performance Strategy:**

- Indexed materialized views for calendar queries
- Partitioning for historical data
- Optional read replicas for scale

Postgres is the **system of record**, not a streaming engine.

---

### **Change Feed (Application-Level)**

**Primary Responsibility:**
Emit incremental, typed changes when canonical events change.

**Key Duties:**

- Observe inserts, updates, and cancellations
- Produce small delta payloads
- Decouple real-time delivery from database queries

**Design Constraints:**

- Transport-agnostic
- SSE initially, extensible to WebSockets or brokers

This layer prevents tight coupling between frontend and database internals.

---

**Starlette API**

**Primary Responsibility:**
Expose canonical events to the frontend in a versioned, type-safe way, **and provide a CRUD interface for scraper configurations**.

**Key Duties:**

- Serve snapshot and incremental event queries
- Serialize events to JSON using **msgspec models**
- Enforce type validation on all API outputs
- Optionally generate JSON Schema from msgspec models for frontend validation
- Maintain backward-compatible schema evolution
- **Expose endpoints for configuration management:**
  - `GET /scrapers` → list all scrapers
  - `POST /scrapers` → add new scraper
  - `PUT /scrapers/:id` → update scraper
  - `DELETE /scrapers/:id` → disable scraper

- Validate configuration fields (selectors, frequency, URL) before storing in DB

**Design Principles:**

- API is the contract boundary; frontend relies on msgspec-driven models
- Unknown or new fields are ignored to prevent frontend breakage
- Configuration changes propagate safely to scrapers via Prefect

---

### **Svelte SPA (Amended for Editable Scraper Configs)**

**Primary Responsibility:**
Render an interactive, real-time calendar UI **and provide an interface to view and edit scraper configurations**.

**Key Duties:**

- Consume snapshot data and incremental updates from the Starlette API
- Apply incremental state changes efficiently for reactive calendar rendering
- Validate canonical events client-side for UX feedback
- Render efficiently for large event sets
- **Scraper configuration UI:**
  - List existing scrapers (fetched from API)
  - Add, edit, or disable scraper configurations
  - Edit fields such as URL, selectors, frequency, tags, source label
  - Optional preview or test run button to validate selectors
  - Form validation for URLs, XPath/CSS selectors, and frequency format
  - Persist changes via CRUD API calls to Starlette

**Resilience Measures:**

- Tolerates unknown or new fields in event data or configurations
- Partial updates do not trigger full rerenders
- Configuration changes are reflected safely in Prefect without restarting flows

---

## **Responsibility Summary (At a Glance)**

| Layer         | Owns Reliability | Owns Correctness | Owns Compliance |
| ------------- | ---------------- | ---------------- | --------------- |
| Scrapers      | ✓                | ✗                | ✗               |
| Raw Store     | ✓                | ✗                | ✗               |
| Normalization | ✗                | ✓                | ✓               |
| Database      | ✓                | ✓                | ✓               |
| API           | ✓                | ✓                | ✓               |
| Frontend      | ✗                | ✗                | ✗               |

---

## **Development and Deployment Strategy**

### **Development**

- Dockerized:
  - Postgres
  - Prefect

- Host-native:
  - Starlette API (hot reload)
  - Svelte SPA (HMR)
  - Playwright scrapers (headful debugging)

### **Production**

- Fully containerized
- Secrets managed per environment
- Cloud Postgres optional

---

## **Phased Implementation Plan**

### **Phase 1: Ingestion Reliability**

- Raw event store
- One HTTP scraper, one Playwright scraper
- Proxy rotation and rate limits enabled
- Replayable ingestion

**Goal:** Scraping failures are observable and non-destructive

---

### **Phase 2: Canonical Model, Deduplication, and Config Models**

- Define canonical event identity and versioning
- Implement deduplication logic
- **Define msgspec models** for canonical events and for **scraper configuration objects**
- Store scraper configurations in **Configuration DB / Postgres**
- Retain historical versions of events and configurations

## **Goal:** Stable, compliant, type-safe canonical data model, and dynamic scraper configuration

### **Phase 3: API Snapshot Layer and Config CRUD**

- Build Starlette API endpoints for snapshot queries (`GET /events?range=…`)
- Implement **scraper configuration CRUD API**
- Use **msgspec models** to:
  - Serialize canonical events
  - Validate API output
  - Serialize and validate configuration objects
  - Generate optional JSON Schema for frontend validation

- Ensure backward-compatible schema evolution
- No streaming yet; only snapshot queries

## **Goal:** Predictable, type-safe read performance with versioned API contracts and editable scraper configuration

### **Phase 4: Incremental Updates**

- Prefect flows read scraper configurations at run-time
- Application-level change feed emits incremental canonical event updates
- SSE transport delivers changes to frontend
- Frontend reacts to updates and supports dynamic configuration editing (enabled/disabled scrapers, frequency changes)

**Goal:** Real-time UX while supporting dynamic, safe scraper configuration changes

---

### **Phase 5: Scaling and Observability**

- Horizontal scraper scaling
- Metrics, logging, alerting
- Schema drift detection
- Load testing

**Goal:** Operational confidence

---

## **Testing, Monitoring, and Maintenance**

- Replayable scraper tests using raw HTML snapshots
- End-to-end pipeline tests
- Metrics:
  - Scrape success rate
  - Event churn
  - Deduplication effectiveness
  - Stream latency

- Runbooks for site breakage and schema rollback

---

## **Security and Compliance**

- Rate limiting at scraper and API layers
- Data sanitization during normalization
- Explicit data retention timelines
- Audit logs for data changes
