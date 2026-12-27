# Spec Delta

## ADDED Requirements

### Requirement: Old raw data is deleted
The system SHALL delete raw data that was processed once it is older than a limit, which is a setting. It SHALL keep raw data that failed or was not processed until a longer limit.

#### Scenario: Old and processed
- **WHEN** raw data was processed and is older than the limit
- **THEN** the next pruning deletes it

#### Scenario: Old and failed
- **WHEN** raw data failed, and is older than the first limit but not the second
- **THEN** it is kept

#### Scenario: Kill switch
- **WHEN** the kill switch is on
- **THEN** pruning goes on

### Requirement: Events outlive their raw data
Pruning SHALL NOT delete or change an event, its history or a correction.

#### Scenario: Raw data gone
- **WHEN** all raw data of an event was deleted
- **THEN** the event, its versions and its corrections are as they were
