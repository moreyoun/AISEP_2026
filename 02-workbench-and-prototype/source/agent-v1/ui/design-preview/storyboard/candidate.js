import { initChangeImpact } from './change-impact-view.js';
import { initPreviewWorkspace } from './preview-workspace.js';
import { initPreviewComposer } from './preview-composer.js';
import { initProposalPrototype } from './proposal-prototype.js';
import { initCandidatePrototype } from './candidate-prototype.js';
import { initProposalDsl } from './proposal-dsl.js';
import { candidateDslSource, candidateDslChanges } from './candidate-dsl-source.js';
import { reviewFeedbackReference } from './feedback-round-model.js';
import { createCandidateState, restoreCandidateState, selectCandidateSnapshot, applyCandidateChange } from './candidate-state.js';

const byId = id => document.getElementById(id);
const entry = document.body.dataset.storyEntry || 'candidate';
const draft = new URLSearchParams(location.search).get('draft') || 'default';
const storageNamespace = document.body.dataset.storyNamespace || (entry === 'applied' ? 'applied' : 'candidate');
const stateKey = `aisep.storyboard.${storageNamespace}.state.v1.${draft}`;
let state = createCandidateState(entry);
const snapshotScroll = {};
const workspace = initPreviewWorkspace({ initialView: 'prototype', scrollKey: view => `${state.displaySnapshot}:${view}`, scrollState: snapshotScroll });
let beforePrototype, candidatePrototype;
function storageNotice(text) { byId('candidate-storage-notice').textContent = text; byId('candidate-storage-notice').hidden = false; }
try { state = restoreCandidateState(JSON.parse(localStorage.getItem(stateKey) || 'null'), entry); }
catch { storageNotice(`The saved comparison state could not be read. This page starts with S2 ${entry === 'applied' ? 'applied in this preview' : 'pending'}.`); }
function save() {
  try { localStorage.setItem(stateKey, JSON.stringify(state)); }
  catch { storageNotice('Browser storage is unavailable. Keep this page open to retain the current comparison.'); }
}
const changeImpact = initChangeImpact(byId('change-impact-mount'), { changeId: 'CR-01', state });
function renderSnapshot({ preserveScroll = false } = {}) {
  const snapshot = state.displaySnapshot;
  document.querySelectorAll('[data-snapshot]').forEach(view => { view.hidden = view.dataset.snapshot !== snapshot; });
  byId('snapshot-s1').textContent = state.applied ? 'Previous · S1' : 'Current · S1';
  byId('snapshot-s2').textContent = state.applied ? 'Current · S2' : 'Candidate · S2';
  byId('snapshot-s1').setAttribute('aria-pressed', String(snapshot === 'S1'));
  byId('snapshot-s2').setAttribute('aria-pressed', String(snapshot === 'S2'));
  const currentDisplay = snapshot === state.currentSnapshot;
  const status = byId('snapshot-status');
  status.textContent = currentDisplay ? 'Current system' : snapshot === 'S1' ? 'Before this change' : 'Not applied';
  status.classList.toggle('is-current', currentDisplay);
  byId('candidate-actions').hidden = state.applied;
  byId('candidate-working-note').hidden = state.applied;
  byId('candidate-applied-receipt').hidden = !state.applied;
  byId('candidate-turn').setAttribute('aria-label', state.applied ? 'Applied review change' : 'Proposed review change');
  byId('candidate-change-list').setAttribute('aria-label', state.applied ? 'Applied changes' : 'Proposed changes');
  byId('candidate-intro').textContent = state.applied ? 'The revised review flow is applied.' : 'The revised flow is ready to try.';
  byId('candidate-document-status').textContent = state.applied ? 'Current system · S2' : 'Candidate · S2 · not applied';
  byId('candidate-change-status').textContent = state.applied ? 'CR-01 · Applied in this preview' : 'CR-01 · Candidate · not applied';
  byId('understanding-before').querySelector('.document-status').textContent = state.applied ? 'Previous system · S1' : 'Current system · S1';
  const beforeChanges = byId('before-changes');
  beforeChanges.querySelector('.document-meta').textContent = state.applied ? 'Before CR-01' : 'Current basis · S1';
  beforeChanges.querySelectorAll('p')[2].textContent = state.applied
    ? 'This comparison preserves the previous single-reviewer definition. The current system is S2.'
    : 'This view preserves the current single-reviewer definition. S2 is a separate candidate.';
  if (!preserveScroll) byId('canvas-content').scrollTop = 0;
  changeImpact?.render(state);
  document.body.dataset.currentSnapshot = state.currentSnapshot;
  document.body.dataset.displaySnapshot = snapshot;
}
function switchSnapshot(snapshot) {
  const view = document.querySelector('.canvas-tabs [aria-selected="true"]').dataset.view;
  snapshotScroll[`${state.displaySnapshot}:${view}`] = byId('canvas-content').scrollTop;
  state = selectCandidateSnapshot(state, snapshot); save(); renderSnapshot();
  byId('canvas-content').scrollTop = snapshotScroll[`${snapshot}:${view}`] || 0;
}
function locate(reference) {
  const snapshot = reference.story === 'S2' ? 'S2' : 'S1';
  workspace.showCanvas(); byId('tab-prototype').click(); switchSnapshot(snapshot);
  (snapshot === 'S1' ? beforePrototype : candidatePrototype)?.locate(reference);
}
const composer = initPreviewComposer({
  storageKey: `aisep.storyboard.${storageNamespace}.composer.v1.${draft}`,
  getSnapshot: () => state.displaySnapshot,
  onLocate: locate,
});
function attach(reference) { workspace.showConversation(); composer.attachReference(reference); }
beforePrototype = initProposalPrototype(byId('prototype-before-mount'), { initialRole: 'senior', onReference: attach });
candidatePrototype = initCandidatePrototype(byId('prototype-candidate-mount'), { initialAccount: 'admin-a', onReference: attach });
beforePrototype.locate(reviewFeedbackReference);
initProposalDsl(byId('dsl-before-mount'));
initProposalDsl(byId('dsl-candidate-mount'), { source: candidateDslSource, changes: candidateDslChanges });
byId('feedback-locate').addEventListener('click', () => locate({ ...reviewFeedbackReference, story: 'S1' }));
byId('snapshot-s1').addEventListener('click', () => switchSnapshot('S1'));
byId('snapshot-s2').addEventListener('click', () => switchSnapshot('S2'));
byId('apply-change').addEventListener('click', () => {
  const view = document.querySelector('.canvas-tabs [aria-selected="true"]').dataset.view;
  snapshotScroll[`${state.displaySnapshot}:${view}`] = byId('canvas-content').scrollTop;
  state = applyCandidateChange(state); save(); renderSnapshot({ preserveScroll: true });
  byId('canvas-content').scrollTop = snapshotScroll[`S2:${view}`] || 0;
  byId('candidate-applied-receipt').tabIndex = -1;
  byId('candidate-applied-receipt').focus({ preventScroll: true });
});
renderSnapshot();
const log = byId('conversation-log');
log.scrollTop = log.scrollHeight;
