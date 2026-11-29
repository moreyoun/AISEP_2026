# Data Pipeline Template

## Position in AISEP

- Category: B. Project-Type Templates
- Template ID: `data_pipeline_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For ETL, data synchronization, batch jobs, streaming jobs, and data quality workflows.

## Applies When

- data moves between systems
- transformation or schedule exists
- data correctness matters

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- source
- target
- transformation rules
- schedule
- quality checks
- lineage

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- source schema unknown
- transformation rule missing
- schedule unknown
- failure handling unclear

## Default Workflow

1. Source Analysis
2. Transform Design
3. Pipeline Implementation
4. Data Quality Check
5. Operation

## Expected Artifacts

- pipeline_spec.md
- data_quality_report.md
- lineage.md

## Default Gates

- schema validation
- data quality gate
- recovery test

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
| Data Pipeline Template | For ETL, data synchronization, batch jobs, streaming jobs, and data quality workflows. | source schema unknown, transformation rule missing, schedule unknown | pipeline_spec.md, data_quality_report.md |

