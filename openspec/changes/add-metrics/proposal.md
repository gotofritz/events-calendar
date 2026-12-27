# Proposal

> Not accepted yet. The last of six changes. It needs `scrape-many-sources`.

## Why

With twenty sources, one that quietly returns nothing goes unseen for weeks.

## What Changes

- The system measures how each source does: runs, time taken, events found, duplicates matched, events changed.
- A source that fails, or that suddenly finds far fewer events, gives an alert.
- Logs say which source and run each line belongs to.

## Capabilities

### New Capabilities

- `monitoring`: numbers, alerts and logs about the collecting

### Modified Capabilities

None.

## Impact

- New addresses in the API. Most numbers come from the runs that are recorded already
