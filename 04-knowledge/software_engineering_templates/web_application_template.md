# Web Application Template

## Position in AISEP

- Category: B. Project-Type Templates
- Template ID: `web_application_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For browser-based SaaS, portals, internal tools, and full-stack web products.

## Applies When

- browser UI required
- frontend/backend split exists
- user experience matters

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- user flows
- routes
- frontend states
- backend APIs
- auth
- deployment target

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- UI flow unclear
- responsive needs unknown
- auth unknown
- deployment target missing

## Default Workflow

1. Requirement
2. UX Flow
3. Architecture
4. Frontend/Backend Implementation
5. QA
6. Deploy

## Expected Artifacts

- ux_flow.md
- frontend_spec.md
- backend_api_spec.md

## Default Gates

- UX review
- e2e tests
- deployment check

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
| Web Application Template | For browser-based SaaS, portals, internal tools, and full-stack web products. | UI flow unclear, responsive needs unknown, auth unknown | ux_flow.md, frontend_spec.md |

