// Independent Knowledge review pages. This renderer does not publish or adopt records.
import {renderKnowledgeHome, renderDomainSources, renderProjectAdaptations, knowledgeSectionHeading} from './knowledge-home-view.js';
import {engineeringEntries} from './knowledge-maintenance-data.js';
import {renderDomainWorkspace} from './knowledge-domain-view.js';
const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const list = values => Array.isArray(values) ? values : values ? [values] : [];
const pill = (label, tone = '') => `<span class="ks-tag ${tone ? `ks-tag-${tone}` : ''}">${escape(label)}</span>`;
const link = (href, label) => `<a class="ks-text-link" href="${escape(href)}">${escape(label)} <span aria-hidden="true">→</span></a>`;
const sourceStatus = status => ({pending_review: 'Awaiting source review', reviewed: 'Reviewed', published: 'Published'}[status] || status || 'Awaiting source review');

function pageHeading(title, description, action = '') {
  return `<header class="ks-page-heading"><div><h1>${escape(title)}</h1>${description ? `<p class="ks-lead">${escape(description)}</p>` : ''}</div>${action}</header>`;
}

function sourceDetails(record) {
  const path = typeof record.sourcePath === 'string' ? record.sourcePath.trim() : '';
  const text = typeof record.sourceText === 'string' ? record.sourceText : '';
  const sections = list(record.sourceSections).filter(section => typeof section?.text === 'string' && section.text.trim());
  if (!path && !text.trim() && !sections.length) return '';
  const content = sections.length ? sections.map(section => `<section class="ks-section"><h3>${escape(section.title)}</h3>${section.displayTranslation ? '<p class="ks-note">English display translation · original text retained in the source snapshot.</p>' : ''}<pre>${escape(section.text)}</pre></section>`).join('') : text.trim() ? `<pre>${escape(text)}</pre>` : '';
  return `<details class="ks-source-details"><summary>Source record</summary><dl class="ks-meta-list"><div><dt>Identity</dt><dd>${escape(record.registryId || record.id)}</dd></div>${path ? `<div><dt>File</dt><dd class="ks-break">${escape(path)}</dd></div>` : ''}${record.sourceHash ? `<div><dt>SHA-256</dt><dd class="ks-break">${escape(record.sourceHash)}</dd></div>` : ''}<div><dt>Version basis</dt><dd>${record.version ? `Preview ${escape(record.version)} · authored story binding` : 'Current source snapshot · no published version asserted'}</dd></div>${record.consumption ? `<div><dt>Registry use</dt><dd>${escape(record.consumption)}</dd></div>` : ''}${record.sourceStatus ? `<div><dt>Source status</dt><dd>${escape(record.sourceStatus)}</dd></div>` : ''}</dl></details>${content ? `<details class="ks-source-details ks-full-source"><summary>Read source content</summary>${content}</details>` : ''}`;
}

function publishedSourceDetails(record) {
  const document = record.sourceDocument;
  return `<section class="ks-section"><h3>Published source snapshot</h3><dl class="ks-meta-list"><div><dt>Original file</dt><dd>${escape(document.fileName)}</dd></div><div><dt>Pages</dt><dd>${escape(document.pages)}</dd></div><div><dt>SHA-256</dt><dd class="ks-break">${escape(document.sha256)}</dd></div><div><dt>Preview review</dt><dd>Reviewed in preview</dd></div><div><dt>Native interpretation</dt><dd>${escape(document.interpretationStatus || 'Pending review')}</dd></div></dl></section><section class="ks-section ks-soft-rule"><h3>Reuse boundary</h3><p>The supplier clauses and their evidence requirements are retained. iPhone scope, Galaxy roles and the review count remain project-specific.</p></section><details class="ks-source-details"><summary>Original excerpts and interpretations</summary>${list(document.clauses).map(clause => `<section class="ks-section"><h3>${escape(clause.title || clause.id)}</h3><p class="ks-muted">Original page ${escape(clause.page)} · ${escape(clause.id)}</p><blockquote>${escape(clause.sourceExcerpt)}</blockquote>${clause.excerptNote ? `<p class="ks-muted">${escape(clause.excerptNote)}</p>` : ''}<p>${escape(clause.interpretation)}</p><p class="ks-muted">Recorded interpretation: ${escape(sourceStatus(clause.status))}</p></section>`).join('')}</details>`;
}

