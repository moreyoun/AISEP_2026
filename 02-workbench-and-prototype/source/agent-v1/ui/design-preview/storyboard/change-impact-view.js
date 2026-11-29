import { proposalDslSource } from './proposal-dsl-source.js';
import { candidateDslSource } from './candidate-dsl-source.js';
import { batchCandidateDslSource } from './batch-candidate-dsl-source.js';
import { changeImpactSources } from './change-impact-source.js';
import { buildChangeImpact } from './change-impact-model.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const snapshots = { S1: proposalDslSource, S2: candidateDslSource, S3: batchCandidateDslSource };
const scopeLabels = { platform: 'Platform', devices: 'Devices', inputBoundary: 'Upstream responsibility', outputBoundary: 'Appearance result', reviewPolicy: 'Human review policy' };
const badge = value => `<span class="impact-status" data-status="${escape(value)}">${escape(value)}</span>`;

/** Inspection-only artifact. The conversation remains the single adoption host. */
export function initChangeImpact(mount, { changeId, state, before, after } = {}) {
  if (!mount) return null;
  const config = changeImpactSources[changeId];
  if (!config) throw new TypeError('Unknown change-impact identity.');
  const from = before || snapshots[config.fromSnapshot];
  const to = after || snapshots[config.toSnapshot];
  mount.classList.add('change-impact');
  mount.setAttribute('aria-label', `${changeId} change impact and verification`);
  function render(nextState) {
    const impact = buildChangeImpact(from, to, config, nextState);
    mount.dataset.impactChange = impact.id;
    mount.dataset.impactCurrent = impact.currentSnapshot;
    mount.dataset.impactApplied = String(impact.applied);
    const groups = to.semanticCategories.map(category => ({ ...category, objects: impact.changedObjects.filter(object => object.category === category.key) })).filter(category => category.objects.length);
    mount.innerHTML = `<header class="impact-heading"><div><p class="impact-kicker">${escape(impact.id)} · ${escape(impact.fromSnapshot)} → ${escape(impact.toSnapshot)}</p><h2>Change impact</h2></div>${badge(impact.adoptionStatus)}</header>
      <p class="impact-title">${escape(impact.title)}</p>
      <p class="impact-context">Current system: <strong>${escape(impact.currentSnapshot)}</strong> · Inspecting: <strong>${escape(impact.displaySnapshot)}</strong>. This record compares ${escape(impact.fromSnapshot)} with ${escape(impact.toSnapshot)}; viewing an earlier snapshot does not apply or undo the change.</p>
      <blockquote class="impact-feedback">${escape(impact.feedback)}</blockquote>
      <dl class="impact-counts"><div><dt>Added objects</dt><dd>${impact.totals.added}</dd></div><div><dt>Changed objects</dt><dd>${impact.totals.changed}</dd></div>${impact.totals.removed ? `<div><dt>Removed objects</dt><dd>${impact.totals.removed}</dd></div>` : ''}<div><dt>Scenarios to reconsider</dt><dd>${impact.totals.scenarios}</dd></div></dl>
      <section class="impact-section"><h3>Checks and evidence</h3><div class="impact-checks">${impact.checks.map(check => `<div class="impact-check"><div><strong>${escape(check.label)}</strong>${badge(check.status)}</div><p>${escape(check.detail)}</p></div>`).join('')}</div></section>
      <section class="impact-section"><h3>Affected semantic objects</h3><p class="impact-meta">Derived from the two authored RDL projections across R, S, C, Q, I, K, A and P.</p><div class="impact-object-groups">${groups.map(category => `<section class="impact-object-group"><h4>${escape(category.key)} · ${escape(category.label)} <span>${category.objects.length}</span></h4><ul>${category.objects.map(object => `<li><div><strong>${escape(object.name)}</strong>${badge(object.change)}</div><span class="impact-object-id">${escape(object.id)}</span></li>`).join('')}</ul></section>`).join('')}</div></section>
      <section class="impact-section"><h3>Affected scenarios</h3><p class="impact-meta">Changed definitions and scenarios linked to changed operations or acceptance obligations. Expected outcomes remain separate from execution evidence.</p><div class="impact-scenarios">${impact.scenarios.map(scenario => `<article><div class="impact-scenario-title"><strong>${escape(scenario.name)}</strong>${badge(scenario.change)}</div><p class="impact-object-id">${escape(scenario.id)}</p><p class="impact-reasons">Depends on: ${scenario.reasonIds.map(escape).join(', ')}</p><p class="impact-replay">Replay: <strong>${escape(scenario.replayStatus)}</strong></p></article>`).join('')}</div></section>
      <section class="impact-section"><h3>Preserved scope</h3><dl class="impact-preserved">${impact.preservedScope.map(scope => `<div><dt>${escape(scopeLabels[scope.key] || scope.key)}</dt><dd>${escape(scope.value)}</dd></div>`).join('')}</dl><p class="impact-meta">Unchanged source definitions: ${impact.preservedSources.map(source => escape(source.name)).join('; ')}. Their prior review status is retained.</p></section>
      <section class="impact-section"><h3>Downstream consequences</h3><ol class="impact-consequences">${impact.consequences.map(consequence => `<li><strong>${escape(consequence.title)}</strong><p>${escape(consequence.text)}</p></li>`).join('')}</ol></section>
      <p class="impact-origin">Authored change record. Local application is not a production adoption receipt; no native replay, code generation or execution evidence is attached.</p>`;
    return impact;
  }
  render(state);
  return { render };
}
