import {
  REVIEW_ACCOUNTS, createReviewState, reviewBasis, getReviewView,
  submitReview, submitAdjudication, approveAppearance,
} from './candidate-review-model.js';

const VIEWS = { front: 'Front', back: 'Back', edges: 'Edges', litScreen: 'Lit screen' };
const PAGE_ID = 'galaxy-device-detail:GAL-001';
const SCENARIOS = {
  'one-review': '1 review', agreement: 'Agreement', disagreement: 'Disagreement',
  'missing-evidence': 'Missing evidence', 'changed-basis': 'Changed evidence basis',
  approved: 'Approved',
};
const STATUS = {
  'awaiting-second-review': 'Awaiting second review', 'awaiting-evidence': 'Awaiting evidence',
  'assessment-needed': 'Assessment needed', 'awaiting-adjudication': 'Awaiting senior adjudication',
  'awaiting-final-approval': 'Awaiting final approval', approved: 'Approved',
};
const glyphs = {
  arrow: '<path d="m9 5 7 7-7 7"/>', back: '<path d="m14 5-7 7 7 7M7 12h13"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  select: '<path d="m4 3 6 18 3-8 8-3L4 3Z"/>', reset: '<path d="M4 9a8 8 0 1 1 .3 6M4 3v6h6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>', check: '<path d="m5 12 4 4L19 6"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m4 17 5-5 4 4 3-3 5 5"/>',
};
const icon = (name) => `<svg class="pp-icon" viewBox="0 0 24 24" aria-hidden="true">${glyphs[name] || glyphs.image}</svg>`;
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ref = (id, label, kind = 'section') => `data-cp-ref="${id}" data-pp-ref="${id}" data-cp-label="${esc(label)}" data-cp-kind="${kind}"`;
const choiceLabel = (decision) => ({ accept: 'Accept proposal', revise: 'Revised finding', unknown: 'Unknown · further evidence required', unresolved: 'Awaiting senior adjudication' })[decision] || 'Not submitted';

// Same fixed synthetic device/context/evidence facts as the accepted S1 preview.
const DEVICES = [
  { id: 'GAL-001', model: 'iPhone 13', storage: '128 GB', sourceDeviceId: 'MOCK-IPH-001' },
  { id: 'GAL-002', model: 'iPhone 13', storage: '256 GB', sourceDeviceId: 'MOCK-IPH-002' },
  { id: 'GAL-003', model: 'iPhone 13', storage: '128 GB', sourceDeviceId: 'MOCK-IPH-003' },
];
const TESTS = [['Charger connected', 'Yes'], ['Vibration', 'Present'], ['Sound', 'Absent'], ['Lights', 'Not provided'], ['Display illuminates', 'Yes'], ['Computer detected', 'Yes'], ['Powers on', 'Yes']];

function illustration(view) {
  const phone = view === 'edges'
    ? '<rect x="53" y="14" width="14" height="112" rx="7"/><path d="M55 41h-3v18h3m12-9h3v24h-3"/>'
    : `<rect x="27" y="10" width="66" height="122" rx="12"/>${view === 'front' || view === 'litScreen'
      ? `<path d="M48 15h24M34 26h52v91H34Z"/>${view === 'litScreen' ? '<path d="M40 39h40M40 51h40M40 63h40M40 75h40M40 87h40M40 99h40"/>' : '<path d="m41 103 32-34 13 15"/>'}`
      : '<rect x="34" y="18" width="27" height="30" rx="8"/><circle cx="42" cy="26" r="5"/><circle cx="53" cy="39" r="5"/><path d="m63 83 10-7m-4 15 7-5"/>'}`;
  return `<svg class="pp-phone-illustration" viewBox="0 0 120 142" aria-hidden="true">${phone}</svg>`;
}

