# Continuous Web Scraping Calendar Application Architecture

## Problem Statement

The goal is to build a local-first calendar application that continuously scrapes publicly available events from multiple web sources, normalizes and stores them reliably, and displays them to users in real-time through a reactive web interface. The system must handle high-frequency asynchronous data ingestion, evolving schemas for event information, and concurrent writes, while providing a responsive user experience with live updates on a calendar interface. Additionally, there should be shared validation logic to prevent data inconsistencies between the frontend and backend.

## General Architecture

The system is composed of the following stages:

```bash
Prefect → Playwright → dlt → Postgres → Starlette → Svelte SPA (streaming)
```

1. **Prefect**: Orchestrates scraping workflows, manages retries, schedules tasks, and monitors execution.
2. **Playwright**: The headless browser automation engine used to scrape dynamic and static content from event websites.
3. **dlt**: Handles ingestion of scraped event data, normalizes event structures, and manages schema evolution. Ensures incremental loading and deduplication.
4. **Postgres**: Serves as the multi-writer, durable storage layer for all normalized event data. Supports analytical queries and historical event retention.
5. **Starlette**: Provides an asynchronous web server for streaming calendar data to the frontend. Uses msgspec for fast serialization and validation of JSON payloads.
6. **Svelte SPA**: Frontend calendar interface that consumes streaming updates. Uses JSON Schema derived from backend models and Ajv for client-side validation.

## Development & Deployment Strategy

To balance ease of development with operational reliability, we will use a **Hybrid Docker Compose** strategy:

### Infrastructure (Dockerized)

Heavy, stateful, or complex infrastructure components run in Docker to ensure a clean, reproducible environment without polluting the host machine.

- **Postgres Database**: Version-controlled, persistent storage.
- **Prefect Server (Orion)**: The UI and API for orchestration.

### Application (Host-Native)

Active development components run directly on the host (macOS) to enable fast feedback loops, hot-reloading, and easier debugging of visual scrapers.

- **Starlette API**: Runs locally for instant hot-reloading.
- **Svelte UI**: Runs locally (Vite) for HMR (Hot Module Replacement).
- **Playwright Scrapers**: Run locally during dev to allow `headless=False` debugging (watching the browser).

_Note: In production (or a "finished" local deployment), the Scrapers, API, and UI can also be containerized._

## Component Descriptions

### Prefect

Prefect coordinates all scraping workflows for event data. Each scraper runs as an asynchronous task scheduled by Prefect, ensuring that failed or flaky scrapers are retried automatically. Prefect provides visibility into scraper execution, enabling monitoring and management of the flow of calendar events from multiple sources.

### Playwright

Playwright is the chosen scraping engine, capable of handling modern, JavaScript-heavy web applications that static parsers cannot. It runs in a headless browser environment to interact with event calendars, navigate pagination, and extract dynamic content reliably. Its robust selector engine and auto-waiting mechanisms significantly reduce the flakiness common in web scraping.

### dlt

dlt is the ingestion and normalization layer. It receives raw scraped event data, enforces consistent schemas for events (including date, time, location, and description), and transforms semi-structured data into normalized tables suitable for storage. dlt manages incremental updates and deduplication, ensuring that Postgres holds clean, reliable calendar events.

### Postgres

Postgres serves as the central database for normalized event data and application state. It was selected over DuckDB and SQLite for the following reasons:

- **Concurrency**: Unlike SQLite, Postgres handles multiple concurrent writers efficiently, which is critical for high-frequency ingestion from multiple scrapers.
- **Write-Heavy Workload**: Since the application is write-heavy rather than read-heavy/analytical, Postgres (OLTP) is better suited than DuckDB (OLAP).
- **Row-Based Data**: Event data is naturally row-oriented, making a traditional row-based RDBMS more performant than a columnar store like DuckDB for these specific access patterns.

Postgres provides durability guarantees and supports queries for both real-time and historical events. Separate schemas for event data and application metadata help maintain clarity and reduce contention.

### Starlette

Starlette serves as the asynchronous web backend that streams event data to the Svelte calendar SPA. It uses msgspec for high-performance serialization and strict validation of JSON payloads representing events. Starlette endpoints also provide access to JSON Schema definitions for frontend validation, ensuring consistent data between backend and frontend.

### Svelte SPA

The frontend is a reactive Svelte calendar SPA that consumes streaming updates of events from Starlette. It uses Ajv to validate incoming events against JSON Schema generated from msgspec models on the backend. The SPA displays events on a live calendar interface, supporting incremental updates and ensuring that the UI reflects the most current event data.

## Implementation Plan

The implementation will follow a "Vertical Slice" strategy to de-risk the data engineering complexity early. This means validating the flow of data from a real website to the database before building complex UI features.

1. **Phase 1: The Data Pipeline (Vertical Slice)**
   - **Infrastructure**: Set up `docker-compose` for Postgres and Prefect.
   - **Scraping**: Implement a single Playwright scraper for a simple event source (running locally).
   - **Ingestion**: Configure a `dlt` pipeline to normalize this scraper's output and load it into Postgres.
   - **Goal**: Verify that raw web data can be reliably stored in the normalized database schema.

2. **Phase 2: The API Layer**
   - **Backend**: Set up a minimal Starlette server.
   - **Serialization**: Define `msgspec` structures that mirror the database schema.
   - **Endpoint**: Create a basic `GET /events` endpoint that streams data from Postgres to JSON.
   - **Goal**: Expose the scraped data via a high-performance, type-safe API.

3. **Phase 3: The User Interface**
   - **Frontend**: Initialize the Svelte SPA.
   - **Integration**: Fetch data from the Starlette API and render it in a basic list view.
   - **Validation**: Implement `Ajv` validation using JSON Schemas exported from the backend.
   - **Goal**: a functional end-to-end flow where a user sees real scraped data.

4. **Phase 4: Orchestration & Reliability**
   - **Prefect**: Wrap the Phase 1 scraper in a Prefect flow to handle scheduling (e.g., run every hour) and retries.
   - **Robustness**: Implement deduplication logic in `dlt` to handle repeated scrapes of the same events.

5. **Phase 5: Real-time & Polish**
   - **Streaming**: Upgrade the API to use Server-Sent Events (SSE) for live updates.
   - **Calendar UI**: Replace the list view with a full calendar component.
   - **Scale**: Add more scrapers for complex sources and refine the UI based on user feedback.

This approach ensures that the most difficult part of the system—getting clean data from the web—is solved first, providing a stable foundation for the application.
