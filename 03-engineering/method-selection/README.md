# Method selection

The selected approach is **Iterative delivery with paired verification**. It uses the fixed S3 requirement basis, coherent reviewable deliverables and corresponding acceptance checks. The source retains the planned selection metadata in [process-plan.json](../lifecycle/process-plan.json).

## Iterative delivery with paired verification — selected

Work from a fixed requirement version, build coherent deliverables, and pair each behavior with an acceptance check.

**Strengths:** Short implementation steps with explicit evidence, access and delivery gates.

**Limitation:** Changes still need impact review; an iteration is not permission to rewrite unrelated requirements.

| Project characteristic | Reason |
| --- | --- |
| profile.review | The independent-review and approval rules need explicit verification before release. |
| profile.integration | The upstream boundary can be checked using synthetic records before a live connection is available. |
| profile.change | Version-bound feedback already defines two controlled iterations; S3 can now serve as the implementation baseline. |
| profile.evidence | Persistent evidence and current-basis behavior require tests at service and full-system levels. |

## Single sequential implementation

Implement the entire fixed scope before a complete integrated review.

**Strengths:** Simple stage order and one stable baseline.

**Limitation:** Finds cross-cutting review, evidence and access mistakes late.

## Continuous unstructured changes

Implement the next request without a fixed requirement or acceptance basis.

**Strengths:** Low initial planning overhead.

**Limitation:** Weakens reproducibility, change boundaries and report traceability.

## Use in the plan

Each lifecycle stage names required inputs, outputs and release conditions. Missing or failed evidence blocks the intended successor. Requirement changes receive impact review; a task capability hint describes the engineering work rather than an assigned agent.

Continue with the [lifecycle](../lifecycle/README.md) and [task definitions](../tasks/task-definitions.md).
