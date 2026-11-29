# S3: acceptance scenarios

All 31 scenario definitions from [S3.json](S3.json) appear below. Expected results specify the contract; `observedResult` remains as recorded in the JSON.

## Scenario index

| ID | Scenario | Acceptance |
| --- | --- | --- |
| scenario.supported-approval | Agreement then separate human approval | `acceptance.supported-approval` |
| scenario.no-photos | No actual photos | `acceptance.no-photos` |
| scenario.request-not-upload | Requested photo still missing | `acceptance.request-not-upload` |
| scenario.photo-replacement | Relevant replacement preserves independent findings | `acceptance.photo-replacement` |
| scenario.unknown-prerequisite | Unknown illumination and independent housing | `acceptance.unknown-prerequisite` |
| scenario.inspector-refusal | Inspector review and approval refusal | `acceptance.inspector-refusal` |
| scenario.review-completeness | Incomplete review fields | `acceptance.review-completeness` |
| scenario.stale-review | Outdated review cannot finalize | `acceptance.stale-review` |
| scenario.upstream-correction | New attributable upstream revision | `acceptance.upstream-correction` |
| scenario.result-purity | Separated result and pure reads | `acceptance.result-purity` |
| scenario.wrong-device-session | Wrong phone or acquisition session | `acceptance.identity-association` |
| scenario.supplier-labels | Vendor pass is not an ecoATM result | `acceptance.unknown-prerequisite` |
| scenario.standard-version | Changed applicable standard basis | `acceptance.stale-review` |
| scenario.first-review-pending | Only first review submitted | `acceptance.first-review-pending` |
| scenario.conflict-adjudication | Disagreement and third senior resolution | `acceptance.conflict-adjudication` |
| scenario.duplicate-reviewer | Duplicate-account review refused | `acceptance.duplicate-reviewer` |
| scenario.adjudicator-identity | Reviewer and evidence-author adjudication denied | `acceptance.adjudicator-identity` |
| scenario.opinion-isolation | Peer opinions hidden before both current submissions | `acceptance.opinion-isolation` |
| scenario.unknown-during-adjudication | Adjudication preserves unknown evidence | `acceptance.unknown-during-adjudication` |
| scenario.current-review-basis | Changed basis invalidates the current review gate | `acceptance.current-review-basis` |
| scenario.partial-batch-delivery | Deliver one eligible phone independently | `acceptance.partial-batch-delivery` |
| scenario.batch-zero-delivered | No delivered members means pending | `acceptance.batch-zero-delivered` |
| scenario.batch-all-delivered | All current members delivered completes the batch | `acceptance.batch-all-delivered` |
| scenario.selective-evidence-invalidation | Replacement evidence is selective | `acceptance.selective-evidence-invalidation` |
| scenario.immutable-report-history | Report history survives basis changes | `acceptance.immutable-report-history` |
| scenario.validated-component-carry | Carry only a proven unchanged own component | `acceptance.validated-component-carry` |
| scenario.invalid-component-carry | Reject unproven or peer opinion reuse | `acceptance.invalid-component-carry` |
| scenario.unauthorized-delivery | Only the authorized role may create reports and deliver | `acceptance.unauthorized-delivery` |
| scenario.stale-report-delivery | Reject stale report or missing approval | `acceptance.stale-report-delivery` |
| scenario.batch-opinion-isolation | Batch and report paths preserve independent review | `acceptance.batch-opinion-isolation` |
| scenario.governed-reopen | Reopen an approved phone explicitly before correction | `acceptance.governed-reopen` |

## Agreement then separate human approval

`scenario.supported-approval`

Two distinct accounts agree on the current basis before explicit human final approval.

Authored verification trace; all inputs and expectations below are test conditions, not completed operations or observed results.

**Given:** TEST-001 has current supported appearance findings, attributable evidence and pinned source basis. Administrator accounts admin-a/admin-b and final approver senior-c are trusted test identities.

**Acceptance:** `acceptance.supported-approval`.

**Change:** CR-01.

### Step 1: command.review-candidate

Actor: `role.administrator / admin-a`.

Input:

```json
{
  "deviceId": "TEST-001",
  "candidateId": "C1",
  "expectedBasis": "TEST-001/SESSION-001/u1/e1/pinned-standard/C1",
  "decisions": "Complete source-supported decisions for each appearance area",
  "rationale": "Own current evidence and applicable source clauses reviewed.",
  "appearanceOutcome": "Supported appearance-only summary"
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "status": "awaiting-second-review",
    "finalApproval": null
  }
}
```

### Step 2: command.review-candidate

Actor: `role.administrator / admin-b`.

Input:

```json
{
  "deviceId": "TEST-001",
  "candidateId": "C1",
  "expectedBasis": "TEST-001/SESSION-001/u1/e1/pinned-standard/C1",
  "decisions": "Complete source-supported decisions for each appearance area",
  "rationale": "Own current evidence and applicable source clauses reviewed.",
  "appearanceOutcome": "Supported appearance-only summary"
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "status": "reviewed",
    "conflicts": [],
    "finalApproval": null
  }
}
```

### Step 3: command.final-approve

Actor: `role.senior-reviewer / senior-c`.

Input:

```json
{
  "deviceId": "TEST-001",
  "reviewIds": [
    "review-a",
    "review-b"
  ],
  "adjudicationIds": [],
  "expectedBasis": "TEST-001/SESSION-001/u1/e1/pinned-standard/C1"
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "status": "approved",
    "fullRpgGrade": null
  }
}
```

Sources: `source.design-contract`, `source.upstream-fixture`, `source.cr-01`.

**Observed result:** null.

## No actual photos

`scenario.no-photos`

A supplied record does not substitute for visual evidence.

Authored refusal expectations; no actual run is recorded.

**Given:** TEST-001 has supplied u1 context, no photos, candidate or human review.

**Acceptance:** `acceptance.no-photos`.

### Step 1: command.inspect-appearance

Actor: `role.phone-inspector`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "PHOTO_EVIDENCE_REQUIRED"
  ],
  "state": {
    "candidate": null
  }
}
```

### Step 2: command.final-approve

Actor: `role.senior-reviewer`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "REVIEW_REQUIRED"
  ],
  "state": {
    "finalApproval": null
  }
}
```

