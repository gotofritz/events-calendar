# **Continuous Web Scraping Calendar Application Roadmap (Unified & Revised)**

## **Problem Statement**

Build a **distributed calendar application** that continuously scrapes events from 20+ public web sources, normalizes evolving schemas, deduplicates updates over time, and delivers **real-time incremental updates** to a reactive web interface.

### **Key Requirements**

- Reliable, continuous ingestion from heterogeneous sources
- Tolerance for schema drift and site breakage
- Stable canonical event identity across updates
- Low-latency incremental delivery to frontend
- Shared validation logic without frontend fragility
- "Kill switch" to stop all scraping and just view/edit collected data via Svelte UI

---

## **High-Level Architecture**

```
[Svelte SPA] ←→ [Starlette API] ←→ [Configuration DB / Postgres]
        │
        ▼
[APScheduler Orchestrator] → [Scraper Workers]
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
- Orchestrator reads latest configs **at run-time**
- Scraper workers are fully **config-driven and disposable**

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
            Orchestrator reads configs at run-time
                              ▼
                    ┌─────────────────────────┐
                    │  APScheduler            │
                    │  - Schedule scraper runs│
                    │  - Concurrency control  │
                    │  - Retry/failure logging│
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │   Scraper Workers       │
                    │  - HTTP / Playwright    │
                    │  - Dynamic config-driven│
                    │  - Proxy & rate limits  │
                    │  - Sandboxed, disposable│
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │   Raw Event Store       │
                    │  - Append-only          │
                    │  - Replayable / audit   │
                    │  - Optional TTL & compress │
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │  dlt Normalization +    │
                    │  Deduplication          │
                    │  - Canonical events     │
                    │  - Schema evolution     │
                    │  - Validation           │
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │ Canonical Events Store  │
                    │        Postgres         │
                    │  - Versioning/history   │
                    │  - Indexed for queries  │
                    └─────────┬──────────────┘
                              │
                    ┌─────────┴──────────────┐
                    │  Change Feed / SSE API  │
                    │  - Delta updates        │
                    │  - Transport-agnostic   │
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │      Svelte SPA         │
                    │ - Incremental updates   │
                    │ - Reactive calendar UI  │
                    └─────────────────────────┘
```

---

## **Component Roles & Responsibilities**

| Component                             | Owns Reliability | Owns Correctness | Owns Compliance | Notes                                                                                                                   |
| ------------------------------------- | ---------------- | ---------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **Scraper Workers**                   | ✓                | ✗                | ✗               | Dumb, disposable; handles only fetching & raw extraction. Failures do not block the pipeline.                           |
| **Raw Event Store**                   | ✓                | ✗                | ✗               | Append-only storage; absorbs scraper unreliability; supports replay & audit.                                            |
| **dlt Normalization & Deduplication** | ✗                | ✓                | ✓               | Transforms raw events into canonical form; validates and deduplicates; ensures schema compliance.                       |
| **Postgres Database**                 | ✓                | ✓                | ✓               | Stores canonical events and history; system of record; Alembic migrations for schema evolution.                         |
| **API (Starlette)**                   | ✓                | ✓                | ✓               | Versioned API, snapshot + incremental updates, type-safe; manages scraper configuration CRUD.                           |
| **Frontend (Svelte SPA)**             | ✗                | ✗                | ✗               | Consumes snapshot + incremental updates; provides UI for calendar and scraper configuration edits.                      |
| **APScheduler Orchestrator**          | ✓                | ✗                | ✗               | Schedules scraper jobs and enforces concurrency; retries managed internally; not responsible for correctness of events. |

**Key Takeaways:**

- Reliability is mostly owned by **scrapers, raw store, orchestrator, and DB**
- Correctness and compliance are owned by **dlt, DB, and API**
- Frontend is purely a **consumer/UI layer**, not responsible for data integrity

## **Component Descriptions**

### **1. APScheduler Orchestrator (Lightweight Scheduler)**

**Primary Responsibility:**
Coordinate and schedule scraping workflows reliably without heavy infrastructure.

**Key Duties:**

- Schedule scraper runs based on dynamic DB configs
- Control concurrency and enforce basic rate limits
- Retry failed jobs with logging
- Surface basic execution logs

**Operational Characteristics:**

- Runs in-process with Starlette API (initially)
- Lightweight, minimal setup
- Defers complex distributed execution to **Prefect** in later phases

**Not Responsible For:**

- Normalizing or validating events
- Persisting scraped data
- Frontend updates

