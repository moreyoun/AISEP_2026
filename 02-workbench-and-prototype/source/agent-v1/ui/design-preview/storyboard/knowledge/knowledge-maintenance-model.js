// Pure local-preview maintenance. No service calls, project writes or production authority.
const fields = ['title', 'applicability', 'guidance', 'validation', 'exclusions', 'reason'];
const requiredFields = ['title', 'applicability', 'guidance', 'validation', 'reason'];
const meaningfulFields = ['title', 'applicability', 'guidance', 'validation', 'exclusions'];
const limits = {title:240, applicability:8000, guidance:120000, validation:30000, exclusions:20000, reason:4000};
const clone = value => structuredClone(value);
const plain = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const normalizeKind = kind => kind === 'domain' ? 'source' : kind;
const textMeaning = value => String(value || '').trim().replace(/\s+/g, ' ');
const checkIds = ['required-content', 'meaningful-change', 'source-identity', 'record-identity', 'active-record'];

function sourceIdentity(value) {
  if (!plain(value)) return null;
  return {id:value.id, sha256:value.sha256, fileName:value.fileName, pages:value.pages};
}

function contentSnapshot(content, kind) {
  const snapshot = Object.fromEntries(fields.map(field => [field, content?.[field] ?? '']));
  if (kind === 'source') snapshot.sourceIdentity = sourceIdentity(content?.sourceIdentity);
  return snapshot;
}

function contentTypeErrors(content, kind) {
  if (!plain(content)) return {content:'Provide a Knowledge content record.'};
  const errors = {};
  for (const field of fields) {
    if (content[field] !== undefined && typeof content[field] !== 'string') errors[field] = 'Enter plain text.';
    else if ((content[field] || '').length > limits[field]) errors[field] = `Use no more than ${limits[field].toLocaleString('en-US')} characters.`;
  }
  if (kind === 'source' && content.sourceIdentity !== undefined && content.sourceIdentity !== null && !plain(content.sourceIdentity)) errors.sourceIdentity = 'Keep the original file identity.';
  return errors;
}

function currentContent(record) {
  return record.published.at(-1)?.content || record.base?.content || null;
}

function originalSource(record) {
  return record.sourceIdentity || record.base?.content?.sourceIdentity || record.published[0]?.content?.sourceIdentity || null;
}

function validSource(identity) {
  return plain(identity) && nonempty(identity.id) && nonempty(identity.fileName) && /^[a-f0-9]{64}$/i.test(identity.sha256 || '') && Number.isInteger(identity.pages) && identity.pages > 0;
}

function equalSource(left, right) {
  return JSON.stringify(sourceIdentity(left)) === JSON.stringify(sourceIdentity(right));
}

function identity(record) {
  return JSON.stringify({kind:record.kind, id:record.id, sourceIdentity:record.sourceIdentity, base:record.base, published:record.published, draft:record.draft, draftRevision:record.draftRevision, archived:record.archived});
}

function outcome(record, ok, code, message, errors = {}, checks = record.checks || []) {
  return {ok, code, record:clone(record), errors, checks:clone(checks), message};
}

function validationErrors(record) {
  const errors = contentTypeErrors(record.draft, record.kind);
  for (const field of requiredFields) if (!nonempty(record.draft?.[field])) errors[field] = `Enter ${field === 'reason' ? 'a reason for this change' : field === 'validation' ? 'a validation criterion' : field === 'applicability' ? 'the applicable context' : field === 'guidance' ? 'the guidance or interpretation' : 'a title'}.`;
  const current = currentContent(record);
  if (current && !meaningfulFields.some(field => textMeaning(record.draft?.[field]) !== textMeaning(current[field]))) errors.changes = 'Change the Knowledge content before saving a new version. A reason alone is not a content change.';
  if (record.kind === 'source' && (!validSource(record.draft?.sourceIdentity) || !equalSource(record.draft.sourceIdentity,originalSource(record)))) errors.sourceIdentity = 'A complete original PDF identity must remain unchanged. Add a replacement PDF as a separate source record.';
  if (!['engineering','source'].includes(record.kind) || !nonempty(record.id)) errors.record = 'A Knowledge kind and stable identity are required.';
  if (record.archived) errors.archived = 'Restore this entry before maintaining it.';
  return errors;
}

export function createMaintenanceRecord(kind, id, content = {}, options = {}) {
  const normalizedKind = normalizeKind(kind);
  if (!['engineering','source'].includes(normalizedKind) || !nonempty(id)) throw new TypeError('A supported Knowledge kind and nonempty identity are required.');
  const typeErrors = contentTypeErrors(content, normalizedKind);
  if (Object.keys(typeErrors).length) throw new TypeError('Knowledge content fields must contain plain text within the supported limits.');
  const initial = contentSnapshot(content, normalizedKind);
  return {
    kind:normalizedKind,
    id,
    base:options.isNew === true ? null : {version:0, content:clone(initial), origin:'source-snapshot'},
    draft:clone(initial),
    published:[],
    archived:false,
    draftRevision:1,
    checkedIdentity:null,
    checks:[],
    ...(normalizedKind === 'source' ? {sourceIdentity:clone(initial.sourceIdentity)} : {}),
  };
}