function integrationPublicationDetails(data, state) {
  if (!state.publishedVersion || !state.publication?.candidate) return '';
  const publishedCandidate = state.publication.candidate;
  return `<section class="ks-section"><h3>Published additions</h3><p class="ks-muted">${escape(publishedCandidate.title)} · published in this preview</p>${list(state.publication?.candidate?.changes).map(change => `<section class="ks-section"><h3>${escape(change.title)}</h3><p>${escape(change.after)}</p></section>`).join('')}</section><details class="ks-source-details"><summary>Version history</summary><dl class="ks-meta-list"><div><dt>${escape(state.publishedVersion)}</dt><dd>Published in preview · import provenance and semantic mapping.</dd></div><div><dt>${escape(publishedCandidate.baseVersion)}</dt><dd>Retained original guidance · source and target systems, mapping, authentication, synchronization and failure handling.</dd></div><div><dt>Galaxy project pin</dt><dd>${escape(state.projectPin)} · changes only after project adoption.</dd></div></dl></details>`;
}

function renderLibrary(data, state) {
  const storyVersions = new Map(list(data.catalog).map(entry => [entry.id, entry.version]));
  const catalog = engineeringEntries(data,state).map(entry => {
    const version = storyVersions.get(entry.id) || entry.version;
    return entry.id === 'integration_project_template' && state.publishedVersion ? {...entry, version: state.publishedVersion, previewPublication: true} : {...entry, version};
  });
  const query = String(state.catalogQuery || '').trim().toLowerCase();
  const filter = state.catalogType || 'all';
  const types = [...new Set(catalog.map(item => item.category || item.type).filter(Boolean))].sort();
  const visible = catalog.filter(item => (state.showArchived || !item.archived) && (filter === 'all' || item.type === filter || item.category === filter) && (!query || `${item.title} ${item.type} ${item.category || ''} ${item.description} ${item.appliesWhen} ${item.usedFor}`.toLowerCase().includes(query)));
  const selected = visible.find(item => item.id === state.selectedEntry) || visible[0];
  const options = types.map(type => `<option value="${escape(type)}"${filter === type ? ' selected' : ''}>${escape(type)}</option>`).join('');
  return `${knowledgeSectionHeading('Engineering knowledge')}
    <div class="km-section-tools"><button class="ks-text-link km-text-button" type="button" data-action="toggle-archived" aria-pressed="${state.showArchived === true}">${state.showArchived ? 'Hide archived' : 'Show archived'}</button><a class="ks-button ks-button-primary" href="10-maintain.html?kind=engineering&new=1">Add knowledge</a></div>
    <div class="ks-library-layout">
      <section class="ks-catalog" aria-label="Shared knowledge entries">
        <div class="ks-catalog-tools"><label class="ks-search"><span class="visually-hidden">Search knowledge</span><input type="search" data-action="catalog-search" placeholder="Search knowledge" value="${escape(state.catalogQuery || '')}" autocomplete="off"></label><label class="ks-filter"><span class="visually-hidden">Knowledge category</span><select data-action="catalog-filter"><option value="all">All categories</option>${options}</select></label></div>
        <p class="ks-result-count" role="status">${visible.length} ${visible.length === 1 ? 'entry' : 'entries'}</p>
        <div class="ks-entry-list">${visible.length ? visible.map(item => `<button type="button" class="ks-entry${selected?.id === item.id ? ' is-selected' : ''}" data-action="select-entry" data-id="${escape(item.id)}" aria-pressed="${selected?.id === item.id}"><span class="ks-entry-title">${escape(item.title)}</span><span class="ks-entry-type">${escape(item.category || item.type)}</span><span class="ks-entry-summary">${escape(item.description)}</span></button>`).join('') : '<div class="ks-empty"><h2>No matching knowledge</h2><p>Try another name or choose All knowledge.</p></div>'}</div>
      </section>
      <article class="ks-library-detail" aria-label="Selected knowledge">
      ${selected ? `<div class="ks-detail-kicker">${escape(selected.category || selected.type)}</div><div class="ks-title-row"><h2>${escape(selected.title)}</h2>${pill(selected.archived ? 'Archived' : selected.isDraft ? 'Draft' : selected.localVersion ? `Local revision ${selected.localVersion}` : selected.version ? `Preview ${selected.version}` : 'Source record')}</div><div class="km-entry-actions"><a class="ks-button ks-button-primary" href="10-maintain.html?kind=engineering&id=${encodeURIComponent(selected.id)}"${selected.archived ? ' aria-disabled="true"' : ''}>Edit knowledge</a><a class="ks-text-link" href="10-maintain.html?kind=engineering&id=${encodeURIComponent(selected.id)}&view=history">Version history</a><button class="ks-text-link km-text-button" data-action="archive-entry" data-kind="engineering" data-id="${escape(selected.id)}">${selected.archived ? 'Restore' : 'Archive'}</button></div>${selected.previewPublication || selected.sourceDocument ? `<p>${pill('Published in preview', 'success')}</p>` : ''}<p class="ks-detail-intro">${escape(selected.description)}</p><section class="ks-section"><h3>Applies when</h3><p>${escape(selected.appliesWhen)}</p></section><section class="ks-section"><h3>${selected.maintainedContent ? 'Maintained guidance' : 'What it provides'}</h3><div class="km-prose">${escape(selected.usedFor)}</div></section>${selected.maintainedContent ? `<section class="ks-section"><h3>Validation criteria</h3><p class="km-prose">${escape(selected.maintainedContent.validation)}</p></section>` : ''}${selected.sourceDocument ? publishedSourceDetails(selected) : `<section class="ks-section ks-soft-rule"><h3>Project use</h3><p>AI selects and adapts applicable guidance. Project records retain the knowledge basis used for that requirements revision.</p></section>${selected.id === 'integration_project_template' ? integrationPublicationDetails(data, state) : ''}${sourceDetails(selected)}`}${selected.id === 'integration_project_template' && !selected.maintenanceRecord?.suggestionLoaded ? '<div class="km-library-suggestion"><div><span class="ks-tag ks-tag-blue">Suggested improvement</span><p>Import provenance and semantic mapping</p></div><a class="ks-text-link" href="10-maintain.html?kind=engineering&id=integration_project_template&suggestion=galaxy">Review changes →</a></div>' : ''}${list(data.bindings).some(binding => binding.knowledgeId === selected.id) ? `<div class="ks-next-link">${link('04-selection.html', 'See the Galaxy selection')}</div>` : ''}` : '<p class="ks-muted">Choose an entry to inspect its guidance.</p>'}
      </article>
    </div>`;
}

