# **Continuous Web Scraping Calendar Application Roadmap (Unified & Revised)**

## **Problem Statement**

Build a **distributed calendar application** that continuously scrapes events from 20+ public web sources, normalizes evolving schemas, deduplicates updates over time, and delivers **updates** to a reactive web interface.

### **Key Requirements**

- Reliable, continuous ingestion from heterogeneous sources
- Tolerance for schema drift and site breakage
- Stable canonical event identity across updates
- Low-latency incremental delivery to frontend (initially polling, eventually streaming)
- Shared validation logic without frontend fragility
- "Kill switch" to stop all scraping and just view/edit collected data via Svelte UI

---

## **High-Level Architecture**

```
[Svelte SPA] ←→ [Starlette API] ←→ [Postgres (Configs + Events)]
        │
        ▼
[APScheduler Orchestrator] → [Scraper Workers]
        │
        ▼
[Raw Data Table] → [dlt Pipeline] → [Canonical Events Table]
```

**Key Additions / Changes:**

- **Configuration DB** stores dynamic scraper definitions (URL, selectors, frequency, tags, enabled flag, versioning)
- **Svelte SPA** can edit scraper configurations via API
- Orchestrator reads latest configs **at run-time**
- Scraper workers are **hybrid**: Config parameters in DB, complex logic in Python modules.
- **Simplified Storage**: Raw and Canonical data reside in the same Postgres instance (separate tables/schemas).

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
                    │  - REST API (Events)    │
                    │  - Config management    │
                    │  - msgspec validation   │
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │ Postgres Database      │
                    │  - Scraper definitions │
                    │  - Raw JSON payloads   │
                    │  - Canonical Events    │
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
                    │  - Config parameters    │
                    │  - Python extraction    │
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │   Raw Data (Postgres)   │
                    │  - Append-only (temp)   │
                    │  - JSONB payloads       │
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │  dlt Pipeline           │
                    │  - Normalization        │
                    │  - Deduplication Logic  │
                    │  - Schema evolution     │
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │ Canonical Events Table  │
                    │        Postgres         │
                    │  - Unique Event IDs     │
                    │  - Indexed for API      │
                    └─────────────────────────┘
