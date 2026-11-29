import { candidateDslSource } from './candidate-dsl-source.js';
import { completeAuthoredContracts } from './proposal-dsl-source.js';

// Complete authored S2 -> S3 semantic projection. Native CR-02 instead compares
// S2B/r10 -> S3/r11; these story/native labels are deliberately not aliases.
// These declarations describe target contracts, not executable RDL or run evidence.
const field = (type, description, options = {}) => ({ type, required: true, nullable: false, description, ...options });
const define = (name, summary, contract, details = {}) => ({ name, summary, contract, sourceRefs: ['source.cr-02'], ...details });
const basisType = 'record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, assessmentRevision, standardId, standardHash, candidateId';
const deviceInput = () => ({ deviceId: field('text', 'Explicit selected iPhone identity.') });
const batchInput = () => ({ batchId: field('text', 'Explicit identified batch; never inferred from an unrelated selected row.') });
const allActors = ['role.phone-inspector', 'role.senior-reviewer', 'role.administrator', 'role.senior-administrator'];
const disclosure = {
  ...candidateDslSource.invariants['rule.opinion-isolation'].policy,
  appliesTo: ['current', 'history', 'report', 'worklist', 'audit', 'batch-progress', 'delivery-eligibility', 'opinion-carry'],
  effectiveCurrentBasis: 'Complete own component opinions on the target basis, including only explicitly validated carry links; no stale bare submission counts.',
};
const source = {
  ...candidateDslSource,
  snapshot: 'S3', modelRun: null, scenarioObserved: null, nativeExecutableRdl: false,
  scope: {
    ...candidateDslSource.scope,
    outputBoundary: 'A supported human-approved appearance result and immutable approved-report handoff per device, with separately attributed upstream context. Delivery is independent across current batch members; no full diagnostic, full RPG grade or commercial acceptance is implied.',
    batchPolicy: 'Deliver each current eligible member independently. Retain unresolved members and derive pending, partially_delivered or delivered from current membership and valid current-basis deliveries.',
    excludedFutureScope: [],
  },
  clarification: {
    ...candidateDslSource.clarification,
    deliveryAuthority: 'Senior reviewer',
    deliveryHandoff: 'Approved report; retain attributable photo references.',
    provenance: 'Authored user-confirmed CR-01 and CR-02 story answers. CR-02 fixes Senior reviewer delivery and an approved-report handoff; no packaged-photo handoff is required. These are not observed service submissions.',
  },
  interpretation: {
    ...candidateDslSource.interpretation,
    snapshotPolicy: 'S3 is an authored S2 -> S3 review projection, not a production revision/hash. Native retained CR-02 compares S2B/r10 -> S3/r11 and includes intervening refinements absent from this S2 projection. Conversation owns candidate/adoption status. This definition establishes no production adoption or execution; S2 remains immutable.',
    componentCarry: 'A prior component opinion is not silently current. Its original bytes, reviewer and consumed basis remain historical; a separate explicit validated own-opinion carry link can establish that unchanged component on the exact target basis. Two distinct complete effective current review accounts remain mandatory.',
  },
  previewLimitations: [
    'This complete S3 semantic projection is authored review data, not native executable RDL, a model result or authenticated service authorization.',
    'The prototype demonstrates local predefined batch/review states and simulated accounts. It does not create persistent production reports, deliveries or authorization receipts.',
    'Native r11 stores proposalBindings, opinionCarries, batches, batchMembers, reports and deliveries under entity.inspection. Separate record nodes here explain business contracts, not new native top-level entity definitions.',
    'The authored Senior reviewer delivery answer refines the target authority. Report creation also uses Senior reviewer as an AI-decided implementation default, not another user-confirmed answer. Retained native r11 createReport/deliverPhone actions used Administrator guards; the projection does not claim those historical guards were changed or executed.',
    'Native r10 has intervening formal trajectory, observer, inspection-capability and process refinements. The 104-object authored S2 projection is not relabeled as native S2B/r10.',
    'Acceptance traces specify expected behavior only. No model run, physical-phone observation, trusted-service scenario, report generation or delivery receipt is recorded.',
    'Supplier interpretations retain their original pending_review status. CR-02 does not change pinned ecoATM criteria, upstream ownership or appearance-only scope.',
  ],
};
const copied = new Set();
function setObject(section, id, value) {
  if (!copied.has(section)) { source[section] = { ...candidateDslSource[section] }; copied.add(section); }
  source[section][id] = value;
}
function change(section, id, delta) {
  const previous = source[section][id];
  setObject(section, id, { ...previous, ...delta, sourceRefs: [...new Set([...(previous.sourceRefs || []), ...(delta.sourceRefs || []), 'source.cr-02'])] });
}
function extendRule(id, targets, delta = {}) {
  change('invariants', id, { constrains: [...new Set([...source.invariants[id].constrains, ...targets])], ...delta });
}
function step(ref, actor, input, status, expect = {}, actorAccount) {
  return { kind: ref.startsWith('query.') ? 'query' : 'command', ref, actor, ...(actorAccount ? { actorAccount } : {}), input, expect: { status, ...expect } };
}

setObject('sources', 'source.cr-02', define('CR-02 independent device delivery', 'Authored complete feedback and fixed batch-delivery story answers.', 'Extend the existing appearance/review workflow with explicit batch membership, immutable reports, per-device delivery, selective invalidation and proven component-opinion carry-forward. Preserve independent review and separate explicit human final approval. No earlier Batch or Delivery page is asserted.', {
  sourceRefs: ['source.cr-01', 'source.appearance-scope', 'source.design-contract'],
  kind: 'Authored requirement-change receipt',
  originalText: 'Completed phones should be deliverable even when other phones in the batch are still waiting for evidence or review.',
  selectedRegion: null,
  answers: { deliveryAuthority: 'Senior reviewer', handoff: 'Approved report; retain attributable photo references.' },
  reportCreationAuthority: { role: 'role.senior-reviewer', origin: 'ai-decided', rationale: 'Use the same explicit final-approval role for approved-report creation and handoff in this authored target. Delivery authority is user-confirmed; report-creation authority is an implementation default and not attributed to that answer.' },
  authoredProjection: 'S2 -> S3',
  retainedNativeComparison: {
    before: 'S2B / r10', after: 'S3 / r11',
    beforeHash: '5ae65ca366345a5b61a4db2f79cc3b1941b4d61df504dd470b4260a0d2c93ec0',
    afterHash: '501e59f7b8ca5ad5479433bc6f4d4f08b4ddff7b31bd26051c2bd55683d1e80c',
    beforePath: 'experiments/galaxy-complete-2026-11-25/run-06/data/projects/p_20261125_850ae8/dsl/requirement-space/revisions/space-10.json',
    afterPath: 'experiments/galaxy-complete-2026-11-25/run-06/data/projects/p_20261125_850ae8/dsl/requirement-space/revisions/space-11.json',
    candidatePath: 'experiments/galaxy-complete-2026-11-25/run-06/data/projects/p_20261125_850ae8/dsl/requirement-space/evolution-candidates/structural/change-817c68aab7fba007864f2b7e.json',
    interveningRefinementsNotImported: true,
  },
  nativeStorageOwner: 'entity.inspection fields',
  nativeFieldNames: ['proposalBindings', 'opinionCarries', 'batches', 'batchMembers', 'reports', 'deliveries'],
  nativeAuthorityBoundary: 'Retained native createReport/deliverPhone actions use Administrator. The authored story uses user-confirmed Senior reviewer delivery and AI-decided Senior reviewer report creation. Native action guards remain historical evidence, not observed implementation of these target choices.',
  artifactPath: 'docs/case-studies/galaxy-inspection/storyline/2026-11-28/REQUIREMENT-CHANGE.md',
  targetManifest: 'docs/case-studies/galaxy-inspection/storyline/2026-11-28/target-artifacts.json',
  observedSubmission: false,
}));
change('sources', 'source.appearance-scope', { contract: 'Preserve iPhone appearance-only responsibility and source boundaries. S3 adds explicit batches, immutable approved-report handoff and independent device delivery while retaining CR-01 reviews, grounded adjudication and separate human final approval. It does not introduce new hardware or functional tests.' });

change('roles', 'role.phone-inspector', {
  responsibilities: [...candidateDslSource.roles['role.phone-inspector'].responsibilities, 'Create a batch and associate already registered iPhones within granted access'],
  batchIntakePolicy: 'Authored presentation maps intake operations to the existing Phone inspector role. It does not claim an identical native role identifier.',
});
change('roles', 'role.senior-reviewer', {
  summary: 'Give explicit final approval and independently deliver an eligible current phone report.',
  responsibilities: [...candidateDslSource.roles['role.senior-reviewer'].responsibilities, 'Create a current approved-report handoff', 'Deliver one eligible phone while other batch members remain pending'],
  cannot: [...candidateDslSource.roles['role.senior-reviewer'].cannot, 'Deliver stale reports, missing evidence, unresolved conflicts or unapproved results', 'Mark unresolved batch members delivered'],
});
change('roles', 'role.administrator', {
  responsibilities: [...candidateDslSource.roles['role.administrator'].responsibilities, 'Explicitly carry an unchanged own component opinion only through validated exact-basis linkage'],
});

