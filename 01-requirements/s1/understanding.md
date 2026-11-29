# S1: current understanding

This reading view follows [S1.json](S1.json). The JSON is the complete structured artifact; its source references and metadata are retained.

## Responsibility and boundaries

**Platform:** Web

**Devices:** iPhones / iOS

**Responsibility:** Receive an upstream diagnostic agent record and continue with per-phone appearance inspection.

**Input boundary:** Hardware collection and functional tests belong to the upstream agent; received observations remain attributable and read-only.

**Output boundary:** A supported human-approved appearance result with a separate upstream summary; no full diagnostic, full RPG grade or commercial acceptance is implied.

**Review policy:** One Senior reviewer records the S1 appearance review and explicit final approval.

**Deferred at this stage:** Two independent reviewers, Conflict adjudication, Batch handling, Delivery workflow.

## Clarified choices

- **photoInput:** Upload saved photos
- **insufficientEvidence:** Ask for another photo; affected findings remain unknown.
- **reportContent:** Appearance findings, the human decision and a separate supplied upstream summary.

## Requirement structure

| Category | Declarations |
| --- | --- |
| Roles | 2 |
| State and records | 11 |
| Commands | 6 |
| Queries | 7 |
| Invariants | 11 |
| Qualities | 4 |
| Acceptance conditions | 11 |
| Presentation | 3 |

There are 13 scenario definitions and 10 source nodes in addition to the eight semantic categories. Scenarios are described in [scenarios.md](scenarios.md).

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

`role.senior-reviewer` — Review every required appearance area and explicitly approve the result.

One authenticated Senior reviewer records the S1 review and final approval. A review does not automatically approve, and human authority cannot replace missing evidence.

**Responsibilities:**

- View current evidence and supplied context
- Request missing evidence
- Accept or revise each supported finding
- Record note and appearance summary
- Give explicit final approval

Sources: `source.opening`, `source.design-contract`.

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
| status | enum: awaiting-photos \| awaiting-assessment \| evidence-requested \| ready-for-review \| reviewed \| approved \| stale | True | False | Derived from evidence, current candidate, review and approval; not freely editable. Default: "awaiting-photos" |

Related records: `state.upstream-context`, `state.photo-evidence`.

Sources: `source.opening`, `source.upstream-fixture`.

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
| requestedBy | trusted actor identity | True | False | Inspector or Senior reviewer requesting evidence. |
| requestedAt | timestamp text | True | False | Request time. |
| note | text | True | False | Additional request explanation. Default: "" |
| status | enum: awaiting-evidence \| evidence-received \| resolved | True | False | Received evidence still requires assessment before the gap can resolve. |
| receivedEvidenceIds | list of text | True | False | Actual later supplied evidence; never populated by request alone. Default: [] |

Related records: `state.device`, `state.appearance-finding`, `state.photo-evidence`.

Sources: `source.clarification`, `source.appearance-scope`.

### Human review decision

`state.review-decision` — One Senior reviewer decision for every required appearance area.

Save current-basis area decisions, revised finding text where needed, a non-empty note and an appearance summary. Preserve earlier reviews. A saved review does not itself finalize the phone.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| reviewId | text | True | False | Automatically allocated immutable review identity. |
| deviceId | text | True | False | Reviewed phone. |
| reviewerId | trusted Senior reviewer identity | True | False | Authenticated human account. |
| candidateId | text | True | False | Reviewed proposal identity. |
| basis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId | True | False | Current basis reviewed by this person. |
| decisions | list of record: finding ID, area, decision accept/revise, revised text, evidence references | True | False | One decision per required area; revised text is required when decision is revise. |
| note | non-empty text | True | False | Required reviewer rationale. |
| appearanceOutcome | non-empty text | True | False | Human-reviewed appearance summary. |
| reviewedAt | timestamp text | True | False | Actual review submission time. |
| current | bool | True | False | Derived freshness; prior reviews remain audit history. |
| finalApproval | approval reference or null | True | True | Separate explicit approval record, not auto-filled when a review is saved. Default: null |
| authorityEvidence | record: actorId, decisionRole, deviceAccessReference, authorizationTime | True | False | Retained trusted authority evidence for this original decision; historical role evidence never grants current operation access. |

Related records: `state.device`, `state.appearance-candidate`, `state.appearance-finding`, `state.photo-evidence`, `state.upstream-context`, `state.final-approval`.

Sources: `source.opening`, `source.design-contract`.

### Explicit human final approval

`state.final-approval` — Separate approval of a saved supported current review.

