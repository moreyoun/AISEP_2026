// Pure, isolated source-publication demonstration. No service calls or native writes.
const copy = value => structuredClone(value);
const result = (state, ok, code, message) => ({state: {...copy(state), lastResult: {ok, code, message}}, ok, code, message});
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const checkIdentity = (state, document) => JSON.stringify({document, reviewedInPreview: state.sourceReviewed === true});
const requiredChecks = ['document-identity', 'clause-snapshots', 'interpretation-records', 'source-review'];

export function runSourceChecks(state, document) {
  const source = document || {};
  const clauses = Array.isArray(source.clauses) ? source.clauses : [];
  const checks = [
    {id: 'document-identity', title: 'Original document identity', detail: 'A named source, positive page count and SHA-256 identity are present.', passed: nonempty(source.id) && nonempty(source.title) && nonempty(source.fileName) && Number.isInteger(source.pages) && source.pages > 0 && /^[a-f0-9]{64}$/i.test(source.sha256 || '')},
    {id: 'clause-snapshots', title: 'Source excerpt records', detail: 'Every retained excerpt has a unique clause identity, valid source page and nonempty original text. This does not recheck text against the PDF.', passed: clauses.length > 0 && new Set(clauses.map(clause => clause.id)).size === clauses.length && clauses.every(clause => nonempty(clause.id) && Number.isInteger(clause.page) && clause.page >= 1 && clause.page <= source.pages && nonempty(clause.sourceExcerpt))},
    {id: 'interpretation-records', title: 'Interpretation boundaries', detail: 'Each retained interpretation names its evidence owner and keeps the native review status.', passed: clauses.length > 0 && clauses.every(clause => nonempty(clause.interpretation) && nonempty(clause.evidenceOwner) && nonempty(clause.status))},
    {id: 'source-review', title: 'Preview review recorded', detail: 'The interpretation has an explicit review action in this local preview. Native semantic validation remains separate.', passed: state.sourceReviewed === true},
  ].map(check => ({...check, origin: 'local-structural-preview-check'}));
  const next = {...copy(state), sourceChecks: checks, sourceCheckedIdentity: checkIdentity(state, source)};
  const ok = checks.every(check => check.passed);
  return result(next, ok, ok ? 'SOURCE_CHECKS_PASSED' : 'SOURCE_CHECKS_FAILED', ok ? 'Source preview checks passed for this exact document and review state.' : 'Complete the source records and record the preview review before publication.');
}

export function publishSourceEntry(state, document) {
  if (state.sourcePublication) return result(state, false, 'SOURCE_ALREADY_PUBLISHED', 'The source entry is already published in this preview. Its snapshot is retained.');
  if (!state.sourceCheckedIdentity || !Array.isArray(state.sourceChecks) || !state.sourceChecks.length) return result(state, false, 'SOURCE_CHECKS_REQUIRED', 'Run the source preview checks before publishing.');
  if (state.sourceCheckedIdentity !== checkIdentity(state, document || {})) return result(state, false, 'SOURCE_CHECKS_STALE', 'The source or preview review changed. Run the source checks again.');
  if (state.sourceChecks.length !== requiredChecks.length || !requiredChecks.every(id => state.sourceChecks.some(check => check.id === id && check.passed === true && check.origin === 'local-structural-preview-check'))) return result(state, false, 'SOURCE_CHECKS_FAILED', 'All current source preview checks must pass.');
  const publication = {previewVersion: '1.0.0', sourceDocument: copy(document), reviewScope: 'preview', checks: copy(state.sourceChecks), productionPublication: false};
  return result({...copy(state), sourcePublication: publication}, true, 'SOURCE_PREVIEW_PUBLISHED', 'ecoATM source entry published in preview. Project selection and engineering version pins are unchanged.');
}