function renderSource(data, state) {
  const document = data.document || {};
  const reviewed = Boolean(state.sourceReviewed);
  const stages = [
    ['Project attachment', 'Available', 'The original file is retained with its source identity.'],
    ['Clause interpretation', reviewed ? 'Reviewed in preview' : 'Awaiting review', 'The interpretation is separate from the original PDF.'],
    ['Project application', 'Linked in preview', 'The AI-selected project adaptation records the applicable clauses and their review status.'],
    ['Shared publication', state.sourcePublication ? 'Published in preview' : 'Not published', state.sourcePublication ? 'A separate local source snapshot is retained. Production Knowledge is unchanged.' : 'A project attachment does not create a shared library version.'],
  ];
  return `<a class="ks-home-back" href="01-library.html?section=sources"><span aria-hidden="true">←</span> Domain sources</a>${pageHeading('Project source', 'Galaxy Inspection')}
    <div class="ks-source-layout"><article class="ks-document-sheet"><div class="ks-document-mark" aria-hidden="true"><svg viewBox="0 0 44 52" fill="none"><path d="M8 2h20l12 12v34a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="1.5"/><path d="M28 2v12h12M14 25h18M14 32h18M14 39h11" stroke="currentColor" stroke-width="1.5"/></svg></div><p class="ks-detail-kicker">Supplied document</p><h2>${escape(document.title)}</h2><p class="ks-muted ks-break">${escape(document.fileName)}</p><div class="ks-inline-meta"><span>PDF</span><span>${escape(document.pages)} pages</span>${pill('Project attachment')}</div><div class="ks-next-link">${link(document.filePath, 'Open original PDF')}</div><section class="ks-section"><h3>Purpose</h3><p>Use the applicable ecoATM criteria to inspect iPhone appearance. Hardware information and functional-test results arrive from the upstream agent.</p></section><section class="ks-section ks-soft-rule"><h3>Source remains intact</h3><p>Project interpretation records applicability and evidence needs. It does not rewrite the supplier standard.</p></section><details class="ks-source-details"><summary>File identity</summary><dl class="ks-meta-list"><div><dt>SHA-256</dt><dd class="ks-break">${escape(document.sha256)}</dd></div><div><dt>Original</dt><dd>${escape(document.fileName)}</dd></div></dl></details></article>
    <aside class="ks-source-status" aria-label="Source participation"><h2>Source status</h2><ol class="ks-status-list">${stages.map(([title,status,description],index) => `<li><span class="ks-status-index" aria-hidden="true">${String(index + 1).padStart(2,'0')}</span><div><div class="ks-title-row"><h3>${escape(title)}</h3>${pill(status, index === 0 || index === 1 && reviewed ? 'success' : '')}</div><p>${escape(description)}</p></div></li>`).join('')}</ol><div class="ks-next-link">${link('03-interpretation.html','Review applicable clauses')}</div></aside></div>`;
}

