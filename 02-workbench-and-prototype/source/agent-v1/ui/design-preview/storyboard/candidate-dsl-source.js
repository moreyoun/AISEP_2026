import { proposalDslSource, completeAuthoredContracts } from './proposal-dsl-source.js';

// Full authored S2 projection, derived without changing the retained S1 source.
// Contracts and acceptance expectations are review data, not executable RDL.
const field = (type, description, options = {}) => ({ type, required: true, nullable: false, description, ...options });
const define = (name, summary, contract, details = {}) => ({ name, summary, contract, sourceRefs: ['source.cr-01'], ...details });
const basisType = 'record: deviceId, acquisitionSessionId, upstreamRecordId, upstreamRevision, evidenceRevision, standardId, standardHash, candidateId';
const inputDevice = () => ({ deviceId: field('text', 'Explicit selected iPhone identity.') });
const actors = ['role.phone-inspector', 'role.senior-reviewer', 'role.administrator', 'role.senior-administrator'];
const reviewEvidencePolicy = {
  insufficientOutcome: 'unknown', changesPinnedCriteria: false, overwritesUpstreamObservations: false,
  contradictionResolution: 'Attributable upstream correction or additional evidence; no vote can substitute for it.',
};
const opinionDisclosure = {
  requiresCurrentSubmissions: 2, distinctAccounts: true,
  hiddenFields: ['decisions', 'rationale', 'appearanceOutcome', 'aggregateHints'],
  staleSubmissionCounts: false,
  appliesTo: ['current', 'history', 'report', 'worklist', 'audit'],
};
const candidate = {
  ...proposalDslSource,
  snapshot: 'S2',
  scenarioObserved: null,
  scope: {
    ...proposalDslSource.scope,
    reviewPolicy: 'Two distinct Administrator accounts submit independent current-basis appearance reviews; an eligible third Senior Administrator adjudicates disagreements. A Senior reviewer separately gives explicit human final approval.',
    excludedFutureScope: ['Batch handling', 'Delivery workflow'],
  },
  clarification: {
    ...proposalDslSource.clarification,
    peerVisibility: 'After both distinct Administrator accounts submit on the current basis.',
    seniorIdentity: 'A Senior Administrator different from both initial reviewers and every current evidence author.',
    provenance: 'Authored user-confirmed CR-01 story answers; not observed submissions or a completed model run.',
  },
  interpretation: {
    ...proposalDslSource.interpretation,
    snapshotPolicy: 'S2 is an authored CR-01 story definition, not a production revision/hash or the historical r4 specification. Conversation owns whether it is pending or locally applied; this definition alone establishes no production adoption. S1 remains immutable for comparison.',
  },
  previewLimitations: [
    'This complete semantic projection is authored review data. It is not native executable RDL, a model output or authenticated service authorization.',
    'The candidate prototype demonstrates predefined local scenarios and simulated accounts. Its local decisions do not establish persistent, production or upstream behavior.',
    'Full-basis invalidation, row authorization, immutable evidence/review storage and governed reopen require their existing production services.',
    'Acceptance traces below state expected behavior. No model run, physical phone observation, scenario execution or delivery receipt is recorded.',
    'Supplier clause interpretations retain their original pending_review status; CR-01 changes project review policy only.',
  ],
};
const copiedSections = new Set();
function setObject(section, id, value) {
  if (!copiedSections.has(section)) { candidate[section] = { ...proposalDslSource[section] }; copiedSections.add(section); }
  candidate[section][id] = value;
}
function change(section, id, delta) {
  const prior = candidate[section][id];
  setObject(section, id, { ...prior, ...delta, sourceRefs: [...new Set([...(prior.sourceRefs || []), ...(delta.sourceRefs || []), 'source.cr-01'])] });
}
function extendRule(id, targets) {
  const prior = candidate.invariants[id];
  change('invariants', id, { constrains: [...new Set([...prior.constrains, ...targets])] });
}
function step(ref, actor, input, status, details = {}, account) {
  return { kind: ref.startsWith('query.') ? 'query' : 'command', ref, actor, ...(account ? { actorAccount: account } : {}), input, expect: { status, ...details } };
}

setObject('sources', 'source.cr-01', define('CR-01 independent review policy', 'Authored feedback and the two supplied clarification answers.', 'User-confirmed project policy in the authored story. It changes review cardinality, visibility and adjudication authority; it does not change ecoATM criteria, functional tests or batch scope.', {
  sourceRefs: ['source.opening', 'source.design-contract', 'source.appearance-scope'],
  kind: 'Authored requirement-change receipt',
  originalText: 'Each phone needs two independent administrator reviews. If their decisions differ, a senior administrator should make the final decision.',
  selectedRegion: 'Prototype / Device detail / Review',
  answers: { peerVisibility: 'After both submit', seniorIdentity: 'A separate Senior Administrator, different from both reviewers and the evidence author' },
  artifactPath: 'docs/case-studies/galaxy-inspection/storyline/2026-11-28/REQUIREMENT-CHANGE.md',
  targetManifest: 'docs/case-studies/galaxy-inspection/storyline/2026-11-28/target-artifacts.json',
  historicalAnchor: 'Retained r4 preserves Power/LCD/Mechanicals opinion categories; this appearance-only target does not claim new functional tests.',
  observedSubmission: false,
}));
change('sources', 'source.appearance-scope', {
  contract: 'Preserve the iPhone appearance-only responsibility and provenance boundaries. CR-01 adds independent reviews and adjudication in S2; later batch/report/delivery policy remains outside this snapshot.',
});

change('roles', 'role.senior-reviewer', {
  summary: 'Give separate explicit human final approval after current reviews and any required adjudication.',
  contract: 'The retained Senior reviewer role owns final approval. It no longer substitutes for either Administrator review. Holding this role does not grant Senior Administrator adjudication authority; a trusted account may separately hold both roles.',
  reviewAccountsPerPhone: 0,
  responsibilities: ['View current evidence and supplied context', 'Request missing evidence', 'Inspect the current resolved review basis', 'Give explicit human final approval'],
  cannot: ['Submit an Administrator review without that role', 'Adjudicate without Senior Administrator authority and identity separation', 'Approve missing evidence, stale reviews or unresolved conflicts'],
});
setObject('roles', 'role.administrator', define('Administrator', 'Two accounts of this one role review each phone independently.', 'Administrator A and Administrator B are distinct trusted accounts, not distinct role definitions. Each submits one complete phone-level review on the current basis; prior peer opinions cannot influence an unsubmitted current review.', {
  canonicalName: 'Administrator', reviewAccountsPerPhone: 2,
  responsibilities: ['Read supplied context and current appearance evidence', 'Submit own component decisions and rationale', 'Request missing evidence', 'See peer opinions only after both current submissions'],
  cannot: ['Occupy both review slots with one account', 'See peer decisions, notes or aggregate hints before both submit', 'Adjudicate or finalize by holding Administrator alone'],
}));
setObject('roles', 'role.senior-administrator', define('Senior Administrator', 'Adjudicate current disagreements as an eligible third account.', 'A trusted Senior Administrator must differ from both initial reviewers and every author of the current appearance evidence. This adjudication authority does not itself grant the separate Senior reviewer final-approval role.', {
  canonicalName: 'Senior Administrator',
  responsibilities: ['Inspect eligible current conflicts and their grounded evidence', 'Record supported component resolutions and a non-empty rationale', 'Request missing evidence'],
  cannot: ['Adjudicate own initial review', 'Adjudicate evidence authored by the same account', 'Replace missing evidence with a vote', 'Overwrite supplied observations or pinned criteria', 'Automatically grant human final approval'],
}));