Sources: `source.design-contract`.

**Observed result:** null.

## Requested photo still missing

`scenario.request-not-upload`

Save a request, then confirm no evidence was invented.

The request remains awaiting-evidence; the query expectation describes the intended contract.

**Given:** TEST-001 lacks a required back photo.

**Acceptance:** `acceptance.request-not-upload`.

### Step 1: command.request-photo

Actor: `role.phone-inspector`.

Input:

```json
{
  "deviceId": "TEST-001",
  "requiredView": "back",
  "affectedFindingIds": [
    "Test back-cover finding"
  ]
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "backPhoto": null,
    "affectedFinding": "unknown",
    "requestStatus": "awaiting-evidence"
  }
}
```

### Step 2: query.device.evidence

Actor: `role.phone-inspector`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "view": "back",
      "image": null,
      "requestStatus": "awaiting-evidence"
    }
  ]
}
```

Sources: `source.clarification`, `source.design-contract`.

**Observed result:** null.

## Relevant replacement preserves independent findings

`scenario.photo-replacement`

Replace a view after review and retain the prior basis.

Test conditions require an eligible evidence-change path; this preview currently prevents replacement after final approval.

**Given:** TEST-001 has saved unapproved e1 review; back and independent front findings are supported.

**Acceptance:** `acceptance.photo-replacement`.

### Step 1: command.upload-photos

Actor: `role.phone-inspector`.

Input:

```json
{
  "deviceId": "TEST-001",
  "view": "back",
  "image": "New attributable back-image fixture",
  "expectedEvidenceRevision": 1
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "currentEvidenceRevision": 2,
    "backFinding": "unknown",
    "frontFinding": "retained supported",
    "currentReview": null
  }
}
```

### Step 2: query.review.history

Actor: `role.senior-reviewer`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "evidenceRevision": 1,
      "review": "retained historical review"
    }
  ]
}
```

Sources: `source.appearance-scope`, `source.design-contract`.

**Observed result:** null.

## Unknown illumination and independent housing

`scenario.unknown-prerequisite`

Retain unknown functional input and inspect only independent supported areas.

Authored expected behavior; the test harness must supply actual housing-image fixtures.

**Given:** TEST-001 has unknown supplied displayIlluminates and usable housing evidence.

**Acceptance:** `acceptance.unknown-prerequisite`.

### Step 1: command.inspect-appearance

Actor: `role.phone-inspector`.

Input:

```json
{
  "deviceId": "TEST-001",
  "expectedBasis": "TEST-001/current-supported-housing-basis"
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "suppliedDisplayIlluminates": "unknown",
    "litScreenFinding": "unknown",
    "housingFinding": "supported proposal"
  }
}
```

### Step 2: command.final-approve

Actor: `role.senior-reviewer`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "REVIEW_REQUIRED"
  ],
  "state": {
    "finalApproval": null
  }
}
```

Sources: `source.upstream-fixture`, `source.appearance-scope`.

**Observed result:** null.

## Inspector review and approval refusal

`scenario.inspector-refusal`

Attempt protected human operations with the wrong trusted role.

The intended server must preserve complete pre-state for each denied operation.

**Given:** TEST-001 has complete supported evidence/candidate; actor is an authenticated Inspector.

**Acceptance:** `acceptance.inspector-refusal`.

### Step 1: command.review-candidate

Actor: `role.phone-inspector`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "ROLE_NOT_ALLOWED"
  ],
  "state": {
    "unchanged": true
  }
}
```

### Step 2: command.final-approve

Actor: `role.phone-inspector`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "ROLE_NOT_ALLOWED"
  ],
  "state": {
    "unchanged": true
  }
}
```

### Step 3: command.adjudicate-conflict

Actor: `role.phone-inspector`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "ROLE_NOT_ALLOWED"
  ],
  "state": {
    "unchanged": true
  }
}
```

Sources: `source.design-contract`, `source.cr-01`.

**Observed result:** null.

## Incomplete review fields

`scenario.review-completeness`

Reject missing area, revised text, note and summary independently.

Four authored validation probes use an otherwise supported current basis.

**Given:** TEST-001 has complete supported evidence and one authorized Administrator.

**Acceptance:** `acceptance.review-completeness`.

### Step 1: command.review-candidate

Actor: `role.administrator`.

Input:

```json
{
  "deviceId": "TEST-001",
  "invalidField": "An area decision is missing"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "REVIEW_INCOMPLETE"
  ],
  "state": {
    "review": null
  }
}
```

### Step 2: command.review-candidate

Actor: `role.administrator`.

Input:

```json
{
  "deviceId": "TEST-001",
  "invalidField": "A revise decision has empty revised text"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "REVIEW_INCOMPLETE"
  ],
  "state": {
    "review": null
  }
}
```

### Step 3: command.review-candidate

Actor: `role.administrator`.

Input:

```json
{
  "deviceId": "TEST-001",
  "invalidField": "Reviewer note is blank"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "REVIEW_INCOMPLETE"
  ],
  "state": {
    "review": null
  }
}
```

### Step 4: command.review-candidate

Actor: `role.administrator`.

Input:

```json
{
  "deviceId": "TEST-001",
  "invalidField": "Appearance summary is blank"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "REVIEW_INCOMPLETE"
  ],
  "state": {
    "review": null
  }
}
```

Sources: `source.design-contract`, `source.cr-01`.

**Observed result:** null.

## Outdated review cannot finalize

`scenario.stale-review`

Reject approval of an older evidence basis.

Preserve the old record without making it current.

**Given:** TEST-001 has two complete distinct-account e1 reviews and a required eligible e1 adjudication, but the relevant current evidence basis is e2.

**Acceptance:** `acceptance.stale-review`.

### Step 1: command.final-approve

Actor: `role.senior-reviewer / senior-c`.

Input:

```json
{
  "deviceId": "TEST-001",
  "reviewIds": [
    "e1-review-a",
    "e1-review-b"
  ],
  "adjudicationIds": [
    "e1-adjudication"
  ],
  "expectedBasis": "TEST-001/e1/C1"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "STALE_BASIS"
  ],
  "state": {
    "finalApproval": null
  }
}
```

### Step 2: query.review.history

