# Requirement changes

The case has two separate feedback rounds. Each candidate updates Prototype, Understanding and DSL on one snapshot basis. Conversation retains the full feedback, presents any remaining option cards and applies the candidate through one adoption action. An unanswered clarification does not change the working version.

## CR-01: independent review

**Before:** [S1](../s1/understanding.md) has one Senior reviewer recording an appearance review and explicit final approval.

**Feedback:**

> Each phone needs two independent administrator reviews. If their decisions differ, a senior administrator should make the final decision.

**Follow-up choices:**

| Question | Selected policy |
| --- | --- |
| When may reviewers see each other's opinions? | After both distinct Administrator accounts submit on the current basis. |
| Who may adjudicate a conflict? | A Senior Administrator different from both initial reviewers and every current evidence author. |

**After:** [S2](../s2/understanding.md) adds review-progress and adjudication records, trusted identity rules, independent opinion visibility and conflict handling. The first review leaves the phone awaiting a second review. Two agreeing, supported current reviews can progress; disagreement requires an eligible third account. A Senior reviewer still performs explicit final approval as a separate step.

Human decisions cannot supply missing observations, modify upstream facts or change pinned ecoATM criteria. CR-01 changes project review policy. It preserves appearance-only scope, evidence content and supplier rules.

- Structured before and after: [S1.json](../s1/S1.json), [S2.json](../s2/S2.json).
- Scenario coverage: [S1 scenarios](../s1/scenarios.md), [S2 scenarios](../s2/scenarios.md).

## CR-02: per-phone delivery

**Before:** S2 contains no explicit batch, approved-report or delivery model.

**Feedback:**

> Completed phones should be deliverable even when other phones in the batch are still waiting for evidence or review.

**Follow-up choices:**

| Question | Selected policy |
| --- | --- |
| Who performs delivery? | Senior reviewer |
| What is handed off? | Approved report; retain attributable photo references. |

**After:** [S3](../s3/understanding.md) introduces batch membership, immutable approved reports, per-phone deliveries and current eligibility. Approval, report creation and delivery remain separate operations. One eligible phone can be delivered while another awaits adjudication and another awaits evidence.

Batch status is derived from current membership and valid current deliveries: `pending` when none is delivered, `partially_delivered` when some are delivered, and `delivered` when all current members have valid deliveries. This adds an explicit delivery model rather than relaxing an invented all-or-nothing rule.

Changes to an approved phone's basis first require a governed reopen with a reason. Reopening suspends current eligibility. Changed evidence invalidates only affected findings and their dependents; historical evidence, decisions, reports and delivery records remain immutable. An unchanged own opinion needs an explicit validated carry link to a new current draft. Unrelated phones remain unaffected.

- Structured before and after: [S2.json](../s2/S2.json), [S3.json](../s3/S3.json).
- Scenario coverage: [S2 scenarios](../s2/scenarios.md), [S3 scenarios](../s3/scenarios.md).
- Engineering continuation: [project analysis](../../03-engineering/project-analysis/README.md).

Snapshot labels S1/S2/S3 organize these packaged artifacts. Their retained source metadata distinguishes them from native project revision identifiers.
