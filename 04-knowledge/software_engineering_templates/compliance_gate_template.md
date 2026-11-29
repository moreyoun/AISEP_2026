# Compliance Gate Template

## Position in AISEP

- Category: D. Quality / Security / DevOps Templates
- Template ID: `compliance_gate_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For projects requiring approvals, evidence, auditability, or regulated process control.

## Applies When

- compliance evidence is required
- manual approvals are required

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- control items
- evidence
- approvers
- retention
- exceptions

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- control owner missing
- evidence format unknown
- approval rule unclear

## Default Workflow

1. Map Controls
2. Collect Evidence
3. Approval
4. Archive

## Expected Artifacts

- compliance_matrix.md
- evidence_log.md

## Default Gates

- approval gate
- evidence completeness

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
| Compliance Gate Template | For projects requiring approvals, evidence, auditability, or regulated process control. | control owner missing, evidence format unknown, approval rule unclear | compliance_matrix.md, evidence_log.md |

