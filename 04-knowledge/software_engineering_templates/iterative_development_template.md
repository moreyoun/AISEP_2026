# Iterative Development Template

## Position in AISEP

- Category: A. Generic SE Lifecycle Templates
- Template ID: `iterative_development_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For projects where the target is clear but details need repeated refinement through working increments.

## Applies When

- requirements are partially known
- feedback is expected after each iteration
- prototype learning matters

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- iteration goal
- feedback source
- scope slice
- review cadence
- definition of done

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- iteration size unclear
- feedback owner unknown
- done criteria missing
- scope creep risk

## Default Workflow

1. Iteration Planning
2. Build
3. Review
4. Refine

## Expected Artifacts

- iteration_plan.md
- increment_artifacts
- review_notes.md

## Default Gates

- iteration review
- regression check
- scope update approval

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
| Iterative Development Template | For projects where the target is clear but details need repeated refinement through working increments. | iteration size unclear, feedback owner unknown, done criteria missing | iteration_plan.md, increment_artifacts |

