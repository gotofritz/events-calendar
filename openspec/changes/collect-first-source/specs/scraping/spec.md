# Spec Delta

## Purpose

Fetches events from a source exactly as the source shows them, and says what went wrong.

## ADDED Requirements

### Requirement: Registered scrapers
The system SHALL find the scraper of a source by the source's id, among the scrapers it is built with.

#### Scenario: Known source
- **WHEN** a run is asked for a source that has a scraper
- **THEN** that scraper runs

#### Scenario: Unknown source
- **WHEN** a run is asked for an id that has no scraper
- **THEN** nothing is fetched, and the error names the ids that exist

### Requirement: Raw results
A scraper SHALL return the fields as the source shows them. It SHALL NOT clean, validate or compare them.

#### Scenario: Date as text
- **WHEN** a page shows a date as "Fr, 14. März, 20 Uhr"
- **THEN** the scraper returns that text

#### Scenario: Several pages
- **WHEN** the source spreads its events over several pages
- **THEN** the scraper returns the events of all of them

### Requirement: Problems are reported
A scraper SHALL report an event or a page that it cannot read, and SHALL go on with the rest.

#### Scenario: One event cannot be read
- **WHEN** one event on a page has no title where the scraper expects it
- **THEN** the other events are returned, and the report says which one failed and why

#### Scenario: Source does not answer
- **WHEN** the source answers with an error, or not at all
- **THEN** the run ends as failed, with the reason, and stored events stay as they are

### Requirement: Running a source by hand
The system SHALL have a command that runs one source and prints how many events were scraped, stored and refused.

#### Scenario: Run by hand
- **WHEN** the command runs for a source
- **THEN** its events are stored, the counts are printed, and each problem is printed with its reason
