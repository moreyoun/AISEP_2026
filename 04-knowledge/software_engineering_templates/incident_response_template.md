# Incident Response Template

## Position in AISEP

- Category: D. Quality / Security / DevOps Templates
- Template ID: `incident_response_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For handling production failures, security incidents, and operational disruptions.

## Applies When

- production system exists
- response roles and escalation matter

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- severity levels
- on-call owner
- triage steps
- communication
- postmortem

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- severity definition missing
- owner unknown
- escalation path missing
- postmortem format unknown

## Default Workflow

1. Detect
2. Triage
3. Mitigate
4. Communicate
5. Postmortem

## Expected Artifacts

- incident_runbook.md
- postmortem_template.md

## Default Gates

- runbook review
- drill check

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
| Incident Response Template | For handling production failures, security incidents, and operational disruptions. | severity definition missing, owner unknown, escalation path missing | incident_runbook.md, postmortem_template.md |

