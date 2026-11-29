import { initChangeImpact } from './change-impact-view.js';
import { initPreviewWorkspace } from './preview-workspace.js';
import { initPreviewComposer } from './preview-composer.js';
import { initCandidatePrototype } from './candidate-prototype.js';
import { initBatchCandidatePrototype } from './batch-candidate-prototype.js';
import { initProposalDsl } from './proposal-dsl.js';
import { buildProposalDslGraph } from './proposal-dsl-model.js';
import { candidateDslSource, candidateDslChanges } from './candidate-dsl-source.js';
import { batchCandidateDslSource, batchCandidateDslChanges } from './batch-candidate-dsl-source.js';
import { createBatchCandidateState, restoreBatchCandidateState, selectBatchSnapshot, applyBatchChange } from './batch-candidate-state.js';

// Authoring-state comparison only. The previews do not call generation or adoption services.
const byId = id => document.getElementById(id);
const entry = document.body.dataset.storyEntry || 'batch-candidate';
const draft = new URLSearchParams(location.search).get('draft') || 'default';
const storageNamespace = document.body.dataset.storyNamespace || (entry === 'applied' ? 'batch-applied' : 'batch-candidate');
const stateKey = `aisep.storyboard.${storageNamespace}.state.v1.${draft}`;
let state = createBatchCandidateState(entry);
const snapshotScroll = {};
const workspace = initPreviewWorkspace({ initialView: document.body.dataset.initialView || 'prototype', scrollKey: view => `${state.displaySnapshot}:${view}`, scrollState: snapshotScroll });
function storageNotice(message) {
  byId('candidate-storage-notice').textContent = message;
  byId('candidate-storage-notice').hidden = false;
}
try { state = restoreBatchCandidateState(JSON.parse(localStorage.getItem(stateKey) || 'null'), entry); }
catch { storageNotice(entry === 'applied'
  ? 'The saved comparison could not be read. S3 starts as current in this preview.'
  : 'The saved comparison could not be read. S2 remains current and S3 starts as a separate candidate.'); }
function save() {
  try { localStorage.setItem(stateKey, JSON.stringify(state)); }
  catch { storageNotice('Browser storage is unavailable. Keep this page open to retain the current comparison.'); }
}
const changeImpact = initChangeImpact(byId('change-impact-mount'), { changeId: 'CR-02', state });
function renderSnapshot({ preserveScroll = false } = {}) {
  const snapshot = state.displaySnapshot;
  document.querySelectorAll('[data-snapshot]').forEach(view => { view.hidden = view.dataset.snapshot !== snapshot; });
  byId('snapshot-s2').textContent = state.applied ? 'Previous · S2' : 'Current · S2';
  byId('snapshot-s3').textContent = state.applied ? 'Current · S3' : 'Candidate · S3';
  byId('snapshot-s2').setAttribute('aria-pressed', String(snapshot === 'S2'));
  byId('snapshot-s3').setAttribute('aria-pressed', String(snapshot === 'S3'));
  const current = snapshot === state.currentSnapshot;
  byId('snapshot-status').textContent = current ? 'Current system' : snapshot === 'S2' ? 'Before this change' : 'Not applied';
  byId('snapshot-status').classList.toggle('is-current', current);
  byId('candidate-actions').hidden = state.applied;
  byId('candidate-working-note').hidden = state.applied;
  byId('candidate-applied-receipt').hidden = !state.applied;
  byId('candidate-turn').setAttribute('aria-label', state.applied ? 'Applied batch delivery change' : 'Proposed batch delivery change');
  byId('candidate-change-list').setAttribute('aria-label', state.applied ? 'Applied changes' : 'Proposed changes');
  byId('candidate-intro').textContent = state.applied ? 'The batch delivery flow is applied.' : 'The batch delivery flow is ready to try.';
  byId('before-document-status').textContent = state.applied ? 'Previous system · S2' : 'Current system · S2';
  byId('candidate-document-status').textContent = state.applied ? 'Current system · S3' : 'Candidate · S3 · not applied';
  byId('candidate-change-status').textContent = state.applied ? 'CR-02 · Applied in this preview' : 'CR-02 · Candidate · not applied';
  if (!preserveScroll) byId('canvas-content').scrollTop = 0;
  changeImpact?.render(state);
  document.body.dataset.currentSnapshot = state.currentSnapshot;
  document.body.dataset.displaySnapshot = snapshot;
}
function activeView() { return document.querySelector('.canvas-tabs [aria-selected="true"]').dataset.view; }
function rememberScroll() { snapshotScroll[`${state.displaySnapshot}:${activeView()}`] = byId('canvas-content').scrollTop; }
function switchSnapshot(snapshot) {
  rememberScroll();
  state = selectBatchSnapshot(state, snapshot); save(); renderSnapshot();
  byId('canvas-content').scrollTop = snapshotScroll[`${snapshot}:${activeView()}`] || 0;
}
let beforePrototype, candidatePrototype;
function locate(reference) {
  if (!['S2', 'S3'].includes(reference.story)) return;
  workspace.showCanvas(); byId('tab-prototype').click(); switchSnapshot(reference.story);
  (reference.story === 'S2' ? beforePrototype : candidatePrototype)?.locate(reference);
}
const composer = initPreviewComposer({
  storageKey: `aisep.storyboard.${storageNamespace}.composer.v1.${draft}`,
  getSnapshot: () => state.displaySnapshot,
  onLocate: locate,
});
function attach(reference) { workspace.showConversation(); composer.attachReference(reference); }
beforePrototype = initCandidatePrototype(byId('prototype-before-mount'), { initialAccount: 'senior-c', initialScenario: 'approved', onReference: attach });
candidatePrototype = initBatchCandidatePrototype(byId('prototype-candidate-mount'), { initialAccount: 'senior-c', onReference: attach });

// Reuse the exact S2 lane positions, including CR-01 additions, in both snapshots.
const nodeOrder = buildProposalDslGraph(candidateDslSource).nodes
  .sort((left, right) => Number(candidateDslChanges[left.id] === 'Added') - Number(candidateDslChanges[right.id] === 'Added'))
  .map(node => node.id);
initProposalDsl(byId('dsl-before-mount'), { source: candidateDslSource, nodeOrder });
const currentDsl = initProposalDsl(byId('dsl-candidate-mount'), { source: batchCandidateDslSource, changes: batchCandidateDslChanges, nodeOrder });
// Inspection-only link from the S3 task plan to its exact requirement object.
export function locateBuildRequirement(id) {
  if (!currentDsl.nodes.some(node => node.id === id)) return false;
  workspace.showCanvas(); switchSnapshot('S3'); byId('tab-dsl').click(); currentDsl.locate(id);
  return true;
}
byId('snapshot-s2').addEventListener('click', () => switchSnapshot('S2'));
byId('snapshot-s3').addEventListener('click', () => switchSnapshot('S3'));
byId('apply-change').addEventListener('click', () => {
  rememberScroll(); state = applyBatchChange(state); save(); renderSnapshot({ preserveScroll: true });
  byId('canvas-content').scrollTop = snapshotScroll[`S3:${activeView()}`] || 0;
  const receipt = byId('candidate-applied-receipt');
  receipt.tabIndex = -1; receipt.focus({ preventScroll: true });
});
renderSnapshot();
byId('conversation-log').scrollTop = byId('conversation-log').scrollHeight;
