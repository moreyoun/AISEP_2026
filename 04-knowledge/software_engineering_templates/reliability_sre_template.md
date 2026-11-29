# Reliability / SRE Template

## Position in AISEP

- Category: D. Quality / Security / DevOps Templates
- Template ID: `reliability_sre_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For defining SLOs, error budgets, recovery behavior, and reliability controls.

## Applies When

- availability matters
- failure/recovery must be planned

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- SLO
- error budget
- failure modes
- backup
- recovery time
- monitoring

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- SLO missing
- failure mode unknown
- backup strategy unclear
- RTO/RPO unknown

## Default Workflow

1. Define SLO
2. Failure Analysis
3. Recovery Design
4. Monitor

## Expected Artifacts

- sre_plan.md
- recovery_plan.md

## Default Gates

- SLO review
- recovery drill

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
| Reliability / SRE Template | For defining SLOs, error budgets, recovery behavior, and reliability controls. | SLO missing, failure mode unknown, backup strategy unclear | sre_plan.md, recovery_plan.md |

