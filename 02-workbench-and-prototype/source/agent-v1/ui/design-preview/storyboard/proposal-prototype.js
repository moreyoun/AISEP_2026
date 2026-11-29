const VIEW_NAMES = { front: 'Front', back: 'Back', edges: 'Edges', litScreen: 'Lit screen' };
const VIEW_KEYS = Object.keys(VIEW_NAMES);
const PAGE_ID = 'galaxy-device-detail';

const icons = {
  arrow: '<path d="m9 5 7 7-7 7"/>',
  back: '<path d="m14 5-7 7 7 7M7 12h13"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  upload: '<path d="M12 16V4m-4 4 4-4 4 4M4 15v5h16v-5"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m4 17 5-5 4 4 3-3 5 5"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  select: '<path d="m4 3 6 18 3-8 8-3L4 3Z"/>',
  reset: '<path d="M4 9a8 8 0 1 1 .3 6M4 3v6h6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
};

function icon(name) {
  return `<svg class="pp-icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.image}</svg>`;
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function sampleDevices() {
  const devices = [
    {
      id: 'GAL-001', model: 'iPhone 13', storage: '128 GB',
      evidence: Object.fromEntries(VIEW_KEYS.map((key) => [key, { kind: 'illustration', name: `${VIEW_NAMES[key]} view` }])),
      findings: [
        { area: 'Display glass', finding: 'No visible crack in the sample view', views: ['front'], valid: true },
        { area: 'Back cover', finding: 'Light surface marks', views: ['back'], valid: true },
        { area: 'Frame', finding: 'Minor edge scuffs', views: ['edges'], valid: true },
        { area: 'Camera cover', finding: 'No visible crack in the sample view', views: ['back'], valid: true },
        { area: 'Lit-screen appearance', finding: 'No visible discoloration in the sample view', views: ['litScreen'], valid: true },
      ],
      proposedOutcome: 'Minor cosmetic wear', status: 'ready', candidateValid: true,
      evidenceRequests: [], decision: null,
    },
    {
      id: 'GAL-002', model: 'iPhone 13', storage: '256 GB',
      evidence: { front: { kind: 'illustration', name: 'Front view' }, back: null, edges: null, litScreen: null },
      findings: [], proposedOutcome: null, status: 'incomplete', candidateValid: false,
      evidenceRequests: [], decision: null,
    },
    {
      id: 'GAL-003', model: 'iPhone 13', storage: '128 GB',
      evidence: Object.fromEntries(VIEW_KEYS.map((key) => [key, null])),
      findings: [], proposedOutcome: null, status: 'incomplete', candidateValid: false,
      evidenceRequests: [], decision: null,
    },
  ];
  return devices.map((device, index) => ({
    ...device,
    sourceDeviceId: `MOCK-IPH-00${index + 1}`,
    upstreamRun: `UPSTREAM-MOCK-IPH-00${index + 1}`,
    upstreamSession: `SESSION-MOCK-IPH-00${index + 1}`,
    upstreamRevision: 'u1', evidenceRevision: 1,
    tests: [['Charger connected', 'Yes'], ['Vibration', 'Present'], ['Sound', 'Absent'], ['Lights', 'Not provided'], ['Display illuminates', 'Yes'], ['Computer detected', 'Yes'], ['Powers on', 'Yes']],
    reviewDraft: { decisions: {}, revisions: {}, note: '', outcome: device.proposedOutcome || '' },
    reviewRecords: [], currentReviewId: null,
  }));
}

function statusLabel(device) {
  return ({ ready: 'Ready for review', incomplete: 'Photos needed', requested: 'Evidence requested', changed: 'Assessment needed', approved: 'Approved' })[device.status];
}

function evidenceCount(device) {
  return VIEW_KEYS.filter((key) => device.evidence[key]).length;
}

function hasCompleteBasis(device) {
  return device.status === 'ready' && device.candidateValid && device.findings.length > 0 &&
    device.findings.every((finding) => finding.valid && finding.views.every((key) => device.evidence[key])) && !device.decision;
}

function currentReview(device) {
  return device.reviewRecords.find((review) => review.id === device.currentReviewId && review.evidenceRevision === device.evidenceRevision);
}

function canApprove(device) {
  return hasCompleteBasis(device) && Boolean(currentReview(device));
}

function reviewDraftComplete(device) {
  const draft = device.reviewDraft;
  return hasCompleteBasis(device) && draft.note.trim().length > 0 && draft.outcome.trim().length > 0 &&
    device.findings.every((finding, index) => draft.decisions[index] === 'accept' ||
      (draft.decisions[index] === 'revise' && (draft.revisions[index] || '').trim().length > 0));
}

function invalidateView(device, key) {
  device.findings.forEach((finding) => { if (finding.views.includes(key)) finding.valid = false; });
  device.candidateValid = false;
  device.proposedOutcome = null;
  device.evidenceRevision += 1;
  device.currentReviewId = null;
  device.reviewDraft = { decisions: {}, revisions: {}, note: '', outcome: '' };
}

function illustration(view) {
  const phone = view === 'edges'
    ? '<rect x="53" y="14" width="14" height="112" rx="7"/><path d="M55 41h-3v18h3m12-9h3v24h-3"/>'
    : `<rect x="27" y="10" width="66" height="122" rx="12"/>${view === 'front' || view === 'litScreen'
        ? `<path d="M48 15h24M34 26h52v91H34Z"/>${view === 'litScreen' ? '<path d="M40 39h40M40 51h40M40 63h40M40 75h40M40 87h40M40 99h40"/>' : '<path d="m41 103 32-34 13 15"/>'}`
        : '<rect x="34" y="18" width="27" height="30" rx="8"/><circle cx="42" cy="26" r="5"/><circle cx="53" cy="39" r="5"/><path d="m63 83 10-7m-4 15 7-5"/>'}`;
  return `<svg class="pp-phone-illustration" viewBox="0 0 120 142" aria-hidden="true">${phone}</svg>`;
}

/** Local, authored proposal preview. This module makes no network requests. */
export function initProposalPrototype(root, { onReference, initialRole = 'inspector' } = {}) {
  if (!root || typeof root.replaceChildren !== 'function') throw new TypeError('A prototype root element is required.');
  const doc = root.ownerDocument;
  const view = doc.defaultView;
  const abort = new view.AbortController();
  const urls = new Set();
  const uploadTokens = new Map();
  let devices = sampleDevices();
  let role = initialRole === 'senior' ? 'senior' : 'inspector';
  let selectedId = null;
  let query = '';
  let statusFilter = 'all';
  let selectionMode = false;
  let requestOpen = false;
  let requestView = 'back';
  let requestNote = '';
  let notice = '';
  let noticeType = 'info';
  let lifecycle = 0;
  let destroyed = false;
  let locateTimer = null;
  let dialogReturn = null;

  root.classList.add('pp-root');

  function selected() { return devices.find((device) => device.id === selectedId); }
  function setNotice(message, type = 'info') { notice = message; noticeType = type; }
  function referenceAttributes(elementId, label, kind = 'section') {
    return `data-pp-ref="${elementId}" data-pp-label="${escapeHTML(label)}" data-pp-kind="${kind}"`;
  }
  function toolbar() {
    return `<div class="pp-host-toolbar" aria-label="Prototype tools">
      <label class="pp-role-label">Role <select class="pp-select" data-pp-role aria-label="Preview role">
        <option value="inspector" ${role === 'inspector' ? 'selected' : ''}>Inspector</option>
        <option value="senior" ${role === 'senior' ? 'selected' : ''}>Senior reviewer</option>
      </select></label>
      <span class="pp-sample-label" title="Authored local sample. No live diagnostic agent, image analysis, login or database is connected.">Sample data</span>
      <div class="pp-host-actions"><button type="button" class="pp-button pp-button-quiet" data-pp-action="reset">${icon('reset')}<span>Reset</span></button>
      <button type="button" class="pp-button ${selectionMode ? 'pp-button-selected' : 'pp-button-quiet'}" data-pp-action="select" aria-pressed="${selectionMode}">${icon('select')}<span>${selectionMode ? 'Cancel selection' : 'Select element'}</span></button></div>
    </div>`;
  }

  function deviceList() {
    const matches = devices.filter((device) => `${device.id} ${device.model}`.toLowerCase().includes(query.toLowerCase()) &&
      (statusFilter === 'all' || (statusFilter === 'review' ? device.status === 'ready' : statusFilter === 'approved' ? device.status === 'approved' : !['ready', 'approved'].includes(device.status))));
    return `<div class="pp-list-page" data-pp-page="galaxy-devices">
      <div class="pp-page-heading" ${referenceAttributes('device-list-heading', 'Devices heading')}><div><h1>Devices</h1><p>Appearance inspection</p></div><span class="pp-record-count">${devices.length} devices</span></div>
      <div class="pp-list-tools" ${referenceAttributes('device-list-filters', 'Device search and status filter', 'control')}>
        <label class="pp-search">${icon('search')}<span class="pp-sr-only">Search devices</span><input data-pp-search type="search" value="${escapeHTML(query)}" placeholder="Search devices" autocomplete="off"></label>
        <label class="pp-sr-only" for="pp-status-filter">Review status</label><select class="pp-select" id="pp-status-filter" data-pp-filter><option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All statuses</option><option value="review" ${statusFilter === 'review' ? 'selected' : ''}>Ready for review</option><option value="pending" ${statusFilter === 'pending' ? 'selected' : ''}>Needs evidence</option><option value="approved" ${statusFilter === 'approved' ? 'selected' : ''}>Approved</option></select>
      </div>
      <div class="pp-table-wrap" ${referenceAttributes('device-list', 'Device list', 'record-list')}>
      <table class="pp-device-table"><thead><tr><th scope="col">Device</th><th scope="col">Photos</th><th scope="col">Status</th><th scope="col"><span class="pp-sr-only">Open</span></th></tr></thead><tbody>${matches.map((device) => `<tr><th scope="row"><button type="button" class="pp-record-link" data-pp-open="${device.id}" ${referenceAttributes(`device-${device.id}`, `Device ${device.id}`, 'record')}><strong>${device.id}</strong><span>${device.model} · ${device.storage}</span></button></th><td class="pp-photo-count">${evidenceCount(device)} / 4</td><td><span class="pp-status pp-status-${device.status}">${statusLabel(device)}</span></td><td><button type="button" class="pp-open-button" data-pp-open="${device.id}" aria-label="Open ${device.id}">${icon('arrow')}</button></td></tr>`).join('') || '<tr><td colspan="4" class="pp-no-results">No devices match these filters.</td></tr>'}</tbody></table></div>
      <p class="pp-list-footer">Hardware and functional test results are supplied by the upstream agent.</p>
    </div>`;
  }

  function suppliedContext(device) {
    return `<section class="pp-section" ${referenceAttributes('supplied-context', 'Supplied hardware and functional results')}>
      <div class="pp-section-heading"><h2>Supplied context</h2><span class="pp-meta">Read-only</span></div>
      <dl class="pp-context-grid"><div><dt>Model</dt><dd>${device.model}</dd></div><div><dt>Storage</dt><dd>${device.storage}</dd></div><div><dt>Source device</dt><dd>${device.sourceDeviceId}</dd></div><div><dt>Upstream revision</dt><dd>${device.upstreamRevision}</dd></div></dl>
      <details class="pp-upstream-details"><summary>Functional observations <span>Simulated upstream input</span></summary><dl class="pp-test-results">${device.tests.map(([test, result]) => `<div><dt>${test}</dt><dd class="${result === 'Not provided' ? 'pp-text-muted' : ''}">${result}</dd></div>`).join('')}</dl><p class="pp-meta">Observations are supplied values, not an ecoATM pass or an appearance judgment.</p></details>
      <details class="pp-upstream-details"><summary>Input details</summary><dl class="pp-input-details"><div><dt>Record</dt><dd>${device.upstreamRun}</dd></div><div><dt>Session</dt><dd>${device.upstreamSession}</dd></div><div><dt>Origin</dt><dd>Authored synthetic normalized feed · upstream v2</dd></div><div><dt>Acquisition time</dt><dd>Not provided</dd></div><div><dt>iOS version</dt><dd>Not provided</dd></div><div><dt>Chip</dt><dd>A15 Bionic</dd></div><div><dt>CPU</dt><dd>6-core CPU (2 performance and 4 efficiency cores)</dd></div><div><dt>GPU</dt><dd>4-core GPU</dd></div></dl><p class="pp-meta">CPU, GPU and chip are published iPhone 13 model specifications, not unit measurements. Storage and functional observations are simulated. No Phonecheck export or physical acquisition is claimed.</p></details>
    </section>`;
  }

  function evidenceSection(device) {
    return `<section class="pp-section" ${referenceAttributes('photo-evidence', 'Appearance photo evidence')}>
      <div class="pp-section-heading"><h2>Photo evidence</h2><span class="pp-meta">${evidenceCount(device)} of 4 views</span></div>
      <div class="pp-evidence-grid">${VIEW_KEYS.map((key) => {
        const evidence = device.evidence[key];
        return `<article class="pp-evidence-item" ${referenceAttributes(`evidence-${key}`, `${VIEW_NAMES[key]} photo evidence`, 'evidence')}><button type="button" class="pp-evidence-preview ${evidence ? '' : 'pp-evidence-missing'}" data-pp-preview="${key}" ${evidence ? '' : 'disabled'} aria-label="${evidence ? 'View' : 'Missing'} ${VIEW_NAMES[key].toLowerCase()} evidence">${evidence?.kind === 'upload' ? `<img src="${escapeHTML(evidence.url)}" alt="Uploaded ${VIEW_NAMES[key].toLowerCase()} evidence">` : evidence ? illustration(key) : `${icon('image')}<span>Not supplied</span>`}</button><div class="pp-evidence-caption"><strong>${VIEW_NAMES[key]}</strong><span>${evidence?.kind === 'upload' ? 'Local upload' : evidence ? 'Illustrative view' : 'Photo needed'}</span></div>${role === 'inspector' && !device.decision ? `<button type="button" class="pp-text-button" data-pp-upload="${key}">${evidence ? 'Replace' : 'Upload'}</button>` : ''}</article>`;
      }).join('')}</div>
      ${role === 'inspector' && !device.decision ? `<div class="pp-evidence-actions"><button type="button" class="pp-button pp-button-secondary" data-pp-action="request-evidence">Request another photo</button><span class="pp-meta">JPG, PNG or WebP · up to 5 MB</span></div>` : ''}
      ${device.evidenceRequests.length ? `<div class="pp-request-record"><strong>Evidence requested</strong><p>${escapeHTML(device.evidenceRequests.at(-1).view)} view${device.evidenceRequests.at(-1).note ? ` · ${escapeHTML(device.evidenceRequests.at(-1).note)}` : ''}</p></div>` : ''}
      ${requestOpen && !device.decision ? requestForm() : ''}
    </section>`;
  }

  function requestForm() {
    return `<form class="pp-request-form" data-pp-request-form><label>View needed<select class="pp-select" data-pp-request-view>${VIEW_KEYS.map((key) => `<option value="${key}" ${requestView === key ? 'selected' : ''}>${VIEW_NAMES[key]}</option>`).join('')}</select></label><label>Note <span class="pp-meta">(optional)</span><input type="text" data-pp-request-note value="${escapeHTML(requestNote)}" maxlength="240" placeholder="What should the next photo show?"></label><div class="pp-form-actions"><button type="button" class="pp-button pp-button-quiet" data-pp-action="cancel-request">Cancel</button><button type="submit" class="pp-button pp-button-primary">Save request</button></div></form>`;
  }

  function appearanceSection(device) {
    return `<section class="pp-section" ${referenceAttributes('appearance-candidate', 'Appearance findings and proposed outcome')}>
      <div class="pp-section-heading"><h2>Appearance assessment</h2>${device.findings.length ? '<span class="pp-meta">Authored sample findings</span>' : ''}</div>
      ${device.findings.length ? `<dl class="pp-findings">${device.findings.map(({ area, finding, valid }) => `<div><dt>${area}</dt><dd class="${valid ? '' : 'pp-unknown-finding'}">${valid ? finding : 'Unknown · updated evidence needed'}</dd></div>`).join('')}</dl>${device.candidateValid ? `<div class="pp-proposed-outcome"><span>Proposed outcome</span><strong>${device.proposedOutcome}</strong></div>` : '<p class="pp-assessment-note">Only findings that depend on the changed or requested view are unknown. A new assessment is needed before final approval.</p>'}` : `<div class="pp-empty-assessment"><h3>${device.status === 'changed' ? 'Photos updated' : 'Assessment incomplete'}</h3><p>${device.status === 'changed' ? 'Uploaded photos have not been analysed in this preview. No appearance finding has been inferred.' : 'Appearance remains unknown until the required views and an assessment are available.'}</p></div>`}
    </section>`;
  }

  function reviewSection(device) {
    const saved = currentReview(device);
    const allowed = role === 'senior' && canApprove(device);
    const editable = role === 'senior' && hasCompleteBasis(device);
    const reason = device.decision ? '' : role !== 'senior' ? 'A senior reviewer must review the findings and make the final decision.' : !hasCompleteBasis(device) ? 'Complete the required evidence and assessment before submitting a review.' : !saved ? 'Save a decision for every area and a reviewer note before final approval.' : 'The current review is saved. Final approval is a separate decision.';
    const reviewRecord = (record) => `<dl class="pp-saved-review-areas">${record.areas.map((area) => `<div><dt>${escapeHTML(area.area)}</dt><dd>${area.decision === 'revise' ? 'Revised' : 'Accepted'}${area.decision === 'revise' ? ` · ${escapeHTML(area.finding)}` : ''}</dd></div>`).join('')}</dl><div class="pp-saved-note"><span>Reviewer note</span><p>${escapeHTML(record.note)}</p></div><div class="pp-saved-note"><span>Final appearance outcome</span><p>${escapeHTML(record.outcome)}</p></div>`;
    return `<section class="pp-section pp-review-section" ${referenceAttributes('review', 'Senior reviewer area decisions and note', 'review')}><div class="pp-section-heading"><h2>Review</h2>${saved ? '<span class="pp-status pp-status-ready">Review saved</span>' : '<span class="pp-meta">Senior reviewer</span>'}</div>
      ${saved ? `<div class="pp-saved-review"><div class="pp-saved-review-heading"><strong>Senior reviewer</strong><span class="pp-meta">Evidence e${saved.evidenceRevision}</span></div>${reviewRecord(saved)}${!device.decision && role === 'senior' ? '<button type="button" class="pp-text-button" data-pp-action="edit-review">Edit review</button>' : ''}</div>` : `<p class="pp-review-copy">${reason}</p>${device.findings.length ? `<form class="pp-review-form" data-pp-review-form novalidate><div class="pp-area-review-list">${device.findings.map((finding, index) => `<div class="pp-area-review-row"><label for="pp-review-area-${index}">${finding.area}<span>${finding.valid ? finding.finding : 'Unknown · evidence needed'}</span></label><select class="pp-select" id="pp-review-area-${index}" data-pp-review-area="${index}" ${editable ? '' : 'disabled'}><option value="">Choose decision</option><option value="accept" ${device.reviewDraft.decisions[index] === 'accept' ? 'selected' : ''}>Accept proposal</option><option value="revise" ${device.reviewDraft.decisions[index] === 'revise' ? 'selected' : ''}>Revise finding</option></select>${device.reviewDraft.decisions[index] === 'revise' ? `<label class="pp-revision-field">Revised finding<input type="text" data-pp-review-revision="${index}" maxlength="240" value="${escapeHTML(device.reviewDraft.revisions[index] || '')}" ${editable ? '' : 'disabled'} required></label>` : ''}</div>`).join('')}</div><label class="pp-review-field">Appearance outcome<input type="text" data-pp-review-outcome maxlength="160" value="${escapeHTML(device.reviewDraft.outcome)}" ${editable ? '' : 'disabled'} required></label><label class="pp-review-field">Reviewer note<textarea data-pp-review-note maxlength="600" placeholder="Explain your decision using the current evidence." ${editable ? '' : 'disabled'} required>${escapeHTML(device.reviewDraft.note)}</textarea></label><div class="pp-form-actions"><button type="submit" class="pp-button pp-button-primary" data-pp-submit-review ${editable ? '' : 'disabled'}>Submit review</button></div><p class="pp-review-error" data-pp-review-error role="alert" hidden></p></form>` : ''}`}
      ${device.reviewRecords.filter((record) => record.id !== device.currentReviewId).length ? `<details class="pp-review-history"><summary>Previous review records (${device.reviewRecords.filter((record) => record.id !== device.currentReviewId).length})</summary>${device.reviewRecords.filter((record) => record.id !== device.currentReviewId).map((record) => `<div class="pp-history-record"><p class="pp-meta">Retained review · evidence e${record.evidenceRevision} · does not authorize current approval</p>${reviewRecord(record)}</div>`).join('')}</details>` : ''}
    </section><section class="pp-section pp-final-review" ${referenceAttributes('final-review', 'Senior reviewer final approval', 'review')}><div class="pp-section-heading"><h2>Final approval</h2>${device.decision ? '<span class="pp-status pp-status-approved">Approved</span>' : ''}</div>
      ${device.decision ? `<div class="pp-approved-record">${icon('check')}<div><strong>${escapeHTML(device.decision.outcome)}</strong><p>Approved by the senior reviewer · local sample decision</p></div></div>` : `<p class="pp-review-copy">${saved ? 'Approve the saved review and its current evidence basis.' : 'A saved review of the complete current basis is required.'}</p><div class="pp-review-actions"><button type="button" class="pp-button pp-button-primary" data-pp-action="approve" ${allowed ? '' : 'disabled'} ${referenceAttributes('approve-appearance', 'Approve appearance', 'action')}>${icon('check')}Approve appearance</button>${role === 'senior' ? `<button type="button" class="pp-button pp-button-secondary" data-pp-action="request-evidence" ${referenceAttributes('return-for-evidence', 'Request more photo evidence', 'action')}>Request more evidence</button>` : ''}</div>`}
    </section>`;
  }

  function deviceDetail(device) {
    return `<div class="pp-detail-page" data-pp-page="${PAGE_ID}:${device.id}"><button type="button" class="pp-back-button" data-pp-action="back">${icon('back')}Devices</button><div class="pp-page-heading" ${referenceAttributes('device-heading', `Device ${device.id} summary`)}><div><h1>${device.id}</h1><p>${device.model} · ${device.storage}</p></div><span class="pp-status pp-status-${device.status}">${statusLabel(device)}</span></div>${suppliedContext(device)}${evidenceSection(device)}${appearanceSection(device)}${reviewSection(device)}</div>`;
  }

  function render({ focus } = {}) {
    if (destroyed) return;
    const current = selected();
    root.classList.toggle('pp-is-selecting', selectionMode);
    root.innerHTML = `${toolbar()}${selectionMode ? '<div class="pp-selection-hint" role="status">Choose an element to discuss in conversation. Press Esc to cancel.</div>' : ''}<div class="pp-business-shell"><header class="pp-business-header"><div class="pp-business-brand"><svg class="pp-brand-symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 8 5v8l-8 5-8-5V8l8-5Z"/><path d="m8 12 3 3 5-6"/></svg><span>Galaxy Inspection</span></div><span class="pp-business-user">${role === 'senior' ? 'Senior reviewer' : 'Inspector'}</span></header>${notice ? `<div class="pp-notice pp-notice-${noticeType}" role="status">${escapeHTML(notice)}<button type="button" class="pp-notice-close" data-pp-action="dismiss-notice" aria-label="Dismiss notice">${icon('close')}</button></div>` : ''}<div class="pp-business-content">${current ? deviceDetail(current) : deviceList()}</div></div><input type="file" class="pp-sr-only" data-pp-file accept="image/jpeg,image/png,image/webp" tabindex="-1" aria-label="Upload phone photo"><dialog class="pp-image-dialog" aria-labelledby="pp-image-dialog-title"><div class="pp-dialog-heading"><h2 id="pp-image-dialog-title">Photo evidence</h2><button type="button" class="pp-button pp-button-quiet" data-pp-action="close-dialog" aria-label="Close photo evidence">${icon('close')}</button></div><div data-pp-dialog-content></div></dialog>`;
    if (selectionMode) root.querySelectorAll('[data-pp-ref]').forEach((element) => {
      if (!element.matches('button, a, input, select, textarea')) element.tabIndex = 0;
    });
    if (focus) root.querySelector(focus)?.focus();
  }

  function setSelection(enabled) {
    selectionMode = enabled;
    render({ focus: '[data-pp-action="select"]' });
  }

  function reset() {
    lifecycle += 1;
    uploadTokens.clear();
    for (const url of urls) view.URL.revokeObjectURL(url);
    urls.clear();
    devices = sampleDevices(); selectedId = null; role = 'inspector'; query = ''; statusFilter = 'all';
    selectionMode = false; requestOpen = false; requestNote = ''; notice = '';
    render({ focus: '[data-pp-role]' });
  }

  function selectReference(event) {
    if (!selectionMode || event.target.closest('.pp-host-toolbar, .pp-selection-hint')) return false;
    const target = event.target.closest('[data-pp-ref]');
    event.preventDefault(); event.stopImmediatePropagation();
    if (!target || !root.contains(target)) return true;
    const reference = { pageId: target.closest('[data-pp-page]')?.dataset.ppPage || PAGE_ID,
      elementId: target.dataset.ppRef, label: target.dataset.ppLabel, kind: target.dataset.ppKind };
    selectionMode = false;
    render({ focus: '[data-pp-action="select"]' });
    if (typeof onReference === 'function') onReference(reference);
    return true;
  }

  function openEvidence(key, button) {
    const device = selected();
    const evidence = device?.evidence[key];
    if (!evidence) return;
    const dialog = root.querySelector('.pp-image-dialog');
    root.querySelector('#pp-image-dialog-title').textContent = `${device.id} · ${VIEW_NAMES[key]} view`;
    root.querySelector('[data-pp-dialog-content]').innerHTML = evidence.kind === 'upload'
      ? `<img class="pp-dialog-image" src="${escapeHTML(evidence.url)}" alt="${escapeHTML(evidence.name)}"><p class="pp-dialog-caption">Local upload · ${escapeHTML(evidence.name)}</p>`
      : `<div class="pp-dialog-illustration">${illustration(key)}</div><p class="pp-dialog-caption">Illustrative sample view. This is not a photograph of an inspected phone.</p>`;
    dialogReturn = button;
    dialog.showModal();
  }

  root.addEventListener('click', (event) => {
    if (selectReference(event)) return;
    const button = event.target.closest('button');
    if (!button || !root.contains(button)) return;
    if (button.dataset.ppOpen) {
      selectedId = button.dataset.ppOpen; requestOpen = false; notice = ''; render();
      root.querySelector('.pp-business-content').scrollTop = 0;
      return;
    }
    if (button.dataset.ppPreview) { openEvidence(button.dataset.ppPreview, button); return; }
    if (button.dataset.ppUpload) {
      if (role !== 'inspector' || selected()?.decision) return;
      const input = root.querySelector('[data-pp-file]');
      input.dataset.slot = button.dataset.ppUpload; input.click(); return;
    }
    const action = button.dataset.ppAction;
    if (action === 'reset') reset();
    else if (action === 'select') setSelection(!selectionMode);
    else if (action === 'back') { selectedId = null; requestOpen = false; notice = ''; render(); }
    else if (action === 'dismiss-notice') { notice = ''; render(); }
    else if (action === 'request-evidence' && !selected()?.decision) {
      requestOpen = true;
      requestView = VIEW_KEYS.find((key) => !selected().evidence[key]) || 'back';
      render({ focus: '[data-pp-request-view]' });
      root.querySelector('.pp-request-form')?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    } else if (action === 'cancel-request') { requestOpen = false; requestNote = ''; render(); }
    else if (action === 'approve') {
      const device = selected();
      if (role !== 'senior' || !device || !canApprove(device)) return;
      device.status = 'approved'; device.decision = { by: 'Senior reviewer', outcome: currentReview(device).outcome, reviewId: device.currentReviewId };
      requestOpen = false; setNotice('Sample final approval recorded.'); render();
    } else if (action === 'edit-review' && role === 'senior' && selected() && !selected().decision) {
      selected().currentReviewId = null; render({ focus: '[data-pp-review-area="0"]' });
    } else if (action === 'close-dialog') root.querySelector('.pp-image-dialog').close();
  }, { signal: abort.signal, capture: true });

  root.addEventListener('pointerdown', (event) => {
    if (!selectionMode || event.target.closest('.pp-host-toolbar, .pp-selection-hint')) return;
    event.preventDefault();
  }, { signal: abort.signal, capture: true });

  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && selectionMode) { event.preventDefault(); setSelection(false); }
    else if (selectionMode && !event.target.closest('.pp-host-toolbar') && event.key !== 'Tab') {
      event.preventDefault();
      if (['Enter', ' '].includes(event.key)) selectReference(event);
    }
  }, { signal: abort.signal, capture: true });

  doc.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && selectionMode) { event.preventDefault(); setSelection(false); }
  }, { signal: abort.signal });

  root.addEventListener('input', (event) => {
    if (selectionMode) return;
    if (event.target.matches('[data-pp-search]')) {
      const input = event.target; const cursor = input.selectionStart;
      query = input.value; render({ focus: '[data-pp-search]' });
      root.querySelector('[data-pp-search]').setSelectionRange?.(cursor, cursor);
    } else if (event.target.matches('[data-pp-request-note]')) requestNote = event.target.value;
    else if (role === 'senior' && selected() && !selected().decision) {
      if (event.target.matches('[data-pp-review-note]')) selected().reviewDraft.note = event.target.value;
      else if (event.target.matches('[data-pp-review-outcome]')) selected().reviewDraft.outcome = event.target.value;
      else if (event.target.matches('[data-pp-review-revision]')) selected().reviewDraft.revisions[event.target.dataset.ppReviewRevision] = event.target.value;
    }
  }, { signal: abort.signal });

  root.addEventListener('change', async (event) => {
    const input = event.target;
    if (selectionMode && !input.closest('.pp-host-toolbar')) { event.preventDefault(); render(); return; }
    if (input.matches('[data-pp-role]')) { role = input.value === 'senior' ? 'senior' : 'inspector'; requestOpen = false; render({ focus: '[data-pp-role]' }); }
    else if (input.matches('[data-pp-filter]')) { statusFilter = input.value; render({ focus: '[data-pp-filter]' }); }
    else if (input.matches('[data-pp-request-view]')) requestView = input.value;
    else if (input.matches('[data-pp-review-area]') && role === 'senior' && selected() && hasCompleteBasis(selected())) {
      const index = input.dataset.ppReviewArea;
      selected().reviewDraft.decisions[index] = input.value;
      render({ focus: input.value === 'revise' ? `[data-pp-review-revision="${index}"]` : `[data-pp-review-area="${index}"]` });
    }
    else if (input.matches('[data-pp-file]')) {
      const file = input.files?.[0]; const device = selected(); const key = input.dataset.slot;
      input.value = '';
      if (!file || !device || !VIEW_KEYS.includes(key) || role !== 'inspector' || device.decision) return;
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
        setNotice('Choose a JPG, PNG or WebP image no larger than 5 MB.', 'error'); render(); return;
      }
      const currentLifecycle = lifecycle; const tokenKey = `${device.id}:${key}`; const token = Symbol();
      uploadTokens.set(tokenKey, token);
      const url = view.URL.createObjectURL(file); urls.add(url);
      try {
        await new Promise((resolve, reject) => { const image = new view.Image(); image.onload = resolve; image.onerror = reject; image.src = url; });
      } catch {
        urls.delete(url); view.URL.revokeObjectURL(url);
        if (!destroyed && lifecycle === currentLifecycle) { setNotice('This image could not be opened. Choose another file.', 'error'); render(); }
        return;
      }
      if (destroyed || lifecycle !== currentLifecycle || uploadTokens.get(tokenKey) !== token || role !== 'inspector' || device.decision) {
        urls.delete(url); view.URL.revokeObjectURL(url); return;
      }
      const previous = device.evidence[key];
      if (previous?.url) { urls.delete(previous.url); view.URL.revokeObjectURL(previous.url); }
      device.evidence[key] = { kind: 'upload', name: file.name, url };
      invalidateView(device, key); device.status = 'changed';
      setNotice('Photo added locally. Dependent findings are unknown until reassessed. No image analysis was run.'); render();
    }
  }, { signal: abort.signal });

  root.addEventListener('submit', (event) => {
    if (event.target.matches('[data-pp-review-form]')) {
      event.preventDefault();
      const device = selected();
      if (!device || role !== 'senior' || !hasCompleteBasis(device)) return;
      if (!reviewDraftComplete(device)) {
        const error = root.querySelector('[data-pp-review-error]');
        error.textContent = 'Choose a decision for every area, include any revised finding, and add an outcome and reviewer note.';
        error.hidden = false;
        root.querySelector('[data-pp-review-area]')?.focus(); return;
      }
      const draft = device.reviewDraft;
      const review = { id: `review-${device.id}-${device.reviewRecords.length + 1}`, evidenceRevision: device.evidenceRevision, by: 'Senior reviewer', note: draft.note.trim(), outcome: draft.outcome.trim(), areas: device.findings.map((finding, index) => ({ area: finding.area, decision: draft.decisions[index], finding: draft.decisions[index] === 'revise' ? draft.revisions[index].trim() : finding.finding })) };
      device.reviewRecords.push(review); device.currentReviewId = review.id;
      setNotice('Review saved. Final approval is now available to the senior reviewer.'); render({ focus: '[data-pp-action="approve"]' }); return;
    }
    if (!event.target.matches('[data-pp-request-form]')) return;
    event.preventDefault();
    const device = selected();
    if (!device || device.decision || !VIEW_KEYS.includes(requestView)) return;
    device.evidenceRequests.push({ view: VIEW_NAMES[requestView], note: requestNote.trim() });
    invalidateView(device, requestView); device.status = 'requested'; requestOpen = false; requestNote = '';
    setNotice('Evidence request saved in this local preview.'); render();
  }, { signal: abort.signal });

  root.addEventListener('close', (event) => {
    if (event.target.matches('.pp-image-dialog')) dialogReturn?.focus();
  }, { signal: abort.signal, capture: true });

  function locate(reference) {
    if (!reference || typeof reference.pageId !== 'string' || typeof reference.elementId !== 'string') return false;
    const referenceDeviceId = reference.pageId.startsWith(`${PAGE_ID}:`) ? reference.pageId.slice(PAGE_ID.length + 1) : null;
    if (reference.pageId !== 'galaxy-devices' && !devices.some((device) => device.id === referenceDeviceId)) return false;
    if (reference.pageId === 'galaxy-devices') selectedId = null;
    else selectedId = referenceDeviceId;
    selectionMode = false; render();
    const target = Array.from(root.querySelectorAll('[data-pp-ref]')).find((element) => element.dataset.ppRef === reference.elementId);
    if (!target) return false;
    root.querySelectorAll('.pp-is-located').forEach((element) => element.classList.remove('pp-is-located'));
    target.classList.add('pp-is-located');
    // Reveal only inside the canvas; scrollIntoView can also move the workbench.
    const canvas = root.closest('.canvas-content');
    if (canvas) {
      const targetBox = target.getBoundingClientRect(), canvasBox = canvas.getBoundingClientRect();
      canvas.scrollTop += targetBox.top - canvasBox.top - 24;
    }
    if (locateTimer) view.clearTimeout(locateTimer);
    locateTimer = view.setTimeout(() => target.classList.remove('pp-is-located'), 2400);
    return true;
  }

  render();
  return {
    reset,
    locate,
    destroy() {
      if (destroyed) return;
      destroyed = true; lifecycle += 1; abort.abort();
      if (locateTimer) view.clearTimeout(locateTimer);
      root.querySelector('.pp-image-dialog')?.close();
      for (const url of urls) view.URL.revokeObjectURL(url);
      urls.clear(); root.replaceChildren(); root.classList.remove('pp-root', 'pp-is-selecting');
    },
  };
}
