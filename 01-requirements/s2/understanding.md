# S2: current understanding

This reading view follows [S2.json](S2.json). The JSON is the complete structured artifact; its source references and metadata are retained.

## Responsibility and boundaries

**Platform:** Web

**Devices:** iPhones / iOS

**Responsibility:** Receive an upstream diagnostic agent record and continue with per-phone appearance inspection.

**Input boundary:** Hardware collection and functional tests belong to the upstream agent; received observations remain attributable and read-only.

**Output boundary:** A supported human-approved appearance result with a separate upstream summary; no full diagnostic, full RPG grade or commercial acceptance is implied.

**Review policy:** Two distinct Administrator accounts submit independent current-basis appearance reviews; an eligible third Senior Administrator adjudicates disagreements. A Senior reviewer separately gives explicit human final approval.

**Deferred at this stage:** Batch handling, Delivery workflow.

## Clarified choices

- **photoInput:** Upload saved photos
- **insufficientEvidence:** Ask for another photo; affected findings remain unknown.
- **reportContent:** Appearance findings, the human decision and a separate supplied upstream summary.
- **peerVisibility:** After both distinct Administrator accounts submit on the current basis.
- **seniorIdentity:** A Senior Administrator different from both initial reviewers and every current evidence author.

## Requirement structure

| Category | Declarations |
| --- | --- |
| Roles | 4 |
| State and records | 13 |
| Commands | 7 |
| Queries | 8 |
| Invariants | 15 |
| Qualities | 4 |
| Acceptance conditions | 18 |
| Presentation | 4 |

There are 20 scenario definitions and 11 source nodes in addition to the eight semantic categories. Scenarios are described in [scenarios.md](scenarios.md).

## Roles

### Inspector

`role.phone-inspector` — Prepare appearance evidence and request inspection.

The UI alias Inspector maps to the canonical Phone inspector role. Production uses a trusted authenticated identity; selecting a preview role grants no server authority.

**Responsibilities:**

- View supplied phone context
- Upload and replace saved photos
- Request missing evidence
- Start appearance inspection

**Restrictions:**

- Edit supplied functional observations in place
- Submit the Senior reviewer decision
- Give final approval

Sources: `source.design-contract`.

### Senior reviewer

`role.senior-reviewer` — Give separate explicit human final approval after current reviews and any required adjudication.

The retained Senior reviewer role owns final approval. It no longer substitutes for either Administrator review. Holding this role does not grant Senior Administrator adjudication authority; a trusted account may separately hold both roles.

**Responsibilities:**

- View current evidence and supplied context
- Request missing evidence
- Inspect the current resolved review basis
- Give explicit human final approval

**Restrictions:**

- Submit an Administrator review without that role
- Adjudicate without Senior Administrator authority and identity separation
- Approve missing evidence, stale reviews or unresolved conflicts

Sources: `source.opening`, `source.design-contract`, `source.cr-01`.

### Administrator

`role.administrator` — Two accounts of this one role review each phone independently.

Administrator A and Administrator B are distinct trusted accounts, not distinct role definitions. Each submits one complete phone-level review on the current basis; prior peer opinions cannot influence an unsubmitted current review.

**Responsibilities:**

- Read supplied context and current appearance evidence
- Submit own component decisions and rationale
- Request missing evidence
- See peer opinions only after both current submissions

**Restrictions:**

- Occupy both review slots with one account
- See peer decisions, notes or aggregate hints before both submit
- Adjudicate or finalize by holding Administrator alone

Sources: `source.cr-01`.

### Senior Administrator

`role.senior-administrator` — Adjudicate current disagreements as an eligible third account.

A trusted Senior Administrator must differ from both initial reviewers and every author of the current appearance evidence. This adjudication authority does not itself grant the separate Senior reviewer final-approval role.

**Responsibilities:**

- Inspect eligible current conflicts and their grounded evidence
- Record supported component resolutions and a non-empty rationale
- Request missing evidence

**Restrictions:**

- Adjudicate own initial review
- Adjudicate evidence authored by the same account
- Replace missing evidence with a vote
- Overwrite supplied observations or pinned criteria
- Automatically grant human final approval

Sources: `source.cr-01`.

## State and records

### iPhone record

`state.device` — Identity and current inspection basis for one phone.

Device identity links all received records, photos, findings and decisions. Automatically allocated local IDs must not replace the attributable upstream device identity.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| deviceId | text | True | False | Stable local phone identity, automatically allocated when a new attributable phone is accepted. |
| upstreamDeviceId | text | True | False | Original upstream device identity. |
| manufacturer | text | True | False | Supplied manufacturer; the current scope is Apple. |
| model | text | True | False | Supplied iPhone model; not an image-model guess. |
| platform | enum: iOS | True | False | Project scope restriction, not an ecoATM platform rule. |
| modelProfileId | text | False | True | Pinned published model-profile reference when available. |
| currentUpstreamRevision | text | True | False | Revision of the attributable record currently used. |
| currentEvidenceRevision | integer revision | True | False | Revision of the current evidence collection. Default: 0 |
| status | enum: awaiting-photos \| awaiting-assessment \| evidence-requested \| ready-for-review \| awaiting-second-review \| awaiting-senior-adjudication \| reviewed \| approved \| stale | True | False | Derived status; one submission remains awaiting-second-review and unresolved conflicts prevent approval. Default: "awaiting-photos" |

Related records: `state.upstream-context`, `state.photo-evidence`, `state.review-progress`.

Sources: `source.opening`, `source.upstream-fixture`, `source.cr-01`.

### Supplied upstream context

`state.upstream-context` — Read-only device hardware and functional-test sections.

Preserve the original payload and its provenance. Accept a new attributable revision for correction; appearance commands cannot silently edit a supplied fact.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| deviceId | text | True | False | Linked local phone identity. |
| recordId | text | True | False | Original upstream record ID. |
| upstreamRevision | text | True | False | Immutable source revision identifier. |
| agentId | text | False | True | Producing agent identity. |
| runId | text | False | True | Producing run identity when supplied. |
| acquisitionSessionId | text | True | False | Session joining observations for the same physical phone. |
| acquiredAt | timestamp text | True | True | Actual supplied acquisition time; do not substitute preview load time. |
| standardIdentity | record: source ID, PDF hash, applicable clause anchors | True | False | Declared upstream standard context; semantic equivalence still needs a verified mapping. |
| hardware | list of supplied-observation records | True | False | Model, installed capacity and optional published CPU/GPU/chip context; each field retains origin. |
| functionalTests | list of supplied-observation records | True | False | Named observations such as powersOn, displayIlluminates, charger connection or computer detection; no cosmetic judgments. |
| originalPayload | immutable artifact reference | True | False | Original payload kept separately from its English interpretation. |
| payloadHash | SHA-256 text | True | False | Identity of the received payload, not a fabricated run receipt. |
| synthetic | bool | True | False | True for prepared mock inputs; remains visible in records and reports. |

Related records: `state.device`, `state.supplied-observation`.

Sources: `external.upstream-agent`, `source.appearance-scope`, `source.upstream-fixture`.

### Attributable upstream observation

`state.supplied-observation` — A hardware value or functional observation with its own meaning and origin.

Known positive, known negative, unknown and not-provided are distinct. Preserve explicit units and procedure context. Published specifications are not unit readings or health measurements.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| observationId | text | True | False | Stable observation identity within the source revision. |
| deviceId | text | True | False | Phone identity. |
| recordId | text | True | False | Owning received record. |
| key | text | True | False | Explicit field or test name. |
| section | enum: hardware \| functional | True | False | Keeps parameters separate from functional tests. |
| status | enum: known \| unknown \| not-provided | True | False | Presence/knowledge state. A known boolean false is a known negative, not missing. |
| value | bool \| integer \| text \| null | True | True | Supplied typed value; null when absent or unknown. |
| unit | text | True | True | Explicit original unit where applicable; no silent GB/GiB or physical-size conversion. |
| origin | enum: published-model-specification \| unit-reading \| functional-test \| human-observation \| simulated-upstream | True | False | Attributable acquisition category. |
| procedure | text | True | True | Test method or acquisition context when supplied. |
| sourceReference | text | True | False | Field-level source or pinned public model-profile reference. |
| unitMeasurement | bool | True | False | False for published CPU/GPU specifications and authored fixture observations. |

Related records: `state.device`, `state.upstream-context`.

Sources: `source.appearance-scope`, `source.upstream-fixture`.

### Phone photo evidence

`state.photo-evidence` — Original files, view labels and evidence revision for the selected phone.

Upload or replacement is distinct from requesting a photo. Retain original images and separate annotations; replacing a view invalidates only findings that depend on it and their dependent approvals.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| evidenceId | text | True | False | Automatically allocated evidence identity. |
| deviceId | text | True | False | Associated phone identity. |
| evidenceRevision | integer revision | True | False | Immutable evidence-set revision. |
| view | enum: front \| back \| edges \| lit-screen \| detail | True | False | Authored capture labels; they do not claim a supplier-mandated photo count. |
| originalFile | immutable image artifact reference | True | False | Actual accepted image, separate from overlays and standard illustrations. |
| contentHash | SHA-256 text | True | False | Hash of original file bytes when persisted. |
| mimeType | enum: image/jpeg \| image/png \| image/webp | True | False | Accepted preview image formats; an authored interface constraint. |
| uploadedBy | trusted actor identity | True | False | Actor who supplied the file; not inferred from an editable display name. |
| uploadedAt | timestamp text | True | False | Actual upload time. |
| captureSource | text | True | True | Capture/import source when supplied. |
| evidenceKind | enum: phone-photo \| standard-illustration \| authored-placeholder | True | False | Source examples and local drawings never count as photos of a real inspected phone. |
| annotations | list of record: geometry, coordinate convention, note, author | True | False | Non-destructive image feedback and source association. Default: [] |

Related records: `state.device`.

Sources: `source.clarification`, `source.design-contract`.

### Appearance candidate

`state.appearance-candidate` — A proposed per-phone appearance assessment on an explicit current basis.

Candidates are proposals. Store findings, source clauses and unsupported dependencies; never present a prefilled sample as a model run or final human result.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| candidateId | text | True | False | Automatically allocated candidate identity. |
| deviceId | text | True | False | Assessed phone. |
| basis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId | True | False | Exact basis shared with dependent findings, review and approval; candidateId identifies this candidate. |
| findingIds | list of text | True | False | Per-area appearance finding identities. |
| appearanceSummary | text | True | False | Proposed appearance-only summary, not full diagnostic or full RPG grade. |
| status | enum: proposed \| incomplete \| stale | True | False | No candidate state is a final human approval. |
| runReference | real model-run reference or null | True | True | Null for authored sample candidates. Default: null |

Related records: `state.device`, `state.upstream-context`, `state.photo-evidence`, `state.appearance-finding`.

Sources: `source.appearance-scope`, `source.ecoatm-lcd`, `source.ecoatm-mechanical`.

### Per-area appearance finding

`state.appearance-finding` — Observation, uncertainty, relevant criteria and evidence for one area.

Assess visible display/glass, back cover, edges/housing, bend, buttons and lens appearance within the applicable clause. Visual defect presence is separate from an ecoATM acceptable/unacceptable conclusion.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| findingId | text | True | False | Stable finding identity. |
| candidateId | text | True | False | Owning appearance proposal. |
| deviceId | text | True | False | Phone identity. |
| area | enum: display-glass \| back-cover \| frame-housing \| bend \| buttons \| camera-cover \| lit-screen | True | False | Appearance area; scope expands only through a requirements change. |
| observation | text | True | False | Located, evidence-backed visible observation, or an explicit uncertainty description. |
| visibleCondition | enum: no-visible-defect \| visible-defect \| unknown | True | False | A visible mark need not imply a supplier rejection. |
| criterionOutcome | enum: supported-acceptable \| supported-unacceptable \| unknown \| not-applicable | True | False | Clause-specific candidate interpretation with prerequisites and exceptions. |
| evidenceReferences | list of record: evidence ID, revision, region | True | False | Exact images and optional locations supporting the observation. |
| sourceClauses | list of source clause anchors | True | False | Applicable pinned supplier text; no invented threshold. |
| upstreamDependencies | list of supplied observation identities | True | False | Only functional facts actually used by this finding. |
| requiredPhysicalEvidence | list of attributable record references | True | False | Calibrated Pinky Tool or SIM-tool observations where required; empty does not imply a physical test passed. |
| unresolvedReason | text | True | True | Missing view, unclear photo, absent physical check or unknown prerequisite. |
| current | bool | True | False | False after a relevant basis dependency changes. |

Related records: `state.device`, `state.appearance-candidate`, `state.photo-evidence`, `state.supplied-observation`.

Sources: `source.ecoatm-lcd`, `source.ecoatm-mechanical`, `source.design-contract`.

### Missing evidence and requests

`state.evidence-gaps` — Track what is missing for an affected finding.

A saved request records a needed view or physical observation. It never creates a photo, resolves its own gap or establishes a supported finding.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| requestId | text | True | False | Automatically allocated request identity. |
| deviceId | text | True | False | Phone identity. |
| affectedFindingIds | list of text | True | False | Only affected current findings or anticipated areas. |
| requiredEvidence | text | True | False | Specific missing/unclear view or attributable physical observation. |
| requestedBy | trusted actor identity | True | False | Authorized Inspector, Administrator, Senior Administrator or Senior reviewer requesting evidence. |
| requestedAt | timestamp text | True | False | Request time. |
| note | text | True | False | Additional request explanation. Default: "" |
| status | enum: awaiting-evidence \| evidence-received \| resolved | True | False | Received evidence still requires assessment before the gap can resolve. |
| receivedEvidenceIds | list of text | True | False | Actual later supplied evidence; never populated by request alone. Default: [] |

Related records: `state.device`, `state.appearance-finding`, `state.photo-evidence`.

Sources: `source.clarification`, `source.appearance-scope`, `source.cr-01`.

### Independent Administrator review

`state.review-decision` — One immutable phone-level record per Administrator account and current basis.

Each of two distinct Administrator accounts submits complete appearance-area decisions, rationale and appearance summary on the same current basis. Keep submission status and actor identity; preserve older records as history. A first review never completes review or grants final approval.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| reviewId | text | True | False | Automatically allocated immutable review identity. |
| deviceId | text | True | False | Reviewed iPhone. |
| reviewerId | trusted Administrator identity | True | False | Authenticated account, distinct from the second reviewer. |
| candidateId | text | True | False | Current appearance proposal identity. |
| basis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId | True | False | Full current assessment/evidence/upstream/source basis. |
| decisions | list of record: findingId, area, criterionOutcome, decision accept/revise/unknown, revisedText, evidenceReferences | True | False | One complete decision per required appearance area. Unknown is retained where support is insufficient; revisions need text and attributable evidence. |
| rationale | non-empty text | True | False | Required own rationale; hidden from peers until both current submissions. |
| appearanceOutcome | non-empty text | True | False | Appearance-only summary; never a functional-test or complete RPG conclusion. |
| submissionState | enum: submitted \| stale | True | False | A draft is not a complete submitted review. |
| submittedAt | timestamp text | True | False | Actual complete submission time. |
| current | bool | True | False | Derived freshness; stale submissions never count toward two. |
| authorityEvidence | record: actorId, decisionRole, deviceAccessReference, authorizationTime | True | False | Retained trusted authority evidence for this original decision; historical role evidence never grants current operation access. |

