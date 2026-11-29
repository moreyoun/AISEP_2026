# Compliance Evidence Template

## Position in AISEP

- Category: E. Domain-Specific Enterprise Templates
- Template ID: `compliance_evidence_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For collecting, mapping, and maintaining evidence for audits and control frameworks.

## Applies When

- audit evidence must be collected
- controls and ownership matter

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- control item
- evidence type
- owner
- frequency
- retention
- exception

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- control scope unknown
- evidence format missing
- owner unknown
- retention rule unclear

## Default Workflow

1. Control Mapping
2. Evidence Collection
3. Review
4. Archive

## Expected Artifacts

- control_matrix.md
- evidence_log.md

## Default Gates

- evidence completeness
- audit review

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
| Compliance Evidence Template | For collecting, mapping, and maintaining evidence for audits and control frameworks. | control scope unknown, evidence format missing, owner unknown | control_matrix.md, evidence_log.md |

