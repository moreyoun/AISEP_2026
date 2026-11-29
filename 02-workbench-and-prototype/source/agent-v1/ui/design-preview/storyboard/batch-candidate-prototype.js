import { REVIEW_ACCOUNTS } from './candidate-review-model.js';
import {
  createBatchState, getBatchView, getDeviceDeliveryView, reportBasis, getReportPreview,
  createDeviceReport, deliverDevice, replaceDeviceEvidence, approveDeviceAppearance,
  prepareCarryForwardProof, carryForwardOpinions, submitDeviceReview, adjudicateDeviceAppearance,
  reopenDeviceReview,
} from './batch-delivery-model.js';

const VIEWS = { front: 'Front', back: 'Back', edges: 'Edges', litScreen: 'Lit screen' };
const SCENARIOS = { ready: 'Ready for delivery', 'partially-delivered': 'Partial delivery',
  'approval-needed': 'Approval needed', 'changed-evidence': 'Changed evidence', 'denied-role': 'Denied role', 'one-review': '1 review' };
const STATUS = { pending: 'Pending', partially_delivered: 'Partially delivered', delivered: 'Delivered',
  approved: 'Approved', 'ready-for-delivery': 'Ready for delivery',
  'awaiting-second-review': 'Awaiting second review', 'awaiting-evidence': 'Awaiting evidence',
  'assessment-needed': 'Assessment needed', 'awaiting-adjudication': 'Awaiting senior adjudication',
  'awaiting-final-approval': 'Awaiting final approval', 'review-reopened': 'Review reopened' };
const glyphs = { arrow: '<path d="m9 5 7 7-7 7"/>', back: '<path d="m14 5-7 7 7 7M7 12h13"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  select: '<path d="m4 3 6 18 3-8 8-3L4 3Z"/>', reset: '<path d="M4 9a8 8 0 1 1 .3 6M4 3v6h6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>', check: '<path d="m5 12 4 4L19 6"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m4 17 5-5 4 4 3-3 5 5"/>',
  report: '<path d="M14 3H5v18h14V8l-5-5ZM14 3v5h5M8 12h8M8 16h8"/>' };
const icon = (name) => `<svg class="pp-icon" viewBox="0 0 24 24" aria-hidden="true">${glyphs[name] || glyphs.image}</svg>`;
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ref = (id, label, kind = 'section') => `data-bcp-ref="${id}" data-pp-ref="${id}" data-bcp-label="${esc(label)}" data-bcp-kind="${kind}"`;
const choiceLabel = (decision) => ({ accept: 'Accept proposal', revise: 'Revised finding', unknown: 'Unknown · further evidence required', unresolved: 'Awaiting senior adjudication' })[decision] || 'Not submitted';

export function renderDeviceAppearanceAssessment(view) {
  return `<section class="pp-section" ${ref('appearance-candidate', 'Appearance findings and proposed outcome')}><div class="pp-section-heading"><h2>Appearance assessment</h2><span class="pp-meta">Authored sample findings</span></div>
    <dl class="pp-findings">${view.componentObservations.map((component) => `<div data-bcp-component="${esc(component.id)}" data-bcp-observation-status="${component.status}"><dt>${esc(component.area)}</dt><dd class="${component.finding ? '' : 'pp-unknown-finding'}">${component.finding ? esc(component.finding) : component.status === 'evidence-needed' ? 'Unknown · evidence needed' : 'Current assessment needed'}${component.status === 'prior-supported' ? `<span class="bcp-observation-state">Prior supported observation · assessment ${component.sourceAssessmentRevision} · evidence revision ${component.sourceEvidenceRevision}</span>` : ''}</dd></div>`).join('')}</dl>
    ${view.assessmentValid && view.componentObservations.every(({ status }) => status === 'current') ? '<div class="pp-proposed-outcome"><span>Proposed outcome</span><strong>Minor cosmetic wear</strong></div>' : '<p class="pp-assessment-note">A current assessment is required for affected areas. Retained observations do not constitute a new assessment, review or final approval.</p>'}</section>`;
}

function illustration(view) {
  const phone = view === 'edges'
    ? '<rect x="53" y="14" width="14" height="112" rx="7"/><path d="M55 41h-3v18h3m12-9h3v24h-3"/>'
    : `<rect x="27" y="10" width="66" height="122" rx="12"/>${view === 'front' || view === 'litScreen'
      ? `<path d="M48 15h24M34 26h52v91H34Z"/>${view === 'litScreen' ? '<path d="M40 39h40M40 51h40M40 63h40M40 75h40M40 87h40M40 99h40"/>' : '<path d="m41 103 32-34 13 15"/>'}`
      : '<rect x="34" y="18" width="27" height="30" rx="8"/><circle cx="42" cy="26" r="5"/><circle cx="53" cy="39" r="5"/><path d="m63 83 10-7m-4 15 7-5"/>'}`;
  return `<svg class="pp-phone-illustration" viewBox="0 0 120 142" aria-hidden="true">${phone}</svg>`;
}

