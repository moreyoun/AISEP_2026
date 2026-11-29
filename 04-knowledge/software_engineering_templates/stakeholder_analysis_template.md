# Stakeholder Analysis Template

## Position in AISEP

- Category: C. Phase-Specific Templates
- Template ID: `stakeholder_analysis_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For identifying users, decision makers, reviewers, operators, and affected parties.

## Applies When

- many roles exist
- approval or responsibility is unclear
- enterprise process crosses teams

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- stakeholder list
- role
- decision right
- review responsibility
- operational responsibility

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- decision owner unknown
- reviewer missing
- operator role unclear
- conflict between stakeholders

## Default Workflow

1. Identify
2. Map Responsibilities
3. Resolve Gaps
4. Confirm

## Expected Artifacts

- stakeholder_map.md
- raci.md

## Default Gates

- owner confirmation
- RACI review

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
| Stakeholder Analysis Template | For identifying users, decision makers, reviewers, operators, and affected parties. | decision owner unknown, reviewer missing, operator role unclear | stakeholder_map.md, raci.md |