Only the authenticated Senior reviewer may approve. Required findings must be resolved and supported on the current basis; old approval remains historical after relevant input changes.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| approvalId | text | True | False | Automatically allocated immutable approval identity. |
| deviceId | text | True | False | Approved phone. |
| reviewId | text | True | False | Saved current review being approved. |
| approvedBy | trusted Senior reviewer identity | True | False | Approving human account. |
| approvedAt | timestamp text | True | False | Actual explicit approval time. |
| basis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId | True | False | Exact approved basis. |
| current | bool | True | False | Derived validity for the current phone inputs. |
| authorityEvidence | record: actorId, decisionRole, deviceAccessReference, authorizationTime | True | False | Retained trusted authority evidence for this original decision; historical role evidence never grants current operation access. |

Related records: `state.device`, `state.review-decision`, `state.appearance-candidate`, `state.photo-evidence`, `state.upstream-context`.

Sources: `source.opening`, `source.design-contract`.

### Final appearance result

`state.appearance-report` — Human-approved appearance section and separate supplied upstream summary.

This is the per-phone result represented in the S1 detail view, not a later batch/report/delivery subsystem. Retain upstream attribution and unknown values; suppress a stale result as the current approved result.

| Field | Type | Required | Nullable | Meaning |
| --- | --- | --- | --- | --- |
| resultId | text | True | False | Automatically allocated per-phone result identity. |
| deviceId | text | True | False | Phone identity. |
| appearanceFindings | list of reviewed supported appearance findings | True | False | Area decisions with evidence and criterion references. |
| humanDecision | record: review ID, approval ID, reviewer, summary, note, time | True | False | Explicit approved human result. |
| upstreamSummary | read-only supplied hardware/functional records | True | False | Separately labeled upstream facts with origin, units, unknown and synthetic markers. |
| basis | record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId | True | False | Current result basis. |
| current | bool | True | False | False after relevant input changes; history remains retained. |
| fullRpgGrade | null | True | True | Unavailable in this appearance-only S1 contract. Default: null |

Related records: `state.device`, `state.appearance-finding`, `state.review-decision`, `state.final-approval`, `state.upstream-context`.

Sources: `source.clarification`, `source.appearance-scope`.

### Per-phone evidence and decision history

`state.audit-history` — Retain attributable versions and operation outcomes.

Append changes instead of overwriting evidence, upstream revisions, reviews and approvals. Past records do not authorize the current result.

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

Related records: `state.device`, `state.upstream-context`, `state.photo-evidence`, `state.review-decision`, `state.final-approval`, `state.appearance-report`.

Sources: `source.design-contract`, `source.appearance-scope`.

## Commands

### Receive upstream results

`command.receive-upstream` — Accept an attributable record from the existing diagnostic agent.

Validate phone identity, session, typed observations and provenance; preserve the original source and prior revisions. A revised relevant prerequisite makes dependent judgments stale.

**Actors:** `external.upstream-agent`.

**Reads:** `state.device`, `state.upstream-context`, `state.supplied-observation`, `state.appearance-finding`.

**Writes:** `state.device`, `state.upstream-context`, `state.supplied-observation`, `state.appearance-candidate`, `state.appearance-finding`, `state.review-decision`, `state.final-approval`, `state.appearance-report`, `state.audit-history`.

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

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "The trusted integration identity is not authorized to supply this phone record."}
- {"code": "UPSTREAM_IDENTITY_MISMATCH", "when": "Record, session and phone do not identify the same device."}
- {"code": "UPSTREAM_CONTRACT_INVALID", "when": "Required identity, value state, provenance or explicit typed meaning is absent."}
- {"code": "UPSTREAM_REVISION_CONFLICT", "when": "The same device/record/revision carries different payload bytes or hash; reject without overwriting the retained source."}
- {"code": "STALE_UPSTREAM_REVISION", "when": "The correction does not replace the expected current record."}
- {"code": "GOVERNED_REOPEN_REQUIRED", "when": "A relevant new revision would replace an approved basis without a governed reopen."}

Sources: `external.upstream-agent`, `source.upstream-fixture`, `source.design-contract`.

### Upload saved photos

`command.upload-photos` — Attach or replace an original image for the selected phone.

Accept actual supported image bytes, keep source/author/revision and invalidate dependent judgments. Uploading a file does not execute appearance analysis or create an inspection finding.

**Actors:** `role.phone-inspector`.

**Reads:** `state.device`, `state.photo-evidence`, `state.appearance-finding`, `state.evidence-gaps`.

