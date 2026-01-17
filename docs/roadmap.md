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

| Phase                                                          | Goal                                            | Key Actions / Features                                                                                                                                                                                                                                                                                                                 | Output / Deliverable                                                       |
| -------------------------------------------------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| **Phase 0: CLI JSON MVP**                                      | Quickly see events                              | - Single Python script<br>- Scrape 1 source (HTTP first)<br>- Normalize to minimal canonical fields (`id`, `title`, `date`, `source`)<br>- Deduplicate in-memory<br>- Output JSON to CLI                                                                                                                                               | CLI prints events as JSON                                                  |
| **Phase 1: Minimal HTTP API + Ingestion Reliability**          | Serve events via HTTP; test scraping robustness | - Wrap Phase 0 in Flask / FastAPI API<br>- Serve `/events` JSON<br>- Add **raw event store**: append scraped payloads to local JSON/SQLite<br>- Optional: add **Playwright scraper** for JS-heavy source<br>- Add **proxy rotation / rate limiting**<br>- Replayable ingestion                                                         | API serving JSON events; scraping failures logged but non-destructive      |
| **Phase 2: Simplified Svelte frontend**                        | Display events in browser                       | - Minimal Svelte app fetches `/events` JSON<br>- Simple list or calendar view<br>- Static refresh (no streaming yet)                                                                                                                                                                                                                   | Browser shows events from API                                              |
| **Phase 3: Canonical Model, Deduplication, and Config Models** | Stable, type-safe event model                   | - Define **canonical event identity** (`id` generation strategy)<br>- Implement **deduplication** (in-memory / local DB)<br>- Define **msgspec models**:<br> - `CanonicalEvent`<br> - `ScraperConfig`<br>- Introduce **local Configuration DB** (SQLite / small Postgres)<br>- Retain historical versions of events and configurations | Stable, type-safe event and scraper config models; dynamic scraper configs |
| **Phase 4: API Snapshot Layer and Config CRUD**                | Serve canonical events with versioned API       | - Build **Starlette API** endpoints:<br> - `GET /events?range=…` (snapshot)<br> - `GET/POST/PUT/DELETE /scrapers` (config CRUD)<br>- Validate API output with **msgspec models**<br>- Optionally generate JSON Schema for frontend<br>- Backward-compatible schema evolution                                                           | Predictable, type-safe API; frontend can view & edit scrapers              |
| **Phase 5: Incremental Updates**                               | Real-time updates                               | - Prefect flows read scraper configs at run-time<br>- Application-level **change feed** emits incremental canonical updates<br>- **SSE transport** delivers deltas to frontend<br>- Frontend reacts to updates<br>- Frontend allows enabling/disabling scrapers, changing frequency                                                    | Real-time UX; safe dynamic scraper configuration                           |
| **Phase 6: Multiple Sources + Config-Driven Scraping**         | Scale scraping logic                            | - Extend scraper configs to multiple sources<br>- Dynamic selection of HTTP vs Playwright scraper per source<br>- Enforce **rate limits / retry policies per source**                                                                                                                                                                  | Multi-source scraping with controlled execution                            |
| **Phase 7: Full Persistence and Versioning**                   | Production-ready storage                        | - Migrate **raw store + canonical store → Postgres**<br>- Deduplication & versioning fully persisted<br>- Historical versions of events & configs                                                                                                                                                                                      | Persistent canonical events and config history                             |
| **Phase 8: Observability, Logging, and Metrics**               | Operational confidence                          | - Add metrics on scraping success/failure, deduplication, latency<br>- Logging & alerts for broken scrapers<br>- Schema drift detection                                                                                                                                                                                                | Observable, monitored pipeline                                             |
| **Phase 9: Scaling and Orchestration**                         | High availability                               | - Prefect orchestrator handles concurrency, retries, and scheduling<br>- Horizontal scaling of scrapers/workers<br>- Optional read replicas for API                                                                                                                                                                                    | Scalable, resilient system                                                 |
| **Phase 10: Full dlt Normalization + Canonicalization**        | Automated, resilient data model                 | - Introduce **dlt pipeline** for normalization, deduplication, versioning<br>- Ensure raw → canonical → change feed fully automated<br>- Optional: replay raw events                                                                                                                                                                   | Robust, replayable, production-ready pipeline                              |
| **Phase 11: Frontend Enhancements**                            | Advanced UI                                     | - Incremental updates in Svelte<br>- Calendar, filtering, search<br>- Visual indicators of updated/canceled events<br>- Safe config editing reflected in Prefect                                                                                                                                                                       | Fully reactive, user-friendly frontend                                     |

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
