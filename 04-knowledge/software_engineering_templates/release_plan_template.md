# Release Plan Template

## Position in AISEP

- Category: C. Phase-Specific Templates
- Template ID: `release_plan_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For preparing versioned release or deployment.

## Applies When

- software is ready to ship
- deployment or handover needs control

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- version
- release scope
- deployment steps
- rollback
- release notes

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- release owner unknown
- rollback missing
- environment unknown
- communication plan missing

## Default Workflow

1. Scope
2. Package
3. Deploy
4. Verify
5. Announce

## Expected Artifacts

- release_plan.md
- release_notes.md
- rollback_plan.md

## Default Gates

- release approval
- smoke test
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
| Release Plan Template | For preparing versioned release or deployment. | release owner unknown, rollback missing, environment unknown | release_plan.md, release_notes.md |

