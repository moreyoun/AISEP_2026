// Authored S1 semantic coverage for the local proposal preview.
// Readable contracts below are not native RDL ASTs, compiled policies or run receipts.
const standardHash = 'b4fef4fdc392117f9f462f93f26d43bded2a05a3b1fb028618603ed2ef877b99';
const define = (name, summary, contract, sourceRefs, details = {}) => ({ name, summary, contract, sourceRefs, ...details });
const field = (type, description, options = {}) => ({ type, required: true, nullable: false, description, ...options });
const inputDevice = () => ({ deviceId: field('text', 'The selected iPhone identity; never inferred from the selected table row alone.') });
const authoredProposal = { origin: 'authored AI proposal', observedResult: null };
const basisType = 'record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId';
const expectation = (status, details = {}) => ({ status, ...details });
const commandStep = (ref, actor, input, expect) => ({ kind: 'command', ref, actor, input, expect });
const queryStep = (ref, actor, input, expect) => ({ kind: 'query', ref, actor, input, expect });

export const proposalDslSource = {
  schema: 'aisep-authored-semantic-projection/1',
  application: 'Galaxy Inspection',
  snapshot: 'S1',
  language: 'en',
  origin: 'authored-design-preview',
  nativeExecutableRdl: false,
  modelRun: null,
  semanticCategories: [
    { key: 'R', label: 'Roles', section: 'roles' },
    { key: 'S', label: 'Typed state', section: 'state' },
    { key: 'C', label: 'Commands', section: 'commands' },
    { key: 'Q', label: 'Queries', section: 'queries' },
    { key: 'I', label: 'Invariants', section: 'invariants' },
    { key: 'K', label: 'Quality contracts', section: 'qualities' },
    { key: 'A', label: 'Acceptance', section: 'acceptance' },
    { key: 'P', label: 'Presentation bindings', section: 'presentation' },
  ],
  scope: {
    platform: 'Web', devices: 'iPhones / iOS',
    responsibility: 'Receive an upstream diagnostic agent record and continue with per-phone appearance inspection.',
    inputBoundary: 'Hardware collection and functional tests belong to the upstream agent; received observations remain attributable and read-only.',
    outputBoundary: 'A supported human-approved appearance result with a separate upstream summary; no full diagnostic, full RPG grade or commercial acceptance is implied.',
    reviewPolicy: 'One Senior reviewer records the S1 appearance review and explicit final approval.',
    excludedFutureScope: ['Two independent reviewers', 'Conflict adjudication', 'Batch handling', 'Delivery workflow'],
  },
  clarification: {
    photoInput: 'Upload saved photos',
    insufficientEvidence: 'Ask for another photo; affected findings remain unknown.',
    reportContent: 'Appearance findings, the human decision and a separate supplied upstream summary.',
    provenance: 'Authored S1 choices; not observed user submissions or a completed model run.',
  },
  interpretation: {
    typeNotation: 'Human-readable field and record contracts, not executable native AST declarations.',
    statusNotation: 'Expected allowed / denied outcomes are authored acceptance obligations. No actual output or verification pass is recorded here.',
    sourceAuthority: 'Project policy defines iPhone scope and human approval; ecoATM defines applicable supplier criteria. Engineering defaults do not become supplier rules.',
    knowledgePublication: 'The attached PDF is a project source. Uploading it does not publish it to shared Knowledge.',
    snapshotPolicy: 'S1 is a story label; it is not a production revision/hash or the historical r3 specification.',
  },
  previewLimitations: [
    'The current local prototype has no production import, model execution, authenticated authorization or persistent artifact service.',
    'A local request currently calls invalidateView, which advances its sample evidence revision. The intended contract records the request independently and advances photo evidence only on an actual accepted upload.',
    'The intended full-basis invalidation includes device, acquisition session, upstream record/revision, evidence, standard and candidate. The local prototype does not implement every upstream or standard change path.',
    'A relevant change after final approval needs a governed reopen and new current-basis review. The current prototype disables post-approval image replacement instead of implementing that path.',
    'Clause interpretations remain pending_review in this authored projection. No authorized source-interpretation review, 50-template retrieval or shared Knowledge publication is claimed.',
  ],
  sources: {
    'source.opening': define('Opening request', 'Continue the existing diagnostic agent with appearance inspection.', 'Preserve the original request verbatim and its English interpretation. The attached standard is received with this project.', [], {
      kind: 'Authored opening target',
      originalText: 'We already have an agent that collects iPhone hardware information and performs functional tests using the ecoATM standard. We need a web app that receives its results, checks each phone’s appearance from photos, and sends the result for human final approval. The ecoATM standard is attached.',
      artifactPath: 'agent-v1/ui/design-preview/storyboard/03-proposal.html',
      designBasis: 'docs/case-studies/galaxy-inspection/storyline/2026-11-28/STORYLINE.md',
    }),
    'source.ecoatm': define('ecoATM standard', 'Attached RPG triage standard.', 'Use the actual pinned document and applicable clauses. No unverified standard revision or iOS-specific supplier branch is invented.', [], {
      kind: 'Attached project source', title: 'ecoATM RPG Triage Grading Standards',
      file: 'assets/ecoatm-standard.pdf', pdfPages: 9, sha256: standardHash,
      sharedKnowledgeStatus: 'Not published to shared Knowledge',
    }),
    'source.appearance-scope': define('Appearance responsibility boundary', 'Separate supplied diagnostics from appearance inspection.', 'Apply the appearance and provenance boundaries from this document. Its later dual-review and batch policy does not override this authored S1 single-review scope.', ['source.opening'], {
      kind: 'Project scope guidance', artifactPath: 'project_knowledge/galaxy-phone-inspection/appearance-scope.md',
      selectedSections: ['Standard applicability', 'Upstream record contract', 'Fixture status'],
    }),
    'source.upstream-fixture': define('Synthetic upstream input fixtures', 'Prepared iPhone hardware and functional observations.', 'These are simulated inputs, not physical measurements, imported Phonecheck records, phone photographs or observed agent judgments. The fixture collection is not an S1 batch feature.', ['source.appearance-scope'], {
      kind: 'Authored synthetic inputs', artifactPath: 'project_knowledge/galaxy-phone-inspection/fixtures/ios-appearance-upstream-v2.json',
      fixtureSchema: 'aisep-appearance-upstream-fixtures/2', realMeasurement: false,
      publicModelProfile: 'CPU/GPU/chip describe a pinned published iPhone 13 model profile, not measured unit performance.',
    }),
    'source.clarification': define('Clarified capture and report choices', 'Saved photos, targeted evidence requests and separated report sections.', 'These are authored story choices. Suggested front, back and edge views, plus a lit-screen view where applicable, are a design proposal rather than an ecoATM capture mandate.', ['source.opening'], {
      kind: 'Authored clarification target', artifactPath: 'agent-v1/ui/design-preview/storyboard/03-proposal.html',
      receipt: { origin: 'authored story receipt', observedSubmission: false, answers: { photoInput: 'Upload saved photos', insufficientEvidence: 'Ask for another photo; affected findings remain unknown.', reportContent: 'Appearance findings, the human decision and a separate supplied upstream summary.' } },
    }),
    'source.design-contract': define('S1 engineering and interface contract', 'Readable fields, authority, evidence history and verifiable UI bindings.', 'Engineering defaults are authored AI proposals. They express intended behavior and never certify production authorization, persistence or model execution.', ['source.opening', 'source.clarification'], {
      kind: 'Authored engineering proposal',
      artifactPaths: ['LANGUAGE.md', 'docs/ui/DESIGN.md', 'agent-v1/ui/design-preview/storyboard/proposal-prototype.js'],
    }),
    'source.ecoatm-power': define('Supplied functional prerequisites', 'Retain observed power and illumination facts.', 'Actual powers-on and display illumination are distinct from a supplier Power Y label. The appearance agent does not repeat these tests.', ['source.ecoatm'], {
      pdfPages: [4, 7, 8], clauseAnchors: ['clause.ecoatm.power'],
      interpretationStatus: 'pending_review',
    }),
    'source.ecoatm-lcd': define('Visible display criteria', 'Use illuminated-screen evidence and preserve supplier exceptions.', 'LCD source conditions and exceptions remain clause-specific. A dark still photo cannot establish failure to illuminate; Pinky Tool size claims require attributable physical or calibrated evidence.', ['source.ecoatm'], {
      pdfPages: [5, 6, 7], clauseAnchors: ['clause.ecoatm.lcd-y', 'clause.ecoatm.lcd-y-continued', 'clause.ecoatm.lcd-n'],
      interpretationStatus: 'pending_review',
    }),
    'source.ecoatm-mechanical': define('Visible housing criteria', 'Assess glass, housing, edges, bend, buttons and lens appearance within source scope.', 'Preserve distinctions between chips and cracks, acceptable lens cracks, paint delamination and housing separation. SIM-tool insertion and conditional bend exemptions need their specific supported prerequisites.', ['source.ecoatm'], {
      pdfPages: [8, 9], clauseAnchors: ['clause.ecoatm.mechanical-y', 'clause.ecoatm.mechanical-n'],
      interpretationStatus: 'pending_review',
    }),
    'external.upstream-agent': define('Upstream diagnostic agent', 'Existing owner of hardware collection and functional testing.', 'Supply device-linked records, sessions, attributable observations and revision identity. This preview declares a handoff contract and has no live upstream or Phonecheck integration.', ['source.opening', 'source.upstream-fixture'], {
      kind: 'External actor and source boundary', integrationStatus: 'Proposed contract; not connected',
    }),
  },
  roles: {
    'role.phone-inspector': define('Inspector', 'Prepare appearance evidence and request inspection.', 'The UI alias Inspector maps to the canonical Phone inspector role. Production uses a trusted authenticated identity; selecting a preview role grants no server authority.', ['source.design-contract'], {
      canonicalName: 'Phone inspector', responsibilities: ['View supplied phone context', 'Upload and replace saved photos', 'Request missing evidence', 'Start appearance inspection'],
      cannot: ['Edit supplied functional observations in place', 'Submit the Senior reviewer decision', 'Give final approval'],
    }),
    'role.senior-reviewer': define('Senior reviewer', 'Review every required appearance area and explicitly approve the result.', 'One authenticated Senior reviewer records the S1 review and final approval. A review does not automatically approve, and human authority cannot replace missing evidence.', ['source.opening', 'source.design-contract'], {
      canonicalName: 'Senior reviewer', reviewAccountsPerPhone: 1,
      responsibilities: ['View current evidence and supplied context', 'Request missing evidence', 'Accept or revise each supported finding', 'Record note and appearance summary', 'Give explicit final approval'],
    }),
  },
  state: {
    'state.device': define('iPhone record', 'Identity and current inspection basis for one phone.', 'Device identity links all received records, photos, findings and decisions. Automatically allocated local IDs must not replace the attributable upstream device identity.', ['source.opening', 'source.upstream-fixture'], {
      references: ['state.upstream-context', 'state.photo-evidence'], fields: {
        deviceId: field('text', 'Stable local phone identity, automatically allocated when a new attributable phone is accepted.'),
        upstreamDeviceId: field('text', 'Original upstream device identity.'),
        manufacturer: field('text', 'Supplied manufacturer; the current scope is Apple.'),
        model: field('text', 'Supplied iPhone model; not an image-model guess.'),
        platform: field('enum: iOS', 'Project scope restriction, not an ecoATM platform rule.'),
        modelProfileId: field('text', 'Pinned published model-profile reference when available.', { required: false, nullable: true }),
        currentUpstreamRevision: field('text', 'Revision of the attributable record currently used.'),
        currentEvidenceRevision: field('integer revision', 'Revision of the current evidence collection.', { default: 0 }),
        status: field('enum: awaiting-photos | awaiting-assessment | evidence-requested | ready-for-review | reviewed | approved | stale', 'Derived from evidence, current candidate, review and approval; not freely editable.', { default: 'awaiting-photos' }),
      },
    }),
    'state.upstream-context': define('Supplied upstream context', 'Read-only device hardware and functional-test sections.', 'Preserve the original payload and its provenance. Accept a new attributable revision for correction; appearance commands cannot silently edit a supplied fact.', ['external.upstream-agent', 'source.appearance-scope', 'source.upstream-fixture'], {
      references: ['state.device', 'state.supplied-observation'],
      fields: {
        deviceId: field('text', 'Linked local phone identity.'), recordId: field('text', 'Original upstream record ID.'),
        upstreamRevision: field('text', 'Immutable source revision identifier.'), agentId: field('text', 'Producing agent identity.', { required: false, nullable: true }),
        runId: field('text', 'Producing run identity when supplied.', { required: false, nullable: true }),
        acquisitionSessionId: field('text', 'Session joining observations for the same physical phone.'),
        acquiredAt: field('timestamp text', 'Actual supplied acquisition time; do not substitute preview load time.', { nullable: true }),
        standardIdentity: field('record: source ID, PDF hash, applicable clause anchors', 'Declared upstream standard context; semantic equivalence still needs a verified mapping.'),
        hardware: field('list of supplied-observation records', 'Model, installed capacity and optional published CPU/GPU/chip context; each field retains origin.'),
        functionalTests: field('list of supplied-observation records', 'Named observations such as powersOn, displayIlluminates, charger connection or computer detection; no cosmetic judgments.'),
        originalPayload: field('immutable artifact reference', 'Original payload kept separately from its English interpretation.'),
        payloadHash: field('SHA-256 text', 'Identity of the received payload, not a fabricated run receipt.'),
        synthetic: field('bool', 'True for prepared mock inputs; remains visible in records and reports.'),
      },
    }),
    'state.supplied-observation': define('Attributable upstream observation', 'A hardware value or functional observation with its own meaning and origin.', 'Known positive, known negative, unknown and not-provided are distinct. Preserve explicit units and procedure context. Published specifications are not unit readings or health measurements.', ['source.appearance-scope', 'source.upstream-fixture'], {
      references: ['state.device', 'state.upstream-context'],
      fields: {
        observationId: field('text', 'Stable observation identity within the source revision.'),
        deviceId: field('text', 'Phone identity.'), recordId: field('text', 'Owning received record.'),
        key: field('text', 'Explicit field or test name.'),
        section: field('enum: hardware | functional', 'Keeps parameters separate from functional tests.'),
        status: field('enum: known | unknown | not-provided', 'Presence/knowledge state. A known boolean false is a known negative, not missing.'),
        value: field('bool | integer | text | null', 'Supplied typed value; null when absent or unknown.', { nullable: true }),
        unit: field('text', 'Explicit original unit where applicable; no silent GB/GiB or physical-size conversion.', { nullable: true }),
        origin: field('enum: published-model-specification | unit-reading | functional-test | human-observation | simulated-upstream', 'Attributable acquisition category.'),
        procedure: field('text', 'Test method or acquisition context when supplied.', { nullable: true }),
        sourceReference: field('text', 'Field-level source or pinned public model-profile reference.'),
        unitMeasurement: field('bool', 'False for published CPU/GPU specifications and authored fixture observations.'),
      },
    }),
    'state.photo-evidence': define('Phone photo evidence', 'Original files, view labels and evidence revision for the selected phone.', 'Upload or replacement is distinct from requesting a photo. Retain original images and separate annotations; replacing a view invalidates only findings that depend on it and their dependent approvals.', ['source.clarification', 'source.design-contract'], {
      references: ['state.device'],
      fields: {
        evidenceId: field('text', 'Automatically allocated evidence identity.'), deviceId: field('text', 'Associated phone identity.'),
        evidenceRevision: field('integer revision', 'Immutable evidence-set revision.'),
        view: field('enum: front | back | edges | lit-screen | detail', 'Authored capture labels; they do not claim a supplier-mandated photo count.'),
        originalFile: field('immutable image artifact reference', 'Actual accepted image, separate from overlays and standard illustrations.'),
        contentHash: field('SHA-256 text', 'Hash of original file bytes when persisted.'),
        mimeType: field('enum: image/jpeg | image/png | image/webp', 'Accepted preview image formats; an authored interface constraint.'),
        uploadedBy: field('trusted actor identity', 'Actor who supplied the file; not inferred from an editable display name.'),
        uploadedAt: field('timestamp text', 'Actual upload time.'),
        captureSource: field('text', 'Capture/import source when supplied.', { nullable: true }),
        evidenceKind: field('enum: phone-photo | standard-illustration | authored-placeholder', 'Source examples and local drawings never count as photos of a real inspected phone.'),
        annotations: field('list of record: geometry, coordinate convention, note, author', 'Non-destructive image feedback and source association.', { default: [] }),
      },
      captureProposal: ['Front', 'Back', 'Edges', 'Lit screen when applicable and available'],
    }),
    'state.appearance-candidate': define('Appearance candidate', 'A proposed per-phone appearance assessment on an explicit current basis.', 'Candidates are proposals. Store findings, source clauses and unsupported dependencies; never present a prefilled sample as a model run or final human result.', ['source.appearance-scope', 'source.ecoatm-lcd', 'source.ecoatm-mechanical'], {
      references: ['state.device', 'state.upstream-context', 'state.photo-evidence', 'state.appearance-finding'],
      fields: {
        candidateId: field('text', 'Automatically allocated candidate identity.'), deviceId: field('text', 'Assessed phone.'),
        basis: field(basisType, 'Exact basis shared with dependent findings, review and approval; candidateId identifies this candidate.'),
        findingIds: field('list of text', 'Per-area appearance finding identities.'),
        appearanceSummary: field('text', 'Proposed appearance-only summary, not full diagnostic or full RPG grade.'),
        status: field('enum: proposed | incomplete | stale', 'No candidate state is a final human approval.'),
        runReference: field('real model-run reference or null', 'Null for authored sample candidates.', { nullable: true, default: null }),
      },
    }),
    'state.appearance-finding': define('Per-area appearance finding', 'Observation, uncertainty, relevant criteria and evidence for one area.', 'Assess visible display/glass, back cover, edges/housing, bend, buttons and lens appearance within the applicable clause. Visual defect presence is separate from an ecoATM acceptable/unacceptable conclusion.', ['source.ecoatm-lcd', 'source.ecoatm-mechanical', 'source.design-contract'], {
      references: ['state.device', 'state.appearance-candidate', 'state.photo-evidence', 'state.supplied-observation'],
      fields: {
        findingId: field('text', 'Stable finding identity.'), candidateId: field('text', 'Owning appearance proposal.'), deviceId: field('text', 'Phone identity.'),
        area: field('enum: display-glass | back-cover | frame-housing | bend | buttons | camera-cover | lit-screen', 'Appearance area; scope expands only through a requirements change.'),
        observation: field('text', 'Located, evidence-backed visible observation, or an explicit uncertainty description.'),
        visibleCondition: field('enum: no-visible-defect | visible-defect | unknown', 'A visible mark need not imply a supplier rejection.'),
        criterionOutcome: field('enum: supported-acceptable | supported-unacceptable | unknown | not-applicable', 'Clause-specific candidate interpretation with prerequisites and exceptions.'),
        evidenceReferences: field('list of record: evidence ID, revision, region', 'Exact images and optional locations supporting the observation.'),
        sourceClauses: field('list of source clause anchors', 'Applicable pinned supplier text; no invented threshold.'),
        upstreamDependencies: field('list of supplied observation identities', 'Only functional facts actually used by this finding.'),
        requiredPhysicalEvidence: field('list of attributable record references', 'Calibrated Pinky Tool or SIM-tool observations where required; empty does not imply a physical test passed.'),
        unresolvedReason: field('text', 'Missing view, unclear photo, absent physical check or unknown prerequisite.', { nullable: true }),
        current: field('bool', 'False after a relevant basis dependency changes.'),
      },
    }),
    'state.evidence-gaps': define('Missing evidence and requests', 'Track what is missing for an affected finding.', 'A saved request records a needed view or physical observation. It never creates a photo, resolves its own gap or establishes a supported finding.', ['source.clarification', 'source.appearance-scope'], {
      references: ['state.device', 'state.appearance-finding', 'state.photo-evidence'],
      fields: {
        requestId: field('text', 'Automatically allocated request identity.'), deviceId: field('text', 'Phone identity.'),
        affectedFindingIds: field('list of text', 'Only affected current findings or anticipated areas.'),
        requiredEvidence: field('text', 'Specific missing/unclear view or attributable physical observation.'),
        requestedBy: field('trusted actor identity', 'Inspector or Senior reviewer requesting evidence.'),
        requestedAt: field('timestamp text', 'Request time.'), note: field('text', 'Additional request explanation.', { default: '' }),
        status: field('enum: awaiting-evidence | evidence-received | resolved', 'Received evidence still requires assessment before the gap can resolve.'),
        receivedEvidenceIds: field('list of text', 'Actual later supplied evidence; never populated by request alone.', { default: [] }),
      },
    }),
    'state.review-decision': define('Human review decision', 'One Senior reviewer decision for every required appearance area.', 'Save current-basis area decisions, revised finding text where needed, a non-empty note and an appearance summary. Preserve earlier reviews. A saved review does not itself finalize the phone.', ['source.opening', 'source.design-contract'], {
      references: ['state.device', 'state.appearance-candidate', 'state.appearance-finding', 'state.photo-evidence', 'state.upstream-context', 'state.final-approval'],
      fields: {
        reviewId: field('text', 'Automatically allocated immutable review identity.'), deviceId: field('text', 'Reviewed phone.'), reviewerId: field('trusted Senior reviewer identity', 'Authenticated human account.'),
        candidateId: field('text', 'Reviewed proposal identity.'), basis: field(basisType, 'Current basis reviewed by this person.'),
        decisions: field('list of record: finding ID, area, decision accept/revise, revised text, evidence references', 'One decision per required area; revised text is required when decision is revise.'),
        note: field('non-empty text', 'Required reviewer rationale.'), appearanceOutcome: field('non-empty text', 'Human-reviewed appearance summary.'),
        reviewedAt: field('timestamp text', 'Actual review submission time.'), current: field('bool', 'Derived freshness; prior reviews remain audit history.'),
        finalApproval: field('approval reference or null', 'Separate explicit approval record, not auto-filled when a review is saved.', { nullable: true, default: null }),
      },
    }),
    'state.final-approval': define('Explicit human final approval', 'Separate approval of a saved supported current review.', 'Only the authenticated Senior reviewer may approve. Required findings must be resolved and supported on the current basis; old approval remains historical after relevant input changes.', ['source.opening', 'source.design-contract'], {
      references: ['state.device', 'state.review-decision', 'state.appearance-candidate', 'state.photo-evidence', 'state.upstream-context'],
      fields: {
        approvalId: field('text', 'Automatically allocated immutable approval identity.'), deviceId: field('text', 'Approved phone.'), reviewId: field('text', 'Saved current review being approved.'),
        approvedBy: field('trusted Senior reviewer identity', 'Approving human account.'), approvedAt: field('timestamp text', 'Actual explicit approval time.'),
        basis: field(basisType, 'Exact approved basis.'),
        current: field('bool', 'Derived validity for the current phone inputs.'),
      },
    }),
    'state.appearance-report': define('Final appearance result', 'Human-approved appearance section and separate supplied upstream summary.', 'This is the per-phone result represented in the S1 detail view, not a later batch/report/delivery subsystem. Retain upstream attribution and unknown values; suppress a stale result as the current approved result.', ['source.clarification', 'source.appearance-scope'], {
      references: ['state.device', 'state.appearance-finding', 'state.review-decision', 'state.final-approval', 'state.upstream-context'],
      fields: {
        resultId: field('text', 'Automatically allocated per-phone result identity.'), deviceId: field('text', 'Phone identity.'),
        appearanceFindings: field('list of reviewed supported appearance findings', 'Area decisions with evidence and criterion references.'),
        humanDecision: field('record: review ID, approval ID, reviewer, summary, note, time', 'Explicit approved human result.'),
        upstreamSummary: field('read-only supplied hardware/functional records', 'Separately labeled upstream facts with origin, units, unknown and synthetic markers.'),
        basis: field(basisType, 'Current result basis.'),
        current: field('bool', 'False after relevant input changes; history remains retained.'),
        fullRpgGrade: field('null', 'Unavailable in this appearance-only S1 contract.', { nullable: true, default: null }),
      },
    }),
    'state.audit-history': define('Per-phone evidence and decision history', 'Retain attributable versions and operation outcomes.', 'Append changes instead of overwriting evidence, upstream revisions, reviews and approvals. Past records do not authorize the current result.', ['source.design-contract', 'source.appearance-scope'], {
      references: ['state.device', 'state.upstream-context', 'state.photo-evidence', 'state.review-decision', 'state.final-approval', 'state.appearance-report'],
      fields: {
        eventId: field('text', 'Automatically allocated immutable event identity.'), deviceId: field('text', 'Affected phone.'),
        operation: field('declared command identity', 'Semantic operation that produced the event.'), actorId: field('trusted actor identity', 'Actual actor or integration identity.'),
        occurredAt: field('timestamp text', 'Actual operation time.'), objectReferences: field('list of text', 'Affected persistent record identities.'),
        priorBasis: field(`${basisType} or null`, 'Retained prior basis when a relevant input changes.', { nullable: true }),
        currentBasis: field(basisType, 'Resulting basis; candidateId is null before an assessment exists.'), effectSummary: field('text', 'Attributable change description; not hidden reasoning or a fabricated execution receipt.'),
      },
    }),
  },
  commands: {
    'command.receive-upstream': define('Receive upstream results', 'Accept an attributable record from the existing diagnostic agent.', 'Validate phone identity, session, typed observations and provenance; preserve the original source and prior revisions. A revised relevant prerequisite makes dependent judgments stale.', ['external.upstream-agent', 'source.upstream-fixture', 'source.design-contract'], {
      actors: ['external.upstream-agent'],
      reads: ['state.device', 'state.upstream-context', 'state.supplied-observation', 'state.appearance-finding'],
      writes: ['state.device', 'state.upstream-context', 'state.supplied-observation', 'state.appearance-candidate', 'state.appearance-finding', 'state.review-decision', 'state.final-approval', 'state.appearance-report', 'state.audit-history'],
      inputs: { upstreamRecord: field('record conforming to the stated handoff contract', 'Original device, session, revision, hardware, tests and provenance.'), expectedRevision: field('text or null', 'Revision being replaced when this is an attributable correction.', { nullable: true }) },
      preconditions: ['Trusted integration identity is authorized for the handoff.', 'Device, record and session resolve consistently.', 'Types, knowledge states and units are explicit; vendor cosmetic judgments are excluded.', 'A relevant revision of an already approved phone requires a governed reopen before replacing its current approved basis.'],
      effects: ['Allocate a local device identity when needed and retain the upstream identity.', 'An identical device/record/revision/payload-hash replay returns the existing record and preserves state without duplicate history.', 'For a new attributable revision, append the immutable source revision and field-level observations.', 'Invalidate only findings that depend on changed facts, and their dependent review/approval/current result.', 'Retain earlier records in phone history.'],
      errors: [{ code: 'ROLE_NOT_ALLOWED', when: 'The trusted integration identity is not authorized to supply this phone record.' }, { code: 'UPSTREAM_IDENTITY_MISMATCH', when: 'Record, session and phone do not identify the same device.' }, { code: 'UPSTREAM_CONTRACT_INVALID', when: 'Required identity, value state, provenance or explicit typed meaning is absent.' }, { code: 'UPSTREAM_REVISION_CONFLICT', when: 'The same device/record/revision carries different payload bytes or hash; reject without overwriting the retained source.' }, { code: 'STALE_UPSTREAM_REVISION', when: 'The correction does not replace the expected current record.' }, { code: 'GOVERNED_REOPEN_REQUIRED', when: 'A relevant new revision would replace an approved basis without a governed reopen.' }],
      replayPolicy: { origin: 'authored AI proposal', identicalIdentityAndHash: 'Return existing; business state and history unchanged.', sameRevisionDifferentHash: 'Reject with UPSTREAM_REVISION_CONFLICT; retain existing source bytes.' },
      previewGap: 'No live upstream intake, revision-conflict detection or governed reopen is implemented in this local prototype.',
    }),
    'command.upload-photos': define('Upload saved photos', 'Attach or replace an original image for the selected phone.', 'Accept actual supported image bytes, keep source/author/revision and invalidate dependent judgments. Uploading a file does not execute appearance analysis or create an inspection finding.', ['source.clarification', 'source.design-contract'], {
      actors: ['role.phone-inspector'],
      reads: ['state.device', 'state.photo-evidence', 'state.appearance-finding', 'state.evidence-gaps'],
      writes: ['state.device', 'state.photo-evidence', 'state.evidence-gaps', 'state.appearance-candidate', 'state.appearance-finding', 'state.review-decision', 'state.final-approval', 'state.appearance-report', 'state.audit-history'],
      inputs: { ...inputDevice(), view: field('enum: front | back | edges | lit-screen | detail', 'Declared view label.'), image: field('actual JPEG/PNG/WebP file', 'Original file bytes with source metadata.'), expectedEvidenceRevision: field('integer revision', 'Evidence collection the actor intends to update.') },
      preconditions: ['Trusted Inspector role and phone access are authorized.', 'The file is a decodable supported image and the phone identity matches.', 'The expected evidence revision is current.', 'Replacing an already approved phone basis requires a governed reopen before uploading the relevant replacement.'],
      effects: ['Append the new image and advance evidence revision.', 'A matching request may become evidence-received, but remains unresolved until assessment supports the finding.', 'Mark dependent appearance claims and current review/approval stale while retaining unrelated supported observations.', 'Retain the previous file and review history.'],
      errors: [{ code: 'ROLE_NOT_ALLOWED', when: 'The trusted actor is not an authorized Inspector.' }, { code: 'PHOTO_INVALID', when: 'The file is unsupported, undecodable or violates the declared upload limit.' }, { code: 'STALE_EVIDENCE_REVISION', when: 'The photo would overwrite a newer evidence basis.' }, { code: 'GOVERNED_REOPEN_REQUIRED', when: 'A relevant replacement would change an approved phone basis without a governed reopen.' }],
      previewGap: 'The local preview uses object URLs and no persistent immutable file store. It disables photo replacement after approval; an intended new evidence revision would require a governed reopen path.',
    }),
    'command.inspect-appearance': define('Inspect appearance', 'Propose per-area observations from current phone photos and relevant context.', 'Use source-backed visual criteria and attributable prerequisites. Preserve unknown findings and evidence gaps; do not generate functional observations, unsupported measurements or final human approval.', ['source.appearance-scope', 'source.ecoatm-lcd', 'source.ecoatm-mechanical'], {
      actors: ['role.phone-inspector'],
      reads: ['state.device', 'state.upstream-context', 'state.supplied-observation', 'state.photo-evidence', 'state.appearance-candidate', 'state.review-decision', 'state.final-approval', 'source.ecoatm-lcd', 'source.ecoatm-mechanical', 'source.ecoatm-power'],
      writes: ['state.device', 'state.appearance-candidate', 'state.appearance-finding', 'state.evidence-gaps', 'state.review-decision', 'state.final-approval', 'state.appearance-report', 'state.audit-history'],
      inputs: { ...inputDevice(), expectedBasis: field(basisType, 'Exact intended inspection basis; candidateId is null before creating a new candidate.') },
      preconditions: ['Trusted Inspector role is authorized.', 'At least one actual attributable phone photo is available for the requested area.', 'Every positive or negative claim has its required current visual/physical/upstream evidence.', 'Replacing the candidate of an already approved phone requires a governed reopen.'],
      effects: ['Store one proposed candidate and located per-area findings.', 'A new candidate supersedes the previous current candidate and makes its dependent prior review, approval and result historical/stale; retain their original records.', 'Keep unsupported dependent conclusions unknown and identify precisely needed evidence.', 'Keep supplied hardware and functional records unchanged.', 'Do not create a new human review, approval or final result.'],
      errors: [{ code: 'ROLE_NOT_ALLOWED', when: 'The trusted actor is not authorized to inspect this phone.' }, { code: 'PHOTO_EVIDENCE_REQUIRED', when: 'No actual phone image supports the requested inspection.' }, { code: 'STALE_BASIS', when: 'The requested phone basis changed before the proposal can be recorded.' }, { code: 'GOVERNED_REOPEN_REQUIRED', when: 'The operation would replace an approved candidate without a governed reopen.' }],
      previewGap: 'There is no model invocation or inspection control in the current local prototype; visible initial findings are explicitly authored samples.',
    }),
    'command.request-photo': define('Ask for another photo', 'Record a targeted evidence request.', 'A request has no photo bytes and cannot resolve a finding. Keep affected findings unknown; unrelated supported findings remain available.', ['source.clarification', 'source.design-contract'], {
      actors: ['role.phone-inspector', 'role.senior-reviewer'],
      reads: ['state.device', 'state.evidence-gaps', 'state.appearance-candidate', 'state.appearance-finding', 'state.final-approval'],
      writes: ['state.device', 'state.evidence-gaps', 'state.appearance-candidate', 'state.appearance-finding', 'state.review-decision', 'state.final-approval', 'state.appearance-report', 'state.audit-history'],
      inputs: { ...inputDevice(), requiredView: field('text', 'Specific missing or unclear view.'), affectedFindingIds: field('list of text', 'Findings whose support is inadequate.'), rejectExistingSupport: field('bool', 'True only when this request explicitly rejects the existing support for the listed findings.', { default: false }), note: field('text', 'Optional explanation.', { default: '' }) },
      preconditions: ['Trusted Inspector or Senior reviewer has access to the selected phone.', 'The request identifies the affected evidence need.', 'Rejecting existing support for an approved phone requires a governed reopen; merely requesting an optional extra view does not replace its approved basis.'],
      effects: ['Append an awaiting-evidence request without inserting a photo or advancing photo evidence revision.', 'Missing findings remain unknown; if existing support is explicitly rejected, invalidate only the listed dependent findings, mark the dependent current candidate incomplete/stale and invalidate its dependent review/approval/current result.', 'An optional extra-photo request alone does not erase already supported observations.', 'Preserve original images and unrelated supported observations.'],
      errors: [{ code: 'ROLE_NOT_ALLOWED', when: 'The trusted actor cannot request evidence.' }, { code: 'EVIDENCE_REQUEST_INVALID', when: 'The requested view or affected phone context is missing.' }, { code: 'GOVERNED_REOPEN_REQUIRED', when: 'The request rejects support for an approved basis without a governed reopen.' }],
      previewGap: 'The local request handler currently advances its sample evidence revision via invalidateView. This target contract does not treat a request as a new uploaded image or photo revision.',
    }),
    'command.review-candidate': define('Review appearance candidate', 'Save one human decision for every required area.', 'One Senior reviewer accepts or revises supported findings, adds a required note and appearance outcome, and saves the current-basis review. A revision needs its own text and evidence; no vote can manufacture missing evidence.', ['source.opening', 'source.design-contract'], {
      actors: ['role.senior-reviewer'],
      reads: ['state.device', 'state.appearance-candidate', 'state.appearance-finding', 'state.photo-evidence', 'state.upstream-context', 'state.evidence-gaps', 'state.review-decision', 'state.final-approval', 'source.ecoatm'],
      writes: ['state.device', 'state.review-decision', 'state.final-approval', 'state.appearance-report', 'state.audit-history'],
      inputs: { ...inputDevice(), candidateId: field('text', 'Current proposal identity.'), expectedBasis: field(basisType, 'Basis actually reviewed.'), decisions: field('list of record: finding ID, accept/revise, revised text, supporting evidence', 'Complete per-area decisions; revised text required for revise.'), note: field('non-empty text', 'Required reviewer rationale.'), appearanceOutcome: field('non-empty text', 'Human appearance summary.') },
      preconditions: ['Trusted Senior reviewer role is authorized.', 'The candidate and required evidence are current and supported.', 'Every required area has a decision, each revision has text/evidence, and note/summary are non-empty.', 'Revising an already approved phone requires a governed reopen before a replacement review can be submitted.'],
      effects: ['Append an immutable review with actor, basis, area decisions, note and time.', 'Supersede the previous current review, mark its dependent current approval/result historical or stale, and preserve every original record.', 'Make explicit final approval available for the replacement review without performing it.'],
      errors: [{ code: 'ROLE_NOT_ALLOWED', when: 'An Inspector or another unauthorized actor attempts review.' }, { code: 'REVIEW_INCOMPLETE', when: 'An area, revised text, required note or appearance summary is missing.' }, { code: 'EVIDENCE_UNRESOLVED', when: 'A required conclusion lacks support.' }, { code: 'STALE_BASIS', when: 'The review refers to an outdated candidate or evidence basis.' }, { code: 'GOVERNED_REOPEN_REQUIRED', when: 'A replacement review would revise an approved phone without a governed reopen.' }],
      previewGap: 'The current prototype permits editing a saved unapproved review and disables editing after approval; it does not implement a governed reopen or trusted persistent supersession.',
    }),
    'command.final-approve': define('Give human final approval', 'Explicitly approve the saved supported current appearance review.', 'Only an authenticated Senior reviewer can finalize. Verify the phone, current candidate and review basis, resolved evidence and attribution; the recorded upstream summary remains separate.', ['source.opening', 'source.clarification', 'source.design-contract'], {
      actors: ['role.senior-reviewer'],
      reads: ['state.device', 'state.appearance-candidate', 'state.appearance-finding', 'state.review-decision', 'state.photo-evidence', 'state.evidence-gaps', 'state.upstream-context', 'source.ecoatm'],
      writes: ['state.device', 'state.review-decision', 'state.final-approval', 'state.appearance-report', 'state.audit-history'],
      inputs: { ...inputDevice(), reviewId: field('text', 'Saved review explicitly being approved.'), expectedBasis: field(basisType, 'The supported basis the human intends to approve.') },
      preconditions: ['Trusted Senior reviewer identity is authorized.', 'A complete saved human review exists for the exact current phone basis.', 'All required appearance findings and physical/functional prerequisites are supported; no required evidence gap remains.'],
      effects: ['Append an explicit approval and current per-phone appearance result atomically.', 'Record reviewer, note, source/evidence basis and approval time.', 'Keep upstream results in a separately attributed section; full RPG remains unavailable.', 'Retain prior decisions and never retroactively approve changed evidence.'],
      errors: [{ code: 'ROLE_NOT_ALLOWED', when: 'The actor is not an authenticated Senior reviewer.' }, { code: 'REVIEW_REQUIRED', when: 'No complete current review has been saved.' }, { code: 'EVIDENCE_UNRESOLVED', when: 'Required findings or prerequisites remain unsupported.' }, { code: 'STALE_BASIS', when: 'A relevant input changed after review.' }, { code: 'ALREADY_APPROVED', when: 'The same approval is submitted again; no duplicate final record may be appended.' }],
    }),
  },
  queries: {
    'query.device.board': define('View phones', 'Browse supplied iPhones and their current inspection status.', 'Read-only phone list with explicit access, search, status filter, projection and stable ordering. Preview role selection is not production row authorization.', ['source.design-contract'], {
      actors: ['role.phone-inspector', 'role.senior-reviewer'], reads: ['state.device', 'state.photo-evidence', 'state.review-decision', 'state.final-approval'],
      inputs: { search: field('text', 'Search visible phone identity or model.', { default: '' }), status: field('text', 'Declared status filter; all means no status restriction.', { default: 'all' }) },
      projection: { deviceId: field('text', 'Visible phone identity.'), model: field('text', 'Supplied model.'), storage: field('record: value, unit, origin', 'Installed unit capacity, not free space or RAM.'), photoCount: field('integer count', 'Actual linked evidence count; illustrations are labeled separately.'), status: field('derived status', 'Current supported workflow status.') },
      resultType: 'list of phone summary records', visibility: ['Only phones granted to the trusted actor.', 'Apply search and status filters after access policy.'], orderBy: ['deviceId ascending'], pure: true,
    }),
    'query.device.context': define('View supplied context', 'Inspect read-only hardware parameters and functional observations.', 'Display source record/session/revision, original field meaning, units, known state and origin. Never convert a generic pass into an ecoATM outcome.', ['source.appearance-scope', 'source.upstream-fixture'], {
      actors: ['role.phone-inspector', 'role.senior-reviewer'], reads: ['state.device', 'state.upstream-context', 'state.supplied-observation'], inputs: inputDevice(),
      projection: { deviceId: field('text', 'Selected phone.'), upstreamRecord: field('identity/session/revision record', 'Original provenance.'), hardware: field('list of attributable parameter records', 'Unit parameters separated from published specifications.'), functionalTests: field('list of attributable test records', 'Preserve known negative, unknown and not-provided results.'), synthetic: field('bool', 'Visible synthetic-input marker.') },
      resultType: 'zero or one supplied-context record', visibility: ['Require phone access for the trusted role.', 'Returned fields are read-only in appearance operations.'], orderBy: ['Current attributable revision only'], pure: true,
    }),
    'query.device.evidence': define('View photos and requests', 'Inspect current photos and outstanding evidence needs.', 'Requests and received files are different records. Old files remain history; standard drawings and placeholders retain their source labels.', ['source.clarification', 'source.design-contract'], {
      actors: ['role.phone-inspector', 'role.senior-reviewer'], reads: ['state.device', 'state.photo-evidence', 'state.evidence-gaps'], inputs: inputDevice(),
      projection: { evidenceRevision: field('integer revision', 'Current set revision.'), images: field('list of image metadata and immutable references', 'View, author, source, file identity and evidence kind.'), requests: field('list of evidence request records', 'Awaiting/received/resolved status without substituting a request for an image.') },
      resultType: 'zero or one evidence-workspace record', visibility: ['Require phone access.', 'Return current evidence separately from retained replaced evidence.'], orderBy: ['Declared view order', 'Request time ascending'], pure: true,
    }),
    'query.appearance.current': define('View appearance findings', 'Read current per-area proposals and unresolved dependencies.', 'Keep visible condition, criterion interpretation, support and uncertainty distinct. An authored sample candidate remains labeled as a sample.', ['source.appearance-scope', 'source.design-contract'], {
      actors: ['role.phone-inspector', 'role.senior-reviewer'], reads: ['state.appearance-candidate', 'state.appearance-finding', 'state.evidence-gaps'], inputs: inputDevice(),
      projection: { candidateId: field('text', 'Current proposal.'), basis: field('basis record', 'Exact supporting input identity.'), findings: field('list of appearance-finding records', 'Per-area observation, criterion outcome, evidence/source references and unresolved reason.'), proposedOutcome: field('text or null', 'Appearance-only proposal; never final approval.', { nullable: true }) },
      resultType: 'zero or one current appearance candidate', visibility: ['Require phone access.', 'Stale or unsupported findings must display their uncertainty and cannot appear as current supported conclusions.'], orderBy: ['Declared appearance area order'], pure: true,
    }),
    'query.review.current': define('View current review', 'Read saved area decisions and whether explicit approval is available.', 'Eligibility is derived from current evidence and trusted role policy. The S1 policy does not introduce later peer-opinion isolation.', ['source.design-contract'], {
      actors: ['role.phone-inspector', 'role.senior-reviewer'], reads: ['state.review-decision', 'state.appearance-candidate', 'state.evidence-gaps', 'state.final-approval'], inputs: inputDevice(),
      projection: { reviewId: field('text or null', 'Saved current review identity.', { nullable: true }), decisions: field('list of per-area decisions', 'Accepted/revised finding and rationale.'), note: field('text or null', 'Saved reviewer note.', { nullable: true }), appearanceOutcome: field('text or null', 'Human appearance summary.', { nullable: true }), approvalAvailable: field('bool', 'Eligibility for the trusted actor; client rendering is advisory.'), unavailableReasons: field('list of text', 'Missing review, incomplete evidence, stale basis or unauthorized role.') },
      resultType: 'zero or one review workspace record', visibility: ['Require phone access.', 'Final-approval control is available only to an eligible Senior reviewer.'], orderBy: ['Current review only'], pure: true,
    }),
    'query.review.history': define('View prior review records', 'Read retained evidence/review/approval history for the phone.', 'Past records preserve their original basis and do not authorize approval of replacement evidence. This is an audit read, never an implicit restore operation.', ['source.design-contract', 'source.appearance-scope'], {
      actors: ['role.phone-inspector', 'role.senior-reviewer'], reads: ['state.audit-history', 'state.review-decision', 'state.final-approval', 'state.photo-evidence'], inputs: inputDevice(),
      projection: { reviews: field('list of immutable review records', 'Original actor, area decisions, note, time and basis.'), approvals: field('list of immutable approval records', 'Current/historical applicability.'), evidenceVersions: field('list of evidence revision metadata', 'Retained original sources and relevant changes.') },
      resultType: 'ordered phone history records', visibility: ['Require phone history access.', 'Preserve historical identities and label stale records.'], orderBy: ['Event time descending', 'Event ID ascending as tie-break'], pure: true,
    }),
    'query.appearance.report': define('View approved appearance result', 'Read the current approved result and separate upstream summary.', 'Return a current approved result only when its basis remains valid. Do not relabel a candidate, historical review or generic vendor pass as a finalized result.', ['source.clarification', 'source.design-contract'], {
      actors: ['role.phone-inspector', 'role.senior-reviewer'], reads: ['state.appearance-report', 'state.final-approval', 'state.review-decision', 'state.upstream-context'], inputs: inputDevice(),
      projection: { appearance: field('reviewed appearance section', 'Supported findings and human summary.'), humanDecision: field('approval/reviewer/basis record', 'Explicit final authority.'), upstreamSummary: field('separate read-only supplied section', 'Original observation status, units and source attribution.'), fullRpgGrade: field('null', 'Not produced by this appearance-only scope.', { nullable: true, default: null }) },
      resultType: 'zero or one current approved appearance result', visibility: ['Require phone access.', 'Exclude stale/unapproved results from the current approved projection while preserving history.'], orderBy: ['Current approved result only'], pure: true,
      previewGap: 'S1 shows the approval summary and supplied context in the phone detail; it does not implement a separate report page or export.',
    }),
  },
  invariants: {
    'rule.appearance-boundary': define('Appearance-only responsibility', 'Do not repeat diagnostics or infer dynamic function from still photos.', 'Functional facts are supplied read-only; public CPU/GPU details are model context. No image-only claim establishes power-on, touch function, calibrated size or a SIM-tool insertion test.', ['source.appearance-scope', 'source.ecoatm-power'], { constrains: ['command.inspect-appearance', 'command.review-candidate', 'command.final-approve'] }),
    'rule.evidence-supported': define('Unknown until supported', 'Missing or unclear evidence keeps affected findings unknown.', 'A human decision cannot replace missing required evidence or prerequisites. Supported unrelated areas may remain inspectable; final approval waits for all required findings.', ['source.clarification', 'source.appearance-scope'], { constrains: ['command.inspect-appearance', 'command.review-candidate', 'command.final-approve'] }),
    'rule.current-basis': define('Use the current phone basis', 'Findings, review and approval share the exact current relevant input basis.', 'Relevant upstream/photo/standard changes invalidate dependent judgments and approval. Unrelated input changes do not erase every independent observation; retain history.', ['source.appearance-scope', 'source.design-contract'], { constrains: ['command.receive-upstream', 'command.upload-photos', 'command.review-candidate', 'command.final-approve'] }),
    'rule.trusted-authority': define('Server authority owns role checks', 'Preview controls cannot grant review or approval privileges.', 'Production command/query authorization uses a trusted authenticated identity and phone access. Inspector cannot submit Senior reviewer decisions or final approval.', ['source.design-contract'], { constrains: ['command.upload-photos', 'command.inspect-appearance', 'command.request-photo', 'command.review-candidate', 'command.final-approve', 'query.device.board', 'query.review.current', 'query.appearance.report'] }),
    'rule.device-association': define('Keep one physical phone and session', 'Never mix records, photos or judgments from different phones.', 'Every record references the correct device, received source revision and acquisition session. Ambiguous association rejects the operation without a partial state change.', ['source.appearance-scope', 'source.upstream-fixture'], { constrains: ['command.receive-upstream', 'command.upload-photos', 'command.review-candidate', 'command.final-approve'] }),
    'rule.supplied-values': define('Preserve typed supplied meaning', 'Unknown, absence, false and units retain distinct meaning.', 'No missing-to-pass coercion, generic-pass equivalence, silent unit conversion or in-place functional edit. Cosmetic opinions are excluded from the appearance agent basis.', ['source.appearance-scope', 'source.upstream-fixture'], { constrains: ['command.receive-upstream', 'command.inspect-appearance', 'query.device.context', 'query.appearance.report'] }),
    'rule.source-scope': define('Use the applicable source clause', 'Preserve actual supplier prerequisites and exceptions.', 'Do not turn a visible defect into automatic rejection, invent numeric physical thresholds or apply an inapplicable construction exception. No complete RPG/Alpha grade is inferred from appearance alone.', ['source.ecoatm-lcd', 'source.ecoatm-mechanical'], { constrains: ['command.inspect-appearance', 'command.review-candidate', 'command.final-approve'] }),
    'rule.request-is-not-evidence': define('A photo request is not a photo', 'Recording a request cannot fill an image slot or resolve support.', 'Only an actual attributable upload can become received evidence; assessment is still required before the affected finding resolves.', ['source.clarification', 'source.design-contract'], { constrains: ['command.request-photo', 'command.upload-photos', 'query.device.evidence'] }),
    'rule.review-complete': define('Review every required area', 'Required decisions, revision text, note and summary precede approval.', 'One Senior reviewer saves complete current area decisions. A revised finding includes text and support. Saving the review is separate from final approval.', ['source.opening', 'source.design-contract'], { constrains: ['command.review-candidate', 'command.final-approve'] }),
    'rule.append-history': define('Preserve history and atomic effects', 'Denied operations preserve state; successful operations retain prior records.', 'Commit complete validated effects atomically. Do not lose previous reports, images, reviews or upstream revisions; repeat approval cannot duplicate a final result.', ['source.design-contract'], { constrains: ['command.receive-upstream', 'command.upload-photos', 'command.request-photo', 'command.review-candidate', 'command.final-approve', 'query.review.history'] }),
    'rule.report-separation': define('Keep appearance and supplied tests separate', 'A final appearance result carries explicit human authority and upstream attribution.', 'A current result needs explicit current approval. Read queries are pure; a report view never creates approval or upgrades supplied vendor results to full ecoATM grades.', ['source.clarification', 'source.appearance-scope'], { constrains: ['command.final-approve', 'query.device.context', 'query.appearance.report'] }),
  },
  qualities: {
    'quality.traceability': define('Final finding traceability', 'Every finalized required finding retains its evidence, criterion and decision basis.', 'An authored engineering target measured against persisted approved results; this source contains no observed measurements.', ['source.design-contract', 'source.appearance-scope'], {
      ...authoredProposal, targets: ['state.appearance-report', 'state.appearance-finding', 'state.final-approval'], metric: 'Final required findings with resolvable current evidence, source and human-decision basis', target: 100, unit: 'percent', method: 'Inspect all finalized findings in the declared acceptance fixtures and resolve their evidence/source/review references.', verificationStage: 'implementation validation',
    }),
    'quality.authorization': define('Unauthorized state changes', 'Role refusal must protect the actual service boundary.', 'An authored engineering target for trusted-server tests; disabled prototype buttons do not verify it.', ['source.design-contract'], {
      ...authoredProposal, targets: ['command.review-candidate', 'command.final-approve', 'rule.trusted-authority'], metric: 'Unauthorized review or approval attempts that mutate persistent state', target: 0, unit: 'mutations', method: 'Call protected operations as Inspector and unauthenticated/unauthorized identities; compare complete before/after persistent state and refusal codes.', verificationStage: 'implementation validation',
    }),
    'quality.history-retention': define('History retention and readback', 'Evidence changes and denied commands must not lose prior records.', 'An authored engineering target for saved record readback across replacement and restart; not a claim of implemented storage.', ['source.design-contract'], {
      ...authoredProposal, targets: ['state.audit-history', 'state.review-decision', 'state.photo-evidence', 'rule.append-history'], metric: 'Previously committed evidence/review/approval records lost after declared replacement and restart checks', target: 0, unit: 'lost records', method: 'Record identities/hashes before replacement, perform change and service restart, read back all prior records, and verify rejected operations preserve pre-state.', verificationStage: 'implementation validation',
    }),
    'quality.keyboard-operation': define('Keyboard access to required controls', 'The declared phone evidence and review flow remains keyboard operable.', 'An authored interface target; actual accessibility results require an observed browser check.', ['source.design-contract'], {
      ...authoredProposal, targets: ['presentation.device-list', 'presentation.evidence-workspace', 'presentation.review-workspace'], metric: 'Required visible controls inaccessible by keyboard or without an accessible name', target: 0, unit: 'blocking control failures', method: 'Traverse phone list, evidence file dialog, request form, area decisions, revision fields, note, submit and explicit approval with keyboard and inspect names/focus/errors.', verificationStage: 'UI implementation validation',
    }),
  },
  acceptance: {
    'acceptance.supported-approval': define('Complete supported review', 'A supported phone reaches approval through one separate human review.', 'The happy path must save a current per-area review before explicit final approval and preserve separated supplied context.', ['source.opening', 'source.clarification'], {
      targets: ['command.inspect-appearance', 'command.review-candidate', 'command.final-approve', 'query.appearance.report'], scenarioRefs: ['scenario.supported-approval'], given: 'An attributable upstream record and sufficient current phone evidence.', when: 'The Inspector inspects and one Senior reviewer saves area decisions, note and summary, then explicitly approves.', then: ['Current approved appearance result is available.', 'Upstream tests remain separate and unchanged.', 'No full RPG result is generated.'], observedResult: null,
    }),
    'acceptance.no-photos': define('No photo evidence', 'A phone without actual photos cannot produce an appearance result.', 'Drawings and standard examples are labeled as examples and cannot establish a real-device appearance finding.', ['source.appearance-scope', 'source.design-contract'], {
      targets: ['command.inspect-appearance', 'command.final-approve'], scenarioRefs: ['scenario.no-photos'], given: 'A supplied phone exists but no actual photo is attached.', when: 'Inspection or final approval is attempted.', then: ['Inspection is denied with PHOTO_EVIDENCE_REQUIRED.', 'Approval is denied without a complete supported current review.', 'No candidate or final result is fabricated.'], observedResult: null,
    }),
    'acceptance.request-not-upload': define('Request without received evidence', 'A saved request leaves the affected evidence missing.', 'Request creation and file reception are separate operations.', ['source.clarification'], {
      targets: ['command.request-photo', 'query.device.evidence', 'rule.request-is-not-evidence'], scenarioRefs: ['scenario.request-not-upload'], given: 'A required back view is missing or unclear.', when: 'The Inspector saves a targeted photo request.', then: ['The request is awaiting-evidence.', 'No image appears from saving the request.', 'The affected finding remains unknown and final approval unavailable.'], observedResult: null,
    }),
    'acceptance.photo-replacement': define('Replace relevant photo evidence', 'Replacement invalidates dependent judgments and preserves history.', 'An unaffected supported area remains available; a replaced view does not silently inherit the prior approval.', ['source.appearance-scope', 'source.design-contract'], {
      targets: ['command.upload-photos', 'query.appearance.current', 'query.review.history'], scenarioRefs: ['scenario.photo-replacement'], given: 'A current review exists for evidence revision e1.', when: 'The Inspector supplies a new attributable back image as e2 through an eligible evidence-change path.', then: ['Back-dependent findings and current review/approval require reassessment.', 'Unrelated supported observations remain retained.', 'The e1 image and review remain history.'], observedResult: null,
    }),
    'acceptance.unknown-prerequisite': define('Unknown supplied illumination', 'An unknown prerequisite stays unknown while independent housing inspection can proceed.', 'A dark still photograph or vendor pass cannot resolve an unknown functional observation.', ['source.ecoatm-power', 'source.appearance-scope'], {
      targets: ['command.inspect-appearance', 'query.device.context', 'rule.supplied-values'], scenarioRefs: ['scenario.unknown-prerequisite', 'scenario.supplier-labels'], given: 'Supplied displayIlluminates is unknown; housing photos are usable.', when: 'Appearance inspection is requested.', then: ['Independent supported housing findings can be proposed.', 'Dependent lit-screen conclusions remain unknown.', 'Supplied displayIlluminates is unchanged and no unsupported approval is allowed.'], observedResult: null,
    }),
    'acceptance.inspector-refusal': define('Inspector cannot finalize', 'The service refuses review or approval outside the Senior reviewer role.', 'Test the trusted service authorization independently of the preview role selector.', ['source.design-contract'], {
      targets: ['command.review-candidate', 'command.final-approve', 'rule.trusted-authority'], scenarioRefs: ['scenario.inspector-refusal'], given: 'A valid supported appearance candidate and an authenticated Inspector.', when: 'That Inspector attempts review or final approval.', then: ['Both operations are denied with ROLE_NOT_ALLOWED.', 'Persistent state is unchanged.'], observedResult: null,
    }),
    'acceptance.review-completeness': define('Incomplete review is not saved', 'All areas, revision text, note and appearance summary are required.', 'A partially filled or unsupported human review cannot enable final approval.', ['source.design-contract'], {
      targets: ['command.review-candidate', 'rule.review-complete'], scenarioRefs: ['scenario.review-completeness'], given: 'Supported current findings and a Senior reviewer.', when: 'A review omits an area, revised text, note or appearance summary.', then: ['Each incomplete submission is denied with REVIEW_INCOMPLETE.', 'No final approval or incomplete saved review is created.'], observedResult: null,
    }),
    'acceptance.stale-review': define('Stale review cannot approve', 'Relevant input changes require review of the current basis.', 'An older decision remains visible only as history and cannot finalize replacement evidence.', ['source.appearance-scope'], {
      targets: ['command.final-approve', 'rule.current-basis', 'query.review.history'], scenarioRefs: ['scenario.stale-review', 'scenario.standard-version'], given: 'A saved review and a newer relevant evidence or standard basis.', when: 'The Senior reviewer tries to approve the old review.', then: ['Approval is denied with STALE_BASIS.', 'No current approved result appears.', 'The old review is still retrievable.'], observedResult: null,
    }),
    'acceptance.upstream-correction': define('Attributable upstream correction', 'A new supplied revision preserves the prior input and invalidates relevant dependencies.', 'The appearance service never overwrites an upstream observation as if it performed the test.', ['source.appearance-scope', 'source.upstream-fixture'], {
      targets: ['command.receive-upstream', 'query.device.context', 'rule.current-basis'], scenarioRefs: ['scenario.upstream-correction'], given: 'Current supplied revision u1 and findings that depend on illumination.', when: 'The upstream agent supplies an attributable u2 correction for the same phone/session lineage.', then: ['Current context points to u2 and retains u1.', 'Illumination-dependent judgments require current evidence/review.', 'Unrelated findings and original history remain retained.'], observedResult: null,
    }),
    'acceptance.result-purity': define('Read the correct approved result', 'Result queries are pure, device-scoped and attribution-preserving.', 'Repeated reads cannot create reviews, change unknown values or upgrade appearance findings into a complete diagnostic grade.', ['source.clarification', 'source.design-contract'], {
      targets: ['query.appearance.report', 'query.device.context', 'rule.report-separation'], scenarioRefs: ['scenario.result-purity'], given: 'One current human-approved phone result and a second unapproved phone.', when: 'An authorized role reads each phone result repeatedly.', then: ['Only the approved phone returns a current result.', 'Appearance and upstream sections remain separate.', 'Queries do not change any business state.'], observedResult: null,
    }),
    'acceptance.identity-association': define('Reject wrong phone or session', 'Ambiguous device/session association cannot enter the current phone basis.', 'Validate attributable record identity and the explicit expected basis; this is not a claim that software can identify the physical phone from arbitrary uploaded pixels.', ['source.appearance-scope', 'source.design-contract'], {
      targets: ['command.receive-upstream', 'command.review-candidate', 'rule.device-association'], scenarioRefs: ['scenario.wrong-device-session'], given: 'A record or review carries a phone/session identity inconsistent with the selected current phone.', when: 'The record is received or the review is submitted.', then: ['Reject inconsistent upstream identity with UPSTREAM_IDENTITY_MISMATCH.', 'Reject a mismatched review basis with STALE_BASIS.', 'Preserve the previous complete state.'], observedResult: null,
    }),
  },
  scenarios: {
    'scenario.supported-approval': define('Supported single-review approval', 'Receive, inspect, review and explicitly approve one phone.', 'Authored verification trace; all inputs and expectations below are test conditions, not completed operations or observed results.', ['source.design-contract', 'source.upstream-fixture'], {
      acceptanceRefs: ['acceptance.supported-approval'], given: 'Synthetic phone TEST-001; attributable u1; sufficient real-photo fixture references supplied by the future test harness.', observedResult: null,
      steps: [
        commandStep('command.receive-upstream', 'external.upstream-agent', { upstreamRecord: 'TEST-001 attributable u1 fixture', expectedRevision: null }, expectation('allowed', { state: { currentUpstreamRevision: 'u1' } })),
        ...['front', 'back', 'edges', 'lit-screen'].map((view, index) => commandStep('command.upload-photos', 'role.phone-inspector', { deviceId: 'TEST-001', view, image: `Attributable ${view} test-image fixture`, expectedEvidenceRevision: index }, expectation('allowed', { state: { currentEvidenceRevision: index + 1 } }))),
        commandStep('command.inspect-appearance', 'role.phone-inspector', { deviceId: 'TEST-001', expectedBasis: 'TEST-001/u1/e4/pinned-standard' }, expectation('allowed', { state: { candidate: 'supported proposal; no final approval' } })),
        commandStep('command.review-candidate', 'role.senior-reviewer', { deviceId: 'TEST-001', candidateId: 'TEST-001-C1', expectedBasis: 'TEST-001/u1/e4/pinned-standard/TEST-001-C1', decisions: 'One supported decision per required area', note: 'Current source-backed evidence reviewed.', appearanceOutcome: 'Supported appearance summary' }, expectation('allowed', { state: { review: 'saved', finalApproval: null } })),
        commandStep('command.final-approve', 'role.senior-reviewer', { deviceId: 'TEST-001', reviewId: 'Saved current test review', expectedBasis: 'TEST-001/u1/e4/pinned-standard/TEST-001-C1' }, expectation('allowed', { state: { status: 'approved', fullRpgGrade: null } })),
      ],
    }),
    'scenario.no-photos': define('No actual photos', 'A supplied record does not substitute for visual evidence.', 'Authored refusal expectations; no actual run is recorded.', ['source.design-contract'], {
      acceptanceRefs: ['acceptance.no-photos'], given: 'TEST-001 has supplied u1 context, no photos, candidate or human review.', observedResult: null,
      steps: [commandStep('command.inspect-appearance', 'role.phone-inspector', { deviceId: 'TEST-001' }, expectation('denied', { reasonCodes: ['PHOTO_EVIDENCE_REQUIRED'], state: { candidate: null } })), commandStep('command.final-approve', 'role.senior-reviewer', { deviceId: 'TEST-001' }, expectation('denied', { reasonCodes: ['REVIEW_REQUIRED'], state: { finalApproval: null } }))],
    }),
    'scenario.request-not-upload': define('Requested photo still missing', 'Save a request, then confirm no evidence was invented.', 'The request remains awaiting-evidence; the query expectation describes the intended contract.', ['source.clarification', 'source.design-contract'], {
      acceptanceRefs: ['acceptance.request-not-upload'], given: 'TEST-001 lacks a required back photo.', observedResult: null,
      steps: [commandStep('command.request-photo', 'role.phone-inspector', { deviceId: 'TEST-001', requiredView: 'back', affectedFindingIds: ['Test back-cover finding'] }, expectation('allowed', { state: { backPhoto: null, affectedFinding: 'unknown', requestStatus: 'awaiting-evidence' } })), queryStep('query.device.evidence', 'role.phone-inspector', { deviceId: 'TEST-001' }, expectation('allowed', { rows: [{ view: 'back', image: null, requestStatus: 'awaiting-evidence' }] }))],
    }),
    'scenario.photo-replacement': define('Relevant replacement preserves independent findings', 'Replace a view after review and retain the prior basis.', 'Test conditions require an eligible evidence-change path; this preview currently prevents replacement after final approval.', ['source.appearance-scope', 'source.design-contract'], {
      acceptanceRefs: ['acceptance.photo-replacement'], given: 'TEST-001 has saved unapproved e1 review; back and independent front findings are supported.', observedResult: null,
      steps: [commandStep('command.upload-photos', 'role.phone-inspector', { deviceId: 'TEST-001', view: 'back', image: 'New attributable back-image fixture', expectedEvidenceRevision: 1 }, expectation('allowed', { state: { currentEvidenceRevision: 2, backFinding: 'unknown', frontFinding: 'retained supported', currentReview: null } })), queryStep('query.review.history', 'role.senior-reviewer', { deviceId: 'TEST-001' }, expectation('allowed', { rows: [{ evidenceRevision: 1, review: 'retained historical review' }] }))],
    }),
    'scenario.unknown-prerequisite': define('Unknown illumination and independent housing', 'Retain unknown functional input and inspect only independent supported areas.', 'Authored expected behavior; the test harness must supply actual housing-image fixtures.', ['source.upstream-fixture', 'source.appearance-scope'], {
      acceptanceRefs: ['acceptance.unknown-prerequisite'], given: 'TEST-001 has unknown supplied displayIlluminates and usable housing evidence.', observedResult: null,
      steps: [commandStep('command.inspect-appearance', 'role.phone-inspector', { deviceId: 'TEST-001', expectedBasis: 'TEST-001/current-supported-housing-basis' }, expectation('allowed', { state: { suppliedDisplayIlluminates: 'unknown', litScreenFinding: 'unknown', housingFinding: 'supported proposal' } })), commandStep('command.final-approve', 'role.senior-reviewer', { deviceId: 'TEST-001' }, expectation('denied', { reasonCodes: ['REVIEW_REQUIRED'], state: { finalApproval: null } }))],
    }),
    'scenario.inspector-refusal': define('Inspector review and approval refusal', 'Attempt protected human operations with the wrong trusted role.', 'The intended server must preserve complete pre-state for each denied operation.', ['source.design-contract'], {
      acceptanceRefs: ['acceptance.inspector-refusal'], given: 'TEST-001 has complete supported evidence/candidate; actor is an authenticated Inspector.', observedResult: null,
      steps: [commandStep('command.review-candidate', 'role.phone-inspector', { deviceId: 'TEST-001' }, expectation('denied', { reasonCodes: ['ROLE_NOT_ALLOWED'], state: { unchanged: true } })), commandStep('command.final-approve', 'role.phone-inspector', { deviceId: 'TEST-001' }, expectation('denied', { reasonCodes: ['ROLE_NOT_ALLOWED'], state: { unchanged: true } }))],
    }),
    'scenario.review-completeness': define('Incomplete review fields', 'Reject missing area, revised text, note and summary independently.', 'Four authored validation probes use an otherwise supported current basis.', ['source.design-contract'], {
      acceptanceRefs: ['acceptance.review-completeness'], given: 'TEST-001 has complete supported evidence and one authorized Senior reviewer.', observedResult: null,
      steps: [
        commandStep('command.review-candidate', 'role.senior-reviewer', { deviceId: 'TEST-001', invalidField: 'An area decision is missing' }, expectation('denied', { reasonCodes: ['REVIEW_INCOMPLETE'], state: { review: null } })),
        commandStep('command.review-candidate', 'role.senior-reviewer', { deviceId: 'TEST-001', invalidField: 'A revise decision has empty revised text' }, expectation('denied', { reasonCodes: ['REVIEW_INCOMPLETE'], state: { review: null } })),
        commandStep('command.review-candidate', 'role.senior-reviewer', { deviceId: 'TEST-001', invalidField: 'Reviewer note is blank' }, expectation('denied', { reasonCodes: ['REVIEW_INCOMPLETE'], state: { review: null } })),
        commandStep('command.review-candidate', 'role.senior-reviewer', { deviceId: 'TEST-001', invalidField: 'Appearance summary is blank' }, expectation('denied', { reasonCodes: ['REVIEW_INCOMPLETE'], state: { review: null } })),
      ],
    }),
    'scenario.stale-review': define('Outdated review cannot finalize', 'Reject approval of an older evidence basis.', 'Preserve the old record without making it current.', ['source.appearance-scope', 'source.design-contract'], {
      acceptanceRefs: ['acceptance.stale-review'], given: 'TEST-001 has an e1 saved review, but its relevant evidence basis is now e2.', observedResult: null,
      steps: [commandStep('command.final-approve', 'role.senior-reviewer', { deviceId: 'TEST-001', reviewId: 'e1-review', expectedBasis: 'e1' }, expectation('denied', { reasonCodes: ['STALE_BASIS'], state: { finalApproval: null } })), queryStep('query.review.history', 'role.senior-reviewer', { deviceId: 'TEST-001' }, expectation('allowed', { rows: [{ reviewId: 'e1-review', current: false }] }))],
    }),
    'scenario.upstream-correction': define('New attributable upstream revision', 'Correct a supplied fact through its owning agent.', 'A new record version does not relabel the appearance service as the test performer.', ['source.appearance-scope', 'source.upstream-fixture'], {
      acceptanceRefs: ['acceptance.upstream-correction'], given: 'TEST-001/u1 has an illumination-dependent review and unrelated supported housing findings.', observedResult: null,
      steps: [commandStep('command.receive-upstream', 'external.upstream-agent', { upstreamRecord: 'TEST-001 attributable u2 correction', expectedRevision: 'u1' }, expectation('allowed', { state: { currentUpstreamRevision: 'u2', dependentReview: 'stale', independentHousing: 'retained supported', priorU1: 'retained' } })), queryStep('query.device.context', 'role.phone-inspector', { deviceId: 'TEST-001' }, expectation('allowed', { rows: [{ deviceId: 'TEST-001', upstreamRevision: 'u2', origin: 'attributable synthetic upstream fixture' }] }))],
    }),
    'scenario.result-purity': define('Separated result and pure reads', 'Read approved and unapproved phones without mutations.', 'Rows are authored shape expectations for the future test harness, not execution output.', ['source.clarification', 'source.design-contract'], {
      acceptanceRefs: ['acceptance.result-purity'], given: 'TEST-001 has current explicit approval; TEST-002 is unapproved.', observedResult: null,
      steps: [queryStep('query.appearance.report', 'role.phone-inspector', { deviceId: 'TEST-001' }, expectation('allowed', { rows: [{ deviceId: 'TEST-001', appearance: 'human-approved appearance section', upstreamSummary: 'separate supplied context', fullRpgGrade: null }], state: { unchanged: true } })), queryStep('query.appearance.report', 'role.phone-inspector', { deviceId: 'TEST-002' }, expectation('allowed', { rows: [], state: { unchanged: true } })), queryStep('query.device.context', 'role.senior-reviewer', { deviceId: 'TEST-001' }, expectation('allowed', { state: { unchanged: true, suppliedObservations: 'unchanged' } }))],
    }),
    'scenario.wrong-device-session': define('Wrong phone or acquisition session', 'Reject cross-device record and review association.', 'Authored negative tests validate explicit identities, not physical image recognition.', ['source.appearance-scope', 'source.design-contract'], {
      acceptanceRefs: ['acceptance.identity-association'], given: 'TEST-001 uses SESSION-001 and current candidate C1.', observedResult: null,
      steps: [commandStep('command.receive-upstream', 'external.upstream-agent', { upstreamRecord: 'TEST-001 record with inconsistent TEST-002/SESSION-002 identity' }, expectation('denied', { reasonCodes: ['UPSTREAM_IDENTITY_MISMATCH'], state: { unchanged: true } })), commandStep('command.review-candidate', 'role.senior-reviewer', { deviceId: 'TEST-001', expectedBasis: 'TEST-002/SESSION-002/C2' }, expectation('denied', { reasonCodes: ['STALE_BASIS'], state: { unchanged: true } }))],
    }),
    'scenario.supplier-labels': define('Vendor pass is not an ecoATM result', 'Retain source labels without inventing component equivalence.', 'An unverified label mapping cannot establish required illumination, power or LCD prerequisites.', ['source.ecoatm-power', 'source.appearance-scope'], {
      acceptanceRefs: ['acceptance.unknown-prerequisite'], given: 'TEST-001 supplies a generic Working/LCD pass label without an attributable equivalent illumination observation.', observedResult: null,
      steps: [queryStep('query.device.context', 'role.phone-inspector', { deviceId: 'TEST-001' }, expectation('allowed', { rows: [{ vendorLabel: 'Working/LCD pass', displayIlluminates: 'not-provided' }], state: { unchanged: true } })), commandStep('command.inspect-appearance', 'role.phone-inspector', { deviceId: 'TEST-001', expectedBasis: 'TEST-001/current-supported-housing-basis' }, expectation('allowed', { state: { housingFinding: 'supported proposal', dependentLitScreenFinding: 'unknown', fullRpgGrade: null } }))],
    }),
    'scenario.standard-version': define('Changed applicable standard basis', 'An old review cannot silently authorize a newly pinned source interpretation.', 'This target condition assumes an externally governed relevant source change. The preview has no standard-maintenance or migration workflow; changing the attachment alone is not adoption.', ['source.ecoatm', 'source.design-contract'], {
      acceptanceRefs: ['acceptance.stale-review'], given: 'A saved review cites standard hash A; an authorized relevant current standard basis is hash B.', observedResult: null,
      steps: [commandStep('command.final-approve', 'role.senior-reviewer', { deviceId: 'TEST-001', reviewId: 'Review bound to hash A', expectedBasis: 'Standard hash A' }, expectation('denied', { reasonCodes: ['STALE_BASIS'], state: { finalApproval: null } })), queryStep('query.review.history', 'role.senior-reviewer', { deviceId: 'TEST-001' }, expectation('allowed', { rows: [{ standardHash: 'A', current: false }] }))],
    }),
  },
  presentation: {
    'presentation.device-list': define('Phone list bindings', 'Bind the existing Devices preview to the declared phone query.', 'These mappings describe the actual local S1 list. They do not establish a production query connection or authenticated row access.', ['source.design-contract'], {
      reads: ['state.device', 'state.photo-evidence'], commands: [], queries: ['query.device.board'], roles: ['role.phone-inspector', 'role.senior-reviewer'],
      regions: [{ elementId: 'galaxy-devices', label: 'Devices page', bindsTo: ['query.device.board'] }, { elementId: 'device-GAL-001', label: 'Illustrative GAL-001 record', bindsTo: ['state.device', 'query.device.board'] }, { elementId: 'device-GAL-002', label: 'Illustrative GAL-002 record', bindsTo: ['state.device', 'query.device.board'] }],
      implementationStatus: 'Local sample behavior; no production binding',
    }),
    'presentation.evidence-workspace': define('Supplied context and appearance bindings', 'Bind current phone sections to context, images, requests and findings.', 'Local upload/request interactions demonstrate the intended UI. The model inspection operation remains a declared semantic command without a live preview runner.', ['source.design-contract'], {
      reads: ['state.upstream-context', 'state.supplied-observation', 'state.photo-evidence', 'state.evidence-gaps', 'state.appearance-candidate', 'state.appearance-finding'],
      commands: ['command.upload-photos', 'command.request-photo'], queries: ['query.device.context', 'query.device.evidence', 'query.appearance.current'], roles: ['role.phone-inspector', 'role.senior-reviewer'],
      regions: [
        { elementId: 'supplied-context', label: 'Read-only hardware and functional context', bindsTo: ['query.device.context', 'state.upstream-context'] },
        { elementId: 'photo-evidence', label: 'Images and targeted evidence requests', bindsTo: ['query.device.evidence', 'command.upload-photos', 'command.request-photo'] },
        { elementId: 'evidence-front', label: 'Front view', bindsTo: ['state.photo-evidence', 'command.upload-photos'] },
        { elementId: 'evidence-back', label: 'Back view', bindsTo: ['state.photo-evidence', 'command.upload-photos'] },
        { elementId: 'evidence-edges', label: 'Edges view', bindsTo: ['state.photo-evidence', 'command.upload-photos'] },
        { elementId: 'evidence-litScreen', label: 'Lit-screen view', bindsTo: ['state.photo-evidence', 'command.upload-photos'] },
        { elementId: 'appearance-candidate', label: 'Per-area appearance proposal', bindsTo: ['query.appearance.current', 'state.appearance-finding'] },
      ],
      implementationStatus: 'Local image previews and sample findings; no model or immutable evidence service',
      previewGaps: ['No Inspect appearance model operation is connected.', 'Initial illustrations and authored findings are sample states, not received phone evidence or run outputs.', 'Functional provenance is displayed as sample text, not validated against a live upstream feed.'],
    }),
    'presentation.review-workspace': define('Human review and approval bindings', 'Bind area decisions, revised text, note, summary and separate approval.', 'The existing Review and Final approval sections demonstrate single-Senior-reviewer S1 behavior. Prior review display is historical; the role dropdown is simulation only.', ['source.design-contract'], {
      reads: ['state.review-decision', 'state.final-approval', 'state.appearance-report', 'state.audit-history'],
      commands: ['command.review-candidate', 'command.request-photo', 'command.final-approve'], queries: ['query.review.current', 'query.review.history', 'query.appearance.report'], roles: ['role.phone-inspector', 'role.senior-reviewer'],
      regions: [{ elementId: 'review', label: 'Area decisions, revised finding text, reviewer note, outcome and previous reviews', bindsTo: ['command.review-candidate', 'query.review.current', 'query.review.history', 'state.review-decision'] }, { elementId: 'final-review', label: 'Separate human final approval summary', bindsTo: ['command.final-approve', 'query.appearance.report', 'state.final-approval'] }, { elementId: 'approve-appearance', label: 'Approve appearance control', bindsTo: ['command.final-approve', 'rule.review-complete', 'rule.current-basis'] }, { elementId: 'return-for-evidence', label: 'Request more evidence control', bindsTo: ['command.request-photo', 'rule.request-is-not-evidence'] }],
      implementationStatus: 'Local sample review records and approval interaction; no trusted authentication or persistent service',
      previewGaps: ['The local role selector is not authenticated authorization.', 'The preview keeps local review history but does not provide service restart readback.', 'The result summary and supplied context share the phone detail; no separate report/export/batch page is implemented.'],
    }),
  },
};