Actor: `role.senior-reviewer / senior-c`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "reviewIds": [
        "e1-review-a",
        "e1-review-b"
      ],
      "adjudicationIds": [
        "e1-adjudication"
      ],
      "current": false,
      "peerOpinions": "redacted until two current submissions"
    }
  ]
}
```

Sources: `source.appearance-scope`, `source.design-contract`, `source.cr-01`.

**Observed result:** null.

## New attributable upstream revision

`scenario.upstream-correction`

Correct a supplied fact through its owning agent.

A new record version does not relabel the appearance service as the test performer.

**Given:** TEST-001/u1 has an illumination-dependent review and unrelated supported housing findings.

**Acceptance:** `acceptance.upstream-correction`.

### Step 1: command.receive-upstream

Actor: `external.upstream-agent`.

Input:

```json
{
  "upstreamRecord": "TEST-001 attributable u2 correction",
  "expectedRevision": "u1"
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "currentUpstreamRevision": "u2",
    "dependentReview": "stale",
    "independentHousing": "retained supported",
    "priorU1": "retained"
  }
}
```

### Step 2: query.device.context

Actor: `role.phone-inspector`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "deviceId": "TEST-001",
      "upstreamRevision": "u2",
      "origin": "attributable synthetic upstream fixture"
    }
  ]
}
```

Sources: `source.appearance-scope`, `source.upstream-fixture`.

**Observed result:** null.

## Separated result and pure reads

`scenario.result-purity`

Read approved and unapproved phones without mutations.

Rows are authored shape expectations for the future test harness, not execution output.

**Given:** TEST-001 has current explicit approval; TEST-002 is unapproved.

**Acceptance:** `acceptance.result-purity`.

### Step 1: query.appearance.report

Actor: `role.phone-inspector`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "deviceId": "TEST-001",
      "appearance": "human-approved appearance section",
      "upstreamSummary": "separate supplied context",
      "fullRpgGrade": null
    }
  ],
  "state": {
    "unchanged": true
  }
}
```

### Step 2: query.appearance.report

Actor: `role.phone-inspector`.

Input:

```json
{
  "deviceId": "TEST-002"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [],
  "state": {
    "unchanged": true
  }
}
```

### Step 3: query.device.context

Actor: `role.senior-reviewer`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "unchanged": true,
    "suppliedObservations": "unchanged"
  }
}
```

Sources: `source.clarification`, `source.design-contract`.

**Observed result:** null.

## Wrong phone or acquisition session

`scenario.wrong-device-session`

Reject cross-device record and review association.

Authored negative tests validate explicit identities, not physical image recognition.

**Given:** TEST-001 uses SESSION-001 and current candidate C1.

**Acceptance:** `acceptance.identity-association`.

### Step 1: command.receive-upstream

Actor: `external.upstream-agent`.

Input:

```json
{
  "upstreamRecord": "TEST-001 record with inconsistent TEST-002/SESSION-002 identity"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "UPSTREAM_IDENTITY_MISMATCH"
  ],
  "state": {
    "unchanged": true
  }
}
```

### Step 2: command.review-candidate

Actor: `role.administrator`.

Input:

```json
{
  "deviceId": "TEST-001",
  "expectedBasis": "TEST-002/SESSION-002/C2"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "STALE_BASIS"
  ],
  "state": {
    "unchanged": true
  }
}
```

Sources: `source.appearance-scope`, `source.design-contract`, `source.cr-01`.

**Observed result:** null.

## Vendor pass is not an ecoATM result

`scenario.supplier-labels`

Retain source labels without inventing component equivalence.

An unverified label mapping cannot establish required illumination, power or LCD prerequisites.

**Given:** TEST-001 supplies a generic Working/LCD pass label without an attributable equivalent illumination observation.

**Acceptance:** `acceptance.unknown-prerequisite`.

### Step 1: query.device.context

Actor: `role.phone-inspector`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "vendorLabel": "Working/LCD pass",
      "displayIlluminates": "not-provided"
    }
  ],
  "state": {
    "unchanged": true
  }
}
```

### Step 2: command.inspect-appearance

Actor: `role.phone-inspector`.

Input:

```json
{
  "deviceId": "TEST-001",
  "expectedBasis": "TEST-001/current-supported-housing-basis"
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "housingFinding": "supported proposal",
    "dependentLitScreenFinding": "unknown",
    "fullRpgGrade": null
  }
}
```

Sources: `source.ecoatm-power`, `source.appearance-scope`.

**Observed result:** null.

## Changed applicable standard basis

`scenario.standard-version`

An old review cannot silently authorize a newly pinned source interpretation.

This target condition assumes an externally governed relevant source change. The preview has no standard-maintenance or migration workflow; changing the attachment alone is not adoption.

**Given:** Two complete agreeing Administrator reviews cite standard hash A; the externally governed relevant current standard basis is hash B. Neither old review counts toward the current pair.

**Acceptance:** `acceptance.stale-review`.

### Step 1: command.final-approve

Actor: `role.senior-reviewer / senior-c`.

Input:

```json
{
  "deviceId": "TEST-001",
  "reviewIds": [
    "hash-a-review-a",
    "hash-a-review-b"
  ],
  "adjudicationIds": [],
  "expectedBasis": "Standard hash A"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "STALE_BASIS"
  ],
  "state": {
    "finalApproval": null
  }
}
```

### Step 2: query.review.history

Actor: `role.senior-reviewer / senior-c`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "reviewIds": [
        "hash-a-review-a",
        "hash-a-review-b"
      ],
      "standardHash": "A",
      "current": false,
      "peerOpinions": "redacted until two current submissions"
    }
  ]
}
```

Sources: `source.ecoatm`, `source.design-contract`, `source.cr-01`.

**Observed result:** null.

## Only first review submitted

`scenario.first-review-pending`

CR-01 SC-01 target trace.

Authored local-review expectation. No real model, phone, trusted-service check or observed scenario result is claimed.

**Given:** TEST-001 has sufficient current appearance evidence and no reviews.

**Acceptance:** `acceptance.first-review-pending`.

**Change:** CR-01.

### Step 1: command.review-candidate

Actor: `role.administrator / admin-a`.

Input:

