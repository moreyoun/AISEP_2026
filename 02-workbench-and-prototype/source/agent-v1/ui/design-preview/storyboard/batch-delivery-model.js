import {
  REVIEW_ACCOUNTS, createReviewState, reviewBasis, getReviewView,
  approveAppearance, replaceEvidence, submitReview, submitAdjudication,
} from './candidate-review-model.js';

// Authored, synthetic S3 behavior. These pure operations are not service authorization.
const copy = (value) => structuredClone(value);
const fail = (code, message) => ({ ok: false, error: { code, message } });
const hasRole = (state, accountId, role) => Boolean(state.accounts[accountId]?.roles.includes(role));
const hasDevice = (state, deviceId) => Boolean(state.devices[deviceId]);
const currentReview = (state, deviceId) => state.devices[deviceId].review;
const nextId = (state, prefix) => `${prefix}-${String(++state.sequence).padStart(3, '0')}`;
const reportMetadata = (record, basis) => record ? { id: record.id, deviceId: record.deviceId,
  batchId: record.batchId, by: record.by, handoff: record.handoff, isCurrent: record.basis === basis } : null;
const deliveryMetadata = (record, basis) => ({ ...reportMetadata(record, basis), reportId: record.reportId });

function suppliedContext(id, storage) {
  return { model: 'iPhone 13', storage, sourceDeviceId: `MOCK-IPH-${id.slice(-3)}`,
    origin: 'Authored synthetic normalized feed · upstream v2', acquisitionTime: 'Not provided',
    iosVersion: 'Not provided', chip: 'A15 Bionic',
    cpu: '6-core CPU (2 performance and 4 efficiency cores)', gpu: '4-core GPU',
    functionalObservations: [['Charger connected', 'Yes'], ['Vibration', 'Present'], ['Sound', 'Absent'],
      ['Lights', 'Not provided'], ['Display illuminates', 'Yes'], ['Computer detected', 'Yes'], ['Powers on', 'Yes']] };
}

function remapReview(source, id) {
  const state = copy(source);
  const oldBasis = reviewBasis(state);
  state.deviceId = id;
  state.acquisitionSessionId = `SESSION-MOCK-IPH-${id.slice(-3)}`;
  state.upstreamRecordId = `UPSTREAM-MOCK-IPH-${id.slice(-3)}`;
  state.candidateId = `sample-appearance-${id}-a1`;
  const basis = reviewBasis(state);
  const rename = (recordId) => recordId.replaceAll('GAL-001', id);
  for (const record of [...state.reviews, ...state.adjudications]) {
    record.id = rename(record.id);
    if (record.basis === oldBasis) record.basis = basis;
    if (record.reviewIds) record.reviewIds = record.reviewIds.map(rename);
  }
  if (state.finalApproval) {
    state.finalApproval.basis = basis;
    state.finalApproval.reviewIds = state.finalApproval.reviewIds.map(rename);
    if (state.finalApproval.adjudicationId) state.finalApproval.adjudicationId = rename(state.finalApproval.adjudicationId);
  }
  return state;
}

function componentSignatures(device) {
  const state = device.review;
  return Object.fromEntries(state.components.map((component) => [component.id, JSON.stringify([
    state.deviceId, state.acquisitionSessionId, state.upstreamRecordId, state.upstreamRevision,
    state.standardId, state.standardHash, state.candidateId, state.assessmentRevision,
    component.id, component.finding,
    component.views.map((key) => [key, state.evidence[key], device.viewVersions[key]]),
  ])]));
}

function snapshotBasis(device) {
  return { deviceId: device.review.deviceId, basis: reviewBasis(device.review),
    componentSignatures: componentSignatures(device), review: copy(device.review) };
}

function componentObservations(state, deviceId) {
  const device = state.devices[deviceId];
  const signatures = componentSignatures(device);
  const source = state.basisHistory.findLast((record) => record.deviceId === deviceId && record.review.assessmentValid);
  return device.review.components.map((component) => {
    const evidencePresent = component.views.every((key) => device.review.evidence[key]);
    const current = evidencePresent && device.review.assessmentValid;
    const retained = !current && evidencePresent && source &&
      component.views.every((key) => source.review.evidence[key]) &&
      signatures[component.id] === source.componentSignatures[component.id];
    const origin = current ? device.review : retained ? source.review : null;
    return { id: component.id, area: component.area, views: [...component.views],
      status: !evidencePresent ? 'evidence-needed' : current ? 'current' : retained ? 'prior-supported' : 'assessment-needed',
      finding: current || retained ? component.finding : null,
      sourceAssessmentRevision: origin?.assessmentRevision ?? null,
      sourceEvidenceRevision: origin?.evidenceRevision ?? null };
  });
}