function renderInterpretation(data, state) {
  const document = data.document || {};
  const reviewed = Boolean(state.sourceReviewed);
  const reviewAction = `<div class="ks-heading-actions">${pill(reviewed ? 'Reviewed in preview' : 'Review pending', reviewed ? 'success' : 'warning')}<button type="button" class="ks-button${reviewed ? '' : ' ks-button-primary'}" data-action="review-source"${reviewed ? ' disabled' : ''}>${reviewed ? 'Review recorded' : 'Review in preview'}</button></div>`;
  return `<a class="ks-home-back" href="02-source.html"><span aria-hidden="true">←</span> ecoATM source</a>${pageHeading('Applicable clauses', 'ecoATM · Galaxy iPhone appearance inspection', reviewAction)}
    <div class="ks-evidence-key" aria-label="Evidence responsibilities"><span><i class="ks-key-dot ks-key-visual"></i>Appearance photos</span><span><i class="ks-key-dot ks-key-upstream"></i>Upstream results</span><span><i class="ks-key-dot ks-key-physical"></i>Physical or calibrated evidence</span></div>
    <div class="ks-clause-list">${list(document.clauses).map(clause => `<article class="ks-clause"><header class="ks-clause-heading"><div><h2>${escape(clause.title || clause.id)}</h2><p class="ks-muted">Page ${escape(clause.page)} · ${escape(clause.id)}</p></div>${pill(clause.evidenceOwner)}</header><div class="ks-compare-grid"><section class="ks-source-excerpt"><h3>Source excerpt</h3><blockquote>${escape(clause.sourceExcerpt)}</blockquote>${clause.excerptNote ? `<p class="ks-muted">${escape(clause.excerptNote)}</p>` : '<p class="ks-muted">Selected source excerpt; consult the original page for its full context.</p>'}</section><section class="ks-interpretation"><h3>Project interpretation</h3><p>${escape(clause.interpretation)}</p><p class="ks-clause-state">Recorded interpretation: ${escape(sourceStatus(clause.status))}</p></section></div></article>`).join('')}</div>
    <section class="ks-section ks-adoption-bar"><div><h2>Galaxy application</h2><p>This source is linked to the authored appearance-inspection adaptation. Its clauses and interpretation review keep their own records.</p></div><a class="ks-text-link" href="05-project-adaptation.html">View project adaptation →</a></section>`;
}

function renderSelection(data, state) {
  const bindings = list(data.bindings);
  return `<a class="ks-home-back" href="05-project-adaptation.html"><span aria-hidden="true">←</span> Galaxy knowledge</a>${pageHeading('Engineering knowledge', 'AI-selected guidance and its contribution to Galaxy Inspection.')}
    <div class="ks-selection-summary"><span>${bindings.length} selected entries</span><span>AI-selected project bindings</span><span>Business decisions keep their own sources</span></div>
    <div class="ks-binding-list">${bindings.map((binding,index) => {
      const integration = binding.knowledgeId === 'integration_project_template';
      const version = integration ? state.projectPin || binding.version : binding.version;
      const adoptedAdditions = integration && state.publishedVersion && version === state.publishedVersion;
      return `<article class="ks-binding"><header class="ks-binding-heading"><span class="ks-row-number">${String(index + 1).padStart(2,'0')}</span><div><h2>${escape(binding.title)}</h2><p class="ks-muted">${escape(binding.why)}</p></div>${pill(version)}</header><div class="ks-binding-content"><section><h3>Selected guidance</h3><p>${escape(binding.selectedGuidance)}</p></section><section><h3>Galaxy adaptation</h3><p>${escape(binding.projectAdaptation)}</p></section></div>${adoptedAdditions ? `<section class="ks-section ks-soft-rule"><h3>Additional obligations from ${escape(version)}</h3><ul>${list(state.publication?.candidate?.changes).map(change => `<li><strong>${escape(change.title)}.</strong> ${escape(change.after)}</li>`).join('')}</ul></section>` : ''}<div class="ks-binding-targets"><span>Connects to</span>${list(binding.targets).map(target => pill(target)).join('')}</div><details class="ks-source-details"><summary>Binding source</summary><dl class="ks-meta-list"><div><dt>Knowledge identity</dt><dd>${escape(binding.knowledgeId)}</dd></div><div><dt>Origin</dt><dd>${escape(binding.origin)}</dd></div><div><dt>Project version</dt><dd>${escape(version)}</dd></div></dl></details></article>`;
    }).join('')}</div>
    <div class="ks-next-link">${link('05-project-adaptation.html','Inspect the project adaptation')}</div>`;
}

