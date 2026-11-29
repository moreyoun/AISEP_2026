# HR Onboarding Template

## Position in AISEP

- Category: E. Domain-Specific Enterprise Templates
- Template ID: `hr_onboarding_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For onboarding employees across HR, IT, manager, equipment, account, and training tasks.

## Applies When

- employee lifecycle workflow exists
- multiple departments coordinate tasks

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- employee type
- department
- equipment
- account provisioning
- training
- start date

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- role package unknown
- account list missing
- equipment rule unknown
- training requirements unclear

## Default Workflow

1. Requirement
2. Task Checklist
3. Workflow
4. Integration
5. Review

## Expected Artifacts

- onboarding_workflow.md
- raci.md

## Default Gates

- HR review
- IT approval
- completion check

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
| HR Onboarding Template | For onboarding employees across HR, IT, manager, equipment, account, and training tasks. | role package unknown, account list missing, equipment rule unknown | onboarding_workflow.md, raci.md |

