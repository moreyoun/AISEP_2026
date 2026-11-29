const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const list = values => `<ul class="ks-list">${(values || []).map(value => `<li>${esc(value)}</li>`).join('')}</ul>`;
const tag = (text, tone = '') => `<span class="ks-tag ${tone ? `ks-tag-${tone}` : ''}">${esc(text)}</span>`;
const heading = (title, text) => `<div class="ks-page-heading"><h1>${esc(title)}</h1>${text ? `<p>${esc(text)}</p>` : ''}</div>`;
const knowledgeBack = '<a class="ks-home-back" href="01-library.html"><span aria-hidden="true">←</span> Knowledge</a>';
const button = (label, action, disabled = false, primary = false) => `<button type="button" class="ks-button${primary ? ' ks-primary' : ''}" data-action="${action}"${disabled ? ' disabled' : ''}>${esc(label)}</button>`;

function adaptation(data, state) {
  const adopted = state.publishedVersion && state.projectPin === state.publishedVersion;
  const improvementUrl = '10-maintain.html?kind=engineering&amp;id=integration_project_template&amp;suggestion=galaxy';
  return `<a class="ks-home-back" href="01-library.html?section=projects"><span aria-hidden="true">←</span> Project adaptations</a>${heading('Galaxy Inspection', 'AI-selected knowledge and project adaptations')}
    <nav class="ks-detail-nav" aria-label="Project knowledge sections"><a href="#used-knowledge">Used knowledge</a><a href="#adaptations">Adaptations</a><a href="#changes">Changes</a></nav>
    <section class="ks-section" id="used-knowledge"><h2>Used knowledge</h2>
      <h3>Domain sources used</h3>
      <div class="ks-source-row"><div><strong>${esc(data.document.title)}</strong><p>Appearance criteria and their evidence prerequisites.</p></div>${tag('Project source')}</div>
      <p class="ks-note">The source is linked to this authored project adaptation. ${state.sourceReviewed ? 'Its interpretation was reviewed in this preview.' : 'Its interpretation awaits review.'} The native source ledger remains pending review.</p>
      <a class="ks-text-link" href="03-interpretation.html">Inspect source and interpretation</a>
      <div class="ks-section ks-project-engineering-used"><h3>Engineering knowledge used</h3><div class="ks-table-scroll"><table class="ks-table"><thead><tr><th>Knowledge</th><th>Recorded version</th><th>Contribution</th></tr></thead><tbody>${data.bindings.map(binding => `<tr><td>${esc(data.catalog.find(entry => entry.id === binding.knowledgeId)?.title || binding.knowledgeId)}</td><td>Preview ${esc(binding.knowledgeId === data.candidate.targetKnowledgeId ? state.projectPin : binding.version)}</td><td>${esc(binding.title)}</td></tr>`).join('')}</tbody></table></div></div>
    </section>
    <section class="ks-section" id="adaptations"><h2>Adaptations</h2>
      <p class="ks-note">AI selects applicable guidance and adapts it as the requirements develop. The records below show the selection and its project-specific changes.</p>
      <div class="ks-binding-list">${data.bindings.map(binding => `<details class="ks-binding" data-knowledge-id="${esc(binding.knowledgeId)}" open>
        <summary><span>${esc(binding.title)}</span>${tag(`Preview ${binding.knowledgeId === data.candidate.targetKnowledgeId ? state.projectPin : binding.version}`)}</summary>
        <div class="ks-binding-body"><div class="ks-adaptation-comparison"><section><h3>Original guidance</h3><p class="ks-label">${esc(data.catalog.find(entry => entry.id === binding.knowledgeId)?.title || binding.knowledgeId)}</p><p>${esc(binding.selectedGuidance)}</p></section><section><h3>Project adaptation</h3><p>${esc(binding.projectAdaptation)}</p></section></div>
          <p class="ks-label">Why AI adapted it</p><p>${esc(binding.why)}</p>
          <p class="ks-label">Requirement connections</p><div class="ks-reference-list">${binding.targets.map(target => `<span>${esc(target)}</span>`).join('')}</div>
          ${adopted && binding.knowledgeId === data.candidate.targetKnowledgeId ? `<p class="ks-label">Applied additions</p>${list(state.publication.candidate.changes.map(change => change.after))}<p class="ks-note">Recorded preview basis: ${esc(state.adoptionHistory.at(-1)?.previousVersion)} → ${esc(state.projectPin)}. The previous basis is retained.</p>` : ''}
          <details class="ks-source-details"><summary>Binding record</summary><dl class="ks-meta-list"><div><dt>Knowledge identity</dt><dd class="ks-break">${esc(binding.knowledgeId)}</dd></div><div><dt>Origin</dt><dd>${esc(binding.origin)}</dd></div></dl></details></div>
      </details>`).join('')}</div>
      <div class="ks-section ks-project-ai-decision"><h3>AI adaptation</h3><div class="ks-decision"><div><strong>Photo-view coverage</strong>${tag('AI-decided', 'blue')}</div><p>Front, back, edges and lit screen are an authored evidence-coverage proposal. They organize capture; they do not replace ecoATM criteria or supply missing physical observations.</p><p class="ks-note">Rationale: cover the declared appearance regions while recording unsupported observations separately. This remains an authored engineering default from the existing proposal.</p></div></div>
    </section>
    <section class="ks-section" id="changes"><h2>Project changes</h2>
      <p class="ks-note">Recorded requirement snapshots remain unchanged. Later refinements keep their feedback source and originating knowledge basis.</p>
      <div class="ks-table-scroll"><table class="ks-table"><thead><tr><th>Snapshot</th><th>Project refinement</th><th>Shared guidance</th></tr></thead><tbody>
      <tr><td>S1</td><td>Supplied upstream context, photo evidence and explicit human final approval.</td><td rowspan="3">Originating guidance remains pinned. Project decisions retain their own sources.</td></tr>
      <tr><td>S2 · CR-01</td><td>Two independent reviews, hidden peer opinions and eligible senior adjudication.</td></tr>
      <tr><td>S3 · CR-02</td><td>Per-phone delivery, immutable approved reports and retained pending peers.</td></tr>
      </tbody></table></div>
      <p class="ks-note">The review policy and delivery choices come from the project conversation. A reusable template does not authorize those choices.</p>
    </section>
    <section class="ks-section ks-shared-improvement"><div class="ks-section-title"><div><h2>Reusable improvement</h2><p>${esc(data.candidate.title)}</p></div>${tag('AI-suggested', 'blue')}</div><p>Refine the existing Integration Project guidance with explicit import provenance, supported mappings, missing-information handling and correction impact.</p><div class="ks-two-columns"><div><h3>Suitable for shared knowledge</h3><p>Source values and revisions, acquisition method, semantic equivalence and independent-assessment boundaries.</p></div><div><h3>Keep project choices local</h3>${list(data.candidate.scopeExclusions)}</div></div><div class="ks-action-row"><a class="ks-button ks-primary" href="${improvementUrl}">Review shared improvement <span aria-hidden="true">→</span></a><a class="ks-text-link" href="06-maintenance-evidence.html">View supporting evidence</a></div><p class="ks-note">Reviewing or saving shared guidance does not change these recorded requirements.</p></section>`;
}