export function saveMaintenanceDraft(record, content) {
  if (record.archived) return outcome(record,false,'ENTRY_ARCHIVED','Restore this entry before editing it.',{archived:'This entry is archived.'});
  const errors = contentTypeErrors(content,record.kind);
  if (record.kind === 'source' && (!plain(content) || !equalSource(content.sourceIdentity,originalSource(record)))) errors.sourceIdentity = 'The original PDF identity cannot be changed by editing its interpretation.';
  if (Object.keys(errors).length) return outcome(record,false,'DRAFT_INVALID','Correct the highlighted fields. The existing draft is retained.',errors);
  const nextContent = contentSnapshot(content,record.kind);
  if (JSON.stringify(nextContent) === JSON.stringify(record.draft)) return outcome(record,true,'DRAFT_UNCHANGED','The draft is unchanged.');
  const next = {...clone(record),draft:nextContent,draftRevision:record.draftRevision + 1,checkedIdentity:null,checks:[]};
  return outcome(next,true,'DRAFT_SAVED','Draft saved in this browser. Check the changes before saving a new local version.');
}

export function checkMaintenanceDraft(record) {
  const errors = validationErrors(record);
  const checks = [
    {id:'required-content',title:'Complete content',passed:!fields.some(field => errors[field]) && !errors.content,detail:'Title, applicable context, guidance, validation and change reason are present.'},
    {id:'meaningful-change',title:'Content changed',passed:!errors.changes,detail:'The proposed content differs from the current snapshot.'},
    {id:'source-identity',title:'Original source retained',passed:!errors.sourceIdentity,detail:record.kind === 'source' ? 'The exact original PDF identity is preserved.' : 'The originating source snapshot and prior versions are retained.'},
    {id:'record-identity',title:'Entry identity',passed:!errors.record,detail:'The Knowledge kind and stable entry identity are present.'},
    {id:'active-record',title:'Entry available',passed:!errors.archived,detail:'The entry is available for maintenance.'},
  ].map(check => ({...check,origin:'local-structural-preview-check'}));
  const next = {...clone(record),checks,checkedIdentity:identity(record)};
  const ok = Object.keys(errors).length === 0;
  return outcome(next,ok,ok ? 'CHECKS_PASSED' : 'CHECKS_FAILED',ok ? 'Local content checks passed. The exact changes can be saved as a new version.' : 'Complete the highlighted content before saving a version.',errors,checks);
}

export function publishMaintenanceDraft(record) {
  if (record.archived) return outcome(record,false,'ENTRY_ARCHIVED','Restore this entry before saving a version.',{archived:'This entry is archived.'});
  if (!record.checkedIdentity || !record.checks.length) return outcome(record,false,'CHECKS_REQUIRED','Check the current draft before saving a new version.');
  if (record.checkedIdentity !== identity(record)) return outcome(record,false,'CHECKS_STALE','The draft or its version basis changed. Check the changes again.');
  const errors = validationErrors(record);
  if (Object.keys(errors).length || record.checks.length !== checkIds.length || !checkIds.every(id => record.checks.some(check => check.id === id && check.passed === true && check.origin === 'local-structural-preview-check'))) return outcome(record,false,'CHECKS_FAILED','All current local content checks must pass.',errors);
  const version = record.published.length + 1;
  const snapshot = {version,content:clone(record.draft),checks:clone(record.checks),origin:'local-preview',productionPublication:false};
  const next = {...clone(record),published:[...clone(record.published),snapshot],checkedIdentity:null,checks:[]};
  return outcome(next,true,'VERSION_SAVED',`Local revision ${version} saved. Previous versions and project requirements remain unchanged.`);
}

export function archiveMaintenanceRecord(record, archived = true) {
  if (typeof archived !== 'boolean') return outcome(record,false,'ARCHIVE_INVALID','Choose whether to archive or restore this entry.');
  if (record.archived === archived) return outcome(record,true,'ARCHIVE_UNCHANGED',archived ? 'This entry is already archived.' : 'This entry is already available.');
  const next = {...clone(record),archived,checkedIdentity:null,checks:[]};
  return outcome(next,true,archived ? 'ENTRY_ARCHIVED' : 'ENTRY_RESTORED',archived ? 'Entry archived in this preview. Its versions and project records are retained.' : 'Entry restored in this preview.');
}
