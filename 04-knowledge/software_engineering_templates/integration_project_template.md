# Integration Project Template

## Position in AISEP

- Category: B. Project-Type Templates
- Template ID: `integration_project_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For connecting ERP, CRM, SSO, payment, finance, messaging, or third-party APIs.

## Applies When

- two or more systems exchange data
- contracts and failure handling matter

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- source system
- target system
- data mapping
- auth
- sync mode
- failure handling

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- system owner unknown
- contract unclear
- auth method missing
- retry/rollback unknown

## Default Workflow

1. Integration Requirement
2. Contract Mapping
3. Implementation
4. Integration Test
5. Operation

## Expected Artifacts

- integration_contract.md
- mapping_table.md
- integration_test_report.md

## Default Gates

- contract review
- security check
- integration test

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
| Integration Project Template | For connecting ERP, CRM, SSO, payment, finance, messaging, or third-party APIs. | system owner unknown, contract unclear, auth method missing | integration_contract.md, mapping_table.md |