setObject('state', 'state.batch', define('Inspection batch', 'Identified collection whose progress derives from current member eligibility.', 'A batch groups already registered iPhones; it does not merge phone evidence, review or approval. Preserve unresolved members. Batch status is derived and is not a user-entered all-or-nothing completion flag.', {
  references: ['state.batch-member', 'state.device', 'state.delivery'],
  fields: {
    batchId: field('text', 'Automatically allocated stable batch identity.'), label: field('non-empty text', 'Human-readable batch label.'),
    createdBy: field('trusted actor identity', 'Authenticated authorized batch creator.'), createdAt: field('timestamp text', 'Actual creation time.'),
    status: field('derived enum: pending | partially_delivered | delivered', 'Computed over current members and valid current-basis deliveries; an empty batch remains pending.'),
  },
}));
setObject('state', 'state.batch-member', define('Current batch membership', 'Explicit, attributable association between one batch and one registered device.', 'Use exact batch/device identities and current membership. Reject duplicate active membership in the same batch. Any future membership correction is governed and cannot rewrite historical delivery/report attribution.', {
  references: ['state.batch', 'state.device'],
  fields: {
    membershipId: field('text', 'Automatically allocated association identity.'), batchId: field('text', 'Existing accessible batch.'), deviceId: field('text', 'Existing registered iPhone.'),
    addedBy: field('trusted actor identity', 'Authenticated creator with batch and phone access.'), addedAt: field('timestamp text', 'Actual association time.'),
    active: field('bool', 'Current membership indicator; no removal operation is declared in this target.', { default: true }),
  },
}));
setObject('state', 'state.delivery-report', define('Immutable approved appearance report', 'Frozen per-device handoff of supported appearance results and attributable references.', 'Append a content-addressed immutable snapshot after explicit current human approval. Keep appearance findings and supplied upstream context separate. Photo references retain device, acquisition session, author and evidence/source basis; packaging original photo files is not required. Current eligibility is a derived query property and never a mutation of this historical report.', {
  immutable: true,
  references: ['state.device', 'state.appearance-report', 'state.appearance-finding', 'state.review-decision', 'state.adjudication', 'state.final-approval', 'state.photo-evidence', 'state.upstream-context', 'state.proposal-binding', 'state.opinion-carry'],
  fields: {
    reportId: field('text', 'Automatically allocated immutable report identity.'), deviceId: field('text', 'Exactly one registered iPhone.'), resultId: field('text', 'Current human-approved appearance result copied into this snapshot.'),
    createdBy: field('trusted actor identity', 'Authenticated report author; does not replace the human approver.'), createdAt: field('timestamp text', 'Actual report snapshot time.'),
    basis: field(basisType, 'Exact device/session/upstream/evidence/source/candidate basis at report creation.'),
    approvalId: field('text', 'Separate explicit human final approval on this exact basis.'),
    reviewReferences: field('list of record: reviewerId, reviewIds, componentBindingIds, validatedCarryIds', 'Two distinct complete effective current review accounts, preserving original records and any explicit carries.'),
    adjudicationIds: field('list of text', 'Every required current grounded conflict resolution, empty on agreement.'),
    appearanceFindings: field('list of immutable reviewed appearance records', 'Supported appearance observations/outcomes with applicable source clauses; never a complete RPG grade.'),
    upstreamSummary: field('immutable read-only supplied hardware/functional records', 'Separate original values, named tests, units, provenance, synthetic and unknown markers; no vendor cosmetic opinion.'),
    evidenceReferences: field('list of record: photoId, deviceId, acquisitionSessionId, authorId, evidenceHash, sourceClauses', 'Attributable references to exact consumed evidence; no mandatory photo-file package.'),
    contentHash: field('sha256 text', 'Digest of the immutable report content and its exact consumed basis.'),
    fullRpgGrade: field('null', 'Appearance-only scope does not produce an overall RPG grade.', { nullable: true, default: null }),
  },
}));
setObject('state', 'state.delivery', define('Per-device delivery receipt', 'Immutable attributable handoff of one exact current eligible report.', 'A delivery records one device, current batch membership, exact immutable report and basis, and the authorized human delivery action. It never completes other devices. Historical delivery remains immutable after a basis change but cannot establish current delivery eligibility or batch completion.', {
  immutable: true, references: ['state.device', 'state.batch', 'state.batch-member', 'state.delivery-report', 'state.final-approval'],
  fields: {
    deliveryId: field('text', 'Automatically allocated immutable delivery identity.'), deviceId: field('text', 'Delivered iPhone.'), batchId: field('text', 'Batch containing the phone at delivery.'), membershipId: field('text', 'Exact current membership when delivered.'),
    reportId: field('text', 'Exact immutable report handed off.'), reportHash: field('sha256 text', 'Digest matching the named report, not the latest report inferred later.'),
    basis: field(basisType, 'Exact basis rechecked atomically at delivery.'), deliveredBy: field('trusted Senior reviewer identity', 'Authenticated delivery authority from the fixed authored clarification answer.'),
    deliveredAt: field('timestamp text', 'Actual successful handoff time.'), handoff: field('enum: approved-report', 'Report handoff only; references retain attributable photos.', { default: 'approved-report' }),
  },
}));
setObject('state', 'state.proposal-binding', define('Component proposal basis binding', 'Exact consumed evidence, semantics and source basis for one component proposal.', 'Bind one appearance component to its immutable proposal meaning, pinned criterion/source identity and consumed evidence dependencies. Whole-phone revision equality alone neither proves unchanged component meaning nor authorizes opinion reuse.', {
  immutable: true, references: ['state.device', 'state.appearance-candidate', 'state.appearance-finding', 'state.photo-evidence', 'state.upstream-context'],
  fields: {
    bindingId: field('text', 'Automatically allocated immutable component binding identity.'), deviceId: field('text', 'Bound iPhone.'), component: field('appearance-area key', 'Exact required appearance component, such as screen appearance or frame/housing.'),
    candidateId: field('text', 'Owning proposal identity.'), basis: field(basisType, 'Full originating candidate basis.'),
    semanticHash: field('sha256 text', 'Digest of the exact component observation, outcome, dependencies and relevant meaning.'), sourceHash: field('sha256 text', 'Pinned standard/clauses and interpretation identity consumed by this component.'),
    consumedEvidence: field('list of record: evidenceId, evidenceHash, dependency', 'Exact consumed photo/upstream dependencies; unrelated device/component records are excluded.'),
    createdAt: field('timestamp text', 'Actual binding time.'),
  },
}));
setObject('state', 'state.opinion-carry', define('Validated own component opinion carry', 'Explicit link from an unchanged original component opinion to a target basis.', 'Preserve original opinion bytes, original reviewer and historical consumed basis. The same Administrator explicitly validates one own component against an exact current binding with identical semantics, source and consumed evidence. A carry is not a new anonymous vote, automatic phone-level reuse, approval or senior adjudication.', {
  immutable: true, references: ['state.device', 'state.review-decision', 'state.proposal-binding', 'state.review-progress'],
  fields: {
    carryId: field('text', 'Automatically allocated immutable carry identity.'), deviceId: field('text', 'Same iPhone as the original review and both bindings.'), component: field('appearance-area key', 'Same required appearance component on both sides.'),
    sourceReviewId: field('text', 'Existing immutable own submitted review containing the original opinion.'), reviewerId: field('trusted Administrator identity', 'Original opinion author, preserved and equal to authenticated validator.'),
    originalOpinionHash: field('sha256 text', 'Exact original component decision/rationale bytes, unchanged.'),
    sourceBindingId: field('text', 'Exact originally consumed historical component binding.'), targetBindingId: field('text', 'Exact current component binding with validated equal semantics/source/dependencies.'),
    sourceBasis: field(basisType, 'Exact consumed historical review basis; never rewritten to current.'), targetBasis: field(basisType, 'Exact current phone basis to which this explicit link applies.'),
    validatedBy: field('trusted Administrator identity', 'Authenticated original reviewer explicitly validating own unchanged opinion.'), validatedAt: field('timestamp text', 'Actual validation time.'),
    rationale: field('non-empty text', 'Why this exact component remains unchanged; text alone does not substitute for equality checks.'),
  },
}));
setObject('state', 'state.evidence-invalidation', define('Selective basis invalidation receipt', 'Append affected dependencies when one phone evidence or source basis changes.', 'Record exactly the changed device/component dependencies and invalidate their current claims. Preserve original evidence, opinion, adjudication, approval, report and delivery bytes as history. Retain unaffected components and other phones; any reuse on a new whole-phone basis still requires an explicit validated carry.', {
  immutable: true, references: ['state.device', 'state.proposal-binding', 'state.appearance-finding', 'state.review-decision', 'state.adjudication', 'state.final-approval', 'state.delivery-report', 'state.delivery', 'state.opinion-carry'],
  fields: {
    invalidationId: field('text', 'Automatically allocated immutable invalidation receipt.'), deviceId: field('text', 'Only the selected changed phone.'), previousBasis: field(basisType, 'Former exact basis.'), currentBasis: field(basisType, 'Replacement exact basis.'),
    changedDependencies: field('list of record: dependencyId, oldHash, newHash', 'Changed consumed evidence/upstream/source/proposal dependencies.'),
    affectedComponents: field('list of appearance-area keys', 'Only components consuming a changed dependency.'),
    staleClaimReferences: field('list of record: kind, id, reason', 'Dependent proposal/review/adjudication/approval/report/delivery current eligibility, without editing immutable historical content.'),
    retainedComponents: field('list of appearance-area keys', 'Unchanged component observations retained; opinions do not silently become current.'), recordedAt: field('timestamp text', 'Actual invalidation time.'),
  },
}));

change('state', 'state.device', {
  references: [...candidateDslSource.state['state.device'].references, 'state.batch-member', 'state.delivery-report', 'state.delivery'],
  fields: { ...candidateDslSource.state['state.device'].fields,
    deliveryStatus: field('derived enum: not-ready | eligible | delivered | stale', 'Separate from inspection status and recomputed from current report, explicit approval, evidence and exact delivery basis.'),
  },
});
change('state', 'state.appearance-candidate', { references: [...candidateDslSource.state['state.appearance-candidate'].references, 'state.proposal-binding'], fields: { ...candidateDslSource.state['state.appearance-candidate'].fields, componentBindingIds: field('list of text', 'Exact immutable per-component meaning/source/dependency bindings for this candidate.') } });
change('state', 'state.review-decision', {
  contract: 'Keep each original complete Administrator review immutable on its originating basis. For the exact current phone basis, a reviewer supplies every required component either through a new current review or an explicit validated own-opinion carry from an unchanged component. Preserve distinct original author identities and bytes; no stale bare opinion counts and no carry substitutes for required changed-component review.',
  references: [...candidateDslSource.state['state.review-decision'].references, 'state.proposal-binding', 'state.opinion-carry'],
  fields: { ...candidateDslSource.state['state.review-decision'].fields, componentBindingIds: field('list of text', 'Exact component proposal bindings consumed when the original opinion was submitted.') },
});
change('state', 'state.review-progress', {
  contract: 'Derive two complete distinct-account effective reviews on the exact current phone basis. Every required component must be a current submitted own opinion or a validated explicit carry from the same original author. Incomplete accounts do not unlock peer disclosure. Preserve the required current conflict comparison and eligible third-person adjudication before separate explicit approval.',
  references: [...candidateDslSource.state['state.review-progress'].references, 'state.proposal-binding', 'state.opinion-carry', 'state.evidence-invalidation'],
  fields: { ...candidateDslSource.state['state.review-progress'].fields,
    currentReviewIds: field('list of text', 'Original records participating in complete effective current review slots; a historical ID alone never counts without its validated component carry link.'),
    effectiveReviewSlots: field('list of record: reviewerId, currentReviewIds, componentBindingIds, validatedCarryIds, complete', 'Exactly two distinct Administrator accounts, each complete over all required current components.'),
  },
});
change('state', 'state.final-approval', { references: [...candidateDslSource.state['state.final-approval'].references, 'state.opinion-carry', 'state.proposal-binding'], fields: { ...candidateDslSource.state['state.final-approval'].fields, validatedCarryIds: field('list of text', 'Exact explicit validated component links participating in the approved complete current review set, empty if all opinions were freshly submitted.') } });
change('state', 'state.appearance-report', {
  contract: 'Human-approved per-phone appearance result retains two distinct complete effective current review accounts, any explicit validated component carry links, required current adjudications and separate explicit human approval. Supplied upstream facts remain separate and full RPG remains unavailable. An explicit createReport operation freezes this result into an immutable handoff; final approval alone is not report delivery.',
  references: [...candidateDslSource.state['state.appearance-report'].references, 'state.proposal-binding', 'state.opinion-carry', 'state.delivery-report'],
});
change('state', 'state.audit-history', {
  contract: 'Append attributable intake, evidence, reviews, validated component carries, adjudications, final approvals, report creation and per-device delivery without overwriting immutable history. Preserve original source/basis and enforce peer-opinion isolation across indirect history, batch and report reads.',
  references: [...candidateDslSource.state['state.audit-history'].references, 'state.batch', 'state.batch-member', 'state.proposal-binding', 'state.opinion-carry', 'state.evidence-invalidation', 'state.delivery-report', 'state.delivery'],
});