change('state', 'state.device', {
  references: [...proposalDslSource.state['state.device'].references, 'state.review-progress'],
  fields: {
    ...proposalDslSource.state['state.device'].fields,
    status: field('enum: awaiting-photos | awaiting-assessment | evidence-requested | ready-for-review | awaiting-second-review | awaiting-senior-adjudication | reviewed | approved | stale', 'Derived status; one submission remains awaiting-second-review and unresolved conflicts prevent approval.', { default: 'awaiting-photos' }),
  },
});
change('state', 'state.evidence-gaps', {
  fields: { ...proposalDslSource.state['state.evidence-gaps'].fields, requestedBy: field('trusted actor identity', 'Authorized Inspector, Administrator, Senior Administrator or Senior reviewer requesting evidence.') },
});
change('state', 'state.review-decision', {
  name: 'Independent Administrator review',
  summary: 'One immutable phone-level record per Administrator account and current basis.',
  contract: 'Each of two distinct Administrator accounts submits complete appearance-area decisions, rationale and appearance summary on the same current basis. Keep submission status and actor identity; preserve older records as history. A first review never completes review or grants final approval.',
  references: ['state.device', 'state.appearance-candidate', 'state.appearance-finding', 'state.photo-evidence', 'state.upstream-context', 'state.review-progress'],
  fields: {
    reviewId: field('text', 'Automatically allocated immutable review identity.'),
    deviceId: field('text', 'Reviewed iPhone.'), reviewerId: field('trusted Administrator identity', 'Authenticated account, distinct from the second reviewer.'),
    candidateId: field('text', 'Current appearance proposal identity.'), basis: field(basisType, 'Full current assessment/evidence/upstream/source basis.'),
    decisions: field('list of record: findingId, area, criterionOutcome, decision accept/revise/unknown, revisedText, evidenceReferences', 'One complete decision per required appearance area. Unknown is retained where support is insufficient; revisions need text and attributable evidence.'),
    rationale: field('non-empty text', 'Required own rationale; hidden from peers until both current submissions.'),
    appearanceOutcome: field('non-empty text', 'Appearance-only summary; never a functional-test or complete RPG conclusion.'),
    submissionState: field('enum: submitted | stale', 'A draft is not a complete submitted review.'),
    submittedAt: field('timestamp text', 'Actual complete submission time.'), current: field('bool', 'Derived freshness; stale submissions never count toward two.'),
  },
});
setObject('state', 'state.review-progress', define('Current independent-review progress', 'Derived current submissions, comparison and unresolved component conflicts.', 'Count exactly two complete reviews by distinct Administrator accounts on the current basis. Progress metadata may show submitted/pending without exposing any opinion or aggregate hint. Component disagreement is compared only after both current submissions.', {
  references: ['state.device', 'state.review-decision', 'state.appearance-candidate', 'state.adjudication'],
  fields: {
    deviceId: field('text', 'Reviewed iPhone.'), basis: field(basisType, 'Exact current basis shared by the two counted reviews.'),
    requiredSubmissions: field('integer', 'Two complete distinct-account submissions.', { default: 2 }),
    currentReviewIds: field('list of text', 'Counted review identities; excludes stale or duplicate-account submissions.'),
    reviewerStates: field('list of record: reviewerId, submitted/pending', 'Progress only; never decisions, notes or aggregate hints.'),
    status: field('enum: awaiting-reviews | awaiting-second-review | awaiting-senior-adjudication | awaiting-evidence | resolved | stale', 'Resolved means review resolution only; explicit final human approval still follows. Required unknown evidence leaves awaiting-evidence.'),
    conflicts: field('list of record: conflictId, findingId, firstReviewId, secondReviewId, firstDecision, secondDecision', 'Only current conflicting components, disclosed after both complete current submissions.'),
    adjudicationIds: field('list of text', 'Current grounded resolutions, one for each current conflict; no stale record establishes eligibility.'),
  },
}));
setObject('state', 'state.adjudication', define('Senior adjudication record', 'Attributable third-person resolution of current component conflicts.', 'Append a current source-consistent senior decision grounded in the existing conflict, candidate and evidence. The senior identity differs from both reviewers and current evidence authors. Missing evidence remains unknown; this record does not finalize the device.', {
  references: ['state.device', 'state.review-decision', 'state.review-progress', 'state.appearance-candidate', 'state.appearance-finding', 'state.photo-evidence', 'state.upstream-context'],
  fields: {
    adjudicationId: field('text', 'Automatically allocated immutable decision identity.'), deviceId: field('text', 'Adjudicated iPhone.'),
    seniorId: field('trusted Senior Administrator identity', 'Eligible third account, different from both reviewers and current evidence authors.'),
    conflictReferences: field('list of record: conflictId, findingId, firstReviewId, secondReviewId', 'Exact current conflict and the two complete current reviews.'),
    componentResolutions: field('list of record: findingId, criterionOutcome, resolvedText, evidenceReferences, sourceClauses', 'Supported appearance resolution, or explicit unknown while required evidence is missing.'),
    rationale: field('non-empty text', 'Grounded reason for each resolution and any remaining evidence gap.'),
    basis: field(basisType, 'Exact current assessment/evidence/upstream/source basis.'),
    adjudicatedAt: field('timestamp text', 'Actual adjudication submission time.'),
    status: field('enum: resolved | awaiting-evidence | stale', 'Awaiting-evidence leaves affected findings unknown and blocks final approval.'),
    current: field('bool', 'False after a relevant basis or conflict change.'),
  },
}));
change('state', 'state.final-approval', {
  summary: 'Separate explicit approval after two current reviews and complete conflict resolution.',
  contract: 'Only the retained Senior reviewer final-approval role can explicitly approve. Two complete distinct-account current reviews, every required senior adjudication and supported current findings are prerequisites. Saving either a review or an adjudication never creates this approval.',
  references: [...proposalDslSource.state['state.final-approval'].references, 'state.review-progress', 'state.adjudication'],
  fields: {
    approvalId: field('text', 'Automatically allocated immutable approval identity.'), deviceId: field('text', 'Approved phone.'),
    reviewIds: field('list of text', 'Exactly two complete current independent Administrator reviews.'),
    adjudicationIds: field('list of text', 'All current required conflict resolutions; empty when both reviews agree.'),
    approvedBy: field('trusted Senior reviewer identity', 'Separate explicit final-approval authority.'), approvedAt: field('timestamp text', 'Actual explicit approval time.'),
    basis: field(basisType, 'Exact supported current basis.'), current: field('bool', 'Derived validity for current phone inputs.'),
  },
});
change('state', 'state.appearance-report', {
  contract: 'The per-phone human-approved appearance result retains both independent review identities, required adjudications, explicit final approval and separate supplied upstream facts. This adds no batch, export or delivery subsystem. Stale or unsupported records cannot establish a current approved result.',
  references: [...proposalDslSource.state['state.appearance-report'].references, 'state.adjudication'],
  fields: {
    ...proposalDslSource.state['state.appearance-report'].fields,
    humanDecision: field('record: reviewIds, adjudicationIds, approvalId, approvedBy, summary, rationale, time', 'Two reviews, any required third-person adjudications and separate explicit human approval.'),
    fullRpgGrade: field('null', 'Unavailable in the appearance-only scope.', { nullable: true, default: null }),
  },
});
change('state', 'state.audit-history', {
  contract: 'Append attributable evidence, upstream revisions, reviews, adjudications and approvals without overwriting prior records. Audit reads apply peer-opinion isolation as well as phone access; historical opinions cannot reveal the peer view before two current submissions.',
  references: [...proposalDslSource.state['state.audit-history'].references, 'state.adjudication', 'state.review-progress'],
});

