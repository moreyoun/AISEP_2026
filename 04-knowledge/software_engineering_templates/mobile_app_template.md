# Mobile App Template

## Position in AISEP

- Category: B. Project-Type Templates
- Template ID: `mobile_app_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For iOS, Android, or cross-platform applications with device constraints and app release process.

## Applies When

- mobile client required
- device permissions matter
- app store or enterprise distribution exists

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- platform
- offline needs
- push notification
- device capability
- API sync
- release channel

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- platform choice unclear
- offline scope unknown
- push need unknown
- release target missing

## Default Workflow

1. Requirement
2. Mobile UX
3. API Sync Design
4. Implementation
5. Device Test
6. Release

## Expected Artifacts

- mobile_spec.md
- api_sync_contract.md
- device_test_report.md

## Default Gates

- device compatibility
- privacy permission review
- release approval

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
| Mobile App Template | For iOS, Android, or cross-platform applications with device constraints and app release process. | platform choice unclear, offline scope unknown, push need unknown | mobile_spec.md, api_sync_contract.md |