setObject('commands', 'command.create-batch', define('Create batch', 'Create an identified batch without completing or altering any phone.', 'A trusted Phone inspector creates the collection. Identifiers are generated by the service; creating a label does not import evidence, grant access or declare completion.', {
  actors: ['role.phone-inspector'], reads: ['state.batch'], writes: ['state.batch', 'state.audit-history'],
  inputs: { label: field('non-empty text', 'Human-readable batch label.') },
  preconditions: ['Trusted account holds Phone inspector and batch-intake authority.', 'The label is non-empty and the allocated batch identity is unique.'],
  effects: ['Append a new batch and attributable audit record atomically.', 'An empty batch has zero delivered members and status pending.'],
  errors: [{ code: 'ROLE_NOT_ALLOWED', when: 'Trusted batch-intake authority is absent.' }, { code: 'INVALID_BATCH', when: 'Label or allocated identity is invalid.' }],
}));
setObject('commands', 'command.add-batch-member', define('Add phone to batch', 'Associate one already registered accessible iPhone.', 'Explicit batch membership groups phones while preserving their own inputs, findings, review and approval. The operation cannot silently create a phone or carry an existing delivery to a different report basis.', {
  actors: ['role.phone-inspector'], reads: ['state.batch', 'state.batch-member', 'state.device'], writes: ['state.batch-member', 'state.audit-history'],
  inputs: { ...batchInput(), ...deviceInput() },
  preconditions: ['Trusted Phone inspector has batch-intake authority and access to both the existing batch and existing registered iPhone.', 'No duplicate active membership exists for this exact batch/device pair.'],
  effects: ['Append attributable membership atomically; preserve every phone evidence and review record.', 'Recompute current batch aggregation; adding an unresolved member cannot leave a previously fully delivered batch marked complete.'],
  errors: [{ code: 'ROLE_NOT_ALLOWED', when: 'Batch-intake authority or access is absent.' }, { code: 'NOT_FOUND', when: 'The accessible registered batch or iPhone does not exist.' }, { code: 'DUPLICATE_MEMBER', when: 'The batch/device pair already has active membership.' }],
}));
setObject('commands', 'command.create-report', define('Create approved report', 'Freeze one current human-approved appearance result into an immutable handoff.', 'Report creation is explicit and separate from approval and delivery. Recheck the exact current result, two complete effective review accounts, required adjudications, source-consistent evidence and human approval. Never expose an old peer opinion by generating a historical report before the current disclosure gate.', {
  actors: ['role.senior-reviewer'],
  reads: ['state.device', 'state.appearance-report', 'state.appearance-finding', 'state.review-decision', 'state.review-progress', 'state.adjudication', 'state.final-approval', 'state.photo-evidence', 'state.upstream-context', 'state.proposal-binding', 'state.opinion-carry', 'state.delivery-report', 'source.ecoatm'],
  writes: ['state.delivery-report', 'state.audit-history'],
  inputs: { ...deviceInput(), resultId: field('text', 'Exact current human-approved appearance result.'), expectedBasis: field(basisType, 'Exact basis expected by the author; checked again atomically.') },
  preconditions: ['Trusted Senior reviewer has phone/report access. This report-creation authority is an authored AI-decided implementation default.', 'The named result and its explicit Senior reviewer approval are current on the exact expected basis.', 'Two distinct complete effective current review accounts exist; every current conflict has eligible grounded adjudication and no required evidence gap remains.', 'Evidence references and supplied upstream facts preserve attribution, source clauses, unknown and synthetic markers.'],
  effects: ['Append an immutable content-addressed report with findings, separate upstream summary, original review/carry/adjudication/approval references and attributable photo references.', 'Preserve historical reports without rewriting their content; deriving freshness never edits them.', 'Do not deliver a phone, package photo files automatically or produce a complete RPG grade.'],
  errors: [{ code: 'ROLE_NOT_ALLOWED', when: 'Trusted report authority or phone access is absent.' }, { code: 'STALE_BASIS', when: 'Expected source/evidence/candidate/result basis is no longer current.' }, { code: 'FINAL_APPROVAL_REQUIRED', when: 'Separate explicit current human approval is absent.' }, { code: 'REVIEW_INCOMPLETE', when: 'Two complete effective current accounts or required adjudication is absent.' }, { code: 'EVIDENCE_UNRESOLVED', when: 'Required evidence, source support or upstream prerequisite remains unresolved.' }],
  opinionDisclosure: disclosure,
}));
setObject('commands', 'command.deliver-phone', define('Deliver eligible phone', 'Hand off one exact current report while other members may remain pending.', 'Only the fixed authored Senior reviewer authority may deliver. Recheck current membership, report hash/basis, complete independent reviews, required grounded adjudications, source-consistent evidence and explicit current human approval atomically. Never grant delivery based on another member, stale report or a prior delivery receipt.', {
  actors: ['role.senior-reviewer'],
  reads: ['state.device', 'state.batch', 'state.batch-member', 'state.delivery-report', 'state.delivery', 'state.review-progress', 'state.review-decision', 'state.adjudication', 'state.final-approval', 'state.evidence-gaps', 'state.proposal-binding', 'state.opinion-carry', 'state.photo-evidence', 'state.upstream-context', 'source.ecoatm'],
  writes: ['state.delivery', 'state.audit-history'],
  inputs: { ...batchInput(), ...deviceInput(), membershipId: field('text', 'Exact active membership.'), reportId: field('text', 'Exact immutable approved report.'), reportHash: field('sha256 text', 'Expected immutable report content digest.'), expectedBasis: field(basisType, 'Exact current phone basis expected at handoff.') },
  preconditions: ['Trusted account holds Senior reviewer and access to the phone, batch and report.', 'The exact active membership associates this phone with the named batch.', 'The named immutable report/hash is the current eligible report and matches expectedBasis.', 'Two complete distinct effective review accounts, every required eligible adjudication, supported evidence and separate explicit current human approval remain valid.', 'No successful current delivery already exists for this exact device/report/basis. Other members need not be eligible.'],
  effects: ['Append one immutable attributable per-device approved-report delivery receipt and audit event atomically.', 'Leave every other member and their unresolved evidence/review/adjudication unchanged.', 'Recompute batch progress: none delivered is pending, some delivered with unresolved members is partially_delivered, and only all current members delivered is delivered.', 'Retain prior reports and receipts as history after any later basis change; they never establish current eligibility.'],
  errors: [{ code: 'ROLE_NOT_ALLOWED', when: 'Actor lacks trusted Senior reviewer authority or required access.' }, { code: 'MEMBERSHIP_REQUIRED', when: 'The named batch/device association is not current.' }, { code: 'REPORT_NOT_CURRENT', when: 'Report identity/hash or current eligibility does not match.' }, { code: 'STALE_BASIS', when: 'The expected report/evidence/source/current phone basis changed.' }, { code: 'FINAL_APPROVAL_REQUIRED', when: 'Explicit human final approval is absent or stale.' }, { code: 'REVIEW_INCOMPLETE', when: 'Required independent reviews or current conflict resolutions are incomplete.' }, { code: 'EVIDENCE_UNRESOLVED', when: 'Required evidence/support remains unresolved.' }, { code: 'ALREADY_DELIVERED', when: 'The exact current eligible phone/report already has a successful delivery; reject duplicate receipt creation.' }],
  deliveryGate: { currentMembership: true, currentReport: true, explicitHumanApproval: true, requiredIndependentAccounts: 2, unresolvedConflictsAllowed: false, requiredEvidenceGapsAllowed: false, otherMembersMayRemainPending: true },
  opinionDisclosure: disclosure,
}));
setObject('commands', 'command.carry-opinion', define('Carry unchanged own component opinion', 'Validate one original own opinion against an unchanged current component binding.', 'The authenticated original Administrator explicitly validates a component carry. Compare exact device/component identity, original opinion bytes, original historical binding, target semantic/source basis and consumed evidence. Unchanged sibling evidence alone is insufficient proof. Do not copy a peer opinion, silently carry a whole review, resolve a conflict or grant approval.', {
  actors: ['role.administrator'],
  reads: ['state.device', 'state.appearance-candidate', 'state.review-decision', 'state.proposal-binding', 'state.opinion-carry', 'state.review-progress', 'state.photo-evidence', 'state.upstream-context', 'source.ecoatm'],
  writes: ['state.opinion-carry', 'state.review-progress', 'state.audit-history'],
  inputs: { ...deviceInput(), sourceReviewId: field('text', 'Immutable own original submitted review.'), component: field('appearance-area key', 'One exact unchanged component.'), sourceBindingId: field('text', 'Exact original consumed binding.'), targetBindingId: field('text', 'Exact current target binding.'), expectedBasis: field(basisType, 'Exact target phone basis.'), rationale: field('non-empty text', 'Own explicit validation rationale; never a replacement for basis checks.') },
  preconditions: ['Trusted Administrator has phone access and is the original opinion author.', 'The source review, original bytes and originally consumed binding exist and belong to this same device/component.', 'The target binding is current and has exactly equal semantic hash, pinned source/interpretation hash and consumed evidence/dependency hashes for the component.', 'The original opinion was valid on its consumed historical basis; no ambiguous/transitive/unvalidated link is accepted.', 'No duplicate own carry for this component and exact target basis exists.'],
  effects: ['Append an immutable explicit validated link preserving the original reviewer, opinion bytes/hash and source/target bindings and bases.', 'Recompute the actor own effective component coverage on the target basis; changed components still require fresh review.', 'Count two distinct complete effective current review accounts before peer disclosure or current conflict resolution; a carry does not itself supply a second reviewer.', 'Leave peer records, required senior adjudication and separate explicit human final approval unchanged.'],
  errors: [{ code: 'ROLE_NOT_ALLOWED', when: 'Trusted Administrator authority or phone access is absent.' }, { code: 'CARRY_NOT_OWN_OPINION', when: 'Actor is not the original opinion author.' }, { code: 'CARRY_BASIS_MISMATCH', when: 'Device/component, original bytes, source binding, target semantics/source/dependency equality or validated linkage cannot be proven.' }, { code: 'STALE_BASIS', when: 'Expected target binding/basis is no longer current.' }, { code: 'CARRY_ALREADY_EXISTS', when: 'This original own component is already linked to the exact target basis.' }],
  opinionDisclosure: disclosure,
}));

