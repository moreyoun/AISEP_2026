# V-Model Template

## Position in AISEP

- Category: A. Generic SE Lifecycle Templates
- Template ID: `v_model_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For high-assurance work where every requirement/design level must map to a verification level.

## Applies When

- traceability is important
- verification must be planned early
- regulatory or safety expectations exist

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- system requirements
- architecture
- detailed design
- test mapping
- acceptance criteria

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- requirement-test trace missing
- verification level unclear
- acceptance owner unknown
- risk classification missing

## Default Workflow

1. Requirement
2. Architecture
3. Detailed Design
4. Implementation
5. Unit Test
6. Integration Test
7. System Test
8. Acceptance Test

## Expected Artifacts

- traceability_matrix.md
- test_plan.md
- verification_report.md

## Default Gates

- trace coverage
- test pass
- acceptance signoff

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
| V-Model Template | For high-assurance work where every requirement/design level must map to a verification level. | requirement-test trace missing, verification level unclear, acceptance owner unknown | traceability_matrix.md, test_plan.md |

