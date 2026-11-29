// Source documents and maintained interpretations remain distinct in this local preview.
import {domainSourceFiles} from './knowledge-home-view.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const array = value => Array.isArray(value) ? value : [];
const back = '<a class="ks-home-back" href="01-library.html?section=sources"><span aria-hidden="true">←</span> Domain sources</a>';
const viewUrl = (id, view) => `01-library.html?section=sources&source=${encodeURIComponent(id)}&view=${view}`;
const editUrl = id => `10-maintain.html?kind=source&id=${encodeURIComponent(id)}`;
const pill = text => `<span class="ks-tag">${esc(text)}</span>`;

function pdfUrl(source, state) {
  const value = state.sourceObjectUrls?.[source.id] || source.filePath;
  if (typeof value !== 'string') return '';
  if (/^blob:https?:\/\/[^\s"'<>]+$/i.test(value)) return value;
  return /^\.\.\/assets\/[a-zA-Z0-9_.%/-]+\.pdf$/i.test(value) ? value : '';
}

function sourceIdentity(source) {
  return `<dl class="ks-meta-list"><div><dt>Original file</dt><dd class="ks-break">${esc(source.fileName)}</dd></div><div><dt>Pages</dt><dd>${Number.isInteger(source.pages) && source.pages > 0 ? source.pages : 'Not recorded'}</dd></div><div><dt>SHA-256</dt><dd class="ks-break">${esc(source.sha256 || 'Not recorded')}</dd></div>${source.uploadedAt ? `<div><dt>Added</dt><dd>${esc(source.uploadedAt)}</dd></div>` : ''}</dl>`;
}

function sourceView(source, state, sources) {
  const url = pdfUrl(source, state);
  const bundledPreview = domainSourceFiles.find(item => item.id === source.id && item.filePath === url);
  const previewUrl = bundledPreview && url.replace(/\.pdf$/i, '-page-01.svg');
  const previous = source.replacesId && sources.find(item => item.id === source.replacesId);
  const preview = previewUrl ? `<figure class="km-source-figure"><figcaption><strong>First-page preview</strong><span>Open PDF to read all ${esc(source.pages)} pages</span></figcaption><a href="${esc(url)}" target="_blank" rel="noopener" aria-label="Open ${esc(source.title)} original PDF"><img class="km-source-preview km-source-image" src="${esc(previewUrl)}" alt="First page of ${esc(source.title)}" /></a></figure>` : url ? `<iframe class="km-source-preview" src="${esc(url)}#toolbar=0" title="${esc(source.title)} original PDF"></iframe>` : '<div class="ks-empty km-source-unavailable"><h2>PDF unavailable</h2><p>Reopen this source where its original file was saved.</p></div>';
  return `<div class="km-source-layout"><section class="km-source-info"><h2>Original document</h2><p>${esc(source.description || 'Uploaded reference material.')}</p>${sourceIdentity(source)}${source.replacesId ? `<p class="ks-note">New source revision of ${previous ? `<a class="ks-text-link" href="${esc(viewUrl(previous.id,'source'))}">${esc(previous.title)}</a>` : esc(source.replacesId)}. The earlier file is retained.</p>` : ''}${url ? `<a class="ks-button" href="${esc(url)}" target="_blank" rel="noopener">Open PDF <span aria-hidden="true">↗</span></a>` : '<p class="ks-note">The original PDF is not available in this page. Its recorded identity is retained.</p>'}</section>${preview}</div>`;
}

function savedInterpretation(snapshot) {
  const content = snapshot.content || {};
  return `<section class="ks-section km-saved-interpretation"><div class="ks-title-row"><h2>Saved interpretation</h2>${pill(`Local revision ${snapshot.version ?? snapshot.revision ?? ''}`)}</div>${content.title ? `<h3>${esc(content.title)}</h3>` : ''}${[
    ['Applicability',content.applicability], ['Interpretation',content.guidance], ['Checks',content.validation], ['Boundaries',content.exclusions],
  ].filter(([,value]) => value).map(([label,value]) => `<section class="km-reading-section"><h3>${label}</h3><p class="km-prose">${esc(value)}</p></section>`).join('')}<p class="ks-note">This local interpretation is separate from the original PDF and the native source-review record.</p></section>`;
}

function interpretationView(data, source, snapshots, url) {
  const original = data.document?.id === source.id ? data.document : null;
  const clauses = array(original?.clauses);
  const latest = snapshots.at(-1);
  const header = latest ? savedInterpretation(latest) : original ? `<section class="ks-section"><h2>Interpretation scope</h2><p>${esc(original.scope)}</p><p class="ks-note">Authored interpretation · Native interpretation: ${esc(original.interpretationStatus || 'Not recorded')}</p></section>` : `<section class="ks-empty"><h2>No interpretation yet</h2><p>The original document is retained. Add an interpretation with its applicability and checks.</p><a class="ks-button" href="${esc(editUrl(source.id))}">Edit interpretation</a></section>`;
  if (!clauses.length) return header;
  return `${header}<section class="ks-section"><div class="ks-title-row"><h2>Original clause records</h2>${pill(`${clauses.length} clauses`)}</div><p class="ks-note">Source excerpts and their recorded project interpretations are retained independently of local shared-interpretation edits. Native interpretation: ${esc(original.interpretationStatus || 'Not recorded')}</p><p class="ks-note">Galaxy policies for human final approval, device scope and review count are project decisions, not supplier requirements.</p><div class="ks-clause-list">${clauses.map(clause => `<article class="ks-clause"><header class="ks-clause-heading"><div><h3>${esc(clause.title || clause.id)}</h3><p class="ks-muted">${url ? `<a class="ks-text-link" href="${esc(url)}#page=${esc(clause.page)}" target="_blank" rel="noopener">Original page ${esc(clause.page)} ↗</a>` : `Original page ${esc(clause.page)}`} · ${esc(clause.id)}</p></div>${pill(clause.status || 'Not recorded')}</header><div class="ks-compare-grid"><section class="ks-source-excerpt"><h3>Source excerpt</h3><blockquote class="km-prose">${esc(clause.sourceExcerpt)}</blockquote>${clause.excerptNote ? `<p class="ks-note">${esc(clause.excerptNote)}</p>` : ''}</section><section class="ks-interpretation"><h3>Recorded project interpretation</h3><p>${esc(clause.interpretation)}</p><p class="ks-note">Evidence: ${esc(clause.evidenceOwner)}</p></section></div></article>`).join('')}</div></section>`;
}

function historyView(source, snapshots) {
  return `<section class="ks-section"><h2>Original source snapshot</h2>${sourceIdentity(source)}<p class="ks-note">The original file is retained. Interpretation revisions do not replace it.</p></section><section class="ks-section"><h2>Interpretation history</h2>${snapshots.length ? `<div class="km-history">${[...snapshots].reverse().map(snapshot => `<article class="km-history-item"><header class="ks-title-row"><h3>Local revision ${esc(snapshot.version ?? snapshot.revision ?? '')}</h3>${pill('Saved in preview')}</header><p>${esc(snapshot.content?.reason || 'No revision note recorded.')}</p><details class="ks-source-details"><summary>Read retained interpretation</summary>${snapshot.content?.title ? `<h3>${esc(snapshot.content.title)}</h3>` : ''}<p class="km-prose">${esc(snapshot.content?.guidance)}</p></details></article>`).join('')}</div>` : '<p class="ks-muted">No locally saved interpretation versions.</p>'}</section>`;
}

export function renderDomainWorkspace(data, state = {}) {
  const sources = [...domainSourceFiles,...array(state.uploadedSources)];
  const sourceId = state.domainSourceId || 'source.ecoatm';
  const source = sources.find(item => item.id === sourceId);
  if (!source) return `${back}<div class="ks-empty"><h1>Source not found</h1><p>Return to Domain sources to choose an available document.</p></div>`;
  const view = ['source','interpretation','history'].includes(state.sourceView) ? state.sourceView : 'source';
  const snapshots = array(state.maintenance?.records?.[`source:${source.id}`]?.published);
  const url = pdfUrl(source,state);
  return `${back}<header class="ks-page-heading km-detail-heading"><div><h1>${esc(source.title)}</h1><p class="ks-note">${esc(source.usage || 'Uploaded source')}</p></div><div class="ks-heading-actions"><button type="button" class="ks-button" data-action="upload-source" data-replaces-id="${esc(source.id)}">Add source revision</button><a class="ks-button ks-primary" href="${esc(editUrl(source.id))}">Edit interpretation</a></div></header><nav class="km-detail-tabs" aria-label="Source views">${[['source','Source'],['interpretation','Interpretation'],['history','History']].map(([key,label]) => `<a href="${esc(viewUrl(source.id,key))}"${view === key ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav><div class="km-domain-content">${view === 'source' ? sourceView(source,state,sources) : view === 'interpretation' ? interpretationView(data,source,snapshots,url) : historyView(source,snapshots)}</div>`;
}