for (const id of ['command.receive-upstream', 'command.upload-photos', 'command.inspect-appearance', 'command.request-photo']) {
  const operation = source.commands[id];
  change('commands', id, {
    reads: [...new Set([...operation.reads, 'state.proposal-binding', 'state.opinion-carry', 'state.delivery-report', 'state.delivery'])],
    writes: [...new Set([...operation.writes, 'state.proposal-binding', 'state.evidence-invalidation'])],
    effects: [...operation.effects,
      'When a consumed dependency actually changes, append a selective invalidation receipt for only dependent claims of this phone. Preserve unaffected component observations and every other phone. No automatic opinion carry is permitted; changed-component opinions require fresh review and unchanged own opinions require explicit validated carry links before counting on the new phone basis.',
      'Recompute current approval/report/delivery eligibility and batch progress without mutating immutable report or delivery history. A request alone is not replacement evidence, and an optional evidence request without a basis change does not invalidate anything.',
    ],
  });
}
change('commands', 'command.review-candidate', {
  contract: 'Each of two distinct Administrator accounts supplies one complete effective review over the exact current required appearance components. Use fresh current opinions for changed components; only an explicit own-opinion carry with validated exact semantic/source/evidence equality may cover unchanged components. No stale bare submission fills a slot, and first-account completion remains pending. Neither agreement nor carry performs human final approval.',
  reads: [...candidateDslSource.commands['command.review-candidate'].reads, 'state.proposal-binding', 'state.opinion-carry'],
  inputs: { ...candidateDslSource.commands['command.review-candidate'].inputs, validatedCarryIds: field('list of text', 'Existing exact own unchanged-component carry links; empty for a fully fresh current review.', { default: [] }) },
  preconditions: [...candidateDslSource.commands['command.review-candidate'].preconditions, 'Any supplied carry is validated, authored by this reviewer and exact for the current required component; all changed components receive fresh decisions.'],
});
change('commands', 'command.final-approve', {
  reads: [...candidateDslSource.commands['command.final-approve'].reads, 'state.proposal-binding', 'state.opinion-carry'],
  inputs: { ...candidateDslSource.commands['command.final-approve'].inputs, validatedCarryIds: field('list of text', 'Exact validated unchanged-component links included in the complete current review set, or empty.', { default: [] }) },
  preconditions: [...candidateDslSource.commands['command.final-approve'].preconditions, 'Any effective carried component preserves the original reviewer/opinion and has exact validated target semantic/source/evidence linkage; changed components were freshly reviewed.'],
  effects: [...candidateDslSource.commands['command.final-approve'].effects, 'Final approval remains separate from explicit immutable report creation and per-device delivery.'],
});

setObject('queries', 'query.batch.progress', define('View batch progress', 'Read current per-phone eligibility, pending reasons and independent delivery progress.', 'Pure current membership aggregation after batch/phone access checks. No current delivery means pending; some current delivered members and any unresolved member means partially_delivered. Only all non-empty current members delivered means delivered. Show neutral pending reasons until peer disclosure is allowed; report, history and aggregate hints are not opinion-isolation bypasses.', {
  actors: allActors,
  reads: ['state.batch', 'state.batch-member', 'state.device', 'state.delivery-report', 'state.delivery', 'state.review-progress', 'state.final-approval', 'state.adjudication', 'state.evidence-gaps', 'state.proposal-binding', 'state.opinion-carry'],
  inputs: batchInput(),
  projection: { batchId: field('text', 'Accessible selected batch.'), label: field('text', 'Stored batch label.'), completeAccess: field('bool', 'True only when all current members are authorized for this read; false forbids claiming full-batch completion.'), status: field('enum: pending | partially_delivered | delivered', 'Derived from current valid delivery count, never historical receipts alone. With incomplete access, this is only visible-member progress and completeAccess is false.'), memberCount: field('integer', 'Current accessible member count; never imply completeness if required members are hidden.'), deliveredCount: field('integer', 'Members with exact current-basis eligible deliveries.'), pendingCount: field('integer', 'Current members without a valid current delivery.'), members: field('list of record: deviceId, inspectionStatus, status, neutralBlocker, eligible, reportId, deliveryId', 'Per-member progress. Before the current two-account gate, no peer decisions, rationale, outcomes or aggregate hints are present.') },
  visibility: ['Require trusted batch and phone access before aggregation.', 'With incomplete access, return an access-filtered view explicitly marked incomplete; never claim all members delivered.', 'Use neutral review-pending blockers before both complete current accounts; peer opinions and historical aggregate hints stay redacted.'],
  resultType: 'zero or one access-filtered batch progress record', orderBy: ['Current members by deviceId ascending'], pure: true, opinionDisclosure: disclosure,
}));
setObject('queries', 'query.delivery.current', define('View current report and delivery eligibility', 'Derive current report freshness and per-device handoff readiness.', 'Read the named phone/report without changing it. Return the report as current only when its exact content/basis, two complete effective review accounts, resolved conflicts, supported evidence and explicit human approval remain valid. Historical report existence never establishes current eligibility.', {
  actors: allActors,
  reads: ['state.device', 'state.batch-member', 'state.delivery-report', 'state.delivery', 'state.appearance-report', 'state.review-progress', 'state.review-decision', 'state.adjudication', 'state.final-approval', 'state.evidence-gaps', 'state.proposal-binding', 'state.opinion-carry'],
  inputs: { ...deviceInput(), reportId: field('text or null', 'Optional exact immutable report to inspect; null requests the current eligible report.', { nullable: true, default: null }) },
  projection: { deviceId: field('text', 'Accessible selected phone.'), reportId: field('text or null', 'Named authorized report, or null if no current eligible report.', { nullable: true }), currentBasis: field('bool', 'Derived freshness; never persisted back into immutable report content.'), eligible: field('bool', 'True only when every current device gate and membership condition passes.'), deliveryStatus: field('enum: not-ready | eligible | delivered | stale', 'Exact current device/report/basis, distinct from immutable delivery history.'), neutralBlockers: field('list of reason codes', 'Before two current complete accounts, do not reveal a peer decision or conflict/outcome hint.'), approvalId: field('text or null', 'Exact separate current human approval where disclosure is permitted.', { nullable: true }), report: field('immutable appearance report or null', 'Return content only with phone/report access and the opinion-disclosure gate; stale history is explicitly historical.', { nullable: true }) },
  visibility: ['Require phone/report access and current membership for delivery eligibility.', 'A stale report may be inspected only as authorized immutable history under the same current peer-opinion-isolation gate.', 'Before both complete distinct effective current review accounts, expose neutral progress only; omit report opinions, rationale, summaries and aggregate hints.'],
  resultType: 'zero or one current phone report/eligibility record', orderBy: ['Exact requested report, otherwise current eligible report'], pure: true, opinionDisclosure: disclosure,
}));
for (const id of ['query.review.current', 'query.review.history', 'query.appearance.report', 'query.adjudication.worklist']) {
  change('queries', id, {
    reads: [...new Set([...source.queries[id].reads, 'state.proposal-binding', 'state.opinion-carry'])],
    opinionDisclosure: disclosure,
    visibility: [...source.queries[id].visibility, 'Any historical component counts on the current basis only through an explicit validated own-opinion link; peer disclosure still requires two distinct complete effective current accounts.'],
  });
}
change('queries', 'query.review.history', { reads: [...source.queries['query.review.history'].reads, 'state.delivery-report', 'state.delivery', 'state.evidence-invalidation'], projection: { ...source.queries['query.review.history'].projection, reports: field('list of immutable access-filtered historical report metadata/content', 'Keep bytes and original basis; apply current opinion isolation before disclosing content.'), deliveries: field('list of immutable delivery receipts', 'Historical handoff attribution is not current eligibility.'), opinionCarries: field('list of own or disclosure-authorized validated component links', 'Preserve original author and source/target basis; never expose a peer opinion early.') } });
change('queries', 'query.appearance.report', {
  contract: 'Pure read of the current human-approved appearance result, distinct from an immutable handoff report and delivery receipt. Never turn a candidate or stale result into current approval. Querying reports cannot create approval, report snapshots or delivery.',
  previewGap: 'The authored S3 defines immutable report and delivery contracts; this query alone is not native execution or a production export service.',
});
change('queries', 'query.device.board', { reads: [...source.queries['query.device.board'].reads, 'state.batch-member', 'state.delivery-report', 'state.delivery'], projection: { ...source.queries['query.device.board'].projection, batchId: field('text or null', 'Current authorized batch association when present.', { nullable: true }), deliveryStatus: field('derived enum: not-ready | eligible | delivered | stale', 'Per-device exact current eligibility; no stale report unlocks delivery.') }, opinionDisclosure: disclosure });

