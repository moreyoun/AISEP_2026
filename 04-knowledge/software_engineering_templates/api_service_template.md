# API Service Template

## Position in AISEP

- Category: B. Project-Type Templates
- Template ID: `api_service_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For backend services, microservices, platform APIs, or integration endpoints.

## Applies When

- API is main delivery
- external or internal clients consume service
- contract stability matters

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- endpoint list
- request/response schema
- auth
- error model
- rate limit
- versioning

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- client contract unknown
- auth method unclear
- error handling missing
- versioning policy unknown

## Default Workflow

1. Requirement
2. API Contract
3. Architecture
4. Implementation
5. Integration Test

## Expected Artifacts

- openapi.yaml
- service_architecture.md
- integration_test_report.md

## Default Gates

- API review
- contract test
- security check

## AISEP Usage

1. `Requirement Parser` extracts fields related to this template.
2. `Domain Classifier` checks whether the project matches the template triggers.
3. `Process Template Selector` selects this template if the triggers are satisfied.
4. `Task Decomposer` instantiates stages into executable task nodes.
5. `Capability Router` binds tasks to skills, agents, commands, or MCP tools.
6. `Constraint Binder` attaches the gates listed above.
7. `Trace Normalizer` records evidence from the harness as standard trace.
8. `Evaluation Manager` checks outputs against gates and artifacts.

## PPT Table

| Template | Scenario | Key ambiguities | Main outputs |
|---|---|---|---|
| API Service Template | For backend services, microservices, platform APIs, or integration endpoints. | client contract unknown, auth method unclear, error handling missing | openapi.yaml, service_architecture.md |

