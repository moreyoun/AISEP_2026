# Implementation Plan Template

## Position in AISEP

- Category: C. Phase-Specific Templates
- Template ID: `implementation_plan_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For planning coding work after task breakdown.

## Applies When

- coding can begin
- scope must be sequenced
- risk should be controlled

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- coding tasks
- branch strategy
- files/modules
- test plan
- rollback

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- file ownership unknown
- branch strategy missing
- test scope unclear
- rollback missing

## Default Workflow

1. Plan
2. Implement
3. Review
4. Merge

## Expected Artifacts

- implementation_plan.md
- code_changes
- review_notes.md

## Default Gates

- code review
- test pass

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
| Implementation Plan Template | For planning coding work after task breakdown. | file ownership unknown, branch strategy missing, test scope unclear | implementation_plan.md, code_changes |

