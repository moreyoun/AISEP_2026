# Legacy Migration Template

## Position in AISEP

- Category: B. Project-Type Templates
- Template ID: `legacy_migration_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For moving old systems, databases, or workflows into a new platform or architecture.

## Applies When

- existing system must be replaced or moved
- compatibility and regression matter

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- current inventory
- dependency map
- migration scope
- data migration
- cutover plan

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- legacy behavior unknown
- dependency map missing
- data quality unclear
- cutover strategy unknown

## Default Workflow

1. Inventory
2. Dependency Mapping
3. Migration Plan
4. Migration
5. Regression Test
6. Cutover

## Expected Artifacts

- inventory.md
- migration_plan.md
- regression_report.md

## Default Gates

- impact review
- regression pass
- cutover approval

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
| Legacy Migration Template | For moving old systems, databases, or workflows into a new platform or architecture. | legacy behavior unknown, dependency map missing, data quality unclear | inventory.md, migration_plan.md |

