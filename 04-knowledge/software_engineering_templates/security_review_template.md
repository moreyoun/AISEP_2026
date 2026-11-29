# Security Review Template

## Position in AISEP

- Category: D. Quality / Security / DevOps Templates
- Template ID: `security_review_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For identifying security risks in design, code, dependencies, and operations.

## Applies When

- auth, permissions, secrets, external input, or sensitive data exist

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- assets
- threats
- auth
- authorization
- secrets
- dependency risk

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- asset unknown
- permission boundary unclear
- secret handling missing
- threat model absent

## Default Workflow

1. Asset Review
2. Threat Review
3. Control Mapping
4. Verification

## Expected Artifacts

- security_review.md
- threat_model.md

## Default Gates

- security approval
- secret scan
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
| Security Review Template | For identifying security risks in design, code, dependencies, and operations. | asset unknown, permission boundary unclear, secret handling missing | security_review.md, threat_model.md |

