# Spec Delta

## Purpose

Tells the user how the collecting goes, and when a source needs attention.

## ADDED Requirements

### Requirement: Numbers for each source
The API SHALL give for each source, over a time that the question names, the share of runs that succeeded, how long they took, and how many events were found, matched with a known one, and changed.

#### Scenario: Last week
- **WHEN** the numbers of the last seven days are asked
- **THEN** the answer has them for each source, also for one that did not run

### Requirement: Alerts
The system SHALL give an alert when a source is paused for failing, and when a run finds far fewer events than is usual for that source.

#### Scenario: Suddenly empty
- **WHEN** a source that usually has about forty events answers well and has none
- **THEN** there is an alert that names the source

#### Scenario: As usual again
- **WHEN** the next run finds the usual number
- **THEN** the alert is over

### Requirement: Logs
Each line of the log about a run SHALL name the source and the run.

#### Scenario: Two sources at once
- **WHEN** two sources run at the same time
- **THEN** each line says to which of them it belongs