Related records: `state.device`, `state.appearance-candidate`, `state.appearance-finding`, `state.photo-evidence`, `state.upstream-context`, `state.review-progress`.

Sources: `source.opening`, `source.design-contract`, `source.cr-01`.

### Explicit human final approval

`state.final-approval` — Separate explicit approval after two current reviews and complete conflict resolution.

Only the retained Senior reviewer final-approval role can explicitly approve. Two complete distinct-account current reviews, every required senior adjudication and supported current findings are prerequisites. Saving either a review or an adjudication never creates this approval.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| approvalId | text | True | False | Automatically allocated immutable approval identity. |
| deviceId | text | True | False | Approved phone. |
| reviewIds | list of text | True | False | Exactly two complete current independent Administrator reviews. |
| adjudicationIds | list of text | True | False | All current required conflict resolutions; empty when both reviews agree. |
| approvedBy | trusted Senior reviewer identity | True | False | Separate explicit final-approval authority. |
| approvedAt | timestamp text | True | False | Actual explicit approval time. |
| basis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId | True | False | Exact supported current basis. |
| current | bool | True | False | Derived validity for current phone inputs. |
| authorityEvidence | record: actorId, decisionRole, deviceAccessReference, authorizationTime | True | False | Retained trusted authority evidence for this original decision; historical role evidence never grants current operation access. |

Related records: `state.device`, `state.review-decision`, `state.appearance-candidate`, `state.photo-evidence`, `state.upstream-context`, `state.review-progress`, `state.adjudication`.

Sources: `source.opening`, `source.design-contract`, `source.cr-01`.

### Final appearance result

`state.appearance-report` — Human-approved appearance section and separate supplied upstream summary.

The per-phone human-approved appearance result retains both independent review identities, required adjudications, explicit final approval and separate supplied upstream facts. This adds no batch, export or delivery subsystem. Stale or unsupported records cannot establish a current approved result.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| resultId | text | True | False | Automatically allocated per-phone result identity. |
| deviceId | text | True | False | Phone identity. |
| appearanceFindings | list of reviewed supported appearance findings | True | False | Area decisions with evidence and criterion references. |
| humanDecision | record: reviewIds, adjudicationIds, approvalId, approvedBy, summary, rationale, time | True | False | Two reviews, any required third-person adjudications and separate explicit human approval. |
| upstreamSummary | read-only supplied hardware/functional records | True | False | Separately labeled upstream facts with origin, units, unknown and synthetic markers. |
| basis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId | True | False | Current result basis. |
| current | bool | True | False | False after relevant input changes; history remains retained. |
| fullRpgGrade | null | True | True | Unavailable in the appearance-only scope. Default: null |

Related records: `state.device`, `state.appearance-finding`, `state.review-decision`, `state.final-approval`, `state.upstream-context`, `state.adjudication`.

Sources: `source.clarification`, `source.appearance-scope`, `source.cr-01`.

### Per-phone evidence and decision history

`state.audit-history` — Retain attributable versions and operation outcomes.

Append attributable evidence, upstream revisions, reviews, adjudications and approvals without overwriting prior records. Audit reads apply peer-opinion isolation as well as phone access; historical opinions cannot reveal the peer view before two current submissions.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| eventId | text | True | False | Automatically allocated immutable event identity. |
| deviceId | text | True | False | Affected phone. |
| operation | declared command identity | True | False | Semantic operation that produced the event. |
| actorId | trusted actor identity | True | False | Actual actor or integration identity. |
| occurredAt | timestamp text | True | False | Actual operation time. |
| objectReferences | list of text | True | False | Affected persistent record identities. |
| priorBasis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId or null | True | True | Retained prior basis when a relevant input changes. |
| currentBasis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId | True | False | Resulting basis; candidateId is null before an assessment exists. |
| effectSummary | text | True | False | Attributable change description; not hidden reasoning or a fabricated execution receipt. |

Related records: `state.device`, `state.upstream-context`, `state.photo-evidence`, `state.review-decision`, `state.final-approval`, `state.appearance-report`, `state.adjudication`, `state.review-progress`.

Sources: `source.design-contract`, `source.appearance-scope`, `source.cr-01`.

### Current independent-review progress

`state.review-progress` — Derived current submissions, comparison and unresolved component conflicts.

Count exactly two complete reviews by distinct Administrator accounts on the current basis. Progress metadata may show submitted/pending without exposing any opinion or aggregate hint. Component disagreement is compared only after both current submissions.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| deviceId | text | True | False | Reviewed iPhone. |
| basis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId | True | False | Exact current basis shared by the two counted reviews. |
| requiredSubmissions | integer | True | False | Two complete distinct-account submissions. Default: 2 |
| currentReviewIds | list of text | True | False | Counted review identities; excludes stale or duplicate-account submissions. |
| reviewerStates | list of record: reviewerId, submitted/pending | True | False | Progress only; never decisions, notes or aggregate hints. |
| status | enum: awaiting-reviews \| awaiting-second-review \| awaiting-senior-adjudication \| awaiting-evidence \| resolved \| stale | True | False | Resolved means review resolution only; explicit final human approval still follows. Required unknown evidence leaves awaiting-evidence. |
| conflicts | list of record: conflictId, findingId, firstReviewId, secondReviewId, firstDecision, secondDecision | True | False | Only current conflicting components, disclosed after both complete current submissions. |
| adjudicationIds | list of text | True | False | Current grounded resolutions, one for each current conflict; no stale record establishes eligibility. |
| peerDisclosureAllowed | derived bool | True | False | True exactly when two distinct complete effective current Administrator review sets exist; query projections enforce this gate. |

Related records: `state.device`, `state.review-decision`, `state.appearance-candidate`, `state.adjudication`.

Sources: `source.cr-01`.

### Senior adjudication record

`state.adjudication` — Attributable third-person resolution of current component conflicts.

Append a current source-consistent senior decision grounded in the existing conflict, candidate and evidence. The senior identity differs from both reviewers and current evidence authors. Missing evidence remains unknown; this record does not finalize the device.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| adjudicationId | text | True | False | Automatically allocated immutable decision identity. |
| deviceId | text | True | False | Adjudicated iPhone. |
| seniorId | trusted Senior Administrator identity | True | False | Eligible third account, different from both reviewers and current evidence authors. |
| conflictReferences | list of record: conflictId, findingId, firstReviewId, secondReviewId | True | False | Exact current conflict and the two complete current reviews. |
| componentResolutions | list of record: findingId, criterionOutcome, resolvedText, evidenceReferences, sourceClauses | True | False | Supported appearance resolution, or explicit unknown while required evidence is missing. |
| rationale | non-empty text | True | False | Grounded reason for each resolution and any remaining evidence gap. |
| basis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId | True | False | Exact current assessment/evidence/upstream/source basis. |
| adjudicatedAt | timestamp text | True | False | Actual adjudication submission time. |
| status | enum: resolved \| awaiting-evidence \| stale | True | False | Awaiting-evidence leaves affected findings unknown and blocks final approval. |
| current | bool | True | False | False after a relevant basis or conflict change. |
| authorityEvidence | record: actorId, decisionRole, deviceAccessReference, authorizationTime | True | False | Retained trusted authority evidence for this original decision; historical role evidence never grants current operation access. |

Related records: `state.device`, `state.review-decision`, `state.review-progress`, `state.appearance-candidate`, `state.appearance-finding`, `state.photo-evidence`, `state.upstream-context`.

Sources: `source.cr-01`.

## Commands

### Receive upstream results

`command.receive-upstream` — Accept an attributable record from the existing diagnostic agent.

Validate phone identity, session, typed observations and provenance; preserve the original source and prior revisions. A revised relevant prerequisite makes dependent judgments stale.

**Actors:** `external.upstream-agent`.

**Reads:** `state.device`, `state.upstream-context`, `state.supplied-observation`, `state.appearance-finding`, `state.review-progress`, `state.adjudication`.

**Writes:** `state.device`, `state.upstream-context`, `state.supplied-observation`, `state.appearance-candidate`, `state.appearance-finding`, `state.review-decision`, `state.final-approval`, `state.appearance-report`, `state.audit-history`, `state.review-progress`, `state.adjudication`.

**Input contract**

```json
{
  "upstreamRecord": {
    "type": "record conforming to the stated handoff contract",
    "required": true,
    "nullable": false,
    "description": "Original device, session, revision, hardware, tests and provenance."
  },
  "expectedRevision": {
    "type": "text or null",
    "required": true,
    "nullable": true,
    "description": "Revision being replaced when this is an attributable correction."
  }
}
```

**Preconditions**

- Trusted integration identity is authorized for the handoff.
- Device, record and session resolve consistently.
- Types, knowledge states and units are explicit; vendor cosmetic judgments are excluded.
- A relevant revision of an already approved phone requires a governed reopen before replacing its current approved basis.

**Effects**

- Allocate a local device identity when needed and retain the upstream identity.
- An identical device/record/revision/payload-hash replay returns the existing record and preserves state without duplicate history.
- For a new attributable revision, append the immutable source revision and field-level observations.
- Invalidate only findings that depend on changed facts, and their dependent review/approval/current result.
- Retain earlier records in phone history.
- When this operation changes or explicitly rejects a relevant supporting basis, mark dependent independent reviews and adjudications stale, reset the current two-submission/conflict gate, and invalidate dependent final approval/current result. Retain original records and unrelated supported observations; merely requesting optional evidence never changes the basis.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "The trusted integration identity is not authorized to supply this phone record."}
- {"code": "UPSTREAM_IDENTITY_MISMATCH", "when": "Record, session and phone do not identify the same device."}
- {"code": "UPSTREAM_CONTRACT_INVALID", "when": "Required identity, value state, provenance or explicit typed meaning is absent."}
- {"code": "UPSTREAM_REVISION_CONFLICT", "when": "The same device/record/revision carries different payload bytes or hash; reject without overwriting the retained source."}
- {"code": "STALE_UPSTREAM_REVISION", "when": "The correction does not replace the expected current record."}
- {"code": "GOVERNED_REOPEN_REQUIRED", "when": "A relevant new revision would replace an approved basis without a governed reopen."}

Sources: `external.upstream-agent`, `source.upstream-fixture`, `source.design-contract`, `source.cr-01`.

### Upload saved photos

`command.upload-photos` — Attach or replace an original image for the selected phone.

Accept actual supported image bytes, keep source/author/revision and invalidate dependent judgments. Uploading a file does not execute appearance analysis or create an inspection finding.

**Actors:** `role.phone-inspector`.

**Reads:** `state.device`, `state.photo-evidence`, `state.appearance-finding`, `state.evidence-gaps`, `state.review-progress`, `state.adjudication`.

**Writes:** `state.device`, `state.photo-evidence`, `state.evidence-gaps`, `state.appearance-candidate`, `state.appearance-finding`, `state.review-decision`, `state.final-approval`, `state.appearance-report`, `state.audit-history`, `state.review-progress`, `state.adjudication`.

**Input contract**

```json
{
  "deviceId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "The selected iPhone identity; never inferred from the selected table row alone."
  },
  "view": {
    "type": "enum: front | back | edges | lit-screen | detail",
    "required": true,
    "nullable": false,
    "description": "Declared view label."
  },
  "image": {
    "type": "actual JPEG/PNG/WebP file",
    "required": true,
    "nullable": false,
    "description": "Original file bytes with source metadata."
  },
  "expectedEvidenceRevision": {
    "type": "integer revision",
    "required": true,
    "nullable": false,
    "description": "Evidence collection the actor intends to update."
  }
}
```

**Preconditions**

- Trusted Inspector role and phone access are authorized.
- The file is a decodable supported image and the phone identity matches.
- The expected evidence revision is current.
- Replacing an already approved phone basis requires a governed reopen before uploading the relevant replacement.

**Effects**

- Append the new image and advance evidence revision.
- A matching request may become evidence-received, but remains unresolved until assessment supports the finding.
- Mark dependent appearance claims and current review/approval stale while retaining unrelated supported observations.
- Retain the previous file and review history.
- When this operation changes or explicitly rejects a relevant supporting basis, mark dependent independent reviews and adjudications stale, reset the current two-submission/conflict gate, and invalidate dependent final approval/current result. Retain original records and unrelated supported observations; merely requesting optional evidence never changes the basis.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "The trusted actor is not an authorized Inspector."}
- {"code": "PHOTO_INVALID", "when": "The file is unsupported, undecodable or violates the declared upload limit."}
- {"code": "STALE_EVIDENCE_REVISION", "when": "The photo would overwrite a newer evidence basis."}
- {"code": "GOVERNED_REOPEN_REQUIRED", "when": "A relevant replacement would change an approved phone basis without a governed reopen."}

Sources: `source.clarification`, `source.design-contract`, `source.cr-01`.

### Inspect appearance

`command.inspect-appearance` — Propose per-area observations from current phone photos and relevant context.

Use source-backed visual criteria and attributable prerequisites. Preserve unknown findings and evidence gaps; do not generate functional observations, unsupported measurements or final human approval.

**Actors:** `role.phone-inspector`.

**Reads:** `state.device`, `state.upstream-context`, `state.supplied-observation`, `state.photo-evidence`, `state.appearance-candidate`, `state.review-decision`, `state.final-approval`, `source.ecoatm-lcd`, `source.ecoatm-mechanical`, `source.ecoatm-power`, `state.review-progress`, `state.adjudication`.

**Writes:** `state.device`, `state.appearance-candidate`, `state.appearance-finding`, `state.evidence-gaps`, `state.review-decision`, `state.final-approval`, `state.appearance-report`, `state.audit-history`, `state.review-progress`, `state.adjudication`.

**Input contract**

```json
{
  "deviceId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "The selected iPhone identity; never inferred from the selected table row alone."
  },
  "expectedBasis": {
    "type": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId",
    "required": true,
    "nullable": false,
    "description": "Exact intended inspection basis; candidateId is null before creating a new candidate."
  }
}
```

**Preconditions**

- Trusted Inspector role is authorized.
- At least one actual attributable phone photo is available for the requested area.
- Every positive or negative claim has its required current visual/physical/upstream evidence.
- Replacing the candidate of an already approved phone requires a governed reopen.

**Effects**

- Store one proposed candidate and located per-area findings.
- A new candidate supersedes the previous current candidate and makes its dependent prior review, approval and result historical/stale; retain their original records.
- Keep unsupported dependent conclusions unknown and identify precisely needed evidence.
- Keep supplied hardware and functional records unchanged.
- Do not create a new human review, approval or final result.
- When this operation changes or explicitly rejects a relevant supporting basis, mark dependent independent reviews and adjudications stale, reset the current two-submission/conflict gate, and invalidate dependent final approval/current result. Retain original records and unrelated supported observations; merely requesting optional evidence never changes the basis.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "The trusted actor is not authorized to inspect this phone."}
- {"code": "PHOTO_EVIDENCE_REQUIRED", "when": "No actual phone image supports the requested inspection."}
- {"code": "STALE_BASIS", "when": "The requested phone basis changed before the proposal can be recorded."}
- {"code": "GOVERNED_REOPEN_REQUIRED", "when": "The operation would replace an approved candidate without a governed reopen."}

