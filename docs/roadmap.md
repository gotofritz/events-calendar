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
        │
        ▼
[Raw Data Table] → [dbt Pipeline] → [Canonical Events Table + History]
        │
        ▼
[Metrics & Observability Layer]
```

**Key Additions / Changes:**

- **Registry-based Scrapers**: Scrapers defined in a static registry for better type safety
- **Raw Data Table** is append-only and unpartitioned (for now)
- **Canonical ID** uses Heuristic Matching (Soft Match) if stable upstream ID is missing
- **Circuit breaker & backoff logic** for failing scrapers
- **Observability**: Scraper success, deduplication rate, event churn, latency metrics
- **Abstracted Orchestrator**: APScheduler initially, swappable later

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
                    │  - Circuit breakers     │
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │   Scraper Workers       │
                    │  - HTTP / Playwright    │
                    │  - Registry-based       │
                    │  - Config parameters    │
                    │  - Circuit breaker      │
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │   Raw Data (Postgres)   │
                    │  - Append-only JSONB    │
                    │  - Source + versioned   │
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │  dbt Pipeline           │
                    │  - SQL Transformations  │
                    │  - Soft Match Logic     │
                    │  - Schema evolution     │
                    │  - Incremental updates  │
                    └─────────┬──────────────┘
                              │
                              ▼
                    ┌─────────────────────────┐
                    │ Canonical Events Table  │
                    │ + Version History       │
                    │ - Stable / Fuzzy IDs    │
                    │ - Indexed for API       │
                    └─────────────────────────┘
```

---

# **Component Descriptions**

| Component                     | Owns Reliability | Owns Correctness | Owns Compliance | Notes                                                                              |
| ----------------------------- | ---------------- | ---------------- | --------------- | ---------------------------------------------------------------------------------- |
| **Scraper Workers**           | ✓                | ✗                | ✗               | Fetch-only, disposable. Uses Registry pattern (no dynamic plugins).                |
| **APScheduler Orchestrator**  | ✓                | ✗                | ✗               | Scheduling, retries, backoff, circuit breakers. Abstracted for future replacement. |
| **Raw Data Table (Postgres)** | ✓                | ✗                | ✓               | Append-only forensic log. No validation or deduplication. Short-term retention.    |
| **dbt Pipeline**              | ✗                | ✓                | ✓               | SQL-based transformation, heuristic matching (dedupe), versioning, validation.     |
| **Canonical Events Table**    | ✓                | ✓                | ✓               | Durable semantic truth. Strong constraints, indexed for API queries.               |
| **Canonical History Table**   | ✓                | ✓                | ✓               | Immutable audit trail of meaningful event changes.                                 |
| **Starlette API**             | ✓                | ✓                | ✓               | Type-safe access to canonical data and configs. Enforces API contracts.            |
| **Frontend (Svelte SPA)**     | ✗                | ✗                | ✗               | Pure consumer and configuration UI. No data authority.                             |
| **Observability Layer**       | ✓                | ✗                | ✓               | Metrics, logs, alerts. Detects failures but does not fix data.                     |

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

### **3. Raw Data Table (Postgres)**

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

---

### **4. dbt Pipeline (Transformation & Deduplication)**

**Primary Responsibility**
Convert raw observations into validated, canonical domain events using SQL transformations.

**Key Duties**

- Normalize heterogeneous schemas via SQL models
- Validate required fields and constraints
- **Heuristic Matching**: Assign IDs via stable upstream ID (if present) OR soft matching (Date + Fuzzy Title)
- Deduplicate across time and sources
- Detect semantic changes and emit versions
- Load canonical state and history atomically

**Operational Characteristics**

- Idempotent and replay-safe
- Schema-evolution tolerant
- Incremental processing of new raw rows

**Not Responsible For**

- Scraping
- Frontend delivery

---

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

## **Phased Development Strategy (Optimized)**