export function reportBasis(state, deviceId) {
  if (!hasDevice(state, deviceId)) return null;
  const device = state.devices[deviceId];
  const review = device.review;
  const basis = reviewBasis(review);
  return JSON.stringify([basis, device.viewVersions, device.suppliedContext, review.assessmentValid,
    review.reviews.filter((record) => record.basis === basis),
    review.adjudications.filter((record) => record.basis === basis),
    review.finalApproval?.basis === basis ? review.finalApproval : null,
    device.reopen?.id || null,
  ]);
}

export function getDeviceDeliveryView(state, deviceId, accountId) {
  if (!hasDevice(state, deviceId)) return null;
  const device = state.devices[deviceId];
  const review = getReviewView(device.review, accountId);
  if (device.reopen?.status === 'awaiting-correction') {
    review.status = 'review-reopened';
    review.finalApproval = null;
    review.canFinalApprove = false;
    review.canReview = false;
    review.canAdjudicate = false;
  }
  const basis = reportBasis(state, deviceId);
  const reports = state.reports.filter((record) => record.deviceId === deviceId);
  const currentReport = reports.findLast((record) => record.basis === basis) || null;
  const historicalDeliveries = state.deliveries.filter((record) => record.deviceId === deviceId);
  const currentDelivery = historicalDeliveries.findLast((record) => record.basis === basis && record.reportId === currentReport?.id) || null;
  const authority = hasRole(state, accountId, 'Senior reviewer');
  const eligible = review.status === 'approved';
  return copy({ deviceId, batchId: state.batchId, model: device.model, storage: device.storage,
    assessmentValid: device.review.assessmentValid, componentObservations: componentObservations(state, deviceId),
    review, reviewBasis: review.basis, reviewStatus: review.status, eligible,
    status: currentDelivery ? 'delivered' : eligible && currentReport ? 'ready-for-delivery' : review.status,
    canCreateReport: authority && eligible && !currentReport,
    canDeliver: authority && eligible && Boolean(currentReport) && !currentDelivery,
    canReopen: authority && eligible,
    reopen: device.reopen ? { id: device.reopen.id, by: device.reopen.by, reason: device.reopen.reason, status: device.reopen.status } : null,
    authority, currentReport: reportMetadata(currentReport, basis), latestReport: reportMetadata(reports.at(-1), basis),
    currentDelivery: currentDelivery ? deliveryMetadata(currentDelivery, basis) : null,
    historicalDeliveries: historicalDeliveries.map((record) => deliveryMetadata(record, basis)), reportCount: reports.length,
    staleReportCount: reports.filter((record) => record.basis !== basis).length,
    carriedOpinions: state.carriedOpinions.filter((record) => record.deviceId === deviceId &&
      (review.peerReviews !== null || (hasRole(state, accountId, 'Administrator') && record.by === accountId))),
  });
}

export function getBatchView(state, accountId) {
  const members = Object.keys(state.devices).map((id) => getDeviceDeliveryView(state, id, accountId));
  const deliveredCount = members.filter(({ currentDelivery }) => currentDelivery).length;
  return { batchId: state.batchId, members, deliveredCount, pendingCount: members.length - deliveredCount,
    eligibleCount: members.filter(({ eligible, currentDelivery }) => eligible && !currentDelivery).length,
    status: deliveredCount === members.length ? 'delivered' : deliveredCount ? 'partially_delivered' : 'pending' };
}

export function getReportPreview(state, reportId, accountId) {
  const report = state.reports.find(({ id }) => id === reportId);
  if (!report) return null;
  const preview = copy(report);
  preview.isCurrent = report.basis === reportBasis(state, report.deviceId);
  // The comparison key contains opinion content and never belongs in a UI projection.
  delete preview.basis;
  const viewer = getReviewView(currentReview(state, report.deviceId), accountId);
  const reveal = viewer.peerReviews !== null;
  const ownOnly = hasRole(state, accountId, 'Administrator');
  const review = preview.snapshot.review;
  review.reviews = review.reviews.filter((record) => reveal || (ownOnly && record.by === accountId));
  if (!reveal) {
    review.adjudications = [];
    if (review.finalApproval) {
      review.finalApproval.reviewIds = review.finalApproval.reviewIds.filter((id) => review.reviews.some((record) => record.id === id));
      review.finalApproval.adjudicationId = null;
    }
    preview.snapshot.resolvedComponents = null;
    preview.snapshot.appearanceSummary = null;
  }
  preview.opinionsRestricted = !reveal;
  return preview;
}

