// Authored local sample policy. This is neither authentication nor a service contract.
export const REVIEW_ACCOUNTS = Object.freeze({
  'admin-a': { id: 'admin-a', name: 'Administrator A', roles: ['Administrator'] },
  'admin-b': { id: 'admin-b', name: 'Administrator B', roles: ['Administrator'] },
  'senior-c': { id: 'senior-c', name: 'Senior administrator', roles: ['Senior Administrator', 'Senior reviewer'] },
  inspector: { id: 'inspector', name: 'Inspector', roles: ['Inspector'] },
});

export const APPEARANCE_COMPONENTS = Object.freeze([
  { id: 'glass', area: 'Display glass', finding: 'No visible crack in the sample view', views: ['front'] },
  { id: 'back', area: 'Back cover', finding: 'Light surface marks', views: ['back'] },
  { id: 'frame', area: 'Frame', finding: 'Minor edge scuffs', views: ['edges'] },
  { id: 'camera', area: 'Camera cover', finding: 'No visible crack in the sample view', views: ['back'] },
  { id: 'screen', area: 'Lit-screen appearance', finding: 'No visible discoloration in the sample view', views: ['litScreen'] },
]);

const copy = (value) => structuredClone(value);
const hasRole = (state, accountId, role) => Boolean(state.accounts[accountId]?.roles.includes(role));
const failure = (code, message) => ({ ok: false, error: { code, message } });
export const reviewBasis = (state) => JSON.stringify([
  state.deviceId, state.acquisitionSessionId, state.upstreamRecordId, state.upstreamRevision,
  state.evidenceRevision, state.standardId, state.standardHash, state.candidateId, state.assessmentRevision,
]);
const currentReviews = (state) => state.reviews.filter((record) => record.basis === reviewBasis(state));
const evidenceFor = (state, component) => component.views.every((key) => state.evidence[key]);
const allEvidence = (state) => state.components.every((component) => evidenceFor(state, component));
const comparable = (decision) => `${decision.decision}:${decision.finding}`;

function comparison(state) {
  const records = currentReviews(state);
  if (records.length !== 2 || records[0].by === records[1].by) return { records, conflicts: null, resolved: null, adjudication: null };
  const conflicts = state.components.filter(({ id }) => comparable(records[0].decisions[id]) !== comparable(records[1].decisions[id]));
  const adjudication = state.adjudications.find((record) => record.basis === reviewBasis(state) &&
    record.reviewIds.length === 2 && record.reviewIds.every((id) => records.some((review) => review.id === id)));
  const resolved = state.components.map((component) => ({ ...component,
    ...(conflicts.some(({ id }) => id === component.id) ? adjudication?.decisions[component.id] || { decision: 'unresolved', finding: 'Awaiting senior adjudication' } : records[0].decisions[component.id]),
  }));
  return { records, conflicts, resolved, adjudication };
}

function statusFor(state, result) {
  if (state.finalApproval?.basis === reviewBasis(state)) return 'approved';
  if (!allEvidence(state) || (result.resolved && result.resolved.some(({ decision }) => decision === 'unknown'))) return 'awaiting-evidence';
  if (!state.assessmentValid) return 'assessment-needed';
  if (result.records.length < 2) return 'awaiting-second-review';
  if (result.conflicts.length && !result.adjudication) return 'awaiting-adjudication';
  return 'awaiting-final-approval';
}

/** Only this projection is rendered for an account; unfinished peer opinions never enter it. */
export function getReviewView(state, accountId) {
  const result = comparison(state);
  const actor = state.accounts[accountId] || null;
  const canSee = hasRole(state, accountId, 'Administrator') || hasRole(state, accountId, 'Senior Administrator') || hasRole(state, accountId, 'Senior reviewer');
  const reveal = canSee && result.records.length === 2;
  const status = statusFor(state, result);
  const ownReview = result.records.find(({ by }) => by === accountId) || null;
  const adjudicatorIdentity = accountId !== state.evidenceAuthorId && !result.records.some(({ by }) => by === accountId);
  return copy({ actor, basis: reviewBasis(state), status, progress: result.records.length,
    reviewerProgress: ['admin-a', 'admin-b'].map((id) => ({ id, name: state.accounts[id].name, submitted: result.records.some(({ by }) => by === id) })),
    ownReview: canSee ? ownReview : null,
    peerReviews: reveal ? result.records.filter(({ by }) => by !== accountId) : null,
    conflicts: reveal ? result.conflicts : null,
    resolvedComponents: reveal ? result.resolved : null,
    adjudication: reveal ? result.adjudication : null,
    evidenceRequests: reveal ? state.evidenceRequests : state.evidenceRequests.filter((key) => !state.evidence[key]),
    staleReviewCount: state.reviews.length - result.records.length,
    canReview: hasRole(state, accountId, 'Administrator') && !ownReview && result.records.length < 2 && state.assessmentValid && status !== 'approved',
    canAdjudicate: hasRole(state, accountId, 'Senior Administrator') && adjudicatorIdentity && status === 'awaiting-adjudication',
    canFinalApprove: hasRole(state, accountId, 'Senior reviewer') && status === 'awaiting-final-approval',
    finalApproval: state.finalApproval?.basis === reviewBasis(state) ? state.finalApproval : null,
  });
}