change('commands', 'command.request-photo', {
  actors,
  preconditions: ['Trusted actor has phone access and evidence-request authority.', ...proposalDslSource.commands['command.request-photo'].preconditions.slice(1)],
});
for (const id of ['command.receive-upstream', 'command.upload-photos', 'command.inspect-appearance', 'command.request-photo']) {
  const command = candidate.commands[id];
  change('commands', id, {
    reads: [...command.reads, 'state.review-progress', 'state.adjudication'],
    writes: [...command.writes, 'state.review-progress', 'state.adjudication'],
    effects: [...command.effects, 'When this operation changes or explicitly rejects a relevant supporting basis, mark dependent independent reviews and adjudications stale, reset the current two-submission/conflict gate, and invalidate dependent final approval/current result. Retain original records and unrelated supported observations; merely requesting optional evidence never changes the basis.'],
  });
}
change('commands', 'command.review-candidate', {
  name: 'Submit independent review', summary: 'Append one complete Administrator review on the current phone basis.',
  contract: 'Each of two distinct Administrator accounts independently submits one phone-level review. Compare only complete current submissions; reject reuse of the same account. Unknown findings remain unknown rather than being forced into a supported conclusion. Neither first submission nor agreement grants final approval.',
  actors: ['role.administrator'],
  reads: ['state.device', 'state.appearance-candidate', 'state.appearance-finding', 'state.photo-evidence', 'state.upstream-context', 'state.evidence-gaps', 'state.review-decision', 'state.review-progress', 'state.final-approval', 'source.ecoatm'],
  writes: ['state.device', 'state.review-decision', 'state.review-progress', 'state.audit-history'],
  inputs: {
    ...inputDevice(), candidateId: field('text', 'Current candidate identity.'), expectedBasis: field(basisType, 'Exact basis independently reviewed.'),
    decisions: candidate.state['state.review-decision'].fields.decisions,
    rationale: field('non-empty text', 'Required own rationale.'), appearanceOutcome: field('non-empty text', 'Own appearance-only summary.'),
  },
  preconditions: ['Trusted account holds Administrator and phone access.', 'The selected candidate, phone and full expected basis are current.', 'This account has no counted current submission; at most two distinct Administrator accounts can occupy the current review slots.', 'Every required appearance area has an own decision; revise needs text/evidence and unknown retains its missing-evidence reason. Rationale and appearance summary are non-empty.', 'Any changed approved result first requires governed reopen; no in-place replacement can bypass approval history.'],
  effects: ['Append an immutable current-basis review with trusted actor, component decisions, rationale and submission time.', 'One complete review leaves awaiting-second-review. Two matching current reviews resolve review only if required evidence supports the outcomes.', 'After both submit, compare component outcomes. Record disagreement references and set awaiting-senior-adjudication for unresolved conflicts.', 'Keep insufficient findings unknown, disclose opinions only after both current submissions, and leave explicit final approval absent.'],
  errors: [{ code: 'ROLE_NOT_ALLOWED', when: 'The trusted actor lacks Administrator or phone access.' }, { code: 'DUPLICATE_REVIEWER', when: 'The same account attempts both current review slots or resubmits a counted current review.' }, { code: 'REVIEW_SLOTS_COMPLETE', when: 'Two current distinct reviews already exist.' }, { code: 'REVIEW_INCOMPLETE', when: 'A required component decision, revised text, rationale or summary is missing.' }, { code: 'EVIDENCE_UNRESOLVED', when: 'A claimed supported outcome has missing required evidence; it must remain unknown.' }, { code: 'STALE_BASIS', when: 'Any relevant phone, session, upstream, evidence, standard or candidate basis differs.' }, { code: 'GOVERNED_REOPEN_REQUIRED', when: 'The phone is approved without an authorized reopen.' }],
  evidencePolicy: reviewEvidencePolicy,
  previewGap: 'Local predefined accounts and scenarios do not establish authenticated production authorization or immutable storage.',
});
setObject('commands', 'command.adjudicate-conflict', define('Submit senior adjudication', 'Record grounded third-person resolutions of current appearance conflicts.', 'Only an eligible Senior Administrator resolves disagreements between two current independent Administrator reviews. Identify exact conflict references, current evidence and a rationale. Unknown evidence stays unknown, and supported resolution still awaits explicit Senior reviewer final approval.', {
  actors: ['role.senior-administrator'],
  reads: ['state.device', 'state.review-decision', 'state.review-progress', 'state.adjudication', 'state.appearance-candidate', 'state.appearance-finding', 'state.photo-evidence', 'state.evidence-gaps', 'state.upstream-context', 'source.ecoatm'],
  writes: ['state.device', 'state.review-progress', 'state.adjudication', 'state.audit-history'],
  inputs: { ...inputDevice(), expectedBasis: field(basisType, 'Exact current conflict and evidence basis.'), conflictReferences: candidate.state['state.adjudication'].fields.conflictReferences, componentResolutions: candidate.state['state.adjudication'].fields.componentResolutions, rationale: field('non-empty text', 'Grounded rationale, including required evidence where unknown remains.') },
  authority: { requiredRole: 'role.senior-administrator', distinctFrom: ['reviewerIds', 'evidenceAuthorIds'], currentConflictRequired: true },
  evidencePolicy: reviewEvidencePolicy,
  preconditions: ['Trusted actor holds Senior Administrator and phone access.', 'The actor differs from both initial reviewer identities and every author of current appearance evidence.', 'Two distinct complete current Administrator reviews establish each referenced unresolved conflict.', 'Expected phone/session/upstream/evidence/standard/candidate basis equals the current basis.', 'Every submitted component resolution references the current conflict, applicable pinned criteria and current supporting evidence; missing evidence stays unknown with a follow-up need.', 'Rationale is non-empty. Contradictory source observations require attributable correction or additional evidence; an adjudicator cannot overwrite them.'],
  effects: ['Append immutable senior identity, conflict references, component resolutions, rationale and current basis.', 'Mark supported current conflicts resolved. If required support is absent, retain unknown and awaiting-evidence with follow-up required.', 'Set review progress resolved only when all current conflicts and required findings are supported; leave final approval absent.', 'Preserve both original reviews, supplied facts, pinned criteria and prior adjudications as attributable history.'],
  errors: [{ code: 'ROLE_NOT_ALLOWED', when: 'The actor lacks Senior Administrator or phone access.' }, { code: 'ADJUDICATOR_IDENTITY_CONFLICT', when: 'The actor is either initial reviewer or any current evidence author.' }, { code: 'CURRENT_CONFLICT_REQUIRED', when: 'Two current independent submissions do not establish the supplied conflict.' }, { code: 'STALE_BASIS', when: 'The assessment, evidence, supplied source or conflict basis changed.' }, { code: 'ADJUDICATION_INCOMPLETE', when: 'A component resolution, reference or non-empty rationale is missing.' }, { code: 'EVIDENCE_UNRESOLVED', when: 'A submitted supported conclusion would replace missing evidence with an assertion.' }, { code: 'SOURCE_CONTRADICTION', when: 'A proposed result silently changes pinned criteria or supplied observations.' }],
}));
change('commands', 'command.final-approve', {
  summary: 'Explicitly approve after complete independent review and conflict resolution.',
  contract: 'The retained Senior reviewer role explicitly approves the current supported appearance result. Require both distinct Administrator submissions and any eligible third-person adjudication. A matching pair or a senior adjudication never automatically performs this human action.',
  reads: [...proposalDslSource.commands['command.final-approve'].reads, 'state.review-progress', 'state.adjudication'],
  inputs: { ...inputDevice(), reviewIds: field('list of text', 'Exactly two current independent reviews.'), adjudicationIds: field('list of text', 'Every required current conflict resolution; empty on agreement.'), expectedBasis: field(basisType, 'Exact supported basis explicitly approved by this human.') },
  reviewGate: { requiredCurrentSubmissions: 2, distinctAccounts: true, everyConflictAdjudicated: true, supportedEvidenceRequired: true, explicitHumanAction: true },
  preconditions: ['Trusted account holds the retained Senior reviewer role and phone access.', 'Exactly two distinct Administrator accounts have complete submissions on the exact current basis.', 'Every current conflict has a grounded current adjudication by an eligible Senior Administrator different from both reviewers and all evidence authors.', 'Every required appearance finding and applicable physical/functional prerequisite is supported; no required gap or source contradiction remains.', 'The action is an explicit human approval of the named current review/adjudication set.'],
  effects: ['Append a separate explicit human approval and current per-phone appearance result atomically.', 'Record both current independent review identities, any required current adjudications, the Senior reviewer approver, exact basis and actual approval time.', 'Keep supplied hardware/functional context separately attributed; full RPG remains unavailable.', 'Retain original records and never retroactively approve replacement evidence or stale adjudications.'],
  errors: [...proposalDslSource.commands['command.final-approve'].errors, { code: 'SECOND_REVIEW_REQUIRED', when: 'Only one distinct Administrator has a complete current submission.' }, { code: 'ADJUDICATION_REQUIRED', when: 'A current component disagreement is unresolved.' }],
});