setObject('invariants', 'rule.immutable-report', define('Immutable report content, derived freshness', 'Historical report bytes never change when current evidence changes.', 'Create snapshots only from supported explicitly approved current results. Freeze report content, original approval/review/carry references, source/evidence basis and content hash. Derive current eligibility separately; retain immutable historical reports and delivery receipts after replacement evidence.', {
  constrains: ['state.delivery-report', 'state.delivery', 'command.create-report', 'command.deliver-phone', 'query.delivery.current', 'query.review.history'],
  policy: { contentMutationAllowed: false, currentEligibilityDerived: true, staleHistoryRetained: true, explicitCurrentHumanApprovalRequired: true, photoReferenceAttributionRequired: true, photoPackageRequired: false },
}));
setObject('invariants', 'rule.delivery-eligibility', define('Independent current device delivery', 'One phone can be delivered while another remains unresolved.', 'Require current membership, exact current report/basis/hash, two distinct complete effective review accounts, all required eligible adjudications, supported evidence and explicit current Senior reviewer human approval. A Senior reviewer separately performs delivery. Pending peers never block an otherwise eligible member; one delivered member never completes the others.', {
  constrains: ['command.deliver-phone', 'query.delivery.current', 'query.batch.progress', 'state.delivery'],
  authority: 'role.senior-reviewer', finalApprovalSeparate: true,
}));
setObject('invariants', 'rule.batch-aggregation', define('Retain pending members in batch progress', 'Pending, partially delivered and delivered describe current member truth.', 'Aggregate only exact current-basis deliveries for current members. Empty and zero-delivery batches remain pending; partial delivery preserves each unresolved member and reason. A later relevant input or membership change recomputes current aggregation without rewriting historical reports or receipts.', {
  constrains: ['state.batch', 'state.batch-member', 'command.add-batch-member', 'command.deliver-phone', 'query.batch.progress'],
  aggregation: { membership: 'current-members-only', delivered: 'valid-current-basis-delivery-only', pending: 'deliveredCount === 0', partially_delivered: 'deliveredCount > 0 && deliveredCount < memberCount', deliveredStatus: 'memberCount > 0 && deliveredCount === memberCount', emptyBatchStatus: 'pending', unresolvedMembersRetained: true },
}));
setObject('invariants', 'rule.carry-integrity', define('Explicit proven unchanged component carry', 'Preserve original own opinion bytes, identity and consumed historical basis.', 'A carry is valid only for the same device/component, authenticated original reviewer and original submitted opinion, with exact source/semantic/consumed-evidence equality against the current target binding. Preserve original bytes and both bases in an explicit validated link. No silent, unconditional, cross-device, peer-authored or unvalidated transitive reuse is allowed.', {
  constrains: ['state.opinion-carry', 'state.proposal-binding', 'command.carry-opinion', 'command.review-candidate', 'command.final-approve', 'command.create-report', 'command.deliver-phone', 'query.review.current', 'query.delivery.current'],
  policy: { explicitActionRequired: true, sameDeviceRequired: true, sameComponentRequired: true, originalReviewerPreserved: true, originalOpinionBytesPreserved: true, exactSourceBasisRequired: true, exactSemanticBasisRequired: true, unchangedConsumedEvidenceRequired: true, validatedLinkRequired: true, reviewerMustBeActor: true, automaticReuseAllowed: false },
}));
setObject('invariants', 'rule.selective-invalidation', define('Invalidate only dependent device claims', 'Replacement evidence affects dependent components and current eligibility of that phone.', 'Map changed consumed evidence/upstream/source dependencies to the selected device component claims. Retain independent component observations and all other devices. Invalidated opinions/approvals/reports/deliveries remain immutable history; current eligibility is recomputed. An unchanged opinion needs explicit proven carry before counting on the new whole-phone basis.', {
  constrains: ['command.receive-upstream', 'command.upload-photos', 'command.inspect-appearance', 'command.request-photo', 'state.evidence-invalidation', 'query.delivery.current', 'query.batch.progress'],
  policy: { scope: 'dependent-claims-for-selected-device', otherDevicesUnchanged: true, unaffectedComponentsRetained: true, oldReportsImmutable: true, currentEligibilityRecomputed: true, automaticOpinionCarry: false },
}));
extendRule('rule.independent-reviews', ['command.carry-opinion', 'command.create-report', 'command.deliver-phone'], {
  contract: 'Require two distinct complete Administrator accounts on the exact current phone basis. Every required component must have a fresh current opinion or an explicit validated carry of the original same-author opinion with equal semantic/source/evidence dependencies. Incomplete accounts and stale bare opinions do not count. First completion remains awaiting-second-review.',
  policy: { ...candidateDslSource.invariants['rule.independent-reviews'].policy, basis: 'exact-current-basis-with-validated-component-carry', automaticCarry: false },
});
extendRule('rule.opinion-isolation', ['query.batch.progress', 'query.delivery.current', 'command.carry-opinion', 'command.create-report'], { policy: disclosure, contract: 'Until both distinct complete effective current Administrator accounts exist, hide peer decisions, rationale, summaries and aggregate hints across current, history, audit, batch progress, report, eligibility and carry operations. An author may read their own opinion. No old report or stale bare review opens this gate.' });
extendRule('rule.current-basis', ['command.carry-opinion', 'command.create-report', 'command.deliver-phone', 'query.delivery.current', 'query.batch.progress'], { contract: 'Relevant consumed input changes invalidate dependent device claims and current approval/report/delivery eligibility, preserving immutable history. Only an explicit validated original-own-component carry with equal source/semantic/consumed dependencies can participate on a new current basis. Unrelated components and other phones are not erased.' });
extendRule('rule.trusted-authority', ['command.create-batch', 'command.add-batch-member', 'command.carry-opinion', 'command.create-report', 'command.deliver-phone', 'query.batch.progress', 'query.delivery.current']);
extendRule('rule.device-association', ['command.add-batch-member', 'command.carry-opinion', 'command.create-report', 'command.deliver-phone']);
extendRule('rule.append-history', ['command.create-batch', 'command.add-batch-member', 'command.carry-opinion', 'command.create-report', 'command.deliver-phone']);
extendRule('rule.report-separation', ['command.create-report', 'command.deliver-phone', 'query.delivery.current']);
extendRule('rule.appearance-boundary', ['command.create-report', 'command.deliver-phone']);
extendRule('rule.evidence-supported', ['command.carry-opinion', 'command.create-report', 'command.deliver-phone']);