```json
{
  "deviceId": "TEST-001",
  "candidateId": "C1",
  "expectedBasis": "TEST-001/SESSION-001/u1/e1/pinned-standard/C1",
  "decisions": "Complete source-supported decisions for each appearance area",
  "rationale": "Own current evidence and applicable source clauses reviewed.",
  "appearanceOutcome": "Supported appearance-only summary"
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "submitted": 1,
    "required": 2,
    "status": "awaiting-second-review",
    "finalApproval": null
  }
}
```

### Step 2: command.final-approve

Actor: `role.senior-reviewer / senior-c`.

Input:

```json
{
  "deviceId": "TEST-001",
  "expectedBasis": "TEST-001/SESSION-001/u1/e1/pinned-standard/C1"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "SECOND_REVIEW_REQUIRED"
  ],
  "state": {
    "finalApproval": null
  }
}
```

Sources: `source.cr-01`.

**Observed result:** null.

## Disagreement and third senior resolution

`scenario.conflict-adjudication`

CR-01 SC-03 target trace.

Authored local-review expectation. No real model, phone, trusted-service check or observed scenario result is claimed.

**Given:** admin-a and admin-b submitted differing current frame-housing outcomes. Evidence author inspector is distinct from senior-c.

**Acceptance:** `acceptance.conflict-adjudication`.

**Change:** CR-01.

### Step 1: query.review.current

Actor: `role.administrator / admin-a`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "status": "awaiting-senior-adjudication",
      "currentConflict": "conflict-frame",
      "approvalAvailable": false
    }
  ]
}
```

### Step 2: command.final-approve

Actor: `role.senior-reviewer / senior-c`.

Input:

```json
{
  "deviceId": "TEST-001",
  "expectedBasis": "TEST-001/SESSION-001/u1/e1/pinned-standard/C1"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "ADJUDICATION_REQUIRED"
  ],
  "state": {
    "finalApproval": null
  }
}
```

### Step 3: query.adjudication.worklist

Actor: `role.senior-administrator / senior-c`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "conflictId": "conflict-frame",
      "evidenceBasis": "TEST-001/SESSION-001/u1/e1/pinned-standard/C1"
    }
  ]
}
```

### Step 4: command.adjudicate-conflict

Actor: `role.senior-administrator / senior-c`.

Input:

```json
{
  "deviceId": "TEST-001",
  "expectedBasis": "TEST-001/SESSION-001/u1/e1/pinned-standard/C1",
  "conflictReferences": [
    "conflict-frame/review-a/review-b"
  ],
  "componentResolutions": "Current evidence-backed housing outcome",
  "rationale": "Current frame evidence and pinned housing clause support this resolution."
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "status": "reviewed",
    "currentConflict": "resolved",
    "finalApproval": null
  }
}
```

Sources: `source.cr-01`.

**Observed result:** null.

## Duplicate-account review refused

`scenario.duplicate-reviewer`

CR-01 SC-04 target trace.

Authored local-review expectation. No real model, phone, trusted-service check or observed scenario result is claimed.

**Given:** admin-a already submitted a complete review on the current basis.

**Acceptance:** `acceptance.duplicate-reviewer`.

**Change:** CR-01.

### Step 1: command.review-candidate

Actor: `role.administrator / admin-a`.

Input:

```json
{
  "deviceId": "TEST-001",
  "candidateId": "C1",
  "expectedBasis": "TEST-001/SESSION-001/u1/e1/pinned-standard/C1",
  "decisions": "Complete source-supported decisions for each appearance area",
  "rationale": "Own current evidence and applicable source clauses reviewed.",
  "appearanceOutcome": "Supported appearance-only summary"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "DUPLICATE_REVIEWER"
  ],
  "state": {
    "submitted": 1,
    "status": "awaiting-second-review",
    "unchanged": true
  }
}
```

Sources: `source.cr-01`.

**Observed result:** null.

## Reviewer and evidence-author adjudication denied

`scenario.adjudicator-identity`

CR-01 SC-05 target trace.

Authored local-review expectation. No real model, phone, trusted-service check or observed scenario result is claimed.

**Given:** Current conflict has reviewers admin-a/admin-b and evidence author inspector. Both admin-a and inspector also hold Senior Administrator for these negative probes.

**Acceptance:** `acceptance.adjudicator-identity`.

**Change:** CR-01.

### Step 1: query.adjudication.worklist

Actor: `role.senior-administrator / admin-a`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": []
}
```

### Step 2: command.adjudicate-conflict

Actor: `role.senior-administrator / admin-a`.

Input:

```json
{
  "deviceId": "TEST-001",
  "expectedBasis": "TEST-001/SESSION-001/u1/e1/pinned-standard/C1"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "ADJUDICATOR_IDENTITY_CONFLICT"
  ],
  "state": {
    "unchanged": true
  }
}
```

### Step 3: command.adjudicate-conflict

Actor: `role.senior-administrator / inspector`.

Input:

```json
{
  "deviceId": "TEST-001",
  "expectedBasis": "TEST-001/SESSION-001/u1/e1/pinned-standard/C1"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "ADJUDICATOR_IDENTITY_CONFLICT"
  ],
  "state": {
    "unchanged": true
  }
}
```

Sources: `source.cr-01`.

**Observed result:** null.

## Peer opinions hidden before both current submissions

`scenario.opinion-isolation`

CR-01 SC-06 target trace.

Authored local-review expectation. No real model, phone, trusted-service check or observed scenario result is claimed.

**Given:** admin-a submitted the current review, admin-b has not; historical peer opinions exist.

**Acceptance:** `acceptance.opinion-isolation`.

**Change:** CR-01.

### Step 1: query.review.current

Actor: `role.administrator / admin-b`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "ownReview": null,
      "peerReviews": [],
      "conflicts": [],
      "aggregateHints": null,
      "progress": "1 of 2 submitted"
    }
  ]
}
```

### Step 2: query.review.history

Actor: `role.administrator / admin-b`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "redactedFields": [
    "peer decisions",
    "peer rationale",
    "peer appearanceOutcome",
    "aggregateHints"
  ],
  "state": {
    "unchanged": true
  }
}
```

### Step 3: query.appearance.report

Actor: `role.administrator / admin-b`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [],
  "state": {
    "unchanged": true
  }
}
```

Sources: `source.cr-01`.

**Observed result:** null.

## Adjudication preserves unknown evidence

`scenario.unknown-during-adjudication`