for (const id of ['query.device.board', 'query.device.context', 'query.device.evidence', 'query.appearance.current', 'query.appearance.report']) change('queries', id, { actors });
change('queries', 'query.device.board', {
  reads: [...proposalDslSource.queries['query.device.board'].reads, 'state.review-progress'],
  projection: { ...proposalDslSource.queries['query.device.board'].projection, reviewProgress: field('record: required, submitted, per-account pending/submitted', 'Current completion counts only; no decisions, notes, outcome or aggregate hints.'), status: field('derived status', 'Includes awaiting-second-review and awaiting-senior-adjudication; first submission is not reviewed or approved.') },
});
change('queries', 'query.review.current', {
  name: 'View independent reviews', summary: 'Read own submission and safely projected current review progress.',
  contract: 'Before both complete current distinct-account submissions, reveal only own review plus submitted/pending progress. Redact peer decisions, notes/rationale, outcomes and aggregate hints across current, history, worklist, report and audit reads. Stale old submissions never unlock the current peer view.',
  actors, reads: ['state.review-decision', 'state.review-progress', 'state.adjudication', 'state.appearance-candidate', 'state.evidence-gaps', 'state.final-approval'],
  projection: { ownReview: field('own review record or null', 'Trusted actor own current submission only.', { nullable: true }), progress: field('record: required, submitted, reviewerStates, status', 'Submission metadata; no opinion hints.'), peerReviews: field('list of current peer review records', 'Empty until two distinct complete current submissions.'), conflicts: field('list of current conflict records', 'Hidden until both current reviews exist.'), adjudications: field('list of current adjudication records', 'Phone-access and opinion isolation still apply.'), approvalAvailable: field('bool', 'True only for eligible Senior reviewer after supported current resolution.'), unavailableReasons: field('list of reason codes', 'Before both submit use neutral SECOND_REVIEW_REQUIRED, never peer decision or aggregate hints.') },
  opinionDisclosure,
  visibility: ['Require trusted phone access.', 'Own current opinion is visible to its author; peer opinions, rationale and aggregate hints are redacted until both distinct complete current reviews.', 'Apply the same restriction to retained history/audit and indirect summaries; stale submissions do not unlock it.', 'Explicit final approval remains a separate Senior reviewer action.'],
  orderBy: ['Current basis only', 'Submission time ascending after disclosure is permitted'],
});
change('queries', 'query.review.history', {
  actors, reads: [...proposalDslSource.queries['query.review.history'].reads, 'state.adjudication', 'state.review-progress'],
  contract: 'Historical records retain original basis and never authorize current approval. Before two complete distinct current submissions, redact historical peer opinions, rationale and aggregate hints so history is not an isolation bypass.',
  projection: { ...proposalDslSource.queries['query.review.history'].projection, reviews: field('list of access-filtered immutable review records', 'Identity/basis/progress retained; peer opinion/rationale/summary redacted until current disclosure gate opens.'), adjudications: field('list of access-filtered immutable senior records', 'Grounded history with the same opinion-isolation restriction.') },
  opinionDisclosure,
  visibility: ['Require phone history access.', 'Preserve original record basis and label stale records.', 'Redact peer decisions, rationale, appearance summaries and aggregate hints until both complete distinct current submissions; do not reveal them through audit events.'],
});
change('queries', 'query.appearance.report', {
  reads: [...proposalDslSource.queries['query.appearance.report'].reads, 'state.review-progress', 'state.adjudication'],
  opinionDisclosure,
  visibility: ['Require phone access.', 'Return only a supported current explicitly approved appearance result with both current independent reviews and every required current adjudication.', 'No current result, peer rationale or aggregate hint is disclosed before both complete distinct current submissions; historical results retain the same isolation guard.'],
  previewGap: 'The per-phone result remains local review data; no report-export, batch or delivery service is introduced.',
});
setObject('queries', 'query.adjudication.worklist', define('View eligible senior conflicts', 'List current disagreements only for an eligible third Senior Administrator.', 'Require two complete current distinct-account reviews and a current conflict, then enforce the senior role and account separation from both reviewers and evidence authors. Excluded accounts receive no conflict opinions or rationale through the worklist.', {
  actors: ['role.senior-administrator'], reads: ['state.device', 'state.review-progress', 'state.review-decision', 'state.adjudication', 'state.photo-evidence', 'state.appearance-candidate', 'state.appearance-finding'],
  inputs: { ...inputDevice(), status: field('enum: current-unresolved | current-resolved', 'Current conflict filter.', { default: 'current-unresolved' }) },
  projection: { deviceId: field('text', 'Eligible iPhone.'), basis: field(basisType, 'Exact current conflict basis.'), conflicts: field('list of current component conflict references and decisions', 'Current disagreement with evidence and source references.'), evidence: field('list of current evidence references and author identities', 'Grounding for a third-person adjudication.'), adjudications: field('list of current resolution records', 'Existing grounded resolutions; no implicit final approval.') },
  opinionDisclosure,
  eligibility: { role: 'role.senior-administrator', distinctFrom: ['reviewerIds', 'evidenceAuthorIds'], requiredCurrentSubmissions: 2 },
  visibility: ['Require trusted Senior Administrator and phone access.', 'Hide every row for an initial reviewer or current evidence author.', 'Require two complete distinct current reviews before exposing conflict opinions, rationale or aggregate hints.'],
  resultType: 'list of eligible current phone conflict records', orderBy: ['deviceId ascending', 'Finding area ascending'], pure: true,
}));