Sources: `source.appearance-scope`, `source.ecoatm-lcd`, `source.ecoatm-mechanical`, `source.cr-01`.

### Ask for another photo

`command.request-photo` — Record a targeted evidence request.

A request has no photo bytes and cannot resolve a finding. Keep affected findings unknown; unrelated supported findings remain available.

**Actors:** `role.phone-inspector`, `role.senior-reviewer`, `role.administrator`, `role.senior-administrator`.

**Reads:** `state.device`, `state.evidence-gaps`, `state.appearance-candidate`, `state.appearance-finding`, `state.final-approval`, `state.review-progress`, `state.adjudication`.

**Writes:** `state.device`, `state.evidence-gaps`, `state.appearance-candidate`, `state.appearance-finding`, `state.review-decision`, `state.final-approval`, `state.appearance-report`, `state.audit-history`, `state.review-progress`, `state.adjudication`.

**Input contract**

```json
{
  "deviceId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "The selected iPhone identity; never inferred from the selected table row alone."
  },
  "requiredView": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Specific missing or unclear view."
  },
  "affectedFindingIds": {
    "type": "list of text",
    "required": true,
    "nullable": false,
    "description": "Findings whose support is inadequate."
  },
  "rejectExistingSupport": {
    "type": "bool",
    "required": true,
    "nullable": false,
    "description": "True only when this request explicitly rejects the existing support for the listed findings.",
    "default": false
  },
  "note": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Optional explanation.",
    "default": ""
  }
}
```

**Preconditions**

- Trusted actor has phone access and evidence-request authority.
- The request identifies the affected evidence need.
- Rejecting existing support for an approved phone requires a governed reopen; merely requesting an optional extra view does not replace its approved basis.

**Effects**

- Append an awaiting-evidence request without inserting a photo or advancing photo evidence revision.
- Missing findings remain unknown; if existing support is explicitly rejected, invalidate only the listed dependent findings, mark the dependent current candidate incomplete/stale and invalidate its dependent review/approval/current result.
- An optional extra-photo request alone does not erase already supported observations.
- Preserve original images and unrelated supported observations.
- When this operation changes or explicitly rejects a relevant supporting basis, mark dependent independent reviews and adjudications stale, reset the current two-submission/conflict gate, and invalidate dependent final approval/current result. Retain original records and unrelated supported observations; merely requesting optional evidence never changes the basis.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "The trusted actor cannot request evidence."}
- {"code": "EVIDENCE_REQUEST_INVALID", "when": "The requested view or affected phone context is missing."}
- {"code": "GOVERNED_REOPEN_REQUIRED", "when": "The request rejects support for an approved basis without a governed reopen."}

Sources: `source.clarification`, `source.design-contract`, `source.cr-01`.

### Submit independent review

`command.review-candidate` — Append one complete Administrator review on the current phone basis.

Each of two distinct Administrator accounts independently submits one phone-level review. Compare only complete current submissions; reject reuse of the same account. Unknown findings remain unknown rather than being forced into a supported conclusion. Neither first submission nor agreement grants final approval.

**Actors:** `role.administrator`.

**Reads:** `state.device`, `state.appearance-candidate`, `state.appearance-finding`, `state.photo-evidence`, `state.upstream-context`, `state.evidence-gaps`, `state.review-decision`, `state.review-progress`, `state.final-approval`, `source.ecoatm`.

**Writes:** `state.device`, `state.review-decision`, `state.review-progress`, `state.audit-history`.

**Input contract**

```json
{
  "deviceId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Explicit selected iPhone identity."
  },
  "candidateId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Current candidate identity."
  },
  "expectedBasis": {
    "type": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId",
    "required": true,
    "nullable": false,
    "description": "Exact basis independently reviewed."
  },
  "decisions": {
    "type": "list of record: findingId, area, criterionOutcome, decision accept/revise/unknown, revisedText, evidenceReferences",
    "required": true,
    "nullable": false,
    "description": "One complete decision per required appearance area. Unknown is retained where support is insufficient; revisions need text and attributable evidence."
  },
  "rationale": {
    "type": "non-empty text",
    "required": true,
    "nullable": false,
    "description": "Required own rationale."
  },
  "appearanceOutcome": {
    "type": "non-empty text",
    "required": true,
    "nullable": false,
    "description": "Own appearance-only summary."
  }
}
```

**Preconditions**

- Trusted account holds Administrator and phone access.
- The selected candidate, phone and full expected basis are current.
- This account has no counted current submission; at most two distinct Administrator accounts can occupy the current review slots.
- Every required appearance area has an own decision; revise needs text/evidence and unknown retains its missing-evidence reason. Rationale and appearance summary are non-empty.
- Any changed approved result first requires governed reopen; no in-place replacement can bypass approval history.

**Effects**

- Append an immutable current-basis review with trusted actor, component decisions, rationale and submission time.
- One complete review leaves awaiting-second-review. Two matching current reviews resolve review only if required evidence supports the outcomes.
- After both submit, compare component outcomes. Record disagreement references and set awaiting-senior-adjudication for unresolved conflicts.
- Keep insufficient findings unknown, disclose opinions only after both current submissions, and leave explicit final approval absent.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "The trusted actor lacks Administrator or phone access."}
- {"code": "DUPLICATE_REVIEWER", "when": "The same account attempts both current review slots or resubmits a counted current review."}
- {"code": "REVIEW_SLOTS_COMPLETE", "when": "Two current distinct reviews already exist."}
- {"code": "REVIEW_INCOMPLETE", "when": "A required component decision, revised text, rationale or summary is missing."}
- {"code": "EVIDENCE_UNRESOLVED", "when": "A claimed supported outcome has missing required evidence; it must remain unknown."}
- {"code": "STALE_BASIS", "when": "Any relevant phone, session, upstream, evidence, standard or candidate basis differs."}
- {"code": "GOVERNED_REOPEN_REQUIRED", "when": "The phone is approved without an authorized reopen."}

Sources: `source.opening`, `source.design-contract`, `source.cr-01`.

### Give human final approval

`command.final-approve` — Explicitly approve after complete independent review and conflict resolution.

The retained Senior reviewer role explicitly approves the current supported appearance result. Require both distinct Administrator submissions and any eligible third-person adjudication. A matching pair or a senior adjudication never automatically performs this human action.

**Actors:** `role.senior-reviewer`.

**Reads:** `state.device`, `state.appearance-candidate`, `state.appearance-finding`, `state.review-decision`, `state.photo-evidence`, `state.evidence-gaps`, `state.upstream-context`, `source.ecoatm`, `state.review-progress`, `state.adjudication`.

**Writes:** `state.device`, `state.review-decision`, `state.final-approval`, `state.appearance-report`, `state.audit-history`.

**Input contract**

```json
{
  "deviceId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Explicit selected iPhone identity."
  },
  "reviewIds": {
    "type": "list of text",
    "required": true,
    "nullable": false,
    "description": "Exactly two current independent reviews."
  },
  "adjudicationIds": {
    "type": "list of text",
    "required": true,
    "nullable": false,
    "description": "Every required current conflict resolution; empty on agreement."
  },
  "expectedBasis": {
    "type": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId",
    "required": true,
    "nullable": false,
    "description": "Exact supported basis explicitly approved by this human."
  }
}
```

**Preconditions**

- Trusted account holds the retained Senior reviewer role and phone access.
- Exactly two distinct Administrator accounts have complete submissions on the exact current basis.
- Every current conflict has a grounded current adjudication by an eligible Senior Administrator different from both reviewers and all evidence authors.
- Every required appearance finding and applicable physical/functional prerequisite is supported; no required gap or source contradiction remains.
- The action is an explicit human approval of the named current review/adjudication set.

**Effects**

- Append a separate explicit human approval and current per-phone appearance result atomically.
- Record both current independent review identities, any required current adjudications, the Senior reviewer approver, exact basis and actual approval time.
- Keep supplied hardware/functional context separately attributed; full RPG remains unavailable.
- Retain original records and never retroactively approve replacement evidence or stale adjudications.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "The actor is not an authenticated Senior reviewer."}
- {"code": "REVIEW_REQUIRED", "when": "No complete current review has been saved."}
- {"code": "EVIDENCE_UNRESOLVED", "when": "Required findings or prerequisites remain unsupported."}
- {"code": "STALE_BASIS", "when": "A relevant input changed after review."}
- {"code": "ALREADY_APPROVED", "when": "The same approval is submitted again; no duplicate final record may be appended."}
- {"code": "SECOND_REVIEW_REQUIRED", "when": "Only one distinct Administrator has a complete current submission."}
- {"code": "ADJUDICATION_REQUIRED", "when": "A current component disagreement is unresolved."}

Sources: `source.opening`, `source.clarification`, `source.design-contract`, `source.cr-01`.

### Submit senior adjudication

`command.adjudicate-conflict` — Record grounded third-person resolutions of current appearance conflicts.

Only an eligible Senior Administrator resolves disagreements between two current independent Administrator reviews. Identify exact conflict references, current evidence and a rationale. Unknown evidence stays unknown, and supported resolution still awaits explicit Senior reviewer final approval.

**Actors:** `role.senior-administrator`.

**Reads:** `state.device`, `state.review-decision`, `state.review-progress`, `state.adjudication`, `state.appearance-candidate`, `state.appearance-finding`, `state.photo-evidence`, `state.evidence-gaps`, `state.upstream-context`, `source.ecoatm`.

**Writes:** `state.device`, `state.review-progress`, `state.adjudication`, `state.audit-history`.

**Input contract**

```json
{
  "deviceId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Explicit selected iPhone identity."
  },
  "expectedBasis": {
    "type": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId",
    "required": true,
    "nullable": false,
    "description": "Exact current conflict and evidence basis."
  },
  "conflictReferences": {
    "type": "list of record: conflictId, findingId, firstReviewId, secondReviewId",
    "required": true,
    "nullable": false,
    "description": "Exact current conflict and the two complete current reviews."
  },
  "componentResolutions": {
    "type": "list of record: findingId, criterionOutcome, resolvedText, evidenceReferences, sourceClauses",
    "required": true,
    "nullable": false,
    "description": "Supported appearance resolution, or explicit unknown while required evidence is missing."
  },
  "rationale": {
    "type": "non-empty text",
    "required": true,
    "nullable": false,
    "description": "Grounded rationale, including required evidence where unknown remains."
  }
}
```

**Preconditions**

- Trusted actor holds Senior Administrator and phone access.
- The actor differs from both initial reviewer identities and every author of current appearance evidence.
- Two distinct complete current Administrator reviews establish each referenced unresolved conflict.
- Expected phone/session/upstream/evidence/standard/candidate basis equals the current basis.
- Every submitted component resolution references the current conflict, applicable pinned criteria and current supporting evidence; missing evidence stays unknown with a follow-up need.
- Rationale is non-empty. Contradictory source observations require attributable correction or additional evidence; an adjudicator cannot overwrite them.

**Effects**

- Append immutable senior identity, conflict references, component resolutions, rationale and current basis.
- Mark supported current conflicts resolved. If required support is absent, retain unknown and awaiting-evidence with follow-up required.
- Set review progress resolved only when all current conflicts and required findings are supported; leave final approval absent.
- Preserve both original reviews, supplied facts, pinned criteria and prior adjudications as attributable history.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "The actor lacks Senior Administrator or phone access."}
- {"code": "ADJUDICATOR_IDENTITY_CONFLICT", "when": "The actor is either initial reviewer or any current evidence author."}
- {"code": "CURRENT_CONFLICT_REQUIRED", "when": "Two current independent submissions do not establish the supplied conflict."}
- {"code": "STALE_BASIS", "when": "The assessment, evidence, supplied source or conflict basis changed."}
- {"code": "ADJUDICATION_INCOMPLETE", "when": "A component resolution, reference or non-empty rationale is missing."}
- {"code": "EVIDENCE_UNRESOLVED", "when": "A submitted supported conclusion would replace missing evidence with an assertion."}
- {"code": "SOURCE_CONTRADICTION", "when": "A proposed result silently changes pinned criteria or supplied observations."}

Sources: `source.cr-01`.

## Queries

### View phones

`query.device.board` — Browse supplied iPhones and their current inspection status.

Read-only phone list with explicit access, search, status filter, projection and stable ordering. Preview role selection is not production row authorization.

```json
{
  "actors": [
    "role.phone-inspector",
    "role.senior-reviewer",
    "role.administrator",
    "role.senior-administrator"
  ],
  "reads": [
    "state.device",
    "state.photo-evidence",
    "state.review-decision",
    "state.final-approval",
    "state.review-progress"
  ],
  "inputs": {
    "search": {
      "type": "text",
      "required": true,
      "nullable": false,
      "description": "Search visible phone identity or model.",
      "default": ""
    },
    "status": {
      "type": "text",
      "required": true,
      "nullable": false,
      "description": "Declared status filter; all means no status restriction.",
      "default": "all"
    }
  },
  "projection": {
    "deviceId": {
      "type": "text",
      "required": true,
      "nullable": false,
      "description": "Visible phone identity."
    },
    "model": {
      "type": "text",
      "required": true,
      "nullable": false,
      "description": "Supplied model."
    },
    "storage": {
      "type": "record: value, unit, origin",
      "required": true,
      "nullable": false,
      "description": "Installed unit capacity, not free space or RAM."
    },
    "photoCount": {
      "type": "integer count",
      "required": true,
      "nullable": false,
      "description": "Actual linked evidence count; illustrations are labeled separately."
    },
    "status": {
      "type": "derived status",
      "required": true,
      "nullable": false,
      "description": "Includes awaiting-second-review and awaiting-senior-adjudication; first submission is not reviewed or approved."
    },
    "reviewProgress": {
      "type": "record: required, submitted, per-account pending/submitted",
      "required": true,
      "nullable": false,
      "description": "Current completion counts only; no decisions, notes, outcome or aggregate hints."
    }
  },
  "resultType": "list of phone summary records",
  "visibility": [
    "Only phones granted to the trusted actor.",
    "Apply search and status filters after access policy."
  ],
  "orderBy": [
    "deviceId ascending"
  ],
  "pure": true,
  "authorization": {
    "identity": "trusted authenticated actor",
    "allowedActors": [
      "role.phone-inspector",
      "role.senior-reviewer",
      "role.administrator",
      "role.senior-administrator"
    ],
    "visibility": [
      "Only phones granted to the trusted actor.",
      "Apply search and status filters after access policy."
    ]
  },
  "readGuarantees": {
    "pure": true,
    "businessStateMutation": false,
    "queryCreatesApproval": false,
    "queryCreatesReport": false,
    "queryCreatesDelivery": false
  }
}
```

