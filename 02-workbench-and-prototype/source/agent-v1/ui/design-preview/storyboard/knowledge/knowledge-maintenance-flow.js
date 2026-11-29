import {saveMaintenanceDraft} from './knowledge-maintenance-model.js';
import {suggestionDraft} from './knowledge-maintenance-data.js';

const identity = content => JSON.stringify(content);
const current = record => record.published.at(-1)?.content || record.base?.content || {};

export function prepareSuggestedDraft(record, candidate) {
  if (record.suggestionLoaded) return {record, deferred:false};
  if (identity(record.draft) !== identity(current(record))) return {record,deferred:true};
  const result = saveMaintenanceDraft(record,suggestionDraft(current(record),candidate));
  return {record:result.ok ? {...result.record,suggestionLoaded:true} : record,deferred:!result.ok};
}

export function mergeSuggestedDraft(record, candidate) {
  if (record.suggestionLoaded) return {ok:true,record,message:'The suggestion is already included in this draft.'};
  const proposed = suggestionDraft(record.draft,candidate);
  if (record.draft.reason.trim()) proposed.reason=`${record.draft.reason}\n\n${candidate.trigger}`;
  const result=saveMaintenanceDraft(record,proposed);
  return {...result,record:result.ok ? {...result.record,suggestionLoaded:true} : result.record};
}

export function hasExactSuggestedChanges(record, candidate) {
  return Boolean(record.base && identity(record.draft) !== identity(current(record)) && identity(record.draft) === identity(suggestionDraft(record.base.content,candidate)));
}
