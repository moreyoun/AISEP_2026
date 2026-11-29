# Infrastructure / DevOps Template

## Position in AISEP

- Category: B. Project-Type Templates
- Template ID: `infrastructure_devops_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For CI/CD, environments, deployment automation, infrastructure setup, and operational delivery.

## Applies When

- build/deploy pipeline is target
- environment and secrets matter
- rollback is needed

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- environment
- pipeline stages
- secrets
- artifact
- rollback
- monitoring

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- environment unknown
- secret handling unclear
- rollback missing
- monitoring missing

## Default Workflow

1. Pipeline Design
2. Implementation
3. Test Deploy
4. Rollback Test
5. Operational Handover

## Expected Artifacts

- pipeline_spec.md
- deployment_runbook.md
- rollback_plan.md

## Default Gates

- secret review
- deploy test
- rollback check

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
| Infrastructure / DevOps Template | For CI/CD, environments, deployment automation, infrastructure setup, and operational delivery. | environment unknown, secret handling unclear, rollback missing | pipeline_spec.md, deployment_runbook.md |