Sources: `source.design-contract`, `source.cr-01`.

### View supplied context

`query.device.context` — Inspect read-only hardware parameters and functional observations.

Display source record/session/revision, original field meaning, units, known state and origin. Never convert a generic pass into an ecoATM outcome.

```json
{
  "actors": [
    "role.phone-inspector",
    "role.senior-reviewer",
    "role.administrator",
    "role.senior-administrator"
  ],
  "reads": [
    "state.device",
    "state.upstream-context",
    "state.supplied-observation"
  ],
  "inputs": {
    "deviceId": {
      "type": "text",
      "required": true,
      "nullable": false,
      "description": "The selected iPhone identity; never inferred from the selected table row alone."
    }
  },
  "projection": {
    "deviceId": {
      "type": "text",
      "required": true,
      "nullable": false,
      "description": "Selected phone."
    },
    "upstreamRecord": {
      "type": "identity/session/revision record",
      "required": true,
      "nullable": false,
      "description": "Original provenance."
    },
    "hardware": {
      "type": "list of attributable parameter records",
      "required": true,
      "nullable": false,
      "description": "Unit parameters separated from published specifications."
    },
    "functionalTests": {
      "type": "list of attributable test records",
      "required": true,
      "nullable": false,
      "description": "Preserve known negative, unknown and not-provided results."
    },
    "synthetic": {
      "type": "bool",
      "required": true,
      "nullable": false,
      "description": "Visible synthetic-input marker."
    }
  },
  "resultType": "zero or one supplied-context record",
  "visibility": [
    "Require phone access for the trusted role.",
    "Returned fields are read-only in appearance operations."
  ],
  "orderBy": [
    "Current attributable revision only"
  ],
  "pure": true,
  "authorization": {
    "identity": "trusted authenticated actor",
    "allowedActors": [
      "role.phone-inspector",
      "role.senior-reviewer",
      "role.administrator",
      "role.senior-administrator"
    ],
    "visibility": [
      "Require phone access for the trusted role.",
      "Returned fields are read-only in appearance operations."
    ]
  },
  "readGuarantees": {
    "pure": true,
    "businessStateMutation": false,
    "queryCreatesApproval": false,
    "queryCreatesReport": false,
    "queryCreatesDelivery": false
  }
}
```

Sources: `source.appearance-scope`, `source.upstream-fixture`, `source.cr-01`.

### View photos and requests

`query.device.evidence` — Inspect current photos and outstanding evidence needs.

Requests and received files are different records. Old files remain history; standard drawings and placeholders retain their source labels.

```json
{
  "actors": [
    "role.phone-inspector",
    "role.senior-reviewer",
    "role.administrator",
    "role.senior-administrator"
  ],
  "reads": [
    "state.device",
    "state.photo-evidence",
    "state.evidence-gaps"
  ],
  "inputs": {
    "deviceId": {
      "type": "text",
      "required": true,
      "nullable": false,
      "description": "The selected iPhone identity; never inferred from the selected table row alone."
    }
  },
  "projection": {
    "evidenceRevision": {
      "type": "integer revision",
      "required": true,
      "nullable": false,
      "description": "Current set revision."
    },
    "images": {
      "type": "list of image metadata and immutable references",
      "required": true,
      "nullable": false,
      "description": "View, author, source, file identity and evidence kind."
    },
    "requests": {
      "type": "list of evidence request records",
      "required": true,
      "nullable": false,
      "description": "Awaiting/received/resolved status without substituting a request for an image."
    }
  },
  "resultType": "zero or one evidence-workspace record",
  "visibility": [
    "Require phone access.",
    "Return current evidence separately from retained replaced evidence."
  ],
  "orderBy": [
    "Declared view order",
    "Request time ascending"
  ],
  "pure": true,
  "authorization": {
    "identity": "trusted authenticated actor",
    "allowedActors": [
      "role.phone-inspector",
      "role.senior-reviewer",
      "role.administrator",
      "role.senior-administrator"
    ],
    "visibility": [
      "Require phone access.",
      "Return current evidence separately from retained replaced evidence."
    ]
  },
  "readGuarantees": {
    "pure": true,
    "businessStateMutation": false,
    "queryCreatesApproval": false,
    "queryCreatesReport": false,
    "queryCreatesDelivery": false
  }
}
```

Sources: `source.clarification`, `source.design-contract`, `source.cr-01`.

### View appearance findings

`query.appearance.current` — Read current per-area proposals and unresolved dependencies.

Keep visible condition, criterion interpretation, support and uncertainty distinct. An authored sample candidate remains labeled as a sample.

```json
{
  "actors": [
    "role.phone-inspector",
    "role.senior-reviewer",
    "role.administrator",
    "role.senior-administrator"
  ],
  "reads": [
    "state.appearance-candidate",
    "state.appearance-finding",
    "state.evidence-gaps"
  ],
  "inputs": {
    "deviceId": {
      "type": "text",
      "required": true,
      "nullable": false,
      "description": "The selected iPhone identity; never inferred from the selected table row alone."
    }
  },
  "projection": {
    "candidateId": {
      "type": "text",
      "required": true,
      "nullable": false,
      "description": "Current proposal."
    },
    "basis": {
      "type": "basis record",
      "required": true,
      "nullable": false,
      "description": "Exact supporting input identity."
    },
    "findings": {
      "type": "list of appearance-finding records",
      "required": true,
      "nullable": false,
      "description": "Per-area observation, criterion outcome, evidence/source references and unresolved reason."
    },
    "proposedOutcome": {
      "type": "text or null",
      "required": true,
      "nullable": true,
      "description": "Appearance-only proposal; never final approval."
    }
  },
  "resultType": "zero or one current appearance candidate",
  "visibility": [
    "Require phone access.",
    "Stale or unsupported findings must display their uncertainty and cannot appear as current supported conclusions."
  ],
  "orderBy": [
    "Declared appearance area order"
  ],
  "pure": true,
  "authorization": {
    "identity": "trusted authenticated actor",
    "allowedActors": [
      "role.phone-inspector",
      "role.senior-reviewer",
      "role.administrator",
      "role.senior-administrator"
    ],
    "visibility": [
      "Require phone access.",
      "Stale or unsupported findings must display their uncertainty and cannot appear as current supported conclusions."
    ]
  },
  "readGuarantees": {
    "pure": true,
    "businessStateMutation": false,
    "queryCreatesApproval": false,
    "queryCreatesReport": false,
    "queryCreatesDelivery": false
  }
}
```

Sources: `source.appearance-scope`, `source.design-contract`, `source.cr-01`.

### View independent reviews

`query.review.current` — Read own submission and safely projected current review progress.

Before both complete current distinct-account submissions, reveal only own review plus submitted/pending progress. Redact peer decisions, notes/rationale, outcomes and aggregate hints across current, history, worklist, report and audit reads. Stale old submissions never unlock the current peer view.

```json
{
  "actors": [
    "role.phone-inspector",
    "role.senior-reviewer",
    "role.administrator",
    "role.senior-administrator"
  ],
  "reads": [
    "state.review-decision",
    "state.review-progress",
    "state.adjudication",
    "state.appearance-candidate",
    "state.evidence-gaps",
    "state.final-approval"
  ],
  "inputs": {
    "deviceId": {
      "type": "text",
      "required": true,
      "nullable": false,
      "description": "The selected iPhone identity; never inferred from the selected table row alone."
    }
  },
  "projection": {
    "ownReview": {
      "type": "own review record or null",
      "required": true,
      "nullable": true,
      "description": "Trusted actor own current submission only."
    },
    "progress": {
      "type": "record: required, submitted, reviewerStates, status",
      "required": true,
      "nullable": false,
      "description": "Submission metadata; no opinion hints."
    },
    "peerReviews": {
      "type": "list of current peer review records",
      "required": true,
      "nullable": false,
      "description": "Empty until two distinct complete current submissions."
    },
    "conflicts": {
      "type": "list of current conflict records",
      "required": true,
      "nullable": false,
      "description": "Hidden until both current reviews exist."
    },
    "adjudications": {
      "type": "list of current adjudication records",
      "required": true,
      "nullable": false,
      "description": "Phone-access and opinion isolation still apply."
    },
    "approvalAvailable": {
      "type": "bool",
      "required": true,
      "nullable": false,
      "description": "True only for eligible Senior reviewer after supported current resolution."
    },
    "unavailableReasons": {
      "type": "list of reason codes",
      "required": true,
      "nullable": false,
      "description": "Before both submit use neutral SECOND_REVIEW_REQUIRED, never peer decision or aggregate hints."
    }
  },
  "resultType": "zero or one review workspace record",
  "visibility": [
    "Require trusted phone access.",
    "Own current opinion is visible to its author; peer opinions, rationale and aggregate hints are redacted until both distinct complete current reviews.",
    "Apply the same restriction to retained history/audit and indirect summaries; stale submissions do not unlock it.",
    "Explicit final approval remains a separate Senior reviewer action."
  ],
  "orderBy": [
    "Current basis only",
    "Submission time ascending after disclosure is permitted"
  ],
  "pure": true,
  "authorization": {
    "identity": "trusted authenticated actor",
    "allowedActors": [
      "role.phone-inspector",
      "role.senior-reviewer",
      "role.administrator",
      "role.senior-administrator"
    ],
    "visibility": [
      "Require trusted phone access.",
      "Own current opinion is visible to its author; peer opinions, rationale and aggregate hints are redacted until both distinct complete current reviews.",
      "Apply the same restriction to retained history/audit and indirect summaries; stale submissions do not unlock it.",
      "Explicit final approval remains a separate Senior reviewer action."
    ]
  },
  "readGuarantees": {
    "pure": true,
    "businessStateMutation": false,
    "queryCreatesApproval": false,
    "queryCreatesReport": false,
    "queryCreatesDelivery": false
  },
  "opinionDisclosure": {
    "requiresCurrentSubmissions": 2,
    "distinctAccounts": true,
    "hiddenFields": [
      "decisions",
      "rationale",
      "appearanceOutcome",
      "aggregateHints"
    ],
    "staleSubmissionCounts": false,
    "appliesTo": [
      "current",
      "history",
      "report",
      "worklist",
      "audit"
    ]
  }
}
```

Sources: `source.design-contract`, `source.cr-01`.

### View prior review records

`query.review.history` — Read retained evidence/review/approval history for the phone.

Historical records retain original basis and never authorize current approval. Before two complete distinct current submissions, redact historical peer opinions, rationale and aggregate hints so history is not an isolation bypass.

```json
{
  "actors": [
    "role.phone-inspector",
    "role.senior-reviewer",
    "role.administrator",
    "role.senior-administrator"
  ],
  "reads": [
    "state.audit-history",
    "state.review-decision",
    "state.final-approval",
    "state.photo-evidence",
    "state.adjudication",
    "state.review-progress"
  ],
  "inputs": {
    "deviceId": {
      "type": "text",
      "required": true,
      "nullable": false,
      "description": "The selected iPhone identity; never inferred from the selected table row alone."
    }
  },
  "projection": {
    "reviews": {
      "type": "list of access-filtered immutable review records",
      "required": true,
      "nullable": false,
      "description": "Identity/basis/progress retained; peer opinion/rationale/summary redacted until current disclosure gate opens."
    },
    "approvals": {
      "type": "list of immutable approval records",
      "required": true,
      "nullable": false,
      "description": "Current/historical applicability."
    },
    "evidenceVersions": {
      "type": "list of evidence revision metadata",
      "required": true,
      "nullable": false,
      "description": "Retained original sources and relevant changes."
    },
    "adjudications": {
      "type": "list of access-filtered immutable senior records",
      "required": true,
      "nullable": false,
      "description": "Grounded history with the same opinion-isolation restriction."
    }
  },
  "resultType": "ordered phone history records",
  "visibility": [
    "Require phone history access.",
    "Preserve original record basis and label stale records.",
    "Redact peer decisions, rationale, appearance summaries and aggregate hints until both complete distinct current submissions; do not reveal them through audit events."
  ],
  "orderBy": [
    "Event time descending",
    "Event ID ascending as tie-break"
  ],
  "pure": true,
  "authorization": {
    "identity": "trusted authenticated actor",
    "allowedActors": [
      "role.phone-inspector",
      "role.senior-reviewer",
      "role.administrator",
      "role.senior-administrator"
    ],
    "visibility": [
      "Require phone history access.",
      "Preserve original record basis and label stale records.",
      "Redact peer decisions, rationale, appearance summaries and aggregate hints until both complete distinct current submissions; do not reveal them through audit events."
    ]
  },
  "readGuarantees": {
    "pure": true,
    "businessStateMutation": false,
    "queryCreatesApproval": false,
    "queryCreatesReport": false,
    "queryCreatesDelivery": false
  },
  "opinionDisclosure": {
    "requiresCurrentSubmissions": 2,
    "distinctAccounts": true,
    "hiddenFields": [
      "decisions",
      "rationale",
      "appearanceOutcome",
      "aggregateHints"
    ],
    "staleSubmissionCounts": false,
    "appliesTo": [
      "current",
      "history",
      "report",
      "worklist",
      "audit"
    ]
  }
}
```

Sources: `source.design-contract`, `source.appearance-scope`, `source.cr-01`.

### View approved appearance result

`query.appearance.report` — Read the current approved result and separate upstream summary.

Return a current approved result only when its basis remains valid. Do not relabel a candidate, historical review or generic vendor pass as a finalized result.

```json
{
  "actors": [
    "role.phone-inspector",
    "role.senior-reviewer",
    "role.administrator",
    "role.senior-administrator"
  ],
  "reads": [
    "state.appearance-report",
    "state.final-approval",
    "state.review-decision",
    "state.upstream-context",
    "state.review-progress",
    "state.adjudication"
  ],
  "inputs": {
    "deviceId": {
      "type": "text",
      "required": true,
      "nullable": false,
      "description": "The selected iPhone identity; never inferred from the selected table row alone."
    }
  },
  "projection": {
    "appearance": {
      "type": "reviewed appearance section",
      "required": true,
      "nullable": false,
      "description": "Supported findings and human summary."
    },
    "humanDecision": {
      "type": "approval/reviewer/basis record",
      "required": true,
      "nullable": false,
      "description": "Explicit final authority."
    },
    "upstreamSummary": {
      "type": "separate read-only supplied section",
      "required": true,
      "nullable": false,
      "description": "Original observation status, units and source attribution."
    },
    "fullRpgGrade": {
      "type": "null",
      "required": true,
      "nullable": true,
      "description": "Not produced by this appearance-only scope.",
      "default": null
    }
  },
  "resultType": "zero or one current approved appearance result",
  "visibility": [
    "Require phone access.",
    "Return only a supported current explicitly approved appearance result with both current independent reviews and every required current adjudication.",
    "No current result, peer rationale or aggregate hint is disclosed before both complete distinct current submissions; historical results retain the same isolation guard."
  ],
  "orderBy": [
    "Current approved result only"
  ],
  "pure": true,
  "previewGap": "The per-phone result remains local review data; no report-export, batch or delivery service is introduced.",
  "authorization": {
    "identity": "trusted authenticated actor",
    "allowedActors": [
      "role.phone-inspector",
      "role.senior-reviewer",
      "role.administrator",
      "role.senior-administrator"
    ],
    "visibility": [
      "Require phone access.",
      "Return only a supported current explicitly approved appearance result with both current independent reviews and every required current adjudication.",
      "No current result, peer rationale or aggregate hint is disclosed before both complete distinct current submissions; historical results retain the same isolation guard."
    ]
  },
  "readGuarantees": {
    "pure": true,
    "businessStateMutation": false,
    "queryCreatesApproval": false,
    "queryCreatesReport": false,
    "queryCreatesDelivery": false
  },
  "opinionDisclosure": {
    "requiresCurrentSubmissions": 2,
    "distinctAccounts": true,
    "hiddenFields": [
      "decisions",
      "rationale",
      "appearanceOutcome",
      "aggregateHints"
    ],
    "staleSubmissionCounts": false,
    "appliesTo": [
      "current",
      "history",
      "report",
      "worklist",
      "audit"
    ]
  }
}
```

