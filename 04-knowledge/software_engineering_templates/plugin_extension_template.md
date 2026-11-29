# Plugin / Extension Template

## Position in AISEP

- Category: B. Project-Type Templates
- Template ID: `plugin_extension_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For IDE plugins, platform extensions, browser extensions, or extensibility modules.

## Applies When

- host platform exists
- extension point is defined
- compatibility matters

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- host platform
- extension API
- permissions
- packaging
- compatibility matrix

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- extension point unclear
- permission boundary unknown
- packaging target missing
- version compatibility unclear

## Default Workflow

1. Extension Contract
2. Implementation
3. Compatibility Test
4. Packaging
5. Release

## Expected Artifacts

- extension_spec.md
- compatibility_report.md
- release_package.md

## Default Gates

- permission review
- compatibility pass
- package validation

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
| Plugin / Extension Template | For IDE plugins, platform extensions, browser extensions, or extensibility modules. | extension point unclear, permission boundary unknown, packaging target missing | extension_spec.md, compatibility_report.md |

