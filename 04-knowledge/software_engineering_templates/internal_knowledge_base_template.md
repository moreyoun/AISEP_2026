# Internal Knowledge Base Template

## Position in AISEP

- Category: E. Domain-Specific Enterprise Templates
- Template ID: `internal_knowledge_base_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For enterprise document repositories, search, ownership, review, permissions, and versioning.

## Applies When

- documents are shared internally
- search and governance matter

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- content type
- owner
- permission
- taxonomy
- review cycle
- versioning

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- taxonomy unknown
- owner missing
- permission unclear
- review cycle missing

## Default Workflow

1. Requirement
2. Information Architecture
3. Permission Design
4. Implementation
5. Governance

## Expected Artifacts

- kb_structure.md
- content_policy.md

## Default Gates

- owner review
- permission check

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
| Internal Knowledge Base Template | For enterprise document repositories, search, ownership, review, permissions, and versioning. | taxonomy unknown, owner missing, permission unclear | kb_structure.md, content_policy.md |