function addCase(key, storyScenario, name, given, when, then, targets, steps) {
  const acceptanceId = `acceptance.${key}`;
  const scenarioId = `scenario.${key}`;
  setObject('acceptance', acceptanceId, define(name, then[0], 'Authored CR-02 acceptance obligation. Outcomes are target specifications, not observed behavior.', { targets, scenarioRefs: [scenarioId], given, when, then, observedResult: null }));
  setObject('scenarios', scenarioId, define(name, `CR-02 ${storyScenario} target trace.`, 'Authored local-review expectation; no model/native service execution, physical-device observation or actual delivery receipt is claimed.', { changeRequest: 'CR-02', storyScenario, acceptanceRefs: [acceptanceId], given, steps, observedResult: null }));
}
const b1 = 'GAL-001/SESSION-001/u1/e1/pinned-standard/C1';
const deliveryInput = { batchId: 'GAL-B001', deviceId: 'GAL-001', membershipId: 'member-001', reportId: 'report-001', reportHash: 'illustrative-current-report-hash', expectedBasis: b1 };
const progressMembers = [
  { deviceId: 'GAL-001', status: 'delivered', reportId: 'report-001' },
  { deviceId: 'GAL-002', status: 'awaiting-adjudication', reportId: null },
  { deviceId: 'GAL-003', status: 'awaiting-evidence', reportId: null },
];
addCase('partial-batch-delivery', 'SC-B01', 'Deliver one eligible phone independently', 'GAL-B001 contains GAL-001 with a current supported human-approved appearance result, GAL-002 awaiting adjudication and GAL-003 awaiting evidence. GAL-001 has complete effective independent reviews and no unresolved conflict.', 'The Senior reviewer creates its immutable approved report and separately delivers GAL-001.', ['GAL-001 is delivered while the two unresolved members remain unchanged.', 'Batch status is partially_delivered, with one delivered and two pending; no blanket completion.'], ['command.create-report', 'command.deliver-phone', 'query.batch.progress', 'rule.delivery-eligibility', 'rule.batch-aggregation'], [
  step('command.create-report', 'role.senior-reviewer', { deviceId: 'GAL-001', resultId: 'result-001', expectedBasis: b1 }, 'allowed', { state: { reportId: 'report-001', immutable: true, fullRpgGrade: null, photoHandoff: 'attributable references', delivery: null } }, 'senior-final'),
  step('command.deliver-phone', 'role.senior-reviewer', deliveryInput, 'allowed', { state: { deviceId: 'GAL-001', deliveryStatus: 'delivered', otherDevices: 'unchanged', finalApproval: 'preserved' } }, 'senior-final'),
  step('query.batch.progress', 'role.senior-reviewer', { batchId: 'GAL-B001' }, 'allowed', { rows: [{ batchId: 'GAL-B001', status: 'partially_delivered', memberCount: 3, deliveredCount: 1, pendingCount: 2, members: progressMembers }] }, 'senior-final'),
]);
addCase('batch-zero-delivered', 'SC-B02', 'No delivered members means pending', 'Three registered accessible iPhones have eligible, evidence-pending and review-pending states. No batch or delivery has been created.', 'The Phone inspector creates a batch, adds those registered phones and opens progress.', ['The batch remains pending with deliveredCount zero.', 'Eligible is not delivered and all current members remain listed.'], ['command.create-batch', 'command.add-batch-member', 'query.batch.progress', 'rule.batch-aggregation'], [
  step('command.create-batch', 'role.phone-inspector', { label: 'Galaxy intake 001' }, 'allowed', { state: { batchId: 'GAL-B001', status: 'pending', memberCount: 0 } }, 'inspector'),
  ...['GAL-001', 'GAL-002', 'GAL-003'].map(deviceId => step('command.add-batch-member', 'role.phone-inspector', { batchId: 'GAL-B001', deviceId }, 'allowed', { state: { registeredPhone: 'unchanged', membership: 'added', status: 'pending' } }, 'inspector')),
  step('query.batch.progress', 'role.phone-inspector', { batchId: 'GAL-B001' }, 'allowed', { rows: [{ status: 'pending', memberCount: 3, deliveredCount: 0, pendingCount: 3 }] }, 'inspector'),
]);
addCase('batch-all-delivered', 'SC-B03', 'All current members delivered completes the batch', 'GAL-B001 has three current members, all with current supported approved reports; two have already been validly delivered.', 'The Senior reviewer delivers the third current eligible report.', ['Only after every non-empty current member is delivered is batch status delivered.', 'Historical stale deliveries alone never satisfy completion.'], ['command.deliver-phone', 'query.batch.progress', 'rule.batch-aggregation'], [
  step('command.deliver-phone', 'role.senior-reviewer', { ...deliveryInput, deviceId: 'GAL-003', membershipId: 'member-003', reportId: 'report-003', reportHash: 'illustrative-report-003-hash', expectedBasis: 'GAL-003/SESSION-003/u1/e1/pinned-standard/C3' }, 'allowed', { state: { deviceId: 'GAL-003', deliveryStatus: 'delivered' } }, 'senior-final'),
  step('query.batch.progress', 'role.senior-reviewer', { batchId: 'GAL-B001' }, 'allowed', { rows: [{ status: 'delivered', memberCount: 3, deliveredCount: 3, pendingCount: 0 }] }, 'senior-final'),
]);
addCase('selective-evidence-invalidation', 'SC-B04', 'Replacement evidence is selective', 'GAL-001 has immutable e1 report/delivery history and current screen/housing component bindings. A replacement frame photo changes only its frame/housing dependency. GAL-002 and GAL-003 are unrelated.', 'A Senior reviewer explicitly reopens the approved result with a reason; the authorized Inspector then uploads the replacement frame evidence.', ['Only dependent GAL-001 frame/housing claims and current phone eligibility become stale.', 'Unchanged screen observations and other phones remain unchanged; old report/delivery bytes remain immutable history.', 'No unchanged opinion is automatically current; explicit validated own-component carry is required.'], ['command.upload-photos', 'rule.selective-invalidation', 'query.delivery.current', 'query.review.history'], [
  step('command.reopen-review', 'role.senior-reviewer', { deviceId: 'GAL-001', expectedBasis: b1, reason: 'A new frame photo corrects evidence used by the approved result.' }, 'allowed', { state: { currentApprovalEligible: false, priorApprovalBytes: 'unchanged', priorReportBytes: 'unchanged', priorDeliveryBytes: 'unchanged', newAssessment: null } }, 'senior-final'),
  step('command.upload-photos', 'role.phone-inspector', { deviceId: 'GAL-001', view: 'edges', image: 'New attributable frame-image fixture', expectedEvidenceRevision: 1 }, 'allowed', { state: { affectedComponents: ['frame-housing'], retainedComponents: ['screen-appearance'], otherDevices: 'unchanged', priorReportBytes: 'unchanged', priorDeliveryBytes: 'unchanged', automaticOpinionCarries: 0 } }, 'inspector'),
  step('query.delivery.current', 'role.senior-reviewer', { deviceId: 'GAL-001', reportId: 'report-001' }, 'allowed', { rows: [{ reportId: 'report-001', currentBasis: false, eligible: false, deliveryStatus: 'stale', report: null }] }, 'senior-final'),
]);
addCase('immutable-report-history', 'SC-B05', 'Report history survives basis changes', 'An approved immutable GAL-001 report records e1 content/hash. Relevant replacement evidence makes e2 current; current peer disclosure is not yet unlocked.', 'A user reads history and current report eligibility.', ['The e1 report hash, original basis, original approval and stored content remain unchanged.', 'Current eligibility is false and peer report contents remain redacted until the current disclosure gate opens.'], ['state.delivery-report', 'query.review.history', 'query.delivery.current', 'rule.immutable-report'], [
  step('query.review.history', 'role.senior-reviewer', { deviceId: 'GAL-001' }, 'allowed', { rows: [{ reportId: 'report-001', originalBasis: b1, originalHash: 'illustrative-current-report-hash', immutableContent: 'retained, disclosure-redacted', currentBasis: false }], state: { unchanged: true } }, 'senior-final'),
  step('query.delivery.current', 'role.senior-reviewer', { deviceId: 'GAL-001', reportId: 'report-001' }, 'allowed', { rows: [{ currentBasis: false, eligible: false, report: null }], state: { unchanged: true } }, 'senior-final'),
]);
addCase('validated-component-carry', 'SC-B06', 'Carry only a proven unchanged own component', 'Frame evidence changed for GAL-001, but screen binding semantic/source/consumed-evidence hashes remain exactly equal. admin-a authored the original screen opinion. The new frame still needs fresh review.', 'admin-a explicitly validates the screen opinion carry against the current target binding.', ['Append one immutable own-opinion link with original bytes/reviewer and both exact bases.', 'The unchanged component can participate on the target basis; changed components still need fresh review and a second distinct complete account is still required.'], ['command.carry-opinion', 'state.opinion-carry', 'rule.carry-integrity', 'rule.independent-reviews'], [
  step('command.carry-opinion', 'role.administrator', { deviceId: 'GAL-001', sourceReviewId: 'review-a-e1', component: 'screen-appearance', sourceBindingId: 'binding-screen-e1', targetBindingId: 'binding-screen-e2', expectedBasis: 'GAL-001/SESSION-001/u1/e2/pinned-standard/C2', rationale: 'Exact screen semantics, pinned criteria and consumed lit-screen evidence are unchanged; frame evidence is independent.' }, 'allowed', { state: { carry: 'validated-own-screen-only', originalOpinionBytes: 'unchanged', originalReviewer: 'admin-a', changedComponentsNeedFreshReview: ['frame-housing'], finalApproval: null } }, 'admin-a'),
]);
addCase('invalid-component-carry', 'SC-B07', 'Reject unproven or peer opinion reuse', 'A requested component differs in consumed evidence/source/meaning, or the actor is not its original reviewer.', 'An Administrator requests the carry operation.', ['CARRY_BASIS_MISMATCH rejects changed/unproven component reuse.', 'CARRY_NOT_OWN_OPINION rejects peer-authored reuse; all state stays unchanged.'], ['command.carry-opinion', 'rule.carry-integrity'], [
  step('command.carry-opinion', 'role.administrator', { deviceId: 'GAL-001', sourceReviewId: 'review-a-e1', component: 'frame-housing', sourceBindingId: 'binding-frame-e1', targetBindingId: 'binding-frame-e2', expectedBasis: 'GAL-001/SESSION-001/u1/e2/pinned-standard/C2', rationale: 'Attempt changed-frame reuse.' }, 'denied', { reasonCodes: ['CARRY_BASIS_MISMATCH'], state: { unchanged: true } }, 'admin-a'),
  step('command.carry-opinion', 'role.administrator', { deviceId: 'GAL-001', sourceReviewId: 'review-a-e1', component: 'screen-appearance', sourceBindingId: 'binding-screen-e1', targetBindingId: 'binding-screen-e2', expectedBasis: 'GAL-001/SESSION-001/u1/e2/pinned-standard/C2', rationale: 'Attempt another reviewer opinion reuse.' }, 'denied', { reasonCodes: ['CARRY_NOT_OWN_OPINION'], state: { unchanged: true } }, 'admin-b'),
]);
addCase('unauthorized-delivery', 'SC-B08', 'Only the authorized role may create reports and deliver', 'GAL-001 has a current eligible report, but the account holds only Phone inspector or Administrator. Report creation uses the authored AI-decided Senior reviewer default; delivery uses the fixed user-confirmed Senior reviewer answer.', 'That account attempts report creation or delivery.', ['ROLE_NOT_ALLOWED rejects the operation atomically.', 'No report, delivery receipt, phone status or batch aggregation changes.'], ['command.create-report', 'command.deliver-phone', 'rule.trusted-authority', 'rule.delivery-eligibility'], [
  step('command.create-report', 'role.administrator', { deviceId: 'GAL-001', resultId: 'result-001', expectedBasis: b1 }, 'denied', { reasonCodes: ['ROLE_NOT_ALLOWED'], state: { unchanged: true } }, 'admin-a'),
  step('command.deliver-phone', 'role.phone-inspector', deliveryInput, 'denied', { reasonCodes: ['ROLE_NOT_ALLOWED'], state: { unchanged: true } }, 'inspector'),
  step('command.deliver-phone', 'role.administrator', deliveryInput, 'denied', { reasonCodes: ['ROLE_NOT_ALLOWED'], state: { unchanged: true } }, 'admin-a'),
]);
addCase('stale-report-delivery', 'SC-B09', 'Reject stale report or missing approval', 'GAL-001 has an old report on e1 while e2 is current, or the current result lacks separate explicit human final approval.', 'The Senior reviewer tries to deliver or create a report without satisfying the exact current gate.', ['STALE_BASIS or REPORT_NOT_CURRENT prevents stale handoff.', 'FINAL_APPROVAL_REQUIRED blocks a report from merely agreed/adjudicated outcomes; no delivery is created.'], ['command.create-report', 'command.deliver-phone', 'rule.immutable-report', 'rule.delivery-eligibility'], [
  step('command.deliver-phone', 'role.senior-reviewer', deliveryInput, 'denied', { reasonCodes: ['STALE_BASIS', 'REPORT_NOT_CURRENT'], state: { unchanged: true } }, 'senior-final'),
  step('command.create-report', 'role.senior-reviewer', { deviceId: 'GAL-001', resultId: 'unapproved-current-result', expectedBasis: 'GAL-001/SESSION-001/u1/e2/pinned-standard/C2' }, 'denied', { reasonCodes: ['FINAL_APPROVAL_REQUIRED'], state: { unchanged: true } }, 'senior-final'),
]);
addCase('batch-opinion-isolation', 'SC-B10', 'Batch and report paths preserve independent review', 'Only admin-a has a complete effective current review for GAL-002; admin-b has not submitted. Historical reports and own component carry candidates exist.', 'admin-b opens batch progress, current delivery/report and history, or attempts peer carry.', ['Only neutral submitted/pending progress is shown; peer decisions, rationale, summaries and aggregate hints remain absent.', 'Historical reports and carry operations cannot reveal or reuse the peer opinion.'], ['query.batch.progress', 'query.delivery.current', 'query.review.history', 'command.carry-opinion', 'rule.opinion-isolation'], [
  step('query.batch.progress', 'role.administrator', { batchId: 'GAL-B001' }, 'allowed', { rows: [{ members: [{ deviceId: 'GAL-002', status: 'review-pending', neutralBlocker: 'SECOND_REVIEW_REQUIRED', peerOpinions: [], aggregateHints: null }] }] }, 'admin-b'),
  step('query.delivery.current', 'role.administrator', { deviceId: 'GAL-002', reportId: null }, 'allowed', { rows: [{ eligible: false, neutralBlockers: ['SECOND_REVIEW_REQUIRED'], report: null, aggregateHints: null }] }, 'admin-b'),
  step('query.review.history', 'role.administrator', { deviceId: 'GAL-002' }, 'allowed', { redactedFields: ['peer decisions', 'peer rationale', 'peer appearanceOutcome', 'aggregateHints', 'historical report contents'], state: { unchanged: true } }, 'admin-b'),
  step('command.carry-opinion', 'role.administrator', { deviceId: 'GAL-002', sourceReviewId: 'review-a-old', component: 'screen-appearance', sourceBindingId: 'binding-old', targetBindingId: 'binding-current', expectedBasis: 'GAL-002/current', rationale: 'Attempt peer carry before own submission.' }, 'denied', { reasonCodes: ['CARRY_NOT_OWN_OPINION'], state: { unchanged: true } }, 'admin-b'),
]);

