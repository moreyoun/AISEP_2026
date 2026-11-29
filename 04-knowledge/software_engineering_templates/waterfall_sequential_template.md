# Waterfall / Sequential Template

## Position in AISEP

- Category: A. Generic SE Lifecycle Templates
- Template ID: `waterfall_sequential_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For projects with stable requirements, strong documentation needs, and formal approvals before build starts.

## Applies When

- requirements are expected to be stable
- customer or manager wants phase-by-phase signoff
- change cost is high

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- business goal
- stakeholders
- complete requirement set
- acceptance criteria
- change control rule

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- requirements are incomplete
- approval owner unclear
- change process unknown
- acceptance criteria missing

## Default Workflow

1. Requirement
2. Design
3. Implementation
4. Verification
5. Delivery

## Expected Artifacts

- requirements.md
- design.md
- test_report.md
- delivery_report.md

## Default Gates

- requirement signoff
- design review
- verification pass
- delivery acceptance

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
| Waterfall / Sequential Template | For projects with stable requirements, strong documentation needs, and formal approvals before build starts. | requirements are incomplete, approval owner unclear, change process unknown | requirements.md, design.md |