export function createDeviceReport(state, deviceId, accountId, payload = {}) {
  if (!hasRole(state, accountId, 'Senior reviewer')) return fail('REPORT_DENIED', 'Only a Senior reviewer can create an approved device report.');
  if (!hasDevice(state, deviceId)) return fail('DEVICE_NOT_FOUND', 'The selected device does not exist in this batch.');
  if (payload.basis !== reportBasis(state, deviceId)) return fail('STALE_BASIS', 'The device source basis changed. Review its current result before creating a report.');
  const view = getDeviceDeliveryView(state, deviceId, accountId);
  if (!view.eligible) return fail('APPROVAL_REQUIRED', 'Current evidence, resolved independent reviews and explicit human final approval are required.');
  if (view.currentReport) return fail('REPORT_EXISTS', 'An immutable report already exists for this exact source basis.');
  const next = copy(state);
  const device = next.devices[deviceId];
  const report = { id: nextId(next, `REPORT-${deviceId}`), deviceId, batchId: state.batchId,
    by: accountId, basis: reportBasis(next, deviceId), handoff: 'Approved report',
    snapshot: { model: device.model, storage: device.storage, sourceDeviceId: device.sourceDeviceId,
      appearanceSummary: view.review.resolvedComponents.map(({ area, finding }) => `${area}: ${finding}`).join('; '),
      suppliedContext: copy(device.suppliedContext), viewVersions: copy(device.viewVersions), review: copy(device.review),
      resolvedComponents: copy(view.review.resolvedComponents) },
  };
  next.reports.push(report);
  return { ok: true, state: next, report: copy(report) };
}

export function deliverDevice(state, deviceId, accountId, payload = {}) {
  if (!hasRole(state, accountId, 'Senior reviewer')) return fail('DELIVERY_DENIED', 'Only a Senior reviewer can deliver a phone.');
  if (!hasDevice(state, deviceId)) return fail('DEVICE_NOT_FOUND', 'The selected device does not exist in this batch.');
  const basis = reportBasis(state, deviceId);
  if (payload.basis !== basis) return fail('STALE_BASIS', 'The device source basis changed. Refresh the current report and approval.');
  const report = state.reports.find(({ id }) => id === payload.reportId);
  if (!report) return fail('REPORT_REQUIRED', 'Create the approved device report before delivery.');
  if (report.deviceId !== deviceId || report.batchId !== state.batchId) return fail('FOREIGN_REPORT', 'This report belongs to another device or batch.');
  if (report.basis !== basis) return fail('STALE_REPORT', 'This immutable report describes an older source basis. Reassess, review and approve the current evidence.');
  const view = getDeviceDeliveryView(state, deviceId, accountId);
  if (!view.eligible) return fail('APPROVAL_REQUIRED', 'Current explicit human final approval is required before delivery.');
  if (view.currentDelivery) return fail('ALREADY_DELIVERED', 'This phone has already been delivered on its current report.');
  const next = copy(state);
  const delivery = { id: nextId(next, `DELIVERY-${deviceId}`), deviceId, batchId: state.batchId,
    reportId: report.id, basis, by: accountId, handoff: 'Approved report' };
  next.deliveries.push(delivery);
  return { ok: true, state: next, delivery: copy(delivery) };
}

export function approveDeviceAppearance(state, deviceId, accountId) {
  if (!hasDevice(state, deviceId)) return fail('DEVICE_NOT_FOUND', 'The selected device does not exist in this batch.');
  if (state.devices[deviceId].reopen?.status === 'awaiting-correction') return fail('REASSESSMENT_REQUIRED', 'This review was reopened. Correct the evidence, reassess and complete current reviews before final approval.');
  const review = currentReview(state, deviceId);
  const result = approveAppearance(review, accountId, { basis: reviewBasis(review) });
  if (!result.ok) return result;
  const next = copy(state);
  next.devices[deviceId].review = result.state;
  if (next.devices[deviceId].reopen) next.devices[deviceId].reopen.status = 'completed';
  return { ok: true, state: next };
}

export function submitDeviceReview(state, deviceId, accountId, payload = {}) {
  if (!hasDevice(state, deviceId)) return fail('DEVICE_NOT_FOUND', 'The selected device does not exist in this batch.');
  const result = submitReview(currentReview(state, deviceId), accountId, payload);
  if (!result.ok) return result;
  const next = copy(state);
  next.devices[deviceId].review = result.state;
  return { ok: true, state: next };
}

