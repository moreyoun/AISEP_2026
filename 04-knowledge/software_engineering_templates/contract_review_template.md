# Contract Review Template

## Position in AISEP

- Category: E. Domain-Specific Enterprise Templates
- Template ID: `contract_review_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For legal/finance/business contract upload, review, versioning, approval, signature, and archive.

## Applies When

- contract documents are reviewed
- legal approval matters
- versions and signatures matter

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- contract type
- reviewers
- version history
- signature process
- archive rule

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- review sequence unknown
- signature platform unclear
- version policy missing
- retention unknown

## Default Workflow

1. Requirement
2. Review Flow
3. Document Model
4. Implementation
5. Audit

## Expected Artifacts

- contract_flow.md
- document_policy.md

## Default Gates

- legal review
- version audit
- retention check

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
| Contract Review Template | For legal/finance/business contract upload, review, versioning, approval, signature, and archive. | review sequence unknown, signature platform unclear, version policy missing | contract_flow.md, document_policy.md |