Sources: `source.clarification`, `source.design-contract`, `source.cr-01`.

### View eligible senior conflicts

`query.adjudication.worklist` — List current disagreements only for an eligible third Senior Administrator.

Require two complete current distinct-account reviews and a current conflict, then enforce the senior role and account separation from both reviewers and evidence authors. Excluded accounts receive no conflict opinions or rationale through the worklist.

```json
{
  "actors": [
    "role.senior-administrator"
  ],
  "reads": [
    "state.device",
    "state.review-progress",
    "state.review-decision",
    "state.adjudication",
    "state.photo-evidence",
    "state.appearance-candidate",
    "state.appearance-finding"
  ],
  "inputs": {
    "deviceId": {
      "type": "text",
      "required": true,
      "nullable": false,
      "description": "Explicit selected iPhone identity."
    },
    "status": {
      "type": "enum: current-unresolved | current-resolved",
      "required": true,
      "nullable": false,
      "description": "Current conflict filter.",
      "default": "current-unresolved"
    }
  },
  "projection": {
    "deviceId": {
      "type": "text",
      "required": true,
      "nullable": false,
      "description": "Eligible iPhone."
    },
    "basis": {
      "type": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId",
      "required": true,
      "nullable": false,
      "description": "Exact current conflict basis."
    },
    "conflicts": {
      "type": "list of current component conflict references and decisions",
      "required": true,
      "nullable": false,
      "description": "Current disagreement with evidence and source references."
    },
    "evidence": {
      "type": "list of current evidence references and author identities",
      "required": true,
      "nullable": false,
      "description": "Grounding for a third-person adjudication."
    },
    "adjudications": {
      "type": "list of current resolution records",
      "required": true,
      "nullable": false,
      "description": "Existing grounded resolutions; no implicit final approval."
    }
  },
  "opinionDisclosure": {
    "requiresCurrentSubmissions": 2,
    "distinctAccounts": true,
    "hiddenFields": [
      "decisions",
      "rationale",
      "appearanceOutcome",
      "aggregateHints"
    ],
    "staleSubmissionCounts": false,
    "appliesTo": [
      "current",
      "history",
      "report",
      "worklist",
      "audit"
    ]
  },
  "eligibility": {
    "role": "role.senior-administrator",
    "distinctFrom": [
      "reviewerIds",
      "evidenceAuthorIds"
    ],
    "requiredCurrentSubmissions": 2
  },
  "visibility": [
    "Require trusted Senior Administrator and phone access.",
    "Hide every row for an initial reviewer or current evidence author.",
    "Require two complete distinct current reviews before exposing conflict opinions, rationale or aggregate hints."
  ],
  "resultType": "list of eligible current phone conflict records",
  "orderBy": [
    "deviceId ascending",
    "Finding area ascending"
  ],
  "pure": true,
  "authorization": {
    "identity": "trusted authenticated actor",
    "allowedActors": [
      "role.senior-administrator"
    ],
    "visibility": [
      "Require trusted Senior Administrator and phone access.",
      "Hide every row for an initial reviewer or current evidence author.",
      "Require two complete distinct current reviews before exposing conflict opinions, rationale or aggregate hints."
    ]
  },
  "readGuarantees": {
    "pure": true,
    "businessStateMutation": false,
    "queryCreatesApproval": false,
    "queryCreatesReport": false,
    "queryCreatesDelivery": false
  }
}
```

Sources: `source.cr-01`.

## Invariants

### Appearance-only responsibility

`rule.appearance-boundary` — Do not repeat diagnostics or infer dynamic function from still photos.

Every appearance finding has appearance-only scope; supplied functional facts retain upstream origin and physical claims reference attributable physical evidence.

```json
{
  "constrains": [
    "command.inspect-appearance",
    "command.review-candidate",
    "command.final-approve",
    "command.adjudicate-conflict"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every appearance finding has appearance-only scope; supplied functional facts retain upstream origin and physical claims reference attributable physical evidence.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.appearance-scope`, `source.ecoatm-power`, `source.cr-01`.

### Unknown until supported

`rule.evidence-supported` — Missing or unclear evidence keeps affected findings unknown.

Every supported required finding resolves to current attributable evidence and prerequisites; a finding with a missing required dependency has an unknown outcome.

```json
{
  "constrains": [
    "command.inspect-appearance",
    "command.review-candidate",
    "command.final-approve",
    "command.adjudicate-conflict"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every supported required finding resolves to current attributable evidence and prerequisites; a finding with a missing required dependency has an unknown outcome.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.clarification`, `source.appearance-scope`, `source.cr-01`.

### Use the current phone basis

`rule.current-basis` — Findings, review and approval share the exact current relevant input basis.

Every current finding, review and approval references its exact current relevant device, source, evidence and candidate basis; historical records are not current authorization.

```json
{
  "constrains": [
    "command.receive-upstream",
    "command.upload-photos",
    "command.review-candidate",
    "command.final-approve",
    "command.adjudicate-conflict"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every current finding, review and approval references its exact current relevant device, source, evidence and candidate basis; historical records are not current authorization.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.appearance-scope`, `source.design-contract`, `source.cr-01`.

### Server authority owns role checks

`rule.trusted-authority` — Preview controls cannot grant review or approval privileges.

Every stored human decision and approval contains an attributable actor and retained authority evidence for its declared decision role and device access at recording time.

```json
{
  "constrains": [
    "command.upload-photos",
    "command.inspect-appearance",
    "command.request-photo",
    "command.review-candidate",
    "command.final-approve",
    "query.device.board",
    "query.review.current",
    "query.appearance.report",
    "command.adjudicate-conflict",
    "query.adjudication.worklist",
    "query.review.history"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every stored human decision and approval contains an attributable actor and retained authority evidence for its declared decision role and device access at recording time.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.design-contract`, `source.cr-01`.

### Keep one physical phone and session

`rule.device-association` — Never mix records, photos or judgments from different phones.

Every source, evidence, finding and decision reference resolves to the same physical phone and acquisition session as its owning record.

```json
{
  "constrains": [
    "command.receive-upstream",
    "command.upload-photos",
    "command.review-candidate",
    "command.final-approve",
    "command.adjudicate-conflict"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every source, evidence, finding and decision reference resolves to the same physical phone and acquisition session as its owning record.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.appearance-scope`, `source.upstream-fixture`, `source.cr-01`.

### Preserve typed supplied meaning

`rule.supplied-values` — Unknown, absence, false and units retain distinct meaning.

Each supplied observation retains original value state, source meaning, unit and provenance; missing, false and negative are distinct stored values.

```json
{
  "constrains": [
    "command.receive-upstream",
    "command.inspect-appearance",
    "query.device.context",
    "query.appearance.report"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Each supplied observation retains original value state, source meaning, unit and provenance; missing, false and negative are distinct stored values.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.appearance-scope`, `source.upstream-fixture`.

### Use the applicable source clause

`rule.source-scope` — Preserve actual supplier prerequisites and exceptions.

Each supported criterion finding references an applicable pinned source interpretation and its satisfied prerequisites and exceptions; the appearance result has no unsupported full RPG grade.

```json
{
  "constrains": [
    "command.inspect-appearance",
    "command.review-candidate",
    "command.final-approve",
    "command.adjudicate-conflict"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Each supported criterion finding references an applicable pinned source interpretation and its satisfied prerequisites and exceptions; the appearance result has no unsupported full RPG grade.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.ecoatm-lcd`, `source.ecoatm-mechanical`, `source.cr-01`.

### A photo request is not a photo

`rule.request-is-not-evidence` — Recording a request cannot fill an image slot or resolve support.

Evidence-request identities and uploaded-image identities are disjoint; every received photo reference resolves to attributable original bytes, never to a request alone.

```json
{
  "constrains": [
    "command.request-photo",
    "command.upload-photos",
    "query.device.evidence"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Evidence-request identities and uploaded-image identities are disjoint; every received photo reference resolves to attributable original bytes, never to a request alone.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.clarification`, `source.design-contract`.

### Complete independent review before approval

`rule.review-complete` — Two complete current submissions and resolved conflicts precede separate final approval.

Every current final approval references complete current required-area decisions, non-empty revision text where revised, rationale and an appearance-only conclusion.

```json
{
  "constrains": [
    "command.review-candidate",
    "command.adjudicate-conflict",
    "command.final-approve"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every current final approval references complete current required-area decisions, non-empty revision text where revised, rationale and an appearance-only conclusion.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.opening`, `source.design-contract`, `source.cr-01`.

### Preserve history and atomic effects

`rule.append-history` — Denied operations preserve state; successful operations retain prior records.

Every retained audit reference resolves to its immutable original source or decision record and content digest; historical identities remain resolvable and unique.

```json
{
  "constrains": [
    "command.receive-upstream",
    "command.upload-photos",
    "command.request-photo",
    "command.review-candidate",
    "command.final-approve",
    "query.review.history",
    "command.adjudicate-conflict"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every retained audit reference resolves to its immutable original source or decision record and content digest; historical identities remain resolvable and unique.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.design-contract`, `source.cr-01`.

### Keep appearance and supplied tests separate

`rule.report-separation` — A final appearance result carries explicit human authority and upstream attribution.

Every current approved appearance result references explicit current human approval; its supplied upstream section is separately attributed and its fullRpgGrade is null.

```json
{
  "constrains": [
    "command.final-approve",
    "query.device.context",
    "query.appearance.report"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every current approved appearance result references explicit current human approval; its supplied upstream section is separately attributed and its fullRpgGrade is null.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.clarification`, `source.appearance-scope`.

### Two distinct current Administrator reviews

`rule.independent-reviews` — One account cannot supply both independent opinions.

Every complete current independent-review set contains exactly two distinct Administrator identities with complete effective component coverage on the same current basis.

```json
{
  "constrains": [
    "command.review-candidate",
    "command.final-approve",
    "query.review.current",
    "state.review-progress"
  ],
  "policy": {
    "requiredSubmissions": 2,
    "distinctBy": "reviewerId",
    "basis": "exact-current-basis",
    "oneSubmissionPerAccount": true,
    "firstSubmissionStatus": "awaiting-second-review"
  },
  "semantics": "valid-state-predicate",
  "predicate": "Every complete current independent-review set contains exactly two distinct Administrator identities with complete effective component coverage on the same current basis.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.cr-01`.

### Hide peer opinions until both submit

`rule.opinion-isolation` — Prevent direct and indirect exposure of peer decisions and rationale.

The stored peerDisclosureAllowed flag is true exactly when two distinct complete effective current Administrator review sets exist; stale submissions never satisfy that derived flag.

```json
{
  "constrains": [
    "query.review.current",
    "query.review.history",
    "query.appearance.report",
    "query.adjudication.worklist",
    "state.audit-history"
  ],
  "policy": {
    "requiresCurrentSubmissions": 2,
    "distinctAccounts": true,
    "hiddenFields": [
      "decisions",
      "rationale",
      "appearanceOutcome",
      "aggregateHints"
    ],
    "staleSubmissionCounts": false,
    "appliesTo": [
      "current",
      "history",
      "report",
      "worklist",
      "audit"
    ]
  },
  "semantics": "valid-state-predicate",
  "predicate": "The stored peerDisclosureAllowed flag is true exactly when two distinct complete effective current Administrator review sets exist; stale submissions never satisfy that derived flag.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.cr-01`.

### Third-person senior authority

`rule.third-person-adjudication` — The senior account differs from both reviewers and current evidence authors.

Every retained adjudication has a Senior Administrator authority record and an actor different from both originating review authors and all evidence authors for its recorded basis.

```json
{
  "constrains": [
    "command.adjudicate-conflict",
    "query.adjudication.worklist",
    "command.final-approve"
  ],
  "policy": {
    "role": "role.senior-administrator",
    "distinctFrom": [
      "reviewerIds",
      "evidenceAuthorIds"
    ],
    "currentConflictRequired": true
  },
  "semantics": "valid-state-predicate",
  "predicate": "Every retained adjudication has a Senior Administrator authority record and an actor different from both originating review authors and all evidence authors for its recorded basis.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.cr-01`.

### Votes preserve evidence and source meaning

`rule.source-consistent-resolution` — No review or adjudication can manufacture support or rewrite supplied facts.

Every supported resolved component retains its pinned source and evidence references; unresolved prerequisites remain unknown and supplied source facts remain separately attributed.

```json
{
  "constrains": [
    "command.review-candidate",
    "command.adjudicate-conflict",
    "command.final-approve",
    "query.appearance.report"
  ],
  "policy": {
    "insufficientOutcome": "unknown",
    "changesPinnedCriteria": false,
    "overwritesUpstreamObservations": false,
    "contradictionResolution": "Attributable upstream correction or additional evidence; no vote can substitute for it."
  },
  "semantics": "valid-state-predicate",
  "predicate": "Every supported resolved component retains its pinned source and evidence references; unresolved prerequisites remain unknown and supplied source facts remain separately attributed.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.cr-01`.

## Qualities

### Final finding traceability

`quality.traceability` — Every finalized required finding retains its evidence, criterion and decision basis.

An authored engineering target measured against persisted approved results; this source contains no observed measurements.

```json
{
  "origin": "authored AI proposal",
  "observedResult": null,
  "targets": [
    "state.appearance-report",
    "state.appearance-finding",
    "state.final-approval"
  ],
  "metric": "Final required findings with resolvable current evidence, source and human-decision basis",
  "target": 100,
  "unit": "percent",
  "method": "Inspect all finalized findings in the declared acceptance fixtures and resolve their evidence/source/review references.",
  "verificationStage": "implementation validation",
  "comparisonOperator": "==",
  "measurementConditions": {
    "fixtureBasis": "The acceptance fixtures and requirement version pinned by the implementation verification run.",
    "workload": "Inspect all finalized findings in the declared acceptance fixtures and resolve their evidence/source/review references.",
    "environment": "Declared local application with real persistent service boundaries; restart when required by the procedure.",
    "configuration": "Record implementation revision, source pins, actor/role fixtures and actual test inputs with the observed receipt."
  }
}
```

