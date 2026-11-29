# Agile / Scrum Template

## Position in AISEP

- Category: A. Generic SE Lifecycle Templates
- Template ID: `agile_scrum_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For product-oriented teams that manage work through backlog, sprint planning, review, and retrospective cycles.

## Applies When

- product backlog exists or can be created
- short cycles are acceptable
- stakeholders can review frequently

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- product goal
- backlog items
- sprint length
- definition of done
- review participants

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- product owner unclear
- backlog priority missing
- sprint cadence unknown
- definition of done missing

## Default Workflow

1. Backlog
2. Sprint Planning
3. Sprint Execution
4. Review
5. Retrospective

## Expected Artifacts

- product_backlog.md
- sprint_plan.md
- increment_review.md

## Default Gates

- sprint review
- done check
- retrospective action items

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
| Agile / Scrum Template | For product-oriented teams that manage work through backlog, sprint planning, review, and retrospective cycles. | product owner unclear, backlog priority missing, sprint cadence unknown | product_backlog.md, sprint_plan.md |