---

### **2. Scraper Workers (HTTP / Playwright)**

**Primary Responsibility:**
Fetch raw event data from external websites as observed.

**Key Duties:**

- Fetch and navigate pages, handle pagination/interactions
- Extract raw fields and metadata
- Emit diagnostic signals (HTTP errors, DOM mismatches)
- Tiered scraping: HTTP first, Playwright fallback for JS-heavy sites
- Enforce rate limits and optional proxy rotation

**Operational Characteristics:**

- Config-driven and disposable
- Failures logged but do not block pipeline
- Minimal transformation logic

**Not Responsible For:**

- Normalizing schemas
- Deduplicating events
- Validating business rules

---

### **3. Raw Event Store**

**Primary Responsibility:**
Persist scraped data exactly as received for replay, audit, and recovery.

**Key Duties:**

- Append-only storage of raw payloads
- Preserve source context, timestamps, and scraper version
- Support offline replay and regression testing

**Operational Characteristics:**

- Minimal schema
- Optional TTL-based cleanup or compression
- Not queried by frontend

**Not Responsible For:**

- Normalization or canonicalization
- Business logic validation

---

### **4. dlt Normalization & Deduplication**

**Primary Responsibility:**
Transform raw events into a **canonical, validated format**.

**Key Duties:**

- Normalize schemas from heterogeneous sources
- Deduplicate events across sources and time
- Track event versions
- Validate canonical data consistency

**Operational Characteristics:**

- Schema evolution tolerant
- Produces small, typed deltas for the change feed

**Not Responsible For:**

- Scraping or fetching data
- Direct frontend updates

---

### **5. Postgres Database (Canonical Events Store)**

**Primary Responsibility:**
Durable storage of canonical events, history, and metadata.

**Key Duties:**

- Store current canonical events
- Retain historical versions for audit and rollback
- Track schema versions via Alembic
- Serve optimized queries for API

**Operational Characteristics:**

- Indexed materialized views for calendar queries
- Partitioning for historical data
- Optional read replicas for scale

**Not Responsible For:**

- Scraping or normalization
- Incremental delivery (handled via change feed)

---

### **6. Change Feed / SSE API**

**Primary Responsibility:**
Emit incremental, typed changes when canonical events change.

**Key Duties:**

- Observe inserts, updates, and cancellations
- Produce small delta payloads
- Transport-agnostic (SSE initially, extensible to WebSockets)

**Not Responsible For:**

- Scraper orchestration
- Data persistence
- Frontend rendering

---

### **7. Starlette API**

**Primary Responsibility:**
Expose canonical events to the frontend in a **versioned, type-safe way**, and provide a CRUD interface for scraper configurations.

**Key Duties:**

- Serve snapshot and incremental event queries
- Serialize events to JSON using **msgspec models**
- Enforce type validation and optionally generate JSON Schema
- Maintain backward-compatible schema evolution
- Expose endpoints for configuration management:
  - `GET /scrapers` → list all scrapers
  - `POST /scrapers` → add new scraper
  - `PUT /scrapers/:id` → update scraper
  - `DELETE /scrapers/:id` → disable scraper

**Not Responsible For:**

- Scraping or direct event deduplication
- Frontend rendering

---

### **8. Svelte SPA (Frontend)**

**Primary Responsibility:**
Render an interactive, real-time calendar UI and allow **scraper configuration editing**.

**Key Duties:**

- Consume snapshot and incremental updates from API
- Apply incremental state changes efficiently
- Render efficiently for large event sets
- Display and edit scraper configurations: URL, selectors, frequency, tags, etc.
- Optional preview/test-run button for selectors
- Form validation for URLs, XPath/CSS selectors, and frequency format

**Operational Characteristics:**

- Tolerates unknown or new fields in event data
- Partial updates do not trigger full rerenders
- Changes reflected safely in orchestrator without restart

**Not Responsible For:**

- Fetching or scraping data
- Event deduplication or normalization
- Persistent storage

| Component         | Owns Reliability | Owns Correctness | Owns Compliance |
| ----------------- | ---------------- | ---------------- | --------------- |
| Scrapers          | ✓                | ✗                | ✗               |
| Raw Event Store   | ✓                | ✗                | ✗               |
| dlt Normalization | ✗                | ✓                | ✓               |
| Postgres Database | ✓                | ✓                | ✓               |
| API (Starlette)   | ✓                | ✓                | ✓               |
| Frontend (Svelte) | ✗                | ✗                | ✗               |