// Authored contract completion is shared by S1/S2/S3. It never compiles or executes
// native RDL; stable IDs retain their state-consistency meaning across versions.
const statePredicates = {
  'rule.appearance-boundary': 'Every appearance finding has appearance-only scope; supplied functional facts retain upstream origin and physical claims reference attributable physical evidence.',
  'rule.evidence-supported': 'Every supported required finding resolves to current attributable evidence and prerequisites; a finding with a missing required dependency has an unknown outcome.',
  'rule.current-basis': 'Every current finding, review and approval references its exact current relevant device, source, evidence and candidate basis; historical records are not current authorization.',
  'rule.trusted-authority': 'Every stored human decision and approval contains an attributable actor and retained authority evidence for its declared decision role and device access at recording time.',
  'rule.device-association': 'Every source, evidence, finding and decision reference resolves to the same physical phone and acquisition session as its owning record.',
  'rule.supplied-values': 'Each supplied observation retains original value state, source meaning, unit and provenance; missing, false and negative are distinct stored values.',
  'rule.source-scope': 'Each supported criterion finding references an applicable pinned source interpretation and its satisfied prerequisites and exceptions; the appearance result has no unsupported full RPG grade.',
  'rule.request-is-not-evidence': 'Evidence-request identities and uploaded-image identities are disjoint; every received photo reference resolves to attributable original bytes, never to a request alone.',
  'rule.review-complete': 'Every current final approval references complete current required-area decisions, non-empty revision text where revised, rationale and an appearance-only conclusion.',
  'rule.append-history': 'Every retained audit reference resolves to its immutable original source or decision record and content digest; historical identities remain resolvable and unique.',
  'rule.report-separation': 'Every current approved appearance result references explicit current human approval; its supplied upstream section is separately attributed and its fullRpgGrade is null.',
  'rule.independent-reviews': 'Every complete current independent-review set contains exactly two distinct Administrator identities with complete effective component coverage on the same current basis.',
  'rule.opinion-isolation': 'The stored peerDisclosureAllowed flag is true exactly when two distinct complete effective current Administrator review sets exist; stale submissions never satisfy that derived flag.',
  'rule.third-person-adjudication': 'Every retained adjudication has a Senior Administrator authority record and an actor different from both originating review authors and all evidence authors for its recorded basis.',
  'rule.source-consistent-resolution': 'Every supported resolved component retains its pinned source and evidence references; unresolved prerequisites remain unknown and supplied source facts remain separately attributed.',
  'rule.immutable-report': 'Every retained report and delivery reference resolves to immutable captured content and original basis; current eligibility is derived separately from those historical bytes.',
  'rule.delivery-eligibility': 'Every current delivered phone has a matching current membership, immutable report, supported complete review set and explicit current human approval; pending peers retain their own status.',
  'rule.batch-aggregation': 'Batch status equals the aggregation of valid current-basis deliveries for current members: zero is pending, a proper nonzero subset is partially_delivered, and all nonempty members delivered is delivered.',
  'rule.carry-integrity': 'Each retained opinion carry links the same original author, phone, component and opinion bytes to exactly equal validated semantic, source and consumed-evidence bindings.',
  'rule.selective-invalidation': 'Each invalidation receipt identifies the changed dependency and exactly its dependent phone claims; unaffected component records and every historical report retain their original references and content.',
};