change('presentation', 'presentation.device-list', {
  reads: [...candidateDslSource.presentation['presentation.device-list'].reads, 'state.batch-member', 'state.delivery-report', 'state.delivery'],
  summary: 'Bind current phone review progress, batch association and separate per-device delivery status.',
  contract: 'Keep the familiar device list and independent-review progress. Add current batch association and per-device delivery status without exposing peer opinions or making a pending member look delivered.',
});
change('presentation', 'presentation.review-workspace', {
  reads: [...candidateDslSource.presentation['presentation.review-workspace'].reads, 'state.proposal-binding', 'state.opinion-carry'],
  commands: [...new Set([...candidateDslSource.presentation['presentation.review-workspace'].commands, 'command.carry-opinion'])],
  regions: [...candidateDslSource.presentation['presentation.review-workspace'].regions, { elementId: 'carry-own-component', label: 'Explicitly validate unchanged own component opinion', bindsTo: ['command.carry-opinion', 'state.proposal-binding', 'rule.carry-integrity', 'rule.opinion-isolation'] }],
  previewGaps: ['Simulated accounts and local role selection do not establish production authorization.', 'Source/scenario expectations remain authored targets without native/model execution.', 'Batch/report/delivery controls follow S3 contracts; no production persistence, report export or delivery receipt is claimed.'],
});
setObject('presentation', 'presentation.batch-workspace', define('Batch intake and progress bindings', 'New batch list/detail with current member progress and independent eligible-device delivery.', 'This page is Added; no fictional S2 batch page or former all-or-nothing policy is implied. Preserve current pending members, show neutral progress under opinion isolation, and expose per-device delivery only for the fixed Senior reviewer authority.', {
  roles: allActors, reads: ['state.batch', 'state.batch-member', 'state.device', 'state.delivery-report', 'state.delivery', 'state.review-progress'],
  commands: ['command.create-batch', 'command.add-batch-member', 'command.deliver-phone'], queries: ['query.batch.progress', 'query.delivery.current'],
  regions: [
    { elementId: 'batch-list', label: 'Inspection batches', bindsTo: ['state.batch', 'query.batch.progress'] },
    { elementId: 'batch-create', label: 'Create batch and add registered phones', bindsTo: ['command.create-batch', 'command.add-batch-member', 'state.batch-member'] },
    { elementId: 'batch-member-table', label: 'Current device progress with pending members retained', bindsTo: ['query.batch.progress', 'rule.batch-aggregation', 'rule.opinion-isolation'] },
    { elementId: 'deliver-phone', label: 'Deliver one current eligible report', bindsTo: ['command.deliver-phone', 'query.delivery.current', 'rule.delivery-eligibility'] },
  ],
  implementationStatus: 'Authored S3 presentation; local sample behavior only, no trusted native service or delivery execution',
}));
setObject('presentation', 'presentation.report-workspace', define('Approved report and delivery bindings', 'Separate current appearance result, immutable report and exact per-device delivery state.', 'Keep actual business content inside Galaxy Inspection. Report creation freezes an already approved result, and a separate authorized action delivers it. Keep attribution and freshness visible without embedding Rule and source panels in the prototype. Host account/review controls stay outside the business shell.', {
  roles: allActors, reads: ['state.appearance-report', 'state.delivery-report', 'state.delivery', 'state.batch-member', 'state.final-approval'],
  commands: ['command.create-report', 'command.deliver-phone'], queries: ['query.appearance.report', 'query.delivery.current', 'query.review.history'],
  regions: [
    { elementId: 'device-batch-association', label: 'Current batch association', bindsTo: ['state.batch-member', 'query.batch.progress'] },
    { elementId: 'approved-report', label: 'Immutable approved appearance report and attributable photo references', bindsTo: ['state.delivery-report', 'query.delivery.current', 'rule.immutable-report'] },
    { elementId: 'create-report', label: 'Create report from current explicit human approval', bindsTo: ['command.create-report', 'state.final-approval'] },
    { elementId: 'delivery-status', label: 'Separate per-device delivery status', bindsTo: ['query.delivery.current', 'state.delivery', 'rule.delivery-eligibility'] },
  ],
  implementationStatus: 'Authored S3 presentation with local predefined records; no report-generation or production delivery execution claimed',
}));

// A governed correction reopens current eligibility without erasing a past
// approval. The operation is an authored engineering default, not an ecoATM rule.
setObject('state', 'state.review-reopen', define('Governed review correction', 'Attributable reopening of a previously approved phone for correction.', 'Retain the original approval, report and delivery bytes as immutable history. An active reopen suspends current approval/report/delivery eligibility until attributable correction, reassessment, complete current reviews and a new explicit final approval.', {
  references: ['state.device', 'state.final-approval', 'state.review-decision', 'state.delivery-report', 'state.delivery', 'state.audit-history'],
  fields: {
    reopenId: field('text', 'Automatically generated immutable correction identity.'), deviceId: field('text', 'The one approved phone being corrected.'),
    fromBasis: field(basisType, 'Exact previously approved source/evidence/candidate basis.'), actorId: field('trusted Senior reviewer identity', 'Account explicitly authorizing this correction.'),
    reason: field('non-empty text', 'Human reason for reopening this approved result.'), priorApprovalId: field('text', 'Retained immutable prior human approval.'),
    openedAt: field('timestamp text', 'Actual attributable reopen time.'),
    status: field('derived enum: awaiting-correction | awaiting-assessment | completed', 'Derived from the correction history and new approval; do not rewrite the original reopen event.'),
  },
  authorityOrigin: { origin: 'ai-decided', rationale: 'Use the existing final-approval authority to authorize correction of its approved result; ordinary evidence authors cannot silently reopen delivered work.' },
}));
setObject('commands', 'command.reopen-review', define('Reopen approved review', 'Explicitly authorize correction of one approved phone.', 'Only a trusted Senior reviewer with phone access may reopen the exact currently approved basis, with a non-empty reason. Preserve original evidence, reviews, approval, reports and delivery receipts. Suspend current eligibility; reopening alone creates no image, candidate, review, approval, report or delivery.', {
  actors: ['role.senior-reviewer'], reads: ['state.device', 'state.final-approval', 'state.review-reopen', 'state.delivery-report', 'state.delivery'],
  writes: ['state.review-reopen', 'state.audit-history'],
  inputs: { ...deviceInput(), expectedBasis: field(basisType, 'Exact approved phone basis intended for correction.'), reason: field('non-empty text', 'Required human reason for this governed correction.') },
  preconditions: ['Trusted account holds Senior reviewer and phone access.', 'The supplied expectedBasis matches the current approved phone basis.', 'An explicit human approval exists for that basis and no unresolved reopen is active.', 'The correction reason is non-empty.'],
  effects: ['Append an immutable reopen identity, actor, reason, time and prior approval/basis reference with an attributable audit event.', 'Suspend current approval/report/delivery eligibility immediately, including before replacement evidence arrives, while retaining every prior approval/report/delivery byte.', 'Permit subsequent authorized correction operations for this phone; the actual dependency change invalidates only dependent current claims.', 'Require current assessment, complete independent review and any adjudication, and a new explicit human final approval after correction. Reopening does not manufacture any of these records.'],
  errors: [{ code: 'ROLE_NOT_ALLOWED', when: 'Trusted Senior reviewer authority or phone access is absent.' }, { code: 'STALE_BASIS', when: 'The approved basis differs from expectedBasis.' }, { code: 'APPROVAL_REQUIRED', when: 'No explicit approved result exists to reopen.' }, { code: 'REOPEN_ALREADY_ACTIVE', when: 'A correction is already unresolved for this phone.' }, { code: 'REASON_REQUIRED', when: 'The human correction reason is empty.' }],
  authorityOrigin: 'AI-decided engineering default; not a supplier clause or a new user answer.',
}));
for (const id of ['command.receive-upstream', 'command.upload-photos', 'command.inspect-appearance', 'command.request-photo', 'command.review-candidate', 'command.final-approve', 'command.create-report', 'command.deliver-phone']) {
  const command = source.commands[id];
  const finalizing = ['command.final-approve', 'command.create-report', 'command.deliver-phone'].includes(id);
  change('commands', id, {
    reads: [...new Set([...command.reads, 'state.review-reopen'])],
    ...(finalizing ? { preconditions: [...command.preconditions, id === 'command.final-approve' ? 'An active correction has actual attributable corrected evidence and a new current assessment, complete review and any adjudication before this new explicit approval; close the correction only as an attributable resolution event.' : 'No unresolved governed correction suspends current approval/report/delivery eligibility.'] } : {}),
  });
}
for (const id of ['query.delivery.current', 'query.appearance.report', 'query.batch.progress']) {
  const query = source.queries[id];
  change('queries', id, { reads: [...new Set([...query.reads, 'state.review-reopen'])], visibility: [...query.visibility, 'An unresolved governed correction makes the previous approval/report/delivery historical and ineligible for the current result, even before the evidence revision changes.'] });
}
change('state', 'state.audit-history', { references: [...source.state['state.audit-history'].references, 'state.review-reopen'] });
change('commands', 'command.create-report', { effects: [...source.commands['command.create-report'].effects, 'Derive the report appearance summary from the final human-approved resolved component findings, not from the original fixture or either conflicting reviewer summary. Preserve each original reviewer summary separately as its historical opinion.'] });
change('state', 'state.delivery-report', { contract: `${source.state['state.delivery-report'].contract} The immutable appearance summary is a deterministic reading of the final approved resolved component findings; original independent aggregate opinions remain historical review content and cannot silently replace that outcome.` });
addCase('governed-reopen', 'SC-B11', 'Reopen an approved phone explicitly before correction', 'GAL-001 has a current human-approved result and immutable report/delivery history on b1. No reopen is active.', 'An unauthorized Inspector and a stale Senior reviewer attempt reopen; the current Senior reviewer then reopens with an attributable correction reason.', ['Denied attempts preserve complete state.', 'The authorized reopen suspends current eligibility while preserving original approval/report/delivery bytes.', 'No evidence, assessment, review, new approval or delivery is invented.'], ['command.reopen-review', 'state.review-reopen', 'query.delivery.current', 'rule.current-basis'], [
  step('command.reopen-review', 'role.phone-inspector', { deviceId: 'GAL-001', expectedBasis: b1, reason: 'Correct an approved photo.' }, 'denied', { reasonCodes: ['ROLE_NOT_ALLOWED'], state: { unchanged: true } }, 'inspector'),
  step('command.reopen-review', 'role.senior-reviewer', { deviceId: 'GAL-001', expectedBasis: 'older-approved-basis', reason: 'Correct an approved photo.' }, 'denied', { reasonCodes: ['STALE_BASIS'], state: { unchanged: true } }, 'senior-final'),
  step('command.reopen-review', 'role.senior-reviewer', { deviceId: 'GAL-001', expectedBasis: b1, reason: 'New back-cover evidence requires a corrected appearance review.' }, 'allowed', { state: { currentApprovalEligible: false, priorApprovalBytes: 'unchanged', priorReportBytes: 'unchanged', priorDeliveryBytes: 'unchanged', newEvidence: null, newAssessment: null, newReview: null, newApproval: null } }, 'senior-final'),
  step('query.delivery.current', 'role.senior-reviewer', { deviceId: 'GAL-001' }, 'allowed', { rows: [{ deviceId: 'GAL-001', currentBasis: false, eligible: false, reason: 'governed-correction-open' }] }, 'senior-final'),
]);
change('presentation', 'presentation.review-workspace', {
  reads: [...source.presentation['presentation.review-workspace'].reads, 'state.review-reopen'],
  commands: [...source.presentation['presentation.review-workspace'].commands, 'command.reopen-review'],
  regions: [...source.presentation['presentation.review-workspace'].regions, { elementId: 'reopen-review', label: 'Explicitly reopen an approved result with a reason', bindsTo: ['command.reopen-review'], dependencyRefs: ['state.review-reopen', 'state.final-approval'] }],
});

