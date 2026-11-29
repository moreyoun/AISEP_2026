import { locateBuildRequirement } from './batch-candidate.js';
import { initBuildPlan } from './build-plan-view.js';

// Authored S3 task definitions only. No model or execution service is connected.
const byId = id => document.getElementById(id);
const comparison = document.querySelector('.candidate-comparison');
function showBuildInput() {
  // Build is bound to current S3; previous snapshots are requirement comparisons.
  if (document.body.dataset.displaySnapshot !== 'S3') byId('snapshot-s3').click();
}
function updateComparison() {
  const active = document.querySelector('.canvas-tabs [aria-selected="true"]').dataset.view;
  comparison.hidden = ['build', 'app'].includes(active);
  if (active === 'build') showBuildInput();
}
document.querySelectorAll('.canvas-tabs [data-view]').forEach(tab => tab.addEventListener('click', updateComparison));
byId('view-task-graph').addEventListener('click', () => {
  if (byId('canvas-pane').hidden || byId('workbench').classList.contains('is-canvas-hidden')) byId('canvas-toggle').click();
  byId('tab-build').click();
  plan.showTasks();
});
const plan = initBuildPlan(byId('build-plan-mount'), { onRequirement: locateBuildRequirement,
  initialTab: document.body.dataset.buildView || 'tasks', initialStep: document.body.dataset.processStep || 'project' });
updateComparison();
