# **Continuous Web Scraping Calendar Application Roadmap (Unified & Revised – Optimized)**

## **Problem Statement**

Build a **distributed calendar application** that continuously scrapes events from 20+ public web sources, normalizes evolving schemas, deduplicates updates over time, and delivers **updates** to a reactive web interface.

### **Key Requirements**

- Reliable, continuous ingestion from heterogeneous sources
- Tolerance for schema drift and site breakage
- Stable canonical event identity across updates (reducing false duplicates)
- Low-latency incremental delivery to frontend (initially polling, eventually streaming)
- Shared validation logic without frontend fragility
- "Kill switch" to stop all scraping and just view/edit collected data via Svelte UI
- Observability & metrics for operational confidence
- Scalability for multi-source scraping

---

## **High-Level Architecture**

```
[Svelte SPA] ←→ [Starlette API] ←→ [Postgres (Configs + Events)]
        │
        ▼
[APScheduler Orchestrator] → [Scraper Workers (Registry-based)]
        │                                   │
        │ (Task Trigger)                    ▼
        └─────────────────────────→ [Python Ingestion/Processor Service]
                                            │
        ┌───────────────────────────────────┘
        ▼
[Raw Data Table] → [Python Normalization & Dedupe] → [Canonical Events Table + History]
        │
        ▼
[Metrics & Observability Layer]
```

**Key Architectural Decisions:**

- **Python-Native ETL**: Transformation and deduplication logic resides in Python, not SQL (dbt). This enables usage of advanced fuzzy matching libraries (`rapidfuzz`, `thefuzz`) and event-driven processing.
- **Registry-based Scrapers**: Scrapers defined in a static registry for better type safety.
- **Raw Data Table**: Append-only log of all scrapes.
- **Canonical ID**: Logic handled by Python service using Heuristic Matching (Soft Match) if stable upstream ID is missing.
- **Observability**: Scraper success, deduplication rate, event churn, latency metrics.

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
                    │  - Event version history│
                    └─────────┬──────────────┘
                              │
            Orchestrator reads configs at run-time
                              ▼
                    ┌─────────────────────────┐
                    │  APScheduler            │
                    │  - Schedule scraper runs│
                    │  - Concurrency control  │
                    │  - Retry & backoff      │
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │   Scraper Workers       │
                    │  - Fetch & Parse        │
                    │  - Registry-based       │
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │ Python Ingestion Logic  │
                    │  - 1. Save Raw JSONB    │
                    │  - 2. Normalize (DTOs)  │
                    │  - 3. Dedupe/Soft Match │
                    │  - 4. Upsert Canonical  │
                    └─────────────────────────┘
