# Spec Delta

## ADDED Requirements

### Requirement: Sources that need a browser
The system SHALL fetch a source with a browser when its scraper says so, and over HTTP otherwise. The browser SHALL be closed when the run ends, however it ends.

#### Scenario: Page built with JavaScript
- **WHEN** a source that needs a browser runs
- **THEN** the events that its page adds with JavaScript are returned

#### Scenario: Stopped run
- **WHEN** a run with a browser fails or is stopped
- **THEN** no browser is left running
