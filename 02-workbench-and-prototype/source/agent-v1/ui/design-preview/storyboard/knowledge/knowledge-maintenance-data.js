import {domainSourceFiles} from './knowledge-home-view.js';

export const maintenanceKey = (kind, id) => `${kind}:${id}`;
const text = value => String(value || '');
const sourceText = entry => entry.sourceText || (entry.sourceSections || []).map(section => `${section.title}\n${section.text}`).join('\n\n');
// Authored shared interpretation; human final approval remains a Galaxy project policy.
const sharedSourceInterpretations = {
  'clause.ecoatm.mechanical-n':'Photos can support visible damage findings for the same phone and evidence revision. Physical predicates and source exceptions remain explicit.',
};

export function engineeringSeed(entry = {}) {
  const gates = (entry.sourceSections || []).filter(section => /gate|check|acceptance|validation/i.test(section.title)).map(section => `${section.title}\n${section.text}`).join('\n\n');
  return {title:text(entry.title), applicability:text(entry.appliesWhen), guidance:sourceText(entry), validation:gates, exclusions:'', reason:''};
}

export function sourceSeed(data, state, id) {
  const source = [...domainSourceFiles, ...(state.uploadedSources || [])].find(item => item.id === id);
  if (!source) return null;
  const document = data.document?.id === id ? data.document : null;
  return {
    title:source.title,
    applicability:document ? 'Wireless-device appearance assessment using the supplied supplier criteria. Project-specific device scope is recorded separately.' : '',
    guidance:document ? document.clauses.map(clause => `${clause.title} · Page ${clause.page}\n${sharedSourceInterpretations[clause.id] || clause.interpretation}`).join('\n\n') : '',
    validation:document ? 'Retain exact original excerpts and page locators. Distinguish appearance observations, upstream diagnostic results and required physical evidence. Do not infer source predicates from unsupported photos.' : '',
    exclusions:document ? 'Project device scope, staff roles, review count and delivery policy remain project decisions.' : '',
    reason:'',
    sourceIdentity:{id:source.id,sha256:source.sha256,fileName:source.fileName,pages:source.pages},
  };
}

export function suggestionDraft(base, candidate) {
  const existingExclusions=text(base.exclusions);
  const knownExclusions=new Set(existingExclusions.split(/\r?\n/).map(line=>line.trim()).filter(Boolean));
  const addedExclusions=candidate.scopeExclusions.filter(line=>{
    const key=line.trim();
    if (knownExclusions.has(key)) return false;
    knownExclusions.add(key);return true;
  }).join('\n');
  return {...structuredClone(base),
    guidance:`${base.guidance}\n\n## Proposed reusable refinements\n\n${candidate.changes.map(change => `### ${change.title}\n${change.after}`).join('\n\n')}`,
    validation:`${base.validation}\n\n${candidate.changes.map(change => change.validation).join('\n')}`.trim(),
    exclusions:[existingExclusions,addedExclusions].filter(part=>part.trim()).join('\n'), reason:candidate.trigger,
  };
}

export function engineeringEntries(data, state = {}) {
  const records = state.maintenance?.records || {};
  const catalog = data.globalCatalog || data.catalog || [];
  const merged = catalog.map(entry => {
    const record = records[maintenanceKey('engineering',entry.id)];
    const snapshot = record?.published?.at(-1);
    return {...entry, archived:record?.archived === true, maintenanceRecord:record,
      ...(snapshot ? {title:snapshot.content.title,appliesWhen:snapshot.content.applicability,usedFor:snapshot.content.guidance,maintainedContent:snapshot.content,localVersion:snapshot.version} : {})};
  });
  for (const record of Object.values(records)) {
    const snapshot = record.kind === 'engineering' && record.published?.at(-1);
    const recoverableDraft = record.kind === 'engineering' && record.base === null && typeof record.draft?.title === 'string' && record.draft.title.trim();
    if ((!snapshot && !recoverableDraft) || merged.some(entry => entry.id === record.id)) continue;
    const content = snapshot ? snapshot.content : record.draft;
    merged.push({id:record.id,title:content.title,type:'Engineering guidance',category:'Maintained knowledge',description:content.applicability,appliesWhen:content.applicability,usedFor:content.guidance,sourceText:'',sourceSections:[],maintainedContent:content,localVersion:snapshot ? snapshot.version : null,...(!snapshot ? {isDraft:true} : {}),maintenanceRecord:record,archived:record.archived === true});
  }
  return merged;
}
