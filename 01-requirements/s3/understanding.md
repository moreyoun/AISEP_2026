# S3: current understanding

This reading view follows [S3.json](S3.json). The JSON is the complete structured artifact; its source references and metadata are retained.

## Responsibility and boundaries

**Platform:** Web

**Devices:** iPhones / iOS

**Responsibility:** Receive an upstream diagnostic agent record and continue with per-phone appearance inspection.

**Input boundary:** Hardware collection and functional tests belong to the upstream agent; received observations remain attributable and read-only.

**Output boundary:** A supported human-approved appearance result and immutable approved-report handoff per device, with separately attributed upstream context. Delivery is independent across current batch members; no full diagnostic, full RPG grade or commercial acceptance is implied.

**Review policy:** Two distinct Administrator accounts submit independent current-basis appearance reviews; an eligible third Senior Administrator adjudicates disagreements. A Senior reviewer separately gives explicit human final approval.

**Batch policy:** Deliver each current eligible member independently. Retain unresolved members and derive pending, partially_delivered or delivered from current membership and valid current-basis deliveries.

## Clarified choices

- **photoInput:** Upload saved photos
- **insufficientEvidence:** Ask for another photo; affected findings remain unknown.
- **reportContent:** Appearance findings, the human decision and a separate supplied upstream summary.
- **peerVisibility:** After both distinct Administrator accounts submit on the current basis.
- **seniorIdentity:** A Senior Administrator different from both initial reviewers and every current evidence author.
- **deliveryAuthority:** Senior reviewer
- **deliveryHandoff:** Approved report; retain attributable photo references.

## Requirement structure

| Category | Declarations |
| --- | --- |
| Roles | 4 |
| State and records | 21 |
| Commands | 13 |
| Queries | 10 |
| Invariants | 20 |
| Qualities | 4 |
| Acceptance conditions | 29 |
| Presentation | 6 |

There are 31 scenario definitions and 12 source nodes in addition to the eight semantic categories. Scenarios are described in [scenarios.md](scenarios.md).

## Roles

### Inspector

`role.phone-inspector` — Prepare appearance evidence and request inspection.

The UI alias Inspector maps to the canonical Phone inspector role. Production uses a trusted authenticated identity; selecting a preview role grants no server authority.

**Responsibilities:**

- View supplied phone context
- Upload and replace saved photos
- Request missing evidence
- Start appearance inspection
- Create a batch and associate already registered iPhones within granted access

**Restrictions:**

- Edit supplied functional observations in place
- Submit the Senior reviewer decision
- Give final approval

Sources: `source.design-contract`, `source.cr-02`.

### Senior reviewer

`role.senior-reviewer` — Give explicit final approval and independently deliver an eligible current phone report.

The retained Senior reviewer role owns final approval. It no longer substitutes for either Administrator review. Holding this role does not grant Senior Administrator adjudication authority; a trusted account may separately hold both roles.

**Responsibilities:**

- View current evidence and supplied context
- Request missing evidence
- Inspect the current resolved review basis
- Give explicit human final approval
- Create a current approved-report handoff
- Deliver one eligible phone while other batch members remain pending

**Restrictions:**

- Submit an Administrator review without that role
- Adjudicate without Senior Administrator authority and identity separation
- Approve missing evidence, stale reviews or unresolved conflicts
- Deliver stale reports, missing evidence, unresolved conflicts or unapproved results
- Mark unresolved batch members delivered

Sources: `source.opening`, `source.design-contract`, `source.cr-01`, `source.cr-02`.

### Administrator

`role.administrator` — Two accounts of this one role review each phone independently.

Administrator A and Administrator B are distinct trusted accounts, not distinct role definitions. Each submits one complete phone-level review on the current basis; prior peer opinions cannot influence an unsubmitted current review.

**Responsibilities:**

- Read supplied context and current appearance evidence
- Submit own component decisions and rationale
- Request missing evidence
- See peer opinions only after both current submissions
- Explicitly carry an unchanged own component opinion only through validated exact-basis linkage

**Restrictions:**

- Occupy both review slots with one account
- See peer decisions, notes or aggregate hints before both submit
- Adjudicate or finalize by holding Administrator alone

Sources: `source.cr-01`, `source.cr-02`.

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
| status | enum: awaiting-photos \| awaiting-assessment \| evidence-requested \| ready-for-review \| awaiting-second-review \| awaiting-senior-adjudication \| reviewed \| review-reopened \| approved \| stale | True | False | Derived current workflow status. An unresolved governed correction is review-reopened rather than approved, even before its evidence revision changes. Default: "awaiting-photos" |
| deliveryStatus | derived enum: not-ready \| eligible \| delivered \| stale | True | False | Separate from inspection status and recomputed from current report, explicit approval, evidence and exact delivery basis. |

Related records: `state.upstream-context`, `state.photo-evidence`, `state.review-progress`, `state.batch-member`, `state.delivery-report`, `state.delivery`, `state.review-reopen`.

Sources: `source.opening`, `source.upstream-fixture`, `source.cr-01`, `source.cr-02`.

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
| basis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId | True | False | Exact basis shared with dependent findings, review and approval; candidateId identifies this candidate. |
| findingIds | list of text | True | False | Per-area appearance finding identities. |
| appearanceSummary | text | True | False | Proposed appearance-only summary, not full diagnostic or full RPG grade. |
| status | enum: proposed \| incomplete \| stale | True | False | No candidate state is a final human approval. |
| runReference | real model-run reference or null | True | True | Null for authored sample candidates. Default: null |
| componentBindingIds | list of text | True | False | Exact immutable per-component meaning/source/dependency bindings for this candidate. |

Related records: `state.device`, `state.upstream-context`, `state.photo-evidence`, `state.appearance-finding`, `state.proposal-binding`.

Sources: `source.appearance-scope`, `source.ecoatm-lcd`, `source.ecoatm-mechanical`, `source.cr-02`.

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

Keep each original complete Administrator review immutable on its originating basis. For the exact current phone basis, a reviewer supplies every required component either through a new current review or an explicit validated own-opinion carry from an unchanged component. Preserve distinct original author identities and bytes; no stale bare opinion counts and no carry substitutes for required changed-component review.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| reviewId | text | True | False | Automatically allocated immutable review identity. |
| deviceId | text | True | False | Reviewed iPhone. |
| reviewerId | trusted Administrator identity | True | False | Authenticated account, distinct from the second reviewer. |
| candidateId | text | True | False | Current appearance proposal identity. |
| basis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId | True | False | Full current assessment/evidence/upstream/source basis. |
| decisions | list of record: findingId, area, criterionOutcome, decision accept/revise/unknown, revisedText, evidenceReferences | True | False | One complete decision per required appearance area. Unknown is retained where support is insufficient; revisions need text and attributable evidence. |
| rationale | non-empty text | True | False | Required own rationale; hidden from peers until both current submissions. |
| appearanceOutcome | non-empty text | True | False | Appearance-only summary; never a functional-test or complete RPG conclusion. |
| submissionState | enum: submitted \| stale | True | False | A draft is not a complete submitted review. |
| submittedAt | timestamp text | True | False | Actual complete submission time. |
| current | bool | True | False | Derived freshness; stale submissions never count toward two. |
| authorityEvidence | record: actorId, decisionRole, deviceAccessReference, authorizationTime | True | False | Retained trusted authority evidence for this original decision; historical role evidence never grants current operation access. |
| componentBindingIds | list of text | True | False | Exact component proposal bindings consumed when the original opinion was submitted. |

Related records: `state.device`, `state.appearance-candidate`, `state.appearance-finding`, `state.photo-evidence`, `state.upstream-context`, `state.review-progress`, `state.proposal-binding`, `state.opinion-carry`.

Sources: `source.opening`, `source.design-contract`, `source.cr-01`, `source.cr-02`.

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
| basis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId | True | False | Exact supported current basis. |
| current | bool | True | False | Derived validity for current phone inputs. |
| authorityEvidence | record: actorId, decisionRole, deviceAccessReference, authorizationTime | True | False | Retained trusted authority evidence for this original decision; historical role evidence never grants current operation access. |
| validatedCarryIds | list of text | True | False | Exact explicit validated component links participating in the approved complete current review set, empty if all opinions were freshly submitted. |

Related records: `state.device`, `state.review-decision`, `state.appearance-candidate`, `state.photo-evidence`, `state.upstream-context`, `state.review-progress`, `state.adjudication`, `state.opinion-carry`, `state.proposal-binding`.

Sources: `source.opening`, `source.design-contract`, `source.cr-01`, `source.cr-02`.

### Final appearance result

`state.appearance-report` — Human-approved appearance section and separate supplied upstream summary.

Human-approved per-phone appearance result retains two distinct complete effective current review accounts, any explicit validated component carry links, required current adjudications and separate explicit human approval. Supplied upstream facts remain separate and full RPG remains unavailable. An explicit createReport operation freezes this result into an immutable handoff; final approval alone is not report delivery.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| resultId | text | True | False | Automatically allocated per-phone result identity. |
| deviceId | text | True | False | Phone identity. |
| appearanceFindings | list of reviewed supported appearance findings | True | False | Area decisions with evidence and criterion references. |
| humanDecision | record: reviewIds, adjudicationIds, approvalId, approvedBy, summary, rationale, time | True | False | Two reviews, any required third-person adjudications and separate explicit human approval. |
| upstreamSummary | read-only supplied hardware/functional records | True | False | Separately labeled upstream facts with origin, units, unknown and synthetic markers. |
| basis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId | True | False | Current result basis. |
| current | bool | True | False | False after relevant input changes; history remains retained. |
| fullRpgGrade | null | True | True | Unavailable in the appearance-only scope. Default: null |

Related records: `state.device`, `state.appearance-finding`, `state.review-decision`, `state.final-approval`, `state.upstream-context`, `state.adjudication`, `state.proposal-binding`, `state.opinion-carry`, `state.delivery-report`.

Sources: `source.clarification`, `source.appearance-scope`, `source.cr-01`, `source.cr-02`.

### Per-phone evidence and decision history

`state.audit-history` — Retain attributable versions and operation outcomes.

Append attributable intake, evidence, reviews, validated component carries, adjudications, final approvals, report creation and per-device delivery without overwriting immutable history. Preserve original source/basis and enforce peer-opinion isolation across indirect history, batch and report reads.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| eventId | text | True | False | Automatically allocated immutable event identity. |
| deviceId | text | True | False | Affected phone. |
| operation | declared command identity | True | False | Semantic operation that produced the event. |
| actorId | trusted actor identity | True | False | Actual actor or integration identity. |
| occurredAt | timestamp text | True | False | Actual operation time. |
| objectReferences | list of text | True | False | Affected persistent record identities. |
| priorBasis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId or null | True | True | Retained prior basis when a relevant input changes. |
| currentBasis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId | True | False | Resulting basis; candidateId is null before an assessment exists. |
| effectSummary | text | True | False | Attributable change description; not hidden reasoning or a fabricated execution receipt. |

Related records: `state.device`, `state.upstream-context`, `state.photo-evidence`, `state.review-decision`, `state.final-approval`, `state.appearance-report`, `state.adjudication`, `state.review-progress`, `state.batch`, `state.batch-member`, `state.proposal-binding`, `state.opinion-carry`, `state.evidence-invalidation`, `state.delivery-report`, `state.delivery`, `state.review-reopen`.

Sources: `source.design-contract`, `source.appearance-scope`, `source.cr-01`, `source.cr-02`.

### Current independent-review progress

`state.review-progress` — Derived current submissions, comparison and unresolved component conflicts.

Derive two complete distinct-account effective reviews on the exact current phone basis. Every required component must be a current submitted own opinion or a validated explicit carry from the same original author. Incomplete accounts do not unlock peer disclosure. Preserve the required current conflict comparison and eligible third-person adjudication before separate explicit approval.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| deviceId | text | True | False | Reviewed iPhone. |
| basis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId | True | False | Exact current basis shared by the two counted reviews. |
| requiredSubmissions | integer | True | False | Two complete distinct-account submissions. Default: 2 |
| currentReviewIds | list of text | True | False | Original records participating in complete effective current review slots; a historical ID alone never counts without its validated component carry link. |
| reviewerStates | list of record: reviewerId, submitted/pending | True | False | Progress only; never decisions, notes or aggregate hints. |
| status | enum: awaiting-reviews \| awaiting-second-review \| awaiting-senior-adjudication \| awaiting-evidence \| resolved \| stale | True | False | Resolved means review resolution only; explicit final human approval still follows. Required unknown evidence leaves awaiting-evidence. |
| conflicts | list of record: conflictId, findingId, firstReviewId, secondReviewId, firstDecision, secondDecision | True | False | Only current conflicting components, disclosed after both complete current submissions. |
| adjudicationIds | list of text | True | False | Current grounded resolutions, one for each current conflict; no stale record establishes eligibility. |
| peerDisclosureAllowed | derived bool | True | False | True exactly when two distinct complete effective current Administrator review sets exist; query projections enforce this gate. |
| effectiveReviewSlots | list of record: reviewerId, currentReviewIds, componentBindingIds, validatedCarryIds, complete | True | False | Exactly two distinct Administrator accounts, each complete over all required current components. |

Related records: `state.device`, `state.review-decision`, `state.appearance-candidate`, `state.adjudication`, `state.proposal-binding`, `state.opinion-carry`, `state.evidence-invalidation`.

Sources: `source.cr-01`, `source.cr-02`.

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
| basis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId | True | False | Exact current assessment/evidence/upstream/source basis. |
| adjudicatedAt | timestamp text | True | False | Actual adjudication submission time. |
| status | enum: resolved \| awaiting-evidence \| stale | True | False | Awaiting-evidence leaves affected findings unknown and blocks final approval. |
| current | bool | True | False | False after a relevant basis or conflict change. |
| authorityEvidence | record: actorId, decisionRole, deviceAccessReference, authorizationTime | True | False | Retained trusted authority evidence for this original decision; historical role evidence never grants current operation access. |

Related records: `state.device`, `state.review-decision`, `state.review-progress`, `state.appearance-candidate`, `state.appearance-finding`, `state.photo-evidence`, `state.upstream-context`.

