# Prototype / PoC Template

## Position in AISEP

- Category: A. Generic SE Lifecycle Templates
- Template ID: `prototype_poc_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For demos, research prototypes, feasibility tests, and early validation before committing to production scope.

## Applies When

- goal is learning or demonstration
- production quality is not required yet
- fast feedback matters

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- hypothesis
- success metric
- demo scope
- baseline
- evaluation plan

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- success metric unclear
- demo vs production target unclear
- baseline missing
- timebox missing

## Default Workflow

1. Goal
2. Baseline
3. Prototype
4. Evaluation
5. Report

## Expected Artifacts

- prototype
- evaluation_report.md
- demo_notes.md

## Default Gates

- demo works
- metric measured
- limitations documented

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
| Prototype / PoC Template | For demos, research prototypes, feasibility tests, and early validation before committing to production scope. | success metric unclear, demo vs production target unclear, baseline missing | prototype, evaluation_report.md |

