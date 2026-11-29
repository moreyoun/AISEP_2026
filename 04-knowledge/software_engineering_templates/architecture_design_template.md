# Architecture Design Template

## Position in AISEP

- Category: C. Phase-Specific Templates
- Template ID: `architecture_design_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For deciding system modules, interfaces, data/control flow, deployment boundaries, and constraints.

## Applies When

- implementation should not start yet
- technical choices matter
- integration or scaling exists

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- modules
- interfaces
- data flow
- control flow
- deployment
- constraints

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- module boundary unclear
- data ownership unknown
- deployment target missing
- integration boundary unknown

## Default Workflow

1. Context View
2. Component View
3. Data Flow
4. Deployment View
5. Decision Record

## Expected Artifacts

- architecture.md
- adr.md
- component_diagram.md

## Default Gates

- architecture review
- constraint review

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
| Architecture Design Template | For deciding system modules, interfaces, data/control flow, deployment boundaries, and constraints. | module boundary unclear, data ownership unknown, deployment target missing | architecture.md, adr.md |

