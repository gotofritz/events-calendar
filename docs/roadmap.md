# **Continuous Web Scraping Calendar Application Roadmap**

## **Problem Statement**

Create a **distributed calendar application** that continuously scrapes > 20 public events from multiple web sources, normalizes and stores them, and displays them in real-time via a reactive web interface.

**Key Requirements:**

- Reliable, high-frequency ingestion of events from multiple sources
- Handling evolving event schemas and concurrent writes
- Responsive frontend with live updates
- Shared validation logic to prevent data inconsistencies between backend and frontend

---

## **High-Level Architecture**

**Data Flow:**

```
[Prefect Orchestrator] → [Playwright Scrapers] → [dlt Ingestion] → [Postgres DB] → [Starlette API] → [Svelte SPA]
```

**Component Roles:**

| Component  | Role                                                          |
| ---------- | ------------------------------------------------------------- |
| Prefect    | Schedule, orchestrate, and monitor scrapers; handle retries   |
| Playwright | Scrape static & dynamic event pages; handle JS-heavy websites |
| dlt        | Normalize, deduplicate, manage evolving schemas               |
| Postgres   | Durable storage; concurrent writes; historical queries        |
| Starlette  | Async API; SSE streaming (event data + image paths); exposes JSON Schema for validation  |
| Svelte SPA | Reactive calendar UI; live updates; client-side validation    |

**Visual Suggestion:** Include a **flow diagram** showing scraper branching, ingestion, and streaming to the frontend for clarity.

---

## **Component Overview**

```ascii
       ┌─────────────┐
       │   Prefect   │
       │ (Orchestration, Scheduling, Retries)
       └─────┬───────┘
             │
             ▼
       ┌─────────────┐
       │ Playwright  │
       │ (Scrape static & dynamic event sites)
       └─────┬───────┘
             │
             ▼
       ┌─────────────┐
       │    dlt      │
       │ (Normalize, deduplicate, incremental load)
       └─────┬───────┘
             │
             ▼
       ┌─────────────┐
       │  Postgres   │
       │ (Durable storage, concurrent writes, history)
       └─────┬───────┘
             │
             ▼
       ┌─────────────┐
       │ Starlette   │
       │ (Async API, SSE streaming, JSON Schema)
       └─────┬───────┘
             │
             ▼
       ┌─────────────┐
       │  Svelte SPA │
       │ (Reactive calendar UI, live updates, validation)
       └─────────────┘
```

---

## **Component Descriptions**

**Prefect:** Orchestrates scraping workflows, schedules tasks, handles retries, and provides visibility into scraper execution. Supports asynchronous execution and failure recovery.

**Playwright:** Headless browser engine for scraping both static and dynamic pages, handling navigation, pagination, and interactive content.

**dlt:** Ingestion and normalization layer. Transforms raw data into structured events, enforces schemas, deduplicates repeated data, and manages incremental updates to Postgres.

**Postgres:** Central storage for normalized events. Supports concurrent writes, historical queries, and OLTP workloads. Separate schemas for event and metadata reduce contention.

**Starlette:** Async backend API serving event data and image paths in real-time via SSE. Exposes JSON Schema for frontend validation to ensure type safety.

**Svelte SPA:** Reactive UI that consumes live updates, validates events client-side with JSON Schema, and displays events in an interactive calendar.

---

## **Development & Deployment Strategy**

**Hybrid Docker Compose (Development):**

- **Dockerized Infrastructure:**
  - Postgres DB
  - Prefect Server (Orion)

- **Host-Native Applications:**
  - Starlette API (hot-reloading)
  - Svelte SPA (Vite + HMR)
  - Playwright scrapers (headless=False for debugging)

**Production Deployment:** Fully containerized; consider cloud-hosted Postgres and environment-specific secrets.

**Scaling & Reliability Considerations:**

- Rate-limiting and concurrency control for scrapers
- Health monitoring and alerting for failures
- Logging and metrics for ingestion pipelines
- Schema-change detection for sources

---

## **Implementation Plan (Phased)**

**Phase 1: Vertical Slice – Data Pipeline**

- Deploy Postgres + Prefect via Docker
- Single Playwright scraper for one source
  - Integrate **playwright-stealth** for basic anti-bot countermeasures
- Normalize data with dlt
  - Implement **deduplication strategy** using composite keys (e.g., `hash(source_id, start_time, normalized_title)`)
- **Goal:** Validate end-to-end data ingestion, deduplication, and schema normalization

**Phase 2: API Layer**

- Set up Starlette server
- Define msgspec models reflecting database schema
- Implement a **dynamic schema discovery endpoint** to expose evolving schema fields to the frontend
- Create `GET /events` endpoint for streaming
- **Goal:** Type-safe, high-performance API access with schema evolution support

**Phase 3: User Interface MVP**

- Initialize Svelte SPA
- Render events in simple calendar/list view
- Implement Ajv validation using backend-generated JSON Schema
- **Goal:** Functional end-to-end flow with live event display

**Phase 4: Orchestration & Resilience**

- Wrap scrapers in Prefect flows
- Enhanced Anti-blocking: proxy rotation and advanced browser fingerprint management
- Logging, monitoring, and alerting
- **Goal:** Automated, resilient data pipeline

**Phase 5: Real-Time Streaming & UI Polish**

- Upgrade API to **Server-Sent Events (SSE)** to deliver real-time event data and image paths
  - Frontend implementation using **browser's `fetch()` API and `ReadableStream`** to process the SSE stream in real-time
- Enhance calendar UI with incremental updates and filtering
- Add more scrapers for additional sources
- **Goal:** Fully featured, responsive calendar with continuous updates

---

## **Testing, Monitoring & Maintenance**

- **Unit & Integration Tests:** Scrapers, ingestion, API endpoints
  - **Replayability:** Architect scrapers to accept local HTML fixtures. Save raw HTML snapshots to create offline regression tests.

- **End-to-End Testing:** Validate full pipeline: website → DB → UI

- **Monitoring:**
  - Scraper uptime & failures
  - Event ingestion rates
  - Latency for live updates

- **Maintenance:**
  - Handle schema evolution gracefully
  - Resolve duplicate or inconsistent events

---

## **Security & Compliance Considerations**

- Rate-limit scrapers to avoid bans
- Sanitize user-facing data
- Consider GDPR and data retention policies
