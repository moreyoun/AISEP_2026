# Retirement Template

## Position in AISEP

- Category: C. Phase-Specific Templates
- Template ID: `retirement_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For deprecating, replacing, or shutting down software systems.

## Applies When

- system is being retired
- data and users must migrate or stop safely

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- deprecation scope
- user communication
- data export
- replacement
- shutdown date

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- data retention unknown
- replacement unclear
- user impact unknown
- shutdown owner missing

## Default Workflow

1. Deprecation Plan
2. Migration
3. Communication
4. Shutdown
5. Verification

## Expected Artifacts

- retirement_plan.md
- data_export_report.md

## Default Gates

- data retention check
- shutdown approval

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
| Retirement Template | For deprecating, replacing, or shutting down software systems. | data retention unknown, replacement unclear, user impact unknown | retirement_plan.md, data_export_report.md |