CR-01 SC-07 target trace.

Authored local-review expectation. No real model, phone, trusted-service check or observed scenario result is claimed.

**Given:** Two current reviews conflict; a required screen prerequisite/evidence remains unknown. senior-c is eligible and different from evidence author inspector.

**Acceptance:** `acceptance.unknown-during-adjudication`.

**Change:** CR-01.

### Step 1: command.adjudicate-conflict

Actor: `role.senior-administrator / senior-c`.

Input:

```json
{
  "deviceId": "TEST-001",
  "expectedBasis": "TEST-001/SESSION-001/u1/e1/pinned-standard/C1",
  "conflictReferences": [
    "conflict-screen/review-a/review-b"
  ],
  "componentResolutions": "unknown",
  "rationale": "Required current lit-screen support is insufficient; request attributable follow-up."
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "finding": "unknown",
    "status": "evidence-requested",
    "adjudicationStatus": "awaiting-evidence",
    "finalApproval": null,
    "suppliedObservations": "unchanged",
    "pinnedCriteria": "unchanged"
  }
}
```

### Step 2: command.adjudicate-conflict

Actor: `role.senior-administrator / senior-c`.

Input:

```json
{
  "deviceId": "TEST-001",
  "expectedBasis": "TEST-001/SESSION-001/u1/e1/pinned-standard/C1",
  "componentResolutions": "supported-acceptable without evidence",
  "rationale": "Unsupported vote"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "EVIDENCE_UNRESOLVED"
  ],
  "state": {
    "finding": "unknown",
    "unchanged": true
  }
}
```

### Step 3: command.final-approve

Actor: `role.senior-reviewer / senior-c`.

Input:

```json
{
  "deviceId": "TEST-001",
  "expectedBasis": "TEST-001/SESSION-001/u1/e1/pinned-standard/C1"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "EVIDENCE_UNRESOLVED"
  ],
  "state": {
    "finalApproval": null
  }
}
```

Sources: `source.cr-01`.

**Observed result:** null.

## Changed basis invalidates the current review gate

`scenario.current-review-basis`

CR-01 SC-08 target trace.

Authored local-review expectation. No real model, phone, trusted-service check or observed scenario result is claimed.

**Given:** Relevant evidence changes from e1 to e2 and candidate C1 to C2. Prior reviews, adjudication and any report/result belong to e1/C1.

**Acceptance:** `acceptance.current-review-basis`.

**Change:** CR-01.

### Step 1: query.review.current