for (const id of ['rule.appearance-boundary', 'rule.evidence-supported', 'rule.current-basis', 'rule.device-association', 'rule.source-scope', 'rule.append-history']) extendRule(id, ['command.adjudicate-conflict']);
change('invariants', 'rule.trusted-authority', {
  contract: 'Trusted service identities, roles and phone access own authorization. Administrator permits independent review; Senior Administrator plus third-person identity separation permits adjudication; the retained Senior reviewer permits explicit final approval. Preview role/account controls do not establish any of these authorities.',
  constrains: [...proposalDslSource.invariants['rule.trusted-authority'].constrains, 'command.adjudicate-conflict', 'query.adjudication.worklist', 'query.review.history'],
});
change('invariants', 'rule.review-complete', {
  name: 'Complete independent review before approval', summary: 'Two complete current submissions and resolved conflicts precede separate final approval.',
  contract: 'Each distinct Administrator submits every required area, revision text/evidence when applicable, rationale and appearance summary. The first submission is pending. Two agreeing reviews or all supported third-person conflict resolutions establish review resolution only; explicit Senior reviewer final approval still follows.',
  constrains: ['command.review-candidate', 'command.adjudicate-conflict', 'command.final-approve'],
});
setObject('invariants', 'rule.independent-reviews', define('Two distinct current Administrator reviews', 'One account cannot supply both independent opinions.', 'Count exactly two complete submissions by distinct Administrator accounts on the same current phone basis. An older review never fills a current slot. One submitted review leaves awaiting-second-review.', {
  constrains: ['command.review-candidate', 'command.final-approve', 'query.review.current', 'state.review-progress'],
  policy: { requiredSubmissions: 2, distinctBy: 'reviewerId', basis: 'exact-current-basis', oneSubmissionPerAccount: true, firstSubmissionStatus: 'awaiting-second-review' },
}));
setObject('invariants', 'rule.opinion-isolation', define('Hide peer opinions until both submit', 'Prevent direct and indirect exposure of peer decisions and rationale.', 'Until both complete distinct current submissions exist, peer decisions, notes/rationale, summaries and aggregate hints stay hidden through current review, history, report, worklist and audit paths. Neutral submitted/pending progress may remain visible.', {
  constrains: ['query.review.current', 'query.review.history', 'query.appearance.report', 'query.adjudication.worklist', 'state.audit-history'], policy: opinionDisclosure,
}));
setObject('invariants', 'rule.third-person-adjudication', define('Third-person senior authority', 'The senior account differs from both reviewers and current evidence authors.', 'Only a trusted Senior Administrator outside both initial review identities and all current evidence-author identities may adjudicate exact current conflicts. Role membership alone cannot waive identity separation. Denial preserves complete state.', {
  constrains: ['command.adjudicate-conflict', 'query.adjudication.worklist', 'command.final-approve'],
  policy: { role: 'role.senior-administrator', distinctFrom: ['reviewerIds', 'evidenceAuthorIds'], currentConflictRequired: true },
}));
setObject('invariants', 'rule.source-consistent-resolution', define('Votes preserve evidence and source meaning', 'No review or adjudication can manufacture support or rewrite supplied facts.', 'Keep insufficient findings unknown and request attributable follow-up. Pinned ecoATM criteria and supplied upstream observations remain authoritative within their distinct scopes. Contradictions require attributable correction or additional evidence; all dependent reviews, adjudications, approvals and current results must be bound to the new basis.', {
  constrains: ['command.review-candidate', 'command.adjudicate-conflict', 'command.final-approve', 'query.appearance.report'], policy: reviewEvidencePolicy,
}));

change('acceptance', 'acceptance.supported-approval', {
  summary: 'Two agreeing current Administrator reviews still need separate human final approval.',
  contract: 'Agreement resolves supported review only. A Senior reviewer explicitly approves after two distinct complete current Administrator submissions; preserve appearance/upstream separation.',
  targets: ['command.review-candidate', 'command.final-approve', 'query.appearance.report', 'rule.independent-reviews'],
  when: 'Two distinct Administrators submit matching complete current reviews, then a Senior reviewer explicitly approves.',
  then: ['After agreement review is resolved but finalApproval remains null.', 'After explicit eligible human approval, the current supported appearance result is available.', 'Upstream observations, applicable ecoATM criteria and no-full-RPG scope remain unchanged.'],
});
change('acceptance', 'acceptance.inspector-refusal', {
  summary: 'An Inspector cannot submit Administrator reviews, senior adjudication or final approval.',
  contract: 'Trusted service policy refuses protected operations for an Inspector. Review, adjudication and final approval have separate roles.',
  targets: [...proposalDslSource.acceptance['acceptance.inspector-refusal'].targets, 'command.adjudicate-conflict'],
  when: 'The Inspector attempts an Administrator review, senior adjudication or explicit final approval.',
});
change('acceptance', 'acceptance.review-completeness', { given: 'Current supported findings and an authorized Administrator.', when: 'A review omits an area, revised text, rationale or appearance summary.' });