**Writes:** `state.device`, `state.photo-evidence`, `state.evidence-gaps`, `state.appearance-candidate`, `state.appearance-finding`, `state.review-decision`, `state.final-approval`, `state.appearance-report`, `state.audit-history`.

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

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "The trusted actor is not an authorized Inspector."}
- {"code": "PHOTO_INVALID", "when": "The file is unsupported, undecodable or violates the declared upload limit."}
- {"code": "STALE_EVIDENCE_REVISION", "when": "The photo would overwrite a newer evidence basis."}
- {"code": "GOVERNED_REOPEN_REQUIRED", "when": "A relevant replacement would change an approved phone basis without a governed reopen."}

Sources: `source.clarification`, `source.design-contract`.

### Inspect appearance

`command.inspect-appearance` — Propose per-area observations from current phone photos and relevant context.

Use source-backed visual criteria and attributable prerequisites. Preserve unknown findings and evidence gaps; do not generate functional observations, unsupported measurements or final human approval.

**Actors:** `role.phone-inspector`.

**Reads:** `state.device`, `state.upstream-context`, `state.supplied-observation`, `state.photo-evidence`, `state.appearance-candidate`, `state.review-decision`, `state.final-approval`, `source.ecoatm-lcd`, `source.ecoatm-mechanical`, `source.ecoatm-power`.

**Writes:** `state.device`, `state.appearance-candidate`, `state.appearance-finding`, `state.evidence-gaps`, `state.review-decision`, `state.final-approval`, `state.appearance-report`, `state.audit-history`.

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

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "The trusted actor is not authorized to inspect this phone."}
- {"code": "PHOTO_EVIDENCE_REQUIRED", "when": "No actual phone image supports the requested inspection."}
- {"code": "STALE_BASIS", "when": "The requested phone basis changed before the proposal can be recorded."}
- {"code": "GOVERNED_REOPEN_REQUIRED", "when": "The operation would replace an approved candidate without a governed reopen."}

Sources: `source.appearance-scope`, `source.ecoatm-lcd`, `source.ecoatm-mechanical`.

### Ask for another photo

`command.request-photo` — Record a targeted evidence request.

A request has no photo bytes and cannot resolve a finding. Keep affected findings unknown; unrelated supported findings remain available.

**Actors:** `role.phone-inspector`, `role.senior-reviewer`.

**Reads:** `state.device`, `state.evidence-gaps`, `state.appearance-candidate`, `state.appearance-finding`, `state.final-approval`.

**Writes:** `state.device`, `state.evidence-gaps`, `state.appearance-candidate`, `state.appearance-finding`, `state.review-decision`, `state.final-approval`, `state.appearance-report`, `state.audit-history`.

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

- Trusted Inspector or Senior reviewer has access to the selected phone.
- The request identifies the affected evidence need.
- Rejecting existing support for an approved phone requires a governed reopen; merely requesting an optional extra view does not replace its approved basis.

**Effects**

- Append an awaiting-evidence request without inserting a photo or advancing photo evidence revision.
- Missing findings remain unknown; if existing support is explicitly rejected, invalidate only the listed dependent findings, mark the dependent current candidate incomplete/stale and invalidate its dependent review/approval/current result.
- An optional extra-photo request alone does not erase already supported observations.
- Preserve original images and unrelated supported observations.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "The trusted actor cannot request evidence."}
- {"code": "EVIDENCE_REQUEST_INVALID", "when": "The requested view or affected phone context is missing."}
- {"code": "GOVERNED_REOPEN_REQUIRED", "when": "The request rejects support for an approved basis without a governed reopen."}

Sources: `source.clarification`, `source.design-contract`.

### Review appearance candidate

`command.review-candidate` — Save one human decision for every required area.

One Senior reviewer accepts or revises supported findings, adds a required note and appearance outcome, and saves the current-basis review. A revision needs its own text and evidence; no vote can manufacture missing evidence.

**Actors:** `role.senior-reviewer`.

**Reads:** `state.device`, `state.appearance-candidate`, `state.appearance-finding`, `state.photo-evidence`, `state.upstream-context`, `state.evidence-gaps`, `state.review-decision`, `state.final-approval`, `source.ecoatm`.

**Writes:** `state.device`, `state.review-decision`, `state.final-approval`, `state.appearance-report`, `state.audit-history`.

**Input contract**