export function adjudicateDeviceAppearance(state, deviceId, accountId, payload = {}) {
  if (!hasDevice(state, deviceId)) return fail('DEVICE_NOT_FOUND', 'The selected device does not exist in this batch.');
  const result = submitAdjudication(currentReview(state, deviceId), accountId, payload);
  if (!result.ok) return result;
  const next = copy(state);
  next.devices[deviceId].review = result.state;
  return { ok: true, state: next };
}

export function replaceDeviceEvidence(state, deviceId, key, present = true) {
  if (!hasDevice(state, deviceId)) return fail('DEVICE_NOT_FOUND', 'The selected device does not exist in this batch.');
  const device = state.devices[deviceId];
  const approvedBasis = device.review.finalApproval?.basis === reviewBasis(device.review);
  if (approvedBasis && !(device.reopen?.status === 'awaiting-correction' && device.reopen.sourceReviewBasis === reviewBasis(device.review))) return fail('GOVERNED_REOPEN_REQUIRED', 'A Senior reviewer must reopen the approved review with a reason before its evidence can be replaced.');
  const result = replaceEvidence(device.review, key, present);
  if (!result.ok) return result;
  const next = copy(state);
  const previous = snapshotBasis(device);
  if (!next.basisHistory.some((record) => record.deviceId === deviceId && record.basis === previous.basis)) next.basisHistory.push(previous);
  next.devices[deviceId].review = result.state;
  next.devices[deviceId].viewVersions[key] += 1;
  if (next.devices[deviceId].reopen) next.devices[deviceId].reopen.status = 'awaiting-assessment';
  return { ok: true, state: next };
}

export function reopenDeviceReview(state, deviceId, accountId, payload = {}) {
  if (!hasRole(state, accountId, 'Senior reviewer')) return fail('REOPEN_DENIED', 'Only a Senior reviewer can reopen an approved review.');
  if (!hasDevice(state, deviceId)) return fail('DEVICE_NOT_FOUND', 'The selected device does not exist in this batch.');
  if (payload.basis !== reportBasis(state, deviceId)) return fail('STALE_BASIS', 'The phone basis changed. Refresh its current approval before reopening.');
  const device = state.devices[deviceId];
  if (device.reopen?.status === 'awaiting-correction') return fail('ALREADY_REOPENED', 'This phone already has an open correction request.');
  if (!getDeviceDeliveryView(state, deviceId, accountId).eligible) return fail('APPROVAL_REQUIRED', 'Only a currently approved phone can be reopened.');
  if (typeof payload.reason !== 'string' || !payload.reason.trim()) return fail('REOPEN_REASON_REQUIRED', 'Explain why this approved review needs to be reopened.');
  const next = copy(state);
  const record = { id: nextId(next, `REOPEN-${deviceId}`), deviceId, by: accountId,
    fromBasis: payload.basis, sourceReviewBasis: reviewBasis(device.review), reason: payload.reason.trim(),
    priorApproval: copy(device.review.finalApproval) };
  next.reopenHistory.push(record);
  next.devices[deviceId].reopen = { ...copy(record), status: 'awaiting-correction' };
  return { ok: true, state: next, reopen: copy(record) };
}

export function prepareCarryForwardProof(state, deviceId, payload = {}) {
  if (!hasDevice(state, deviceId)) return fail('DEVICE_NOT_FOUND', 'The selected device does not exist in this batch.');
  const source = state.basisHistory.find((record) => record.deviceId === deviceId && record.basis === payload.fromBasis);
  if (!source) return fail('SOURCE_BASIS_REQUIRED', 'Choose a retained source basis for this same phone.');
  if (!source.review.assessmentValid) return fail('SOURCE_ASSESSMENT_REQUIRED', 'Choose a retained supported assessment, not an intermediate state awaiting reassessment.');
  const device = state.devices[deviceId];
  const signatures = componentSignatures(device);
  const unchangedComponentIds = device.review.components.filter((component) =>
    component.views.every((key) => source.review.evidence[key]) && signatures[component.id] === source.componentSignatures[component.id]).map(({ id }) => id);
  const next = copy(state);
  const proof = { id: nextId(next, `PROOF-${deviceId}`), deviceId, fromBasis: source.basis,
    toBasis: reviewBasis(device.review), unchangedComponentIds,
    componentSignatures: Object.fromEntries(unchangedComponentIds.map((id) => [id, signatures[id]])),
    sourceReviewIds: source.review.reviews.filter(({ basis }) => basis === source.basis).map(({ id }) => id) };
  next.carryProofs.push(proof);
  return { ok: true, state: next, proof: copy(proof) };
}

