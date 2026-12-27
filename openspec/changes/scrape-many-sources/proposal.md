# Proposal

> Not accepted yet. The fourth of six changes. It needs `identify-events` and `schedule-sources`.

## Why

The aim is more than twenty sources. Some build their pages with JavaScript, some limit how often they may be asked, and at any time one of them is broken.

## What Changes

- More sources, each with its scraper.
- A source that needs a browser is fetched with Playwright. The others stay on plain HTTP.
- Each source has a limit on its requests. A request that fails is tried again, later each time.
- A source that keeps failing is paused, and tried again after a while.

## Capabilities

### New Capabilities

- `source-resilience`: limits, retries and pauses

### Modified Capabilities

- `scraping`: sources that need a browser

## Impact

- New dependency: Playwright, with a browser on the machine that scrapes
