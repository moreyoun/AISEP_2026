# Performance Test Template

## Position in AISEP

- Category: D. Quality / Security / DevOps Templates
- Template ID: `performance_test_template`
- Role: process knowledge asset used by the AISEP Software Engineering Orchestration Layer.
- It is selected, instantiated, and compiled into task graph by AISEP; it is not the harness itself.

## Scenario

For validating latency, throughput, concurrency, and resource behavior.

## Applies When

- performance matters
- expected load can be defined

## Required Inputs / Expected Fields

These fields are the basis for requirement parsing and ambiguity detection.

- load profile
- latency target
- throughput target
- test environment
- bottleneck criteria

## Ambiguities / Gap Checks

AISEP should compare the user input with this template's expected fields. Missing, vague, or conflicting fields become ambiguities and clarification questions.

- load profile unknown
- threshold missing
- environment mismatch
- data volume unknown

## Default Workflow

1. Profile
2. Benchmark
3. Analyze
4. Optimize
5. Report

## Expected Artifacts

- performance_plan.md
- benchmark_report.md

## Default Gates

- performance threshold
- capacity review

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
| Performance Test Template | For validating latency, throughput, concurrency, and resource behavior. | load profile unknown, threshold missing, environment mismatch | performance_plan.md, benchmark_report.md |

