# CI/CD Template

## Position in AISEP

- Category: D. Quality / Security / DevOps Templates
- Template ID: `ci_cd_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For automating build, test, package, deploy, and rollback.

## Applies When

- repeatable delivery needed
- pipeline should run automatically

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- build steps
- test steps
- artifact
- environment
- deploy steps
- rollback

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- environment unknown
- artifact format missing
- rollback unknown
- secret handling unclear

## Default Workflow

1. Build
2. Test
3. Package
4. Deploy
5. Verify

## Expected Artifacts

- pipeline.yaml
- deployment_runbook.md

## Default Gates

- pipeline pass
- deploy verification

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
| CI/CD Template | For automating build, test, package, deploy, and rollback. | environment unknown, artifact format missing, rollback unknown | pipeline.yaml, deployment_runbook.md |

