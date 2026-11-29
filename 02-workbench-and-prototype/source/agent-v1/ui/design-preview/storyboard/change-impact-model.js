import { buildProposalDslGraph } from './proposal-dsl-model.js';

const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

function indexCore(source) {
  return new Map(source.semanticCategories.flatMap(category =>
    Object.entries(source[category.section] || {}).map(([id, value]) => [id, { id, category: category.key, categoryLabel: category.label, section: category.section, value }])));
}

function commandInputFindings(source) {
  const findings = [];
  for (const [scenarioId, scenario] of Object.entries(source.scenarios || {})) {
    (scenario.steps || []).forEach((step, index) => {
      if (step.kind !== 'command' || step.expect?.status !== 'allowed') return;
      const inputs = source.commands[step.ref]?.inputs;
      if (!inputs) { findings.push(`${scenarioId} step ${index + 1}: missing command declaration.`); return; }
      const missing = Object.entries(inputs).filter(([key, declaration]) => declaration.required && !has(declaration, 'default') && !has(step.input || {}, key)).map(([key]) => key);
      const extra = Object.keys(step.input || {}).filter(key => !has(inputs, key));
      if (missing.length || extra.length) findings.push(`${scenarioId} step ${index + 1}: ${missing.length ? `missing ${missing.join(', ')}` : ''}${missing.length && extra.length ? '; ' : ''}${extra.length ? `undeclared ${extra.join(', ')}` : ''}.`);
    });
  }
  return findings;
}

/** Source-derived review data only; this function does not execute the DSL. */
export function buildChangeImpact(before, after, config, state) {
  if (before.snapshot !== config.fromSnapshot || after.snapshot !== config.toSnapshot) throw new TypeError('Change-impact snapshot identity does not match its source pair.');
  if (typeof state.applied !== 'boolean' || state.currentSnapshot !== (state.applied ? config.toSnapshot : config.fromSnapshot) || ![config.fromSnapshot, config.toSnapshot].includes(state.displaySnapshot)) throw new TypeError('Change-impact adoption state is inconsistent with its compared snapshots.');
  const feedback = after.sources?.[config.sourceId]?.originalText;
  if (typeof feedback !== 'string' || !feedback.trim()) throw new TypeError('Change impact requires the original feedback source.');
  const oldObjects = indexCore(before);
  const newObjects = indexCore(after);
  const changedObjects = [...new Set([...oldObjects.keys(), ...newObjects.keys()])].flatMap(id => {
    const oldObject = oldObjects.get(id);
    const newObject = newObjects.get(id);
    if (oldObject && newObject && same(oldObject.value, newObject.value) && oldObject.category === newObject.category) return [];
    const object = newObject || oldObject;
    return [{ id, category: object.category, categoryLabel: object.categoryLabel, name: object.value.name, change: !oldObject ? 'Added' : !newObject ? 'Removed' : 'Changed' }];
  });
  const affectedIds = new Set(changedObjects.map(object => object.id));
  const scenarios = Object.entries(after.scenarios || {}).flatMap(([id, scenario]) => {
    const reasonIds = [];
    if (!same(before.scenarios?.[id], scenario)) reasonIds.push(id);
    for (const ref of [...(scenario.targets || []), ...(scenario.acceptanceRefs || []), ...(scenario.steps || []).map(step => step.ref)]) if (affectedIds.has(ref)) reasonIds.push(ref);
    for (const [acceptanceId, acceptance] of Object.entries(after.acceptance || {})) if (affectedIds.has(acceptanceId) && acceptance.scenarioRefs?.includes(id)) reasonIds.push(acceptanceId);
    return reasonIds.length ? [{ id, name: scenario.name, change: !before.scenarios?.[id] ? 'Added' : same(before.scenarios[id], scenario) ? 'Reconsider' : 'Changed', reasonIds: [...new Set(reasonIds)], replayStatus: 'Not run' }] : [];
  });
  const preservedSources = config.preservedSourceIds.flatMap(id => before.sources?.[id] && same(before.sources[id], after.sources?.[id]) ? [{ id, name: after.sources[id].name }] : []);
  const preservedScope = config.preservedScopeKeys.flatMap(key => has(before.scope, key) && same(before.scope[key], after.scope?.[key]) ? [{ key, value: after.scope[key] }] : []);
  let referenceError = null;
  try { buildProposalDslGraph(before); buildProposalDslGraph(after); } catch (error) { referenceError = error.message; }
  const inputFindings = commandInputFindings(after);
  const checks = [
    { id: 'references', label: 'Object and operation references', status: referenceError ? 'Needs correction' : 'Checked', detail: referenceError || 'Both authored projections resolve their declared graph references. This does not evaluate business predicates.' },
    { id: 'input-fields', label: 'Allowed-step input names', status: inputFindings.length ? 'Needs correction' : 'Checked', detail: inputFindings.length ? inputFindings.join(' ') : 'Required fields and declared defaults agree with allowed command-step inputs. Value types and predicates are not executed.' },
    { id: 'native-consistency', label: 'Native RDL consistency validation', status: 'Not run', detail: 'No native compiler or consistency receipt is attached to this authored change.' },
    { id: 'native-replay', label: 'Affected-scenario replay', status: 'Not run', detail: 'The scenarios below identify what must be reconsidered. Their target expectations are not observed replay results.' },
  ];
  return {
    id: config.id, title: config.title, feedback, fromSnapshot: config.fromSnapshot, toSnapshot: config.toSnapshot,
    currentSnapshot: state.currentSnapshot, displaySnapshot: state.displaySnapshot, applied: state.applied,
    adoptionStatus: state.applied ? 'Applied in this preview' : 'Candidate · not applied',
    changedObjects, scenarios, preservedSources, preservedScope, consequences: config.consequences, checks,
    totals: { affected: changedObjects.length, added: changedObjects.filter(object => object.change === 'Added').length, changed: changedObjects.filter(object => object.change === 'Changed').length, removed: changedObjects.filter(object => object.change === 'Removed').length, scenarios: scenarios.length },
    productionAdoption: null, executionEvidence: null,
  };
}
