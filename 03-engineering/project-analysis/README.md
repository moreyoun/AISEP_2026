# Project analysis

The implementation plan consumes the [S3 requirement artifact](../../01-requirements/s3/S3.json). Project characteristics determine the required engineering work and verification boundaries. The complete planning object is [process-plan.json](../lifecycle/process-plan.json).

## Project characteristics

| Characteristic | Project value | Source reference | Engineering consequence |
| --- | --- | --- | --- |
| Product | Internal Web application | source.opening | Deliver one usable application with persistent records and separate staff logins. |
| Integration | Existing upstream diagnostic agent | external.upstream-agent | Validate an attributable import contract; do not rebuild hardware collection or functional tests. |
| Decision risk | Human-reviewed appearance decisions | source.cr-01 | Check independent opinions, eligible adjudication and explicit final approval before any report or delivery. |
| Requirement uncertainty | Two scoped requirement changes | source.cr-02 | Freeze S3 for implementation and trace subsequent corrections to their affected evidence and checks. |
| Data and history | Photos, supplied results and immutable decisions | rule.current-basis | Model exact source versions, controlled reopening and selective invalidation before building the interface. |
| Delivery unit | One phone within a pending batch | rule.batch-aggregation | Validate device eligibility independently from aggregate batch progress. |

## Implementation boundary

The application receives attributable upstream records; it does not rebuild phone diagnostics. Its responsibilities are photo evidence, supported appearance proposals, independent reviews, eligible adjudication, explicit human approval, immutable reports and per-phone delivery. Separate staff logins and persistent storage are part of the software.

Continue with [method selection](../method-selection/README.md).