function evidence(data) {
  return `${heading('A reusable improvement', 'Import provenance and semantic mapping')}
    <section class="ks-section"><h2>What the project revealed</h2><p class="ks-lead">${esc(data.candidate.trigger)}</p>
      <table class="ks-table"><thead><tr><th>Supplied information</th><th>Meaning to preserve</th><th>Project consequence</th></tr></thead><tbody>
      <tr><td>Published CPU / GPU profile</td><td>Public model specification.</td><td>Keep separate from an individual phone’s measured health.</td></tr>
      <tr><td>Supplier LCD test: Pass</td><td>The supplier’s named test and its method.</td><td>Keep ecoATM LCD classification unresolved until a supported mapping exists.</td></tr>
      <tr><td>No functional-test value</td><td>Unknown or not provided.</td><td>Do not convert absence into a positive observation.</td></tr>
      <tr><td>Supplier cosmetic grade</td><td>A prior appearance opinion.</td><td>Exclude it from the independent appearance assessor’s input basis.</td></tr>
      </tbody></table>
    </section>
    <section class="ks-section"><h2>Existing guidance already helps</h2><div class="ks-two-columns"><div><h3>Integration Project</h3><p>Already asks for the source, target, data mapping, authentication, synchronization and failure handling.</p></div><div><h3>Data Pipeline</h3><p>Already asks for transformations, data-quality checks and lineage.</p></div></div><p>The candidate makes the meaning and revision basis of imported values explicit within that existing guidance.</p></section>
    <section class="ks-section"><h2>Evidence retained</h2><div class="ks-evidence-reference"><strong>Galaxy upstream research and scope</strong><p>Source acquisition categories, supplier export semantics and the appearance-only boundary.</p><p class="ks-note">Project evidence and authored requirements analysis; no live supplier connection or production failure is asserted.</p></div><div class="ks-evidence-reference"><strong>Import provenance and semantic mapping</strong><p>Existing maintenance candidate with applicability, proposed fields and acceptance targets.</p><p class="ks-note">Prepared for review; production publication has not occurred.</p></div></section>
    <section class="ks-section"><h2>Keep project choices local</h2>${list(data.candidate.scopeExclusions)}</section>
    <a class="ks-button ks-primary" href="10-maintain.html?kind=engineering&amp;id=integration_project_template&amp;suggestion=galaxy">Review proposed revision</a>`;
}