Sources: `source.design-contract`, `source.appearance-scope`.

### Unauthorized state changes

`quality.authorization` — Role refusal must protect the actual service boundary.

An authored engineering target for trusted-server tests; disabled prototype buttons do not verify it.

```json
{
  "origin": "authored AI proposal",
  "observedResult": null,
  "targets": [
    "command.review-candidate",
    "command.final-approve",
    "rule.trusted-authority"
  ],
  "metric": "Unauthorized review or approval attempts that mutate persistent state",
  "target": 0,
  "unit": "mutations",
  "method": "Call protected operations as Inspector and unauthenticated/unauthorized identities; compare complete before/after persistent state and refusal codes.",
  "verificationStage": "implementation validation",
  "comparisonOperator": "==",
  "measurementConditions": {
    "fixtureBasis": "The acceptance fixtures and requirement version pinned by the implementation verification run.",
    "workload": "Call protected operations as Inspector and unauthenticated/unauthorized identities; compare complete before/after persistent state and refusal codes.",
    "environment": "Declared local application with real persistent service boundaries; restart when required by the procedure.",
    "configuration": "Record implementation revision, source pins, actor/role fixtures and actual test inputs with the observed receipt."
  }
}
```

Sources: `source.design-contract`.

### History retention and readback

`quality.history-retention` — Evidence changes and denied commands must not lose prior records.

An authored engineering target for saved record readback across replacement and restart; not a claim of implemented storage.

```json
{
  "origin": "authored AI proposal",
  "observedResult": null,
  "targets": [
    "state.audit-history",
    "state.review-decision",
    "state.photo-evidence",
    "rule.append-history"
  ],
  "metric": "Previously committed evidence/review/approval records lost after declared replacement and restart checks",
  "target": 0,
  "unit": "lost records",
  "method": "Record identities/hashes before replacement, perform change and service restart, read back all prior records, and verify rejected operations preserve pre-state.",
  "verificationStage": "implementation validation",
  "comparisonOperator": "==",
  "measurementConditions": {
    "fixtureBasis": "The acceptance fixtures and requirement version pinned by the implementation verification run.",
    "workload": "Record identities/hashes before replacement, perform change and service restart, read back all prior records, and verify rejected operations preserve pre-state.",
    "environment": "Declared local application with real persistent service boundaries; restart when required by the procedure.",
    "configuration": "Record implementation revision, source pins, actor/role fixtures and actual test inputs with the observed receipt."
  }
}
```

Sources: `source.design-contract`.

### Keyboard access to required controls

`quality.keyboard-operation` — The declared phone evidence and review flow remains keyboard operable.

An authored interface target; actual accessibility results require an observed browser check.

```json
{
  "origin": "authored AI proposal",
  "observedResult": null,
  "targets": [
    "presentation.device-list",
    "presentation.evidence-workspace",
    "presentation.review-workspace"
  ],
  "metric": "Required visible controls inaccessible by keyboard or without an accessible name",
  "target": 0,
  "unit": "blocking control failures",
  "method": "Traverse phone list, evidence file dialog, request form, area decisions, revision fields, note, submit and explicit approval with keyboard and inspect names/focus/errors.",
  "verificationStage": "UI implementation validation",
  "comparisonOperator": "==",
  "measurementConditions": {
    "fixtureBasis": "The acceptance fixtures and requirement version pinned by the implementation verification run.",
    "workload": "Traverse phone list, evidence file dialog, request form, area decisions, revision fields, note, submit and explicit approval with keyboard and inspect names/focus/errors.",
    "environment": "Declared desktop browser, keyboard and accessible-name inspection.",
    "configuration": "Record implementation revision, source pins, actor/role fixtures and actual test inputs with the observed receipt."
  }
}
```

Sources: `source.design-contract`.

## Acceptance conditions

### Complete supported review

`acceptance.supported-approval` — Two agreeing current Administrator reviews still need separate human final approval.

Agreement resolves supported review only. A Senior reviewer explicitly approves after two distinct complete current Administrator submissions; preserve appearance/upstream separation.

```json
{
  "targets": [
    "command.review-candidate",
    "command.final-approve",
    "query.appearance.report",
    "rule.independent-reviews"
  ],
  "scenarioRefs": [
    "scenario.supported-approval"
  ],
  "given": "An attributable upstream record and sufficient current phone evidence.",
  "when": "Two distinct Administrators submit matching complete current reviews, then a Senior reviewer explicitly approves.",
  "then": [
    "After agreement review is resolved but finalApproval remains null.",
    "After explicit eligible human approval, the current supported appearance result is available.",
    "Upstream observations, applicable ecoATM criteria and no-full-RPG scope remain unchanged."
  ],
  "observedResult": null
}
```

Sources: `source.opening`, `source.clarification`, `source.cr-01`.

### No photo evidence

`acceptance.no-photos` — A phone without actual photos cannot produce an appearance result.

Drawings and standard examples are labeled as examples and cannot establish a real-device appearance finding.

```json
{
  "targets": [
    "command.inspect-appearance",
    "command.final-approve"
  ],
  "scenarioRefs": [
    "scenario.no-photos"
  ],
  "given": "A supplied phone exists but no actual photo is attached.",
  "when": "Inspection or final approval is attempted.",
  "then": [
    "Inspection is denied with PHOTO_EVIDENCE_REQUIRED.",
    "Approval is denied without a complete supported current review.",
    "No candidate or final result is fabricated."
  ],
  "observedResult": null
}
```

Sources: `source.appearance-scope`, `source.design-contract`.

### Request without received evidence

`acceptance.request-not-upload` — A saved request leaves the affected evidence missing.

Request creation and file reception are separate operations.

```json
{
  "targets": [
    "command.request-photo",
    "query.device.evidence",
    "rule.request-is-not-evidence"
  ],
  "scenarioRefs": [
    "scenario.request-not-upload"
  ],
  "given": "A required back view is missing or unclear.",
  "when": "The Inspector saves a targeted photo request.",
  "then": [
    "The request is awaiting-evidence.",
    "No image appears from saving the request.",
    "The affected finding remains unknown and final approval unavailable."
  ],
  "observedResult": null
}
```

Sources: `source.clarification`.

### Replace relevant photo evidence

`acceptance.photo-replacement` — Replacement invalidates dependent judgments and preserves history.

An unaffected supported area remains available; a replaced view does not silently inherit the prior approval.

```json
{
  "targets": [
    "command.upload-photos",
    "query.appearance.current",
    "query.review.history"
  ],
  "scenarioRefs": [
    "scenario.photo-replacement"
  ],
  "given": "A current review exists for evidence revision e1.",
  "when": "The Inspector supplies a new attributable back image as e2 through an eligible evidence-change path.",
  "then": [
    "Back-dependent findings and current review/approval require reassessment.",
    "Unrelated supported observations remain retained.",
    "The e1 image and review remain history."
  ],
  "observedResult": null
}
```

Sources: `source.appearance-scope`, `source.design-contract`.

### Unknown supplied illumination

`acceptance.unknown-prerequisite` — An unknown prerequisite stays unknown while independent housing inspection can proceed.

A dark still photograph or vendor pass cannot resolve an unknown functional observation.

```json
{
  "targets": [
    "command.inspect-appearance",
    "query.device.context",
    "rule.supplied-values"
  ],
  "scenarioRefs": [
    "scenario.unknown-prerequisite",
    "scenario.supplier-labels"
  ],
  "given": "Supplied displayIlluminates is unknown; housing photos are usable.",
  "when": "Appearance inspection is requested.",
  "then": [
    "Independent supported housing findings can be proposed.",
    "Dependent lit-screen conclusions remain unknown.",
    "Supplied displayIlluminates is unchanged and no unsupported approval is allowed."
  ],
  "observedResult": null
}
```

Sources: `source.ecoatm-power`, `source.appearance-scope`.

### Inspector cannot finalize

`acceptance.inspector-refusal` — An Inspector cannot submit Administrator reviews, senior adjudication or final approval.

Trusted service policy refuses protected operations for an Inspector. Review, adjudication and final approval have separate roles.

```json
{
  "targets": [
    "command.review-candidate",
    "command.final-approve",
    "rule.trusted-authority",
    "command.adjudicate-conflict"
  ],
  "scenarioRefs": [
    "scenario.inspector-refusal"
  ],
  "given": "A valid supported appearance candidate and an authenticated Inspector.",
  "when": "The Inspector attempts an Administrator review, senior adjudication or explicit final approval.",
  "then": [
    "Both operations are denied with ROLE_NOT_ALLOWED.",
    "Persistent state is unchanged."
  ],
  "observedResult": null
}
```

Sources: `source.design-contract`, `source.cr-01`.

### Incomplete review is not saved

`acceptance.review-completeness` — All areas, revision text, note and appearance summary are required.

A partially filled or unsupported human review cannot enable final approval.

```json
{
  "targets": [
    "command.review-candidate",
    "rule.review-complete"
  ],
  "scenarioRefs": [
    "scenario.review-completeness"
  ],
  "given": "Current supported findings and an authorized Administrator.",
  "when": "A review omits an area, revised text, rationale or appearance summary.",
  "then": [
    "Each incomplete submission is denied with REVIEW_INCOMPLETE.",
    "No final approval or incomplete saved review is created."
  ],
  "observedResult": null
}
```

Sources: `source.design-contract`, `source.cr-01`.

### Stale review cannot approve

`acceptance.stale-review` — Relevant input changes require review of the current basis.

An older decision remains visible only as history and cannot finalize replacement evidence.

```json
{
  "targets": [
    "command.final-approve",
    "rule.current-basis",
    "query.review.history"
  ],
  "scenarioRefs": [
    "scenario.stale-review",
    "scenario.standard-version"
  ],
  "given": "A saved review and a newer relevant evidence or standard basis.",
  "when": "The Senior reviewer tries to approve the old review.",
  "then": [
    "Approval is denied with STALE_BASIS.",
    "No current approved result appears.",
    "The old review is still retrievable."
  ],
  "observedResult": null
}
```

Sources: `source.appearance-scope`.

### Attributable upstream correction

`acceptance.upstream-correction` — A new supplied revision preserves the prior input and invalidates relevant dependencies.

The appearance service never overwrites an upstream observation as if it performed the test.

```json
{
  "targets": [
    "command.receive-upstream",
    "query.device.context",
    "rule.current-basis"
  ],
  "scenarioRefs": [
    "scenario.upstream-correction"
  ],
  "given": "Current supplied revision u1 and findings that depend on illumination.",
  "when": "The upstream agent supplies an attributable u2 correction for the same phone/session lineage.",
  "then": [
    "Current context points to u2 and retains u1.",
    "Illumination-dependent judgments require current evidence/review.",
    "Unrelated findings and original history remain retained."
  ],
  "observedResult": null
}
```

Sources: `source.appearance-scope`, `source.upstream-fixture`.

### Read the correct approved result

`acceptance.result-purity` — Result queries are pure, device-scoped and attribution-preserving.

Repeated reads cannot create reviews, change unknown values or upgrade appearance findings into a complete diagnostic grade.

```json
{
  "targets": [
    "query.appearance.report",
    "query.device.context",
    "rule.report-separation"
  ],
  "scenarioRefs": [
    "scenario.result-purity"
  ],
  "given": "One current human-approved phone result and a second unapproved phone.",
  "when": "An authorized role reads each phone result repeatedly.",
  "then": [
    "Only the approved phone returns a current result.",
    "Appearance and upstream sections remain separate.",
    "Queries do not change any business state."
  ],
  "observedResult": null
}
```

Sources: `source.clarification`, `source.design-contract`.

### Reject wrong phone or session

`acceptance.identity-association` — Ambiguous device/session association cannot enter the current phone basis.

Validate attributable record identity and the explicit expected basis; this is not a claim that software can identify the physical phone from arbitrary uploaded pixels.

```json
{
  "targets": [
    "command.receive-upstream",
    "command.review-candidate",
    "rule.device-association"
  ],
  "scenarioRefs": [
    "scenario.wrong-device-session"
  ],
  "given": "A record or review carries a phone/session identity inconsistent with the selected current phone.",
  "when": "The record is received or the review is submitted.",
  "then": [
    "Reject inconsistent upstream identity with UPSTREAM_IDENTITY_MISMATCH.",
    "Reject a mismatched review basis with STALE_BASIS.",
    "Preserve the previous complete state."
  ],
  "observedResult": null
}
```

Sources: `source.appearance-scope`, `source.design-contract`.

### First review stays pending

`acceptance.first-review-pending` — A first Administrator submission never completes review.

Authored CR-01 acceptance obligation. Expected outcomes below are specifications, not observed results.

```json
{
  "targets": [
    "command.review-candidate",
    "command.final-approve",
    "rule.independent-reviews"
  ],
  "scenarioRefs": [
    "scenario.first-review-pending"
  ],
  "given": "No complete current Administrator reviews exist.",
  "when": "Only admin-a submits a complete current review.",
  "then": [
    "Progress is one of two; awaiting-second-review.",
    "Peer opinions stay hidden and explicit final approval remains unavailable."
  ],
  "observedResult": null
}
```

Sources: `source.cr-01`.

### Current conflict needs eligible adjudication

`acceptance.conflict-adjudication` — A disagreement blocks final approval until grounded senior resolution.

Authored CR-01 acceptance obligation. Expected outcomes below are specifications, not observed results.

```json
{
  "targets": [
    "command.adjudicate-conflict",
    "command.final-approve",
    "query.adjudication.worklist",
    "rule.third-person-adjudication"
  ],
  "scenarioRefs": [
    "scenario.conflict-adjudication"
  ],
  "given": "Two complete current reviews disagree on a supported appearance component.",
  "when": "The eligible third Senior Administrator inspects and resolves the current conflict.",
  "then": [
    "Before resolution status is awaiting-senior-adjudication and final approval is unavailable.",
    "Grounded resolution preserves both reviews and does not itself create final approval."
  ],
  "observedResult": null
}
```

Sources: `source.cr-01`.

### Reject the same review account twice

`acceptance.duplicate-reviewer` — One account cannot occupy both independent review slots.

Authored CR-01 acceptance obligation. Expected outcomes below are specifications, not observed results.

```json
{
  "targets": [
    "command.review-candidate",
    "rule.independent-reviews"
  ],
  "scenarioRefs": [
    "scenario.duplicate-reviewer"
  ],
  "given": "admin-a has one counted current review.",
  "when": "admin-a attempts a second submission as the other reviewer.",
  "then": [
    "DUPLICATE_REVIEWER rejects the attempt atomically.",
    "One counted submission remains; final approval remains unavailable."
  ],
  "observedResult": null
}
```

Sources: `source.cr-01`.

### Reject an involved senior account

`acceptance.adjudicator-identity` — The senior cannot be either reviewer or an evidence author.

Authored CR-01 acceptance obligation. Expected outcomes below are specifications, not observed results.

