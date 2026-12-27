# Proposal

> Not accepted yet. The third of six changes. It needs `collect-first-source`.

## Why

So far a source runs only when I start it. A calendar has to stay current on its own, and I need to change what is scraped, or to stop everything, without changing code.

## What Changes

- Each source has settings in the database: whether it runs, and how often. The API reads and changes them.
- A scheduler runs the sources by these settings.
- A kill switch stops all scraping. What was collected can still be read and edited.

## Capabilities

### New Capabilities

- `sources`: the settings of the sources
- `scheduling`: running sources on time
- `kill-switch`: stopping all scraping

### Modified Capabilities

None.

## Impact

- New tables, and new addresses in the API
- New dependency: APScheduler, in the same process as the API