Sources: `source.cr-01`, `source.cr-02`.

### Inspection batch

`state.batch` — Identified collection whose progress derives from current member eligibility.

A batch groups already registered iPhones; it does not merge phone evidence, review or approval. Preserve unresolved members. Batch status is derived and is not a user-entered all-or-nothing completion flag.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| batchId | text | True | False | Automatically allocated stable batch identity. |
| label | non-empty text | True | False | Human-readable batch label. |
| createdBy | trusted actor identity | True | False | Authenticated authorized batch creator. |
| createdAt | timestamp text | True | False | Actual creation time. |
| status | derived enum: pending \| partially_delivered \| delivered | True | False | Computed over current members and valid current-basis deliveries; an empty batch remains pending. |

Related records: `state.batch-member`, `state.device`, `state.delivery`.

Sources: `source.cr-02`.

### Current batch membership

`state.batch-member` — Explicit, attributable association between one batch and one registered device.

Use exact batch/device identities and current membership. Reject duplicate active membership in the same batch. Any future membership correction is governed and cannot rewrite historical delivery/report attribution.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| membershipId | text | True | False | Automatically allocated association identity. |
| batchId | text | True | False | Existing accessible batch. |
| deviceId | text | True | False | Existing registered iPhone. |
| addedBy | trusted actor identity | True | False | Authenticated creator with batch and phone access. |
| addedAt | timestamp text | True | False | Actual association time. |
| active | bool | True | False | Current membership indicator; no removal operation is declared in this target. Default: true |

Related records: `state.batch`, `state.device`.

Sources: `source.cr-02`.

### Immutable approved appearance report

`state.delivery-report` — Frozen per-device handoff of supported appearance results and attributable references.

Append a content-addressed immutable snapshot after explicit current human approval. Keep appearance findings and supplied upstream context separate. Photo references retain device, acquisition session, author and evidence/source basis; packaging original photo files is not required. Current eligibility is a derived query property and never a mutation of this historical report. The immutable appearance summary is a deterministic reading of the final approved resolved component findings; original independent aggregate opinions remain historical review content and cannot silently replace that outcome.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| reportId | text | True | False | Automatically allocated immutable report identity. |
| deviceId | text | True | False | Exactly one registered iPhone. |
| resultId | text | True | False | Current human-approved appearance result copied into this snapshot. |
| createdBy | trusted actor identity | True | False | Authenticated report author; does not replace the human approver. |
| createdAt | timestamp text | True | False | Actual report snapshot time. |
| basis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId | True | False | Exact device/session/upstream/evidence/source/candidate basis at report creation. |
| approvalId | text | True | False | Separate explicit human final approval on this exact basis. |
| reviewReferences | list of record: reviewerId, reviewIds, componentBindingIds, validatedCarryIds | True | False | Two distinct complete effective current review accounts, preserving original records and any explicit carries. |
| adjudicationIds | list of text | True | False | Every required current grounded conflict resolution, empty on agreement. |
| appearanceFindings | list of immutable reviewed appearance records | True | False | Supported appearance observations/outcomes with applicable source clauses; never a complete RPG grade. |
| upstreamSummary | immutable read-only supplied hardware/functional records | True | False | Separate original values, named tests, units, provenance, synthetic and unknown markers; no vendor cosmetic opinion. |
| evidenceReferences | list of record: photoId, deviceId, acquisitionSessionId, authorId, evidenceHash, sourceClauses | True | False | Attributable references to exact consumed evidence; no mandatory photo-file package. |
| contentHash | sha256 text | True | False | Digest of the immutable report content and its exact consumed basis. |
| fullRpgGrade | null | True | True | Appearance-only scope does not produce an overall RPG grade. Default: null |
| appearanceSummary | non-empty text | True | False | Deterministic readable summary of the final human-approved resolved component findings. Neither the initial fixture summary nor either conflicting reviewer aggregate is authoritative. |

Related records: `state.device`, `state.appearance-report`, `state.appearance-finding`, `state.review-decision`, `state.adjudication`, `state.final-approval`, `state.photo-evidence`, `state.upstream-context`, `state.proposal-binding`, `state.opinion-carry`.

Sources: `source.cr-02`.

### Per-device delivery receipt

`state.delivery` — Immutable attributable handoff of one exact current eligible report.

A delivery records one device, current batch membership, exact immutable report and basis, and the authorized human delivery action. It never completes other devices. Historical delivery remains immutable after a basis change but cannot establish current delivery eligibility or batch completion.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| deliveryId | text | True | False | Automatically allocated immutable delivery identity. |
| deviceId | text | True | False | Delivered iPhone. |
| batchId | text | True | False | Batch containing the phone at delivery. |
| membershipId | text | True | False | Exact current membership when delivered. |
| reportId | text | True | False | Exact immutable report handed off. |
| reportHash | sha256 text | True | False | Digest matching the named report, not the latest report inferred later. |
| basis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId | True | False | Exact basis rechecked atomically at delivery. |
| deliveredBy | trusted Senior reviewer identity | True | False | Authenticated delivery authority from the fixed authored clarification answer. |
| deliveredAt | timestamp text | True | False | Actual successful handoff time. |
| handoff | enum: approved-report | True | False | Report handoff only; references retain attributable photos. Default: "approved-report" |

Related records: `state.device`, `state.batch`, `state.batch-member`, `state.delivery-report`, `state.final-approval`.

Sources: `source.cr-02`.

### Component proposal basis binding

`state.proposal-binding` — Exact consumed evidence, semantics and source basis for one component proposal.

Bind one appearance component to its immutable proposal meaning, pinned criterion/source identity and consumed evidence dependencies. Whole-phone revision equality alone neither proves unchanged component meaning nor authorizes opinion reuse.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| bindingId | text | True | False | Automatically allocated immutable component binding identity. |
| deviceId | text | True | False | Bound iPhone. |
| component | appearance-area key | True | False | Exact required appearance component, such as screen appearance or frame/housing. |
| candidateId | text | True | False | Owning proposal identity. |
| basis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId | True | False | Full originating candidate basis. |
| semanticHash | sha256 text | True | False | Digest of the exact component observation, outcome, dependencies and relevant meaning. |
| sourceHash | sha256 text | True | False | Pinned standard/clauses and interpretation identity consumed by this component. |
| consumedEvidence | list of record: evidenceId, evidenceHash, dependency | True | False | Exact consumed photo/upstream dependencies; unrelated device/component records are excluded. |
| createdAt | timestamp text | True | False | Actual binding time. |

Related records: `state.device`, `state.appearance-candidate`, `state.appearance-finding`, `state.photo-evidence`, `state.upstream-context`.

Sources: `source.cr-02`.

### Validated own component opinion carry

`state.opinion-carry` — Explicit link from an unchanged original component opinion to a target basis.

Preserve original opinion bytes, original reviewer and historical consumed basis. The same Administrator explicitly validates one own component against an exact current binding with identical semantics, source and consumed evidence. A carry is not a new anonymous vote, automatic phone-level reuse, approval or senior adjudication.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| carryId | text | True | False | Automatically allocated immutable carry identity. |
| deviceId | text | True | False | Same iPhone as the original review and both bindings. |
| component | appearance-area key | True | False | Same required appearance component on both sides. |
| sourceReviewId | text | True | False | Existing immutable own submitted review containing the original opinion. |
| reviewerId | trusted Administrator identity | True | False | Original opinion author, preserved and equal to authenticated validator. |
| originalOpinionHash | sha256 text | True | False | Exact original component decision/rationale bytes, unchanged. |
| sourceBindingId | text | True | False | Exact originally consumed historical component binding. |
| targetBindingId | text | True | False | Exact current component binding with validated equal semantics/source/dependencies. |
| sourceBasis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId | True | False | Exact consumed historical review basis; never rewritten to current. |
| targetBasis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId | True | False | Exact current phone basis to which this explicit link applies. |
| validatedBy | trusted Administrator identity | True | False | Authenticated original reviewer explicitly validating own unchanged opinion. |
| validatedAt | timestamp text | True | False | Actual validation time. |
| rationale | non-empty text | True | False | Why this exact component remains unchanged; text alone does not substitute for equality checks. |

Related records: `state.device`, `state.review-decision`, `state.proposal-binding`, `state.review-progress`.

Sources: `source.cr-02`.

### Selective basis invalidation receipt

`state.evidence-invalidation` — Append affected dependencies when one phone evidence or source basis changes.

Record exactly the changed device/component dependencies and invalidate their current claims. Preserve original evidence, opinion, adjudication, approval, report and delivery bytes as history. Retain unaffected components and other phones; any reuse on a new whole-phone basis still requires an explicit validated carry.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| invalidationId | text | True | False | Automatically allocated immutable invalidation receipt. |
| deviceId | text | True | False | Only the selected changed phone. |
| previousBasis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId | True | False | Former exact basis. |
| currentBasis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId | True | False | Replacement exact basis. |
| changedDependencies | list of record: dependencyId, oldHash, newHash | True | False | Changed consumed evidence/upstream/source/proposal dependencies. |
| affectedComponents | list of appearance-area keys | True | False | Only components consuming a changed dependency. |
| staleClaimReferences | list of record: kind, id, reason | True | False | Dependent proposal/review/adjudication/approval/report/delivery current eligibility, without editing immutable historical content. |
| retainedComponents | list of appearance-area keys | True | False | Unchanged component observations retained; opinions do not silently become current. |
| recordedAt | timestamp text | True | False | Actual invalidation time. |

Related records: `state.device`, `state.proposal-binding`, `state.appearance-finding`, `state.review-decision`, `state.adjudication`, `state.final-approval`, `state.delivery-report`, `state.delivery`, `state.opinion-carry`.

Sources: `source.cr-02`.

### Governed review correction

`state.review-reopen` — Attributable reopening of a previously approved phone for correction.

Retain the original approval, report and delivery bytes as immutable history. An active reopen suspends current approval/report/delivery eligibility until attributable correction, reassessment, complete current reviews and a new explicit final approval.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| reopenId | text | True | False | Automatically generated immutable correction identity. |
| deviceId | text | True | False | The one approved phone being corrected. |
| fromBasis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId | True | False | Exact previously approved source/evidence/candidate basis. |
| actorId | trusted Senior reviewer identity | True | False | Account explicitly authorizing this correction. |
| reason | non-empty text | True | False | Human reason for reopening this approved result. |
| priorApprovalId | text | True | False | Retained immutable prior human approval. |
| openedAt | timestamp text | True | False | Actual attributable reopen time. |
| status | derived enum: awaiting-correction \| awaiting-assessment \| completed | True | False | Derived from the correction history and new approval; do not rewrite the original reopen event. |

Related records: `state.device`, `state.final-approval`, `state.review-decision`, `state.delivery-report`, `state.delivery`, `state.audit-history`.

Sources: `source.cr-02`.

## Commands

### Receive upstream results

`command.receive-upstream` — Accept an attributable record from the existing diagnostic agent.

Validate phone identity, session, typed observations and provenance; preserve the original source and prior revisions. A revised relevant prerequisite makes dependent judgments stale.

**Actors:** `external.upstream-agent`.

**Reads:** `state.device`, `state.upstream-context`, `state.supplied-observation`, `state.appearance-finding`, `state.review-progress`, `state.adjudication`, `state.proposal-binding`, `state.opinion-carry`, `state.delivery-report`, `state.delivery`, `state.review-reopen`.

**Writes:** `state.device`, `state.upstream-context`, `state.supplied-observation`, `state.appearance-candidate`, `state.appearance-finding`, `state.review-decision`, `state.final-approval`, `state.appearance-report`, `state.audit-history`, `state.review-progress`, `state.adjudication`, `state.proposal-binding`, `state.evidence-invalidation`.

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
- When a consumed dependency actually changes, append a selective invalidation receipt for only dependent claims of this phone. Preserve unaffected component observations and every other phone. No automatic opinion carry is permitted; changed-component opinions require fresh review and unchanged own opinions require explicit validated carry links before counting on the new phone basis.
- Recompute current approval/report/delivery eligibility and batch progress without mutating immutable report or delivery history. A request alone is not replacement evidence, and an optional evidence request without a basis change does not invalidate anything.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "The trusted integration identity is not authorized to supply this phone record."}
- {"code": "UPSTREAM_IDENTITY_MISMATCH", "when": "Record, session and phone do not identify the same device."}
- {"code": "UPSTREAM_CONTRACT_INVALID", "when": "Required identity, value state, provenance or explicit typed meaning is absent."}
- {"code": "UPSTREAM_REVISION_CONFLICT", "when": "The same device/record/revision carries different payload bytes or hash; reject without overwriting the retained source."}
- {"code": "STALE_UPSTREAM_REVISION", "when": "The correction does not replace the expected current record."}
- {"code": "GOVERNED_REOPEN_REQUIRED", "when": "A relevant new revision would replace an approved basis without a governed reopen."}

Sources: `external.upstream-agent`, `source.upstream-fixture`, `source.design-contract`, `source.cr-01`, `source.cr-02`.

### Upload saved photos

`command.upload-photos` — Attach or replace an original image for the selected phone.

Accept actual supported image bytes, keep source/author/revision and invalidate dependent judgments. Uploading a file does not execute appearance analysis or create an inspection finding.

**Actors:** `role.phone-inspector`.

**Reads:** `state.device`, `state.photo-evidence`, `state.appearance-finding`, `state.evidence-gaps`, `state.review-progress`, `state.adjudication`, `state.proposal-binding`, `state.opinion-carry`, `state.delivery-report`, `state.delivery`, `state.review-reopen`.