const controlNames = {
  'command.upload-photos': 'upload-photo', 'command.request-photo': 'request-photo',
  'command.inspect-appearance': 'inspect-appearance', 'command.review-candidate': 'submit-review',
  'command.final-approve': 'approve-appearance', 'command.adjudicate-conflict': 'submit-adjudication',
  'command.create-batch': 'create-batch', 'command.add-batch-member': 'add-batch-member',
  'command.create-report': 'create-report', 'command.deliver-phone': 'deliver-phone',
  'command.carry-opinion': 'carry-own-component', 'command.reopen-review': 'reopen-review',
};
const operationResults = {
  'command.upload-photos': 'query.device.evidence', 'command.request-photo': 'query.device.evidence',
  'command.inspect-appearance': 'query.appearance.current', 'command.review-candidate': 'query.review.current',
  'command.final-approve': 'query.appearance.report', 'command.adjudicate-conflict': 'query.adjudication.worklist',
  'command.create-batch': 'query.batch.progress', 'command.add-batch-member': 'query.batch.progress',
  'command.create-report': 'query.delivery.current', 'command.deliver-phone': 'query.delivery.current',
  'command.carry-opinion': 'query.review.current', 'command.reopen-review': 'query.delivery.current',
};
const contextualInputs = new Set(['deviceId', 'batchId', 'candidateId', 'expectedBasis', 'expectedEvidenceRevision', 'reviewId', 'reviewIds', 'adjudicationIds', 'membershipId', 'reportId', 'reportHash', 'validatedCarryIds']);

