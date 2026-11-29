# Procurement Approval Template

## Position in AISEP

- Category: E. Domain-Specific Enterprise Templates
- Template ID: `procurement_approval_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For internal purchase request and procurement approval systems.

## Applies When

- purchase requests exist
- approval chain exists
- financial/audit data matters

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- purchase amount
- approval threshold
- supplier
- budget code
- finance review
- audit log

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- approval threshold unknown
- supplier scope unknown
- budget rule missing
- ERP integration unclear

## Default Workflow

1. Requirement
2. Approval Rule Design
3. Data Model
4. Implementation
5. QA

## Expected Artifacts

- procurement_requirements.md
- approval_rules.yaml

## Default Gates

- approval review
- audit check
- finance review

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
| Procurement Approval Template | For internal purchase request and procurement approval systems. | approval threshold unknown, supplier scope unknown, budget rule missing | procurement_requirements.md, approval_rules.yaml |