**Writes:** `state.device`, `state.photo-evidence`, `state.evidence-gaps`, `state.appearance-candidate`, `state.appearance-finding`, `state.review-decision`, `state.final-approval`, `state.appearance-report`, `state.audit-history`, `state.review-progress`, `state.adjudication`, `state.proposal-binding`, `state.evidence-invalidation`.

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
- When a consumed dependency actually changes, append a selective invalidation receipt for only dependent claims of this phone. Preserve unaffected component observations and every other phone. No automatic opinion carry is permitted; changed-component opinions require fresh review and unchanged own opinions require explicit validated carry links before counting on the new phone basis.
- Recompute current approval/report/delivery eligibility and batch progress without mutating immutable report or delivery history. A request alone is not replacement evidence, and an optional evidence request without a basis change does not invalidate anything.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "The trusted actor is not an authorized Inspector."}
- {"code": "PHOTO_INVALID", "when": "The file is unsupported, undecodable or violates the declared upload limit."}
- {"code": "STALE_EVIDENCE_REVISION", "when": "The photo would overwrite a newer evidence basis."}
- {"code": "GOVERNED_REOPEN_REQUIRED", "when": "A relevant replacement would change an approved phone basis without a governed reopen."}

Sources: `source.clarification`, `source.design-contract`, `source.cr-01`, `source.cr-02`.

### Inspect appearance

`command.inspect-appearance` — Propose per-area observations from current phone photos and relevant context.

Use source-backed visual criteria and attributable prerequisites. Preserve unknown findings and evidence gaps; do not generate functional observations, unsupported measurements or final human approval.

**Actors:** `role.phone-inspector`.

**Reads:** `state.device`, `state.upstream-context`, `state.supplied-observation`, `state.photo-evidence`, `state.appearance-candidate`, `state.review-decision`, `state.final-approval`, `source.ecoatm-lcd`, `source.ecoatm-mechanical`, `source.ecoatm-power`, `state.review-progress`, `state.adjudication`, `state.proposal-binding`, `state.opinion-carry`, `state.delivery-report`, `state.delivery`, `state.review-reopen`.

**Writes:** `state.device`, `state.appearance-candidate`, `state.appearance-finding`, `state.evidence-gaps`, `state.review-decision`, `state.final-approval`, `state.appearance-report`, `state.audit-history`, `state.review-progress`, `state.adjudication`, `state.proposal-binding`, `state.evidence-invalidation`.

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
    "type": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId",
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
- When a consumed dependency actually changes, append a selective invalidation receipt for only dependent claims of this phone. Preserve unaffected component observations and every other phone. No automatic opinion carry is permitted; changed-component opinions require fresh review and unchanged own opinions require explicit validated carry links before counting on the new phone basis.
- Recompute current approval/report/delivery eligibility and batch progress without mutating immutable report or delivery history. A request alone is not replacement evidence, and an optional evidence request without a basis change does not invalidate anything.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "The trusted actor is not authorized to inspect this phone."}
- {"code": "PHOTO_EVIDENCE_REQUIRED", "when": "No actual phone image supports the requested inspection."}
- {"code": "STALE_BASIS", "when": "The requested phone basis changed before the proposal can be recorded."}
- {"code": "GOVERNED_REOPEN_REQUIRED", "when": "The operation would replace an approved candidate without a governed reopen."}

Sources: `source.appearance-scope`, `source.ecoatm-lcd`, `source.ecoatm-mechanical`, `source.cr-01`, `source.cr-02`.

### Ask for another photo

`command.request-photo` — Record a targeted evidence request.

A request has no photo bytes and cannot resolve a finding. Keep affected findings unknown; unrelated supported findings remain available.

**Actors:** `role.phone-inspector`, `role.senior-reviewer`, `role.administrator`, `role.senior-administrator`.

**Reads:** `state.device`, `state.evidence-gaps`, `state.appearance-candidate`, `state.appearance-finding`, `state.final-approval`, `state.review-progress`, `state.adjudication`, `state.proposal-binding`, `state.opinion-carry`, `state.delivery-report`, `state.delivery`, `state.review-reopen`.

**Writes:** `state.device`, `state.evidence-gaps`, `state.appearance-candidate`, `state.appearance-finding`, `state.review-decision`, `state.final-approval`, `state.appearance-report`, `state.audit-history`, `state.review-progress`, `state.adjudication`, `state.proposal-binding`, `state.evidence-invalidation`.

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
- When a consumed dependency actually changes, append a selective invalidation receipt for only dependent claims of this phone. Preserve unaffected component observations and every other phone. No automatic opinion carry is permitted; changed-component opinions require fresh review and unchanged own opinions require explicit validated carry links before counting on the new phone basis.
- Recompute current approval/report/delivery eligibility and batch progress without mutating immutable report or delivery history. A request alone is not replacement evidence, and an optional evidence request without a basis change does not invalidate anything.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "The trusted actor cannot request evidence."}
- {"code": "EVIDENCE_REQUEST_INVALID", "when": "The requested view or affected phone context is missing."}
- {"code": "GOVERNED_REOPEN_REQUIRED", "when": "The request rejects support for an approved basis without a governed reopen."}

Sources: `source.clarification`, `source.design-contract`, `source.cr-01`, `source.cr-02`.

### Submit independent review

`command.review-candidate` — Append one complete Administrator review on the current phone basis.

Each of two distinct Administrator accounts supplies one complete effective review over the exact current required appearance components. Use fresh current opinions for changed components; only an explicit own-opinion carry with validated exact semantic/source/evidence equality may cover unchanged components. No stale bare submission fills a slot, and first-account completion remains pending. Neither agreement nor carry performs human final approval.

**Actors:** `role.administrator`.

**Reads:** `state.device`, `state.appearance-candidate`, `state.appearance-finding`, `state.photo-evidence`, `state.upstream-context`, `state.evidence-gaps`, `state.review-decision`, `state.review-progress`, `state.final-approval`, `source.ecoatm`, `state.proposal-binding`, `state.opinion-carry`, `state.review-reopen`.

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
    "type": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId",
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
  },
  "validatedCarryIds": {
    "type": "list of text",
    "required": true,
    "nullable": false,
    "description": "Existing exact own unchanged-component carry links; empty for a fully fresh current review.",
    "default": []
  }
}
```

**Preconditions**

- Trusted account holds Administrator and phone access.
- The selected candidate, phone and full expected basis are current.
- This account has no counted current submission; at most two distinct Administrator accounts can occupy the current review slots.
- Every required appearance area has an own decision; revise needs text/evidence and unknown retains its missing-evidence reason. Rationale and appearance summary are non-empty.
- Any changed approved result first requires governed reopen; no in-place replacement can bypass approval history.
- Any supplied carry is validated, authored by this reviewer and exact for the current required component; all changed components receive fresh decisions.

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

Sources: `source.opening`, `source.design-contract`, `source.cr-01`, `source.cr-02`.

### Give human final approval

`command.final-approve` — Explicitly approve after complete independent review and conflict resolution.

The retained Senior reviewer role explicitly approves the current supported appearance result. Require both distinct Administrator submissions and any eligible third-person adjudication. A matching pair or a senior adjudication never automatically performs this human action.

**Actors:** `role.senior-reviewer`.

**Reads:** `state.device`, `state.appearance-candidate`, `state.appearance-finding`, `state.review-decision`, `state.photo-evidence`, `state.evidence-gaps`, `state.upstream-context`, `source.ecoatm`, `state.review-progress`, `state.adjudication`, `state.proposal-binding`, `state.opinion-carry`, `state.review-reopen`.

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
    "type": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId",
    "required": true,
    "nullable": false,
    "description": "Exact supported basis explicitly approved by this human."
  },
  "validatedCarryIds": {
    "type": "list of text",
    "required": true,
    "nullable": false,
    "description": "Exact validated unchanged-component links included in the complete current review set, or empty.",
    "default": []
  }
}
```

**Preconditions**

- Trusted account holds the retained Senior reviewer role and phone access.
- Exactly two distinct Administrator accounts have complete submissions on the exact current basis.
- Every current conflict has a grounded current adjudication by an eligible Senior Administrator different from both reviewers and all evidence authors.
- Every required appearance finding and applicable physical/functional prerequisite is supported; no required gap or source contradiction remains.
- The action is an explicit human approval of the named current review/adjudication set.
- Any effective carried component preserves the original reviewer/opinion and has exact validated target semantic/source/evidence linkage; changed components were freshly reviewed.
- An active correction has actual attributable corrected evidence and a new current assessment, complete review and any adjudication before this new explicit approval; close the correction only as an attributable resolution event.

**Effects**

- Append a separate explicit human approval and current per-phone appearance result atomically.
- Record both current independent review identities, any required current adjudications, the Senior reviewer approver, exact basis and actual approval time.
- Keep supplied hardware/functional context separately attributed; full RPG remains unavailable.
- Retain original records and never retroactively approve replacement evidence or stale adjudications.
- Final approval remains separate from explicit immutable report creation and per-device delivery.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "The actor is not an authenticated Senior reviewer."}
- {"code": "REVIEW_REQUIRED", "when": "No complete current review has been saved."}
- {"code": "EVIDENCE_UNRESOLVED", "when": "Required findings or prerequisites remain unsupported."}
- {"code": "STALE_BASIS", "when": "A relevant input changed after review."}
- {"code": "ALREADY_APPROVED", "when": "The same approval is submitted again; no duplicate final record may be appended."}
- {"code": "SECOND_REVIEW_REQUIRED", "when": "Only one distinct Administrator has a complete current submission."}
- {"code": "ADJUDICATION_REQUIRED", "when": "A current component disagreement is unresolved."}

Sources: `source.opening`, `source.clarification`, `source.design-contract`, `source.cr-01`, `source.cr-02`.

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
    "type": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId",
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

Sources: `source.cr-01`, `source.cr-02`.

### Create batch

`command.create-batch` — Create an identified batch without completing or altering any phone.

A trusted Phone inspector creates the collection. Identifiers are generated by the service; creating a label does not import evidence, grant access or declare completion.

**Actors:** `role.phone-inspector`.

**Reads:** `state.batch`.

**Writes:** `state.batch`, `state.audit-history`.

**Input contract**

```json
{
  "label": {
    "type": "non-empty text",
    "required": true,
    "nullable": false,
    "description": "Human-readable batch label."
  }
}
```

**Preconditions**

- Trusted account holds Phone inspector and batch-intake authority.
- The label is non-empty and the allocated batch identity is unique.

**Effects**

- Append a new batch and attributable audit record atomically.
- An empty batch has zero delivered members and status pending.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "Trusted batch-intake authority is absent."}
- {"code": "INVALID_BATCH", "when": "Label or allocated identity is invalid."}

Sources: `source.cr-02`.

### Add phone to batch

`command.add-batch-member` — Associate one already registered accessible iPhone.

Explicit batch membership groups phones while preserving their own inputs, findings, review and approval. The operation cannot silently create a phone or carry an existing delivery to a different report basis.

**Actors:** `role.phone-inspector`.

**Reads:** `state.batch`, `state.batch-member`, `state.device`.

**Writes:** `state.batch-member`, `state.audit-history`.

**Input contract**

```json
{
  "batchId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Explicit identified batch; never inferred from an unrelated selected row."
  },
  "deviceId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Explicit selected iPhone identity."
  }
}
```

**Preconditions**

- Trusted Phone inspector has batch-intake authority and access to both the existing batch and existing registered iPhone.
- No duplicate active membership exists for this exact batch/device pair.

**Effects**

- Append attributable membership atomically; preserve every phone evidence and review record.
- Recompute current batch aggregation; adding an unresolved member cannot leave a previously fully delivered batch marked complete.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "Batch-intake authority or access is absent."}
- {"code": "NOT_FOUND", "when": "The accessible registered batch or iPhone does not exist."}
- {"code": "DUPLICATE_MEMBER", "when": "The batch/device pair already has active membership."}

Sources: `source.cr-02`.

### Create approved report

`command.create-report` — Freeze one current human-approved appearance result into an immutable handoff.

Report creation is explicit and separate from approval and delivery. Recheck the exact current result, two complete effective review accounts, required adjudications, source-consistent evidence and human approval. Never expose an old peer opinion by generating a historical report before the current disclosure gate.

**Actors:** `role.senior-reviewer`.

**Reads:** `state.device`, `state.appearance-report`, `state.appearance-finding`, `state.review-decision`, `state.review-progress`, `state.adjudication`, `state.final-approval`, `state.photo-evidence`, `state.upstream-context`, `state.proposal-binding`, `state.opinion-carry`, `state.delivery-report`, `source.ecoatm`, `state.review-reopen`.

**Writes:** `state.delivery-report`, `state.audit-history`.

**Input contract**

```json
{
  "deviceId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Explicit selected iPhone identity."
  },
  "resultId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Exact current human-approved appearance result."
  },
  "expectedBasis": {
    "type": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId",
    "required": true,
    "nullable": false,
    "description": "Exact basis expected by the author; checked again atomically."
  }
}
```

**Preconditions**

- Trusted Senior reviewer has phone/report access. This report-creation authority is an authored AI-decided implementation default.
- The named result and its explicit Senior reviewer approval are current on the exact expected basis.
- Two distinct complete effective current review accounts exist; every current conflict has eligible grounded adjudication and no required evidence gap remains.
- Evidence references and supplied upstream facts preserve attribution, source clauses, unknown and synthetic markers.
- No unresolved governed correction suspends current approval/report/delivery eligibility.

**Effects**

- Append an immutable content-addressed report with findings, separate upstream summary, original review/carry/adjudication/approval references and attributable photo references.
- Preserve historical reports without rewriting their content; deriving freshness never edits them.
- Do not deliver a phone, package photo files automatically or produce a complete RPG grade.
- Derive the report appearance summary from the final human-approved resolved component findings, not from the original fixture or either conflicting reviewer summary. Preserve each original reviewer summary separately as its historical opinion.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "Trusted report authority or phone access is absent."}
- {"code": "STALE_BASIS", "when": "Expected source/evidence/candidate/result basis is no longer current."}
- {"code": "FINAL_APPROVAL_REQUIRED", "when": "Separate explicit current human approval is absent."}
- {"code": "REVIEW_INCOMPLETE", "when": "Two complete effective current accounts or required adjudication is absent."}
- {"code": "EVIDENCE_UNRESOLVED", "when": "Required evidence, source support or upstream prerequisite remains unresolved."}

Sources: `source.cr-02`.

### Deliver eligible phone

`command.deliver-phone` — Hand off one exact current report while other members may remain pending.