function validateDecisions(state, decisions, components) {
  const normalized = {};
  for (const component of components) {
    const input = decisions?.[component.id];
    if (!input || !['accept', 'revise', 'unknown'].includes(input.decision)) return failure('DECISIONS_REQUIRED', 'Choose a decision for every required appearance area.');
    if (!evidenceFor(state, component) && input.decision !== 'unknown') return failure('EVIDENCE_REQUIRED', `${component.area} must remain unknown until its evidence is supplied.`);
    if (input.decision === 'revise' && !input.finding?.trim()) return failure('FINDING_REQUIRED', `Enter the supported revised finding for ${component.area}.`);
    normalized[component.id] = { decision: input.decision,
      finding: input.decision === 'accept' ? component.finding : input.decision === 'unknown' ? 'Unknown · further evidence required' : input.finding.trim(),
    };
  }
  return { ok: true, decisions: normalized };
}

function addEvidenceRequests(state, decisions) {
  for (const component of state.components) {
    if (decisions[component.id]?.decision === 'unknown') state.evidenceRequests = [...new Set([...state.evidenceRequests, ...component.views])];
  }
}

export function submitReview(state, accountId, payload = {}) {
  if (!hasRole(state, accountId, 'Administrator')) return failure('REVIEW_DENIED', 'Only an Administrator account can submit an independent review.');
  if (payload.basis !== reviewBasis(state)) return failure('STALE_BASIS', 'The assessment or evidence basis changed. Review the current device again.');
  const records = currentReviews(state);
  if (records.some(({ by }) => by === accountId)) return failure('ALREADY_REVIEWED', 'This account has already submitted on the current basis. Use a different Administrator account.');
  if (records.length >= 2 || state.finalApproval?.basis === reviewBasis(state)) return failure('REVIEW_CLOSED', 'The two independent reviews are already submitted.');
  if (!payload.rationale?.trim()) return failure('RATIONALE_REQUIRED', 'Add a rationale grounded in the current appearance evidence.');
  if (!payload.appearanceOutcome?.trim()) return failure('OUTCOME_REQUIRED', 'Add your own appearance-only summary.');
  const validated = validateDecisions(state, payload.decisions, state.components);
  if (!validated.ok) return validated;
  if (!state.assessmentValid) return failure('ASSESSMENT_REQUIRED', 'The changed evidence needs a current assessment before reviewing.');
  const next = copy(state);
  next.reviews.push({ id: `review-${next.deviceId}-${next.reviews.length + 1}`, by: accountId, basis: reviewBasis(next),
    decisions: validated.decisions, rationale: payload.rationale.trim(), appearanceOutcome: payload.appearanceOutcome.trim(),
  });
  addEvidenceRequests(next, validated.decisions);
  return { ok: true, state: next };
}

export function submitAdjudication(state, accountId, payload = {}) {
  if (!hasRole(state, accountId, 'Senior Administrator')) return failure('ADJUDICATION_DENIED', 'Only a Senior Administrator can adjudicate.');
  if (payload.basis !== reviewBasis(state)) return failure('STALE_BASIS', 'Adjudication must use the current assessment and evidence basis.');
  const result = comparison(state);
  if (accountId === state.evidenceAuthorId || result.records.some(({ by }) => by === accountId)) return failure('IDENTITY_CONFLICT', 'The adjudicator must differ from both reviewers and the evidence author.');
  if (!allEvidence(state)) return failure('EVIDENCE_REQUIRED', 'Missing evidence remains unknown. Adjudication cannot replace it.');
  if (!state.assessmentValid) return failure('ASSESSMENT_REQUIRED', 'A current assessment is required.');
  if (result.records.length !== 2 || !result.conflicts?.length || result.adjudication) return failure('NO_CURRENT_CONFLICT', 'There is no current conflict awaiting adjudication.');
  if (!payload.rationale?.trim()) return failure('RATIONALE_REQUIRED', 'Explain the resolution using the current conflicting findings and evidence.');
  if (!result.conflicts.every((component) => component.views.every((key) => payload.evidence?.includes(key)))) return failure('EVIDENCE_REQUIRED', 'Reference the current evidence for every conflicting area.');
  const validated = validateDecisions(state, payload.decisions, result.conflicts);
  if (!validated.ok) return validated;
  const next = copy(state);
  next.adjudications.push({ id: `adjudication-${next.deviceId}-${next.adjudications.length + 1}`, by: accountId, basis: reviewBasis(next),
    reviewIds: result.records.map(({ id }) => id), decisions: validated.decisions,
    evidence: [...new Set(payload.evidence)].filter((key) => next.evidence[key]), rationale: payload.rationale.trim(),
  });
  addEvidenceRequests(next, validated.decisions);
  return { ok: true, state: next };
}