```

---

## **Component Roles & Responsibilities**

| Component                      | Owns Reliability | Owns Correctness | Owns Compliance | Notes                                                                                                                   |
| ------------------------------ | ---------------- | ---------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **Scraper Workers**            | ✓                | ✗                | ✗               | Dumb, disposable; handles only fetching & raw extraction. Failures do not block the pipeline.                           |
| **Postgres (Raw & Canonical)** | ✓                | ✓                | ✓               | Single source of truth. Stores raw payloads (short-term) and canonical history (long-term).                             |
| **dlt Pipeline**               | ✗                | ✓                | ✓               | Transforms raw events into canonical form; validates and deduplicates; ensures schema compliance.                       |
| **API (Starlette)**            | ✓                | ✓                | ✓               | Versioned API, serves events + configs, type-safe; manages scraper configuration CRUD.                                  |
| **Frontend (Svelte SPA)**      | ✗                | ✗                | ✗               | Consumes REST API; provides UI for calendar and scraper configuration edits.                                            |
| **APScheduler Orchestrator**   | ✓                | ✗                | ✗               | Schedules scraper jobs and enforces concurrency; retries managed internally; not responsible for correctness of events. |

**Key Takeaways:**

- Reliability is mostly owned by **scrapers, orchestrator, and DB**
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
- **Hybrid Config:** Read parameters (URL, timeouts) from DB, but load complex extraction logic from Python modules.
- Tiered scraping: HTTP first, Playwright fallback for JS-heavy sites

**Operational Characteristics:**

- Config-driven (mostly)
- Failures logged but do not block pipeline
- Minimal transformation logic

**Not Responsible For:**

- Normalizing schemas
- Deduplicating events
- Validating business rules

---

### **3. Raw Data Table (Postgres)**

**Primary Responsibility:**
Temporarily persist scraped data exactly as received for dlt processing and audit.

**Key Duties:**

- Append-only storage of raw JSONB payloads
- Preserve source context, timestamps, and scraper version
- **Pruning:** Old raw payloads are periodically deleted after normalization.

**Operational Characteristics:**

- JSONB column for flexibility
- Indexed by ingestion timestamp

**Not Responsible For:**

- Normalization or canonicalization
- Long-term storage (unless specifically archived)

---

### **4. dlt Pipeline (Normalization & Deduplication)**

**Primary Responsibility:**
Transform raw events into a **canonical, validated format** and handle schema evolution.

**Key Duties:**

- Normalize schemas from heterogeneous sources
- **Deduplicate:** Apply "Canonical ID" strategy (e.g., hash of Source + Date + Normalized Title)
- Track event versions
- Load data into Canonical Events table

**Operational Characteristics:**

- Schema evolution tolerant
- Runs frequently (batch or near-real-time)

**Not Responsible For:**

- Scraping or fetching data
- Direct frontend updates

---

### **5. Canonical Events Table (Postgres)**

**Primary Responsibility:**
Durable storage of canonical events, history, and metadata.

**Key Duties:**

- Store current canonical events with stable IDs
- Retain historical versions for audit and rollback
- Serve optimized queries for API

**Operational Characteristics:**

- Indexed for calendar queries (date ranges)
- Partitioning for historical data

**Not Responsible For:**

- Scraping or normalization

---

### **6. Starlette API**

**Primary Responsibility:**
Expose canonical events to the frontend in a **versioned, type-safe way**, and provide a CRUD interface for scraper configurations.

**Key Duties:**

- Serve event queries (REST)
- Serialize events to JSON using **msgspec models**
- Enforce type validation
- Expose endpoints for configuration management:
  - `GET /scrapers` → list all scrapers
  - `POST /scrapers` → add new scraper
  - `PUT /scrapers/:id` → update scraper
  - `DELETE /scrapers/:id` → disable scraper

**Not Responsible For:**

- Scraping or direct event deduplication
- Frontend rendering
- Complex Streaming (initially)

---

### **7. Svelte SPA (Frontend)**

**Primary Responsibility:**
Render an interactive calendar UI and allow **scraper configuration editing**.

**Key Duties:**

- Consume events via REST API (polling/refresh)
- Render efficiently for large event sets
- Display and edit scraper configurations: URL, selectors, frequency, tags, etc.
- Form validation for URLs, XPath/CSS selectors, and frequency format

**Operational Characteristics:**

- Tolerates unknown or new fields in event data
- Polling-based updates (Phase 1-4)

**Not Responsible For:**

- Fetching or scraping data
- Event deduplication or normalization
- Persistent storage

---

## **Phased Development Strategy (Revised)**

| Phase                                            | Goal                      | Key Actions / Features                                                                                                                                                                            | Deliverable                                              |
| ------------------------------------------------ | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| **Phase 0: MVP API + CLI Debug**                 | Fast MVP with live data   | - Starlette API serves `/events` JSON<br>- Minimal CLI helper to print events<br>- Scrape 1 source (HTTP first)<br>- In-memory Deduplication<br>- Raw payloads stored in simple SQLite/JSON file  | Working API + CLI debug for single source                |
| **Phase 1: Minimal Svelte frontend**             | Browser view of events    | - Simple Svelte calendar or list<br>- Static refresh (no streaming)<br>- Consume `/events` JSON                                                                                                   | Browser displays events                                  |
| **Phase 2: Canonical Model & Basic Persistence** | Stable Identity & Storage | - **Define Canonical ID strategy** (Source + Date + Title Hash)<br>- Move to Postgres (Raw & Canonical tables)<br>- msgspec models: `CanonicalEvent`, `ScraperConfig`<br>- Alembic for migrations | Type-safe models; Persistent storage; Stable Event IDs   |
| **Phase 3: dlt Integration & Normalization**     | Automated ETL Pipeline    | - Integrate **dlt** to read from Raw table and write to Canonical table<br>- Handle schema evolution automatically<br>- Implement deduplication logic within dlt pipeline                         | Robust, automated normalization pipeline                 |
| **Phase 4: API Snapshot & Config CRUD**          | Dynamic Configs & Mgmt    | - Starlette API endpoints for Scraper Configs (CRUD)<br>- Frontend UI to edit Scrapers<br>- **Orchestrator** reads configs from DB                                                                | Frontend can view/edit scrapers; System is config-driven |
| **Phase 5: Multi-Source & Tiered Scraping**      | Scaling Logic             | - Add support for multiple sources<br>- **Hybrid Scrapers**: Parameters in DB, complex logic in Python<br>- Playwright fallback integration<br>- Rate limits & Retries                            | Multi-source scraping handling complex sites             |
| **Phase 6: Data Retention & Pruning**            | Operational Health        | - Implement retention policy for Raw Data<br>- Scheduled job to prune old raw payloads (keep Canonical)<br>- "Kill Switch" verification                                                           | Sustainable storage growth; Safe operations              |
| **Phase 7: Observability & Metrics**             | Operational Confidence    | - Metrics: scrape success, latency, deduplication rate, churn<br>- Logging & alerts for broken scrapers<br>- Raw replay tests for debugging                                                       | Observable, monitored pipeline                           |
| **Phase 8: Scaling & Orchestration**             | High Availability         | - Evaluate Prefect if APScheduler limits exceeded<br>- Horizontal scaling of workers<br>- Optional API read replicas                                                                              | Scalable, resilient system                               |
| **Phase 9: Real-Time Updates (SSE)**             | Polished UX               | - **(Optional)** Add Change Feed / SSE layer<br>- Push incremental updates to Frontend<br>- Replace polling with streaming                                                                        | Real-time, slick user experience                         |
| **Phase 10: Advanced UI Enhancements**           | Final Polish              | - Calendar filtering & search<br>- Visual indicators for updated/canceled events<br>- Themes / Mobile responsiveness                                                                              | Fully reactive, user-friendly frontend                   |

---

## **Security & Compliance Notes**

- API-level **rate limiting & CORS**
- Data sanitization in normalization
- Audit logs for changes
- Optional authentication for configuration endpoints
- Explicit data retention timelines (Phase 6)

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

- **Unified Storage:** Single Postgres instance for Raw and Canonical data (initially).
- **Early dlt:** Normalization handled by `dlt` early in the process (Phase 3).
- **Hybrid Scrapers:** Configs for params, Code for logic.
- **Stable Identity:** Deduplication strategy prioritized in Phase 2.
- **Polling First:** Real-time (SSE) deferred to Phase 9.
- **Alembic** for safe database migrations from Phase 2 onwards.
- **APScheduler** for MVP; Prefect only if distributed execution is required.