export function carryForwardOpinions(state, deviceId, accountId, payload = {}) {
  if (!hasRole(state, accountId, 'Administrator')) return fail('CARRY_DENIED', 'Only the Administrator who authored an opinion may explicitly carry it forward.');
  if (!hasDevice(state, deviceId)) return fail('DEVICE_NOT_FOUND', 'The selected device does not exist in this batch.');
  const proof = state.carryProofs.find(({ id }) => id === payload.proofId);
  if (!proof) return fail('PROOF_REQUIRED', 'An explicit, validated unchanged-component proof is required.');
  if (proof.deviceId !== deviceId) return fail('FOREIGN_PROOF', 'This proof belongs to another phone.');
  const device = state.devices[deviceId];
  if (proof.toBasis !== reviewBasis(device.review)) return fail('STALE_PROOF', 'The proof no longer matches this phone’s current basis.');
  const source = state.basisHistory.find((record) => record.deviceId === deviceId && record.basis === proof.fromBasis);
  const sourceReview = source?.review.reviews.find((record) => record.by === accountId && record.basis === proof.fromBasis && proof.sourceReviewIds.includes(record.id));
  if (!sourceReview) return fail('SOURCE_REVIEW_REQUIRED', 'This account has no linked opinion on the proof’s retained source basis.');
  const ids = [...new Set(payload.componentIds || [])];
  if (!ids.length) return fail('COMPONENTS_REQUIRED', 'Choose the unchanged component opinions to carry.');
  const signatures = componentSignatures(device);
  if (ids.some((id) => !proof.unchangedComponentIds.includes(id) || proof.componentSignatures[id] !== signatures[id] || signatures[id] !== source.componentSignatures[id])) return fail('COMPONENT_CHANGED', 'A selected component depends on changed evidence or assessment and cannot be carried.');
  const next = copy(state);
  for (const id of ids) {
    if (next.carriedOpinions.some((record) => record.deviceId === deviceId && record.by === accountId && record.toBasis === proof.toBasis && record.componentId === id)) continue;
    next.carriedOpinions.push({ id: nextId(next, `CARRY-${deviceId}`), deviceId, by: accountId,
      componentId: id, sourceReviewId: sourceReview.id, fromBasis: proof.fromBasis, toBasis: proof.toBasis,
      proofId: proof.id, componentSignature: signatures[id], opinion: copy(sourceReview.decisions[id]) });
  }
  // Linked component opinions are inspectable records, never a complete current review or approval.
  return { ok: true, state: next };
}

export function createBatchState(scenario = 'ready') {
  const records = [
    ['GAL-001', '128 GB', scenario === 'approval-needed' ? 'agreement' : scenario === 'one-review' ? 'one-review' : 'approved'],
    ['GAL-002', '256 GB', 'disagreement'], ['GAL-003', '128 GB', 'missing-evidence'],
  ];
  let state = { batchId: 'GAL-B001', accounts: copy(REVIEW_ACCOUNTS), sequence: 0,
    devices: Object.fromEntries(records.map(([id, storage, reviewScenario]) => [id, {
      model: 'iPhone 13', storage, sourceDeviceId: `MOCK-IPH-${id.slice(-3)}`, suppliedContext: suppliedContext(id, storage),
      review: remapReview(createReviewState(reviewScenario), id),
      viewVersions: { front: 1, back: 1, edges: 1, litScreen: 1 },
    }])), reports: [], deliveries: [], basisHistory: [], carryProofs: [], carriedOpinions: [], reopenHistory: [] };
  if (['partially-delivered', 'changed-evidence'].includes(scenario)) {
    const result = createDeviceReport(state, 'GAL-001', 'senior-c', { basis: reportBasis(state, 'GAL-001') });
    state = result.state;
    if (scenario === 'partially-delivered') state = deliverDevice(state, 'GAL-001', 'senior-c', { reportId: result.report.id, basis: reportBasis(state, 'GAL-001') }).state;
    else {
      state = reopenDeviceReview(state, 'GAL-001', 'senior-c', { basis: reportBasis(state, 'GAL-001'), reason: 'The saved back view needs a corrected photo.' }).state;
      state = replaceDeviceEvidence(state, 'GAL-001', 'back', true).state;
    }
  }
  return state;
}
