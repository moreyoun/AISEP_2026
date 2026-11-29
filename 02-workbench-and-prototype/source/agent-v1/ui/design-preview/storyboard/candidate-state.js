// Authored storyboard state only. These labels are not production revisions.
const schema = 'aisep-storyboard-candidate/1';
export function createCandidateState(entry = 'candidate') {
  if (!['candidate', 'applied'].includes(entry)) throw new TypeError('Unknown story entry.');
  const applied = entry === 'applied';
  return { schema, currentSnapshot: applied ? 'S2' : 'S1', displaySnapshot: 'S2', applied, nativeWorkingIdentity: null, modelRun: null };
}
export function restoreCandidateState(saved, entry = 'candidate') {
  const clean = createCandidateState(entry);
  if (!saved || saved.schema !== schema || !['S1', 'S2'].includes(saved.displaySnapshot)) return clean;
  if (saved.applied === true && saved.currentSnapshot === 'S2') return { ...clean, applied: true, currentSnapshot: 'S2', displaySnapshot: saved.displaySnapshot };
  if (entry === 'candidate' && saved.applied === false && saved.currentSnapshot === 'S1') return { ...clean, displaySnapshot: saved.displaySnapshot };
  return clean;
}
export function selectCandidateSnapshot(state, snapshot) {
  if (!['S1', 'S2'].includes(snapshot)) throw new TypeError('Unknown story snapshot.');
  return { ...state, displaySnapshot: snapshot };
}
export function applyCandidateChange(state) {
  return { ...state, currentSnapshot: 'S2', displaySnapshot: 'S2', applied: true };
}
