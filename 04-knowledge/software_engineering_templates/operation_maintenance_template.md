# Operation / Maintenance Template

## Position in AISEP

- Category: C. Phase-Specific Templates
- Template ID: `operation_maintenance_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For running and supporting software after delivery.

## Applies When

- system must be operated
- support and monitoring matter

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- support owner
- monitoring
- alerting
- incident handling
- maintenance schedule

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- operator unknown
- monitoring missing
- SLA unknown
- incident path unclear

## Default Workflow

1. Operate
2. Monitor
3. Support
4. Improve

## Expected Artifacts

- runbook.md
- monitoring_plan.md
- support_process.md

## Default Gates

- runbook review
- monitoring check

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
| Operation / Maintenance Template | For running and supporting software after delivery. | operator unknown, monitoring missing, SLA unknown | runbook.md, monitoring_plan.md |