/** Authored, synthetic S2 interaction sample. All mutations are local and resettable. */
export function initCandidatePrototype(root, { onReference, initialAccount = 'admin-a', initialScenario = 'one-review' } = {}) {
  if (!root || typeof root.replaceChildren !== 'function') throw new TypeError('A prototype root element is required.');
  const doc = root.ownerDocument;
  const win = doc.defaultView;
  const abort = new win.AbortController();
  const startingScenario = Object.hasOwn(SCENARIOS, initialScenario) ? initialScenario : 'one-review';
  let state = createReviewState(startingScenario);
  let account = Object.hasOwn(REVIEW_ACCOUNTS, initialAccount) ? initialAccount : 'admin-a';
  let scenario = startingScenario;
  let selectedId = 'GAL-001';
  let page = 'devices';
  let query = '';
  let filter = 'all';
  let selecting = false;
  let destroyed = false;
  let locateTimer;
  let notice = '';
  let noticeType = 'info';
  let formError = '';
  const drafts = new Map();
  let adjudicationDraft = { decisions: {}, rationale: '', evidence: [] };
  let dialogReturn = null;
  const initial = account;
  root.classList.add('pp-root', 'cp-root');

  function actor() { return state.accounts[account]; }
  function projection() { return getReviewView(state, account); }
  function hasRole(role) { return actor().roles.includes(role); }
  function canOpenAdjudication() {
    return hasRole('Senior Administrator') && account !== state.evidenceAuthorId && !state.reviews.some((record) => record.basis === reviewBasis(state) && record.by === account);
  }
  function evidenceFor(device) {
    return device.id === 'GAL-001' ? state.evidence : Object.fromEntries(Object.keys(VIEWS).map((key) => [key, device.id === 'GAL-002' && key === 'front']));
  }
  function draft() {
    const key = `${account}:${reviewBasis(state)}`;
    if (!drafts.has(key)) drafts.set(key, { basis: reviewBasis(state), decisions: {}, rationale: '', appearanceOutcome: '' });
    return drafts.get(key);
  }
  function canvas() { return root.closest('.canvas-content') || root.querySelector('.pp-business-content'); }
  function localReveal(target) {
    const container = canvas();
    if (!target || !container) return;
    const targetRect = target.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    container.scrollTop += targetRect.top - containerRect.top - 24;
  }
  function focus(selector) { root.querySelector(selector)?.focus({ preventScroll: true }); }
  function statusBadge(status) {
    const style = status === 'approved' ? 'approved' : status === 'awaiting-final-approval' ? 'ready' : ['awaiting-evidence', 'assessment-needed', 'awaiting-adjudication'].includes(status) ? 'requested' : 'ready';
    return `<span class="pp-status pp-status-${style}" data-cp-status>${STATUS[status] || 'Photos needed'}</span>`;
  }

  function toolbar() {
    return `<div class="pp-host-toolbar cp-host-toolbar" aria-label="Prototype tools">
      <label class="pp-role-label">Account <select class="pp-select" data-cp-account aria-label="Sample account">${Object.values(REVIEW_ACCOUNTS).map((item) => `<option value="${item.id}" ${item.id === account ? 'selected' : ''}>${item.name}${item.id === 'senior-c' ? ' · final reviewer' : ''}</option>`).join('')}</select></label>
      <label class="pp-role-label">Scenario <select class="pp-select" data-cp-scenario aria-label="Local sample scenario">${Object.entries(SCENARIOS).map(([id, label]) => `<option value="${id}" ${scenario === id ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
      <div class="pp-host-actions"><button type="button" class="pp-button pp-button-quiet" data-cp-action="reset">${icon('reset')}Reset</button><button type="button" class="pp-button ${selecting ? 'pp-button-selected' : 'pp-button-quiet'}" data-cp-action="select" aria-pressed="${selecting}">${icon('select')}${selecting ? 'Cancel selection' : 'Select element'}</button></div>
      <div class="cp-sample-caption"><span title="Synthetic local sample. No connected login, service or image analysis.">Sample data</span><span data-cp-account-roles>${esc(actor().roles.join(' + '))} · ${esc(account)}</span></div>
    </div>`;
  }

  function deviceList() {
    const view = projection();
    const matches = DEVICES.filter((device) => `${device.id} ${device.model}`.toLowerCase().includes(query.toLowerCase()) &&
      (filter === 'all' || (filter === 'pending' ? device.id !== 'GAL-001' || view.status !== 'approved' : filter === 'approved' ? device.id === 'GAL-001' && view.status === 'approved' : device.id === 'GAL-001' && view.status === 'awaiting-adjudication')));
    return `<div class="pp-list-page" data-cp-page="galaxy-devices"><div class="pp-page-heading" ${ref('device-list-heading', 'Devices heading')}><div><h1>Devices</h1><p>Appearance inspection</p></div><span class="pp-record-count">3 devices</span></div>
      <div class="pp-list-tools"><label class="pp-search">${icon('search')}<span class="pp-sr-only">Search devices</span><input type="search" data-cp-search value="${esc(query)}" placeholder="Search devices" autocomplete="off"></label><select class="pp-select" data-cp-filter aria-label="Device status">${[['all', 'All statuses'], ['pending', 'Pending'], ['adjudication', 'Awaiting adjudication'], ['approved', 'Approved']].map(([value, text]) => `<option value="${value}" ${filter === value ? 'selected' : ''}>${text}</option>`).join('')}</select></div>
      <div class="pp-table-wrap" ${ref('device-list', 'Device list', 'record-list')}><table class="pp-device-table"><thead><tr><th scope="col">Device</th><th scope="col">Reviews</th><th scope="col">Status</th><th scope="col"><span class="pp-sr-only">Open</span></th></tr></thead><tbody>${matches.map((device) => `<tr><th scope="row"><button type="button" class="pp-record-link" data-cp-open="${device.id}"><strong>${device.id}</strong><span>${device.model} · ${device.storage}</span></button></th><td class="pp-photo-count">${device.id === 'GAL-001' ? `${view.progress} / 2` : '0 / 2'}</td><td>${device.id === 'GAL-001' ? statusBadge(view.status) : '<span class="pp-status pp-status-incomplete">Photos needed</span>'}</td><td><button type="button" class="pp-open-button" data-cp-open="${device.id}" aria-label="Open ${device.id}">${icon('arrow')}</button></td></tr>`).join('') || '<tr><td colspan="4" class="pp-no-results">No devices match these filters.</td></tr>'}</tbody></table></div></div>`;
  }

  function suppliedContext(device) {
    return `<section class="pp-section" ${ref('supplied-context', 'Supplied hardware and functional results')}><div class="pp-section-heading"><h2>Supplied context</h2><span class="pp-meta">Read-only</span></div>
      <dl class="pp-context-grid"><div><dt>Model</dt><dd>${device.model}</dd></div><div><dt>Storage</dt><dd>${device.storage}</dd></div><div><dt>Source device</dt><dd>${device.sourceDeviceId}</dd></div><div><dt>Upstream revision</dt><dd>u1</dd></div></dl>
      <details class="pp-upstream-details"><summary>Functional observations <span>Simulated upstream input</span></summary><dl class="pp-test-results">${TESTS.map(([test, result]) => `<div><dt>${test}</dt><dd class="${result === 'Not provided' ? 'pp-text-muted' : ''}">${result}</dd></div>`).join('')}</dl><p class="pp-meta">Observations are supplied values, not an ecoATM pass or an appearance judgment.</p></details>
      <details class="pp-upstream-details"><summary>Input details</summary><dl class="pp-input-details"><div><dt>Record</dt><dd>UPSTREAM-${device.sourceDeviceId}</dd></div><div><dt>Session</dt><dd>SESSION-${device.sourceDeviceId}</dd></div><div><dt>Origin</dt><dd>Authored synthetic normalized feed · upstream v2</dd></div><div><dt>Acquisition time</dt><dd>Not provided</dd></div><div><dt>iOS version</dt><dd>Not provided</dd></div><div><dt>Chip</dt><dd>A15 Bionic</dd></div><div><dt>CPU</dt><dd>6-core CPU (2 performance and 4 efficiency cores)</dd></div><div><dt>GPU</dt><dd>4-core GPU</dd></div></dl><p class="pp-meta">CPU, GPU and chip are published iPhone 13 model specifications, not unit measurements. Storage and functional observations are simulated. No Phonecheck export or physical acquisition is claimed.</p></details></section>`;
  }

  function evidenceSection(device) {
    const evidence = evidenceFor(device);
    const requests = device.id === 'GAL-001' ? projection().evidenceRequests : [];
    return `<section class="pp-section" ${ref('photo-evidence', 'Appearance photo evidence')}><div class="pp-section-heading"><h2>Photo evidence</h2><span class="pp-meta">${Object.values(evidence).filter(Boolean).length} of 4 views · author Inspector</span></div>
      <div class="pp-evidence-grid">${Object.entries(VIEWS).map(([key, label]) => `<article class="pp-evidence-item" ${ref(`evidence-${key}`, `${label} photo evidence`, 'evidence')}><button type="button" class="pp-evidence-preview ${evidence[key] ? '' : 'pp-evidence-missing'}" data-cp-preview="${key}" ${evidence[key] ? '' : 'disabled'} aria-label="${evidence[key] ? 'View' : 'Missing'} ${label.toLowerCase()} evidence">${evidence[key] ? illustration(key) : `${icon('image')}<span>Not supplied</span>`}</button><div class="pp-evidence-caption"><strong>${label}</strong><span>${evidence[key] ? 'Illustrative view' : 'Photo needed'}</span></div></article>`).join('')}</div>
      ${requests.length ? `<div class="pp-request-record"><strong>Evidence requested</strong><p>${requests.map((key) => `${VIEWS[key]} view`).join(' · ')}. A supported result remains unknown until evidence and assessment are sufficient.</p></div>` : ''}</section>`;
  }

  function assessmentSection(device) {
    if (device.id !== 'GAL-001') return '<section class="pp-section"><div class="pp-section-heading"><h2>Appearance assessment</h2></div><p class="pp-review-copy">Appearance remains unknown until the required views and an assessment are available.</p></section>';
    return `<section class="pp-section" ${ref('appearance-candidate', 'Appearance findings and proposed outcome')}><div class="pp-section-heading"><h2>Appearance assessment</h2><span class="pp-meta">Authored sample findings</span></div>
      <dl class="pp-findings">${state.components.map((component) => `<div><dt>${component.area}</dt><dd class="${component.views.every((key) => state.evidence[key]) && state.assessmentValid ? '' : 'pp-unknown-finding'}">${component.views.every((key) => state.evidence[key]) && state.assessmentValid ? component.finding : 'Unknown · current evidence and assessment needed'}</dd></div>`).join('')}</dl>
      ${Object.values(state.evidence).every(Boolean) && state.assessmentValid ? '<div class="pp-proposed-outcome"><span>Proposed outcome</span><strong>Minor cosmetic wear</strong></div>' : '<p class="pp-assessment-note">A complete current evidence basis and supported assessment are required before final approval.</p>'}</section>`;
  }

  function decisionRows(components, values, formType, enabled) {
    return `<div class="pp-area-review-list">${components.map((component) => {
      const value = values[component.id] || {};
      const evidencePresent = component.views.every((key) => state.evidence[key]);
      const choice = evidencePresent ? value.decision || '' : 'unknown';
      return `<div class="pp-area-review-row"><label for="cp-${formType}-${component.id}">${component.area}<span>${evidencePresent ? component.finding : 'Unknown · evidence needed'}</span></label><select class="pp-select" id="cp-${formType}-${component.id}" data-cp-decision="${component.id}" data-cp-form-type="${formType}" ${enabled && evidencePresent ? '' : 'disabled'}><option value="">Choose decision</option><option value="accept" ${choice === 'accept' ? 'selected' : ''}>Accept proposal</option><option value="revise" ${choice === 'revise' ? 'selected' : ''}>Revise finding</option><option value="unknown" ${choice === 'unknown' ? 'selected' : ''}>Unknown · request evidence</option></select>${choice === 'revise' ? `<label class="pp-revision-field">Supported revised finding<input type="text" data-cp-revision="${component.id}" data-cp-form-type="${formType}" maxlength="240" value="${esc(value.finding || '')}" ${enabled ? '' : 'disabled'} required></label>` : ''}</div>`;
    }).join('')}</div>`;
  }

  function recordDetails(record) {
    return `<dl class="pp-saved-review-areas">${state.components.filter(({ id }) => record.decisions[id]).map((component) => `<div><dt>${component.area}</dt><dd>${choiceLabel(record.decisions[component.id].decision)}${record.decisions[component.id].decision === 'revise' ? ` · ${esc(record.decisions[component.id].finding)}` : ''}</dd></div>`).join('')}</dl><div class="pp-saved-note"><span>Rationale</span><p>${esc(record.rationale)}</p></div>${record.appearanceOutcome ? `<div class="pp-saved-note"><span>Appearance summary</span><p>${esc(record.appearanceOutcome)}</p></div>` : ''}`;
  }

  function reviewForm(view) {
    const own = draft();
    return `<form class="pp-review-form" data-cp-review-form novalidate>${decisionRows(state.components, own.decisions, 'review', view.canReview)}<label class="pp-review-field">Appearance summary<input type="text" data-cp-review-outcome maxlength="160" value="${esc(own.appearanceOutcome)}" ${view.canReview ? '' : 'disabled'} required></label><label class="pp-review-field">Rationale<textarea data-cp-rationale="review" maxlength="600" placeholder="Explain your decisions using the current appearance evidence." ${view.canReview ? '' : 'disabled'} required>${esc(own.rationale)}</textarea></label><p class="pp-review-error" data-cp-form-error role="alert" ${formError ? '' : 'hidden'}>${esc(formError)}</p><div class="pp-form-actions"><button type="submit" class="pp-button pp-button-primary" data-cp-submit-review ${view.canReview ? '' : 'disabled'}>Submit review</button></div></form>`;
  }

  function reviewSection() {
    const view = projection();
    return `<section class="pp-section pp-review-section" ${ref('review', 'Independent reviews', 'review')}><div class="pp-section-heading"><h2>Independent reviews</h2><span class="pp-status pp-status-ready" data-cp-progress>${view.progress} / 2 submitted</span></div>
      <div class="cp-review-progress" aria-label="Independent review progress">${view.reviewerProgress.map((reviewer) => `<div><span>${reviewer.name}</span><strong>${reviewer.submitted ? 'Submitted' : 'Pending'}</strong></div>`).join('')}</div>
      ${view.staleReviewCount ? `<p class="cp-basis-warning">${view.staleReviewCount} previous reviews belong to an older basis and cannot establish current eligibility. The changed evidence needs reassessment.</p>` : ''}
      ${view.progress < 2 ? '<p class="cp-opinion-privacy">Other decisions, rationale and comparison results stay hidden until both Administrators submit on the current basis.</p>' : ''}
      ${view.ownReview ? `<div class="cp-own-review"><div class="pp-saved-review-heading"><strong>Your submitted review</strong><span class="pp-meta">${esc(actor().name)}</span></div>${recordDetails(view.ownReview)}<p class="pp-meta">This account has one submitted review on the current basis.</p></div>` : hasRole('Administrator') ? reviewForm(view) : `<p class="pp-review-copy">Independent review submission requires the Administrator role.${view.progress < 2 ? ' Awaiting two distinct Administrator accounts.' : ''}</p>`}
      ${view.peerReviews ? `<details class="cp-peer-reviews" ${view.status === 'awaiting-adjudication' ? 'open' : ''}><summary>${view.status === 'awaiting-adjudication' ? 'Compare submitted reviews' : 'Submitted reviews'}</summary>${view.peerReviews.map((record) => `<article class="cp-peer-record"><div class="pp-saved-review-heading"><strong>${esc(state.accounts[record.by].name)}</strong><span class="pp-meta">Current basis</span></div>${recordDetails(record)}</article>`).join('')}</details>` : ''}
      ${view.status === 'awaiting-adjudication' ? `<div class="cp-conflict-notice"><strong>Awaiting senior adjudication</strong><p>${view.conflicts ? `${view.conflicts.map(({ area }) => area).join(', ')} requires a grounded decision from a separate Senior Administrator.` : 'A separate Senior Administrator must resolve the submitted review conflict.'}</p>${canOpenAdjudication() ? '<button type="button" class="pp-button pp-button-secondary" data-cp-action="adjudication">Open adjudication</button>' : '<p class="pp-meta">A different eligible senior account is required.</p>'}</div>` : ''}
      ${view.adjudication ? `<details class="cp-peer-reviews"><summary>Senior adjudication recorded</summary><article class="cp-peer-record"><div class="pp-saved-review-heading"><strong>${esc(state.accounts[view.adjudication.by].name)}</strong><span class="pp-meta">Current basis</span></div>${recordDetails(view.adjudication)}<p class="pp-meta">Evidence: ${view.adjudication.evidence.map((key) => VIEWS[key]).join(', ')}</p></article></details>` : ''}
    </section>${finalApprovalSection(view)}`;
  }

  function finalApprovalSection(view) {
    const reason = view.status === 'awaiting-evidence' ? 'Unknown findings require follow-up evidence. Reviews or adjudication cannot replace missing evidence.' : view.status === 'assessment-needed' ? 'The changed evidence needs a current assessment and two new reviews.' : view.status === 'awaiting-second-review' ? 'Both independent reviews must be submitted on the current basis.' : view.status === 'awaiting-adjudication' ? 'Resolve the current disagreement through eligible senior adjudication first.' : 'Current appearance reviews are resolved. A Senior reviewer must explicitly approve the appearance result.';
    return `<section class="pp-section pp-final-review" ${ref('final-review', 'Human final approval', 'review')}><div class="pp-section-heading"><h2>Final approval</h2>${view.finalApproval ? statusBadge('approved') : ''}</div>
      ${view.finalApproval ? `<div class="pp-approved-record">${icon('check')}<div><strong>Human final approval recorded</strong><p>${esc(state.accounts[view.finalApproval.by].name)} · Senior reviewer · current basis</p></div></div>` : `<p class="pp-review-copy">${reason}</p><button type="button" class="pp-button pp-button-primary" data-cp-action="approve" ${view.canFinalApprove ? '' : 'disabled'} ${ref('approve-appearance', 'Approve appearance', 'action')}>${icon('check')}Approve appearance</button>${!hasRole('Senior reviewer') ? '<p class="pp-meta">Final approval requires the Senior reviewer role.</p>' : ''}`}</section>`;
  }

  function deviceDetail(device) {
    return `<div class="pp-detail-page" data-cp-page="galaxy-device-detail:${device.id}"><button type="button" class="pp-back-button" data-cp-action="back">${icon('back')}Devices</button><div class="pp-page-heading" ${ref('device-heading', `Device ${device.id} summary`)}><div><h1>${device.id}</h1><p>${device.model} · ${device.storage}</p></div>${device.id === 'GAL-001' ? statusBadge(projection().status) : '<span class="pp-status pp-status-incomplete">Photos needed</span>'}</div>${suppliedContext(device)}${evidenceSection(device)}${assessmentSection(device)}${device.id === 'GAL-001' ? reviewSection() : '<section class="pp-section"><h2>Independent reviews</h2><p class="pp-review-copy">Complete the appearance evidence and assessment before independent review.</p></section>'}</div>`;
  }

  function adjudicationPage() {
    const view = projection();
    const eligible = canOpenAdjudication();
    return `<div class="pp-detail-page cp-adjudication-page" data-cp-page="galaxy-adjudication"><button type="button" class="pp-back-button" data-cp-action="device">${icon('back')}GAL-001</button><div class="pp-page-heading"><div><h1>Adjudication</h1><p>Independent appearance reviews</p></div></div>
      ${!eligible ? '<p class="cp-basis-warning" role="status">Access denied. Adjudication requires a Senior Administrator account different from both reviewers and the evidence author.</p>' : !view.canAdjudicate ? `<div class="cp-worklist-empty"><h2>No conflicts awaiting adjudication</h2><p>${view.status === 'awaiting-evidence' ? 'GAL-001 needs evidence. A senior decision cannot replace missing evidence.' : view.staleReviewCount ? 'Old review records do not establish a current conflict.' : view.adjudication ? 'The current conflict is resolved. Final approval remains a separate operation.' : 'Conflicts appear after both Administrators submit on the current basis.'}</p>${view.adjudication ? '<button type="button" class="pp-button pp-button-secondary" data-cp-action="device">Review device result</button>' : ''}</div>` : `<section class="pp-section cp-worklist" ${ref('adjudication-worklist', 'Senior adjudication worklist', 'record-list')}><div class="pp-section-heading"><h2>Awaiting your adjudication</h2><span class="pp-meta">1 device</span></div><div class="cp-worklist-row"><div><strong>GAL-001</strong><p>iPhone 13 · 128 GB · ${view.conflicts.map(({ area }) => area).join(', ')}</p></div>${statusBadge('awaiting-adjudication')}</div></section>
      <section class="pp-section" ${ref('adjudication', 'Senior adjudication of GAL-001', 'review')}><div class="pp-section-heading"><h2>GAL-001 · resolve disagreement</h2><span class="pp-meta">Evidence author Inspector</span></div>
      <div class="cp-conflict-comparison">${view.peerReviews.map((record) => `<article><h3>${esc(state.accounts[record.by].name)}</h3><dl class="pp-saved-review-areas">${view.conflicts.map((component) => `<div><dt>${component.area}</dt><dd>${esc(choiceLabel(record.decisions[component.id].decision))}${record.decisions[component.id].decision === 'revise' ? ` · ${esc(record.decisions[component.id].finding)}` : ''}</dd></div>`).join('')}</dl><p>${esc(record.rationale)}</p></article>`).join('')}</div>
      <div class="cp-conflict-evidence">${[...new Set(view.conflicts.flatMap(({ views }) => views))].map((key) => `<button type="button" class="cp-evidence-link" data-cp-preview="${key}">${illustration(key)}<span>${VIEWS[key]} view · current evidence</span></button>`).join('')}</div>
      <form class="pp-review-form" data-cp-adjudication-form novalidate>${decisionRows(view.conflicts, adjudicationDraft.decisions, 'adjudication', true)}<fieldset class="cp-evidence-references"><legend>Evidence used for this decision</legend>${[...new Set(view.conflicts.flatMap(({ views }) => views))].map((key) => `<label><input type="checkbox" data-cp-evidence-reference="${key}" ${adjudicationDraft.evidence.includes(key) ? 'checked' : ''}>${VIEWS[key]} view · current basis</label>`).join('')}</fieldset><label class="pp-review-field">Adjudication rationale<textarea data-cp-rationale="adjudication" maxlength="600" placeholder="Explain how the current evidence supports each conflicting area’s resolution." required>${esc(adjudicationDraft.rationale)}</textarea></label><p class="pp-review-error" data-cp-form-error role="alert" ${formError ? '' : 'hidden'}>${esc(formError)}</p><div class="pp-form-actions"><button type="submit" class="pp-button pp-button-primary" data-cp-submit-adjudication>Submit adjudication</button></div></form></section>`}</div>`;
  }

  function render({ focusSelector } = {}) {
    if (destroyed) return;
    const scroll = canvas()?.scrollTop || 0;
    const device = DEVICES.find(({ id }) => id === selectedId);
    root.classList.toggle('pp-is-selecting', selecting);
    root.innerHTML = `${toolbar()}${selecting ? '<div class="pp-selection-hint" role="status">Choose an element to discuss in conversation. Press Esc to cancel.</div>' : ''}
      <div class="pp-business-shell"><header class="pp-business-header"><div class="pp-business-brand"><svg class="pp-brand-symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 8 5v8l-8 5-8-5V8l8-5Z"/><path d="m8 12 3 3 5-6"/></svg><span>Galaxy Inspection</span></div><span class="pp-business-user">${esc(actor().name)}</span></header>
      ${canOpenAdjudication() ? `<nav class="cp-business-nav" aria-label="Galaxy Inspection navigation"><button type="button" data-cp-action="devices" ${page === 'devices' ? 'aria-current="page"' : ''}>Devices</button><button type="button" data-cp-action="adjudication" ${page === 'adjudication' ? 'aria-current="page"' : ''}>Adjudication${projection().canAdjudicate ? ' · 1' : ''}</button></nav>` : ''}
      ${notice ? `<div class="pp-notice pp-notice-${noticeType}" role="status"><span>${esc(notice)}</span><button type="button" class="pp-notice-close" data-cp-action="dismiss" aria-label="Dismiss notice">${icon('close')}</button></div>` : ''}<div class="pp-business-content">${page === 'adjudication' ? adjudicationPage() : device ? deviceDetail(device) : deviceList()}</div></div>
      <dialog class="pp-image-dialog" aria-labelledby="cp-image-dialog-title"><div class="pp-dialog-heading"><h2 id="cp-image-dialog-title">Photo evidence</h2><button type="button" class="pp-button pp-button-quiet" data-cp-action="close-dialog" aria-label="Close photo evidence">${icon('close')}</button></div><div data-cp-dialog-content></div></dialog>`;
    if (selecting) root.querySelectorAll('[data-cp-ref]').forEach((element) => { if (!element.matches('button, input, select, textarea, a')) element.tabIndex = 0; });
    if (canvas()) canvas().scrollTop = scroll;
    if (focusSelector) focus(focusSelector);
  }

  function clearTransient() { notice = ''; formError = ''; selecting = false; }
  function reset() {
    state = createReviewState(startingScenario); account = initial; scenario = startingScenario; selectedId = 'GAL-001';
    page = 'devices'; query = ''; filter = 'all'; drafts.clear();
    adjudicationDraft = { decisions: {}, rationale: '', evidence: [] };
    clearTransient(); render({ focusSelector: '[data-cp-account]' });
    if (canvas()) canvas().scrollTop = 0;
  }
  function selectReference(event) {
    if (!selecting || event.target.closest('.pp-host-toolbar, .pp-selection-hint')) return false;
    event.preventDefault(); event.stopImmediatePropagation();
    const target = event.target.closest('[data-cp-ref]');
    if (!target || !root.contains(target)) return true;
    const reference = { pageId: target.closest('[data-cp-page]')?.dataset.cpPage || PAGE_ID,
      elementId: target.dataset.cpRef, label: target.dataset.cpLabel, kind: target.dataset.cpKind };
    selecting = false; render({ focusSelector: '[data-cp-action="select"]' });
    if (typeof onReference === 'function') onReference(reference);
    return true;
  }
  function showEvidence(key, button) {
    if (!VIEWS[key]) return;
    const device = DEVICES.find(({ id }) => id === selectedId) || DEVICES[0];
    if (!evidenceFor(device)[key]) return;
    const dialog = root.querySelector('.pp-image-dialog');
    root.querySelector('#cp-image-dialog-title').textContent = `${device.id} · ${VIEWS[key]} view`;
    root.querySelector('[data-cp-dialog-content]').innerHTML = `<div class="pp-dialog-illustration">${illustration(key)}</div><p class="pp-dialog-caption">Illustrative sample view. This is not a photograph of an inspected phone. Evidence author: Inspector.</p>`;
    dialogReturn = button; dialog.showModal();
  }

  root.addEventListener('click', (event) => {
    if (selectReference(event)) return;
    const button = event.target.closest('button');
    if (!button || !root.contains(button)) return;
    if (button.dataset.cpPreview) { showEvidence(button.dataset.cpPreview, button); return; }
    if (button.dataset.cpOpen) { selectedId = button.dataset.cpOpen; page = 'devices'; clearTransient(); render(); if (canvas()) canvas().scrollTop = 0; return; }
    const action = button.dataset.cpAction;
    if (action === 'reset') { reset(); return; }
    if (action === 'select') { selecting = !selecting; render({ focusSelector: '[data-cp-action="select"]' }); return; }
    if (action === 'close-dialog') { root.querySelector('.pp-image-dialog').close(); return; }
    if (action === 'approve') {
      const result = approveAppearance(state, account, { basis: reviewBasis(state) });
      if (result.ok) { state = result.state; notice = 'Human final approval recorded in this local sample.'; noticeType = 'info'; }
      else { notice = result.error.message; noticeType = 'error'; }
      render(); return;
    }
    if (action === 'adjudication') { page = 'adjudication'; selectedId = 'GAL-001'; clearTransient(); render(); if (canvas()) canvas().scrollTop = 0; return; }
    if (action === 'device') { page = 'devices'; selectedId = 'GAL-001'; clearTransient(); render(); localReveal(root.querySelector('[data-cp-ref="review"]')); return; }
    if (action === 'back' || action === 'devices') { selectedId = null; page = 'devices'; clearTransient(); render(); if (canvas()) canvas().scrollTop = 0; return; }
    if (action === 'dismiss') { notice = ''; render(); }
  }, { capture: true, signal: abort.signal });

  root.addEventListener('pointerdown', (event) => {
    if (selecting && !event.target.closest('.pp-host-toolbar, .pp-selection-hint')) event.preventDefault();
  }, { capture: true, signal: abort.signal });
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && selecting) { event.preventDefault(); selecting = false; render({ focusSelector: '[data-cp-action="select"]' }); }
    else if (selecting && !event.target.closest('.pp-host-toolbar') && event.key !== 'Tab') {
      event.preventDefault(); if (['Enter', ' '].includes(event.key)) selectReference(event);
    }
  }, { capture: true, signal: abort.signal });
  doc.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && selecting) { event.preventDefault(); selecting = false; render({ focusSelector: '[data-cp-action="select"]' }); }
  }, { signal: abort.signal });

  root.addEventListener('input', (event) => {
    if (selecting) return;
    const input = event.target;
    if (input.matches('[data-cp-search]')) {
      const position = input.selectionStart; query = input.value; render({ focusSelector: '[data-cp-search]' }); root.querySelector('[data-cp-search]')?.setSelectionRange?.(position, position);
    } else if (input.matches('[data-cp-rationale]')) {
      (input.dataset.cpRationale === 'adjudication' ? adjudicationDraft : draft()).rationale = input.value;
    } else if (input.matches('[data-cp-review-outcome]')) {
      draft().appearanceOutcome = input.value;
    } else if (input.matches('[data-cp-revision]')) {
      const current = input.dataset.cpFormType === 'adjudication' ? adjudicationDraft : draft();
      current.decisions[input.dataset.cpRevision] = { decision: 'revise', finding: input.value };
    }
  }, { signal: abort.signal });

  root.addEventListener('change', (event) => {
    const input = event.target;
    if (selecting && !input.closest('.pp-host-toolbar')) { event.preventDefault(); render(); return; }
    if (input.matches('[data-cp-account]')) {
      if (!Object.hasOwn(REVIEW_ACCOUNTS, input.value)) return;
      account = input.value; clearTransient(); if (page === 'adjudication' && !canOpenAdjudication()) page = 'devices'; render({ focusSelector: '[data-cp-account]' });
    } else if (input.matches('[data-cp-scenario]')) {
      if (!Object.hasOwn(SCENARIOS, input.value)) return;
      scenario = input.value; state = createReviewState(scenario); drafts.clear(); adjudicationDraft = { decisions: {}, rationale: '', evidence: [] }; clearTransient(); render({ focusSelector: '[data-cp-scenario]' });
    } else if (input.matches('[data-cp-filter]')) { filter = input.value; render({ focusSelector: '[data-cp-filter]' }); }
    else if (input.matches('[data-cp-decision]')) {
      const current = input.dataset.cpFormType === 'adjudication' ? adjudicationDraft : draft();
      const id = input.dataset.cpDecision;
      current.decisions[id] = { ...current.decisions[id], decision: input.value };
      render({ focusSelector: input.value === 'revise' ? `[data-cp-revision="${id}"]` : `[data-cp-decision="${id}"]` });
    } else if (input.matches('[data-cp-evidence-reference]')) {
      const key = input.dataset.cpEvidenceReference;
      adjudicationDraft.evidence = input.checked ? [...new Set([...adjudicationDraft.evidence, key])] : adjudicationDraft.evidence.filter((item) => item !== key);
    }
  }, { signal: abort.signal });

  root.addEventListener('submit', (event) => {
    const adjudicating = event.target.matches('[data-cp-adjudication-form]');
    if (!adjudicating && !event.target.matches('[data-cp-review-form]')) return;
    event.preventDefault();
    if (selecting) return;
    const own = adjudicating ? adjudicationDraft : draft();
    const decisions = structuredClone(own.decisions);
    if (!adjudicating) for (const component of state.components) if (!component.views.every((key) => state.evidence[key])) decisions[component.id] = { decision: 'unknown' };
    const payload = { ...own, basis: adjudicating ? reviewBasis(state) : own.basis, decisions };
    const result = adjudicating ? submitAdjudication(state, account, payload) : submitReview(state, account, payload);
    if (!result.ok) {
      formError = result.error.message;
      const error = root.querySelector('[data-cp-form-error]');
      if (error) { error.textContent = formError; error.hidden = false; error.tabIndex = -1; error.focus({ preventScroll: true }); localReveal(error); }
      return;
    }
    state = result.state; formError = ''; noticeType = 'info';
    notice = adjudicating ? 'Senior adjudication recorded locally. Human final approval remains a separate decision.' : 'Independent review submitted locally.';
    render();
    if (adjudicating) localReveal(root.querySelector('.cp-worklist-empty'));
    else localReveal(root.querySelector('[data-cp-ref="review"]'));
  }, { signal: abort.signal });

  root.addEventListener('close', (event) => {
    if (event.target.matches('.pp-image-dialog') && dialogReturn?.isConnected) dialogReturn.focus({ preventScroll: true });
  }, { capture: true, signal: abort.signal });

  function locate(reference) {
    if (destroyed || !reference || typeof reference.pageId !== 'string' || typeof reference.elementId !== 'string') return false;
    const id = reference.pageId.startsWith('galaxy-device-detail:') ? reference.pageId.slice('galaxy-device-detail:'.length) : null;
    if (reference.pageId === 'galaxy-devices') { page = 'devices'; selectedId = null; }
    else if (DEVICES.some((device) => device.id === id)) { page = 'devices'; selectedId = id; }
    else if (reference.pageId === 'galaxy-adjudication' && canOpenAdjudication()) { page = 'adjudication'; selectedId = 'GAL-001'; }
    else return false;
    selecting = false; render();
    const target = [...root.querySelectorAll('[data-cp-ref]')].find((element) => element.dataset.cpRef === reference.elementId);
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
    root.querySelector('.pp-image-dialog')?.close(); drafts.clear();
    root.replaceChildren(); root.classList.remove('pp-root', 'cp-root', 'pp-is-selecting');
  } };
}
