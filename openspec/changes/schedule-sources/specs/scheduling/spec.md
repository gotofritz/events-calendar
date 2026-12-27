# Spec Delta

## Purpose

Keeps the calendar current without the user.

## ADDED Requirements

### Requirement: Runs on time
The system SHALL run each source that is switched on at its interval, and SHALL NOT run one that is switched off.

#### Scenario: Source is due
- **WHEN** the interval of a source has passed since its last run
- **THEN** the source runs

#### Scenario: Source is off
- **WHEN** a source is switched off
- **THEN** it does not run, whatever its interval

### Requirement: One run at a time for each source
The system SHALL NOT start a source that is still running, and SHALL limit how many sources run at the same time.

#### Scenario: Slow source
- **WHEN** a source is due and its last run has not ended
- **THEN** no second run starts

#### Scenario: Limit reached
- **WHEN** more sources are due than may run together
- **THEN** the others wait for their turn

### Requirement: Record of runs
The system SHALL record each run with its start, end, result and counts, and the API SHALL show them.

#### Scenario: Failed run
- **WHEN** a run fails
- **THEN** its record has the reason, and other sources are not affected
