# Proposal

> Not accepted yet. The fifth of six changes. It needs `schedule-sources`.

## Why

Raw data is only ever added, by every run of every source. It is useful for some weeks, to examine a mistake or to process it again, and after that it only takes space.

## What Changes

- Raw data that is older than a limit, and was processed, is deleted on a schedule.
- Raw data that failed is kept longer.
- Events and their history are never deleted.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `raw-data`: how long it is kept

## Impact

- One more job in the scheduler, and two settings
- Processing everything again reaches back only as far as the raw data that is kept