function revision(data, state) {
  return `${heading(data.candidate.title, 'Proposed refinement of Integration Project guidance')}
    <div class="ks-version-line">${tag(`Base ${data.candidate.baseVersion}`)}<span aria-hidden="true">→</span>${tag(`Draft ${data.candidate.nextVersion}`, 'blue')}<span class="ks-note">Preview versions</span></div>
    <section class="ks-section"><table class="ks-table ks-diff"><thead><tr><th>Concern</th><th>Existing guidance</th><th>Proposed addition</th></tr></thead><tbody>${data.candidate.changes.map(change => `<tr><th scope="row">${esc(change.title)}</th><td>${esc(change.before)}</td><td class="ks-diff-added">${esc(change.after)}<p class="ks-note">Check: ${esc(change.validation)}</p></td></tr>`).join('')}</tbody></table></section>
    <section class="ks-section"><h2>Applicability</h2><p>Use when imported values support a decision, a report or an independent assessment. Keep the guidance independent of supplier names and product types.</p>${list(data.candidate.scopeExclusions)}</section>
    <section class="ks-section"><h2>Maintainer note</h2><label class="ks-label" for="draft-note">Explain a refinement or review concern</label><textarea class="ks-textarea" id="draft-note" data-action="draft-note" rows="3" placeholder="Add a note for this revision…"${state.publishedVersion ? ' disabled' : ''}>${esc(state.draftNote)}</textarea><div class="ks-action-row">${button('Save note', 'save-note', Boolean(state.publishedVersion), false)}<span class="ks-note">${state.publishedVersion ? 'The published snapshot is retained. Further changes require a new revision.' : 'Saving an edit invalidates checks for the previous draft.'}</span></div></section>
    <a class="ks-button ks-primary" href="08-publication.html">Open review</a>`;
}

function publication(data, state) {
  const hasChecks = state.checkedRevision === state.draftRevision && state.checks?.length > 0;
  const passing = hasChecks && state.checks.every(check => check.passed === true);
  const published = Boolean(state.publishedVersion);
  return `${heading('Review the Knowledge update', data.candidate.title)}
    <div class="ks-version-line">${tag(published ? 'Published in preview' : 'Maintenance draft', published ? 'green' : 'blue')}${tag(`Preview ${published ? state.publishedVersion : data.candidate.nextVersion}`)}<span class="ks-note">Draft revision ${esc(state.draftRevision)}</span></div>
    <section class="ks-section"><h2>Review scope</h2><div class="ks-two-columns"><div><h3>Reusable change</h3><p>Specify import origin, acquisition method, semantic mapping, unknown values and correction impact.</p></div><div><h3>Existing overlap</h3><p>Refines Integration Project and complements Data Pipeline guidance. It does not introduce a second competing import policy.</p></div></div></section>
    <section class="ks-section"><div class="ks-section-title"><h2>Checks</h2>${button('Run preview checks', 'run-checks', published)}</div>
      <p class="ks-note">Local structural and version checks against this authored candidate. Supplier interpretation validation and a trusted production checker are outside this preview.</p>
      <div class="ks-check-list">${data.candidate.checks.map(def => { const result = hasChecks && state.checks.find(check => check.id === def.id); return `<div class="ks-check"><span class="ks-check-icon ${result?.passed ? 'is-pass' : ''}" aria-hidden="true">${result?.passed ? '✓' : '–'}</span><div><strong>${esc(def.title)}</strong><p>${esc(result?.detail || def.detail)}</p></div>${tag(result ? (result.passed ? 'Passed' : 'Failed') : 'Not run', result?.passed ? 'green' : '')}</div>`; }).join('')}</div>
    </section>
    <section class="ks-section"><h2>Publish a version</h2><p>The published preview snapshot retains the reviewed draft and its check results. Existing project references keep their selected version.</p><div class="ks-action-row">${button(published ? 'Published in preview' : 'Publish in preview', 'publish', published || !passing, true)}<a class="ks-text-link" href="07-revision.html">Return to revision</a></div>${!published && !passing ? '<p class="ks-note">Run passing checks for the current draft to enable publication.</p>' : ''}</section>
    <section class="ks-section"><h2>Project versions stay stable</h2><table class="ks-table"><thead><tr><th>Project</th><th>Selected guidance</th><th>Update</th></tr></thead><tbody><tr><td>Galaxy Inspection</td><td>Integration Project · preview ${esc(state.projectPin)}</td><td>${published && state.projectPin !== state.publishedVersion ? 'New preview version available; not adopted.' : 'Selected version retained.'}</td></tr></tbody></table><a class="ks-text-link" href="09-reuse.html">Inspect subsequent use</a></section>
    <details class="ks-disclosure"><summary>Source material and shared publication</summary><p>This engineering-guidance publication does not publish the PDF or mark its clause interpretations reviewed. The source entry below has its own review, checks and publication record.</p></details>`;
}

