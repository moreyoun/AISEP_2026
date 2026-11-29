# Privacy / Data Protection Template

## Position in AISEP

- Category: D. Quality / Security / DevOps Templates
- Template ID: `privacy_data_protection_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For systems processing personal, financial, employee, or otherwise sensitive data.

## Applies When

- PII or sensitive data exists
- data retention or access needs control

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- data categories
- purpose
- access
- retention
- deletion
- audit

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- PII scope unknown
- retention missing
- access purpose unclear
- deletion process unknown

## Default Workflow

1. Data Inventory
2. Access Review
3. Retention Design
4. Audit

## Expected Artifacts

- data_protection.md
- data_inventory.yaml

## Default Gates

- privacy review
- access check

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
| Privacy / Data Protection Template | For systems processing personal, financial, employee, or otherwise sensitive data. | PII scope unknown, retention missing, access purpose unclear | data_protection.md, data_inventory.yaml |