```json
{
  "targets": [
    "command.adjudicate-conflict",
    "query.adjudication.worklist",
    "rule.third-person-adjudication"
  ],
  "scenarioRefs": [
    "scenario.adjudicator-identity"
  ],
  "given": "A current conflict exists; an initial reviewer or evidence author also holds Senior Administrator.",
  "when": "That involved account requests the worklist or submits adjudication.",
  "then": [
    "No eligible conflict row or opinion is disclosed through the worklist.",
    "ADJUDICATOR_IDENTITY_CONFLICT rejects adjudication and preserves state."
  ],
  "observedResult": null
}
```

Sources: `source.cr-01`.

### No early peer-opinion disclosure

`acceptance.opinion-isolation` — Current and indirect reads hide decisions, rationale and aggregate hints.

Authored CR-01 acceptance obligation. Expected outcomes below are specifications, not observed results.

```json
{
  "targets": [
    "query.review.current",
    "query.review.history",
    "query.appearance.report",
    "rule.opinion-isolation"
  ],
  "scenarioRefs": [
    "scenario.opinion-isolation"
  ],
  "given": "Only admin-a submitted on the current basis; retained earlier reviews also exist.",
  "when": "admin-b requests peer opinions through current review, history or result reads.",
  "then": [
    "Only own submission and neutral pending/submitted progress may be shown.",
    "Peer decisions, notes/rationale, outcomes and aggregate hints are absent; old reviews do not bypass the gate."
  ],
  "observedResult": null
}
```

Sources: `source.cr-01`.

### Missing evidence remains unknown

`acceptance.unknown-during-adjudication` — Neither agreement nor senior authority can manufacture support.

Authored CR-01 acceptance obligation. Expected outcomes below are specifications, not observed results.

```json
{
  "targets": [
    "command.review-candidate",
    "command.adjudicate-conflict",
    "command.final-approve",
    "rule.source-consistent-resolution"
  ],
  "scenarioRefs": [
    "scenario.unknown-during-adjudication"
  ],
  "given": "A required component lacks evidence or has an unknown supplied prerequisite.",
  "when": "A senior records unknown with follow-up, or attempts an unsupported supported conclusion.",
  "then": [
    "Unknown and follow-up remain until attributable evidence/correction arrives.",
    "Unsupported conclusion is denied; explicit final approval remains unavailable.",
    "Pinned ecoATM criteria and supplied observations stay unchanged."
  ],
  "observedResult": null
}
```

Sources: `source.cr-01`.

### Old submissions cannot establish current eligibility

`acceptance.current-review-basis` — Changed evidence/assessment invalidates old reviews, adjudications and approved results.

Authored CR-01 acceptance obligation. Expected outcomes below are specifications, not observed results.

```json
{
  "targets": [
    "command.review-candidate",
    "command.adjudicate-conflict",
    "command.final-approve",
    "query.review.current",
    "query.appearance.report",
    "rule.current-basis"
  ],
  "scenarioRefs": [
    "scenario.current-review-basis"
  ],
  "given": "Two reviews and an adjudication refer to e1/C1; relevant evidence/assessment is now e2/C2.",
  "when": "The actor tries to reuse the prior record set or read its approved result as current.",
  "then": [
    "Stale records do not count toward two submissions or unlock peer opinions.",
    "Old-basis review, adjudication and final approval are denied with STALE_BASIS.",
    "Old results are retained as history and never returned as the current approved result."
  ],
  "observedResult": null
}
```

Sources: `source.cr-01`.

## Presentation

### Phone list bindings

`presentation.device-list` — Bind Devices to current progress and awaiting-adjudication status.

The same phone list shows neutral review progress and current workflow status. One submission never appears complete; no peer opinion or aggregate outcome is exposed early.

```json
{
  "reads": [
    "state.device",
    "state.photo-evidence",
    "state.review-progress"
  ],
  "commands": [],
  "queries": [
    "query.device.board"
  ],
  "roles": [
    "role.phone-inspector",
    "role.senior-reviewer",
    "role.administrator",
    "role.senior-administrator"
  ],
  "regions": [
    {
      "elementId": "galaxy-devices",
      "label": "Devices page",
      "bindsTo": [
        "query.device.board"
      ]
    },
    {
      "elementId": "device-GAL-001",
      "label": "Illustrative GAL-001 record",
      "bindsTo": [
        "query.device.board"
      ],
      "dependencyRefs": [
        "state.device"
      ]
    },
    {
      "elementId": "device-GAL-002",
      "label": "Illustrative GAL-002 record",
      "bindsTo": [
        "query.device.board"
      ],
      "dependencyRefs": [
        "state.device"
      ]
    }
  ],
  "implementationStatus": "Local sample behavior; no production binding",
  "operationalBindings": [
    {
      "controlId": "device-list-device.board",
      "event": "read",
      "operation": "query.device.board",
      "inputBindings": [
        {
          "controlId": "presentation.device-list-search",
          "input": "search",
          "valueFrom": "currentContext.search",
          "declaredType": "text",
          "default": ""
        },
        {
          "controlId": "presentation.device-list-status",
          "input": "status",
          "valueFrom": "currentContext.status",
          "declaredType": "text",
          "default": "all"
        }
      ],
      "result": "Declared query projection only; state/rule associations remain dependencyRefs."
    }
  ],
  "bindingBoundary": "Operational bindings target C/Q and their declared input variables X. State and rule references are explanatory dependencies, not dispatch targets."
}
```

Sources: `source.design-contract`, `source.cr-01`.

### Supplied context and appearance bindings

`presentation.evidence-workspace` — Bind current phone sections to context, images, requests and findings.

Local upload/request interactions demonstrate the intended UI. The model inspection operation remains a declared semantic command without a live preview runner.

```json
{
  "reads": [
    "state.upstream-context",
    "state.supplied-observation",
    "state.photo-evidence",
    "state.evidence-gaps",
    "state.appearance-candidate",
    "state.appearance-finding"
  ],
  "commands": [
    "command.upload-photos",
    "command.request-photo"
  ],
  "queries": [
    "query.device.context",
    "query.device.evidence",
    "query.appearance.current"
  ],
  "roles": [
    "role.phone-inspector",
    "role.senior-reviewer",
    "role.administrator",
    "role.senior-administrator"
  ],
  "regions": [
    {
      "elementId": "supplied-context",
      "label": "Read-only hardware and functional context",
      "bindsTo": [
        "query.device.context"
      ],
      "dependencyRefs": [
        "state.upstream-context"
      ]
    },
    {
      "elementId": "photo-evidence",
      "label": "Images and targeted evidence requests",
      "bindsTo": [
        "query.device.evidence",
        "command.upload-photos",
        "command.request-photo"
      ]
    },
    {
      "elementId": "evidence-front",
      "label": "Front view",
      "bindsTo": [
        "command.upload-photos"
      ],
      "dependencyRefs": [
        "state.photo-evidence"
      ]
    },
    {
      "elementId": "evidence-back",
      "label": "Back view",
      "bindsTo": [
        "command.upload-photos"
      ],
      "dependencyRefs": [
        "state.photo-evidence"
      ]
    },
    {
      "elementId": "evidence-edges",
      "label": "Edges view",
      "bindsTo": [
        "command.upload-photos"
      ],
      "dependencyRefs": [
        "state.photo-evidence"
      ]
    },
    {
      "elementId": "evidence-litScreen",
      "label": "Lit-screen view",
      "bindsTo": [
        "command.upload-photos"
      ],
      "dependencyRefs": [
        "state.photo-evidence"
      ]
    },
    {
      "elementId": "appearance-candidate",
      "label": "Per-area appearance proposal",
      "bindsTo": [
        "query.appearance.current"
      ],
      "dependencyRefs": [
        "state.appearance-finding"
      ]
    }
  ],
  "implementationStatus": "Local image previews and sample findings; no model or immutable evidence service",
  "previewGaps": [
    "No Inspect appearance model operation is connected.",
    "Initial illustrations and authored findings are sample states, not received phone evidence or run outputs.",
    "Functional provenance is displayed as sample text, not validated against a live upstream feed."
  ],
  "operationalBindings": [
    {
      "controlId": "upload-photo",
      "event": "submit",
      "operation": "command.upload-photos",
      "inputBindings": [
        {
          "controlId": "upload-photo-context",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        },
        {
          "controlId": "upload-photo-view",
          "input": "view",
          "valueFrom": "form.view",
          "declaredType": "enum: front | back | edges | lit-screen | detail"
        },
        {
          "controlId": "upload-photo-image",
          "input": "image",
          "valueFrom": "form.image",
          "declaredType": "actual JPEG/PNG/WebP file"
        },
        {
          "controlId": "upload-photo-context",
          "input": "expectedEvidenceRevision",
          "valueFrom": "currentContext.expectedEvidenceRevision",
          "declaredType": "integer revision"
        }
      ],
      "resultQuery": "query.device.evidence",
      "status": "authored-target-binding; no native dispatch execution claimed"
    },
    {
      "controlId": "request-photo",
      "event": "submit",
      "operation": "command.request-photo",
      "inputBindings": [
        {
          "controlId": "request-photo-context",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        },
        {
          "controlId": "request-photo-requiredView",
          "input": "requiredView",
          "valueFrom": "form.requiredView",
          "declaredType": "text"
        },
        {
          "controlId": "request-photo-affectedFindingIds",
          "input": "affectedFindingIds",
          "valueFrom": "form.affectedFindingIds",
          "declaredType": "list of text"
        },
        {
          "controlId": "request-photo-rejectExistingSupport",
          "input": "rejectExistingSupport",
          "valueFrom": "form.rejectExistingSupport",
          "declaredType": "bool",
          "default": false
        },
        {
          "controlId": "request-photo-note",
          "input": "note",
          "valueFrom": "form.note",
          "declaredType": "text",
          "default": ""
        }
      ],
      "resultQuery": "query.device.evidence",
      "status": "authored-target-binding; no native dispatch execution claimed"
    },
    {
      "controlId": "evidence-workspace-device.context",
      "event": "read",
      "operation": "query.device.context",
      "inputBindings": [
        {
          "controlId": "presentation.evidence-workspace-deviceId",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        }
      ],
      "result": "Declared query projection only; state/rule associations remain dependencyRefs."
    },
    {
      "controlId": "evidence-workspace-device.evidence",
      "event": "read",
      "operation": "query.device.evidence",
      "inputBindings": [
        {
          "controlId": "presentation.evidence-workspace-deviceId",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        }
      ],
      "result": "Declared query projection only; state/rule associations remain dependencyRefs."
    },
    {
      "controlId": "evidence-workspace-appearance.current",
      "event": "read",
      "operation": "query.appearance.current",
      "inputBindings": [
        {
          "controlId": "presentation.evidence-workspace-deviceId",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        }
      ],
      "result": "Declared query projection only; state/rule associations remain dependencyRefs."
    }
  ],
  "bindingBoundary": "Operational bindings target C/Q and their declared input variables X. State and rule references are explanatory dependencies, not dispatch targets."
}
```

Sources: `source.design-contract`, `source.cr-01`.

### Independent review and final approval bindings

`presentation.review-workspace` — Bind own component decisions, rationale, current progress and separate final approval.

Administrators submit independently on the current basis. Until both submit, show only own opinion and neutral progress; hide peer notes, decisions and aggregate hints across views. The existing Senior reviewer final-approval control remains separate after resolution.

```json
{
  "reads": [
    "state.review-decision",
    "state.final-approval",
    "state.appearance-report",
    "state.audit-history",
    "state.review-progress",
    "state.adjudication"
  ],
  "commands": [
    "command.review-candidate",
    "command.request-photo",
    "command.final-approve"
  ],
  "queries": [
    "query.review.current",
    "query.review.history",
    "query.appearance.report"
  ],
  "roles": [
    "role.phone-inspector",
    "role.senior-reviewer",
    "role.administrator",
    "role.senior-administrator"
  ],
  "regions": [
    {
      "elementId": "review",
      "label": "Own independent component review and rationale",
      "bindsTo": [
        "command.review-candidate",
        "query.review.current"
      ],
      "dependencyRefs": [
        "rule.opinion-isolation",
        "state.review-decision"
      ]
    },
    {
      "elementId": "independent-review-progress",
      "label": "Two-account current review progress",
      "bindsTo": [
        "query.review.current"
      ],
      "dependencyRefs": [
        "state.review-progress",
        "rule.independent-reviews"
      ]
    },
    {
      "elementId": "review-history",
      "label": "Access-filtered review history",
      "bindsTo": [
        "query.review.history"
      ],
      "dependencyRefs": [
        "rule.opinion-isolation"
      ]
    },
    {
      "elementId": "final-review",
      "label": "Separate explicit human final approval",
      "bindsTo": [
        "command.final-approve",
        "query.appearance.report"
      ],
      "dependencyRefs": [
        "state.final-approval"
      ]
    },
    {
      "elementId": "approve-appearance",
      "label": "Approve appearance control",
      "bindsTo": [
        "command.final-approve"
      ],
      "dependencyRefs": [
        "rule.review-complete",
        "rule.current-basis"
      ]
    },
    {
      "elementId": "return-for-evidence",
      "label": "Request more evidence control",
      "bindsTo": [
        "command.request-photo"
      ],
      "dependencyRefs": [
        "rule.request-is-not-evidence"
      ]
    }
  ],
  "implementationStatus": "Local predefined candidate behavior; no trusted service or native RDL execution",
  "previewGaps": [
    "Simulated account/role controls do not establish production authorization.",
    "Source and scenario expectations are authored targets, not observed physical-device or model results.",
    "No batch, separate report export or delivery workflow is introduced."
  ],
  "operationalBindings": [
    {
      "controlId": "submit-review",
      "event": "submit",
      "operation": "command.review-candidate",
      "inputBindings": [
        {
          "controlId": "submit-review-context",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        },
        {
          "controlId": "submit-review-context",
          "input": "candidateId",
          "valueFrom": "currentContext.candidateId",
          "declaredType": "text"
        },
        {
          "controlId": "submit-review-context",
          "input": "expectedBasis",
          "valueFrom": "currentContext.expectedBasis",
          "declaredType": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId"
        },
        {
          "controlId": "submit-review-decisions",
          "input": "decisions",
          "valueFrom": "form.decisions",
          "declaredType": "list of record: findingId, area, criterionOutcome, decision accept/revise/unknown, revisedText, evidenceReferences"
        },
        {
          "controlId": "submit-review-rationale",
          "input": "rationale",
          "valueFrom": "form.rationale",
          "declaredType": "non-empty text"
        },
        {
          "controlId": "submit-review-appearanceOutcome",
          "input": "appearanceOutcome",
          "valueFrom": "form.appearanceOutcome",
          "declaredType": "non-empty text"
        }
      ],
      "resultQuery": "query.review.current",
      "status": "authored-target-binding; no native dispatch execution claimed"
    },
    {
      "controlId": "request-photo",
      "event": "submit",
      "operation": "command.request-photo",
      "inputBindings": [
        {
          "controlId": "request-photo-context",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        },
        {
          "controlId": "request-photo-requiredView",
          "input": "requiredView",
          "valueFrom": "form.requiredView",
          "declaredType": "text"
        },
        {
          "controlId": "request-photo-affectedFindingIds",
          "input": "affectedFindingIds",
          "valueFrom": "form.affectedFindingIds",
          "declaredType": "list of text"
        },
        {
          "controlId": "request-photo-rejectExistingSupport",
          "input": "rejectExistingSupport",
          "valueFrom": "form.rejectExistingSupport",
          "declaredType": "bool",
          "default": false
        },
        {
          "controlId": "request-photo-note",
          "input": "note",
          "valueFrom": "form.note",
          "declaredType": "text",
          "default": ""
        }
      ],
      "resultQuery": "query.device.evidence",
      "status": "authored-target-binding; no native dispatch execution claimed"
    },
    {
      "controlId": "approve-appearance",
      "event": "submit",
      "operation": "command.final-approve",
      "inputBindings": [
        {
          "controlId": "approve-appearance-context",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        },
        {
          "controlId": "approve-appearance-context",
          "input": "reviewIds",
          "valueFrom": "currentContext.reviewIds",
          "declaredType": "list of text"
        },
        {
          "controlId": "approve-appearance-context",
          "input": "adjudicationIds",
          "valueFrom": "currentContext.adjudicationIds",
          "declaredType": "list of text"
        },
        {
          "controlId": "approve-appearance-context",
          "input": "expectedBasis",
          "valueFrom": "currentContext.expectedBasis",
          "declaredType": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId"
        }
      ],
      "resultQuery": "query.appearance.report",
      "status": "authored-target-binding; no native dispatch execution claimed"
    },
    {
      "controlId": "review-workspace-review.current",
      "event": "read",
      "operation": "query.review.current",
      "inputBindings": [
        {
          "controlId": "presentation.review-workspace-deviceId",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        }
      ],
      "result": "Declared query projection only; state/rule associations remain dependencyRefs."
    },
    {
      "controlId": "review-workspace-review.history",
      "event": "read",
      "operation": "query.review.history",
      "inputBindings": [
        {
          "controlId": "presentation.review-workspace-deviceId",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        }
      ],
      "result": "Declared query projection only; state/rule associations remain dependencyRefs."
    },
    {
      "controlId": "review-workspace-appearance.report",
      "event": "read",
      "operation": "query.appearance.report",
      "inputBindings": [
        {
          "controlId": "presentation.review-workspace-deviceId",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        }
      ],
      "result": "Declared query projection only; state/rule associations remain dependencyRefs."
    }
  ],
  "bindingBoundary": "Operational bindings target C/Q and their declared input variables X. State and rule references are explanatory dependencies, not dispatch targets.",
  "localStatusAliases": {
    "awaiting-second-review": "awaiting-second-review",
    "awaiting-evidence": "evidence-requested",
    "assessment-needed": "awaiting-assessment",
    "awaiting-adjudication": "awaiting-senior-adjudication",
    "awaiting-final-approval": "reviewed",
    "approved": "approved"
  }
}
```

