# Acquisition / Supplier Template

## Position in AISEP

- Category: A. Generic SE Lifecycle Templates
- Template ID: `acquisition_supplier_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For projects involving external vendors, purchased software, outsourcing, or supplier-delivered components.

## Applies When

- external supplier is involved
- acceptance and contract boundaries matter
- delivery evidence is needed

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- acquisition need
- supplier requirement
- acceptance criteria
- SLA
- handover evidence

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- supplier responsibility unclear
- acceptance criteria missing
- SLA missing
- integration boundary unknown

## Default Workflow

1. Need Definition
2. Supplier Requirement
3. Evaluation
4. Acceptance
5. Operation Handover

## Expected Artifacts

- supplier_requirements.md
- acceptance_report.md
- handover.md

## Default Gates

- supplier review
- acceptance test
- handover approval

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
| Acquisition / Supplier Template | For projects involving external vendors, purchased software, outsourcing, or supplier-delivered components. | supplier responsibility unclear, acceptance criteria missing, SLA missing | supplier_requirements.md, acceptance_report.md |