```

---

# **Component Descriptions**

| Component                     | Owns Reliability | Owns Correctness | Owns Compliance | Notes                                                                              |
| ----------------------------- | ---------------- | ---------------- | --------------- | ---------------------------------------------------------------------------------- |
| **Scraper Workers**           | ✓                | ✗                | ✗               | Fetch-only, disposable. Returns raw dicts/JSON.                                    |
| **Ingestion Processor**       | ✗                | ✓                | ✓               | **Python Service.** Handles Normalization, Validation, Deduplication, Persistence. |
| **APScheduler Orchestrator**  | ✓                | ✗                | ✗               | Scheduling, retries, backoff.                                                      |
| **Raw Data Table (Postgres)** | ✓                | ✗                | ✓               | Append-only forensic log.                                                          |
| **Canonical Events Table**    | ✓                | ✓                | ✓               | Durable semantic truth. Strong constraints.                                        |
| **Starlette API**             | ✓                | ✓                | ✓               | Type-safe access.                                                                  |
| **Frontend (Svelte SPA)**     | ✗                | ✗                | ✗               | Pure consumer.                                                                     |

---

### **1. APScheduler Orchestrator (Lightweight Scheduler)**

**Primary Responsibility**
Coordinate and schedule scraping workflows reliably without heavy infrastructure.

**Key Duties**

- Schedule scraper runs based on dynamic DB configs
- Control concurrency and enforce per-scraper rate limits
- Retry failed jobs with exponential backoff
- Enforce circuit breakers for repeatedly failing scrapers
- Emit execution metrics and logs

**Operational Characteristics**

- Runs in-process with Starlette API initially
- Abstracted behind an orchestration interface for future replacement

**Not Responsible For**

- Data correctness or normalization
- Deduplication
- Frontend updates

---

### **2. Scraper Workers (HTTP / Playwright, Registry-Based)**

**Primary Responsibility**
Fetch raw event data exactly as observed from external sources.

**Key Duties**

- Fetch pages and navigate pagination or JS-heavy flows
- Extract raw fields and metadata
- Emit diagnostics for parse failures or DOM drift
- Load scraper logic from a static Registry (map of `source_id` -> `ScraperClass`)
- Respect rate limits and circuit breaker state

**Operational Characteristics**

- Disposable and stateless
- Failures are isolated and logged
- Tiered strategy: HTTP first, Playwright fallback

**Not Responsible For**

- Schema normalization
- Deduplication
- Business validation

---

### **3. Python Ingestion Processor (The "Brain")**

**Primary Responsibility**
Convert raw scraper outputs into canonical events immediately.

**Key Duties**

1.  **Raw Persistence:** Write the raw JSON payload to the `Raw Data Table` (Forensic log).
2.  **Normalization:** Convert raw JSON into typed Python objects (Pydantic/msgspec). Handle date parsing, cleaning.
3.  **Identity Resolution (Crucial):**
    - Check for existing events (Stable ID or Fuzzy Match).
    - Use Python libraries for text similarity (titles, venues).
4.  **Versioning:** Compare new state vs current canonical state. If different, update Canonical table and write to History table.

**Why Python?**

- Rich ecosystem for text processing and fuzzy matching.
- Easier to unit test complex logic than SQL.
- No batch latency; processing happens per-item or per-batch immediately after scrape.

---

### **4. Raw Data Table (Postgres)**

**Primary Responsibility**
Persist observed scraper output exactly as received for audit and replay.

**Key Duties**

- Append-only storage of raw JSON payloads
- Preserve source, timestamps, scraper version, diagnostics
- Enable replay and forensic debugging
- Support pruning via retention policy

**Operational Characteristics**

- JSONB payloads
- Write-optimized
- No deduplication or validation

**Not Responsible For**

- Normalization
- Long-term semantic truth

### **5. Canonical Events Table + History (Postgres)**

**Primary Responsibility**
Store durable, user-facing event truth and change history.

**Key Duties**

- Maintain one row per real-world event (current state)
- Preserve versioned history for audit and diffing
- Serve optimized queries for API consumers

**Operational Characteristics**

- Strong constraints and indexes
- Separate current-state and history concerns

**Not Responsible For**

- Ingestion
- Normalization

---

### **6. Starlette API**

**Primary Responsibility**
Expose canonical data and configuration safely and consistently.

**Key Duties**

- Serve event queries with filtering and pagination
- Serialize responses using msgspec models
- Enforce validation and API versioning
- Provide CRUD endpoints for scraper configuration

**Not Responsible For**

- Scraping
- Deduplication logic
- UI rendering

---

### **7. Svelte SPA (Frontend)**

**Primary Responsibility**
Present and manage event data and scraper configurations.

**Key Duties**

- Render calendar and event lists
- Poll API for updates
- Edit scraper configurations
- Provide user feedback on scraper state and event updates

**Operational Characteristics**

- Backend-driven schema
- Tolerant of unknown fields

**Not Responsible For**

- Data integrity
- Business logic
- Persistence

## **Phased Development Strategy (Revised)**

| Phase                                            | Goal                      | Key Actions / Features                                                                                                                                                                                  | Deliverable                                              |
| ------------------------------------------------ | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| **Phase 0: MVP API + CLI Debug**                 | Fast MVP with live data   | - Starlette API serves `/events` JSON<br>- Scrape 1 source (HTTP first)<br>- **Python Ingestion Logic (Basic):** Direct save to DB<br>- In-memory deduplication<br>- Raw payloads stored in Postgres    | Working API + CLI debug for single source                |
| **Phase 1: Minimal Svelte frontend**             | Browser view of events    | - Simple Svelte calendar or list<br>- Static refresh (no streaming)<br>- Consume `/events` JSON                                                                                                         | Browser displays events                                  |
| **Phase 2: Canonical Model & Basic Persistence** | Stable Identity & Storage | - **Canonical ID**: Implement Python "Soft Match" logic<br>- Refine Postgres Schema (Raw vs Canonical)<br>- msgspec models<br>- Alembic for migrations                                                  | Type-safe models; Persistent storage; Stable Event IDs   |
| **Phase 3: Robust Ingestion Pipeline**           | Quality & Robustness      | - **Expand Ingestion Logic:** Handle schema evolution, robust date parsing<br>- **Testing:** Unit tests for matching heuristics<br>- **History:** Implement versioning/history tracking in Python logic | Robust, automated normalization pipeline (Python)        |
| **Phase 4: API Snapshot & Config CRUD**          | Dynamic Configs & Mgmt    | - Starlette API endpoints for Scraper Configs (CRUD)<br>- Frontend UI to edit Scrapers<br>- Orchestrator reads configs from DB<br>- Implement **Registry Pattern** for scrapers                         | Frontend can view/edit scrapers; System is config-driven |
| **Phase 5: Multi-Source & Tiered Scraping**      | Scaling Logic             | - Add support for multiple sources<br>- Playwright fallback integration<br>- Rate limits & Retries<br>- Circuit breakers for failing scrapers                                                           | Multi-source scraping handling complex sites             |
| **Phase 6: Data Retention & Pruning**            | Operational Health        | - Implement retention policy for Raw Data<br>- Scheduled job to prune old raw payloads                                                                                                                  | Sustainable storage growth; Safe operations              |
| **Phase 7: Observability & Metrics**             | Operational Confidence    | - Metrics: scraper success, latency, deduplication rate<br>- Logging & alerts                                                                                                                           | Observable, monitored pipeline                           |
| **Phase 8: Scaling & Orchestration**             | High Availability         | - Evaluate Prefect if APScheduler limits exceeded<br>- Horizontal scaling of workers                                                                                                                    | Scalable, resilient system                               |
| **Phase 9: Real-Time Updates (SSE)**             | Polished UX               | - Add Change Feed / SSE layer<br>- Push incremental updates to Frontend                                                                                                                                 | Real-time, slick user experience                         |

---

## **Data Retention & Pruning (Reinserted, Partition-Free)**

### **Goals**

- Prevent unbounded growth of raw ingestion data
- Preserve forensic and replay capability
- Ensure canonical data is never lost
- Allow safe recovery from normalization or scraper errors

---

### **Raw Data Retention Strategy**

Because raw data is **append-only and unpartitioned**, retention is managed via **scheduled pruning jobs**, not table partition drops.

**Retention Policy**

- Raw data is retained for a fixed window, for example:
  - 14 to 30 days in production
  - Longer in staging or debugging environments

- Retention window is configurable per environment

**Pruning Mechanism**

- A scheduled background job:
  - Selects raw rows older than the retention window
  - Verifies they have been successfully processed by the **Ingestion Service**
  - Deletes them in bounded batches to avoid table locks

**Safety Guarantees**

- Canonical Events and History tables are **never pruned**
- Raw rows linked to failed or invalid **ingestion** runs are retained longer
- Optional soft-delete marker can be used before hard deletion

---

## **Canonical ID Stability Rules**

### **Identity Invariants**

- Canonical Event ID is **immutable once assigned**
- Canonical events **never split automatically**
- Automatic merges are allowed only if:
  - Confidence threshold is exceeded
  - No conflicts exist on protected fields:
    - Venue
    - City
    - Event date window

### **Protected Fields**

Changes to protected fields:

- Always generate a new canonical version
- Never trigger implicit identity reassignment

### **Manual Override Mechanism**

Introduce `canonical_identity_overrides` table to support:

- Forced merge
- Forced separation
- Manual correction of false positives

Overrides are:

- Explicit
- Audited
- Replay-safe

### **Failure Containment Rule**

If identity resolution is ambiguous:

- Prefer duplicate canonical events over false merges
- Ambiguity is observable and correctable

---

### **Kill Switch Interaction**

### **Kill Switch Guarantees**

When the kill switch is enabled:

- No new scraper jobs are scheduled
- Scheduler dispatch loop halts immediately
- Kill switch state is stored in the database and cached by the orchestrator
- Kill switch state is exposed via API and UI

### **In-Flight Job Handling**

- In-flight scraper jobs are:
  - Allowed to complete within a configurable grace period
  - Forcibly terminated after grace period expiration

- Playwright sessions are explicitly torn down
- Partial raw writes are either:
  - Fully committed, or
  - Rolled back and logged as aborted

### **Subsystem Behavior Under Kill Switch**

- Scrapers: halted
- Orchestrator: paused
- **Ingestion pipeline**: continues processing existing raw data
- Retention and pruning jobs: continue
- API: read/write for configs and canonical data remains available

### **Operational Mode**

System enters a **read-only ingestion state** with full visibility and no data loss risk.

---

## **Additional Key Enhancements**

1.  **Unified Stack:** The Scrapers are Python, the API is Python. Keeping the transformation logic in Python reduces context switching and simplifies the build/deploy process.
2.  **Testability:** It is much easier to write unit tests for a Python function `normalize(raw_event) -> canonical_event` than for a dbt model.