| Phase                                            | Goal                      | Key Actions / Features                                                                                                                                                                                                    | Deliverable                                              |
| ------------------------------------------------ | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| **Phase 0: MVP API + CLI Debug**                 | Fast MVP with live data   | - Starlette API serves `/events` JSON<br>- Minimal CLI helper to print events<br>- Scrape 1 source (HTTP first)<br>- In-memory deduplication<br>- Raw payloads stored in SQLite/JSON file                                 | Working API + CLI debug for single source                |
| **Phase 1: Minimal Svelte frontend**             | Browser view of events    | - Simple Svelte calendar or list<br>- Static refresh (no streaming)<br>- Consume `/events` JSON                                                                                                                           | Browser displays events                                  |
| **Phase 2: Canonical Model & Basic Persistence** | Stable Identity & Storage | - **Canonical ID**: Heuristic (Soft Match) or Stable Upstream ID<br>- Move to Postgres (Raw & Canonical tables, partitioned raw)<br>- msgspec models: `CanonicalEvent`, `ScraperConfig`<br>- Alembic for migrations       | Type-safe models; Persistent storage; Stable Event IDs   |
| **Phase 3: dbt Integration & Normalization**     | Automated ETL Pipeline    | - Integrate **dbt** to transform Raw table to Canonical table<br>- Handle schema evolution automatically<br>- Implement deduplication/soft-match logic within dbt models<br>- Incremental updates                         | Robust, automated normalization pipeline                 |
| **Phase 4: API Snapshot & Config CRUD**          | Dynamic Configs & Mgmt    | - Starlette API endpoints for Scraper Configs (CRUD)<br>- Frontend UI to edit Scrapers<br>- Orchestrator reads configs from DB<br>- Implement **Registry Pattern** for scrapers                                           | Frontend can view/edit scrapers; System is config-driven |
| **Phase 5: Multi-Source & Tiered Scraping**      | Scaling Logic             | - Add support for multiple sources<br>- **Registry-based Scrapers**: Scrapers mapped in code, parameters in DB<br>- Playwright fallback integration<br>- Rate limits & Retries<br>- Circuit breakers for failing scrapers | Multi-source scraping handling complex sites             |
| **Phase 6: Data Retention & Pruning**            | Operational Health        | - Implement retention policy for Raw Data (partitioned)<br>- Scheduled job to prune old raw payloads (keep Canonical)<br>- Audit-safe pruning with versioned history                                                      | Sustainable storage growth; Safe operations              |
| **Phase 7: Observability & Metrics**             | Operational Confidence    | - Metrics: scraper success, latency, deduplication rate, event churn<br>- Logging & alerts for broken scrapers<br>- Raw replay tests for debugging                                                                        | Observable, monitored pipeline                           |
| **Phase 8: Scaling & Orchestration**             | High Availability         | - Evaluate Prefect if APScheduler limits exceeded<br>- Horizontal scaling of workers<br>- Abstract orchestrator for future distributed execution                                                                          | Scalable, resilient system                               |
| **Phase 9: Real-Time Updates (SSE)**             | Polished UX               | - Add Change Feed / SSE layer<br>- Push incremental updates to Frontend<br>- Replace polling with streaming                                                                                                               | Real-time, slick user experience                         |
| **Phase 10: Advanced UI Enhancements**           | Final Polish              | - Calendar filtering & search<br>- Visual indicators for updated/canceled events<br>- Themes / Mobile responsiveness                                                                                                      | Fully reactive, user-friendly frontend                   |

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
  - Verifies they have been successfully processed by dbt
  - Deletes them in bounded batches to avoid table locks

**Safety Guarantees**

- Canonical Events and History tables are **never pruned**
- Raw rows linked to failed or invalid dbt runs are retained longer
- Optional soft-delete marker can be used before hard deletion

---

### **Audit & Replay Considerations**

To preserve debuggability after pruning:

- Canonical history rows store:
  - Reference to raw row ID or content hash
  - Normalized diff of changes

- Scraper diagnostics (HTTP status, parse errors) are logged separately
- Selected raw payloads can be:
  - Exported before deletion
  - Retained for specific scrapers marked as “unstable”

This ensures:

- Scraper bugs can be diagnosed even after raw deletion
- Canonical correctness is provable without raw payloads

---

### **Kill Switch Interaction**

When the **kill switch** is enabled:

- All scraper execution halts
- dbt continues processing existing raw data
- Retention and pruning jobs continue to run
- System enters a **read-only ingestion state**

This allows safe maintenance without data loss.

---

## **Additional Key Enhancements**

1. **Registry-Based Scrapers**
   - Scrapers registered in code via a static map (Registry Pattern)
   - Parameters (URL, frequency) stored in DB, but code logic is static and type-checked

2. **Partitioned Raw Data Table**
   - Improve pruning and query performance
   - Partition by ingestion date

3. **Canonical ID Enhancements**
   - Use **Heuristic Matching** (Soft Match) to handle updates when no stable ID exists

4. **Circuit Breakers & Backoff**
   - Scraper workers track consecutive failures
   - Temporary disablement for failing scrapers

5. **Observability & Metrics**
   - Scraper success/failure per site
   - Deduplication rate, event churn, pipeline latency

6. **Incremental dbt Updates**
   - Only process new/changed raw events to reduce load

7. **Safe Pruning**
   - Archive or log pruned raw payloads to recover canonical events if needed

8. **Abstract Orchestrator**
   - Allows future replacement of APScheduler with distributed schedulers for scale
