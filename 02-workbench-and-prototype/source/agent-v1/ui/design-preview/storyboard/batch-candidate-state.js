// Authoring-state comparison only. No native requirement identity is created.
const schema = 'aisep-storyboard-batch-candidate/1';
export function createBatchCandidateState(entry = 'batch-candidate') {
  if (!['batch-candidate', 'applied'].includes(entry)) throw new TypeError('Unknown batch story entry.');
  const applied = entry === 'applied';
  return { schema, currentSnapshot: applied ? 'S3' : 'S2', displaySnapshot: 'S3', applied, nativeWorkingIdentity: null, modelRun: null };
}
export function restoreBatchCandidateState(saved, entry = 'batch-candidate') {
  const clean = createBatchCandidateState(entry);
  if (!saved || saved.schema !== schema || !['S2', 'S3'].includes(saved.displaySnapshot)) return clean;
  if (saved.applied === true && saved.currentSnapshot === 'S3') return { ...clean, applied: true, currentSnapshot: 'S3', displaySnapshot: saved.displaySnapshot };
  if (entry === 'batch-candidate' && saved.applied === false && saved.currentSnapshot === 'S2') return { ...clean, displaySnapshot: saved.displaySnapshot };
  return clean;
}
export function selectBatchSnapshot(state, snapshot) {
  if (!['S2', 'S3'].includes(snapshot)) throw new TypeError('Unknown batch-comparison snapshot.');
  return { ...state, displaySnapshot: snapshot };
}
export function applyBatchChange(state) {
  return { ...state, currentSnapshot: 'S3', displaySnapshot: 'S3', applied: true };
}
