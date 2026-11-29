# Ticket / Service Desk Template

## Position in AISEP

- Category: E. Domain-Specific Enterprise Templates
- Template ID: `ticket_service_desk_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For support requests, incident tickets, assignment, SLA, escalation, and resolution tracking.

## Applies When

- users submit tickets
- support teams handle queues
- SLA matters

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- ticket type
- priority
- assignment rule
- SLA
- escalation
- resolution code

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- priority model unknown
- SLA missing
- assignment rule unclear
- escalation owner unknown

## Default Workflow

1. Requirement
2. Queue Model
3. SLA Design
4. Implementation
5. Reporting

## Expected Artifacts

- ticket_workflow.md
- sla_rules.yaml

## Default Gates

- SLA review
- routing test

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
| Ticket / Service Desk Template | For support requests, incident tickets, assignment, SLA, escalation, and resolution tracking. | priority model unknown, SLA missing, assignment rule unclear | ticket_workflow.md, sla_rules.yaml |

