# CRUD Admin System Template

## Position in AISEP

- Category: B. Project-Type Templates
- Template ID: `crud_admin_system_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For back-office admin panels, operational tools, and internal data management systems.

## Applies When

- main work is create/read/update/delete
- admin roles manage entities
- tables/forms dominate UI

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- entities
- fields
- validation rules
- permissions
- import/export needs

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- entity boundary unclear
- field validation unknown
- bulk operation missing
- permission scope unclear

## Default Workflow

1. Entity Modeling
2. UI Form/List Design
3. API
4. Implementation
5. QA

## Expected Artifacts

- entity_schema.md
- admin_ui_spec.md
- api_spec.yaml

## Default Gates

- schema review
- permission check
- CRUD tests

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
| CRUD Admin System Template | For back-office admin panels, operational tools, and internal data management systems. | entity boundary unclear, field validation unknown, bulk operation missing | entity_schema.md, admin_ui_spec.md |