Actor: `role.administrator / admin-b`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "currentSubmissions": 0,
      "peerReviews": [],
      "status": "stale",
      "approvalAvailable": false
    }
  ]
}
```

### Step 2: command.review-candidate

Actor: `role.administrator / admin-a`.

Input:

```json
{
  "deviceId": "TEST-001",
  "candidateId": "C1",
  "expectedBasis": "TEST-001/SESSION-001/u1/e1/pinned-standard/C1",
  "decisions": "Complete source-supported decisions for each appearance area",
  "rationale": "Own current evidence and applicable source clauses reviewed.",
  "appearanceOutcome": "Supported appearance-only summary"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "STALE_BASIS"
  ],
  "state": {
    "unchanged": true
  }
}
```

### Step 3: command.adjudicate-conflict

Actor: `role.senior-administrator / senior-c`.

Input:

```json
{
  "deviceId": "TEST-001",
  "expectedBasis": "TEST-001/SESSION-001/u1/e1/pinned-standard/C1"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "STALE_BASIS"
  ],
  "state": {
    "unchanged": true
  }
}
```

### Step 4: command.final-approve

Actor: `role.senior-reviewer / senior-c`.

Input:

```json
{
  "deviceId": "TEST-001",
  "expectedBasis": "TEST-001/SESSION-001/u1/e1/pinned-standard/C1"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "STALE_BASIS"
  ],
  "state": {
    "finalApproval": null
  }
}
```

### Step 5: query.appearance.report

Actor: `role.administrator / admin-a`.

Input:

```json
{
  "deviceId": "TEST-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [],
  "state": {
    "history": "retained",
    "unchanged": true
  }
}
```

Sources: `source.cr-01`.

**Observed result:** null.

## Deliver one eligible phone independently

`scenario.partial-batch-delivery`

CR-02 SC-B01 target trace.

Authored local-review expectation; no model/native service execution, physical-device observation or actual delivery receipt is claimed.

**Given:** GAL-B001 contains GAL-001 with a current supported human-approved appearance result, GAL-002 awaiting adjudication and GAL-003 awaiting evidence. GAL-001 has complete effective independent reviews and no unresolved conflict.

**Acceptance:** `acceptance.partial-batch-delivery`.

**Change:** CR-02.

### Step 1: command.create-report

Actor: `role.senior-reviewer / senior-final`.

Input:

```json
{
  "deviceId": "GAL-001",
  "resultId": "result-001",
  "expectedBasis": "GAL-001/SESSION-001/u1/e1/pinned-standard/C1"
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "reportId": "report-001",
    "immutable": true,
    "fullRpgGrade": null,
    "photoHandoff": "attributable references",
    "delivery": null
  }
}
```

### Step 2: command.deliver-phone

Actor: `role.senior-reviewer / senior-final`.

Input:

```json
{
  "batchId": "GAL-B001",
  "deviceId": "GAL-001",
  "membershipId": "member-001",
  "reportId": "report-001",
  "reportHash": "illustrative-current-report-hash",
  "expectedBasis": "GAL-001/SESSION-001/u1/e1/pinned-standard/C1"
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "deviceId": "GAL-001",
    "deliveryStatus": "delivered",
    "otherDevices": "unchanged",
    "finalApproval": "preserved"
  }
}
```

### Step 3: query.batch.progress

Actor: `role.senior-reviewer / senior-final`.

Input:

```json
{
  "batchId": "GAL-B001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "batchId": "GAL-B001",
      "status": "partially_delivered",
      "memberCount": 3,
      "deliveredCount": 1,
      "pendingCount": 2,
      "members": [
        {
          "deviceId": "GAL-001",
          "status": "delivered",
          "reportId": "report-001"
        },
        {
          "deviceId": "GAL-002",
          "status": "awaiting-adjudication",
          "reportId": null
        },
        {
          "deviceId": "GAL-003",
          "status": "awaiting-evidence",
          "reportId": null
        }
      ]
    }
  ]
}
```

Sources: `source.cr-02`.

**Observed result:** null.

## No delivered members means pending

`scenario.batch-zero-delivered`

CR-02 SC-B02 target trace.

Authored local-review expectation; no model/native service execution, physical-device observation or actual delivery receipt is claimed.

**Given:** Three registered accessible iPhones have eligible, evidence-pending and review-pending states. No batch or delivery has been created.

**Acceptance:** `acceptance.batch-zero-delivered`.

**Change:** CR-02.

### Step 1: command.create-batch

Actor: `role.phone-inspector / inspector`.

Input:

```json
{
  "label": "Galaxy intake 001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "batchId": "GAL-B001",
    "status": "pending",
    "memberCount": 0
  }
}
```

### Step 2: command.add-batch-member

Actor: `role.phone-inspector / inspector`.

Input:

```json
{
  "batchId": "GAL-B001",
  "deviceId": "GAL-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "registeredPhone": "unchanged",
    "membership": "added",
    "status": "pending"
  }
}
```

### Step 3: command.add-batch-member

Actor: `role.phone-inspector / inspector`.

Input:

```json
{
  "batchId": "GAL-B001",
  "deviceId": "GAL-002"
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "registeredPhone": "unchanged",
    "membership": "added",
    "status": "pending"
  }
}
```

### Step 4: command.add-batch-member

Actor: `role.phone-inspector / inspector`.

Input:

```json
{
  "batchId": "GAL-B001",
  "deviceId": "GAL-003"
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "registeredPhone": "unchanged",
    "membership": "added",
    "status": "pending"
  }
}
```

### Step 5: query.batch.progress

Actor: `role.phone-inspector / inspector`.

Input:

```json
{
  "batchId": "GAL-B001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "status": "pending",
      "memberCount": 3,
      "deliveredCount": 0,
      "pendingCount": 3
    }
  ]
}
```

Sources: `source.cr-02`.

**Observed result:** null.

## All current members delivered completes the batch

`scenario.batch-all-delivered`

CR-02 SC-B03 target trace.

Authored local-review expectation; no model/native service execution, physical-device observation or actual delivery receipt is claimed.

**Given:** GAL-B001 has three current members, all with current supported approved reports; two have already been validly delivered.

**Acceptance:** `acceptance.batch-all-delivered`.

**Change:** CR-02.

### Step 1: command.deliver-phone

Actor: `role.senior-reviewer / senior-final`.

Input:

```json
{
  "batchId": "GAL-B001",
  "deviceId": "GAL-003",
  "membershipId": "member-003",
  "reportId": "report-003",
  "reportHash": "illustrative-report-003-hash",
  "expectedBasis": "GAL-003/SESSION-003/u1/e1/pinned-standard/C3"
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "deviceId": "GAL-003",
    "deliveryStatus": "delivered"
  }
}
```

### Step 2: query.batch.progress

Actor: `role.senior-reviewer / senior-final`.

Input:

```json
{
  "batchId": "GAL-B001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "status": "delivered",
      "memberCount": 3,
      "deliveredCount": 3,
      "pendingCount": 0
    }
  ]
}
```

Sources: `source.cr-02`.

**Observed result:** null.

## Replacement evidence is selective

`scenario.selective-evidence-invalidation`

CR-02 SC-B04 target trace.

Authored local-review expectation; no model/native service execution, physical-device observation or actual delivery receipt is claimed.

**Given:** GAL-001 has immutable e1 report/delivery history and current screen/housing component bindings. A replacement frame photo changes only its frame/housing dependency. GAL-002 and GAL-003 are unrelated.

**Acceptance:** `acceptance.selective-evidence-invalidation`.

**Change:** CR-02.

### Step 1: command.reopen-review

Actor: `role.senior-reviewer / senior-final`.

Input:

```json
{
  "deviceId": "GAL-001",
  "expectedBasis": "GAL-001/SESSION-001/u1/e1/pinned-standard/C1",
  "reason": "A new frame photo corrects evidence used by the approved result."
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "currentApprovalEligible": false,
    "priorApprovalBytes": "unchanged",
    "priorReportBytes": "unchanged",
    "priorDeliveryBytes": "unchanged",
    "newAssessment": null
  }
}
```

### Step 2: command.upload-photos

Actor: `role.phone-inspector / inspector`.

Input:

```json
{
  "deviceId": "GAL-001",
  "view": "edges",
  "image": "New attributable frame-image fixture",
  "expectedEvidenceRevision": 1
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "affectedComponents": [
      "frame-housing"
    ],
    "retainedComponents": [
      "screen-appearance"
    ],
    "otherDevices": "unchanged",
    "priorReportBytes": "unchanged",
    "priorDeliveryBytes": "unchanged",
    "automaticOpinionCarries": 0
  }
}
```

### Step 3: query.delivery.current

Actor: `role.senior-reviewer / senior-final`.

Input:

```json
{
  "deviceId": "GAL-001",
  "reportId": "report-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "reportId": "report-001",
      "currentBasis": false,
      "eligible": false,
      "deliveryStatus": "stale",
      "report": null
    }
  ]
}
```

### Step 4: query.appearance.current

Actor: `role.phone-inspector / inspector`.

Input:

```json
{
  "deviceId": "GAL-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "candidateId": null,
      "basis": null,
      "assessmentValid": false,
      "findings": [],
      "proposedOutcome": null,
      "componentObservations": [
        {
          "id": "screen-appearance",
          "status": "prior-supported",
          "finding": "Retained unchanged screen observation",
          "sourceAssessmentRevision": 1,
          "sourceEvidenceRevision": 1
        },
        {
          "id": "frame-housing",
          "status": "assessment-needed",
          "finding": null
        }
      ]
    }
  ],
  "state": {
    "unchanged": true
  }
}
```

Sources: `source.cr-02`.

**Observed result:** null.

## Report history survives basis changes

`scenario.immutable-report-history`

CR-02 SC-B05 target trace.

Authored local-review expectation; no model/native service execution, physical-device observation or actual delivery receipt is claimed.

**Given:** An approved immutable GAL-001 report records e1 content/hash. Relevant replacement evidence makes e2 current; current peer disclosure is not yet unlocked.

**Acceptance:** `acceptance.immutable-report-history`.

**Change:** CR-02.

### Step 1: query.review.history

Actor: `role.senior-reviewer / senior-final`.

Input:

```json
{
  "deviceId": "GAL-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "reportId": "report-001",
      "originalBasis": "GAL-001/SESSION-001/u1/e1/pinned-standard/C1",
      "originalHash": "illustrative-current-report-hash",
      "immutableContent": "retained, disclosure-redacted",
      "currentBasis": false
    }
  ],
  "state": {
    "unchanged": true
  }
}
```

### Step 2: query.delivery.current

Actor: `role.senior-reviewer / senior-final`.

Input:

```json
{
  "deviceId": "GAL-001",
  "reportId": "report-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "currentBasis": false,
      "eligible": false,
      "report": null
    }
  ],
  "state": {
    "unchanged": true
  }
}
```

Sources: `source.cr-02`.

**Observed result:** null.

## Carry only a proven unchanged own component

`scenario.validated-component-carry`

CR-02 SC-B06 target trace.

Authored local-review expectation; no model/native service execution, physical-device observation or actual delivery receipt is claimed.

**Given:** Frame evidence changed for GAL-001, but screen binding semantic/source/consumed-evidence hashes remain exactly equal. admin-a authored the original screen opinion. The new frame still needs fresh review.

**Acceptance:** `acceptance.validated-component-carry`.

**Change:** CR-02.

### Step 1: command.carry-opinion

Actor: `role.administrator / admin-a`.

Input:

```json
{
  "deviceId": "GAL-001",
  "sourceReviewId": "review-a-e1",
  "component": "screen-appearance",
  "sourceBindingId": "binding-screen-e1",
  "targetBindingId": "binding-screen-e2",
  "expectedBasis": "GAL-001/SESSION-001/u1/e2/pinned-standard/C2",
  "rationale": "Exact screen semantics, pinned criteria and consumed lit-screen evidence are unchanged; frame evidence is independent."
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "carry": "validated-own-screen-only",
    "originalOpinionBytes": "unchanged",
    "originalReviewer": "admin-a",
    "changedComponentsNeedFreshReview": [
      "frame-housing"
    ],
    "finalApproval": null
  }
}
```

Sources: `source.cr-02`.

**Observed result:** null.

## Reject unproven or peer opinion reuse

`scenario.invalid-component-carry`

CR-02 SC-B07 target trace.

Authored local-review expectation; no model/native service execution, physical-device observation or actual delivery receipt is claimed.

**Given:** A requested component differs in consumed evidence/source/meaning, or the actor is not its original reviewer.

**Acceptance:** `acceptance.invalid-component-carry`.

**Change:** CR-02.

### Step 1: command.carry-opinion

Actor: `role.administrator / admin-a`.

Input:

```json
{
  "deviceId": "GAL-001",
  "sourceReviewId": "review-a-e1",
  "component": "frame-housing",
  "sourceBindingId": "binding-frame-e1",
  "targetBindingId": "binding-frame-e2",
  "expectedBasis": "GAL-001/SESSION-001/u1/e2/pinned-standard/C2",
  "rationale": "Attempt changed-frame reuse."
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "CARRY_BASIS_MISMATCH"
  ],
  "state": {
    "unchanged": true
  }
}
```

### Step 2: command.carry-opinion

Actor: `role.administrator / admin-b`.

Input:

```json
{
  "deviceId": "GAL-001",
  "sourceReviewId": "review-a-e1",
  "component": "screen-appearance",
  "sourceBindingId": "binding-screen-e1",
  "targetBindingId": "binding-screen-e2",
  "expectedBasis": "GAL-001/SESSION-001/u1/e2/pinned-standard/C2",
  "rationale": "Attempt another reviewer opinion reuse."
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "CARRY_NOT_OWN_OPINION"
  ],
  "state": {
    "unchanged": true
  }
}
```

Sources: `source.cr-02`.

**Observed result:** null.

## Only the authorized role may create reports and deliver

`scenario.unauthorized-delivery`

CR-02 SC-B08 target trace.

Authored local-review expectation; no model/native service execution, physical-device observation or actual delivery receipt is claimed.

**Given:** GAL-001 has a current eligible report, but the account holds only Phone inspector or Administrator. Report creation uses the authored AI-decided Senior reviewer default; delivery uses the fixed user-confirmed Senior reviewer answer.

**Acceptance:** `acceptance.unauthorized-delivery`.

**Change:** CR-02.

### Step 1: command.create-report

Actor: `role.administrator / admin-a`.

Input:

```json
{
  "deviceId": "GAL-001",
  "resultId": "result-001",
  "expectedBasis": "GAL-001/SESSION-001/u1/e1/pinned-standard/C1"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "ROLE_NOT_ALLOWED"
  ],
  "state": {
    "unchanged": true
  }
}
```

### Step 2: command.deliver-phone

Actor: `role.phone-inspector / inspector`.

Input:

```json
{
  "batchId": "GAL-B001",
  "deviceId": "GAL-001",
  "membershipId": "member-001",
  "reportId": "report-001",
  "reportHash": "illustrative-current-report-hash",
  "expectedBasis": "GAL-001/SESSION-001/u1/e1/pinned-standard/C1"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "ROLE_NOT_ALLOWED"
  ],
  "state": {
    "unchanged": true
  }
}
```

### Step 3: command.deliver-phone

Actor: `role.administrator / admin-a`.

Input:

```json
{
  "batchId": "GAL-B001",
  "deviceId": "GAL-001",
  "membershipId": "member-001",
  "reportId": "report-001",
  "reportHash": "illustrative-current-report-hash",
  "expectedBasis": "GAL-001/SESSION-001/u1/e1/pinned-standard/C1"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "ROLE_NOT_ALLOWED"
  ],
  "state": {
    "unchanged": true
  }
}
```

Sources: `source.cr-02`.

**Observed result:** null.

## Reject stale report or missing approval

`scenario.stale-report-delivery`

CR-02 SC-B09 target trace.

Authored local-review expectation; no model/native service execution, physical-device observation or actual delivery receipt is claimed.

**Given:** GAL-001 has an old report on e1 while e2 is current, or the current result lacks separate explicit human final approval.

**Acceptance:** `acceptance.stale-report-delivery`.

**Change:** CR-02.

### Step 1: command.deliver-phone

Actor: `role.senior-reviewer / senior-final`.

Input:

```json
{
  "batchId": "GAL-B001",
  "deviceId": "GAL-001",
  "membershipId": "member-001",
  "reportId": "report-001",
  "reportHash": "illustrative-current-report-hash",
  "expectedBasis": "GAL-001/SESSION-001/u1/e1/pinned-standard/C1"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "STALE_BASIS",
    "REPORT_NOT_CURRENT"
  ],
  "state": {
    "unchanged": true
  }
}
```

### Step 2: command.create-report

Actor: `role.senior-reviewer / senior-final`.

Input:

```json
{
  "deviceId": "GAL-001",
  "resultId": "unapproved-current-result",
  "expectedBasis": "GAL-001/SESSION-001/u1/e2/pinned-standard/C2"
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "FINAL_APPROVAL_REQUIRED"
  ],
  "state": {
    "unchanged": true
  }
}
```

Sources: `source.cr-02`.

**Observed result:** null.

## Batch and report paths preserve independent review

`scenario.batch-opinion-isolation`

CR-02 SC-B10 target trace.

Authored local-review expectation; no model/native service execution, physical-device observation or actual delivery receipt is claimed.

**Given:** Only admin-a has a complete effective current review for GAL-002; admin-b has not submitted. Historical reports and own component carry candidates exist.

**Acceptance:** `acceptance.batch-opinion-isolation`.

**Change:** CR-02.

### Step 1: query.batch.progress

Actor: `role.administrator / admin-b`.

Input:

```json
{
  "batchId": "GAL-B001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "members": [
        {
          "deviceId": "GAL-002",
          "status": "review-pending",
          "neutralBlocker": "SECOND_REVIEW_REQUIRED",
          "peerOpinions": [],
          "aggregateHints": null
        }
      ]
    }
  ]
}
```

### Step 2: query.delivery.current

Actor: `role.administrator / admin-b`.

Input:

```json
{
  "deviceId": "GAL-002",
  "reportId": null
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "eligible": false,
      "neutralBlockers": [
        "SECOND_REVIEW_REQUIRED"
      ],
      "report": null,
      "aggregateHints": null
    }
  ]
}
```

### Step 3: query.review.history

Actor: `role.administrator / admin-b`.

Input:

```json
{
  "deviceId": "GAL-002"
}
```

Expected result:

```json
{
  "status": "allowed",
  "redactedFields": [
    "peer decisions",
    "peer rationale",
    "peer appearanceOutcome",
    "aggregateHints",
    "historical report contents"
  ],
  "state": {
    "unchanged": true
  }
}
```

### Step 4: command.carry-opinion

Actor: `role.administrator / admin-b`.

Input:

```json
{
  "deviceId": "GAL-002",
  "sourceReviewId": "review-a-old",
  "component": "screen-appearance",
  "sourceBindingId": "binding-old",
  "targetBindingId": "binding-current",
  "expectedBasis": "GAL-002/current",
  "rationale": "Attempt peer carry before own submission."
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "CARRY_NOT_OWN_OPINION"
  ],
  "state": {
    "unchanged": true
  }
}
```

Sources: `source.cr-02`.

**Observed result:** null.

## Reopen an approved phone explicitly before correction

`scenario.governed-reopen`

CR-02 SC-B11 target trace.

Authored local-review expectation; no model/native service execution, physical-device observation or actual delivery receipt is claimed.

**Given:** GAL-001 has a current human-approved result and immutable report/delivery history on b1. No reopen is active.

**Acceptance:** `acceptance.governed-reopen`.

**Change:** CR-02.

### Step 1: command.reopen-review

Actor: `role.phone-inspector / inspector`.

Input:

```json
{
  "deviceId": "GAL-001",
  "expectedBasis": "GAL-001/SESSION-001/u1/e1/pinned-standard/C1",
  "reason": "Correct an approved photo."
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "ROLE_NOT_ALLOWED"
  ],
  "state": {
    "unchanged": true
  }
}
```

### Step 2: command.reopen-review

Actor: `role.senior-reviewer / senior-final`.

Input:

```json
{
  "deviceId": "GAL-001",
  "expectedBasis": "older-approved-basis",
  "reason": "Correct an approved photo."
}
```

Expected result:

```json
{
  "status": "denied",
  "reasonCodes": [
    "STALE_BASIS"
  ],
  "state": {
    "unchanged": true
  }
}
```

### Step 3: command.reopen-review

Actor: `role.senior-reviewer / senior-final`.

Input:

```json
{
  "deviceId": "GAL-001",
  "expectedBasis": "GAL-001/SESSION-001/u1/e1/pinned-standard/C1",
  "reason": "New back-cover evidence requires a corrected appearance review."
}
```

Expected result:

```json
{
  "status": "allowed",
  "state": {
    "currentApprovalEligible": false,
    "priorApprovalBytes": "unchanged",
    "priorReportBytes": "unchanged",
    "priorDeliveryBytes": "unchanged",
    "newEvidence": null,
    "newAssessment": null,
    "newReview": null,
    "newApproval": null
  }
}
```

### Step 4: query.delivery.current

Actor: `role.senior-reviewer / senior-final`.

Input:

```json
{
  "deviceId": "GAL-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "deviceId": "GAL-001",
      "currentBasis": false,
      "eligible": false,
      "reason": "governed-correction-open"
    }
  ]
}
```

### Step 5: query.review.current

Actor: `role.senior-reviewer / senior-final`.

Input:

```json
{
  "deviceId": "GAL-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "approvalAvailable": false,
      "progress": {
        "status": "review-reopened"
      },
      "unavailableReasons": [
        "GOVERNED_CORRECTION_OPEN"
      ]
    }
  ]
}
```

### Step 6: query.device.board

Actor: `role.senior-reviewer / senior-final`.

Input:

```json
{
  "search": "GAL-001"
}
```

Expected result:

```json
{
  "status": "allowed",
  "rows": [
    {
      "deviceId": "GAL-001",
      "status": "review-reopened"
    }
  ]
}
```

Sources: `source.cr-02`.

**Observed result:** null.