function addAcceptance(id, name, summary, targets, scenarioId, given, when, then) {
  setObject('acceptance', id, define(name, summary, 'Authored CR-01 acceptance obligation. Expected outcomes below are specifications, not observed results.', { targets, scenarioRefs: [scenarioId], given, when, then, observedResult: null }));
}
function addScenario(id, storyScenario, name, acceptanceId, given, steps) {
  setObject('scenarios', id, define(name, `CR-01 ${storyScenario} target trace.`, 'Authored local-review expectation. No real model, phone, trusted-service check or observed scenario result is claimed.', { changeRequest: 'CR-01', storyScenario, acceptanceRefs: [acceptanceId], given, steps, observedResult: null }));
}
const basis = 'TEST-001/SESSION-001/u1/e1/pinned-standard/C1';
const reviewInput = { deviceId: 'TEST-001', candidateId: 'C1', expectedBasis: basis, decisions: 'Complete source-supported decisions for each appearance area', rationale: 'Own current evidence and applicable source clauses reviewed.', appearanceOutcome: 'Supported appearance-only summary' };
change('scenarios', 'scenario.supported-approval', {
  name: 'Agreement then separate human approval', summary: 'Two distinct accounts agree on the current basis before explicit human final approval.',
  changeRequest: 'CR-01', storyScenario: 'SC-02',
  given: 'TEST-001 has current supported appearance findings, attributable evidence and pinned source basis. Administrator accounts admin-a/admin-b and final approver senior-c are trusted test identities.',
  steps: [
    step('command.review-candidate', 'role.administrator', reviewInput, 'allowed', { state: { status: 'awaiting-second-review', finalApproval: null } }, 'admin-a'),
    step('command.review-candidate', 'role.administrator', reviewInput, 'allowed', { state: { status: 'reviewed', conflicts: [], finalApproval: null } }, 'admin-b'),
    step('command.final-approve', 'role.senior-reviewer', { deviceId: 'TEST-001', reviewIds: ['review-a', 'review-b'], adjudicationIds: [], expectedBasis: basis }, 'allowed', { state: { status: 'approved', fullRpgGrade: null } }, 'senior-c'),
  ],
});
for (const id of ['scenario.review-completeness', 'scenario.wrong-device-session']) {
  const scenario = proposalDslSource.scenarios[id];
  change('scenarios', id, {
    given: scenario.given.replace('Senior reviewer', 'Administrator'),
    steps: scenario.steps.map(entry => entry.ref === 'command.review-candidate' ? { ...entry, actor: 'role.administrator' } : entry),
  });
}
change('scenarios', 'scenario.inspector-refusal', {
  steps: [...proposalDslSource.scenarios['scenario.inspector-refusal'].steps, step('command.adjudicate-conflict', 'role.phone-inspector', { deviceId: 'TEST-001' }, 'denied', { reasonCodes: ['ROLE_NOT_ALLOWED'], state: { unchanged: true } })],
});
change('scenarios', 'scenario.stale-review', {
  given: 'TEST-001 has two complete distinct-account e1 reviews and a required eligible e1 adjudication, but the relevant current evidence basis is e2.',
  steps: [
    step('command.final-approve', 'role.senior-reviewer', { deviceId: 'TEST-001', reviewIds: ['e1-review-a', 'e1-review-b'], adjudicationIds: ['e1-adjudication'], expectedBasis: 'TEST-001/e1/C1' }, 'denied', { reasonCodes: ['STALE_BASIS'], state: { finalApproval: null } }, 'senior-c'),
    step('query.review.history', 'role.senior-reviewer', { deviceId: 'TEST-001' }, 'allowed', { rows: [{ reviewIds: ['e1-review-a', 'e1-review-b'], adjudicationIds: ['e1-adjudication'], current: false, peerOpinions: 'redacted until two current submissions' }] }, 'senior-c'),
  ],
});
change('scenarios', 'scenario.standard-version', {
  given: 'Two complete agreeing Administrator reviews cite standard hash A; the externally governed relevant current standard basis is hash B. Neither old review counts toward the current pair.',
  steps: [
    step('command.final-approve', 'role.senior-reviewer', { deviceId: 'TEST-001', reviewIds: ['hash-a-review-a', 'hash-a-review-b'], adjudicationIds: [], expectedBasis: 'Standard hash A' }, 'denied', { reasonCodes: ['STALE_BASIS'], state: { finalApproval: null } }, 'senior-c'),
    step('query.review.history', 'role.senior-reviewer', { deviceId: 'TEST-001' }, 'allowed', { rows: [{ reviewIds: ['hash-a-review-a', 'hash-a-review-b'], standardHash: 'A', current: false, peerOpinions: 'redacted until two current submissions' }] }, 'senior-c'),
  ],
});
addAcceptance('acceptance.first-review-pending', 'First review stays pending', 'A first Administrator submission never completes review.', ['command.review-candidate', 'command.final-approve', 'rule.independent-reviews'], 'scenario.first-review-pending', 'No complete current Administrator reviews exist.', 'Only admin-a submits a complete current review.', ['Progress is one of two; awaiting-second-review.', 'Peer opinions stay hidden and explicit final approval remains unavailable.']);
addScenario('scenario.first-review-pending', 'SC-01', 'Only first review submitted', 'acceptance.first-review-pending', 'TEST-001 has sufficient current appearance evidence and no reviews.', [
  step('command.review-candidate', 'role.administrator', reviewInput, 'allowed', { state: { submitted: 1, required: 2, status: 'awaiting-second-review', finalApproval: null } }, 'admin-a'),
  step('command.final-approve', 'role.senior-reviewer', { deviceId: 'TEST-001', expectedBasis: basis }, 'denied', { reasonCodes: ['SECOND_REVIEW_REQUIRED'], state: { finalApproval: null } }, 'senior-c'),
]);
addAcceptance('acceptance.conflict-adjudication', 'Current conflict needs eligible adjudication', 'A disagreement blocks final approval until grounded senior resolution.', ['command.adjudicate-conflict', 'command.final-approve', 'query.adjudication.worklist', 'rule.third-person-adjudication'], 'scenario.conflict-adjudication', 'Two complete current reviews disagree on a supported appearance component.', 'The eligible third Senior Administrator inspects and resolves the current conflict.', ['Before resolution status is awaiting-senior-adjudication and final approval is unavailable.', 'Grounded resolution preserves both reviews and does not itself create final approval.']);
addScenario('scenario.conflict-adjudication', 'SC-03', 'Disagreement and third senior resolution', 'acceptance.conflict-adjudication', 'admin-a and admin-b submitted differing current frame-housing outcomes. Evidence author inspector is distinct from senior-c.', [
  step('query.review.current', 'role.administrator', { deviceId: 'TEST-001' }, 'allowed', { rows: [{ status: 'awaiting-senior-adjudication', currentConflict: 'conflict-frame', approvalAvailable: false }] }, 'admin-a'),
  step('command.final-approve', 'role.senior-reviewer', { deviceId: 'TEST-001', expectedBasis: basis }, 'denied', { reasonCodes: ['ADJUDICATION_REQUIRED'], state: { finalApproval: null } }, 'senior-c'),
  step('query.adjudication.worklist', 'role.senior-administrator', { deviceId: 'TEST-001' }, 'allowed', { rows: [{ conflictId: 'conflict-frame', evidenceBasis: basis }] }, 'senior-c'),
  step('command.adjudicate-conflict', 'role.senior-administrator', { deviceId: 'TEST-001', expectedBasis: basis, conflictReferences: ['conflict-frame/review-a/review-b'], componentResolutions: 'Current evidence-backed housing outcome', rationale: 'Current frame evidence and pinned housing clause support this resolution.' }, 'allowed', { state: { status: 'reviewed', currentConflict: 'resolved', finalApproval: null } }, 'senior-c'),
]);
addAcceptance('acceptance.duplicate-reviewer', 'Reject the same review account twice', 'One account cannot occupy both independent review slots.', ['command.review-candidate', 'rule.independent-reviews'], 'scenario.duplicate-reviewer', 'admin-a has one counted current review.', 'admin-a attempts a second submission as the other reviewer.', ['DUPLICATE_REVIEWER rejects the attempt atomically.', 'One counted submission remains; final approval remains unavailable.']);
addScenario('scenario.duplicate-reviewer', 'SC-04', 'Duplicate-account review refused', 'acceptance.duplicate-reviewer', 'admin-a already submitted a complete review on the current basis.', [step('command.review-candidate', 'role.administrator', reviewInput, 'denied', { reasonCodes: ['DUPLICATE_REVIEWER'], state: { submitted: 1, status: 'awaiting-second-review', unchanged: true } }, 'admin-a')]);
addAcceptance('acceptance.adjudicator-identity', 'Reject an involved senior account', 'The senior cannot be either reviewer or an evidence author.', ['command.adjudicate-conflict', 'query.adjudication.worklist', 'rule.third-person-adjudication'], 'scenario.adjudicator-identity', 'A current conflict exists; an initial reviewer or evidence author also holds Senior Administrator.', 'That involved account requests the worklist or submits adjudication.', ['No eligible conflict row or opinion is disclosed through the worklist.', 'ADJUDICATOR_IDENTITY_CONFLICT rejects adjudication and preserves state.']);
addScenario('scenario.adjudicator-identity', 'SC-05', 'Reviewer and evidence-author adjudication denied', 'acceptance.adjudicator-identity', 'Current conflict has reviewers admin-a/admin-b and evidence author inspector. Both admin-a and inspector also hold Senior Administrator for these negative probes.', [
  step('query.adjudication.worklist', 'role.senior-administrator', { deviceId: 'TEST-001' }, 'allowed', { rows: [] }, 'admin-a'),
  step('command.adjudicate-conflict', 'role.senior-administrator', { deviceId: 'TEST-001', expectedBasis: basis }, 'denied', { reasonCodes: ['ADJUDICATOR_IDENTITY_CONFLICT'], state: { unchanged: true } }, 'admin-a'),
  step('command.adjudicate-conflict', 'role.senior-administrator', { deviceId: 'TEST-001', expectedBasis: basis }, 'denied', { reasonCodes: ['ADJUDICATOR_IDENTITY_CONFLICT'], state: { unchanged: true } }, 'inspector'),
]);
addAcceptance('acceptance.opinion-isolation', 'No early peer-opinion disclosure', 'Current and indirect reads hide decisions, rationale and aggregate hints.', ['query.review.current', 'query.review.history', 'query.appearance.report', 'rule.opinion-isolation'], 'scenario.opinion-isolation', 'Only admin-a submitted on the current basis; retained earlier reviews also exist.', 'admin-b requests peer opinions through current review, history or result reads.', ['Only own submission and neutral pending/submitted progress may be shown.', 'Peer decisions, notes/rationale, outcomes and aggregate hints are absent; old reviews do not bypass the gate.']);
addScenario('scenario.opinion-isolation', 'SC-06', 'Peer opinions hidden before both current submissions', 'acceptance.opinion-isolation', 'admin-a submitted the current review, admin-b has not; historical peer opinions exist.', [
  step('query.review.current', 'role.administrator', { deviceId: 'TEST-001' }, 'allowed', { rows: [{ ownReview: null, peerReviews: [], conflicts: [], aggregateHints: null, progress: '1 of 2 submitted' }] }, 'admin-b'),
  step('query.review.history', 'role.administrator', { deviceId: 'TEST-001' }, 'allowed', { redactedFields: ['peer decisions', 'peer rationale', 'peer appearanceOutcome', 'aggregateHints'], state: { unchanged: true } }, 'admin-b'),
  step('query.appearance.report', 'role.administrator', { deviceId: 'TEST-001' }, 'allowed', { rows: [], state: { unchanged: true } }, 'admin-b'),
]);
addAcceptance('acceptance.unknown-during-adjudication', 'Missing evidence remains unknown', 'Neither agreement nor senior authority can manufacture support.', ['command.review-candidate', 'command.adjudicate-conflict', 'command.final-approve', 'rule.source-consistent-resolution'], 'scenario.unknown-during-adjudication', 'A required component lacks evidence or has an unknown supplied prerequisite.', 'A senior records unknown with follow-up, or attempts an unsupported supported conclusion.', ['Unknown and follow-up remain until attributable evidence/correction arrives.', 'Unsupported conclusion is denied; explicit final approval remains unavailable.', 'Pinned ecoATM criteria and supplied observations stay unchanged.']);
addScenario('scenario.unknown-during-adjudication', 'SC-07', 'Adjudication preserves unknown evidence', 'acceptance.unknown-during-adjudication', 'Two current reviews conflict; a required screen prerequisite/evidence remains unknown. senior-c is eligible and different from evidence author inspector.', [
  step('command.adjudicate-conflict', 'role.senior-administrator', { deviceId: 'TEST-001', expectedBasis: basis, conflictReferences: ['conflict-screen/review-a/review-b'], componentResolutions: 'unknown', rationale: 'Required current lit-screen support is insufficient; request attributable follow-up.' }, 'allowed', { state: { finding: 'unknown', status: 'evidence-requested', adjudicationStatus: 'awaiting-evidence', finalApproval: null, suppliedObservations: 'unchanged', pinnedCriteria: 'unchanged' } }, 'senior-c'),
  step('command.adjudicate-conflict', 'role.senior-administrator', { deviceId: 'TEST-001', expectedBasis: basis, componentResolutions: 'supported-acceptable without evidence', rationale: 'Unsupported vote' }, 'denied', { reasonCodes: ['EVIDENCE_UNRESOLVED'], state: { finding: 'unknown', unchanged: true } }, 'senior-c'),
  step('command.final-approve', 'role.senior-reviewer', { deviceId: 'TEST-001', expectedBasis: basis }, 'denied', { reasonCodes: ['EVIDENCE_UNRESOLVED'], state: { finalApproval: null } }, 'senior-c'),
]);
addAcceptance('acceptance.current-review-basis', 'Old submissions cannot establish current eligibility', 'Changed evidence/assessment invalidates old reviews, adjudications and approved results.', ['command.review-candidate', 'command.adjudicate-conflict', 'command.final-approve', 'query.review.current', 'query.appearance.report', 'rule.current-basis'], 'scenario.current-review-basis', 'Two reviews and an adjudication refer to e1/C1; relevant evidence/assessment is now e2/C2.', 'The actor tries to reuse the prior record set or read its approved result as current.', ['Stale records do not count toward two submissions or unlock peer opinions.', 'Old-basis review, adjudication and final approval are denied with STALE_BASIS.', 'Old results are retained as history and never returned as the current approved result.']);
addScenario('scenario.current-review-basis', 'SC-08', 'Changed basis invalidates the current review gate', 'acceptance.current-review-basis', 'Relevant evidence changes from e1 to e2 and candidate C1 to C2. Prior reviews, adjudication and any report/result belong to e1/C1.', [
  step('query.review.current', 'role.administrator', { deviceId: 'TEST-001' }, 'allowed', { rows: [{ currentSubmissions: 0, peerReviews: [], status: 'stale', approvalAvailable: false }] }, 'admin-b'),
  step('command.review-candidate', 'role.administrator', reviewInput, 'denied', { reasonCodes: ['STALE_BASIS'], state: { unchanged: true } }, 'admin-a'),
  step('command.adjudicate-conflict', 'role.senior-administrator', { deviceId: 'TEST-001', expectedBasis: basis }, 'denied', { reasonCodes: ['STALE_BASIS'], state: { unchanged: true } }, 'senior-c'),
  step('command.final-approve', 'role.senior-reviewer', { deviceId: 'TEST-001', expectedBasis: basis }, 'denied', { reasonCodes: ['STALE_BASIS'], state: { finalApproval: null } }, 'senior-c'),
  step('query.appearance.report', 'role.administrator', { deviceId: 'TEST-001' }, 'allowed', { rows: [], state: { history: 'retained', unchanged: true } }, 'admin-a'),
]);