Only the fixed authored Senior reviewer authority may deliver. Recheck current membership, report hash/basis, complete independent reviews, required grounded adjudications, source-consistent evidence and explicit current human approval atomically. Never grant delivery based on another member, stale report or a prior delivery receipt.

**Actors:** `role.senior-reviewer`.

**Reads:** `state.device`, `state.batch`, `state.batch-member`, `state.delivery-report`, `state.delivery`, `state.review-progress`, `state.review-decision`, `state.adjudication`, `state.final-approval`, `state.evidence-gaps`, `state.proposal-binding`, `state.opinion-carry`, `state.photo-evidence`, `state.upstream-context`, `source.ecoatm`, `state.review-reopen`.

**Writes:** `state.delivery`, `state.audit-history`.

**Input contract**

```json
{
  "batchId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Explicit identified batch; never inferred from an unrelated selected row."
  },
  "deviceId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Explicit selected iPhone identity."
  },
  "membershipId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Exact active membership."
  },
  "reportId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Exact immutable approved report."
  },
  "reportHash": {
    "type": "sha256 text",
    "required": true,
    "nullable": false,
    "description": "Expected immutable report content digest."
  },
  "expectedBasis": {
    "type": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId",
    "required": true,
    "nullable": false,
    "description": "Exact current phone basis expected at handoff."
  }
}
```

**Preconditions**

- Trusted account holds Senior reviewer and access to the phone, batch and report.
- The exact active membership associates this phone with the named batch.
- The named immutable report/hash is the current eligible report and matches expectedBasis.
- Two complete distinct effective review accounts, every required eligible adjudication, supported evidence and separate explicit current human approval remain valid.
- No successful current delivery already exists for this exact device/report/basis. Other members need not be eligible.
- No unresolved governed correction suspends current approval/report/delivery eligibility.

**Effects**

- Append one immutable attributable per-device approved-report delivery receipt and audit event atomically.
- Leave every other member and their unresolved evidence/review/adjudication unchanged.
- Recompute batch progress: none delivered is pending, some delivered with unresolved members is partially_delivered, and only all current members delivered is delivered.
- Retain prior reports and receipts as history after any later basis change; they never establish current eligibility.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "Actor lacks trusted Senior reviewer authority or required access."}
- {"code": "MEMBERSHIP_REQUIRED", "when": "The named batch/device association is not current."}
- {"code": "REPORT_NOT_CURRENT", "when": "Report identity/hash or current eligibility does not match."}
- {"code": "STALE_BASIS", "when": "The expected report/evidence/source/current phone basis changed."}
- {"code": "FINAL_APPROVAL_REQUIRED", "when": "Explicit human final approval is absent or stale."}
- {"code": "REVIEW_INCOMPLETE", "when": "Required independent reviews or current conflict resolutions are incomplete."}
- {"code": "EVIDENCE_UNRESOLVED", "when": "Required evidence/support remains unresolved."}
- {"code": "ALREADY_DELIVERED", "when": "The exact current eligible phone/report already has a successful delivery; reject duplicate receipt creation."}

Sources: `source.cr-02`.

### Carry unchanged own component opinion

`command.carry-opinion` — Validate one original own opinion against an unchanged current component binding.

The authenticated original Administrator explicitly validates a component carry. Compare exact device/component identity, original opinion bytes, original historical binding, target semantic/source basis and consumed evidence. Unchanged sibling evidence alone is insufficient proof. Do not copy a peer opinion, silently carry a whole review, resolve a conflict or grant approval.

**Actors:** `role.administrator`.

**Reads:** `state.device`, `state.appearance-candidate`, `state.review-decision`, `state.proposal-binding`, `state.opinion-carry`, `state.review-progress`, `state.photo-evidence`, `state.upstream-context`, `source.ecoatm`.

**Writes:** `state.opinion-carry`, `state.review-progress`, `state.audit-history`.

**Input contract**

```json
{
  "deviceId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Explicit selected iPhone identity."
  },
  "sourceReviewId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Immutable own original submitted review."
  },
  "component": {
    "type": "appearance-area key",
    "required": true,
    "nullable": false,
    "description": "One exact unchanged component."
  },
  "sourceBindingId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Exact original consumed binding."
  },
  "targetBindingId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Exact current target binding."
  },
  "expectedBasis": {
    "type": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId",
    "required": true,
    "nullable": false,
    "description": "Exact target phone basis."
  },
  "rationale": {
    "type": "non-empty text",
    "required": true,
    "nullable": false,
    "description": "Own explicit validation rationale; never a replacement for basis checks."
  }
}
```

**Preconditions**

- Trusted Administrator has phone access and is the original opinion author.
- The source review, original bytes and originally consumed binding exist and belong to this same device/component.
- The target binding is current and has exactly equal semantic hash, pinned source/interpretation hash and consumed evidence/dependency hashes for the component.
- The original opinion was valid on its consumed historical basis; no ambiguous/transitive/unvalidated link is accepted.
- No duplicate own carry for this component and exact target basis exists.

**Effects**

- Append an immutable explicit validated link preserving the original reviewer, opinion bytes/hash and source/target bindings and bases.
- Recompute the actor own effective component coverage on the target basis; changed components still require fresh review.
- Count two distinct complete effective current review accounts before peer disclosure or current conflict resolution; a carry does not itself supply a second reviewer.
- Leave peer records, required senior adjudication and separate explicit human final approval unchanged.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "Trusted Administrator authority or phone access is absent."}
- {"code": "CARRY_NOT_OWN_OPINION", "when": "Actor is not the original opinion author."}
- {"code": "CARRY_BASIS_MISMATCH", "when": "Device/component, original bytes, source binding, target semantics/source/dependency equality or validated linkage cannot be proven."}
- {"code": "STALE_BASIS", "when": "Expected target binding/basis is no longer current."}
- {"code": "CARRY_ALREADY_EXISTS", "when": "This original own component is already linked to the exact target basis."}

Sources: `source.cr-02`.

### Reopen approved review

`command.reopen-review` — Explicitly authorize correction of one approved phone.

Only a trusted Senior reviewer with phone access may reopen the exact currently approved basis, with a non-empty reason. Preserve original evidence, reviews, approval, reports and delivery receipts. Suspend current eligibility; reopening alone creates no image, candidate, review, approval, report or delivery.

**Actors:** `role.senior-reviewer`.

**Reads:** `state.device`, `state.final-approval`, `state.review-reopen`, `state.delivery-report`, `state.delivery`.

**Writes:** `state.review-reopen`, `state.audit-history`.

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
    "type": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId",
    "required": true,
    "nullable": false,
    "description": "Exact approved phone basis intended for correction."
  },
  "reason": {
    "type": "non-empty text",
    "required": true,
    "nullable": false,
    "description": "Required human reason for this governed correction."
  }
}
```

**Preconditions**

- Trusted account holds Senior reviewer and phone access.
- The supplied expectedBasis matches the current approved phone basis.
- An explicit human approval exists for that basis and no unresolved reopen is active.
- The correction reason is non-empty.

**Effects**

- Append an immutable reopen identity, actor, reason, time and prior approval/basis reference with an attributable audit event.
- Suspend current approval/report/delivery eligibility immediately, including before replacement evidence arrives, while retaining every prior approval/report/delivery byte.
- Permit subsequent authorized correction operations for this phone; the actual dependency change invalidates only dependent current claims.
- Require current assessment, complete independent review and any adjudication, and a new explicit human final approval after correction. Reopening does not manufacture any of these records.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "Trusted Senior reviewer authority or phone access is absent."}
- {"code": "STALE_BASIS", "when": "The approved basis differs from expectedBasis."}
- {"code": "APPROVAL_REQUIRED", "when": "No explicit approved result exists to reopen."}
- {"code": "REOPEN_ALREADY_ACTIVE", "when": "A correction is already unresolved for this phone."}
- {"code": "REASON_REQUIRED", "when": "The human correction reason is empty."}

Sources: `source.cr-02`.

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
    "state.review-progress",
    "state.batch-member",
    "state.delivery-report",
    "state.delivery",
    "state.review-reopen"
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
      "description": "Includes review-reopened during unresolved governed correction, never approved merely because the historical approval basis is unchanged."
    },
    "reviewProgress": {
      "type": "record: required, submitted, per-account pending/submitted",
      "required": true,
      "nullable": false,
      "description": "Current completion counts only; no decisions, notes, outcome or aggregate hints."
    },
    "batchId": {
      "type": "text or null",
      "required": true,
      "nullable": true,
      "description": "Current authorized batch association when present."
    },
    "deliveryStatus": {
      "type": "derived enum: not-ready | eligible | delivered | stale",
      "required": true,
      "nullable": false,
      "description": "Per-device exact current eligibility; no stale report unlocks delivery."
    }
  },
  "resultType": "list of phone summary records",
  "visibility": [
    "Only phones granted to the trusted actor.",
    "Apply search and status filters after access policy.",
    "An unresolved governed reopen suspends current approval even while prior evidence and approval bytes are unchanged. The phone status is review-reopened; retained prior decisions are historical and cannot authorize the current correction."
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
      "Apply search and status filters after access policy.",
      "An unresolved governed reopen suspends current approval even while prior evidence and approval bytes are unchanged. The phone status is review-reopened; retained prior decisions are historical and cannot authorize the current correction."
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
      "audit",
      "batch-progress",
      "delivery-eligibility",
      "opinion-carry"
    ],
    "effectiveCurrentBasis": "Complete own component opinions on the target basis, including only explicitly validated carry links; no stale bare submission counts."
  }
}
```

Sources: `source.design-contract`, `source.cr-01`, `source.cr-02`.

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

Read the current appearance proposal when its complete basis is valid. After a consumed dependency changes, return no current candidate or aggregate proposal; separately label each component as current, prior-supported, assessment-needed or evidence-needed. Retain a prior observation only when its original valid assessment and exact component semantic/source/consumed-evidence bindings still match. This projection creates no new assessment and carries no reviewer opinion.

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
    "state.evidence-gaps",
    "state.evidence-invalidation",
    "state.proposal-binding"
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
      "type": "text or null",
      "required": true,
      "nullable": true,
      "description": "Current supported proposal identity; null while the complete current assessment basis is stale or unavailable."
    },
    "basis": {
      "type": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId or null",
      "required": true,
      "nullable": true,
      "description": "Exact consumed current proposal basis; null when no supported current assessment exists."
    },
    "findings": {
      "type": "list of appearance-finding records",
      "required": true,
      "nullable": false,
      "description": "Current supported findings only. Retained historical observations belong to componentObservations and do not constitute current findings."
    },
    "proposedOutcome": {
      "type": "text or null",
      "required": true,
      "nullable": true,
      "description": "Current appearance-only aggregate proposal; null while assessmentValid is false. Never final approval."
    },
    "assessmentValid": {
      "type": "bool",
      "required": true,
      "nullable": false,
      "description": "True only when the complete current assessment basis is valid; retained independent observations cannot make this true."
    },
    "componentObservations": {
      "type": "list of record: id, area, views, status, finding, sourceAssessmentRevision, sourceEvidenceRevision",
      "required": true,
      "nullable": false,
      "description": "Status is current, prior-supported, assessment-needed or evidence-needed. Prior-supported exposes an unchanged observation from a retained valid assessment only after exact semantic/source/per-view dependency equality. Changed components have null finding until reassessed; required missing support is evidence-needed. Retain source revisions, label prior support explicitly and expose no peer opinion or proof hashes."
    }
  },
  "resultType": "zero or one current appearance candidate",
  "visibility": [
    "Require phone access.",
    "Stale or unsupported findings must display their uncertainty and cannot appear as current supported conclusions.",
    "A prior-supported component is an observation only. It does not establish a new current proposal, complete review account, validated opinion carry, approval, report or delivery. Missing required support remains evidence-needed; changed available evidence remains assessment-needed until an explicit new assessment."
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
      "Stale or unsupported findings must display their uncertainty and cannot appear as current supported conclusions.",
      "A prior-supported component is an observation only. It does not establish a new current proposal, complete review account, validated opinion carry, approval, report or delivery. Missing required support remains evidence-needed; changed available evidence remains assessment-needed until an explicit new assessment."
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

Sources: `source.appearance-scope`, `source.design-contract`, `source.cr-01`, `source.cr-02`.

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
    "state.final-approval",
    "state.proposal-binding",
    "state.opinion-carry",
    "state.review-reopen"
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
      "description": "False while governed correction is awaiting-correction or awaiting-assessment; old approval bytes and prior reviews do not bypass new current evidence, assessment, review and final approval."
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
    "Explicit final approval remains a separate Senior reviewer action.",
    "Any historical component counts on the current basis only through an explicit validated own-opinion link; peer disclosure still requires two distinct complete effective current accounts.",
    "An unresolved governed reopen suspends current approval even while prior evidence and approval bytes are unchanged. The phone status is review-reopened; retained prior decisions are historical and cannot authorize the current correction."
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
      "Explicit final approval remains a separate Senior reviewer action.",
      "Any historical component counts on the current basis only through an explicit validated own-opinion link; peer disclosure still requires two distinct complete effective current accounts.",
      "An unresolved governed reopen suspends current approval even while prior evidence and approval bytes are unchanged. The phone status is review-reopened; retained prior decisions are historical and cannot authorize the current correction."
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
      "audit",
      "batch-progress",
      "delivery-eligibility",
      "opinion-carry"
    ],
    "effectiveCurrentBasis": "Complete own component opinions on the target basis, including only explicitly validated carry links; no stale bare submission counts."
  }
}
```

Sources: `source.design-contract`, `source.cr-01`, `source.cr-02`.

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
    "state.review-progress",
    "state.proposal-binding",
    "state.opinion-carry",
    "state.delivery-report",
    "state.delivery",
    "state.evidence-invalidation"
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
    },
    "reports": {
      "type": "list of immutable access-filtered historical report metadata/content",
      "required": true,
      "nullable": false,
      "description": "Keep bytes and original basis; apply current opinion isolation before disclosing content."
    },
    "deliveries": {
      "type": "list of immutable delivery receipts",
      "required": true,
      "nullable": false,
      "description": "Historical handoff attribution is not current eligibility."
    },
    "opinionCarries": {
      "type": "list of own or disclosure-authorized validated component links",
      "required": true,
      "nullable": false,
      "description": "Preserve original author and source/target basis; never expose a peer opinion early."
    }
  },
  "resultType": "ordered phone history records",
  "visibility": [
    "Require phone history access.",
    "Preserve original record basis and label stale records.",
    "Redact peer decisions, rationale, appearance summaries and aggregate hints until both complete distinct current submissions; do not reveal them through audit events.",
    "Any historical component counts on the current basis only through an explicit validated own-opinion link; peer disclosure still requires two distinct complete effective current accounts."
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
      "Redact peer decisions, rationale, appearance summaries and aggregate hints until both complete distinct current submissions; do not reveal them through audit events.",
      "Any historical component counts on the current basis only through an explicit validated own-opinion link; peer disclosure still requires two distinct complete effective current accounts."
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
      "audit",
      "batch-progress",
      "delivery-eligibility",
      "opinion-carry"
    ],
    "effectiveCurrentBasis": "Complete own component opinions on the target basis, including only explicitly validated carry links; no stale bare submission counts."
  }
}
```

