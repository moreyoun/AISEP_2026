# CLI / Automation Script Template

## Position in AISEP

- Category: B. Project-Type Templates
- Template ID: `cli_automation_script_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For command-line tools, repeatable scripts, data utilities, and local automation.

## Applies When

- input/output contract is clear
- idempotency matters
- operator runs command

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- command syntax
- inputs
- outputs
- error behavior
- idempotency
- logging

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- input source unknown
- destructive behavior unclear
- idempotency missing
- error handling missing

## Default Workflow

1. Command Spec
2. Implementation
3. Dry Run
4. Test
5. Documentation

## Expected Artifacts

- cli_spec.md
- script
- usage.md
- test_report.md

## Default Gates

- dry-run check
- safety review
- test pass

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
| CLI / Automation Script Template | For command-line tools, repeatable scripts, data utilities, and local automation. | input source unknown, destructive behavior unclear, idempotency missing | cli_spec.md, script |