change('presentation', 'presentation.device-list', {
  summary: 'Bind Devices to current progress and awaiting-adjudication status.',
  contract: 'The same phone list shows neutral review progress and current workflow status. One submission never appears complete; no peer opinion or aggregate outcome is exposed early.',
  roles: actors, reads: [...proposalDslSource.presentation['presentation.device-list'].reads, 'state.review-progress'],
});
change('presentation', 'presentation.evidence-workspace', { roles: actors });
change('presentation', 'presentation.review-workspace', {
  name: 'Independent review and final approval bindings',
  summary: 'Bind own component decisions, rationale, current progress and separate final approval.',
  contract: 'Administrators submit independently on the current basis. Until both submit, show only own opinion and neutral progress; hide peer notes, decisions and aggregate hints across views. The existing Senior reviewer final-approval control remains separate after resolution.',
  roles: actors,
  reads: [...proposalDslSource.presentation['presentation.review-workspace'].reads, 'state.review-progress', 'state.adjudication'],
  localStatusAliases: {
    'awaiting-second-review': 'awaiting-second-review',
    'awaiting-evidence': 'evidence-requested',
    'assessment-needed': 'awaiting-assessment',
    'awaiting-adjudication': 'awaiting-senior-adjudication',
    'awaiting-final-approval': 'reviewed',
    approved: 'approved',
  },
  regions: [
    { elementId: 'review', label: 'Own independent component review and rationale', bindsTo: ['command.review-candidate', 'query.review.current', 'rule.opinion-isolation', 'state.review-decision'] },
    { elementId: 'independent-review-progress', label: 'Two-account current review progress', bindsTo: ['query.review.current', 'state.review-progress', 'rule.independent-reviews'] },
    { elementId: 'review-history', label: 'Access-filtered review history', bindsTo: ['query.review.history', 'rule.opinion-isolation'] },
    { elementId: 'final-review', label: 'Separate explicit human final approval', bindsTo: ['command.final-approve', 'query.appearance.report', 'state.final-approval'] },
    { elementId: 'approve-appearance', label: 'Approve appearance control', bindsTo: ['command.final-approve', 'rule.review-complete', 'rule.current-basis'] },
    { elementId: 'return-for-evidence', label: 'Request more evidence control', bindsTo: ['command.request-photo', 'rule.request-is-not-evidence'] },
  ],
  implementationStatus: 'Local predefined candidate behavior; no trusted service or native RDL execution',
  previewGaps: ['Simulated account/role controls do not establish production authorization.', 'Source and scenario expectations are authored targets, not observed physical-device or model results.', 'No batch, separate report export or delivery workflow is introduced.'],
});
setObject('presentation', 'presentation.adjudication-workspace', define('Senior conflict worklist and form bindings', 'Bind eligible current conflicts, grounded component resolutions and rationale.', 'Show Adjudication only for Senior Administrator authority; populate the worklist only for accounts distinct from both reviewers and current evidence authors. Keep host account controls outside the business shell. No Rule and source panel belongs inside the business prototype.', {
  roles: ['role.senior-administrator'], reads: ['state.review-progress', 'state.review-decision', 'state.adjudication', 'state.photo-evidence', 'state.appearance-finding'],
  commands: ['command.adjudicate-conflict', 'command.request-photo'], queries: ['query.adjudication.worklist', 'query.device.evidence'],
  regions: [{ elementId: 'adjudication-worklist', label: 'Eligible current conflicts', bindsTo: ['query.adjudication.worklist', 'rule.third-person-adjudication'] }, { elementId: 'adjudication-form', label: 'Current evidence, component resolutions and rationale', bindsTo: ['command.adjudicate-conflict', 'state.adjudication', 'rule.evidence-supported', 'rule.current-basis'] }],
  implementationStatus: 'Authored candidate presentation with local scenario behavior; no trusted service binding',
}));

completeAuthoredContracts(candidate);

export const candidateDslSource = candidate;
export const candidateDslChanges = Object.fromEntries(
  [...proposalDslSource.semanticCategories.map(category => category.section), 'sources', 'scenarios'].flatMap(section =>
    Object.entries(candidate[section]).flatMap(([id, value]) => {
      const original = proposalDslSource[section][id];
      return !original ? [[id, 'Added']] : JSON.stringify(value) !== JSON.stringify(original) ? [[id, 'Changed']] : [];
    }),
  ),
);