export function completeAuthoredContracts(source) {
  const replace = (section, id, next) => {
    if (JSON.stringify(source[section][id]) === JSON.stringify(next)) return;
    source[section] = { ...source[section], [id]: next };
  };
  for (const [id, rule] of Object.entries(source.invariants)) {
    const predicate = statePredicates[id];
    if (!predicate) throw new TypeError(`No authored valid-state predicate for ${id}.`);
    replace('invariants', id, { ...rule, contract: predicate, semantics: 'valid-state-predicate', predicate, operationPolicyLocation: 'Command authorization/preconditions/transitionGuarantees and query visibility/readGuarantees are declared on C/Q, not inferred from this predicate.' });
  }
  for (const [id, command] of Object.entries(source.commands)) replace('commands', id, {
    ...command,
    authorization: { identity: 'trusted authenticated actor', allowedActors: command.actors, access: 'Explicit phone, source or batch access appropriate to this operation; frontend account selection grants no authority.' },
    transitionGuarantees: { atomic: true, deniedPreservesState: true, retainPriorRecords: true, success: 'Commit only the complete validated effects declared by this command; preserve all prior immutable records.' },
  });
  for (const [id, query] of Object.entries(source.queries)) replace('queries', id, {
    ...query,
    authorization: { identity: 'trusted authenticated actor', allowedActors: query.actors, visibility: query.visibility },
    readGuarantees: { pure: true, businessStateMutation: false, queryCreatesApproval: false, queryCreatesReport: false, queryCreatesDelivery: false },
  });
  for (const id of ['state.review-decision', 'state.final-approval', 'state.adjudication']) if (source.state[id]) {
    const record = source.state[id];
    replace('state', id, { ...record, fields: { ...record.fields, authorityEvidence: field('record: actorId, decisionRole, deviceAccessReference, authorizationTime', 'Retained trusted authority evidence for this original decision; historical role evidence never grants current operation access.') } });
  }
  if (source.state['state.review-progress']) {
    const progress = source.state['state.review-progress'];
    replace('state', 'state.review-progress', { ...progress, fields: { ...progress.fields, peerDisclosureAllowed: field('derived bool', 'True exactly when two distinct complete effective current Administrator review sets exist; query projections enforce this gate.') } });
  }
  for (const [id, quality] of Object.entries(source.qualities)) replace('qualities', id, {
    ...quality, comparisonOperator: '==', measurementConditions: {
      fixtureBasis: 'The acceptance fixtures and requirement version pinned by the implementation verification run.',
      workload: quality.method, environment: quality.verificationStage === 'UI implementation validation' ? 'Declared desktop browser, keyboard and accessible-name inspection.' : 'Declared local application with real persistent service boundaries; restart when required by the procedure.',
      configuration: 'Record implementation revision, source pins, actor/role fixtures and actual test inputs with the observed receipt.',
    },
  });
  for (const [id, presentation] of Object.entries(source.presentation)) {
    const regions = (presentation.regions || []).map(region => {
      const refs = Array.isArray(region.bindsTo) ? region.bindsTo : region.bindsTo ? [region.bindsTo] : [];
      const dispatch = refs.filter(ref => source.commands[ref] || source.queries[ref]);
      const dependencyRefs = [...new Set([...(region.dependencyRefs || []), ...refs.filter(ref => !source.commands[ref] && !source.queries[ref])])];
      return { ...region, bindsTo: dispatch, ...(dependencyRefs.length ? { dependencyRefs } : {}) };
    });
    const operationBindings = (presentation.commands || []).map(operation => {
      const command = source.commands[operation];
      const controlId = controlNames[operation];
      if (!controlId) throw new TypeError(`No declared target control for ${operation}.`);
      return { controlId, event: 'submit', operation,
        inputBindings: Object.entries(command.inputs).map(([input, declaration]) => ({
          controlId: contextualInputs.has(input) ? `${controlId}-context` : `${controlId}-${input}`,
          input, valueFrom: `${contextualInputs.has(input) ? 'currentContext' : 'form'}.${input}`, declaredType: declaration.type,
          ...(Object.hasOwn(declaration, 'default') ? { default: declaration.default } : {}),
        })),
        resultQuery: operationResults[operation],
        status: 'authored-target-binding; no native dispatch execution claimed',
      };
    });
    const queryBindings = (presentation.queries || []).map(operation => ({ controlId: `${id.replace('presentation.', '')}-${operation.replace('query.', '')}`, event: 'read', operation,
      inputBindings: Object.entries(source.queries[operation].inputs).map(([input, declaration]) => ({ controlId: `${id}-${input}`, input, valueFrom: `currentContext.${input}`, declaredType: declaration.type, ...(Object.hasOwn(declaration, 'default') ? { default: declaration.default } : {}) })),
      result: 'Declared query projection only; state/rule associations remain dependencyRefs.',
    }));
    replace('presentation', id, { ...presentation, regions, operationalBindings: [...operationBindings, ...queryBindings], bindingBoundary: 'Operational bindings target C/Q and their declared input variables X. State and rule references are explanatory dependencies, not dispatch targets.' });
  }
  return source;
}

completeAuthoredContracts(proposalDslSource);