Sources: `source.design-contract`, `source.cr-01`.

### Senior conflict worklist and form bindings

`presentation.adjudication-workspace` — Bind eligible current conflicts, grounded component resolutions and rationale.

Show Adjudication only for Senior Administrator authority; populate the worklist only for accounts distinct from both reviewers and current evidence authors. Keep host account controls outside the business shell. No Rule and source panel belongs inside the business prototype.

```json
{
  "roles": [
    "role.senior-administrator"
  ],
  "reads": [
    "state.review-progress",
    "state.review-decision",
    "state.adjudication",
    "state.photo-evidence",
    "state.appearance-finding"
  ],
  "commands": [
    "command.adjudicate-conflict",
    "command.request-photo"
  ],
  "queries": [
    "query.adjudication.worklist",
    "query.device.evidence"
  ],
  "regions": [
    {
      "elementId": "adjudication-worklist",
      "label": "Eligible current conflicts",
      "bindsTo": [
        "query.adjudication.worklist"
      ],
      "dependencyRefs": [
        "rule.third-person-adjudication"
      ]
    },
    {
      "elementId": "adjudication-form",
      "label": "Current evidence, component resolutions and rationale",
      "bindsTo": [
        "command.adjudicate-conflict"
      ],
      "dependencyRefs": [
        "state.adjudication",
        "rule.evidence-supported",
        "rule.current-basis"
      ]
    }
  ],
  "implementationStatus": "Authored candidate presentation with local scenario behavior; no trusted service binding",
  "operationalBindings": [
    {
      "controlId": "submit-adjudication",
      "event": "submit",
      "operation": "command.adjudicate-conflict",
      "inputBindings": [
        {
          "controlId": "submit-adjudication-context",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        },
        {
          "controlId": "submit-adjudication-context",
          "input": "expectedBasis",
          "valueFrom": "currentContext.expectedBasis",
          "declaredType": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId"
        },
        {
          "controlId": "submit-adjudication-conflictReferences",
          "input": "conflictReferences",
          "valueFrom": "form.conflictReferences",
          "declaredType": "list of record: conflictId, findingId, firstReviewId, secondReviewId"
        },
        {
          "controlId": "submit-adjudication-componentResolutions",
          "input": "componentResolutions",
          "valueFrom": "form.componentResolutions",
          "declaredType": "list of record: findingId, criterionOutcome, resolvedText, evidenceReferences, sourceClauses"
        },
        {
          "controlId": "submit-adjudication-rationale",
          "input": "rationale",
          "valueFrom": "form.rationale",
          "declaredType": "non-empty text"
        }
      ],
      "resultQuery": "query.adjudication.worklist",
      "status": "authored-target-binding; no native dispatch execution claimed"
    },
    {
      "controlId": "request-photo",
      "event": "submit",
      "operation": "command.request-photo",
      "inputBindings": [
        {
          "controlId": "request-photo-context",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        },
        {
          "controlId": "request-photo-requiredView",
          "input": "requiredView",
          "valueFrom": "form.requiredView",
          "declaredType": "text"
        },
        {
          "controlId": "request-photo-affectedFindingIds",
          "input": "affectedFindingIds",
          "valueFrom": "form.affectedFindingIds",
          "declaredType": "list of text"
        },
        {
          "controlId": "request-photo-rejectExistingSupport",
          "input": "rejectExistingSupport",
          "valueFrom": "form.rejectExistingSupport",
          "declaredType": "bool",
          "default": false
        },
        {
          "controlId": "request-photo-note",
          "input": "note",
          "valueFrom": "form.note",
          "declaredType": "text",
          "default": ""
        }
      ],
      "resultQuery": "query.device.evidence",
      "status": "authored-target-binding; no native dispatch execution claimed"
    },
    {
      "controlId": "adjudication-workspace-adjudication.worklist",
      "event": "read",
      "operation": "query.adjudication.worklist",
      "inputBindings": [
        {
          "controlId": "presentation.adjudication-workspace-deviceId",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        },
        {
          "controlId": "presentation.adjudication-workspace-status",
          "input": "status",
          "valueFrom": "currentContext.status",
          "declaredType": "enum: current-unresolved | current-resolved",
          "default": "current-unresolved"
        }
      ],
      "result": "Declared query projection only; state/rule associations remain dependencyRefs."
    },
    {
      "controlId": "adjudication-workspace-device.evidence",
      "event": "read",
      "operation": "query.device.evidence",
      "inputBindings": [
        {
          "controlId": "presentation.adjudication-workspace-deviceId",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        }
      ],
      "result": "Declared query projection only; state/rule associations remain dependencyRefs."
    }
  ],
  "bindingBoundary": "Operational bindings target C/Q and their declared input variables X. State and rule references are explanatory dependencies, not dispatch targets."
}
```

Sources: `source.cr-01`.

## Sources

| Reference | Definition |
| --- | --- |
| source.opening | {"name":"Opening request","summary":"Continue the existing diagnostic agent with appearance inspection.","contract":"Preserve the original request verbatim and its English interpretation. The attached standard is received with this project.","sourceRefs":[],"kind":"Authored opening target","originalText":"We already have an agent that collects iPhone hardware information and performs functional tests using the ecoATM standard. We need a web app that receives its results, checks each phone’s appearance from photos, and sends the result for human final approval. The ecoATM standard is attached.","artifactPath":"agent-v1/ui/design-preview/storyboard/03-proposal.html","designBasis":"docs/case-studies/galaxy-inspection/storyline/2026-11-28/STORYLINE.md"} |
| source.ecoatm | {"name":"ecoATM standard","summary":"Attached RPG triage standard.","contract":"Use the actual pinned document and applicable clauses. No unverified standard revision or iOS-specific supplier branch is invented.","sourceRefs":[],"kind":"Attached project source","title":"ecoATM RPG Triage Grading Standards","file":"assets/ecoatm-standard.pdf","pdfPages":9,"sha256":"b4fef4fdc392117f9f462f93f26d43bded2a05a3b1fb028618603ed2ef877b99","sharedKnowledgeStatus":"Not published to shared Knowledge"} |
| source.appearance-scope | {"name":"Appearance responsibility boundary","summary":"Separate supplied diagnostics from appearance inspection.","contract":"Preserve the iPhone appearance-only responsibility and provenance boundaries. CR-01 adds independent reviews and adjudication in S2; later batch/report/delivery policy remains outside this snapshot.","sourceRefs":["source.opening","source.cr-01"],"kind":"Project scope guidance","artifactPath":"project_knowledge/galaxy-phone-inspection/appearance-scope.md","selectedSections":["Standard applicability","Upstream record contract","Fixture status"]} |
| source.upstream-fixture | {"name":"Synthetic upstream input fixtures","summary":"Prepared iPhone hardware and functional observations.","contract":"These are simulated inputs, not physical measurements, imported Phonecheck records, phone photographs or observed agent judgments. The fixture collection is not an S1 batch feature.","sourceRefs":["source.appearance-scope"],"kind":"Authored synthetic inputs","artifactPath":"project_knowledge/galaxy-phone-inspection/fixtures/ios-appearance-upstream-v2.json","fixtureSchema":"aisep-appearance-upstream-fixtures/2","realMeasurement":false,"publicModelProfile":"CPU/GPU/chip describe a pinned published iPhone 13 model profile, not measured unit performance."} |
| source.clarification | {"name":"Clarified capture and report choices","summary":"Saved photos, targeted evidence requests and separated report sections.","contract":"These are authored story choices. Suggested front, back and edge views, plus a lit-screen view where applicable, are a design proposal rather than an ecoATM capture mandate.","sourceRefs":["source.opening"],"kind":"Authored clarification target","artifactPath":"agent-v1/ui/design-preview/storyboard/03-proposal.html","receipt":{"origin":"authored story receipt","observedSubmission":false,"answers":{"photoInput":"Upload saved photos","insufficientEvidence":"Ask for another photo; affected findings remain unknown.","reportContent":"Appearance findings, the human decision and a separate supplied upstream summary."}}} |
| source.design-contract | {"name":"S1 engineering and interface contract","summary":"Readable fields, authority, evidence history and verifiable UI bindings.","contract":"Engineering defaults are authored AI proposals. They express intended behavior and never certify production authorization, persistence or model execution.","sourceRefs":["source.opening","source.clarification"],"kind":"Authored engineering proposal","artifactPaths":["LANGUAGE.md","docs/ui/DESIGN.md","agent-v1/ui/design-preview/storyboard/proposal-prototype.js"]} |
| source.ecoatm-power | {"name":"Supplied functional prerequisites","summary":"Retain observed power and illumination facts.","contract":"Actual powers-on and display illumination are distinct from a supplier Power Y label. The appearance agent does not repeat these tests.","sourceRefs":["source.ecoatm"],"pdfPages":[4,7,8],"clauseAnchors":["clause.ecoatm.power"],"interpretationStatus":"pending_review"} |
| source.ecoatm-lcd | {"name":"Visible display criteria","summary":"Use illuminated-screen evidence and preserve supplier exceptions.","contract":"LCD source conditions and exceptions remain clause-specific. A dark still photo cannot establish failure to illuminate; Pinky Tool size claims require attributable physical or calibrated evidence.","sourceRefs":["source.ecoatm"],"pdfPages":[5,6,7],"clauseAnchors":["clause.ecoatm.lcd-y","clause.ecoatm.lcd-y-continued","clause.ecoatm.lcd-n"],"interpretationStatus":"pending_review"} |
| source.ecoatm-mechanical | {"name":"Visible housing criteria","summary":"Assess glass, housing, edges, bend, buttons and lens appearance within source scope.","contract":"Preserve distinctions between chips and cracks, acceptable lens cracks, paint delamination and housing separation. SIM-tool insertion and conditional bend exemptions need their specific supported prerequisites.","sourceRefs":["source.ecoatm"],"pdfPages":[8,9],"clauseAnchors":["clause.ecoatm.mechanical-y","clause.ecoatm.mechanical-n"],"interpretationStatus":"pending_review"} |
| external.upstream-agent | {"name":"Upstream diagnostic agent","summary":"Existing owner of hardware collection and functional testing.","contract":"Supply device-linked records, sessions, attributable observations and revision identity. This preview declares a handoff contract and has no live upstream or Phonecheck integration.","sourceRefs":["source.opening","source.upstream-fixture"],"kind":"External actor and source boundary","integrationStatus":"Proposed contract; not connected"} |
| source.cr-01 | {"name":"CR-01 independent review policy","summary":"Authored feedback and the two supplied clarification answers.","contract":"User-confirmed project policy in the authored story. It changes review cardinality, visibility and adjudication authority; it does not change ecoATM criteria, functional tests or batch scope.","sourceRefs":["source.opening","source.design-contract","source.appearance-scope"],"kind":"Authored requirement-change receipt","originalText":"Each phone needs two independent administrator reviews. If their decisions differ, a senior administrator should make the final decision.","selectedRegion":"Prototype / Device detail / Review","answers":{"peerVisibility":"After both submit","seniorIdentity":"A separate Senior Administrator, different from both reviewers and the evidence author"},"artifactPath":"docs/case-studies/galaxy-inspection/storyline/2026-11-28/REQUIREMENT-CHANGE.md","targetManifest":"docs/case-studies/galaxy-inspection/storyline/2026-11-28/target-artifacts.json","historicalAnchor":"Retained r4 preserves Power/LCD/Mechanicals opinion categories; this appearance-only target does not claim new functional tests.","observedSubmission":false} |

## Artifact interpretation

- Human-readable field and record contracts, not executable native AST declarations.
- Expected allowed / denied outcomes are authored acceptance obligations. No actual output or verification pass is recorded here.
- Project policy defines iPhone scope and human approval; ecoATM defines applicable supplier criteria. Engineering defaults do not become supplier rules.
- The attached PDF is a project source. Uploading it does not publish it to shared Knowledge.
- S2 is an authored CR-01 story definition, not a production revision/hash or the historical r4 specification. Conversation owns whether it is pending or locally applied; this definition alone establishes no production adoption. S1 remains immutable for comparison.

Prototype and source limitations remain available in `previewLimitations` in the unchanged JSON.