/** Authored local S3 sample. No login service, persistence, image analysis or delivery integration. */
export function initBatchCandidatePrototype(root, { onReference, initialAccount = 'senior-c' } = {}) {
  if (!root || typeof root.replaceChildren !== 'function') throw new TypeError('A prototype root element is required.');
  const doc = root.ownerDocument;
  const win = doc.defaultView;
  const abort = new win.AbortController();
  const startingAccount = Object.hasOwn(REVIEW_ACCOUNTS, initialAccount) ? initialAccount : 'senior-c';
  let state = createBatchState();
  let account = startingAccount;
  let scenario = 'ready';
  let selectedId = 'GAL-001';
  let page = 'devices';
  let query = '';
  let filter = 'all';
  let selecting = false;
  let notice = '';
  let noticeType = 'info';
  let destroyed = false;
  let locateTimer;
  let dialogReturn;
  let formError = '';
  let reopenDraft = null;
  const drafts = new Map();
  const adjudicationDrafts = new Map();
  root.classList.add('pp-root', 'cp-root', 'bcp-root');

  const actor = () => state.accounts[account];
  const viewFor = (id = selectedId) => getDeviceDeliveryView(state, id, account);
  function draft(adjudicating = false) {
    const map = adjudicating ? adjudicationDrafts : drafts;
    const key = `${selectedId}:${account}:${viewFor().reviewBasis}`;
    if (!map.has(key)) map.set(key, { basis: viewFor().reviewBasis, decisions: {}, evidence: [], rationale: '', appearanceOutcome: '' });
    return map.get(key);
  }
  const canvas = () => root.closest('.canvas-content') || root.querySelector('.pp-business-content');
  function localReveal(target) {
    const container = canvas();
    if (!target || !container) return;
    container.scrollTop += target.getBoundingClientRect().top - container.getBoundingClientRect().top - 24;
  }
  function focus(selector) { root.querySelector(selector)?.focus({ preventScroll: true }); }
  function badge(status) {
    const tone = ['approved', 'delivered'].includes(status) ? 'approved'
      : ['awaiting-evidence', 'assessment-needed', 'awaiting-adjudication', 'partially_delivered', 'pending', 'review-reopened'].includes(status) ? 'requested' : 'ready';
    return `<span class="pp-status pp-status-${tone}" data-bcp-status="${status}">${STATUS[status] || status}</span>`;
  }
  function toolbar() {
    return `<div class="pp-host-toolbar cp-host-toolbar" aria-label="Prototype tools">
      <label class="pp-role-label">Account <select class="pp-select" data-bcp-account aria-label="Sample account">${Object.values(REVIEW_ACCOUNTS).map((item) => `<option value="${item.id}" ${item.id === account ? 'selected' : ''}>${item.name}${item.id === 'senior-c' ? ' · final reviewer' : ''}</option>`).join('')}</select></label>
      <label class="pp-role-label">Scenario <select class="pp-select" data-bcp-scenario aria-label="Local sample scenario">${Object.entries(SCENARIOS).map(([id, label]) => `<option value="${id}" ${scenario === id ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
      <div class="pp-host-actions"><button type="button" class="pp-button pp-button-quiet" data-bcp-action="reset">${icon('reset')}Reset</button><button type="button" class="pp-button ${selecting ? 'pp-button-selected' : 'pp-button-quiet'}" data-bcp-action="select" aria-pressed="${selecting}">${icon('select')}${selecting ? 'Cancel selection' : 'Select element'}</button></div>
      <div class="cp-sample-caption"><span title="Synthetic local sample. No connected login, service or image analysis.">Sample data</span><span>${esc(actor().roles.join(' + '))} · ${esc(account)}</span></div>
      ${selectedId ? `<button type="button" class="pp-button pp-button-quiet bcp-replace-control" data-bcp-action="replace-evidence" ${viewFor().eligible ? 'disabled title="A Senior reviewer must reopen the approved review before evidence replacement."' : ''}>Replace sample back view</button>` : ''}
    </div>`;
  }
  function deviceList() {
    const views = Object.keys(state.devices).map(viewFor);
    const matches = views.filter((item) => `${item.deviceId} ${item.model}`.toLowerCase().includes(query.toLowerCase()) && (filter === 'all' || (filter === 'delivered' ? item.currentDelivery : filter === 'eligible' ? item.eligible && !item.currentDelivery : !item.currentDelivery)));
    return `<div class="pp-list-page" data-bcp-page="galaxy-devices"><div class="pp-page-heading" ${ref('device-list-heading', 'Devices heading')}><div><h1>Devices</h1><p>Appearance inspection</p></div><span class="pp-record-count">3 devices</span></div>
      <div class="pp-list-tools"><label class="pp-search">${icon('search')}<span class="pp-sr-only">Search devices</span><input type="search" data-bcp-search value="${esc(query)}" placeholder="Search devices" autocomplete="off"></label><select class="pp-select" data-bcp-filter aria-label="Device status">${[['all', 'All statuses'], ['pending', 'Pending'], ['eligible', 'Eligible for delivery'], ['delivered', 'Delivered']].map(([value, label]) => `<option value="${value}" ${value === filter ? 'selected' : ''}>${label}</option>`).join('')}</select></div>
      <div class="pp-table-wrap" ${ref('device-list', 'Device list', 'record-list')}><table class="pp-device-table"><thead><tr><th scope="col">Device</th><th scope="col">Batch</th><th scope="col">Status</th><th scope="col"><span class="pp-sr-only">Open</span></th></tr></thead><tbody>${matches.map((item) => `<tr><th scope="row"><button type="button" class="pp-record-link" data-bcp-open="${item.deviceId}"><strong>${item.deviceId}</strong><span>${item.model} · ${item.storage}</span></button></th><td><button type="button" class="pp-text-button" data-bcp-action="batches">${state.batchId}</button></td><td>${badge(item.status)}</td><td><button type="button" class="pp-open-button" data-bcp-open="${item.deviceId}" aria-label="Open ${item.deviceId}">${icon('arrow')}</button></td></tr>`).join('') || '<tr><td colspan="4" class="pp-no-results">No devices match these filters.</td></tr>'}</tbody></table></div></div>`;
  }
  function suppliedContext(device) {
    const supplied = device.suppliedContext;
    return `<section class="pp-section" ${ref('supplied-context', 'Supplied hardware and functional results')}><div class="pp-section-heading"><h2>Supplied context</h2><span class="pp-meta">Read-only</span></div>
      <dl class="pp-context-grid"><div><dt>Model</dt><dd>${device.model}</dd></div><div><dt>Storage</dt><dd>${device.storage}</dd></div><div><dt>Source device</dt><dd>${device.sourceDeviceId}</dd></div><div><dt>Upstream revision</dt><dd>${device.review.upstreamRevision}</dd></div></dl>
      <details class="pp-upstream-details"><summary>Functional observations <span>Simulated upstream input</span></summary><dl class="pp-test-results">${supplied.functionalObservations.map(([test, result]) => `<div><dt>${esc(test)}</dt><dd class="${result === 'Not provided' ? 'pp-text-muted' : ''}">${esc(result)}</dd></div>`).join('')}</dl><p class="pp-meta">Observations are supplied values, not an ecoATM pass or an appearance judgment.</p></details>
      <details class="pp-upstream-details"><summary>Input details</summary><dl class="pp-input-details"><div><dt>Record</dt><dd>${device.review.upstreamRecordId}</dd></div><div><dt>Session</dt><dd>${device.review.acquisitionSessionId}</dd></div><div><dt>Origin</dt><dd>Authored synthetic normalized feed · upstream v2</dd></div><div><dt>Acquisition time</dt><dd>Not provided</dd></div><div><dt>iOS version</dt><dd>Not provided</dd></div><div><dt>Chip</dt><dd>A15 Bionic</dd></div><div><dt>CPU</dt><dd>6-core CPU (2 performance and 4 efficiency cores)</dd></div><div><dt>GPU</dt><dd>4-core GPU</dd></div></dl><p class="pp-meta">CPU, GPU and chip are published iPhone 13 model specifications, not unit measurements. Storage and functional observations are simulated. No Phonecheck export or physical acquisition is claimed.</p></details></section>`;
  }
  function evidenceSection(device) {
    const view = viewFor(device.review.deviceId);
    return `<section class="pp-section" ${ref('photo-evidence', 'Appearance photo evidence')}><div class="pp-section-heading"><h2>Photo evidence</h2><span class="pp-meta">${Object.values(device.review.evidence).filter(Boolean).length} of 4 views · author Inspector</span></div>
      <div class="pp-evidence-grid">${Object.entries(VIEWS).map(([key, label]) => `<article class="pp-evidence-item" ${ref(`evidence-${key}`, `${label} photo evidence`, 'evidence')}><button type="button" class="pp-evidence-preview ${device.review.evidence[key] ? '' : 'pp-evidence-missing'}" data-bcp-preview="${key}" ${device.review.evidence[key] ? '' : 'disabled'} aria-label="${device.review.evidence[key] ? 'View' : 'Missing'} ${label.toLowerCase()} evidence">${device.review.evidence[key] ? illustration(key) : `${icon('image')}<span>Not supplied</span>`}</button><div class="pp-evidence-caption"><strong>${label}</strong><span>${device.review.evidence[key] ? 'Illustrative view' : 'Photo needed'}</span></div></article>`).join('')}</div>
      ${view.review.evidenceRequests.length ? `<div class="pp-request-record"><strong>Evidence requested</strong><p>${view.review.evidenceRequests.map((key) => `${VIEWS[key]} view`).join(' · ')}. A supported result remains unknown until evidence and assessment are sufficient.</p></div>` : ''}
      ${view.reopen?.status === 'awaiting-correction' ? `<div class="cp-basis-warning"><strong>Review reopened</strong><p>${esc(view.reopen.reason)}</p><p>Correct the evidence, then reassess and review it again. Earlier approvals, reports and deliveries remain in history.</p></div>` : ''}
      ${!device.review.assessmentValid ? carrySection(device) : ''}</section>`;
  }
  function carrySection(device) {
    const deviceId = device.review.deviceId;
    const source = state.basisHistory.findLast((record) => record.deviceId === deviceId && record.review.assessmentValid);
    const proof = state.carryProofs.findLast((record) => record.deviceId === deviceId && record.toBasis === viewFor(deviceId).reviewBasis);
    const carried = viewFor(deviceId).carriedOpinions;
    return `<div class="cp-basis-warning" ${ref('evidence-change', 'Changed evidence and retained opinions')}><strong>Evidence changed</strong><p>Current reassessment and review are required. Earlier reports and delivery records remain unchanged.</p>
      ${source ? `<details class="bcp-carry-details"><summary>Unchanged component opinions</summary>${proof ? `<p>Validated unchanged: ${proof.unchangedComponentIds.map((id) => device.review.components.find((item) => item.id === id)?.area).join(', ')}.</p><button type="button" class="pp-button pp-button-secondary" data-bcp-action="carry-opinions" ${actor().roles.includes('Administrator') ? '' : 'disabled'}>Carry my unchanged opinions</button>${!actor().roles.includes('Administrator') ? '<p class="pp-meta">Each original Administrator must carry their own opinions.</p>' : ''}` : '<p>Validate the component evidence before choosing any earlier opinions.</p><button type="button" class="pp-button pp-button-secondary" data-bcp-action="prepare-carry">Validate unchanged components</button>'}
      ${carried.length ? `<p>${carried.length} opinion links retained. They do not replace a complete current review or final approval.</p><ul>${carried.map((record) => `<li>${esc(state.accounts[record.by].name)} · ${esc(device.review.components.find((item) => item.id === record.componentId)?.area)} · ${esc(record.sourceReviewId)} → ${esc(record.proofId)}</li>`).join('')}</ul>` : ''}</details>` : ''}</div>`;
  }
  function assessmentSection(device) {
    return renderDeviceAppearanceAssessment(viewFor(device.review.deviceId));
  }
  function recordDetails(record, device) {
    return `<dl class="pp-saved-review-areas">${device.review.components.filter(({ id }) => record.decisions[id]).map((component) => `<div><dt>${component.area}</dt><dd>${choiceLabel(record.decisions[component.id].decision)}${record.decisions[component.id].decision === 'revise' ? ` · ${esc(record.decisions[component.id].finding)}` : ''}</dd></div>`).join('')}</dl><div class="pp-saved-note"><span>Rationale</span><p>${esc(record.rationale)}</p></div>${record.appearanceOutcome ? `<div class="pp-saved-note"><span>Appearance summary</span><p>${esc(record.appearanceOutcome)}</p></div>` : ''}`;
  }
  function decisionRows(device, components, values, type) {
    return `<div class="pp-area-review-list">${components.map((component) => {
      const value = values[component.id] || {};
      const present = component.views.every((key) => device.review.evidence[key]);
      const decision = present ? value.decision || '' : 'unknown';
      return `<div class="pp-area-review-row"><label for="bcp-${type}-${component.id}">${component.area}<span>${present ? esc(component.finding) : 'Unknown · evidence needed'}</span></label><select class="pp-select" id="bcp-${type}-${component.id}" data-bcp-decision="${component.id}" data-bcp-form-type="${type}" ${present ? '' : 'disabled'}><option value="">Choose decision</option><option value="accept" ${decision === 'accept' ? 'selected' : ''}>Accept proposal</option><option value="revise" ${decision === 'revise' ? 'selected' : ''}>Revise finding</option><option value="unknown" ${decision === 'unknown' ? 'selected' : ''}>Unknown · request evidence</option></select>${decision === 'revise' ? `<label class="pp-revision-field">Supported revised finding<input type="text" data-bcp-revision="${component.id}" data-bcp-form-type="${type}" maxlength="240" value="${esc(value.finding || '')}" required></label>` : ''}</div>`;
    }).join('')}</div>`;
  }
  function reviewForm(device, view) {
    if (!view.canReview) return '<p class="pp-review-copy">Current evidence and assessment are required before a new independent review.</p>';
    const own = draft();
    return `<form class="pp-review-form" data-bcp-review-form novalidate>${decisionRows(device, device.review.components, own.decisions, 'review')}<label class="pp-review-field">Appearance summary<input type="text" data-bcp-review-outcome maxlength="160" value="${esc(own.appearanceOutcome)}" required></label><label class="pp-review-field">Rationale<textarea data-bcp-rationale="review" maxlength="600" placeholder="Explain your decisions using the current appearance evidence." required>${esc(own.rationale)}</textarea></label><p class="pp-review-error" data-bcp-form-error role="alert" ${formError ? '' : 'hidden'}>${esc(formError)}</p><div class="pp-form-actions"><button type="submit" class="pp-button pp-button-primary" data-bcp-submit-review>Submit review</button></div></form>`;
  }
  function reviewSection(device) {
    const view = viewFor(device.review.deviceId).review;
    return `<section class="pp-section pp-review-section" ${ref('review', 'Independent reviews', 'review')}><div class="pp-section-heading"><h2>Independent reviews</h2><span class="pp-status pp-status-ready">${view.progress} / 2 submitted</span></div><div class="cp-review-progress">${view.reviewerProgress.map((reviewer) => `<div><span>${reviewer.name}</span><strong>${reviewer.submitted ? 'Submitted' : 'Pending'}</strong></div>`).join('')}</div>
      ${view.staleReviewCount ? `<p class="cp-basis-warning">${view.staleReviewCount} previous reviews belong to an older basis and cannot establish current eligibility. The changed evidence needs reassessment.</p>` : ''}
      ${view.progress < 2 ? '<p class="cp-opinion-privacy">Other decisions, rationale and comparison results stay hidden until both Administrators submit on the current basis.</p>' : ''}
      ${view.ownReview ? `<div class="cp-own-review"><div class="pp-saved-review-heading"><strong>Your submitted review</strong><span class="pp-meta">${esc(actor().name)}</span></div>${recordDetails(view.ownReview, device)}</div>` : actor().roles.includes('Administrator') ? reviewForm(device, view) : '<p class="pp-review-copy">Independent review submission requires the Administrator role.</p>'}
      ${view.peerReviews ? `<details class="cp-peer-reviews" ${view.status === 'awaiting-adjudication' ? 'open' : ''}><summary>${view.status === 'awaiting-adjudication' ? 'Compare submitted reviews' : 'Submitted reviews'}</summary>${view.peerReviews.map((record) => `<article class="cp-peer-record"><div class="pp-saved-review-heading"><strong>${esc(state.accounts[record.by].name)}</strong><span class="pp-meta">Current basis</span></div>${recordDetails(record, device)}</article>`).join('')}</details>` : ''}
      ${view.status === 'awaiting-adjudication' ? `<div class="cp-conflict-notice"><strong>Awaiting senior adjudication</strong><p>${view.conflicts ? `${view.conflicts.map(({ area }) => area).join(', ')} requires a grounded decision from a separate Senior Administrator.` : 'A separate Senior Administrator must resolve the submitted review conflict.'}</p>${view.canAdjudicate ? `<button type="button" class="pp-button pp-button-secondary" data-bcp-action="adjudication" data-bcp-device="${device.review.deviceId}">Open adjudication</button>` : ''}</div>` : ''}
      ${view.adjudication ? `<details class="cp-peer-reviews"><summary>Senior adjudication recorded</summary>${recordDetails(view.adjudication, device)}</details>` : ''}</section>
      <section class="pp-section pp-final-review" ${ref('final-review', 'Human final approval', 'review')}><div class="pp-section-heading"><h2>Final approval</h2>${view.finalApproval ? badge('approved') : ''}</div>${view.finalApproval ? `<div class="pp-approved-record">${icon('check')}<div><strong>Human final approval recorded</strong><p>${esc(state.accounts[view.finalApproval.by].name)} · Senior reviewer · current basis</p></div></div>` : `<p class="pp-review-copy">${view.canFinalApprove ? 'Current appearance reviews are resolved. Explicit human approval is still required.' : 'Current evidence, both independent reviews and any senior adjudication must be resolved first.'}</p><button type="button" class="pp-button pp-button-primary" data-bcp-action="approve" ${view.canFinalApprove ? '' : 'disabled'} ${ref('approve-appearance', 'Approve appearance', 'action')}>${icon('check')}Approve appearance</button>`}</section>`;
  }
  function deliverySection(deviceId) {
    const view = viewFor(deviceId);
    const reason = view.reviewStatus === 'review-reopened' ? 'This review was reopened for a correction. Earlier approval cannot authorize a new report or delivery.' : view.reviewStatus === 'awaiting-evidence' ? 'Required evidence is missing. This phone remains pending.' : view.reviewStatus === 'awaiting-adjudication' ? 'A review disagreement needs senior adjudication before final approval.' : view.reviewStatus === 'assessment-needed' ? 'The evidence changed. Current reassessment, reviews and final approval are required.' : view.reviewStatus === 'awaiting-final-approval' ? 'Record explicit human final approval before creating a report.' : 'The current phone can be delivered independently of other batch members.';
    return `<section class="pp-section bcp-delivery-section" ${ref('delivery', 'Per-device report and delivery', 'delivery')}><div class="pp-section-heading"><h2>Delivery</h2>${badge(view.status)}</div>
      ${view.currentDelivery ? `<div class="pp-approved-record">${icon('check')}<div><strong>Phone delivered</strong><p>${esc(view.currentDelivery.reportId)} · ${esc(state.accounts[view.currentDelivery.by].name)}</p></div></div>` : `<p class="pp-review-copy">${reason}</p>`}
      <dl class="bcp-delivery-facts"><div><dt>Batch</dt><dd><button type="button" class="pp-text-button" data-bcp-action="batches">${state.batchId}</button></dd></div><div><dt>Handoff</dt><dd>Approved report</dd></div><div><dt>Authority</dt><dd>Senior reviewer</dd></div></dl>
      ${view.staleReportCount ? `<p class="cp-basis-warning">${view.staleReportCount} retained report${view.staleReportCount === 1 ? '' : 's'} describe an older basis and cannot authorize current delivery.</p>` : ''}
      ${!view.authority ? '<p class="bcp-authority-note" role="status">This account cannot create reports or deliver. A Senior reviewer is required.</p>' : ''}
      <div class="bcp-delivery-actions"><button type="button" class="pp-button pp-button-secondary" data-bcp-action="create-report" data-bcp-device="${deviceId}" ${view.canCreateReport ? '' : 'disabled'} ${ref('create-report', 'Create approved report', 'action')}>${icon('report')}Create report</button>
      <button type="button" class="pp-button pp-button-secondary" data-bcp-action="preview-report" data-bcp-device="${deviceId}" ${view.latestReport ? '' : 'disabled'} ${ref('preview-report', 'Preview immutable report', 'action')}>Preview report</button>
      <button type="button" class="pp-button pp-button-primary" data-bcp-action="deliver" data-bcp-device="${deviceId}" ${view.canDeliver ? '' : 'disabled'} ${ref('deliver-phone', 'Deliver phone', 'action')}>${icon('check')}Deliver phone</button></div>
      ${view.canReopen ? `<button type="button" class="pp-text-button bcp-reopen-control" data-bcp-action="reopen-review" data-bcp-device="${deviceId}" ${ref('reopen-review', 'Reopen approved review', 'action')}>Reopen review</button>` : ''}
      ${view.reopen ? `<p class="pp-meta bcp-reopen-record">${esc(view.reopen.id)} · ${esc(state.accounts[view.reopen.by].name)} · ${esc(view.reopen.reason)}</p>` : ''}
      ${view.historicalDeliveries.length ? `<details class="pp-upstream-details"><summary>Delivery history · ${view.historicalDeliveries.length}</summary><ul class="bcp-history-list">${view.historicalDeliveries.map((record) => `<li><strong>${esc(record.id)}</strong><span>${esc(record.reportId)} · ${record.isCurrent ? 'Current basis' : 'Earlier basis'}</span></li>`).join('')}</ul></details>` : ''}</section>`;
  }
  function deviceDetail(deviceId) {
    const device = state.devices[deviceId];
    return `<div class="pp-detail-page" data-bcp-page="galaxy-device-detail:${deviceId}"><button type="button" class="pp-back-button" data-bcp-action="devices">${icon('back')}Devices</button><div class="pp-page-heading" ${ref('device-heading', `Device ${deviceId} summary`)}><div><h1>${deviceId}</h1><p>${device.model} · ${device.storage}</p><button type="button" class="pp-text-button bcp-batch-link" data-bcp-action="batches" ${ref('batch-association', 'Associated batch', 'relationship')}>Batch ${state.batchId}</button></div>${badge(viewFor(deviceId).status)}</div>${suppliedContext(device)}${evidenceSection(device)}${assessmentSection(device)}${reviewSection(device)}${deliverySection(deviceId)}</div>`;
  }
  function adjudicationPage() {
    const view = viewFor().review;
    const device = state.devices[selectedId];
    const own = draft(true);
    return `<div class="pp-detail-page cp-adjudication-page" data-bcp-page="galaxy-adjudication:${selectedId}"><button type="button" class="pp-back-button" data-bcp-action="device">${icon('back')}${selectedId}</button><div class="pp-page-heading"><div><h1>Adjudication</h1><p>Independent appearance reviews</p></div></div>
      ${!view.canAdjudicate ? `<div class="cp-worklist-empty"><h2>${actor().roles.includes('Senior Administrator') ? 'No current conflict awaiting your adjudication' : 'Access denied'}</h2><p>${view.adjudication ? 'Senior adjudication is recorded. Explicit human final approval remains separate.' : 'Adjudication requires a Senior Administrator different from both reviewers and the evidence author, with sufficient current evidence.'}</p><button type="button" class="pp-button pp-button-secondary" data-bcp-action="device">Review device result</button></div>` : `<section class="pp-section" ${ref('adjudication', `Senior adjudication of ${selectedId}`, 'review')}><div class="pp-section-heading"><h2>${selectedId} · resolve disagreement</h2><span class="pp-meta">Evidence author Inspector</span></div><div class="cp-conflict-comparison">${view.peerReviews.map((record) => `<article><h3>${esc(state.accounts[record.by].name)}</h3><dl class="pp-saved-review-areas">${view.conflicts.map((component) => `<div><dt>${component.area}</dt><dd>${choiceLabel(record.decisions[component.id].decision)}${record.decisions[component.id].decision === 'revise' ? ` · ${esc(record.decisions[component.id].finding)}` : ''}</dd></div>`).join('')}</dl><p>${esc(record.rationale)}</p></article>`).join('')}</div><div class="cp-conflict-evidence">${[...new Set(view.conflicts.flatMap(({ views }) => views))].map((key) => `<button type="button" class="cp-evidence-link" data-bcp-preview="${key}">${illustration(key)}<span>${VIEWS[key]} view · current evidence</span></button>`).join('')}</div>
      <form class="pp-review-form" data-bcp-adjudication-form novalidate>${decisionRows(device, view.conflicts, own.decisions, 'adjudication')}<fieldset class="cp-evidence-references"><legend>Evidence used for this decision</legend>${[...new Set(view.conflicts.flatMap(({ views }) => views))].map((key) => `<label><input type="checkbox" data-bcp-evidence-reference="${key}" ${own.evidence.includes(key) ? 'checked' : ''}>${VIEWS[key]} view · current basis</label>`).join('')}</fieldset><label class="pp-review-field">Adjudication rationale<textarea data-bcp-rationale="adjudication" maxlength="600" placeholder="Explain how the current evidence supports the conflicting area’s resolution." required>${esc(own.rationale)}</textarea></label><p class="pp-review-error" data-bcp-form-error role="alert" ${formError ? '' : 'hidden'}>${esc(formError)}</p><div class="pp-form-actions"><button type="submit" class="pp-button pp-button-primary" data-bcp-submit-adjudication>Submit adjudication</button></div></form></section>`}</div>`;
  }
  function batchDetail() {
    const batch = getBatchView(state, account);
    return `<div class="pp-detail-page bcp-batch-page" data-bcp-page="galaxy-batch-detail:${state.batchId}"><div class="pp-page-heading" ${ref('batch-heading', `Batch ${state.batchId} summary`)}><div><h1>${state.batchId}</h1><p>3 iPhones · appearance inspection</p></div>${badge(batch.status)}</div>
      <div class="bcp-batch-summary" ${ref('batch-summary', 'Batch delivery progress')}><div><strong>${batch.deliveredCount} / 3</strong><span>Delivered</span></div><div><strong>${batch.eligibleCount}</strong><span>Eligible for delivery</span></div><div><strong>${batch.pendingCount}</strong><span>Still pending</span></div></div>
      <section class="pp-section" ${ref('batch-members', 'Batch member status and per-device delivery', 'record-list')}><div class="pp-section-heading"><h2>Phones</h2></div><div class="pp-table-wrap"><table class="pp-device-table bcp-member-table"><thead><tr><th scope="col">Device</th><th scope="col">Inspection</th><th scope="col">Delivery</th><th scope="col">Action</th></tr></thead><tbody>${batch.members.map((item) => `<tr><th scope="row"><button type="button" class="pp-record-link" data-bcp-open="${item.deviceId}"><strong>${item.deviceId}</strong><span>${item.model} · ${item.storage}</span></button></th><td>${badge(item.reviewStatus)}<span class="bcp-table-meta">${item.review.progress} / 2 reviews</span></td><td>${item.currentDelivery ? badge('delivered') : item.currentReport ? '<span class="pp-status pp-status-ready">Report ready</span>' : '<span class="pp-meta">Not delivered</span>'}</td><td>${item.currentDelivery ? `<button type="button" class="pp-text-button" data-bcp-action="preview-report" data-bcp-device="${item.deviceId}">View report</button>` : item.eligible ? `<button type="button" class="pp-button ${item.currentReport ? 'pp-button-primary' : 'pp-button-secondary'}" data-bcp-action="${item.currentReport ? 'deliver' : 'create-report'}" data-bcp-device="${item.deviceId}" ${item.authority ? '' : 'disabled'}>${item.currentReport ? 'Deliver phone' : 'Create report'}</button>` : `<button type="button" class="pp-text-button" data-bcp-open="${item.deviceId}">Open phone</button>`}</td></tr>`).join('')}</tbody></table></div>
      ${!batch.members[0].authority ? '<p class="bcp-authority-note">Delivery actions require the Senior reviewer role.</p>' : ''}</section>
      <section class="pp-section bcp-pending-members" ${ref('pending-members', 'Pending batch members')}><div class="pp-section-heading"><h2>Pending phones</h2></div>${batch.members.filter((item) => !item.currentDelivery).map((item) => `<div><button type="button" class="pp-record-link" data-bcp-open="${item.deviceId}"><strong>${item.deviceId}</strong></button><p>${item.eligible ? item.currentReport ? 'Approved report is ready. This phone can be delivered' : 'Human approval is recorded. Create its report to deliver' : STATUS[item.reviewStatus]}.</p></div>`).join('') || '<p class="pp-review-copy">All phones in this batch have been delivered.</p>'}</section></div>`;
  }
  function render({ focusSelector } = {}) {
    if (destroyed) return;
    const scroll = canvas()?.scrollTop || 0;
    root.classList.toggle('pp-is-selecting', selecting);
    root.innerHTML = `${toolbar()}${selecting ? '<div class="pp-selection-hint" role="status">Choose an element to discuss in conversation. Press Esc to cancel.</div>' : ''}<div class="pp-business-shell"><header class="pp-business-header"><div class="pp-business-brand"><svg class="pp-brand-symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 8 5v8l-8 5-8-5V8l8-5Z"/><path d="m8 12 3 3 5-6"/></svg><span>Galaxy Inspection</span></div><span class="pp-business-user">${esc(actor().name)}</span></header>
      <nav class="cp-business-nav" aria-label="Galaxy Inspection navigation"><button type="button" data-bcp-action="devices" ${page === 'devices' ? 'aria-current="page"' : ''}>Devices</button><button type="button" data-bcp-action="batches" ${page === 'batches' ? 'aria-current="page"' : ''}>Batches</button>${actor().roles.includes('Senior Administrator') ? `<button type="button" data-bcp-action="adjudication" ${page === 'adjudication' ? 'aria-current="page"' : ''}>Adjudication</button>` : ''}</nav>
      ${notice ? `<div class="pp-notice pp-notice-${noticeType}" role="status"><span>${esc(notice)}</span><button type="button" class="pp-notice-close" data-bcp-action="dismiss" aria-label="Dismiss notice">${icon('close')}</button></div>` : ''}<div class="pp-business-content">${page === 'batches' ? batchDetail() : page === 'adjudication' ? adjudicationPage() : selectedId ? deviceDetail(selectedId) : deviceList()}</div></div><dialog class="pp-image-dialog bcp-dialog" aria-labelledby="bcp-dialog-title"><div class="pp-dialog-heading"><h2 id="bcp-dialog-title"></h2><button type="button" class="pp-button pp-button-quiet" data-bcp-action="close-dialog" aria-label="Close preview">${icon('close')}</button></div><div data-bcp-dialog-content></div></dialog>`;
    if (selecting) root.querySelectorAll('[data-bcp-ref]').forEach((element) => { if (!element.matches('button, input, select, textarea, a')) element.tabIndex = 0; });
    if (canvas()) canvas().scrollTop = scroll;
    if (focusSelector) focus(focusSelector);
  }
  function clearTransient() { notice = ''; selecting = false; formError = ''; }
  function reset() {
    state = createBatchState(); account = startingAccount; scenario = 'ready'; selectedId = 'GAL-001';
    page = 'devices'; query = ''; filter = 'all'; drafts.clear(); adjudicationDrafts.clear(); clearTransient(); render({ focusSelector: '[data-bcp-account]' });
    if (canvas()) canvas().scrollTop = 0;
  }
  function applyResult(result, message, target) {
    if (result.ok) { state = result.state; notice = message; noticeType = 'info'; }
    else { notice = result.error.message; noticeType = 'error'; }
    render();
    if (target) localReveal(root.querySelector(target));
  }
  function showDialog(title, html, button) {
    const dialog = root.querySelector('.bcp-dialog');
    root.querySelector('#bcp-dialog-title').textContent = title;
    root.querySelector('[data-bcp-dialog-content]').innerHTML = html;
    dialogReturn = button;
    dialog.showModal();
  }
  function previewReport(deviceId, button) {
    const view = viewFor(deviceId);
    const report = getReportPreview(state, view?.latestReport?.id, account);
    if (!report) return;
    const snapshot = report.snapshot;
    const review = snapshot.review;
    const supplied = snapshot.suppliedContext;
    const name = (id) => esc(review.accounts[id]?.name || id);
    showDialog(`${deviceId} · appearance report`, `<article class="bcp-report-preview">
      <div class="bcp-report-heading"><strong>${esc(report.id)}</strong>${badge(report.isCurrent ? 'approved' : 'assessment-needed')}</div>
      ${!report.isCurrent ? '<p class="cp-basis-warning">Retained earlier report. It cannot authorize current delivery.</p>' : ''}
      <dl class="pp-input-details"><div><dt>Device</dt><dd>${deviceId} · ${esc(snapshot.model)} · ${esc(snapshot.storage)}</dd></div><div><dt>Batch</dt><dd>${report.batchId}</dd></div><div><dt>Appearance summary</dt><dd>${esc(snapshot.appearanceSummary || 'Restricted until current reviews complete')}</dd></div><div><dt>Final approval</dt><dd>${name(review.finalApproval.by)} · Senior reviewer</dd></div><div><dt>Independent reviews</dt><dd>${report.opinionsRestricted ? 'Peer opinions hidden until both current reviews are submitted' : review.reviews.filter((record) => record.basis === review.finalApproval.basis).map((record) => name(record.by)).join(' · ')}</dd></div><div><dt>Prepared by</dt><dd>${name(report.by)}</dd></div></dl>
      <div class="pp-section-heading"><h2>Approved appearance findings</h2></div>
      ${snapshot.resolvedComponents ? `<dl class="pp-findings">${snapshot.resolvedComponents.map((component) => `<div><dt>${component.area}</dt><dd>${esc(component.finding)}</dd></div>`).join('')}</dl>` : '<p class="pp-review-copy">Submitted opinions and their combined findings remain restricted on the current basis.</p>'}
      <details class="pp-upstream-details"><summary>Supplied hardware and functional context</summary><dl class="pp-input-details"><div><dt>Chip</dt><dd>${esc(supplied.chip)}</dd></div><div><dt>CPU</dt><dd>${esc(supplied.cpu)}</dd></div><div><dt>GPU</dt><dd>${esc(supplied.gpu)}</dd></div><div><dt>Origin</dt><dd>${esc(supplied.origin)}</dd></div></dl><dl class="pp-test-results">${supplied.functionalObservations.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl><p class="pp-meta">Supplied values captured when this immutable report was created. They are separate from appearance findings.</p></details>
      <details class="pp-upstream-details"><summary>Report record</summary><dl class="pp-input-details"><div><dt>Upstream record</dt><dd>${esc(review.upstreamRecordId)} · ${esc(review.upstreamRevision)}</dd></div><div><dt>Acquisition session</dt><dd>${esc(review.acquisitionSessionId)}</dd></div><div><dt>Evidence revision</dt><dd>${review.evidenceRevision}</dd></div><div><dt>Assessment revision</dt><dd>${review.assessmentRevision}</dd></div><div><dt>Standard</dt><dd>ecoATM · ${esc(review.standardHash)}</dd></div><div><dt>Review links</dt><dd>${report.opinionsRestricted ? 'Restricted' : review.finalApproval.reviewIds.map(esc).join(' · ')}</dd></div><div><dt>Adjudication</dt><dd>${report.opinionsRestricted ? 'Restricted' : esc(review.finalApproval.adjudicationId || 'Not required')}</dd></div></dl><p class="pp-meta">Immutable snapshot of the evidence, assessment, opinions and explicit human approval used for this report.</p></details></article>`, button);
  }
  function openReopenForm(deviceId, button) {
    const basis = reportBasis(state, deviceId);
    if (!reopenDraft || reopenDraft.deviceId !== deviceId || reopenDraft.basis !== basis) reopenDraft = { deviceId, basis, reason: '' };
    showDialog('Reopen review', `<form class="bcp-reopen-form" data-bcp-reopen-form novalidate><p>Reopening suspends the current approval and delivery eligibility. Earlier records stay in history.</p><label class="pp-review-field">Reason<textarea data-bcp-reopen-reason maxlength="600" rows="3" required>${esc(reopenDraft.reason)}</textarea></label><p class="pp-review-error" data-bcp-reopen-error role="alert" hidden></p><div class="pp-form-actions"><button type="submit" class="pp-button pp-button-primary">Reopen review</button></div></form>`, button);
    root.querySelector('[data-bcp-reopen-reason]')?.focus();
  }
  function selectReference(event) {
    if (!selecting || event.target.closest('.pp-host-toolbar, .pp-selection-hint')) return false;
    event.preventDefault(); event.stopImmediatePropagation();
    const target = event.target.closest('[data-bcp-ref]');
    if (!target || !root.contains(target)) return true;
    const reference = { story: 'S3', pageId: target.closest('[data-bcp-page]')?.dataset.bcpPage || `galaxy-device-detail:${selectedId || 'GAL-001'}`,
      elementId: target.dataset.bcpRef, label: target.dataset.bcpLabel, kind: target.dataset.bcpKind };
    selecting = false; render({ focusSelector: '[data-bcp-action="select"]' });
    if (typeof onReference === 'function') onReference(reference);
    return true;
  }
  root.addEventListener('click', (event) => {
    if (selectReference(event)) return;
    const button = event.target.closest('button');
    if (!button || !root.contains(button)) return;
    if (button.dataset.bcpOpen) { selectedId = button.dataset.bcpOpen; page = 'devices'; clearTransient(); render(); if (canvas()) canvas().scrollTop = 0; return; }
    if (button.dataset.bcpPreview) {
      const key = button.dataset.bcpPreview;
      if (!selectedId || !state.devices[selectedId].review.evidence[key]) return;
      showDialog(`${selectedId} · ${VIEWS[key]} view`, `<div class="pp-dialog-illustration">${illustration(key)}</div><p class="pp-dialog-caption">Illustrative sample view. This is not a photograph of an inspected phone. Evidence author: Inspector.</p>`, button); return;
    }
    const action = button.dataset.bcpAction;
    const deviceId = button.dataset.bcpDevice || selectedId;
    if (action === 'reset') { reset(); return; }
    if (action === 'select') { selecting = !selecting; render({ focusSelector: '[data-bcp-action="select"]' }); return; }
    if (action === 'close-dialog') { root.querySelector('.bcp-dialog').close(); return; }
    if (action === 'devices') { page = 'devices'; selectedId = null; clearTransient(); render(); if (canvas()) canvas().scrollTop = 0; return; }
    if (action === 'device') { page = 'devices'; clearTransient(); render(); localReveal(root.querySelector('[data-bcp-ref="review"]')); return; }
    if (action === 'adjudication') { page = 'adjudication'; selectedId = button.dataset.bcpDevice || Object.keys(state.devices).find((id) => viewFor(id).review.canAdjudicate) || 'GAL-002'; clearTransient(); render(); if (canvas()) canvas().scrollTop = 0; return; }
    if (action === 'batches') { page = 'batches'; selectedId = null; clearTransient(); render(); if (canvas()) canvas().scrollTop = 0; return; }
    if (action === 'dismiss') { notice = ''; render(); return; }
    if (action === 'preview-report') { previewReport(deviceId, button); return; }
    if (action === 'reopen-review') { openReopenForm(deviceId, button); return; }
    if (action === 'create-report') { applyResult(createDeviceReport(state, deviceId, account, { basis: reportBasis(state, deviceId) }), 'Approved report created for this phone’s current source basis.', page === 'devices' ? '[data-bcp-ref="delivery"]' : null); return; }
    if (action === 'deliver') { const own = viewFor(deviceId); applyResult(deliverDevice(state, deviceId, account, { basis: reportBasis(state, deviceId), reportId: own.currentReport?.id }), 'Phone delivered. Unresolved batch members remain pending.', page === 'devices' ? '[data-bcp-ref="delivery"]' : null); return; }
    if (action === 'approve') { applyResult(approveDeviceAppearance(state, deviceId, account), 'Human final approval recorded. Create the approved report when ready.', '[data-bcp-ref="final-review"]'); return; }
    if (action === 'replace-evidence' && deviceId) { applyResult(replaceDeviceEvidence(state, deviceId, 'back', true), 'Sample back evidence replaced for this phone. Earlier records are retained.', '[data-bcp-ref="evidence-change"]'); return; }
    if (action === 'prepare-carry') {
      const source = state.basisHistory.findLast((record) => record.deviceId === deviceId && record.review.assessmentValid);
      applyResult(prepareCarryForwardProof(state, deviceId, { fromBasis: source?.basis }), 'Unchanged component evidence validated. Each original reviewer chooses which of their opinions to carry.', '[data-bcp-ref="evidence-change"]'); return;
    }
    if (action === 'carry-opinions') {
      const proof = state.carryProofs.findLast((record) => record.deviceId === deviceId && record.toBasis === viewFor(deviceId).reviewBasis);
      applyResult(carryForwardOpinions(state, deviceId, account, { proofId: proof?.id, componentIds: proof?.unchangedComponentIds }), 'Your unchanged component opinions are explicitly linked. Current complete review and final approval remain required.', '[data-bcp-ref="evidence-change"]');
    }
  }, { capture: true, signal: abort.signal });
  root.addEventListener('pointerdown', (event) => { if (selecting && !event.target.closest('.pp-host-toolbar, .pp-selection-hint')) event.preventDefault(); }, { capture: true, signal: abort.signal });
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && selecting) { event.preventDefault(); selecting = false; render({ focusSelector: '[data-bcp-action="select"]' }); }
    else if (selecting && !event.target.closest('.pp-host-toolbar') && event.key !== 'Tab') { event.preventDefault(); if (['Enter', ' '].includes(event.key)) selectReference(event); }
  }, { capture: true, signal: abort.signal });
  doc.addEventListener('keydown', (event) => { if (event.key === 'Escape' && selecting) { event.preventDefault(); selecting = false; render({ focusSelector: '[data-bcp-action="select"]' }); } }, { signal: abort.signal });
  root.addEventListener('input', (event) => {
    if (selecting) return;
    const input = event.target;
    if (input.matches('[data-bcp-search]')) {
      const position = input.selectionStart; query = input.value;
      render({ focusSelector: '[data-bcp-search]' }); root.querySelector('[data-bcp-search]')?.setSelectionRange?.(position, position);
    } else if (input.matches('[data-bcp-rationale]')) draft(input.dataset.bcpRationale === 'adjudication').rationale = input.value;
    else if (input.matches('[data-bcp-reopen-reason]') && reopenDraft) reopenDraft.reason = input.value;
    else if (input.matches('[data-bcp-review-outcome]')) draft().appearanceOutcome = input.value;
    else if (input.matches('[data-bcp-revision]')) draft(input.dataset.bcpFormType === 'adjudication').decisions[input.dataset.bcpRevision] = { decision: 'revise', finding: input.value };
  }, { signal: abort.signal });
  root.addEventListener('change', (event) => {
    const input = event.target;
    if (selecting && !input.closest('.pp-host-toolbar')) { event.preventDefault(); render(); return; }
    if (input.matches('[data-bcp-account]') && Object.hasOwn(REVIEW_ACCOUNTS, input.value)) { account = input.value; clearTransient(); render({ focusSelector: '[data-bcp-account]' }); }
    else if (input.matches('[data-bcp-scenario]') && Object.hasOwn(SCENARIOS, input.value)) { scenario = input.value; state = createBatchState(scenario); if (scenario === 'denied-role') account = 'admin-a'; selectedId = 'GAL-001'; page = 'devices'; drafts.clear(); adjudicationDrafts.clear(); clearTransient(); render({ focusSelector: '[data-bcp-scenario]' }); if (canvas()) canvas().scrollTop = 0; }
    else if (input.matches('[data-bcp-filter]')) { filter = input.value; render({ focusSelector: '[data-bcp-filter]' }); }
    else if (input.matches('[data-bcp-decision]')) { const own = draft(input.dataset.bcpFormType === 'adjudication'); const id = input.dataset.bcpDecision; own.decisions[id] = { ...own.decisions[id], decision: input.value }; render({ focusSelector: input.value === 'revise' ? `[data-bcp-revision="${id}"]` : `[data-bcp-decision="${id}"]` }); }
    else if (input.matches('[data-bcp-evidence-reference]')) { const own = draft(true); const key = input.dataset.bcpEvidenceReference; own.evidence = input.checked ? [...new Set([...own.evidence, key])] : own.evidence.filter((item) => item !== key); }
  }, { signal: abort.signal });
  root.addEventListener('submit', (event) => {
    if (event.target.matches('[data-bcp-reopen-form]')) {
      event.preventDefault();
      if (selecting || !reopenDraft) return;
      const result = reopenDeviceReview(state, reopenDraft.deviceId, account, reopenDraft);
      if (!result.ok) {
        const error = root.querySelector('[data-bcp-reopen-error]');
        error.textContent = result.error.message; error.hidden = false; error.tabIndex = -1; error.focus();
        return;
      }
      reopenDraft = null;
      applyResult(result, 'Review reopened. Correct the evidence before reassessment and new human approval.', '[data-bcp-ref="photo-evidence"]');
      const evidence = root.querySelector('[data-bcp-ref="photo-evidence"]');
      if (evidence) { evidence.tabIndex = -1; evidence.focus({ preventScroll: true }); }
      return;
    }
    const adjudicating = event.target.matches('[data-bcp-adjudication-form]');
    if (!adjudicating && !event.target.matches('[data-bcp-review-form]')) return;
    event.preventDefault(); if (selecting) return;
    const payload = structuredClone(draft(adjudicating));
    if (!adjudicating) for (const component of state.devices[selectedId].review.components) if (!component.views.every((key) => state.devices[selectedId].review.evidence[key])) payload.decisions[component.id] = { decision: 'unknown' };
    const result = adjudicating ? adjudicateDeviceAppearance(state, selectedId, account, payload) : submitDeviceReview(state, selectedId, account, payload);
    if (!result.ok) { formError = result.error.message; render({ focusSelector: '[data-bcp-form-error]' }); const error = root.querySelector('[data-bcp-form-error]'); if (error) { error.tabIndex = -1; error.focus({ preventScroll: true }); localReveal(error); } return; }
    state = result.state; formError = ''; noticeType = 'info'; notice = adjudicating ? 'Senior adjudication recorded. Human final approval remains a separate decision.' : 'Independent review submitted.';
    render(); localReveal(root.querySelector(adjudicating ? '.cp-worklist-empty' : '[data-bcp-ref="review"]'));
  }, { signal: abort.signal });
  root.addEventListener('close', (event) => { if (event.target.matches('.bcp-dialog') && dialogReturn?.isConnected) dialogReturn.focus({ preventScroll: true }); }, { capture: true, signal: abort.signal });

  function locate(reference) {
    if (destroyed || !reference || typeof reference.pageId !== 'string' || typeof reference.elementId !== 'string' || reference.story && reference.story !== 'S3') return false;
    const id = reference.pageId.startsWith('galaxy-device-detail:') ? reference.pageId.slice('galaxy-device-detail:'.length) : null;
    if (reference.pageId === 'galaxy-devices') { page = 'devices'; selectedId = null; }
    else if (reference.pageId === `galaxy-batch-detail:${state.batchId}`) { page = 'batches'; selectedId = null; }
    else if (reference.pageId.startsWith('galaxy-adjudication:') && Object.hasOwn(state.devices, reference.pageId.slice('galaxy-adjudication:'.length))) { page = 'adjudication'; selectedId = reference.pageId.slice('galaxy-adjudication:'.length); }
    else if (id && Object.hasOwn(state.devices, id)) { page = 'devices'; selectedId = id; }
    else return false;
    selecting = false; render();
    const target = [...root.querySelectorAll('[data-bcp-ref]')].find((element) => element.dataset.bcpRef === reference.elementId);
    if (!target) return false;
    target.classList.add('pp-is-located'); localReveal(target);
    if (locateTimer) win.clearTimeout(locateTimer);
    locateTimer = win.setTimeout(() => target.classList.remove('pp-is-located'), 2400);
    return true;
  }
  render();
  return { locate, reset, destroy() {
    if (destroyed) return;
    destroyed = true; abort.abort(); if (locateTimer) win.clearTimeout(locateTimer);
    root.querySelector('.bcp-dialog')?.close(); root.replaceChildren();
    root.classList.remove('pp-root', 'cp-root', 'bcp-root', 'pp-is-selecting');
  } };
}
