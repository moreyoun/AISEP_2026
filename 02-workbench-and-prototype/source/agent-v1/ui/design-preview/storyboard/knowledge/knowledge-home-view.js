// Knowledge information architecture for the authored review preview.
// Available files and project adaptations are not shared publication receipts.
import {renderProjectIndex} from './knowledge-project-list-view.js';
const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const route = section => `01-library.html?section=${section}`;
const arrow = '<span aria-hidden="true">→</span>';
const icons = {
  engineering: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 17.5h7M17.5 14v7"/>',
  sources: '<path d="M6 3h8l5 5v13H6zM14 3v6h5M9 13h7M9 17h5"/>',
  projects: '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10H3zM8 12h8M8 16h5"/>',
};

export const domainSourceFiles = [
  {
    id: 'source.ecoatm', title: 'ecoATM RPG Triage Grading Standards',
    fileName: 'ecoATM RPG Triage Grading Standards - LVL grades External Generic.pdf',
    filePath: '../assets/ecoatm-standard.pdf', pages: 9,
    sha256: 'b4fef4fdc392117f9f462f93f26d43bded2a05a3b1fb028618603ed2ef877b99',
    description: 'Supplier criteria referenced by the Galaxy appearance-inspection case.',
    usage: 'Galaxy reference',
  },
  {
    id: 'source.ctia', title: 'CTIA Wireless Device Grading Criteria',
    fileName: 'CTIA_Wireless_Device_Grading_Scales_Criteria_and_Definitions_V5.pdf',
    filePath: '../assets/ctia-grading-v5.pdf', pages: 45,
    sha256: '71fcac636348e2d97b2d2f0a7fde518e1ed1b9ccb811dcb9187e149bb2c31f89',
    description: 'Industry grading reference. Not selected for the Galaxy case.',
    usage: 'Reference only',
  },
];

export function knowledgeSectionHeading(title) {
  return `<a class="ks-home-back" href="01-library.html"><span aria-hidden="true">←</span> Knowledge</a><header class="ks-page-heading"><h1>${esc(title)}</h1></header>`;
}

export function renderKnowledgeHome(data, state = {}) {
  const newEngineering = Object.values(state.maintenance?.records || {}).filter(record => record.kind === 'engineering' && record.base === null && (record.published?.length || record.draft?.title?.trim())).length;
  const sections = [
    {id:'engineering', title:'Engineering knowledge', count:`${(data.globalCatalog || data.catalog || []).length + newEngineering} entries`, description:'Reusable guidance for building software.', examples:['Integration Project','Data Model','Test Plan'], action:'Browse knowledge'},
    {id:'sources', title:'Domain sources', count:`${domainSourceFiles.length + (state.uploadedSources || []).length} documents`, description:'Standards and reference material for a domain.', examples:['ecoATM Grading Standards','CTIA Device Grading Criteria'], action:'Browse sources'},
    {id:'projects', title:'Project adaptations', count:'1 project', description:'Knowledge selected and adapted for each project.', examples:['Galaxy Inspection','iPhone appearance inspection','Upstream handoff and human review'], action:'Browse projects'},
  ];
  return `<div class="ks-knowledge-home"><header class="ks-page-heading"><h1>Knowledge</h1></header><div class="ks-home-sections">${sections.map(section => `<a class="ks-home-section" href="${route(section.id)}"><div class="ks-home-section-top"><svg viewBox="0 0 24 24" aria-hidden="true">${icons[section.id]}</svg><span class="ks-home-count">${esc(section.count)}</span></div><h2>${esc(section.title)}</h2><p class="ks-home-description">${esc(section.description)}</p><ul class="ks-home-examples">${section.examples.map(example => `<li>${esc(example)}</li>`).join('')}</ul><span class="ks-home-open">${esc(section.action)} ${arrow}</span></a>`).join('')}</div></div>`;
}

export function renderDomainSources(state = {}) {
  const sources = [...domainSourceFiles,...(state.uploadedSources || [])];
  return `${knowledgeSectionHeading('Domain sources')}<div class="km-section-tools"><span class="ks-note">${sources.length} documents</span><button class="ks-button ks-button-primary" type="button" data-action="upload-source">Upload PDF</button></div><div class="ks-source-files">${sources.map(source => {
    const published = source.id === 'source.ecoatm' && state.sourcePublication?.sourceDocument;
    const versions = state.maintenance?.records?.[`source:${source.id}`]?.published || [];
    const fileUrl = state.sourceObjectUrls?.[source.id] || source.filePath;
    const detail = `01-library.html?section=sources&source=${encodeURIComponent(source.id)}`;
    return `<article class="ks-source-file"><div class="ks-file-icon"><svg viewBox="0 0 24 24" aria-hidden="true">${icons.sources}</svg></div><div class="ks-source-file-content"><header><h2><a class="km-title-link" href="${detail}">${esc(source.title)}</a></h2><span class="ks-tag">${esc(source.usage)}</span></header><p>${esc(source.description)}</p><div class="ks-file-meta"><span>PDF · ${source.pages ? `${esc(source.pages)} pages` : 'Page count not recorded'}</span><span>${published ? 'Published in preview' : 'Source file'}</span>${versions.length ? `<span>Interpretation · local revision ${esc(versions.at(-1).version)}</span>` : ''}</div><details class="ks-source-details"><summary>File identity</summary><dl class="ks-meta-list"><div><dt>Original file</dt><dd class="ks-break">${esc(source.fileName)}</dd></div><div><dt>SHA-256</dt><dd class="ks-break">${esc(source.sha256)}</dd></div></dl></details><div class="ks-action-row"><a class="ks-button" href="${detail}">View source ${arrow}</a><a class="ks-text-link" href="${detail}&view=interpretation">Interpretation ${arrow}</a>${fileUrl ? `<a class="ks-text-link" href="${esc(fileUrl)}" target="_blank" rel="noopener">Open PDF ${arrow}</a>` : ''}</div></div></article>`;
  }).join('')}</div>`;
}

export function renderProjectAdaptations(data, state = {}) {
  return renderProjectIndex(data,state);
}
