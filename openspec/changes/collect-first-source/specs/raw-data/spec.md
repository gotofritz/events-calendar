# Spec Delta

## Purpose

Keeps everything that was scraped as it came, so that a mistake can be examined and events can be made again.

## ADDED Requirements

### Requirement: Everything scraped is kept
The system SHALL store each scraped event unchanged, with its source, the time, the version of the scraper and the scraper's report, before it does anything else with it.

#### Scenario: Stored before processing
- **WHEN** a scraped event cannot be turned into an event
- **THEN** its raw data is stored, marked as failed with the reason

#### Scenario: Scraped again
- **WHEN** the same event is scraped twice
- **THEN** both are in the raw data

### Requirement: Processing again
The system SHALL be able to process stored raw data again without fetching anything.

#### Scenario: After a correction
- **WHEN** raw data that failed is processed again after the normalisation was corrected
- **THEN** its event is stored, and it is no longer marked as failed