```json
{
  "deviceId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "The selected iPhone identity; never inferred from the selected table row alone."
  },
  "candidateId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Current proposal identity."
  },
  "expectedBasis": {
    "type": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId",
    "required": true,
    "nullable": false,
    "description": "Basis actually reviewed."
  },
  "decisions": {
    "type": "list of record: finding ID, accept/revise, revised text, supporting evidence",
    "required": true,
    "nullable": false,
    "description": "Complete per-area decisions; revised text required for revise."
  },
  "note": {
    "type": "non-empty text",
    "required": true,
    "nullable": false,
    "description": "Required reviewer rationale."
  },
  "appearanceOutcome": {
    "type": "non-empty text",
    "required": true,
    "nullable": false,
    "description": "Human appearance summary."
  }
}
```

**Preconditions**

- Trusted Senior reviewer role is authorized.
- The candidate and required evidence are current and supported.
- Every required area has a decision, each revision has text/evidence, and note/summary are non-empty.
- Revising an already approved phone requires a governed reopen before a replacement review can be submitted.

**Effects**

- Append an immutable review with actor, basis, area decisions, note and time.
- Supersede the previous current review, mark its dependent current approval/result historical or stale, and preserve every original record.
- Make explicit final approval available for the replacement review without performing it.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "An Inspector or another unauthorized actor attempts review."}
- {"code": "REVIEW_INCOMPLETE", "when": "An area, revised text, required note or appearance summary is missing."}
- {"code": "EVIDENCE_UNRESOLVED", "when": "A required conclusion lacks support."}
- {"code": "STALE_BASIS", "when": "The review refers to an outdated candidate or evidence basis."}
- {"code": "GOVERNED_REOPEN_REQUIRED", "when": "A replacement review would revise an approved phone without a governed reopen."}

Sources: `source.opening`, `source.design-contract`.

### Give human final approval

`command.final-approve` — Explicitly approve the saved supported current appearance review.

Only an authenticated Senior reviewer can finalize. Verify the phone, current candidate and review basis, resolved evidence and attribution; the recorded upstream summary remains separate.

**Actors:** `role.senior-reviewer`.

**Reads:** `state.device`, `state.appearance-candidate`, `state.appearance-finding`, `state.review-decision`, `state.photo-evidence`, `state.evidence-gaps`, `state.upstream-context`, `source.ecoatm`.

**Writes:** `state.device`, `state.review-decision`, `state.final-approval`, `state.appearance-report`, `state.audit-history`.

**Input contract**

```json
{
  "deviceId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "The selected iPhone identity; never inferred from the selected table row alone."
  },
  "reviewId": {
    "type": "text",
    "required": true,
    "nullable": false,
    "description": "Saved review explicitly being approved."
  },
  "expectedBasis": {
    "type": "record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId",
    "required": true,
    "nullable": false,
    "description": "The supported basis the human intends to approve."
  }
}
```

**Preconditions**

- Trusted Senior reviewer identity is authorized.
- A complete saved human review exists for the exact current phone basis.
- All required appearance findings and physical/functional prerequisites are supported; no required evidence gap remains.

**Effects**

- Append an explicit approval and current per-phone appearance result atomically.
- Record reviewer, note, source/evidence basis and approval time.
- Keep upstream results in a separately attributed section; full RPG remains unavailable.
- Retain prior decisions and never retroactively approve changed evidence.

**Errors**

- {"code": "ROLE_NOT_ALLOWED", "when": "The actor is not an authenticated Senior reviewer."}
- {"code": "REVIEW_REQUIRED", "when": "No complete current review has been saved."}
- {"code": "EVIDENCE_UNRESOLVED", "when": "Required findings or prerequisites remain unsupported."}
- {"code": "STALE_BASIS", "when": "A relevant input changed after review."}
- {"code": "ALREADY_APPROVED", "when": "The same approval is submitted again; no duplicate final record may be appended."}

Sources: `source.opening`, `source.clarification`, `source.design-contract`.

## Queries

### View phones

`query.device.board` — Browse supplied iPhones and their current inspection status.

Read-only phone list with explicit access, search, status filter, projection and stable ordering. Preview role selection is not production row authorization.

