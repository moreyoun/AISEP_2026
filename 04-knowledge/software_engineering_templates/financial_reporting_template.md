# Financial Reporting Template

## Position in AISEP

- Category: E. Domain-Specific Enterprise Templates
- Template ID: `financial_reporting_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For finance metrics, closing reports, approval, export, and audit evidence.

## Applies When

- financial reports are generated
- metric definitions and approval matter

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- data source
- metric formula
- period
- approval
- export format
- audit trail

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- metric formula unknown
- data source unclear
- approval owner missing
- export requirement unknown

## Default Workflow

1. Requirement
2. Metric Definition
3. Data Mapping
4. Validation
5. Approval

## Expected Artifacts

- financial_metric_catalog.md
- validation_report.md

## Default Gates

- finance review
- data validation
- approval gate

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
| Financial Reporting Template | For finance metrics, closing reports, approval, export, and audit evidence. | metric formula unknown, data source unclear, approval owner missing | financial_metric_catalog.md, validation_report.md |

