import {knowledgeStory} from './knowledge-source.js';

// All transitions are pure local-sample operations. They grant no server authority.
const copy = state => structuredClone(state);
const result = (state, ok, code, message) => ({state: {...copy(state), lastResult: {ok, code, message}}, ok, code, message});
const draftIdentity = state => JSON.stringify({
  revision: state.draftRevision,
  note: state.draftNote,
  candidate: knowledgeStory.candidate,
});

export function createKnowledgeState() {
  return {
    candidateEdited: false,
    draftRevision: 1,
    checkedRevision: null,
    checkedContent: null,
    checks: [],
    publishedVersion: null,
    publication: null,
    projectPin: knowledgeStory.candidate.baseVersion,
    adoptionHistory: [],
    draftNote: '',
    sourceReviewed: false,
    sourceAdopted: false,
    lastResult: null,
  };
}

export function resetKnowledgeState() {
  return createKnowledgeState();
}

export function runKnowledgeChecks(state) {
  const data = knowledgeStory;
  const candidate = data.candidate;
  const catalogById = new Map(data.catalog.map(entry => [entry.id, entry]));
  const requiredChanges = ['origin', 'acquisition', 'mapping', 'unknown', 'correction', 'independence'];
  const sharedAdditions = candidate.changes.map(change => change.after).join(' ');
  const outcomes = {
    'source-identity': /^[a-f0-9]{64}$/.test(data.document.sha256) && candidate.evidencePaths.length >= 4,
    'existing-overlap': candidate.targetKnowledgeId === 'integration_project_template' && candidate.evidencePaths.some(path => path.endsWith('/data_pipeline_template.md')),
    'required-contract': requiredChanges.every(id => candidate.changes.some(change => change.id === id && change.before.trim() && change.after.trim() && change.validation.trim())),
    'project-boundary': candidate.scopeExclusions.length >= 5 && !/iPhone|ecoATM|Phonecheck|two reviewers|Senior Administrator/.test(sharedAdditions),
    'binding-identity': data.bindings.every(binding => catalogById.get(binding.knowledgeId)?.version === binding.version && binding.targets.length > 0),
    'reuse-contract': Boolean(data.reuse.inputId && data.reuse.request && data.reuse.before.length && data.reuse.after.length && data.reuse.comparisonBoundary),
  };
  const checks = candidate.checks.map(check => ({...check, passed: outcomes[check.id] === true, origin: 'local-structural-preview-check'}));
  const next = {...copy(state), checks, checkedRevision: state.draftRevision, checkedContent: draftIdentity(state)};
  const ok = checks.length > 0 && checks.every(check => check.passed);
  return result(next, ok, ok ? 'LOCAL_CHECKS_PASSED' : 'LOCAL_CHECKS_FAILED', ok
    ? 'Local structural checks passed for this draft. Source interpretation and production validation remain separate.'
    : 'Local structural checks found an incomplete contract. Publication is blocked.');
}

export function editKnowledgeDraft(state, note) {
  if (state.publishedVersion) return result(state, false, 'VERSION_IMMUTABLE', 'This preview version is already published. Published content cannot be edited in place.');
  if (typeof note !== 'string' || note.length > 4000) return result(state, false, 'DRAFT_NOTE_INVALID', 'Enter a review note of no more than 4,000 characters.');
  if (note === state.draftNote) return result(state, true, 'DRAFT_UNCHANGED', 'The draft is unchanged.');
  const next = {...copy(state), draftNote: note, candidateEdited: true, draftRevision: state.draftRevision + 1, checkedRevision: null, checkedContent: null, checks: []};
  return result(next, true, 'DRAFT_SAVED', 'Preview draft saved. Run the local checks again for this revision.');
}

export function publishKnowledgeDraft(state) {
  if (state.publishedVersion) return result(state, false, 'VERSION_ALREADY_PUBLISHED', 'This preview version is already published.');
  if (state.checkedRevision === null || !state.checks.length) return result(state, false, 'CHECKS_REQUIRED', 'Run the local checks for the current draft before publishing in preview.');
  if (state.checkedRevision !== state.draftRevision || state.checkedContent !== draftIdentity(state)) return result(state, false, 'CHECKS_STALE', 'The draft changed after checking. Run the local checks again.');
  const requiredIds = knowledgeStory.candidate.checks.map(check => check.id);
  if (state.checks.length !== requiredIds.length || !requiredIds.every(id => state.checks.some(check => check.id === id && check.passed === true))) return result(state, false, 'CHECKS_FAILED', 'All required current local checks must pass before publishing in preview.');
  const publication = {
    origin: 'local-preview',
    version: knowledgeStory.candidate.nextVersion,
    draftRevision: state.draftRevision,
    draftNote: state.draftNote,
    candidate: structuredClone(knowledgeStory.candidate),
    checkedContent: state.checkedContent,
    checks: copy(state).checks,
    productionPublication: false,
  };
  const next = {...copy(state), publishedVersion: publication.version, publication};
  return result(next, true, 'PREVIEW_PUBLISHED', `Published ${publication.version} in preview. Galaxy remains pinned to ${state.projectPin}.`);
}

export function adoptKnowledgeVersion(state) {
  if (!state.publishedVersion || state.publication?.version !== state.publishedVersion) return result(state, false, 'VERSION_NOT_PUBLISHED', 'Publish the reviewed preview version before adopting it for this project.');
  if (state.projectPin === state.publishedVersion) return result(state, true, 'VERSION_ALREADY_ADOPTED', 'Galaxy already uses this preview version.');
  const receipt = {
    previousVersion: state.projectPin,
    nextVersion: state.publishedVersion,
    publicationBasis: {
      version: state.publication.version,
      draftRevision: state.publication.draftRevision,
      checkedContent: state.publication.checkedContent,
    },
  };
  const next = {...copy(state), projectPin: state.publishedVersion, adoptionHistory: [...copy(state).adoptionHistory, receipt]};
  return result(next, true, 'PREVIEW_ADOPTED', `Galaxy now uses ${state.publishedVersion} in this local preview. Its recorded historical basis is retained.`);
}