```json
{
  "actors": [
    "role.phone-inspector",
    "role.senior-reviewer"
  ],
  "reads": [
    "state.device",
    "state.photo-evidence",
    "state.review-decision",
    "state.final-approval"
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
      "description": "Current supported workflow status."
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
      "role.senior-reviewer"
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

Sources: `source.design-contract`.

### View supplied context

`query.device.context` — Inspect read-only hardware parameters and functional observations.

Display source record/session/revision, original field meaning, units, known state and origin. Never convert a generic pass into an ecoATM outcome.

```json
{
  "actors": [
    "role.phone-inspector",
    "role.senior-reviewer"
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
      "role.senior-reviewer"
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

Sources: `source.appearance-scope`, `source.upstream-fixture`.

### View photos and requests

`query.device.evidence` — Inspect current photos and outstanding evidence needs.

Requests and received files are different records. Old files remain history; standard drawings and placeholders retain their source labels.

```json
{
  "actors": [
    "role.phone-inspector",
    "role.senior-reviewer"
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
      "role.senior-reviewer"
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

Sources: `source.clarification`, `source.design-contract`.

### View appearance findings

`query.appearance.current` — Read current per-area proposals and unresolved dependencies.

Keep visible condition, criterion interpretation, support and uncertainty distinct. An authored sample candidate remains labeled as a sample.

```json
{
  "actors": [
    "role.phone-inspector",
    "role.senior-reviewer"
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
      "role.senior-reviewer"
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

Sources: `source.appearance-scope`, `source.design-contract`.

### View current review

`query.review.current` — Read saved area decisions and whether explicit approval is available.

Eligibility is derived from current evidence and trusted role policy. The S1 policy does not introduce later peer-opinion isolation.

```json
{
  "actors": [
    "role.phone-inspector",
    "role.senior-reviewer"
  ],
  "reads": [
    "state.review-decision",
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
    "reviewId": {
      "type": "text or null",
      "required": true,
      "nullable": true,
      "description": "Saved current review identity."
    },
    "decisions": {
      "type": "list of per-area decisions",
      "required": true,
      "nullable": false,
      "description": "Accepted/revised finding and rationale."
    },
    "note": {
      "type": "text or null",
      "required": true,
      "nullable": true,
      "description": "Saved reviewer note."
    },
    "appearanceOutcome": {
      "type": "text or null",
      "required": true,
      "nullable": true,
      "description": "Human appearance summary."
    },
    "approvalAvailable": {
      "type": "bool",
      "required": true,
      "nullable": false,
      "description": "Eligibility for the trusted actor; client rendering is advisory."
    },
    "unavailableReasons": {
      "type": "list of text",
      "required": true,
      "nullable": false,
      "description": "Missing review, incomplete evidence, stale basis or unauthorized role."
    }
  },
  "resultType": "zero or one review workspace record",
  "visibility": [
    "Require phone access.",
    "Final-approval control is available only to an eligible Senior reviewer."
  ],
  "orderBy": [
    "Current review only"
  ],
  "pure": true,
  "authorization": {
    "identity": "trusted authenticated actor",
    "allowedActors": [
      "role.phone-inspector",
      "role.senior-reviewer"
    ],
    "visibility": [
      "Require phone access.",
      "Final-approval control is available only to an eligible Senior reviewer."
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

Sources: `source.design-contract`.

### View prior review records

`query.review.history` — Read retained evidence/review/approval history for the phone.

Past records preserve their original basis and do not authorize approval of replacement evidence. This is an audit read, never an implicit restore operation.

```json
{
  "actors": [
    "role.phone-inspector",
    "role.senior-reviewer"
  ],
  "reads": [
    "state.audit-history",
    "state.review-decision",
    "state.final-approval",
    "state.photo-evidence"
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
      "type": "list of immutable review records",
      "required": true,
      "nullable": false,
      "description": "Original actor, area decisions, note, time and basis."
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
    }
  },
  "resultType": "ordered phone history records",
  "visibility": [
    "Require phone history access.",
    "Preserve historical identities and label stale records."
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
      "role.senior-reviewer"
    ],
    "visibility": [
      "Require phone history access.",
      "Preserve historical identities and label stale records."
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

Sources: `source.design-contract`, `source.appearance-scope`.

### View approved appearance result

`query.appearance.report` — Read the current approved result and separate upstream summary.

Return a current approved result only when its basis remains valid. Do not relabel a candidate, historical review or generic vendor pass as a finalized result.

```json
{
  "actors": [
    "role.phone-inspector",
    "role.senior-reviewer"
  ],
  "reads": [
    "state.appearance-report",
    "state.final-approval",
    "state.review-decision",
    "state.upstream-context"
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
    "Exclude stale/unapproved results from the current approved projection while preserving history."
  ],
  "orderBy": [
    "Current approved result only"
  ],
  "pure": true,
  "previewGap": "S1 shows the approval summary and supplied context in the phone detail; it does not implement a separate report page or export.",
  "authorization": {
    "identity": "trusted authenticated actor",
    "allowedActors": [
      "role.phone-inspector",
      "role.senior-reviewer"
    ],
    "visibility": [
      "Require phone access.",
      "Exclude stale/unapproved results from the current approved projection while preserving history."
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

Sources: `source.clarification`, `source.design-contract`.

## Invariants

### Appearance-only responsibility

`rule.appearance-boundary` — Do not repeat diagnostics or infer dynamic function from still photos.

Every appearance finding has appearance-only scope; supplied functional facts retain upstream origin and physical claims reference attributable physical evidence.

```json
{
  "constrains": [
    "command.inspect-appearance",
    "command.review-candidate",
    "command.final-approve"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every appearance finding has appearance-only scope; supplied functional facts retain upstream origin and physical claims reference attributable physical evidence.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.appearance-scope`, `source.ecoatm-power`.

### Unknown until supported

`rule.evidence-supported` — Missing or unclear evidence keeps affected findings unknown.

Every supported required finding resolves to current attributable evidence and prerequisites; a finding with a missing required dependency has an unknown outcome.

```json
{
  "constrains": [
    "command.inspect-appearance",
    "command.review-candidate",
    "command.final-approve"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every supported required finding resolves to current attributable evidence and prerequisites; a finding with a missing required dependency has an unknown outcome.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.clarification`, `source.appearance-scope`.

### Use the current phone basis

`rule.current-basis` — Findings, review and approval share the exact current relevant input basis.

Every current finding, review and approval references its exact current relevant device, source, evidence and candidate basis; historical records are not current authorization.

```json
{
  "constrains": [
    "command.receive-upstream",
    "command.upload-photos",
    "command.review-candidate",
    "command.final-approve"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every current finding, review and approval references its exact current relevant device, source, evidence and candidate basis; historical records are not current authorization.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.appearance-scope`, `source.design-contract`.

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
    "query.appearance.report"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every stored human decision and approval contains an attributable actor and retained authority evidence for its declared decision role and device access at recording time.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.design-contract`.

### Keep one physical phone and session

`rule.device-association` — Never mix records, photos or judgments from different phones.

Every source, evidence, finding and decision reference resolves to the same physical phone and acquisition session as its owning record.

```json
{
  "constrains": [
    "command.receive-upstream",
    "command.upload-photos",
    "command.review-candidate",
    "command.final-approve"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every source, evidence, finding and decision reference resolves to the same physical phone and acquisition session as its owning record.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.appearance-scope`, `source.upstream-fixture`.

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
    "command.final-approve"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Each supported criterion finding references an applicable pinned source interpretation and its satisfied prerequisites and exceptions; the appearance result has no unsupported full RPG grade.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.ecoatm-lcd`, `source.ecoatm-mechanical`.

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

### Review every required area

`rule.review-complete` — Required decisions, revision text, note and summary precede approval.

Every current final approval references complete current required-area decisions, non-empty revision text where revised, rationale and an appearance-only conclusion.

```json
{
  "constrains": [
    "command.review-candidate",
    "command.final-approve"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every current final approval references complete current required-area decisions, non-empty revision text where revised, rationale and an appearance-only conclusion.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.opening`, `source.design-contract`.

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
    "query.review.history"
  ],
  "semantics": "valid-state-predicate",
  "predicate": "Every retained audit reference resolves to its immutable original source or decision record and content digest; historical identities remain resolvable and unique.",
  "operationPolicyLocation": "Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate."
}
```

Sources: `source.design-contract`.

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

`acceptance.supported-approval` — A supported phone reaches approval through one separate human review.

The happy path must save a current per-area review before explicit final approval and preserve separated supplied context.

```json
{
  "targets": [
    "command.inspect-appearance",
    "command.review-candidate",
    "command.final-approve",
    "query.appearance.report"
  ],
  "scenarioRefs": [
    "scenario.supported-approval"
  ],
  "given": "An attributable upstream record and sufficient current phone evidence.",
  "when": "The Inspector inspects and one Senior reviewer saves area decisions, note and summary, then explicitly approves.",
  "then": [
    "Current approved appearance result is available.",
    "Upstream tests remain separate and unchanged.",
    "No full RPG result is generated."
  ],
  "observedResult": null
}
```

Sources: `source.opening`, `source.clarification`.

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

`acceptance.inspector-refusal` — The service refuses review or approval outside the Senior reviewer role.

Test the trusted service authorization independently of the preview role selector.

```json
{
  "targets": [
    "command.review-candidate",
    "command.final-approve",
    "rule.trusted-authority"
  ],
  "scenarioRefs": [
    "scenario.inspector-refusal"
  ],
  "given": "A valid supported appearance candidate and an authenticated Inspector.",
  "when": "That Inspector attempts review or final approval.",
  "then": [
    "Both operations are denied with ROLE_NOT_ALLOWED.",
    "Persistent state is unchanged."
  ],
  "observedResult": null
}
```

Sources: `source.design-contract`.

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
  "given": "Supported current findings and a Senior reviewer.",
  "when": "A review omits an area, revised text, note or appearance summary.",
  "then": [
    "Each incomplete submission is denied with REVIEW_INCOMPLETE.",
    "No final approval or incomplete saved review is created."
  ],
  "observedResult": null
}
```

Sources: `source.design-contract`.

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

## Presentation

### Phone list bindings

`presentation.device-list` — Bind the existing Devices preview to the declared phone query.

These mappings describe the actual local S1 list. They do not establish a production query connection or authenticated row access.

```json
{
  "reads": [
    "state.device",
    "state.photo-evidence"
  ],
  "commands": [],
  "queries": [
    "query.device.board"
  ],
  "roles": [
    "role.phone-inspector",
    "role.senior-reviewer"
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

Sources: `source.design-contract`.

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
    "role.senior-reviewer"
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

Sources: `source.design-contract`.

### Human review and approval bindings

`presentation.review-workspace` — Bind area decisions, revised text, note, summary and separate approval.

The existing Review and Final approval sections demonstrate single-Senior-reviewer S1 behavior. Prior review display is historical; the role dropdown is simulation only.

```json
{
  "reads": [
    "state.review-decision",
    "state.final-approval",
    "state.appearance-report",
    "state.audit-history"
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
    "role.senior-reviewer"
  ],
  "regions": [
    {
      "elementId": "review",
      "label": "Area decisions, revised finding text, reviewer note, outcome and previous reviews",
      "bindsTo": [
        "command.review-candidate",
        "query.review.current",
        "query.review.history"
      ],
      "dependencyRefs": [
        "state.review-decision"
      ]
    },
    {
      "elementId": "final-review",
      "label": "Separate human final approval summary",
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
  "implementationStatus": "Local sample review records and approval interaction; no trusted authentication or persistent service",
  "previewGaps": [
    "The local role selector is not authenticated authorization.",
    "The preview keeps local review history but does not provide service restart readback.",
    "The result summary and supplied context share the phone detail; no separate report/export/batch page is implemented."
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
          "declaredType": "list of record: finding ID, accept/revise, revised text, supporting evidence"
        },
        {
          "controlId": "submit-review-note",
          "input": "note",
          "valueFrom": "form.note",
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
          "input": "reviewId",
          "valueFrom": "currentContext.reviewId",
          "declaredType": "text"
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
  "bindingBoundary": "Operational bindings target C/Q and their declared input variables X. State and rule references are explanatory dependencies, not dispatch targets."
}
```

Sources: `source.design-contract`.

## Sources

| Reference | Definition |
| --- | --- |
| source.opening | {"name":"Opening request","summary":"Continue the existing diagnostic agent with appearance inspection.","contract":"Preserve the original request verbatim and its English interpretation. The attached standard is received with this project.","sourceRefs":[],"kind":"Authored opening target","originalText":"We already have an agent that collects iPhone hardware information and performs functional tests using the ecoATM standard. We need a web app that receives its results, checks each phone’s appearance from photos, and sends the result for human final approval. The ecoATM standard is attached.","artifactPath":"agent-v1/ui/design-preview/storyboard/03-proposal.html","designBasis":"docs/case-studies/galaxy-inspection/storyline/2026-11-28/STORYLINE.md"} |
| source.ecoatm | {"name":"ecoATM standard","summary":"Attached RPG triage standard.","contract":"Use the actual pinned document and applicable clauses. No unverified standard revision or iOS-specific supplier branch is invented.","sourceRefs":[],"kind":"Attached project source","title":"ecoATM RPG Triage Grading Standards","file":"assets/ecoatm-standard.pdf","pdfPages":9,"sha256":"b4fef4fdc392117f9f462f93f26d43bded2a05a3b1fb028618603ed2ef877b99","sharedKnowledgeStatus":"Not published to shared Knowledge"} |
| source.appearance-scope | {"name":"Appearance responsibility boundary","summary":"Separate supplied diagnostics from appearance inspection.","contract":"Apply the appearance and provenance boundaries from this document. Its later dual-review and batch policy does not override this authored S1 single-review scope.","sourceRefs":["source.opening"],"kind":"Project scope guidance","artifactPath":"project_knowledge/galaxy-phone-inspection/appearance-scope.md","selectedSections":["Standard applicability","Upstream record contract","Fixture status"]} |
| source.upstream-fixture | {"name":"Synthetic upstream input fixtures","summary":"Prepared iPhone hardware and functional observations.","contract":"These are simulated inputs, not physical measurements, imported Phonecheck records, phone photographs or observed agent judgments. The fixture collection is not an S1 batch feature.","sourceRefs":["source.appearance-scope"],"kind":"Authored synthetic inputs","artifactPath":"project_knowledge/galaxy-phone-inspection/fixtures/ios-appearance-upstream-v2.json","fixtureSchema":"aisep-appearance-upstream-fixtures/2","realMeasurement":false,"publicModelProfile":"CPU/GPU/chip describe a pinned published iPhone 13 model profile, not measured unit performance."} |
| source.clarification | {"name":"Clarified capture and report choices","summary":"Saved photos, targeted evidence requests and separated report sections.","contract":"These are authored story choices. Suggested front, back and edge views, plus a lit-screen view where applicable, are a design proposal rather than an ecoATM capture mandate.","sourceRefs":["source.opening"],"kind":"Authored clarification target","artifactPath":"agent-v1/ui/design-preview/storyboard/03-proposal.html","receipt":{"origin":"authored story receipt","observedSubmission":false,"answers":{"photoInput":"Upload saved photos","insufficientEvidence":"Ask for another photo; affected findings remain unknown.","reportContent":"Appearance findings, the human decision and a separate supplied upstream summary."}}} |
| source.design-contract | {"name":"S1 engineering and interface contract","summary":"Readable fields, authority, evidence history and verifiable UI bindings.","contract":"Engineering defaults are authored AI proposals. They express intended behavior and never certify production authorization, persistence or model execution.","sourceRefs":["source.opening","source.clarification"],"kind":"Authored engineering proposal","artifactPaths":["LANGUAGE.md","docs/ui/DESIGN.md","agent-v1/ui/design-preview/storyboard/proposal-prototype.js"]} |
| source.ecoatm-power | {"name":"Supplied functional prerequisites","summary":"Retain observed power and illumination facts.","contract":"Actual powers-on and display illumination are distinct from a supplier Power Y label. The appearance agent does not repeat these tests.","sourceRefs":["source.ecoatm"],"pdfPages":[4,7,8],"clauseAnchors":["clause.ecoatm.power"],"interpretationStatus":"pending_review"} |
| source.ecoatm-lcd | {"name":"Visible display criteria","summary":"Use illuminated-screen evidence and preserve supplier exceptions.","contract":"LCD source conditions and exceptions remain clause-specific. A dark still photo cannot establish failure to illuminate; Pinky Tool size claims require attributable physical or calibrated evidence.","sourceRefs":["source.ecoatm"],"pdfPages":[5,6,7],"clauseAnchors":["clause.ecoatm.lcd-y","clause.ecoatm.lcd-y-continued","clause.ecoatm.lcd-n"],"interpretationStatus":"pending_review"} |
| source.ecoatm-mechanical | {"name":"Visible housing criteria","summary":"Assess glass, housing, edges, bend, buttons and lens appearance within source scope.","contract":"Preserve distinctions between chips and cracks, acceptable lens cracks, paint delamination and housing separation. SIM-tool insertion and conditional bend exemptions need their specific supported prerequisites.","sourceRefs":["source.ecoatm"],"pdfPages":[8,9],"clauseAnchors":["clause.ecoatm.mechanical-y","clause.ecoatm.mechanical-n"],"interpretationStatus":"pending_review"} |
| external.upstream-agent | {"name":"Upstream diagnostic agent","summary":"Existing owner of hardware collection and functional testing.","contract":"Supply device-linked records, sessions, attributable observations and revision identity. This preview declares a handoff contract and has no live upstream or Phonecheck integration.","sourceRefs":["source.opening","source.upstream-fixture"],"kind":"External actor and source boundary","integrationStatus":"Proposed contract; not connected"} |

## Artifact interpretation

- Human-readable field and record contracts, not executable native AST declarations.
- Expected allowed / denied outcomes are authored acceptance obligations. No actual output or verification pass is recorded here.
- Project policy defines iPhone scope and human approval; ecoATM defines applicable supplier criteria. Engineering defaults do not become supplier rules.
- The attached PDF is a project source. Uploading it does not publish it to shared Knowledge.
- S1 is a story label; it is not a production revision/hash or the historical r3 specification.

Prototype and source limitations remain available in `previewLimitations` in the unchanged JSON.