function reuse(data, state) {
  const local = state.maintenance?.records?.[`engineering:${data.candidate.targetKnowledgeId}`]?.published?.at(-1);
  const localRefinement = local && data.candidate.changes.every(change => local.content?.guidance?.includes(change.after));
  const published = Boolean(state.publishedVersion);
  const adopted = !local && published && state.projectPin === state.publishedVersion;
  const refinementBasis = localRefinement ? `Local revision ${local.version}` : published && !local ? `Preview ${data.candidate.nextVersion}` : 'Proposed refinement';
  return `${heading('Knowledge in the next refinement', 'Same upstream request, explicit guidance versions')}
    <section class="ks-section"><h2>Input held constant</h2><blockquote class="ks-request">${esc(data.reuse.request)}</blockquote><p class="ks-note">${esc(data.reuse.inputId)} · Authored comparison using the same request. This is not a new model run.</p></section>
    <section class="ks-section"><h2>What the guidance adds</h2><div class="ks-two-columns ks-comparison"><div><div class="ks-column-heading"><h3>Existing guidance</h3>${tag(`Preview ${data.candidate.baseVersion}`)}</div>${list(data.reuse.before)}</div><div><div class="ks-column-heading"><h3>Refined guidance</h3>${tag(refinementBasis, 'blue')}</div>${list(data.reuse.after)}</div></div></section>
    <section class="ks-section"><h2>Project application record</h2><div class="ks-source-row"><div><strong>Galaxy Inspection</strong><p>Recorded Integration Project guidance: preview ${esc(state.projectPin)}</p></div>${tag(adopted ? 'Applied in preview' : 'Recorded version', adopted ? 'green' : '')}</div><p>AI selects and adapts applicable knowledge during requirements refinement. This page records the knowledge basis and changes; shared publication alone does not rewrite confirmed requirements.</p><details class="ks-disclosure" open><summary>Update impact</summary><table class="ks-table"><thead><tr><th>Reconsider</th><th>Preserve</th></tr></thead><tbody><tr><td>Upstream field contract; source/acquisition metadata; semantic mapping status; unknown handling; correction checks.</td><td>ecoATM source text, iPhone scope, independent-review policy, final approval and per-phone delivery.</td></tr></tbody></table></details>${adopted ? `<p class="ks-note">Recorded preview receipt: ${esc(state.adoptionHistory.at(-1)?.previousVersion)} → ${esc(state.projectPin)}. The publication snapshot and previous project basis are retained.</p>` : '<p class="ks-note">No later application record is present in this preview.</p>'}<a class="ks-text-link" href="05-project-adaptation.html">View project knowledge and adaptations →</a></section>
    <section class="ks-section"><h2>Trace the added requirement</h2><div class="ks-trace"><span>Integration guidance</span><span aria-hidden="true">→</span><span>Source + original value + mapping status</span><span aria-hidden="true">→</span><span>Upstream record contract</span><span aria-hidden="true">→</span><span>Mapping and correction checks</span></div><p class="ks-note">The comparison demonstrates changed guidance and a local version decision. Effectiveness, retrieval quality and execution results require a separate measured experiment.</p></section>`;
}

export function renderProjectStage(stage, data, state) {
  return `${stage === 5 ? '' : knowledgeBack}${({5:adaptation,6:evidence,7:revision,8:publication,9:reuse}[stage] || (() => ''))(data, state)}`;
}
