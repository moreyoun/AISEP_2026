# Expense Reimbursement Template

## Position in AISEP

- Category: E. Domain-Specific Enterprise Templates
- Template ID: `expense_reimbursement_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For employee expense claims, invoice review, finance approval, and payment tracking.

## Applies When

- employees submit expenses
- finance approval exists
- receipts or invoices are required

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- expense category
- invoice attachment
- approval chain
- payment status
- policy rule

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- policy unknown
- invoice validation unclear
- payment integration unknown
- approval threshold missing

## Default Workflow

1. Requirement
2. Policy Model
3. Workflow
4. Implementation
5. Finance QA

## Expected Artifacts

- expense_requirements.md
- policy_rules.yaml

## Default Gates

- policy review
- finance approval
- audit check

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
| Expense Reimbursement Template | For employee expense claims, invoice review, finance approval, and payment tracking. | policy unknown, invoice validation unclear, payment integration unknown | expense_requirements.md, policy_rules.yaml |