export function renderLibraryStage(stage, data, state = {}) {
  if (stage === 1) {
    if (state.librarySection === 'engineering') return renderLibrary(data, state);
    if (state.librarySection === 'sources') return state.domainSourceId ? renderDomainWorkspace(data,state) : renderDomainSources(state);
    if (state.librarySection === 'projects') return renderProjectAdaptations(data,state);
    return renderKnowledgeHome(data,state);
  }
  if (stage === 2) return renderSource(data, state);
  if (stage === 3) return renderInterpretation(data, state);
  if (stage === 4) return renderSelection(data, state);
  throw new RangeError(`Knowledge library stage ${stage} is not supported.`);
}

export function renderSourcePublication(data, state = {}) {
  const document = data.document || {};
  const checks = list(state.sourceChecks);
  const published = state.sourcePublication;
  const ready = state.sourceReviewed === true && checks.length > 0 && checks.every(check => check.passed === true);
  return `<details class="ks-section ks-source-publication" open><summary><span>ecoATM source entry</span> ${pill(published ? 'Published in preview' : 'Separate source review', published ? 'success' : '')}</summary>
    <div class="ks-section"><p>The supplier document and its interpretation form a source entry. The Integration guidance revision is a separate engineering entry.</p>
      <dl class="ks-meta-list"><div><dt>Source</dt><dd>${escape(document.title)} · ${escape(document.pages)} pages</dd></div><div><dt>Interpretation review</dt><dd>${state.sourceReviewed ? 'Reviewed in this preview' : 'Awaiting preview review'}</dd></div><div><dt>Native source status</dt><dd>${escape(document.interpretationStatus || 'Pending review')}</dd></div><div><dt>Shared scope</dt><dd>Retain original clauses and evidence requirements. iPhone scope and Galaxy roles remain project adaptations.</dd></div></dl>
      ${!state.sourceReviewed ? `<p class="ks-soft-rule">${link('03-interpretation.html', 'Review source interpretation first')}</p>` : ''}
      ${checks.length ? `<ul class="ks-check-list">${checks.map(check => `<li><div class="ks-title-row"><h3>${escape(check.title)}</h3>${pill(check.passed ? 'Passed locally' : 'Needs attention', check.passed ? 'success' : 'warning')}</div><p>${escape(check.detail)}</p></li>`).join('')}</ul>` : '<p class="ks-muted">Source preview checks have not run.</p>'}
      <div class="ks-heading-actions"><button type="button" class="ks-button" data-action="run-source-checks"${published ? ' disabled' : ''}>Run source preview checks</button><button type="button" class="ks-button ks-button-primary" data-action="publish-source"${!ready || published ? ' disabled' : ''}>${published ? 'Source published in preview' : 'Publish source in preview'}</button></div>
      <p class="ks-muted">These local checks inspect record structure and the preview review action. They do not execute a trusted semantic checker or publish production Knowledge.</p>
      ${published ? `<section class="ks-section ks-soft-rule"><h3>Source publication receipt</h3><dl class="ks-meta-list"><div><dt>Preview version</dt><dd>${escape(published.previewVersion)}</dd></div><div><dt>Document identity</dt><dd class="ks-break">${escape(published.sourceDocument?.sha256)}</dd></div><div><dt>Review scope</dt><dd>Local preview</dd></div><div><dt>Project selection</dt><dd>${state.sourceAdopted ? 'Selected in preview; unchanged by publication' : 'Not selected; unchanged by publication'}</dd></div><div><dt>Engineering pin</dt><dd>${escape(state.projectPin)} · unchanged by source publication</dd></div></dl></section>` : ''}
    </div></details>`;
}
