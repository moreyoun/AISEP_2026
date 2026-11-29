# Secure SDLC Template

## Position in AISEP

- Category: D. Quality / Security / DevOps Templates
- Template ID: `secure_sdlc_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For adding security activities across the development lifecycle.

## Applies When

- production or sensitive software
- security must be built into process

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- security requirements
- secure design
- secure coding
- security testing
- release evidence

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- security requirement missing
- security test missing
- secure coding standard unknown

## Default Workflow

1. Security Requirement
2. Secure Design
3. Secure Implementation
4. Security Test
5. Release Review

## Expected Artifacts

- secure_sdlc_plan.md
- security_test_report.md

## Default Gates

- secure design review
- security test pass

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
| Secure SDLC Template | For adding security activities across the development lifecycle. | security requirement missing, security test missing, secure coding standard unknown | secure_sdlc_plan.md, security_test_report.md |

