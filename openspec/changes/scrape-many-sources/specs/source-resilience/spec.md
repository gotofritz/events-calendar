# Spec Delta

## Purpose

Keeps a slow, strict or broken source from harming the others, and is polite to the sites.

## ADDED Requirements

### Requirement: Limit on requests
The system SHALL keep to the limit on requests of each source.

#### Scenario: Many pages
- **WHEN** a source with a limit of one request in two seconds has ten pages
- **THEN** its requests are at least two seconds apart

### Requirement: Trying again
The system SHALL try a request again when the failure may pass, such as a timeout or a server error, waiting longer each time, up to a limit. It SHALL NOT try again when the answer will not change.

#### Scenario: Failure that passes
- **WHEN** a source answers with 503 and then with the page
- **THEN** the run goes on as usual

#### Scenario: Failure that stays
- **WHEN** a source answers with 404
- **THEN** the request is not sent again

### Requirement: Pausing a source that fails
The system SHALL pause a source after a number of failed runs in a row, and SHALL try it again after a while. The API SHALL show that it is paused, and why.

#### Scenario: Keeps failing
- **WHEN** a source fails as many times in a row as the limit
- **THEN** it is paused, and the other sources run as usual

#### Scenario: Works again
- **WHEN** the run after a pause succeeds
- **THEN** the source is back at its interval

#### Scenario: Still broken
- **WHEN** the run after a pause fails
- **THEN** the source is paused again