// Current approval is suspended immediately on reopen, before a photo revision
// changes. Every read surface uses this guard rather than the historical bytes.
change('state', 'state.device', {
  references: [...new Set([...source.state['state.device'].references, 'state.review-reopen'])],
  fields: { ...source.state['state.device'].fields, status: { ...source.state['state.device'].fields.status,
    type: source.state['state.device'].fields.status.type.replace(' | approved', ' | review-reopened | approved'),
    description: 'Derived current workflow status. An unresolved governed correction is review-reopened rather than approved, even before its evidence revision changes.',
  } },
});
change('presentation', 'presentation.review-workspace', {
  localStatusAliases: { ...source.presentation['presentation.review-workspace'].localStatusAliases, 'review-reopened': 'review-reopened' },
});
for (const id of ['query.review.current', 'query.device.board']) {
  const query = source.queries[id];
  change('queries', id, {
    reads: [...new Set([...query.reads, 'state.review-reopen'])],
    visibility: [...query.visibility, 'An unresolved governed reopen suspends current approval even while prior evidence and approval bytes are unchanged. The phone status is review-reopened; retained prior decisions are historical and cannot authorize the current correction.'],
    projection: { ...query.projection,
      ...(id === 'query.review.current' ? { approvalAvailable: field('bool', 'False while governed correction is awaiting-correction or awaiting-assessment; old approval bytes and prior reviews do not bypass new current evidence, assessment, review and final approval.') } : { status: field('derived status', 'Includes review-reopened during unresolved governed correction, never approved merely because the historical approval basis is unchanged.') }),
    },
  });
}
change('state', 'state.delivery-report', {
  fields: { ...source.state['state.delivery-report'].fields,
    appearanceSummary: field('non-empty text', 'Deterministic readable summary of the final human-approved resolved component findings. Neither the initial fixture summary nor either conflicting reviewer aggregate is authoritative.'),
  },
});
// Selective invalidation retains independent observations as prior support. It
// never fabricates a new current assessment, opinion, approval or delivery.
change('queries', 'query.appearance.current', {
  contract: 'Read the current appearance proposal when its complete basis is valid. After a consumed dependency changes, return no current candidate or aggregate proposal; separately label each component as current, prior-supported, assessment-needed or evidence-needed. Retain a prior observation only when its original valid assessment and exact component semantic/source/consumed-evidence bindings still match. This projection creates no new assessment and carries no reviewer opinion.',
  reads: [...new Set([...source.queries['query.appearance.current'].reads, 'state.evidence-invalidation', 'state.proposal-binding'])],
  projection: {
    ...source.queries['query.appearance.current'].projection,
    candidateId: field('text or null', 'Current supported proposal identity; null while the complete current assessment basis is stale or unavailable.', { nullable: true }),
    basis: field(`${basisType} or null`, 'Exact consumed current proposal basis; null when no supported current assessment exists.', { nullable: true }),
    findings: field('list of appearance-finding records', 'Current supported findings only. Retained historical observations belong to componentObservations and do not constitute current findings.'),
    proposedOutcome: field('text or null', 'Current appearance-only aggregate proposal; null while assessmentValid is false. Never final approval.', { nullable: true }),
    assessmentValid: field('bool', 'True only when the complete current assessment basis is valid; retained independent observations cannot make this true.'),
    componentObservations: field('list of record: id, area, views, status, finding, sourceAssessmentRevision, sourceEvidenceRevision', 'Status is current, prior-supported, assessment-needed or evidence-needed. Prior-supported exposes an unchanged observation from a retained valid assessment only after exact semantic/source/per-view dependency equality. Changed components have null finding until reassessed; required missing support is evidence-needed. Retain source revisions, label prior support explicitly and expose no peer opinion or proof hashes.'),
  },
  visibility: [...source.queries['query.appearance.current'].visibility, 'A prior-supported component is an observation only. It does not establish a new current proposal, complete review account, validated opinion carry, approval, report or delivery. Missing required support remains evidence-needed; changed available evidence remains assessment-needed until an explicit new assessment.'],
});
change('presentation', 'presentation.evidence-workspace', {
  contract: `${source.presentation['presentation.evidence-workspace'].contract} Distinguish retained prior-supported component observations from current findings. Hide the aggregate proposed outcome while assessmentValid is false; changed components request reassessment without erasing independent observations.`,
});
const selectiveTrace = source.scenarios['scenario.selective-evidence-invalidation'];
change('scenarios', 'scenario.selective-evidence-invalidation', {
  steps: [...selectiveTrace.steps, step('query.appearance.current', 'role.phone-inspector', { deviceId: 'GAL-001' }, 'allowed', { rows: [{ candidateId: null, basis: null, assessmentValid: false, findings: [], proposedOutcome: null, componentObservations: [{ id: 'screen-appearance', status: 'prior-supported', finding: 'Retained unchanged screen observation', sourceAssessmentRevision: 1, sourceEvidenceRevision: 1 }, { id: 'frame-housing', status: 'assessment-needed', finding: null }] }], state: { unchanged: true } }, 'inspector')],
});
// S3 adds assessmentRevision to every concrete basis declaration. Clone only
// changed S3 objects; earlier S1/S2 definitions remain immutable for comparison.
const priorBasisType = 'record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId';
for (const section of ['state', 'commands', 'queries']) {
  for (const [id, object] of Object.entries(source[section])) {
    const delta = {};
    for (const group of ['fields', 'inputs', 'projection']) {
      if (!object[group]) continue;
      const declarations = Object.fromEntries(Object.entries(object[group]).map(([key, declaration]) => {
        if (typeof declaration.type !== 'string') return [key, declaration];
        const type = declaration.type.startsWith(priorBasisType) ? declaration.type.replace(priorBasisType, basisType) : declaration.type === 'basis record' ? basisType : declaration.type;
        return [key, type === declaration.type ? declaration : { ...declaration, type }];
      }));
      if (JSON.stringify(declarations) !== JSON.stringify(object[group])) delta[group] = declarations;
    }
    if (Object.keys(delta).length) change(section, id, delta);
  }
}
const reopenTrace = source.scenarios['scenario.governed-reopen'];
change('scenarios', 'scenario.governed-reopen', {
  steps: [...reopenTrace.steps,
    step('query.review.current', 'role.senior-reviewer', { deviceId: 'GAL-001' }, 'allowed', { rows: [{ approvalAvailable: false, progress: { status: 'review-reopened' }, unavailableReasons: ['GOVERNED_CORRECTION_OPEN'] }] }, 'senior-final'),
    step('query.device.board', 'role.senior-reviewer', { search: 'GAL-001' }, 'allowed', { rows: [{ deviceId: 'GAL-001', status: 'review-reopened' }] }, 'senior-final'),
  ],
});
completeAuthoredContracts(source);

export const batchCandidateDslSource = source;
export const batchCandidateDslChanges = Object.fromEntries(
  [...candidateDslSource.semanticCategories.map(category => category.section), 'sources', 'scenarios'].flatMap(section =>
    Object.entries(source[section]).flatMap(([id, value]) => {
      const previous = candidateDslSource[section][id];
      return !previous ? [[id, 'Added']] : JSON.stringify(value) !== JSON.stringify(previous) ? [[id, 'Changed']] : [];
    }),
  ),
);