export function approveAppearance(state, accountId, payload = {}) {
  if (!hasRole(state, accountId, 'Senior reviewer')) return failure('APPROVAL_DENIED', 'Human final approval requires the Senior reviewer role.');
  if (payload.basis !== reviewBasis(state)) return failure('STALE_BASIS', 'Final approval must use the current assessment and evidence basis.');
  if (!getReviewView(state, accountId).canFinalApprove) return failure('UNRESOLVED', 'Complete both reviews, evidence and any senior adjudication before final approval.');
  const next = copy(state);
  next.finalApproval = { by: accountId, basis: reviewBasis(next), reviewIds: currentReviews(next).map(({ id }) => id), adjudicationId: comparison(next).adjudication?.id || null };
  return { ok: true, state: next };
}

export function replaceEvidence(state, key, present = true) {
  if (!Object.hasOwn(state.evidence, key)) return failure('UNKNOWN_VIEW', 'Choose a declared appearance view.');
  const next = copy(state);
  next.evidenceRevision += 1;
  next.evidence[key] = Boolean(present);
  next.assessmentValid = false;
  if (!present) next.evidenceRequests = [...new Set([...next.evidenceRequests, key])];
  return { ok: true, state: next };
}

export function createReviewState(scenario = 'one-review') {
  let state = { deviceId: 'GAL-001', assessmentRevision: 1, evidenceRevision: 1, upstreamRevision: 'u1', assessmentValid: true,
    acquisitionSessionId: 'SESSION-MOCK-IPH-001', upstreamRecordId: 'UPSTREAM-MOCK-IPH-001',
    standardId: 'source.ecoatm', standardHash: 'b4fef4fdc392117f9f462f93f26d43bded2a05a3b1fb028618603ed2ef877b99',
    candidateId: 'sample-appearance-GAL-001-a1',
    evidenceAuthorId: 'inspector', evidence: { front: true, back: true, edges: true, litScreen: true },
    components: copy(APPEARANCE_COMPONENTS), accounts: copy(REVIEW_ACCOUNTS), reviews: [], adjudications: [], finalApproval: null, evidenceRequests: [],
  };
  if (scenario === 'empty') return state;
  const accepted = Object.fromEntries(state.components.map(({ id }) => [id, { decision: 'accept' }]));
  if (scenario === 'missing-evidence') {
    state.evidence.edges = false;
    state.evidenceRequests = ['edges'];
    accepted.frame = { decision: 'unknown' };
  }
  state = submitReview(state, 'admin-a', { basis: reviewBasis(state), decisions: accepted, rationale: scenario === 'missing-evidence' ? 'Edges view is missing. The frame remains unknown; another view is needed.' : 'Front, back, edges and lit-screen sample views reviewed independently.', appearanceOutcome: scenario === 'missing-evidence' ? 'Unknown · frame evidence needed' : 'Minor cosmetic wear' }).state;
  if (['agreement', 'disagreement', 'missing-evidence', 'changed-basis', 'approved'].includes(scenario)) {
    const decisions = copy(accepted);
    if (scenario === 'disagreement') decisions.frame = { decision: 'revise', finding: 'Edge scuffs need a closer view before severity is confirmed' };
    state = submitReview(state, 'admin-b', { basis: reviewBasis(state), decisions, rationale: scenario === 'disagreement' ? 'The supplied edge view does not establish scuff severity clearly enough.' : 'The available appearance evidence supports these component decisions.', appearanceOutcome: scenario === 'missing-evidence' ? 'Unknown · frame evidence needed' : scenario === 'disagreement' ? 'Cosmetic wear · frame severity unresolved' : 'Minor cosmetic wear' }).state;
  }
  if (scenario === 'changed-basis') state = replaceEvidence(state, 'back', true).state;
  if (scenario === 'approved') state = approveAppearance(state, 'senior-c', { basis: reviewBasis(state) }).state;
  return state;
}