Sources: `source.design-contract`, `source.appearance-scope`, `source.cr-01`, `source.cr-02`.

### View approved appearance result

`query.appearance.report` — Read the current approved result and separate upstream summary.

Pure read of the current human-approved appearance result, distinct from an immutable handoff report and delivery receipt. Never turn a candidate or stale result into current approval. Querying reports cannot create approval, report snapshots or delivery.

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
    "state.adjudication",
    "state.proposal-binding",
    "state.opinion-carry",
    "state.review-reopen"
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
    "No current result, peer rationale or aggregate hint is disclosed before both complete distinct current submissions; historical results retain the same isolation guard.",
    "Any historical component counts on the current basis only through an explicit validated own-opinion link; peer disclosure still requires two distinct complete effective current accounts.",
    "An unresolved governed correction makes the previous approval/report/delivery historical and ineligible for the current result, even before the evidence revision changes."
  ],
  "orderBy": [
    "Current approved result only"
  ],
  "pure": true,
  "previewGap": "The authored S3 defines immutable report and delivery contracts; this query alone is not native execution or a production export service.",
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
      "No current result, peer rationale or aggregate hint is disclosed before both complete distinct current submissions; historical results retain the same isolation guard.",
      "Any historical component counts on the current basis only through an explicit validated own-opinion link; peer disclosure still requires two distinct complete effective current accounts.",
      "An unresolved governed correction makes the previous approval/report/delivery historical and ineligible for the current result, even before the evidence revision changes."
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
      "audit",
      "batch-progress",
      "delivery-eligibility",
      "opinion-carry"
    ],
    "effectiveCurrentBasis": "Complete own component opinions on the target basis, including only explicitly validated carry links; no stale bare submission counts."
  }
}
```

Sources: `source.clarification`, `source.design-contract`, `source.cr-01`, `source.cr-02`.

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
    "state.appearance-finding",
    "state.proposal-binding",
    "state.opinion-carry"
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
      "type": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId",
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
      "audit",
      "batch-progress",
      "delivery-eligibility",
      "opinion-carry"
    ],
    "effectiveCurrentBasis": "Complete own component opinions on the target basis, including only explicitly validated carry links; no stale bare submission counts."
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
    "Require two complete distinct current reviews before exposing conflict opinions, rationale or aggregate hints.",
    "Any historical component counts on the current basis only through an explicit validated own-opinion link; peer disclosure still requires two distinct complete effective current accounts."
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
      "Require two complete distinct current reviews before exposing conflict opinions, rationale or aggregate hints.",
      "Any historical component counts on the current basis only through an explicit validated own-opinion link; peer disclosure still requires two distinct complete effective current accounts."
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

Sources: `source.cr-01`, `source.cr-02`.

### View batch progress

`query.batch.progress` — Read current per-phone eligibility, pending reasons and independent delivery progress.

Pure current membership aggregation after batch/phone access checks. No current delivery means pending; some current delivered members and any unresolved member means partially_delivered. Only all non-empty current members delivered means delivered. Show neutral pending reasons until peer disclosure is allowed; report, history and aggregate hints are not opinion-isolation bypasses.

```json
{
  "actors": [
    "role.phone-inspector",
    "role.senior-reviewer",
    "role.administrator",
    "role.senior-administrator"
  ],
  "reads": [
    "state.batch",
    "state.batch-member",
    "state.device",
    "state.delivery-report",
    "state.delivery",
    "state.review-progress",
    "state.final-approval",
    "state.adjudication",
    "state.evidence-gaps",
    "state.proposal-binding",
    "state.opinion-carry",
    "state.review-reopen"
  ],
  "inputs": {
    "batchId": {
      "type": "text",
      "required": true,
      "nullable": false,
      "description": "Explicit identified batch; never inferred from an unrelated selected row."
    }
  },
  "projection": {
    "batchId": {
      "type": "text",
      "required": true,
      "nullable": false,
      "description": "Accessible selected batch."
    },
    "label": {
      "type": "text",
      "required": true,
      "nullable": false,
      "description": "Stored batch label."
    },
    "completeAccess": {
      "type": "bool",
      "required": true,
      "nullable": false,
      "description": "True only when all current members are authorized for this read; false forbids claiming full-batch completion."
    },
    "status": {
      "type": "enum: pending | partially_delivered | delivered",
      "required": true,
      "nullable": false,
      "description": "Derived from current valid delivery count, never historical receipts alone. With incomplete access, this is only visible-member progress and completeAccess is false."
    },
    "memberCount": {
      "type": "integer",
      "required": true,
      "nullable": false,
      "description": "Current accessible member count; never imply completeness if required members are hidden."
    },
    "deliveredCount": {
      "type": "integer",
      "required": true,
      "nullable": false,
      "description": "Members with exact current-basis eligible deliveries."
    },
    "pendingCount": {
      "type": "integer",
      "required": true,
      "nullable": false,
      "description": "Current members without a valid current delivery."
    },
    "members": {
      "type": "list of record: deviceId, inspectionStatus, status, neutralBlocker, eligible, reportId, deliveryId",
      "required": true,
      "nullable": false,
      "description": "Per-member progress. Before the current two-account gate, no peer decisions, rationale, outcomes or aggregate hints are present."
    }
  },
  "visibility": [
    "Require trusted batch and phone access before aggregation.",
    "With incomplete access, return an access-filtered view explicitly marked incomplete; never claim all members delivered.",
    "Use neutral review-pending blockers before both complete current accounts; peer opinions and historical aggregate hints stay redacted.",
    "An unresolved governed correction makes the previous approval/report/delivery historical and ineligible for the current result, even before the evidence revision changes."
  ],
  "resultType": "zero or one access-filtered batch progress record",
  "orderBy": [
    "Current members by deviceId ascending"
  ],
  "pure": true,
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
      "audit",
      "batch-progress",
      "delivery-eligibility",
      "opinion-carry"
    ],
    "effectiveCurrentBasis": "Complete own component opinions on the target basis, including only explicitly validated carry links; no stale bare submission counts."
  },
  "authorization": {
    "identity": "trusted authenticated actor",
    "allowedActors": [
      "role.phone-inspector",
      "role.senior-reviewer",
      "role.administrator",
      "role.senior-administrator"
    ],
    "visibility": [
      "Require trusted batch and phone access before aggregation.",
      "With incomplete access, return an access-filtered view explicitly marked incomplete; never claim all members delivered.",
      "Use neutral review-pending blockers before both complete current accounts; peer opinions and historical aggregate hints stay redacted.",
      "An unresolved governed correction makes the previous approval/report/delivery historical and ineligible for the current result, even before the evidence revision changes."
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

Sources: `source.cr-02`.

### View current report and delivery eligibility

`query.delivery.current` — Derive current report freshness and per-device handoff readiness.

Read the named phone/report without changing it. Return the report as current only when its exact content/basis, two complete effective review accounts, resolved conflicts, supported evidence and explicit human approval remain valid. Historical report existence never establishes current eligibility.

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
    "state.batch-member",
    "state.delivery-report",
    "state.delivery",
    "state.appearance-report",
    "state.review-progress",
    "state.review-decision",
    "state.adjudication",
    "state.final-approval",
    "state.evidence-gaps",
    "state.proposal-binding",
    "state.opinion-carry",
    "state.review-reopen"
  ],
  "inputs": {
    "deviceId": {
      "type": "text",
      "required": true,
      "nullable": false,
      "description": "Explicit selected iPhone identity."
    },
    "reportId": {
      "type": "text or null",
      "required": true,
      "nullable": true,
      "description": "Optional exact immutable report to inspect; null requests the current eligible report.",
      "default": null
    }
  },
  "projection": {
    "deviceId": {
      "type": "text",
      "required": true,
      "nullable": false,
      "description": "Accessible selected phone."
    },
    "reportId": {
      "type": "text or null",
      "required": true,
      "nullable": true,
      "description": "Named authorized report, or null if no current eligible report."
    },
    "currentBasis": {
      "type": "bool",
      "required": true,
      "nullable": false,
      "description": "Derived freshness; never persisted back into immutable report content."
    },
    "eligible": {
      "type": "bool",
      "required": true,
      "nullable": false,
      "description": "True only when every current device gate and membership condition passes."
    },
    "deliveryStatus": {
      "type": "enum: not-ready | eligible | delivered | stale",
      "required": true,
      "nullable": false,
      "description": "Exact current device/report/basis, distinct from immutable delivery history."
    },
    "neutralBlockers": {
      "type": "list of reason codes",
      "required": true,
      "nullable": false,
      "description": "Before two current complete accounts, do not reveal a peer decision or conflict/outcome hint."
    },
    "approvalId": {
      "type": "text or null",
      "required": true,
      "nullable": true,
      "description": "Exact separate current human approval where disclosure is permitted."
    },
    "report": {
      "type": "immutable appearance report or null",
      "required": true,
      "nullable": true,
      "description": "Return content only with phone/report access and the opinion-disclosure gate; stale history is explicitly historical."
    }
  },
  "visibility": [
    "Require phone/report access and current membership for delivery eligibility.",
    "A stale report may be inspected only as authorized immutable history under the same current peer-opinion-isolation gate.",
    "Before both complete distinct effective current review accounts, expose neutral progress only; omit report opinions, rationale, summaries and aggregate hints.",
    "An unresolved governed correction makes the previous approval/report/delivery historical and ineligible for the current result, even before the evidence revision changes."
  ],
  "resultType": "zero or one current phone report/eligibility record",
  "orderBy": [
    "Exact requested report, otherwise current eligible report"
  ],
  "pure": true,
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
      "audit",
      "batch-progress",
      "delivery-eligibility",
      "opinion-carry"
    ],
    "effectiveCurrentBasis": "Complete own component opinions on the target basis, including only explicitly validated carry links; no stale bare submission counts."
  },
  "authorization": {
    "identity": "trusted authenticated actor",
    "allowedActors": [
      "role.phone-inspector",
      "role.senior-reviewer",
      "role.administrator",
      "role.senior-administrator"
    ],
    "visibility": [
      "Require phone/report access and current membership for delivery eligibility.",
      "A stale report may be inspected only as authorized immutable history under the same current peer-opinion-isolation gate.",
      "Before both complete distinct effective current review accounts, expose neutral progress only; omit report opinions, rationale, summaries and aggregate hints.",
      "An unresolved governed correction makes the previous approval/report/delivery historical and ineligible for the current result, even before the evidence revision changes."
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

Sources: `source.cr-02`.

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
    "command.adjudicate-conflict",
    "command.create-report",
    "command.deliver-phone"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every appearance finding has appearance-only scope; supplied functional facts retain upstream origin and physical claims reference attributable physical evidence.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.appearance-scope`, `source.ecoatm-power`, `source.cr-01`, `source.cr-02`.

### Unknown until supported

`rule.evidence-supported` — Missing or unclear evidence keeps affected findings unknown.

Every supported required finding resolves to current attributable evidence and prerequisites; a finding with a missing required dependency has an unknown outcome.

```json
{
  "constrains": [
    "command.inspect-appearance",
    "command.review-candidate",
    "command.final-approve",
    "command.adjudicate-conflict",
    "command.carry-opinion",
    "command.create-report",
    "command.deliver-phone"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every supported required finding resolves to current attributable evidence and prerequisites; a finding with a missing required dependency has an unknown outcome.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.clarification`, `source.appearance-scope`, `source.cr-01`, `source.cr-02`.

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
    "command.adjudicate-conflict",
    "command.carry-opinion",
    "command.create-report",
    "command.deliver-phone",
    "query.delivery.current",
    "query.batch.progress"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every current finding, review and approval references its exact current relevant device, source, evidence and candidate basis; historical records are not current authorization.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.appearance-scope`, `source.design-contract`, `source.cr-01`, `source.cr-02`.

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
    "query.review.history",
    "command.create-batch",
    "command.add-batch-member",
    "command.carry-opinion",
    "command.create-report",
    "command.deliver-phone",
    "query.batch.progress",
    "query.delivery.current"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every stored human decision and approval contains an attributable actor and retained authority evidence for its declared decision role and device access at recording time.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.design-contract`, `source.cr-01`, `source.cr-02`.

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
    "command.adjudicate-conflict",
    "command.add-batch-member",
    "command.carry-opinion",
    "command.create-report",
    "command.deliver-phone"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every source, evidence, finding and decision reference resolves to the same physical phone and acquisition session as its owning record.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.appearance-scope`, `source.upstream-fixture`, `source.cr-01`, `source.cr-02`.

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
    "command.adjudicate-conflict",
    "command.create-batch",
    "command.add-batch-member",
    "command.carry-opinion",
    "command.create-report",
    "command.deliver-phone"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every retained audit reference resolves to its immutable original source or decision record and content digest; historical identities remain resolvable and unique.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.design-contract`, `source.cr-01`, `source.cr-02`.

### Keep appearance and supplied tests separate

`rule.report-separation` — A final appearance result carries explicit human authority and upstream attribution.

Every current approved appearance result references explicit current human approval; its supplied upstream section is separately attributed and its fullRpgGrade is null.

```json
{
  "constrains": [
    "command.final-approve",
    "query.device.context",
    "query.appearance.report",
    "command.create-report",
    "command.deliver-phone",
    "query.delivery.current"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every current approved appearance result references explicit current human approval; its supplied upstream section is separately attributed and its fullRpgGrade is null.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.clarification`, `source.appearance-scope`, `source.cr-02`.

### Two distinct current Administrator reviews

`rule.independent-reviews` — One account cannot supply both independent opinions.

Every complete current independent-review set contains exactly two distinct Administrator identities with complete effective component coverage on the same current basis.

```json
{
  "constrains": [
    "command.review-candidate",
    "command.final-approve",
    "query.review.current",
    "state.review-progress",
    "command.carry-opinion",
    "command.create-report",
    "command.deliver-phone"
  ],
  "policy": {
    "requiredSubmissions": 2,
    "distinctBy": "reviewerId",
    "basis": "exact-current-basis-with-validated-component-carry",
    "oneSubmissionPerAccount": true,
    "firstSubmissionStatus": "awaiting-second-review",
    "automaticCarry": false
  },
  "semantics": "valid-state-predicate",
  "predicate": "Every complete current independent-review set contains exactly two distinct Administrator identities with complete effective component coverage on the same current basis.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.cr-01`, `source.cr-02`.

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
    "state.audit-history",
    "query.batch.progress",
    "query.delivery.current",
    "command.carry-opinion",
    "command.create-report"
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
      "audit",
      "batch-progress",
      "delivery-eligibility",
      "opinion-carry"
    ],
    "effectiveCurrentBasis": "Complete own component opinions on the target basis, including only explicitly validated carry links; no stale bare submission counts."
  },
  "semantics": "valid-state-predicate",
  "predicate": "The stored peerDisclosureAllowed flag is true exactly when two distinct complete effective current Administrator review sets exist; stale submissions never satisfy that derived flag.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.cr-01`, `source.cr-02`.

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

### Immutable report content, derived freshness

`rule.immutable-report` — Historical report bytes never change when current evidence changes.

Every retained report and delivery reference resolves to immutable captured content and original basis; current eligibility is derived separately from those historical bytes.

```json
{
  "constrains": [
    "state.delivery-report",
    "state.delivery",
    "command.create-report",
    "command.deliver-phone",
    "query.delivery.current",
    "query.review.history"
  ],
  "policy": {
    "contentMutationAllowed": false,
    "currentEligibilityDerived": true,
    "staleHistoryRetained": true,
    "explicitCurrentHumanApprovalRequired": true,
    "photoReferenceAttributionRequired": true,
    "photoPackageRequired": false
  },
  "semantics": "valid-state-predicate",
  "predicate": "Every retained report and delivery reference resolves to immutable captured content and original basis; current eligibility is derived separately from those historical bytes.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.cr-02`.

### Independent current device delivery

`rule.delivery-eligibility` — One phone can be delivered while another remains unresolved.

Every current delivered phone has a matching current membership, immutable report, supported complete review set and explicit current human approval; pending peers retain their own status.

```json
{
  "constrains": [
    "command.deliver-phone",
    "query.delivery.current",
    "query.batch.progress",
    "state.delivery"
  ],
  "authority": "role.senior-reviewer",
  "finalApprovalSeparate": true,
  "semantics": "valid-state-predicate",
  "predicate": "Every current delivered phone has a matching current membership, immutable report, supported complete review set and explicit current human approval; pending peers retain their own status.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.cr-02`.

### Retain pending members in batch progress

`rule.batch-aggregation` — Pending, partially delivered and delivered describe current member truth.

Batch status equals the aggregation of valid current-basis deliveries for current members: zero is pending, a proper nonzero subset is partially_delivered, and all nonempty members delivered is delivered.

```json
{
  "constrains": [
    "state.batch",
    "state.batch-member",
    "command.add-batch-member",
    "command.deliver-phone",
    "query.batch.progress"
  ],
  "aggregation": {
    "membership": "current-members-only",
    "delivered": "valid-current-basis-delivery-only",
    "pending": "deliveredCount === 0",
    "partially_delivered": "deliveredCount > 0 && deliveredCount < memberCount",
    "deliveredStatus": "memberCount > 0 && deliveredCount === memberCount",
    "emptyBatchStatus": "pending",
    "unresolvedMembersRetained": true
  },
  "semantics": "valid-state-predicate",
  "predicate": "Batch status equals the aggregation of valid current-basis deliveries for current members: zero is pending, a proper nonzero subset is partially_delivered, and all nonempty members delivered is delivered.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.cr-02`.

### Explicit proven unchanged component carry

`rule.carry-integrity` — Preserve original own opinion bytes, identity and consumed historical basis.

Each retained opinion carry links the same original author, phone, component and opinion bytes to exactly equal validated semantic, source and consumed-evidence bindings.

```json
{
  "constrains": [
    "state.opinion-carry",
    "state.proposal-binding",
    "command.carry-opinion",
    "command.review-candidate",
    "command.final-approve",
    "command.create-report",
    "command.deliver-phone",
    "query.review.current",
    "query.delivery.current"
  ],
  "policy": {
    "explicitActionRequired": true,
    "sameDeviceRequired": true,
    "sameComponentRequired": true,
    "originalReviewerPreserved": true,
    "originalOpinionBytesPreserved": true,
    "exactSourceBasisRequired": true,
    "exactSemanticBasisRequired": true,
    "unchangedConsumedEvidenceRequired": true,
    "validatedLinkRequired": true,
    "reviewerMustBeActor": true,
    "automaticReuseAllowed": false
  },
  "semantics": "valid-state-predicate",
  "predicate": "Each retained opinion carry links the same original author, phone, component and opinion bytes to exactly equal validated semantic, source and consumed-evidence bindings.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.cr-02`.

### Invalidate only dependent device claims

`rule.selective-invalidation` — Replacement evidence affects dependent components and current eligibility of that phone.

Each invalidation receipt identifies the changed dependency and exactly its dependent phone claims; unaffected component records and every historical report retain their original references and content.

```json
{
  "constrains": [
    "command.receive-upstream",
    "command.upload-photos",
    "command.inspect-appearance",
    "command.request-photo",
    "state.evidence-invalidation",
    "query.delivery.current",
    "query.batch.progress"
  ],
  "policy": {
    "scope": "dependent-claims-for-selected-device",
    "otherDevicesUnchanged": true,
    "unaffectedComponentsRetained": true,
    "oldReportsImmutable": true,
    "currentEligibilityRecomputed": true,
    "automaticOpinionCarry": false
  },
  "semantics": "valid-state-predicate",
  "predicate": "Each invalidation receipt identifies the changed dependency and exactly its dependent phone claims; unaffected component records and every historical report retain their original references and content.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.cr-02`.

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

### Deliver one eligible phone independently

`acceptance.partial-batch-delivery` — GAL-001 is delivered while the two unresolved members remain unchanged.

Authored CR-02 acceptance obligation. Outcomes are target specifications, not observed behavior.

```json
{
  "targets": [
    "command.create-report",
    "command.deliver-phone",
    "query.batch.progress",
    "rule.delivery-eligibility",
    "rule.batch-aggregation"
  ],
  "scenarioRefs": [
    "scenario.partial-batch-delivery"
  ],
  "given": "GAL-B001 contains GAL-001 with a current supported human-approved appearance result, GAL-002 awaiting adjudication and GAL-003 awaiting evidence. GAL-001 has complete effective independent reviews and no unresolved conflict.",
  "when": "The Senior reviewer creates its immutable approved report and separately delivers GAL-001.",
  "then": [
    "GAL-001 is delivered while the two unresolved members remain unchanged.",
    "Batch status is partially_delivered, with one delivered and two pending; no blanket completion."
  ],
  "observedResult": null
}
```

Sources: `source.cr-02`.

### No delivered members means pending

`acceptance.batch-zero-delivered` — The batch remains pending with deliveredCount zero.

Authored CR-02 acceptance obligation. Outcomes are target specifications, not observed behavior.

```json
{
  "targets": [
    "command.create-batch",
    "command.add-batch-member",
    "query.batch.progress",
    "rule.batch-aggregation"
  ],
  "scenarioRefs": [
    "scenario.batch-zero-delivered"
  ],
  "given": "Three registered accessible iPhones have eligible, evidence-pending and review-pending states. No batch or delivery has been created.",
  "when": "The Phone inspector creates a batch, adds those registered phones and opens progress.",
  "then": [
    "The batch remains pending with deliveredCount zero.",
    "Eligible is not delivered and all current members remain listed."
  ],
  "observedResult": null
}
```

Sources: `source.cr-02`.

### All current members delivered completes the batch

`acceptance.batch-all-delivered` — Only after every non-empty current member is delivered is batch status delivered.

Authored CR-02 acceptance obligation. Outcomes are target specifications, not observed behavior.

```json
{
  "targets": [
    "command.deliver-phone",
    "query.batch.progress",
    "rule.batch-aggregation"
  ],
  "scenarioRefs": [
    "scenario.batch-all-delivered"
  ],
  "given": "GAL-B001 has three current members, all with current supported approved reports; two have already been validly delivered.",
  "when": "The Senior reviewer delivers the third current eligible report.",
  "then": [
    "Only after every non-empty current member is delivered is batch status delivered.",
    "Historical stale deliveries alone never satisfy completion."
  ],
  "observedResult": null
}
```

Sources: `source.cr-02`.

### Replacement evidence is selective

`acceptance.selective-evidence-invalidation` — Only dependent GAL-001 frame/housing claims and current phone eligibility become stale.

Authored CR-02 acceptance obligation. Outcomes are target specifications, not observed behavior.

```json
{
  "targets": [
    "command.upload-photos",
    "rule.selective-invalidation",
    "query.delivery.current",
    "query.review.history"
  ],
  "scenarioRefs": [
    "scenario.selective-evidence-invalidation"
  ],
  "given": "GAL-001 has immutable e1 report/delivery history and current screen/housing component bindings. A replacement frame photo changes only its frame/housing dependency. GAL-002 and GAL-003 are unrelated.",
  "when": "A Senior reviewer explicitly reopens the approved result with a reason; the authorized Inspector then uploads the replacement frame evidence.",
  "then": [
    "Only dependent GAL-001 frame/housing claims and current phone eligibility become stale.",
    "Unchanged screen observations and other phones remain unchanged; old report/delivery bytes remain immutable history.",
    "No unchanged opinion is automatically current; explicit validated own-component carry is required."
  ],
  "observedResult": null
}
```

Sources: `source.cr-02`.

### Report history survives basis changes

`acceptance.immutable-report-history` — The e1 report hash, original basis, original approval and stored content remain unchanged.

Authored CR-02 acceptance obligation. Outcomes are target specifications, not observed behavior.

```json
{
  "targets": [
    "state.delivery-report",
    "query.review.history",
    "query.delivery.current",
    "rule.immutable-report"
  ],
  "scenarioRefs": [
    "scenario.immutable-report-history"
  ],
  "given": "An approved immutable GAL-001 report records e1 content/hash. Relevant replacement evidence makes e2 current; current peer disclosure is not yet unlocked.",
  "when": "A user reads history and current report eligibility.",
  "then": [
    "The e1 report hash, original basis, original approval and stored content remain unchanged.",
    "Current eligibility is false and peer report contents remain redacted until the current disclosure gate opens."
  ],
  "observedResult": null
}
```

Sources: `source.cr-02`.

### Carry only a proven unchanged own component

`acceptance.validated-component-carry` — Append one immutable own-opinion link with original bytes/reviewer and both exact bases.

Authored CR-02 acceptance obligation. Outcomes are target specifications, not observed behavior.

```json
{
  "targets": [
    "command.carry-opinion",
    "state.opinion-carry",
    "rule.carry-integrity",
    "rule.independent-reviews"
  ],
  "scenarioRefs": [
    "scenario.validated-component-carry"
  ],
  "given": "Frame evidence changed for GAL-001, but screen binding semantic/source/consumed-evidence hashes remain exactly equal. admin-a authored the original screen opinion. The new frame still needs fresh review.",
  "when": "admin-a explicitly validates the screen opinion carry against the current target binding.",
  "then": [
    "Append one immutable own-opinion link with original bytes/reviewer and both exact bases.",
    "The unchanged component can participate on the target basis; changed components still need fresh review and a second distinct complete account is still required."
  ],
  "observedResult": null
}
```

Sources: `source.cr-02`.

### Reject unproven or peer opinion reuse

`acceptance.invalid-component-carry` — CARRY_BASIS_MISMATCH rejects changed/unproven component reuse.

Authored CR-02 acceptance obligation. Outcomes are target specifications, not observed behavior.

```json
{
  "targets": [
    "command.carry-opinion",
    "rule.carry-integrity"
  ],
  "scenarioRefs": [
    "scenario.invalid-component-carry"
  ],
  "given": "A requested component differs in consumed evidence/source/meaning, or the actor is not its original reviewer.",
  "when": "An Administrator requests the carry operation.",
  "then": [
    "CARRY_BASIS_MISMATCH rejects changed/unproven component reuse.",
    "CARRY_NOT_OWN_OPINION rejects peer-authored reuse; all state stays unchanged."
  ],
  "observedResult": null
}
```

Sources: `source.cr-02`.

### Only the authorized role may create reports and deliver

`acceptance.unauthorized-delivery` — ROLE_NOT_ALLOWED rejects the operation atomically.

Authored CR-02 acceptance obligation. Outcomes are target specifications, not observed behavior.

```json
{
  "targets": [
    "command.create-report",
    "command.deliver-phone",
    "rule.trusted-authority",
    "rule.delivery-eligibility"
  ],
  "scenarioRefs": [
    "scenario.unauthorized-delivery"
  ],
  "given": "GAL-001 has a current eligible report, but the account holds only Phone inspector or Administrator. Report creation uses the authored AI-decided Senior reviewer default; delivery uses the fixed user-confirmed Senior reviewer answer.",
  "when": "That account attempts report creation or delivery.",
  "then": [
    "ROLE_NOT_ALLOWED rejects the operation atomically.",
    "No report, delivery receipt, phone status or batch aggregation changes."
  ],
  "observedResult": null
}
```

Sources: `source.cr-02`.

### Reject stale report or missing approval

`acceptance.stale-report-delivery` — STALE_BASIS or REPORT_NOT_CURRENT prevents stale handoff.

Authored CR-02 acceptance obligation. Outcomes are target specifications, not observed behavior.

```json
{
  "targets": [
    "command.create-report",
    "command.deliver-phone",
    "rule.immutable-report",
    "rule.delivery-eligibility"
  ],
  "scenarioRefs": [
    "scenario.stale-report-delivery"
  ],
  "given": "GAL-001 has an old report on e1 while e2 is current, or the current result lacks separate explicit human final approval.",
  "when": "The Senior reviewer tries to deliver or create a report without satisfying the exact current gate.",
  "then": [
    "STALE_BASIS or REPORT_NOT_CURRENT prevents stale handoff.",
    "FINAL_APPROVAL_REQUIRED blocks a report from merely agreed/adjudicated outcomes; no delivery is created."
  ],
  "observedResult": null
}
```

Sources: `source.cr-02`.

### Batch and report paths preserve independent review

`acceptance.batch-opinion-isolation` — Only neutral submitted/pending progress is shown; peer decisions, rationale, summaries and aggregate hints remain absent.

Authored CR-02 acceptance obligation. Outcomes are target specifications, not observed behavior.

```json
{
  "targets": [
    "query.batch.progress",
    "query.delivery.current",
    "query.review.history",
    "command.carry-opinion",
    "rule.opinion-isolation"
  ],
  "scenarioRefs": [
    "scenario.batch-opinion-isolation"
  ],
  "given": "Only admin-a has a complete effective current review for GAL-002; admin-b has not submitted. Historical reports and own component carry candidates exist.",
  "when": "admin-b opens batch progress, current delivery/report and history, or attempts peer carry.",
  "then": [
    "Only neutral submitted/pending progress is shown; peer decisions, rationale, summaries and aggregate hints remain absent.",
    "Historical reports and carry operations cannot reveal or reuse the peer opinion."
  ],
  "observedResult": null
}
```

Sources: `source.cr-02`.

### Reopen an approved phone explicitly before correction

`acceptance.governed-reopen` — Denied attempts preserve complete state.

Authored CR-02 acceptance obligation. Outcomes are target specifications, not observed behavior.

```json
{
  "targets": [
    "command.reopen-review",
    "state.review-reopen",
    "query.delivery.current",
    "rule.current-basis"
  ],
  "scenarioRefs": [
    "scenario.governed-reopen"
  ],
  "given": "GAL-001 has a current human-approved result and immutable report/delivery history on b1. No reopen is active.",
  "when": "An unauthorized Inspector and a stale Senior reviewer attempt reopen; the current Senior reviewer then reopens with an attributable correction reason.",
  "then": [
    "Denied attempts preserve complete state.",
    "The authorized reopen suspends current eligibility while preserving original approval/report/delivery bytes.",
    "No evidence, assessment, review, new approval or delivery is invented."
  ],
  "observedResult": null
}
```

Sources: `source.cr-02`.

## Presentation

### Phone list bindings

`presentation.device-list` — Bind current phone review progress, batch association and separate per-device delivery status.

Keep the familiar device list and independent-review progress. Add current batch association and per-device delivery status without exposing peer opinions or making a pending member look delivered.

```json
{
  "reads": [
    "state.device",
    "state.photo-evidence",
    "state.review-progress",
    "state.batch-member",
    "state.delivery-report",
    "state.delivery"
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

Sources: `source.design-contract`, `source.cr-01`, `source.cr-02`.

### Supplied context and appearance bindings

`presentation.evidence-workspace` — Bind current phone sections to context, images, requests and findings.

Local upload/request interactions demonstrate the intended UI. The model inspection operation remains a declared semantic command without a live preview runner. Distinguish retained prior-supported component observations from current findings. Hide the aggregate proposed outcome while assessmentValid is false; changed components request reassessment without erasing independent observations.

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

Sources: `source.design-contract`, `source.cr-01`, `source.cr-02`.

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
    "state.adjudication",
    "state.proposal-binding",
    "state.opinion-carry",
    "state.review-reopen"
  ],
  "commands": [
    "command.review-candidate",
    "command.request-photo",
    "command.final-approve",
    "command.carry-opinion",
    "command.reopen-review"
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
    },
    {
      "elementId": "carry-own-component",
      "label": "Explicitly validate unchanged own component opinion",
      "bindsTo": [
        "command.carry-opinion"
      ],
      "dependencyRefs": [
        "state.proposal-binding",
        "rule.carry-integrity",
        "rule.opinion-isolation"
      ]
    },
    {
      "elementId": "reopen-review",
      "label": "Explicitly reopen an approved result with a reason",
      "bindsTo": [
        "command.reopen-review"
      ],
      "dependencyRefs": [
        "state.review-reopen",
        "state.final-approval"
      ]
    }
  ],
  "implementationStatus": "Local predefined candidate behavior; no trusted service or native RDL execution",
  "previewGaps": [
    "Simulated accounts and local role selection do not establish production authorization.",
    "Source/scenario expectations remain authored targets without native/model execution.",
    "Batch/report/delivery controls follow S3 contracts; no production persistence, report export or delivery receipt is claimed."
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
          "declaredType": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId"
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
        },
        {
          "controlId": "submit-review-context",
          "input": "validatedCarryIds",
          "valueFrom": "currentContext.validatedCarryIds",
          "declaredType": "list of text",
          "default": []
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
          "declaredType": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId"
        },
        {
          "controlId": "approve-appearance-context",
          "input": "validatedCarryIds",
          "valueFrom": "currentContext.validatedCarryIds",
          "declaredType": "list of text",
          "default": []
        }
      ],
      "resultQuery": "query.appearance.report",
      "status": "authored-target-binding; no native dispatch execution claimed"
    },
    {
      "controlId": "carry-own-component",
      "event": "submit",
      "operation": "command.carry-opinion",
      "inputBindings": [
        {
          "controlId": "carry-own-component-context",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        },
        {
          "controlId": "carry-own-component-sourceReviewId",
          "input": "sourceReviewId",
          "valueFrom": "form.sourceReviewId",
          "declaredType": "text"
        },
        {
          "controlId": "carry-own-component-component",
          "input": "component",
          "valueFrom": "form.component",
          "declaredType": "appearance-area key"
        },
        {
          "controlId": "carry-own-component-sourceBindingId",
          "input": "sourceBindingId",
          "valueFrom": "form.sourceBindingId",
          "declaredType": "text"
        },
        {
          "controlId": "carry-own-component-targetBindingId",
          "input": "targetBindingId",
          "valueFrom": "form.targetBindingId",
          "declaredType": "text"
        },
        {
          "controlId": "carry-own-component-context",
          "input": "expectedBasis",
          "valueFrom": "currentContext.expectedBasis",
          "declaredType": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId"
        },
        {
          "controlId": "carry-own-component-rationale",
          "input": "rationale",
          "valueFrom": "form.rationale",
          "declaredType": "non-empty text"
        }
      ],
      "resultQuery": "query.review.current",
      "status": "authored-target-binding; no native dispatch execution claimed"
    },
    {
      "controlId": "reopen-review",
      "event": "submit",
      "operation": "command.reopen-review",
      "inputBindings": [
        {
          "controlId": "reopen-review-context",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        },
        {
          "controlId": "reopen-review-context",
          "input": "expectedBasis",
          "valueFrom": "currentContext.expectedBasis",
          "declaredType": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId"
        },
        {
          "controlId": "reopen-review-reason",
          "input": "reason",
          "valueFrom": "form.reason",
          "declaredType": "non-empty text"
        }
      ],
      "resultQuery": "query.delivery.current",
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
    "approved": "approved",
    "review-reopened": "review-reopened"
  }
}
```

Sources: `source.design-contract`, `source.cr-01`, `source.cr-02`.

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
          "declaredType": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId"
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

### Batch intake and progress bindings

`presentation.batch-workspace` — New batch list/detail with current member progress and independent eligible-device delivery.

This page is Added; no fictional S2 batch page or former all-or-nothing policy is implied. Preserve current pending members, show neutral progress under opinion isolation, and expose per-device delivery only for the fixed Senior reviewer authority.

```json
{
  "roles": [
    "role.phone-inspector",
    "role.senior-reviewer",
    "role.administrator",
    "role.senior-administrator"
  ],
  "reads": [
    "state.batch",
    "state.batch-member",
    "state.device",
    "state.delivery-report",
    "state.delivery",
    "state.review-progress"
  ],
  "commands": [
    "command.create-batch",
    "command.add-batch-member",
    "command.deliver-phone"
  ],
  "queries": [
    "query.batch.progress",
    "query.delivery.current"
  ],
  "regions": [
    {
      "elementId": "batch-list",
      "label": "Inspection batches",
      "bindsTo": [
        "query.batch.progress"
      ],
      "dependencyRefs": [
        "state.batch"
      ]
    },
    {
      "elementId": "batch-create",
      "label": "Create batch and add registered phones",
      "bindsTo": [
        "command.create-batch",
        "command.add-batch-member"
      ],
      "dependencyRefs": [
        "state.batch-member"
      ]
    },
    {
      "elementId": "batch-member-table",
      "label": "Current device progress with pending members retained",
      "bindsTo": [
        "query.batch.progress"
      ],
      "dependencyRefs": [
        "rule.batch-aggregation",
        "rule.opinion-isolation"
      ]
    },
    {
      "elementId": "deliver-phone",
      "label": "Deliver one current eligible report",
      "bindsTo": [
        "command.deliver-phone",
        "query.delivery.current"
      ],
      "dependencyRefs": [
        "rule.delivery-eligibility"
      ]
    }
  ],
  "implementationStatus": "Authored S3 presentation; local sample behavior only, no trusted native service or delivery execution",
  "operationalBindings": [
    {
      "controlId": "create-batch",
      "event": "submit",
      "operation": "command.create-batch",
      "inputBindings": [
        {
          "controlId": "create-batch-label",
          "input": "label",
          "valueFrom": "form.label",
          "declaredType": "non-empty text"
        }
      ],
      "resultQuery": "query.batch.progress",
      "status": "authored-target-binding; no native dispatch execution claimed"
    },
    {
      "controlId": "add-batch-member",
      "event": "submit",
      "operation": "command.add-batch-member",
      "inputBindings": [
        {
          "controlId": "add-batch-member-context",
          "input": "batchId",
          "valueFrom": "currentContext.batchId",
          "declaredType": "text"
        },
        {
          "controlId": "add-batch-member-context",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        }
      ],
      "resultQuery": "query.batch.progress",
      "status": "authored-target-binding; no native dispatch execution claimed"
    },
    {
      "controlId": "deliver-phone",
      "event": "submit",
      "operation": "command.deliver-phone",
      "inputBindings": [
        {
          "controlId": "deliver-phone-context",
          "input": "batchId",
          "valueFrom": "currentContext.batchId",
          "declaredType": "text"
        },
        {
          "controlId": "deliver-phone-context",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        },
        {
          "controlId": "deliver-phone-context",
          "input": "membershipId",
          "valueFrom": "currentContext.membershipId",
          "declaredType": "text"
        },
        {
          "controlId": "deliver-phone-context",
          "input": "reportId",
          "valueFrom": "currentContext.reportId",
          "declaredType": "text"
        },
        {
          "controlId": "deliver-phone-context",
          "input": "reportHash",
          "valueFrom": "currentContext.reportHash",
          "declaredType": "sha256 text"
        },
        {
          "controlId": "deliver-phone-context",
          "input": "expectedBasis",
          "valueFrom": "currentContext.expectedBasis",
          "declaredType": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId"
        }
      ],
      "resultQuery": "query.delivery.current",
      "status": "authored-target-binding; no native dispatch execution claimed"
    },
    {
      "controlId": "batch-workspace-batch.progress",
      "event": "read",
      "operation": "query.batch.progress",
      "inputBindings": [
        {
          "controlId": "presentation.batch-workspace-batchId",
          "input": "batchId",
          "valueFrom": "currentContext.batchId",
          "declaredType": "text"
        }
      ],
      "result": "Declared query projection only; state/rule associations remain dependencyRefs."
    },
    {
      "controlId": "batch-workspace-delivery.current",
      "event": "read",
      "operation": "query.delivery.current",
      "inputBindings": [
        {
          "controlId": "presentation.batch-workspace-deviceId",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        },
        {
          "controlId": "presentation.batch-workspace-reportId",
          "input": "reportId",
          "valueFrom": "currentContext.reportId",
          "declaredType": "text or null",
          "default": null
        }
      ],
      "result": "Declared query projection only; state/rule associations remain dependencyRefs."
    }
  ],
  "bindingBoundary": "Operational bindings target C/Q and their declared input variables X. State and rule references are explanatory dependencies, not dispatch targets."
}
```

Sources: `source.cr-02`.

### Approved report and delivery bindings

`presentation.report-workspace` — Separate current appearance result, immutable report and exact per-device delivery state.

Keep actual business content inside Galaxy Inspection. Report creation freezes an already approved result, and a separate authorized action delivers it. Keep attribution and freshness visible without embedding Rule and source panels in the prototype. Host account/review controls stay outside the business shell.

```json
{
  "roles": [
    "role.phone-inspector",
    "role.senior-reviewer",
    "role.administrator",
    "role.senior-administrator"
  ],
  "reads": [
    "state.appearance-report",
    "state.delivery-report",
    "state.delivery",
    "state.batch-member",
    "state.final-approval"
  ],
  "commands": [
    "command.create-report",
    "command.deliver-phone"
  ],
  "queries": [
    "query.appearance.report",
    "query.delivery.current",
    "query.review.history"
  ],
  "regions": [
    {
      "elementId": "device-batch-association",
      "label": "Current batch association",
      "bindsTo": [
        "query.batch.progress"
      ],
      "dependencyRefs": [
        "state.batch-member"
      ]
    },
    {
      "elementId": "approved-report",
      "label": "Immutable approved appearance report and attributable photo references",
      "bindsTo": [
        "query.delivery.current"
      ],
      "dependencyRefs": [
        "state.delivery-report",
        "rule.immutable-report"
      ]
    },
    {
      "elementId": "create-report",
      "label": "Create report from current explicit human approval",
      "bindsTo": [
        "command.create-report"
      ],
      "dependencyRefs": [
        "state.final-approval"
      ]
    },
    {
      "elementId": "delivery-status",
      "label": "Separate per-device delivery status",
      "bindsTo": [
        "query.delivery.current"
      ],
      "dependencyRefs": [
        "state.delivery",
        "rule.delivery-eligibility"
      ]
    }
  ],
  "implementationStatus": "Authored S3 presentation with local predefined records; no report-generation or production delivery execution claimed",
  "operationalBindings": [
    {
      "controlId": "create-report",
      "event": "submit",
      "operation": "command.create-report",
      "inputBindings": [
        {
          "controlId": "create-report-context",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        },
        {
          "controlId": "create-report-resultId",
          "input": "resultId",
          "valueFrom": "form.resultId",
          "declaredType": "text"
        },
        {
          "controlId": "create-report-context",
          "input": "expectedBasis",
          "valueFrom": "currentContext.expectedBasis",
          "declaredType": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId"
        }
      ],
      "resultQuery": "query.delivery.current",
      "status": "authored-target-binding; no native dispatch execution claimed"
    },
    {
      "controlId": "deliver-phone",
      "event": "submit",
      "operation": "command.deliver-phone",
      "inputBindings": [
        {
          "controlId": "deliver-phone-context",
          "input": "batchId",
          "valueFrom": "currentContext.batchId",
          "declaredType": "text"
        },
        {
          "controlId": "deliver-phone-context",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        },
        {
          "controlId": "deliver-phone-context",
          "input": "membershipId",
          "valueFrom": "currentContext.membershipId",
          "declaredType": "text"
        },
        {
          "controlId": "deliver-phone-context",
          "input": "reportId",
          "valueFrom": "currentContext.reportId",
          "declaredType": "text"
        },
        {
          "controlId": "deliver-phone-context",
          "input": "reportHash",
          "valueFrom": "currentContext.reportHash",
          "declaredType": "sha256 text"
        },
        {
          "controlId": "deliver-phone-context",
          "input": "expectedBasis",
          "valueFrom": "currentContext.expectedBasis",
          "declaredType": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId"
        }
      ],
      "resultQuery": "query.delivery.current",
      "status": "authored-target-binding; no native dispatch execution claimed"
    },
    {
      "controlId": "report-workspace-appearance.report",
      "event": "read",
      "operation": "query.appearance.report",
      "inputBindings": [
        {
          "controlId": "presentation.report-workspace-deviceId",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        }
      ],
      "result": "Declared query projection only; state/rule associations remain dependencyRefs."
    },
    {
      "controlId": "report-workspace-delivery.current",
      "event": "read",
      "operation": "query.delivery.current",
      "inputBindings": [
        {
          "controlId": "presentation.report-workspace-deviceId",
          "input": "deviceId",
          "valueFrom": "currentContext.deviceId",
          "declaredType": "text"
        },
        {
          "controlId": "presentation.report-workspace-reportId",
          "input": "reportId",
          "valueFrom": "currentContext.reportId",
          "declaredType": "text or null",
          "default": null
        }
      ],
      "result": "Declared query projection only; state/rule associations remain dependencyRefs."
    },
    {
      "controlId": "report-workspace-review.history",
      "event": "read",
      "operation": "query.review.history",
      "inputBindings": [
        {
          "controlId": "presentation.report-workspace-deviceId",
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

Sources: `source.cr-02`.

## Sources

| Reference | Definition |
| --- | --- |
| source.opening | {"name":"Opening request","summary":"Continue the existing diagnostic agent with appearance inspection.","contract":"Preserve the original request verbatim and its English interpretation. The attached standard is received with this project.","sourceRefs":[],"kind":"Authored opening target","originalText":"We already have an agent that collects iPhone hardware information and performs functional tests using the ecoATM standard. We need a web app that receives its results, checks each phone’s appearance from photos, and sends the result for human final approval. The ecoATM standard is attached.","artifactPath":"agent-v1/ui/design-preview/storyboard/03-proposal.html","designBasis":"docs/case-studies/galaxy-inspection/storyline/2026-11-28/STORYLINE.md"} |
| source.ecoatm | {"name":"ecoATM standard","summary":"Attached RPG triage standard.","contract":"Use the actual pinned document and applicable clauses. No unverified standard revision or iOS-specific supplier branch is invented.","sourceRefs":[],"kind":"Attached project source","title":"ecoATM RPG Triage Grading Standards","file":"assets/ecoatm-standard.pdf","pdfPages":9,"sha256":"b4fef4fdc392117f9f462f93f26d43bded2a05a3b1fb028618603ed2ef877b99","sharedKnowledgeStatus":"Not published to shared Knowledge"} |
| source.appearance-scope | {"name":"Appearance responsibility boundary","summary":"Separate supplied diagnostics from appearance inspection.","contract":"Preserve iPhone appearance-only responsibility and source boundaries. S3 adds explicit batches, immutable approved-report handoff and independent device delivery while retaining CR-01 reviews, grounded adjudication and separate human final approval. It does not introduce new hardware or functional tests.","sourceRefs":["source.opening","source.cr-01","source.cr-02"],"kind":"Project scope guidance","artifactPath":"project_knowledge/galaxy-phone-inspection/appearance-scope.md","selectedSections":["Standard applicability","Upstream record contract","Fixture status"]} |
| source.upstream-fixture | {"name":"Synthetic upstream input fixtures","summary":"Prepared iPhone hardware and functional observations.","contract":"These are simulated inputs, not physical measurements, imported Phonecheck records, phone photographs or observed agent judgments. The fixture collection is not an S1 batch feature.","sourceRefs":["source.appearance-scope"],"kind":"Authored synthetic inputs","artifactPath":"project_knowledge/galaxy-phone-inspection/fixtures/ios-appearance-upstream-v2.json","fixtureSchema":"aisep-appearance-upstream-fixtures/2","realMeasurement":false,"publicModelProfile":"CPU/GPU/chip describe a pinned published iPhone 13 model profile, not measured unit performance."} |
| source.clarification | {"name":"Clarified capture and report choices","summary":"Saved photos, targeted evidence requests and separated report sections.","contract":"These are authored story choices. Suggested front, back and edge views, plus a lit-screen view where applicable, are a design proposal rather than an ecoATM capture mandate.","sourceRefs":["source.opening"],"kind":"Authored clarification target","artifactPath":"agent-v1/ui/design-preview/storyboard/03-proposal.html","receipt":{"origin":"authored story receipt","observedSubmission":false,"answers":{"photoInput":"Upload saved photos","insufficientEvidence":"Ask for another photo; affected findings remain unknown.","reportContent":"Appearance findings, the human decision and a separate supplied upstream summary."}}} |
| source.design-contract | {"name":"S1 engineering and interface contract","summary":"Readable fields, authority, evidence history and verifiable UI bindings.","contract":"Engineering defaults are authored AI proposals. They express intended behavior and never certify production authorization, persistence or model execution.","sourceRefs":["source.opening","source.clarification"],"kind":"Authored engineering proposal","artifactPaths":["LANGUAGE.md","docs/ui/DESIGN.md","agent-v1/ui/design-preview/storyboard/proposal-prototype.js"]} |
| source.ecoatm-power | {"name":"Supplied functional prerequisites","summary":"Retain observed power and illumination facts.","contract":"Actual powers-on and display illumination are distinct from a supplier Power Y label. The appearance agent does not repeat these tests.","sourceRefs":["source.ecoatm"],"pdfPages":[4,7,8],"clauseAnchors":["clause.ecoatm.power"],"interpretationStatus":"pending_review"} |
| source.ecoatm-lcd | {"name":"Visible display criteria","summary":"Use illuminated-screen evidence and preserve supplier exceptions.","contract":"LCD source conditions and exceptions remain clause-specific. A dark still photo cannot establish failure to illuminate; Pinky Tool size claims require attributable physical or calibrated evidence.","sourceRefs":["source.ecoatm"],"pdfPages":[5,6,7],"clauseAnchors":["clause.ecoatm.lcd-y","clause.ecoatm.lcd-y-continued","clause.ecoatm.lcd-n"],"interpretationStatus":"pending_review"} |
| source.ecoatm-mechanical | {"name":"Visible housing criteria","summary":"Assess glass, housing, edges, bend, buttons and lens appearance within source scope.","contract":"Preserve distinctions between chips and cracks, acceptable lens cracks, paint delamination and housing separation. SIM-tool insertion and conditional bend exemptions need their specific supported prerequisites.","sourceRefs":["source.ecoatm"],"pdfPages":[8,9],"clauseAnchors":["clause.ecoatm.mechanical-y","clause.ecoatm.mechanical-n"],"interpretationStatus":"pending_review"} |
| external.upstream-agent | {"name":"Upstream diagnostic agent","summary":"Existing owner of hardware collection and functional testing.","contract":"Supply device-linked records, sessions, attributable observations and revision identity. This preview declares a handoff contract and has no live upstream or Phonecheck integration.","sourceRefs":["source.opening","source.upstream-fixture"],"kind":"External actor and source boundary","integrationStatus":"Proposed contract; not connected"} |
| source.cr-01 | {"name":"CR-01 independent review policy","summary":"Authored feedback and the two supplied clarification answers.","contract":"User-confirmed project policy in the authored story. It changes review cardinality, visibility and adjudication authority; it does not change ecoATM criteria, functional tests or batch scope.","sourceRefs":["source.opening","source.design-contract","source.appearance-scope"],"kind":"Authored requirement-change receipt","originalText":"Each phone needs two independent administrator reviews. If their decisions differ, a senior administrator should make the final decision.","selectedRegion":"Prototype / Device detail / Review","answers":{"peerVisibility":"After both submit","seniorIdentity":"A separate Senior Administrator, different from both reviewers and the evidence author"},"artifactPath":"docs/case-studies/galaxy-inspection/storyline/2026-11-28/REQUIREMENT-CHANGE.md","targetManifest":"docs/case-studies/galaxy-inspection/storyline/2026-11-28/target-artifacts.json","historicalAnchor":"Retained r4 preserves Power/LCD/Mechanicals opinion categories; this appearance-only target does not claim new functional tests.","observedSubmission":false} |
| source.cr-02 | {"name":"CR-02 independent device delivery","summary":"Authored complete feedback and fixed batch-delivery story answers.","contract":"Extend the existing appearance/review workflow with explicit batch membership, immutable reports, per-device delivery, selective invalidation and proven component-opinion carry-forward. Preserve independent review and separate explicit human final approval. No earlier Batch or Delivery page is asserted.","sourceRefs":["source.cr-01","source.appearance-scope","source.design-contract"],"kind":"Authored requirement-change receipt","originalText":"Completed phones should be deliverable even when other phones in the batch are still waiting for evidence or review.","selectedRegion":null,"answers":{"deliveryAuthority":"Senior reviewer","handoff":"Approved report; retain attributable photo references."},"reportCreationAuthority":{"role":"role.senior-reviewer","origin":"ai-decided","rationale":"Use the same explicit final-approval role for approved-report creation and handoff in this authored target. Delivery authority is user-confirmed; report-creation authority is an implementation default and not attributed to that answer."},"authoredProjection":"S2 -> S3","retainedNativeComparison":{"before":"S2B / r10","after":"S3 / r11","beforeHash":"5ae65ca366345a5b61a4db2f79cc3b1941b4d61df504dd470b4260a0d2c93ec0","afterHash":"501e59f7b8ca5ad5479433bc6f4d4f08b4ddff7b31bd26051c2bd55683d1e80c","beforePath":"experiments/galaxy-complete-2026-11-25/run-06/data/projects/p_20261125_850ae8/dsl/requirement-space/revisions/space-10.json","afterPath":"experiments/galaxy-complete-2026-11-25/run-06/data/projects/p_20261125_850ae8/dsl/requirement-space/revisions/space-11.json","candidatePath":"experiments/galaxy-complete-2026-11-25/run-06/data/projects/p_20261125_850ae8/dsl/requirement-space/evolution-candidates/structural/change-817c68aab7fba007864f2b7e.json","interveningRefinementsNotImported":true},"nativeStorageOwner":"entity.inspection fields","nativeFieldNames":["proposalBindings","opinionCarries","batches","batchMembers","reports","deliveries"],"nativeAuthorityBoundary":"Retained native createReport/deliverPhone actions use Administrator. The authored story uses user-confirmed Senior reviewer delivery and AI-decided Senior reviewer report creation. Native action guards remain historical evidence, not observed implementation of these target choices.","artifactPath":"docs/case-studies/galaxy-inspection/storyline/2026-11-28/REQUIREMENT-CHANGE.md","targetManifest":"docs/case-studies/galaxy-inspection/storyline/2026-11-28/target-artifacts.json","observedSubmission":false} |

## Artifact interpretation

- Human-readable field and record contracts, not executable native AST declarations.
- Expected allowed / denied outcomes are authored acceptance obligations. No actual output or verification pass is recorded here.
- Project policy defines iPhone scope and human approval; ecoATM defines applicable supplier criteria. Engineering defaults do not become supplier rules.
- The attached PDF is a project source. Uploading it does not publish it to shared Knowledge.
- S3 is an authored S2 -> S3 review projection, not a production revision/hash. Native retained CR-02 compares S2B/r10 -> S3/r11 and includes intervening refinements absent from this S2 projection. Conversation owns candidate/adoption status. This definition establishes no production adoption or execution; S2 remains immutable.
- A prior component opinion is not silently current. Its original bytes, reviewer and consumed basis remain historical; a separate explicit validated own-opinion carry link can establish that unchanged component on the exact target basis. Two distinct complete effective current review accounts remain mandatory.

Prototype and source limitations remain available in `previewLimitations` in the unchanged JSON.