---

## **Phased Development Strategy (Merged & Optimized)**

| Phase                                         | Goal                                    | Key Actions / Features                                                                                                                                                                                                    | Deliverable                                                   |
| --------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| **Phase 0: MVP API + CLI Debug**              | Fast MVP with live data                 | - Starlette API serves `/events` JSON<br>- Minimal CLI helper to print events<br>- Scrape 1 source (HTTP first)<br>- Deduplicate in-memory<br>- Raw payloads stored locally                                               | Working API + CLI debug for single source                     |
| **Phase 1: Minimal Svelte frontend**          | Browser view of events                  | - Simple Svelte calendar or list<br>- Static refresh (no streaming)<br>- Consume `/events` JSON                                                                                                                           | Browser displays events                                       |
| **Phase 2: Canonical Model & Config DB**      | Stable event identity                   | - Define canonical ID strategy<br>- Implement deduplication<br>- Define msgspec models:<br> - `CanonicalEvent`<br> - `ScraperConfig`<br>- Introduce local config DB (SQLite / Postgres)<br>- Setup Alembic for migrations | Type-safe event & scraper config models; dynamic configs      |
| **Phase 3: API Snapshot & Config CRUD**       | Versioned API & dynamic scraper configs | - Starlette API endpoints:<br> - `GET /events?range=…`<br> - `GET/POST/PUT/DELETE /scrapers`<br>- Validate API output with msgspec<br>- Optional JSON Schema generation for frontend                                      | Predictable, type-safe API; frontend can view & edit scrapers |
| **Phase 4: Incremental Updates & Scheduling** | Real-time updates                       | - APScheduler reads configs at run-time<br>- Emit incremental canonical updates via change feed<br>- SSE transport to frontend<br>- Frontend reacts to deltas<br>- Safe dynamic scraper configuration                     | Real-time UX; dynamic scraper management                      |
| **Phase 5: Multi-Source, Tiered Scraping**    | Scale scraping logic                    | - Extend scraper configs to multiple sources<br>- HTTP-first, Playwright fallback<br>- Rate limits & retries per source<br>- Scraper sandboxing for failure isolation                                                     | Multi-source scraping with controlled execution               |
| **Phase 6: Full Persistence & Versioning**    | Production storage                      | - Migrate raw + canonical stores → Postgres<br>- Deduplication & versioning fully persisted<br>- Historical events & configs tracked                                                                                      | Persistent canonical events and config history                |
| **Phase 7: Observability & Metrics**          | Operational confidence                  | - Metrics: scrape success, latency, deduplication rate, churn<br>- Logging & alerts for broken scrapers<br>- Schema drift detection<br>- Raw replay tests                                                                 | Observable, monitored pipeline                                |
| **Phase 8: Scaling & Orchestration**          | High availability                       | - Evaluate Prefect for distributed execution if APScheduler limits exceeded<br>- Horizontal scaling of scrapers/workers<br>- Optional API read replicas                                                                   | Scalable, resilient system                                    |
| **Phase 9: Full dlt Normalization Pipeline**  | Automated data model                    | - dlt pipeline for normalization, deduplication, versioning<br>- Raw → canonical → change feed fully automated<br>- Replay raw events as test harness                                                                     | Robust, production-ready, replayable pipeline                 |
| **Phase 10: Frontend Enhancements**           | Advanced UI                             | - Incremental updates in Svelte<br>- Calendar with filtering & search<br>- Visual indicators for updated/canceled events<br>- Safe config editing reflected in orchestrator                                               | Fully reactive, user-friendly frontend                        |

---

## **Security & Compliance Notes**

- API-level **rate limiting & CORS**
- Data sanitization in normalization
- Audit logs for changes
- Optional authentication for configuration endpoints
- Explicit data retention timelines

---

## **Observability & Maintenance**

- Replayable scraper tests using raw HTML snapshots
- End-to-end pipeline tests
- Metrics:
  - Scraper success/failure per site
  - Event churn
  - Deduplication effectiveness
  - Stream latency

- Runbooks for schema drift or site breakage

---

## **Key Architectural Decisions**

- Scraping, normalization, and serving are **decoupled**
- Raw scraped data is **append-only**, not overwritten
- Canonical events are **versioned**
- Frontend consumes **snapshots + incremental updates**, not raw DB reads
- **Alembic** for safe database migrations from Phase 2 onwards
- APScheduler for MVP; Prefect only if distributed execution is required
