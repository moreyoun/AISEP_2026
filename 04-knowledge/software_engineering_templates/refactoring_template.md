# Refactoring Template

## Position in AISEP

- Category: B. Project-Type Templates
- Template ID: `refactoring_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For improving structure without changing externally visible behavior.

## Applies When

- behavior should remain stable
- technical debt is target
- tests can protect behavior

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- current architecture
- refactor target
- behavior baseline
- test coverage
- rollback plan

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- behavior baseline missing
- test coverage weak
- refactor boundary unclear
- risk unknown

## Default Workflow

1. Baseline
2. Refactor Plan
3. Incremental Change
4. Regression Test
5. Review

## Expected Artifacts

- refactor_plan.md
- test_baseline.md
- regression_report.md

## Default Gates

- baseline test
- code review
- regression pass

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
| Refactoring Template | For improving structure without changing externally visible behavior. | behavior baseline missing, test coverage weak, refactor boundary unclear | refactor_plan.md, test_baseline.md |

